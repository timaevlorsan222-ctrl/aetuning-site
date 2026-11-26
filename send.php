<?php
/*
 * Приём заявки из расчёта стоимости.
 *
 * Что делает: проверяет данные, записывает заявку в папку leads на этом сервере
 * и уведомляет студию — в Telegram и (или) на почту. Фотографии на сервере
 * не хранятся: они сразу пересылаются в уведомлении.
 *
 * Настройки (токен бота, чат, почта) лежат в form-config.php рядом с этим файлом.
 * Образец — form-config.sample.php. Файл с настоящим токеном в репозиторий не кладём.
 *
 * Нужен PHP 7.4 или новее с расширениями curl и fileinfo.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

const MAX_FILES = 5;
const MAX_FILE_BYTES = 8 * 1024 * 1024;
const MAIL_ATTACH_BYTES = 12 * 1024 * 1024;

function out(bool $ok, string $error = '', int $code = 200): void
{
    http_response_code($code);
    $res = ['ok' => $ok];
    if ($error !== '') {
        $res['error'] = $error;
    }
    echo json_encode($res, JSON_UNESCAPED_UNICODE);
    exit;
}

/* Одна строка без управляющих символов, не длиннее $max знаков. */
function field(string $name, int $max, bool $multiline = false): string
{
    $v = isset($_POST[$name]) && is_string($_POST[$name]) ? $_POST[$name] : '';
    $v = str_replace("\r", '', $v);
    $v = preg_replace($multiline ? '/[^\P{C}\n]/u' : '/\p{C}/u', '', $v);
    if ($v === null) {
        $v = '';
    }
    $v = trim($v);
    if (function_exists('mb_substr')) {
        return mb_substr($v, 0, $max, 'UTF-8');
    }
    return substr($v, 0, $max * 2);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    out(false, 'method', 405);
}

/* Заявку принимаем только со страниц этого же сайта. */
$host = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
foreach (['HTTP_ORIGIN', 'HTTP_REFERER'] as $h) {
    if (!empty($_SERVER[$h])) {
        $from = parse_url((string)$_SERVER[$h]);
        $fromHost = strtolower((string)($from['host'] ?? '')) . (isset($from['port']) ? ':' . $from['port'] : '');
        if ($fromHost !== $host) {
            out(false, 'origin', 403);
        }
        break;
    }
}

$cfgFile = __DIR__ . '/form-config.php';
$cfg = is_file($cfgFile) ? (array)(require $cfgFile) : [];
$token  = trim((string)($cfg['telegram_token'] ?? ''));
$chatId = trim((string)($cfg['telegram_chat_id'] ?? ''));
$mailTo = trim((string)($cfg['mail_to'] ?? ''));
$mailFrom = trim((string)($cfg['mail_from'] ?? ''));
$store  = !array_key_exists('store', $cfg) || (bool)$cfg['store'];
$tgApi  = rtrim((string)($cfg['telegram_api'] ?? 'https://api.telegram.org'), '/');

/* Роботы: заполненное поле-ловушка или отправка быстрее трёх секунд. Отвечаем «принято» и ничего не делаем. */
if (field('site', 200) !== '' || (int)field('t', 6) < 3) {
    out(true);
}

$tel = field('tel', 30);
$digits = preg_replace('/\D/', '', $tel);
if (strlen((string)$digits) < 10 || strlen((string)$digits) > 15) {
    out(false, 'tel', 422);
}
if (field('consent', 1) !== '1') {
    out(false, 'consent', 422);
}

$car      = field('car', 80);
$clsName  = field('cls_name', 60);
$cls      = preg_replace('/\D/', '', field('cls', 1));
$services = field('services', 1500, true);
$sum      = (int)preg_replace('/\D/', '', field('sum', 9));
$via      = field('via', 20);
if (!in_array($via, ['Telegram', 'WhatsApp', 'Позвонить'], true)) {
    $via = '';
}

/* Не больше пяти заявок за десять минут с одного адреса. Сам адрес не храним, только его отпечаток. */
$ipKey = sha1('aet|' . (string)($_SERVER['REMOTE_ADDR'] ?? ''));
$rateFile = sys_get_temp_dir() . '/aet_rate_' . $ipKey;
$now = time();
$hits = [];
if (is_file($rateFile)) {
    foreach (explode("\n", (string)@file_get_contents($rateFile)) as $ts) {
        if ((int)$ts > $now - 600) {
            $hits[] = (int)$ts;
        }
    }
}
if (count($hits) >= 5) {
    out(false, 'rate', 429);
}
$hits[] = $now;
@file_put_contents($rateFile, implode("\n", $hits), LOCK_EX);

/* Фотографии: только изображения, не больше пяти штук и восьми мегабайт каждая. */
$photos = [];
$skipped = 0;
if (isset($_FILES['photo']) && is_array($_FILES['photo']['name'] ?? null)) {
    $finfo = function_exists('finfo_open') ? finfo_open(FILEINFO_MIME_TYPE) : false;
    $allowed = [
        'image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp',
        'image/heic' => 'heic', 'image/heif' => 'heif',
    ];
    foreach ($_FILES['photo']['name'] as $i => $unused) {
        $err = $_FILES['photo']['error'][$i] ?? UPLOAD_ERR_NO_FILE;
        if ($err === UPLOAD_ERR_NO_FILE) {
            continue;
        }
        $tmp = (string)($_FILES['photo']['tmp_name'][$i] ?? '');
        $size = (int)($_FILES['photo']['size'][$i] ?? 0);
        if ($err !== UPLOAD_ERR_OK || !is_uploaded_file($tmp) || $size <= 0 || $size > MAX_FILE_BYTES || count($photos) >= MAX_FILES) {
            $skipped++;
            continue;
        }
        $mime = $finfo ? (string)finfo_file($finfo, $tmp) : '';
        if (!isset($allowed[$mime])) {
            $skipped++;
            continue;
        }
        $photos[] = ['tmp' => $tmp, 'mime' => $mime, 'size' => $size, 'name' => 'photo-' . (count($photos) + 1) . '.' . $allowed[$mime]];
    }
}

$lines = ['Заявка с сайта', ''];
$lines[] = 'Телефон: ' . $tel;
if ($via !== '') {
    $lines[] = 'Как связаться: ' . $via;
}
if ($car !== '') {
    $lines[] = 'Машина: ' . $car;
}
if ($clsName !== '') {
    $lines[] = 'Класс: ' . ($cls !== '' ? $cls . ' — ' : '') . $clsName;
}
if ($services !== '') {
    $lines[] = '';
    $lines[] = 'Услуги:';
    foreach (explode("\n", $services) as $s) {
        if (trim($s) !== '') {
            $lines[] = '• ' . trim($s);
        }
    }
}
if ($sum > 0) {
    $lines[] = '';
    $lines[] = 'Примерная стоимость: от ' . number_format($sum, 0, ',', ' ') . ' ₽';
}
if ($photos || $skipped) {
    $lines[] = '';
    $lines[] = 'Фото: ' . count($photos) . ($skipped ? ' (не прошло проверку: ' . $skipped . ')' : '');
}
$text = implode("\n", $lines);

function tg(string $api, string $token, string $method, array $fields): bool
{
    if (!function_exists('curl_init')) {
        return false;
    }
    $ch = curl_init($api . '/bot' . $token . '/' . $method);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $fields,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 6,
        CURLOPT_TIMEOUT => 25,
    ]);
    $body = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($body === false || $code !== 200) {
        return false;
    }
    $res = json_decode((string)$body, true);
    return is_array($res) && !empty($res['ok']);
}

$sentTg = false;
if ($token !== '' && $chatId !== '') {
    $sentTg = tg($tgApi, $token, 'sendMessage', ['chat_id' => $chatId, 'text' => $text, 'disable_web_page_preview' => 'true']);
    if ($sentTg) {
        foreach ($photos as $ph) {
            $asPhoto = in_array($ph['mime'], ['image/jpeg', 'image/png', 'image/webp'], true);
            $key = $asPhoto ? 'photo' : 'document';
            tg($tgApi, $token, $asPhoto ? 'sendPhoto' : 'sendDocument', [
                'chat_id' => $chatId,
                $key => new CURLFile($ph['tmp'], $ph['mime'], $ph['name']),
                'caption' => 'Фото к заявке: ' . $tel,
            ]);
        }
    }
}

$sentMail = false;
if ($mailTo !== '' && filter_var($mailTo, FILTER_VALIDATE_EMAIL)) {
    $from = filter_var($mailFrom, FILTER_VALIDATE_EMAIL) ? $mailFrom : 'no-reply@' . preg_replace('/[^a-z0-9.-]/', '', (string)preg_replace('/:\d+$/', '', $host));
    $subject = '=?UTF-8?B?' . base64_encode('Заявка с сайта: ' . $tel) . '?=';
    $boundary = 'aet' . bin2hex(random_bytes(12));
    $body = "--$boundary\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
        . chunk_split(base64_encode($text)) . "\r\n";
    $attached = 0;
    foreach ($photos as $ph) {
        if ($attached + $ph['size'] > MAIL_ATTACH_BYTES) {
            break;
        }
        $data = @file_get_contents($ph['tmp']);
        if ($data === false) {
            continue;
        }
        $attached += $ph['size'];
        $body .= "--$boundary\r\nContent-Type: {$ph['mime']}; name=\"{$ph['name']}\"\r\n"
            . "Content-Disposition: attachment; filename=\"{$ph['name']}\"\r\nContent-Transfer-Encoding: base64\r\n\r\n"
            . chunk_split(base64_encode($data)) . "\r\n";
    }
    $body .= "--$boundary--\r\n";
    $headers = "From: $from\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary=\"$boundary\"";
    $sentMail = @mail($mailTo, $subject, $body, $headers);
}

/* Запись на сервере. Первая строка файла не даёт ни прочитать его через браузер, ни выполнить то, что в нём записано. */
if ($store) {
    $dir = __DIR__ . '/leads';
    if (!is_dir($dir)) {
        @mkdir($dir, 0700, true);
        @file_put_contents($dir . '/.htaccess', "Require all denied\nDeny from all\n");
        @file_put_contents($dir . '/index.html', '');
    }
    $file = $dir . '/leads-' . date('Y-m') . '.php';
    if (!is_file($file)) {
        @file_put_contents($file, "<?php exit; __halt_compiler();\n", LOCK_EX);
    }
    $row = [
        'time' => date('c'), 'tel' => $tel, 'via' => $via, 'car' => $car, 'class' => $cls, 'class_name' => $clsName,
        'services' => $services, 'sum' => $sum, 'photos' => count($photos), 'telegram' => $sentTg, 'mail' => $sentMail,
    ];
    $json = json_encode($row, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_INVALID_UTF8_SUBSTITUTE);
    if ($json !== false) {
        @file_put_contents($file, $json . "\n", FILE_APPEND | LOCK_EX);
    }
}

if ($sentTg || $sentMail) {
    out(true);
}
/* Уведомить студию не удалось: посетитель увидит просьбу позвонить или написать. */
out(false, ($token === '' || $chatId === '') && $mailTo === '' ? 'config' : 'delivery', 502);
