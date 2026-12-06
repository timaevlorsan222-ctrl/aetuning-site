(function(){
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var top = document.querySelector('.top'), sheen = document.querySelector('.sheen');

  /* Полоса прокрутки и блик по металлу фона */
  function prog(){
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? window.scrollY / h : 0;
    top.style.setProperty('--p', p.toFixed(4));
    if (!reduce) sheen.style.setProperty('--sx', (-25 + 50 * p).toFixed(2) + '%');
  }
  window.addEventListener('scroll', prog, {passive:true}); prog();

  /* Свет по гравировке: один проход при загрузке, дальше за курсором */
  var mark = document.getElementById('heroMark');
  if (!reduce) {
    var t0 = null;
    function run(ts){
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / 2400), e = 1 - Math.pow(1 - p, 3);
      mark.style.setProperty('--lx', (-70 + 120 * e) + '%');
      if (p < 1) requestAnimationFrame(run);
    }
    setTimeout(function(){ requestAnimationFrame(run); }, 250);
    mark.addEventListener('pointermove', function(ev){
      var r = mark.getBoundingClientRect();
      mark.style.setProperty('--lx', (-50 + (ev.clientX - r.left) / r.width * 80) + '%');
    });
  } else { mark.style.setProperty('--lx', '10%'); }

  /* До/после: ракель */
  document.querySelectorAll('.ba').forEach(function(ba){
    var range = ba.querySelector('input');
    range.addEventListener('input', function(){ ba.style.setProperty('--pos', range.value + '%'); });
  });

  /* Появление при скролле: маска для заголовков, косая шторка для фото.
     Прячем только то, что ниже первого экрана, поэтому без скрипта всё видно. */
  document.querySelectorAll('[data-mask]').forEach(function(h){
    h.classList.add('rv-mask');
    h.innerHTML = '<span class="ri">' + h.innerHTML + '</span>';
  });
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, {rootMargin: '0px 0px -12% 0px'});
    document.querySelectorAll('[data-mask],[data-wipe]').forEach(function(el){
      if (el.getBoundingClientRect().top > window.innerHeight * 0.9) { el.classList.add('pre'); io.observe(el); }
    });
  }

  /* След протектора */
  var track = document.getElementById('track');
  var lines = [document.getElementById('t1'), document.getElementById('t2')];
  var len = lines[0].getTotalLength();
  var mask = document.createElementNS('http://www.w3.org/2000/svg','mask'); mask.id = 'tm';
  var mpath = document.createElementNS('http://www.w3.org/2000/svg','path');
  mpath.setAttribute('d','M-20 104 C 260 104, 420 26, 700 38 S 1080 100, 1220 78');
  mpath.setAttribute('fill','none'); mpath.setAttribute('stroke','#fff'); mpath.setAttribute('stroke-width','60');
  mpath.style.strokeDasharray = len; mpath.style.strokeDashoffset = reduce ? 0 : len;
  mask.appendChild(mpath); track.insertBefore(mask, track.firstChild);
  lines.forEach(function(l){ l.setAttribute('mask','url(#tm)'); });
  function onScroll(){
    if (reduce) return;
    var r = track.getBoundingClientRect(), vh = window.innerHeight;
    var p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.7)));
    mpath.style.strokeDashoffset = len * (1 - p);
  }
  window.addEventListener('scroll', onScroll, {passive:true}); onScroll();


  /* Квиз: класс авто, услуги, контакт */
  var items = [
    ['Мойка', [1100, 1300, 1500, 1700]], ['Полировка кузова', [12000, 13000, 14000, 18000]], ['Керамика', [5000, 7000, 8000, 10000]],
    ['Экспресс-химчистка', [4000, 4200, 4400, 5000]], ['Комплексная химчистка', [12000, 15000, 18000, 20000]], ['Бронеплёнка', 15000],
    ['Цветной полиуретан', 15000], ['Тонировка', 5000], ['Антихром', 4000], ['Шумоизоляция', 15000],
    ['Звёздное небо', 20000], ['Карбон', 40000], ['Удаление вмятин', 2500], ['Локальная покраска', 5000]
  ];
  /* Цены: четырёхзначные без пробела (9000), пятизначные с неразрывным (15 000), знак рубля тише числа */
  var fmt = function(n){ var s = n < 10000 ? String(n) : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); return s + '\u00a0<span class="rub">₽</span>'; };
  var P = function(n){ return '<span class="ot">от</span> ' + fmt(n); };
  var opts = document.getElementById('opts');
  items.forEach(function(it, i){
    var d = document.createElement('div'); d.className = 'opt';
    d.innerHTML = '<input type="checkbox" id="o' + i + '" value="' + i + '"><label for="o' + i + '"><span>' + it[0] + '</span><span class="qp"></span></label>';
    opts.appendChild(d);
  });
  var qCls = function(){ var c = document.querySelector('input[name=cls]:checked'); return c ? +c.value - 1 : 0; };
  var qPrice = function(it){ return Array.isArray(it[1]) ? it[1][qCls()] : it[1]; };
  var qPrices = function(){ opts.querySelectorAll('.opt').forEach(function(d, i){ d.querySelector('.qp').innerHTML = P(qPrice(items[i])); }); };
  qPrices();
  var sum = document.getElementById('sum'), note = document.getElementById('sumNote');
  function recalc(){
    var s = 0, n = 0;
    opts.querySelectorAll('input:checked').forEach(function(c){ s += qPrice(items[+c.value]); n++; });
    sum.innerHTML = n ? P(s) : '0\u00a0<span class="rub">₽</span>';
    document.getElementById('sum2').innerHTML = sum.innerHTML;
    note.textContent = n ? 'Это примерная стоимость для вашего класса машины. Итоговая зависит от её состояния.' : 'Отметьте хотя бы одну услугу';
    return n;
  }
  opts.addEventListener('change', recalc); recalc();
  var step = 0, panes = document.querySelectorAll('.qstep'), bars = document.querySelectorAll('.qbar span');
  var back = document.getElementById('qBack'), next = document.getElementById('qNext'), send = document.getElementById('qSend');
  var msg = document.getElementById('qMsg'), label = document.getElementById('qLabel');
  var titles = ['Какая у вас машина', 'Что сделать', 'Куда прислать расчёт'];
  function show(i){
    step = i;
    panes.forEach(function(p, k){ p.classList.toggle('on', k === i); });
    bars.forEach(function(b, k){ b.classList.toggle('on', k <= i); });
    label.textContent = 'Шаг ' + (i + 1) + ' из 3. ' + titles[i];
    back.hidden = i === 0; next.hidden = i !== 1 || !recalc(); send.hidden = i !== 2;
    msg.className = 'qmsg'; msg.textContent = '';
  }
  function warn(t){ msg.className = 'qmsg on'; msg.textContent = t; }
  next.addEventListener('click', function(){
    if (step === 0 && !document.querySelector('input[name=cls]:checked')) return warn('Выберите класс машины.');
    if (step === 1 && !recalc()) return warn('Отметьте хотя бы одну услугу.');
    show(step + 1);
  });
  back.addEventListener('click', function(){ show(step - 1); });
  /* Класс машины: выбрали и сразу дальше. Услуги можно отметить несколько, поэтому там кнопка «Получить расчёт» */
  document.querySelectorAll('input[name=cls]').forEach(function(r){
    r.addEventListener('click', function(){ setTimeout(function(){ if (step === 0) show(1); }, 260); });
    r.addEventListener('change', function(){ qPrices(); recalc(); });
  });
  opts.addEventListener('change', function(){ if (step === 1) next.hidden = !recalc(); });
  var file = document.getElementById('photo'), files = document.getElementById('files');
  file.addEventListener('change', function(){ files.textContent = file.files.length ? 'Прикреплено фото: ' + file.files.length : ''; });
  /* Заявка уходит в send.php: он записывает её на сервере и уведомляет студию. На тестовом адресе github.io сервера нет, поэтому там заявка не отправляется */
  var quizStart = Date.now(), sending = false, sent = false, MAXF = 5, MAXMB = 8;
  var sendLabel = send.textContent;
  document.getElementById('quiz').addEventListener('submit', function(e){
    e.preventDefault();
    if (sending || sent) return;
    var tel = document.getElementById('tel').value.trim(), ok = document.getElementById('ok').checked;
    if (tel.replace(/\D/g, '').length < 10) return warn('Укажите телефон с кодом, чтобы мы могли связаться.');
    if (!ok) return warn('Отметьте согласие на обработку персональных данных.');
    var fl = [].slice.call(file.files);
    if (fl.length > MAXF) return warn('Можно прикрепить не больше ' + MAXF + ' фото.');
    if (fl.some(function(f){ return f.size > MAXMB * 1048576; })) return warn('Каждое фото должно быть не больше ' + MAXMB + ' МБ.');
    var cls = document.querySelector('input[name=cls]:checked'), via = document.querySelector('input[name=via]:checked');
    var svc = [], total = 0;
    opts.querySelectorAll('input:checked').forEach(function(c){ var it = items[+c.value], pr = qPrice(it); total += pr; svc.push(it[0] + ' — от ' + pr + ' ₽'); });
    var fd = new FormData();
    fd.append('cls', cls ? cls.value : '');
    fd.append('cls_name', cls ? cls.parentNode.querySelector('label span').textContent : '');
    fd.append('services', svc.join('\n'));
    fd.append('sum', String(total));
    fd.append('car', document.getElementById('car').value.trim());
    fd.append('tel', tel);
    fd.append('via', via ? via.value : '');
    fd.append('consent', '1');
    fd.append('site', document.getElementById('hp').value);
    fd.append('t', String(Math.round((Date.now() - quizStart) / 1000)));
    fl.forEach(function(f){ fd.append('photo[]', f, f.name); });
    if (/(^|\.)github\.io$/.test(location.hostname)) {
      msg.className = 'qmsg on done';
      msg.textContent = 'Это тестовая версия сайта: заявка не отправлена. На рабочем сайте она придёт в студию.';
      return;
    }
    var fail = function(){
      msg.className = 'qmsg on';
      msg.textContent = 'Не получилось отправить заявку. Позвоните нам или напишите в WhatsApp или Telegram.';
    };
    sending = true; send.disabled = true; send.textContent = 'Отправляем…';
    msg.className = 'qmsg'; msg.textContent = '';
    fetch('send.php', {method: 'POST', body: fd})
      .then(function(r){ return r.json(); })
      .then(function(d){
        if (d && d.ok) {
          sent = true;
          msg.className = 'qmsg on done';
          msg.textContent = 'Заявка отправлена. Свяжемся с вами тем способом, который вы выбрали.';
        } else fail();
      })
      .catch(fail)
      .then(function(){ sending = false; send.disabled = sent; send.textContent = sent ? 'Заявка отправлена' : sendLabel; });
  });

  /* Полоса света один раз проходит по первому блоку и исчезает */
  if (!reduce) document.getElementById('first').classList.add('sweep');

  /* Свет проходит по всему листу при загрузке */
  if (!reduce) {
    sheen.style.setProperty('--sx', '-75%');
    requestAnimationFrame(function(){ requestAnimationFrame(function(){
      sheen.style.transition = 'transform 2.4s cubic-bezier(.2,.7,.1,1)'; prog();
      setTimeout(function(){ sheen.style.transition = ''; }, 2500);
    }); });
  }

  /* Окно услуги */
  var TODO = '<span class="todo">уточняем</span>';
  var SVC = {
    moyka: {t:'Мойка', p:P(1100), q:0, l:'Двухфазная и трёхфазная мойка кузова с ковриками и комплексы — от «Премиум» до сезонного. Дополнительно моем двигатель и днище, сушим кузов турбосушкой, убираем битум, смолу и следы насекомых, чистим диски и черним резину. Моем и мотоциклы.', s:[['Двухфазная мойка',P(1100)],['Трёхфазная мойка',P(1900)],['Комплексы',P(2400)],['Мотоциклы',P(1000)]]},
    polirovka: {t:'Полировка и керамика', p:P(12000), q:1, l:'Полировка убирает мелкие царапины, следы от моек и мутность — лак снова глубокий и блестящий. Керамика сверху закрепляет результат: грязь хуже прилипает, машину проще мыть, блеск держится дольше.', s:[['Глянцевая полировка',P(12000)],['Глубокая полировка',P(25000)],['Керамика',P(5000)],['На видео','BMW E34 4.6 после полировки и керамики']]},
    bronplenka: {t:'Бронеплёнка', p:P(15000), q:5, l:'Прозрачная плёнка, которую почти не видно на кузове. Сколы от камней, песок и реагенты достаются ей, а лак под ней остаётся целым. Можно оклеить только зоны риска — капот, бампер, фары, зеркала — или всю машину.', s:[['Защищает от','сколов, песка, реагентов'],['Варианты','зоны риска или вся машина'],['На фото','Porsche Cayenne: оклейка передней части']]},
    poliuretan: {t:'Цветной полиуретан', p:P(15000), q:6, l:'Меняем цвет машины плёнкой, которая защищает лак так же, как прозрачная бронеплёнка. Заводская краска остаётся под ней нетронутой, а когда захочется вернуть цвет, плёнку можно снять.', s:[['На фото','BMW G20 целиком в цветном полиуретане'],['Ещё пример','Mercedes E-класс на первом экране']]},
    himchistka: {t:'Химчистка и уход за салоном', p:P(4000), q:3, l:'Чистим сиденья, потолок, пол, двери и багажник, выводим пятна и неприятные запахи — садиться в машину снова приятно. Бережно чистим кожу и ухаживаем за ней кондиционером или бальзамом. Потёртую кожу восстанавливаем. Примеры — в «До и после», вкладка «Салон».', s:[['Экспресс-химчистка',P(4000)],['Комплексная химчистка',P(12000)],['Химчистка потолка',P(3000)],['Реставрация кожи','оценим по фото']]},
    tonirovka: {t:'Тонировка', p:P(5000), q:7, l:'В салоне меньше солнца и бликов, вам — больше приватности, а обивка меньше выгорает. Плёнку подбираем с нужной светопропускаемостью. Тонируем и оптику: фары и задние фонари.', s:[['Стёкла','задняя полусфера, боковые, лобовое'],['Оптика','фары и задние фонари'],['На фото','Mercedes S-класс в нашей студии']]},
    salon: {t:'Перешив и стайлинг салона', p:P(15000), q:10, l:'Делаем салон таким, каким вы его задумали: перешиваем сиденья, руль и потолок, ставим звёздное небо и контурную подсветку, отделываем детали под карбон или дерево.', s:[['Звёздное небо',P(20000)],['Контурная подсветка',P(15000)],['Перешив салона',P(35000)]],
      g:[['star2','Звёздное небо вокруг панорамной крыши'],['star1','Звёздное небо в потолке над задними сиденьями']]}
  };
  var dlg = document.getElementById('svcDlg'), cur = null;
  function openSvc(row){
    var d = SVC[row.dataset.svc]; if (!d) return; cur = d;
    document.getElementById('dlgTitle').textContent = d.t;
    document.getElementById('dlgPrice').innerHTML = d.p;
    document.getElementById('dlgLong').textContent = d.l;
    var dp = document.getElementById('dlgPic'); dp.innerHTML = row.querySelector('.pic').innerHTML;
    var dv = dp.querySelector('video'); if (dv) { dv.removeAttribute('data-lazyplay'); if (!reduce) { dv.preload = 'auto'; dv.play().catch(function(){}); } }
    document.getElementById('dlgSpec').innerHTML = d.s.map(function(x){ return '<div class="groove-b"><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('');
    var old = dlg.querySelector('.dlg-gal'); if (old) old.remove();
    if (d.g) {
      var gw = document.createElement('div'); gw.className = 'dlg-gal';
      gw.innerHTML = '<p>Наши работы</p>' + d.g.map(function(x){ return '<button class="sky-ph" type="button" data-lb="svc" data-src="img/' + x[0] + '.jpg" data-cap="' + x[1] + '" aria-label="Открыть фото: ' + x[1] + '"><img src="img/' + x[0] + '.jpg" alt="' + x[1] + '" loading="lazy"><span class="zoom" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.3 15.3 20 20M10.5 7.5v6M7.5 10.5h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span></button>'; }).join('');
      document.getElementById('dlgSpec').after(gw);
    }
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function closeSvc(){ if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  document.querySelectorAll('.svc-row[data-svc]').forEach(function(row){
    row.addEventListener('click', function(){ openSvc(row); });
    row.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSvc(row); } });
  });
  document.getElementById('dlgClose').addEventListener('click', closeSvc);
  dlg.addEventListener('click', function(e){ if (e.target === dlg) closeSvc(); });
  document.getElementById('dlgCalc').addEventListener('click', function(){
    closeSvc();
    if (cur) { var box = document.getElementById('o' + cur.q); if (box) { box.checked = true; recalc(); } }
    document.getElementById('raschet').scrollIntoView({behavior: reduce ? 'auto' : 'smooth'});
  });


  /* Окно машины: галерея и список работ */
  var CARS = {
    e34: {t:'BMW E34 4.6', s:'Эксклюзивный проект клиента. В России такая одна.', q:[0],
      ph:[['e34_34','BMW E34 4.6 в студии под шестигранными лампами'],['e34_hood','Капот после полировки: в лаке отражаются лампы'],['e34_trunk','Крышка багажника после полировки'],['e34_fw','Переднее колесо BBS'],['e34_rw','Заднее крыло и колесо BBS'],['e34_lamp','Задний фонарь и бампер крупно'],['e34_brake','Суппорт Brembo за спицами диска']],
      d:['Глубокая полировка кузова','Керамика по лаку','Химчистка дисков']},
    g20: {t:'BMW 3 серии G20', s:'Целиком в цветном защитном полиуретане, с полным разбором машины.', q:[9,1],
      ph:[['g20_34','BMW G20 в цветном полиуретане, вид спереди сбоку'],['g20_front','BMW G20 спереди'],['g20_side','Заднее крыло и колесо'],['g20_rear','BMW G20 сзади'],['g20_head','Фара крупно'],['g20_wheel','Переднее крыло и колесо']],
      d:['Подготовка кузова и обвесов под оклейку','Полный разбор автомобиля','Оклейка целиком цветным защитным полиуретаном VEGA PPF','Нанесение керамики','Химчистка салона']},
    w213: {t:'Mercedes-Benz E-класс', s:'Целиком в цветном полиуретане, капот из настоящего карбона.', q:[9,10],
      ph:[['w213_34','Mercedes E-класс у ворот студии на закате'],['w213_front','Mercedes E-класс спереди'],['w213_rear','Задняя часть: плёнка меняет оттенок на свету'],['w213_head','Фара и капот из карбона'],['w213_carbon','Карбоновый капот крупно']],
      d:['Оклейка кузова целиком цветным полиуретаном','Капот из настоящего карбона']},
    gts: {t:'Porsche Cayenne GTS', s:'Затонировали фары и задние фонари плёнкой.', q:[3],
      ph:[['gts_rear','Porsche Cayenne GTS сзади: затонированные фонари'],['gts_front','Porsche Cayenne GTS спереди: затонированные фары']],
      d:['Тонировка фар','Тонировка задних фонарей']}
  };
  var carDlg = document.getElementById('carDlg'), gal = document.getElementById('carGal'), curCar = null;
  var cPrev = document.getElementById('carPrev'), cNext = document.getElementById('carNext'), cCnt = document.getElementById('carCnt');
  function galStep(){ var a = gal.children[0]; return a ? a.offsetWidth + 8 : 1; }
  function galState(){
    var n = gal.children.length, i = Math.min(n - 1, Math.round(gal.scrollLeft / galStep()));
    cCnt.textContent = 'Фото ' + (i + 1) + ' из ' + n;
    cPrev.disabled = gal.scrollLeft <= 2;
    cNext.disabled = gal.scrollLeft >= gal.scrollWidth - gal.clientWidth - 2;
  }
  gal.addEventListener('scroll', galState, {passive:true});
  cPrev.addEventListener('click', function(){ gal.scrollBy({left: -galStep(), behavior: reduce ? 'auto' : 'smooth'}); });
  cNext.addEventListener('click', function(){ gal.scrollBy({left: galStep(), behavior: reduce ? 'auto' : 'smooth'}); });
  function openCar(key){
    var c = CARS[key]; if (!c) return; curCar = c;
    document.getElementById('carTitle').textContent = c.t;
    document.getElementById('carSub').textContent = c.s;
    gal.innerHTML = c.ph.map(function(p, i){
      return '<img src="img/' + p[0] + '.jpg" alt="' + p[1] + '" width="960" height="1280"' + (i > 2 ? ' loading="lazy"' : '') + '>';
    }).join('');
    document.getElementById('carDid').innerHTML = c.d.map(function(x){ return '<li class="groove-b">' + x + '</li>'; }).join('');
    var note = document.getElementById('carNote'); note.hidden = !c.n; note.textContent = c.n || '';
    if (carDlg.showModal) carDlg.showModal(); else carDlg.setAttribute('open', '');
    gal.scrollLeft = 0; galState();
  }
  function closeCar(){ if (carDlg.close) carDlg.close(); else carDlg.removeAttribute('open'); }
  document.querySelectorAll('.car.is-case').forEach(function(card){
    card.addEventListener('click', function(){ openCar(card.dataset.car); });
    card.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCar(card.dataset.car); } });
  });
  window.addEventListener('resize', function(){ if (carDlg.open) galState(); });
  document.getElementById('carClose').addEventListener('click', closeCar);
  carDlg.addEventListener('click', function(e){ if (e.target === carDlg) closeCar(); });

  /* Лента машин: медленно едет вправо до конца, потом обратно. Без копий карточек; пауза, когда её трогают */
  var cars = document.getElementById('cars');
  if (cars && !reduce) {
    (function(){
      var cpos = cars.scrollLeft, clast = null, cdir = 1, pauseUntil = 0, SPEED = 0.04;
      function hold(ms){ pauseUntil = performance.now() + ms; }
      ['pointerdown','touchstart','wheel'].forEach(function(ev){ cars.addEventListener(ev, function(){ hold(4000); }, {passive:true}); });
      cars.addEventListener('pointerenter', function(e){ if (e.pointerType === 'mouse') pauseUntil = Infinity; });
      cars.addEventListener('pointerleave', function(e){ if (e.pointerType === 'mouse' && !carDlg.open) hold(600); });
      cars.addEventListener('click', function(e){ if (e.target.closest('.is-case')) pauseUntil = Infinity; });
      carDlg.addEventListener('close', function(){ hold(1500); });
      (function carTick(ts){
        if (clast !== null) {
          var max = cars.scrollWidth - cars.clientWidth;
          if (ts > pauseUntil && max > 0) {
            cpos += (ts - clast) * SPEED * cdir;
            if (cpos >= max) { cpos = max; cdir = -1; hold(1800); }
            else if (cpos <= 0) { cpos = 0; cdir = 1; hold(1800); }
            cars.scrollLeft = cpos;
          } else { cpos = cars.scrollLeft; }
        }
        clast = ts; requestAnimationFrame(carTick);
      })(performance.now());
    })();
  }

  /* Первый экран: машины сменяют друг друга */
  (function(){
    var box = document.getElementById('heroShow'); if (!box) return;
    var slides = box.querySelectorAll('.hs'), dots = box.querySelectorAll('.hs-dots button'), cur = 0, timer = null, vis = true, DUR = 6000;
    /* Картинки слайдов 2–4 грузятся не вместе с первым экраном: следующая подставляется заранее, пока показан текущий слайд */
    function prime(s){ var im = s && s.querySelector('img[data-src]'); if (im) { im.src = im.dataset.src; im.removeAttribute('data-src'); } }
    var warm = function(){ setTimeout(function(){ prime(slides[1]); }, 1200); };
    if (document.readyState === 'complete') warm(); else window.addEventListener('load', warm);
    function plan(){ clearTimeout(timer); if (!reduce && vis && !document.hidden) timer = setTimeout(function(){ go(cur + 1); }, DUR); }
    function go(i){
      slides[cur].classList.remove('on'); dots[cur].classList.remove('on');
      cur = (i + slides.length) % slides.length;
      slides[cur].classList.add('on'); void dots[cur].offsetWidth; dots[cur].classList.add('on');
      slides.forEach(function(s, k){ var v = s.querySelector('video'); if (!v) return; if (k === cur && !reduce) { try { v.currentTime = 0; } catch (e) {} v.play().catch(function(){}); } else v.pause(); });
      prime(slides[cur]); prime(slides[(cur + 1) % slides.length]);
      plan();
    }
    dots.forEach(function(d, i){ d.addEventListener('click', function(){ go(i); }); });
    var sx = null;
    box.addEventListener('touchstart', function(e){ sx = e.touches[0].clientX; }, {passive:true});
    box.addEventListener('touchend', function(e){ if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1)); sx = null; }, {passive:true});
    if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ vis = es[0].isIntersecting; if (vis) plan(); else clearTimeout(timer); }, {threshold: .2}).observe(box);
    document.addEventListener('visibilitychange', function(){ if (document.hidden) clearTimeout(timer); else plan(); });
    var n1 = slides[1] && slides[1].querySelector('img'); if (n1) n1.loading = 'eager';
    dots[0].classList.add('on'); plan();
  })();


  /* Видео: первый экран и полировка. При «уменьшить движение» стоит постер */
  var hv = document.getElementById('heroVid');
  if (hv && reduce) { hv.removeAttribute('autoplay'); hv.pause(); }
  var lazyVids = document.querySelectorAll('video[data-lazyplay]');
  if (!reduce && 'IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function(es){
      es.forEach(function(e){
        var v = e.target;
        if (e.isIntersecting) { v.preload = 'auto'; v.play().catch(function(){}); } else { v.pause(); }
      });
    }, {threshold: .25});
    lazyVids.forEach(function(v){ vio.observe(v); });
  }

  /* Маршрут: на телефоне открываем Яндекс Навигатор, если его нет, то Яндекс Карты */
  var NAVI = 'yandexnavi://build_route_on_map?lat_to=60.067030&lon_to=30.293096';
  var touch = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  document.querySelectorAll('.js-route').forEach(function(a){
    a.addEventListener('click', function(e){
      if (!touch) return;
      e.preventDefault();
      var t0 = Date.now(), fallback = a.href;
      window.location.href = NAVI;
      setTimeout(function(){ if (!document.hidden && Date.now() - t0 < 2600) window.location.href = fallback; }, 1600);
    });
  });

  /* Персональные данные: черновик политики и согласия */
  var pol = document.getElementById('policyDlg');
  document.querySelectorAll('.js-policy').forEach(function(a){
    a.addEventListener('click', function(e){ e.preventDefault(); if (pol.showModal) pol.showModal(); else pol.setAttribute('open', ''); });
  });
  function closePol(){ if (pol.close) pol.close(); else pol.removeAttribute('open'); }
  document.getElementById('polClose').addEventListener('click', closePol);
  pol.addEventListener('click', function(e){ if (e.target === pol) closePol(); });

  /* До и после: вкладки Кузов / Салон / Мотор и шумка */
  var chips = document.querySelectorAll('.wchips button'), cases = document.querySelectorAll('#raboty .case');
  /* ===== Карусель-витрина: главная карточка крупно по центру, соседние меньше и темнее ===== */
  function makeCF(root, cfg){
    var view = root.querySelector('.cf-view'), track = root.querySelector('.cf-track'), act = 0, swiped = false;
    var live = function(){ return !cfg.active || cfg.active(); };
    var all = [].slice.call(track.children);
    var ARW = function(d){ return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; };
    var nav = document.createElement('div'); nav.className = 'cf-nav';
    nav.innerHTML = '<button class="cf-arr" type="button" aria-label="Предыдущая">' + ARW('M15 5l-7 7 7 7') + '</button><div class="cf-dots"></div><button class="cf-arr" type="button" aria-label="Следующая">' + ARW('M9 5l7 7-7 7') + '</button>';
    root.appendChild(nav);
    var prev = nav.children[0], dots = nav.children[1], next = nav.children[2];
    if (cfg.cap) root.insertBefore(cfg.cap, nav);
    function vis(){ return all.filter(function(c){ return !c.hidden; }); }
    function buildDots(){
      dots.innerHTML = '';
      var v = vis();
      v.forEach(function(c, k){
        var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', (k + 1) + ' из ' + v.length); b.innerHTML = '<i></i>';
        b.addEventListener('click', function(){ go(k); }); dots.appendChild(b);
      });
    }
    function layout(){
      if (!live()) {
        all.forEach(function(c){ c.classList.remove('on'); c.style.width = ''; c.style.height = ''; c.removeAttribute('inert'); });
        track.style.transform = ''; track.style.gap = ''; view.style.height = ''; nav.hidden = true;
        if (cfg.cap) cfg.cap.hidden = true;
        if (cfg.change) cfg.change(null); return;
      }
      nav.hidden = false; if (cfg.cap) cfg.cap.hidden = false;
      var v = vis(), W = view.clientWidth, s = cfg.size(W), x = 0;
      v.forEach(function(c, k){
        var on = k === act;
        c.classList.toggle('on', on);
        c.style.width = (on ? s.wa : s.wn) + 'px';
        c.style.height = (on ? s.ha : s.hn) + 'px';
        if (on) c.removeAttribute('inert'); else c.setAttribute('inert', '');
        if (k < act) x += s.wn + s.gap;
      });
      track.style.gap = s.gap + 'px';
      view.style.height = (s.ha + 36) + 'px';
      /* в начале и в конце не оставляем пустоту: первая карточка встаёт к краю колонки */
      var wr = root.closest('.wrap'), pad = wr ? parseFloat(getComputedStyle(wr).paddingLeft) || 0 : 0;
      var T = (v.length - 1) * (s.wn + s.gap) + s.wa, tx = W / 2 - x - s.wa / 2;
      if (T + 2 * pad <= W) tx = (W - T) / 2; else tx = Math.min(pad, Math.max(W - pad - T, tx));
      view.classList.toggle('at-start', tx >= pad - 1);
      view.classList.toggle('at-end', tx <= W - pad - T + 1);
      track.style.transform = 'translateX(' + Math.round(tx) + 'px)';
      prev.disabled = act === 0; next.disabled = act === v.length - 1;
      [].forEach.call(dots.children, function(d, k){ d.classList.toggle('on', k === act); });
      if (cfg.change) cfg.change(v[act], act, v.length);
    }
    function go(k){ act = Math.max(0, Math.min(vis().length - 1, k)); layout(); }
    prev.addEventListener('click', function(){ go(act - 1); });
    next.addEventListener('click', function(){ go(act + 1); });
    /* нажали на соседнюю карточку: она становится главной, ничего не открываем */
    track.addEventListener('click', function(e){
      if (!live()) return;
      var c = e.target.closest('.cf-track > *');
      if (swiped) { e.stopPropagation(); e.preventDefault(); swiped = false; return; }
      if (c && !c.classList.contains('on')) { e.stopPropagation(); e.preventDefault(); go(vis().indexOf(c)); }
    }, true);
    /* соседние карточки неактивны (inert), поэтому клики по ним ловим на дорожке */
    view.addEventListener('click', function(e){
      if (!live() || e.target.closest('.cf-track > .on')) return;
      var r = e.clientX, v = vis(), best = -1, bd = 1e9;
      v.forEach(function(c, k){ var b = c.getBoundingClientRect(); var d = Math.abs((b.left + b.right) / 2 - r); if (d < bd) { bd = d; best = k; } });
      if (swiped) { swiped = false; return; }
      if (best >= 0 && best !== act) go(best);
    });
    /* свайп пальцем и перетаскивание мышью */
    var sx = null, sy = null;
    view.addEventListener('pointerdown', function(e){ if (!live() || e.target.closest('input[type=range], .seg')) { sx = null; return; } sx = e.clientX; sy = e.clientY; });
    view.addEventListener('pointerup', function(e){
      if (sx === null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { swiped = true; go(act + (dx < 0 ? 1 : -1)); setTimeout(function(){ swiped = false; }, 60); }
    });
    view.addEventListener('pointercancel', function(){ sx = null; });
    root.addEventListener('keydown', function(e){
      if (!live() || e.target.matches('input[type=range]')) return;
      if (e.key === 'ArrowLeft') go(act - 1); else if (e.key === 'ArrowRight') go(act + 1);
    });
    var rw = 0; window.addEventListener('resize', function(){ if (view.clientWidth !== rw) { rw = view.clientWidth; layout(); } });
    if (cfg.mq && cfg.mq.addEventListener) cfg.mq.addEventListener('change', layout);
    buildDots(); layout(); rw = view.clientWidth;
    return { reset: function(){ act = 0; buildDots(); layout(); }, go: go };
  }

  /* Услуги: на телефоне карусель, на планшете и компьютере строки. Видео полировки играет, когда его видно */
  var cfSvc = document.querySelector('.cf-svc');
  if (cfSvc) {
    var svcIn = false, svcAct = null, svcMQ = window.matchMedia('(max-width:599px)');
    var svcVideo = function(){ cfSvc.querySelectorAll('video').forEach(function(v){
      var row = v.closest('.svc-row'), go = !reduce && (svcMQ.matches ? (svcIn && row === svcAct) : v._seen);
      if (go) { v.preload = 'auto'; v.play().catch(function(){}); } else v.pause();
    }); };
    if ('IntersectionObserver' in window) {
      var svcVIO = new IntersectionObserver(function(es){ es.forEach(function(e){ e.target._seen = e.isIntersecting; }); svcVideo(); }, {threshold: .35});
      cfSvc.querySelectorAll('video').forEach(function(v){ svcVIO.observe(v); });
    }
    makeCF(cfSvc, {
      active: function(){ return svcMQ.matches; }, mq: svcMQ,
      size: function(W){
        /* высота = фото 4:3 + панель с текстом */
        var wa, ih = W < 600 ? 196 : 206, ha;
        if (W < 600) { wa = Math.round(Math.min(W * .8, 340)); ha = Math.round(wa * .75) + ih; return {wa: wa, ha: ha, wn: Math.round(wa * .42), hn: Math.round(ha * .78), gap: 8}; }
        wa = W < 1000 ? 360 : 400; ha = Math.round(wa * .75) + ih;
        return {wa: wa, ha: ha, wn: W < 1000 ? 150 : 170, hn: Math.round(ha * .78), gap: W < 1000 ? 10 : 12};
      },
      change: function(c){ svcAct = c; svcVideo(); }
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ svcIn = es[0].isIntersecting; svcVideo(); }, {threshold: .2}).observe(cfSvc);
  }

  /* До и после: вкладки Кузов / Салон / Мотор и шумка, внутри карусель */
  var chips = document.querySelectorAll('.wchips button'), cases = document.querySelectorAll('#raboty .case');
  var cfCasesRoot = document.querySelector('.cf-cases'), cfCases = null, casesMQ = window.matchMedia('(max-width:599px)'), curCat = 'kuzov';
  if (cfCasesRoot) {
    var cap = document.createElement('div'); cap.className = 'cf-cap'; cap.setAttribute('aria-live', 'polite');
    cap.innerHTML = '<span class="cf-num"></span><h3></h3><p></p>';
    cfCases = makeCF(cfCasesRoot, {
      cap: cap, active: function(){ return casesMQ.matches; }, mq: casesMQ,
      size: function(W){
        var wa, r = 8 / 9;
        if (W < 600) { wa = Math.round(W * .84); return {wa: wa, ha: Math.round(wa * r), wn: Math.round(wa * .3), hn: Math.round(wa * r * .8), gap: 8}; }
        wa = Math.min(620, Math.round(W * .56)); return {wa: wa, ha: Math.round(wa * r), wn: Math.round(wa * .28), hn: Math.round(wa * r * .8), gap: 12};
      },
      change: function(c, k, n){
        if (!c) return;
        cap.querySelector('.cf-num').textContent = (k + 1) + ' / ' + n;
        cap.querySelector('h3').textContent = c.querySelector('h3').textContent;
        cap.querySelector('p').textContent = (c.querySelector('.cap') || {textContent: ''}).textContent;
      }
    });
  }
  /* На телефоне все работы вкладки в карусели; на планшете и компьютере сетка: 4 или 6 штук и кнопка «Показать ещё» */
  function setCat(c){
    curCat = c;
    chips.forEach(function(b){ b.setAttribute('aria-pressed', b.dataset.cat === c ? 'true' : 'false'); });
    var lim = window.matchMedia('(min-width:900px)').matches ? 6 : 4, k = 0, extra = 0, total = 0;
    cases.forEach(function(el){ if (el.dataset.cat === c) total++; });
    if (casesMQ.matches || total <= lim + 1) lim = total;
    cases.forEach(function(el){ var inCat = el.dataset.cat === c; if (inCat) k++; el.hidden = !inCat || k > lim; if (inCat && k > lim) extra++; });
    var wm = document.getElementById('wMore'); if (wm) { wm.hidden = !extra; wm.textContent = 'Показать ещё ' + extra; }
    if (cfCases) cfCases.reset();
  }
  (function(){
    var wm = document.getElementById('wMore'); if (!wm) return;
    wm.addEventListener('click', function(){ cases.forEach(function(el){ if (el.dataset.cat === curCat) el.hidden = false; }); wm.hidden = true; if (cfCases) cfCases.reset(); });
    if (casesMQ.addEventListener) casesMQ.addEventListener('change', function(){ setCat(curCat); });
  })();

  /* ===== Меню ===== */
  var menu = document.getElementById('menu'), burger = document.querySelector('.burger');
  if (menu && burger) {
    var setMenu = function(open){
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.querySelector('.bt').textContent = open ? 'Закрыть' : 'Меню';
      if (open) {
        var tb = document.querySelector('.top'); if (tb) menu.style.top = Math.max(0, Math.round(tb.getBoundingClientRect().bottom)) + 'px';
        menu.hidden = false; document.documentElement.classList.add('menu-open');
        requestAnimationFrame(function(){ requestAnimationFrame(function(){ menu.classList.add('open'); }); });
      } else {
        menu.classList.remove('open'); document.documentElement.classList.remove('menu-open');
        setTimeout(function(){ if (!menu.classList.contains('open')) menu.hidden = true; }, 320);
      }
    };
    burger.addEventListener('click', function(){ setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
    var topLogo = document.querySelector('.top a[href="#top"]');
    if (topLogo) topLogo.addEventListener('click', function(){ if (burger.getAttribute('aria-expanded') === 'true') setMenu(false); });
    window.addEventListener('resize', function(){ if (menu.classList.contains('open')) { var tb = document.querySelector('.top'); if (tb) menu.style.top = Math.max(0, Math.round(tb.getBoundingClientRect().bottom)) + 'px'; } });
    menu.addEventListener('click', function(e){ if (e.target.closest('.menu-list a')) setMenu(false); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && menu.classList.contains('open')) setMenu(false); });
    /* подсвечиваем раздел, который сейчас на экране */
    var mLinks = [].slice.call(menu.querySelectorAll('.menu-list a'));
    var mSecs = mLinks.map(function(a){ return document.getElementById(a.getAttribute('href').slice(1)); });
    if ('IntersectionObserver' in window) {
      var spy = new IntersectionObserver(function(es){
        es.forEach(function(e){ if (e.isIntersecting) { var k = mSecs.indexOf(e.target); mLinks.forEach(function(a, n){ a.classList.toggle('cur', n === k); }); } });
      }, {rootMargin: '-45% 0px -50% 0px'});
      mSecs.forEach(function(s){ if (s) spy.observe(s); });
    }
  }

  /* ===== Фото на весь экран (примеры звёздного неба) ===== */
  var lb = document.getElementById('lbDlg');
  if (lb) {
    var lbImg = document.getElementById('lbImg'), lbCap = document.getElementById('lbCap'), lbNum = document.getElementById('lbNum'), lbSet = [], lbI = 0;
    var lbSide = document.getElementById('lbSide');
    var lbShow = function(k){
      lbI = (k + lbSet.length) % lbSet.length; var b = lbSet[lbI];
      lbImg.src = b.dataset.src; lbImg.alt = b.dataset.cap; lbCap.textContent = b.dataset.cap;
      lbNum.textContent = lbSet.length > 1 ? (lbI + 1) + ' / ' + lbSet.length : '';
      lb.classList.toggle('single', lbSet.length < 2);
      if (lbSide) lbSide.querySelectorAll('.lb-th').forEach(function(t, n){ t.classList.toggle('on', n === lbI); t.setAttribute('aria-current', n === lbI ? 'true' : 'false'); });
    };
    /* Фото из отзыва: рядом с фото (на телефоне — под ним) автор, услуги, полный текст и все фото этого отзыва */
    var lbReview = function(card){
      lb.classList.toggle('review', !!card);
      if (!lbSide) return;
      lbSide.textContent = '';
      if (!card) return;
      var h = card.querySelector('.rv-h').cloneNode(true), q = h.querySelector('.rv-q'); if (q) q.remove();
      lbSide.appendChild(h);
      var tags = card.querySelector('.rv-tags'); if (tags) lbSide.appendChild(tags.cloneNode(true));
      var p = card.querySelector('.rv-text').cloneNode(true); lbSide.appendChild(p);
      if (lbSet.length > 1) {
        var box = document.createElement('div'); box.className = 'lb-ths';
        box.innerHTML = '<small>Фото из отзыва</small><div></div>';
        lbSet.forEach(function(x, n){
          var t = document.createElement('button'); t.type = 'button'; t.className = 'lb-th';
          t.setAttribute('aria-label', 'Фото ' + (n + 1) + ' из ' + lbSet.length);
          var im = document.createElement('img'); im.src = x.querySelector('img').getAttribute('src'); im.alt = ''; t.appendChild(im);
          t.addEventListener('click', function(){ lbShow(n); });
          box.lastChild.appendChild(t);
        });
        lbSide.appendChild(box);
      }
    };
    document.addEventListener('click', function(e){
      var b = e.target.closest('[data-lb]'); if (!b) return;
      lbSet = [].slice.call(document.querySelectorAll('[data-lb="' + b.dataset.lb + '"]'));
      lbReview(b.closest('.rv'));
      lbShow(lbSet.indexOf(b));
      if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
    });
    var lbClose = function(){ if (lb.close) lb.close(); else lb.removeAttribute('open'); };
    lb.querySelector('.lb-x').addEventListener('click', lbClose);
    lb.querySelector('.prev').addEventListener('click', function(){ lbShow(lbI - 1); });
    lb.querySelector('.next').addEventListener('click', function(){ lbShow(lbI + 1); });
    lb.addEventListener('click', function(e){ if (e.target === lb) lbClose(); });
    lb.addEventListener('keydown', function(e){ if (e.key === 'ArrowLeft') lbShow(lbI - 1); else if (e.key === 'ArrowRight') lbShow(lbI + 1); });
    var lx = null;
    lb.addEventListener('touchstart', function(e){ lx = e.touches[0].clientX; }, {passive: true});
    lb.addEventListener('touchend', function(e){ if (lx === null) return; var dx = e.changedTouches[0].clientX - lx; if (Math.abs(dx) > 40) lbShow(lbI + (dx < 0 ? 1 : -1)); lx = null; }, {passive: true});
  }

  chips.forEach(function(b){ b.addEventListener('click', function(){ setCat(b.dataset.cat); }); });
  setCat('kuzov');
  document.querySelectorAll('[data-calc]').forEach(function(a){
    a.addEventListener('click', function(){ var b = document.getElementById('o' + a.dataset.calc); if (b && !b.checked) { b.checked = true; recalc(); } });
  });

  /* Было / Стало: переключатель; сам листается, пока карточка на экране и её не трогали */
  document.querySelectorAll('.frame.flip').forEach(function(f){
    var btns = f.querySelectorAll('.seg button'), auto = !reduce, timer = null;
    function show(v){ f.classList.toggle('show-a', v === 'a'); btns.forEach(function(b){ b.setAttribute('aria-pressed', b.dataset.v === v ? 'true' : 'false'); }); }
    btns.forEach(function(b){ b.addEventListener('click', function(){ auto = false; clearInterval(timer); show(b.dataset.v); }); });
    if (auto && 'IntersectionObserver' in window) {
      new IntersectionObserver(function(es){
        es.forEach(function(e){
          clearInterval(timer);
          if (e.isIntersecting && auto) timer = setInterval(function(){ show(f.classList.contains('show-a') ? 'b' : 'a'); }, 2600);
        });
      }, {threshold: .6}).observe(f);
    }
  });
  /* Звёздное небо: мерцают звёзды, время от времени пролетает падающая звезда (своя область видимости, чтобы не задеть ленту машин) */
  (function(){
  var cv = document.getElementById('skyCv');
  if (cv && cv.getContext) {
    var g2 = cv.getContext('2d'), W = 0, H = 0, stars = [], shots = [], skyOn = false, last = 0, nextShot = 0;
    var sizeSky = function(){
      var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (!r.width || !r.height) return;
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      g2.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = [];
      var n = Math.min(520, Math.round(W * H / 2400));
      for (var i = 0; i < n; i++) stars.push({x: Math.random() * W, y: Math.random() * H, r: Math.random() < .07 ? 1.1 + Math.random() * .8 : .25 + Math.random() * .75, p: Math.random() * 6.283, s: .5 + Math.random() * 1.9, b: .3 + Math.random() * .7});
      if (!skyOn) drawSky(0, 0);
    };
    var addShot = function(){
      var dir = Math.random() < .5 ? -1 : 1, ang = (16 + Math.random() * 24) * Math.PI / 180;
      shots.push({x: W * (.2 + Math.random() * .75), y: H * (.04 + Math.random() * .4), vx: Math.cos(ang) * dir, vy: Math.sin(ang),
        sp: Math.max(380, W * .5) * (.8 + Math.random() * .5), len: Math.min(W * .22, 110 + Math.random() * 130), t: 0, life: .8 + Math.random() * .7});
    };
    var drawSky = function(ts, dt){
      g2.clearRect(0, 0, W, H);
      var tt = ts / 1000;
      g2.fillStyle = '#f2f6ff';
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        g2.globalAlpha = s.b * (.5 + .5 * Math.sin(tt * s.s + s.p));
        g2.beginPath(); g2.arc(s.x, s.y, s.r, 0, 6.283); g2.fill();
        if (s.r > 1) { g2.globalAlpha *= .18; g2.beginPath(); g2.arc(s.x, s.y, s.r * 3.2, 0, 6.283); g2.fill(); }
      }
      g2.globalAlpha = 1;
      for (var j = shots.length - 1; j >= 0; j--) {
        var m = shots[j]; m.t += dt;
        var k = m.t / m.life;
        if (k >= 1) { shots.splice(j, 1); continue; }
        var d = m.sp * m.t, hx = m.x + m.vx * d, hy = m.y + m.vy * d, tl = m.len * Math.min(1, k * 4);
        var tx = hx - m.vx * tl, ty = hy - m.vy * tl, f = k < .12 ? k / .12 : Math.pow(1 - (k - .12) / .88, 1.4);
        var gr = g2.createLinearGradient(hx, hy, tx, ty);
        gr.addColorStop(0, 'rgba(255,255,255,' + (.95 * f) + ')');
        gr.addColorStop(.3, 'rgba(196,216,255,' + (.42 * f) + ')');
        gr.addColorStop(1, 'rgba(196,216,255,0)');
        g2.strokeStyle = gr; g2.lineWidth = 1.7; g2.lineCap = 'round';
        g2.beginPath(); g2.moveTo(hx, hy); g2.lineTo(tx, ty); g2.stroke();
        g2.globalAlpha = f; g2.beginPath(); g2.arc(hx, hy, 1.7, 0, 6.283); g2.fillStyle = '#fff'; g2.fill(); g2.globalAlpha = 1;
      }
    };
    var tick = function(ts){
      if (!skyOn) return;
      var dt = last ? Math.min((ts - last) / 1000, .05) : 0; last = ts;
      if (!nextShot) nextShot = ts + 700;
      if (ts > nextShot) { addShot(); nextShot = ts + 1100 + Math.random() * 2600; }
      drawSky(ts, dt);
      requestAnimationFrame(tick);
    };
    sizeSky();
    if ('ResizeObserver' in window) new ResizeObserver(sizeSky).observe(cv); else window.addEventListener('resize', sizeSky);
    if (!reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver(function(es){ es.forEach(function(e){
        if (e.isIntersecting && !skyOn) { skyOn = true; last = 0; requestAnimationFrame(tick); }
        else if (!e.isIntersecting) skyOn = false;
      }); }, {threshold: .05}).observe(cv);
    }
  }

  })();


  /* Все услуги и цены: стоимость по классам машины в отдельном окне. Таблица собирается из строк группы с data-p */
  (function(){
    var cd = document.getElementById('clsDlg'); if (!cd) return;
    var names = ['седан, хэтчбек, купе', 'кроссовер', 'внедорожник', 'микроавтобус'];
    var head = '<colgroup><col><col class="c"><col class="c"><col class="c"><col class="c"></colgroup><thead><tr><th scope="col">Услуга</th>' +
      names.map(function(n, k){ return '<th scope="col">' + (k + 1) + ' класс: ' + n + '</th>'; }).join('') + '</tr></thead>';
    var openCls = function(tile){
      var rows = '', sub = '';
      tile.querySelectorAll('li').forEach(function(li){
        if (li.classList.contains('gsub')) { sub = li.textContent; return; }
        if (!li.dataset.p) return;
        if (sub) { rows += '<tr class="sub"><th colspan="5" scope="colgroup">' + sub + '</th></tr>'; sub = ''; }
        rows += '<tr><th scope="row">' + li.firstElementChild.innerHTML + '</th>' +
          li.dataset.p.split(',').map(function(v, k){ return '<td data-c="' + (k + 1) + '">' + fmt(+v) + '</td>'; }).join('') + '</tr>';
      });
      document.getElementById('clsTitle').textContent = tile.querySelector('.gname').textContent + ': стоимость по классам';
      document.getElementById('clsBody').innerHTML = '<table class="ptab">' + head + '<tbody>' + rows + '</tbody></table>';
      if (cd.showModal) cd.showModal(); else cd.setAttribute('open', '');
      cd.querySelector('.in').scrollTop = 0;
    };
    var closeCls = function(){ if (cd.close) cd.close(); else cd.removeAttribute('open'); };
    document.querySelectorAll('.cls-open').forEach(function(b){ b.addEventListener('click', function(){ openCls(b.closest('.gtile')); }); });
    document.getElementById('clsClose').addEventListener('click', closeCls);
    cd.addEventListener('click', function(e){ if (e.target === cd) closeCls(); });
  })();

  /* Отзывы: «фокус» — одна карточка в центре, соседние приглушены. Сами сменяются, пока на них не навели мышь, не держат палец и не открыто фото.
     Время показа зависит от длины отзыва. Листают стрелками, точками, свайпом или нажатием на соседнюю карточку. Без скрипта остаётся обычная лента */
  (function(){
    var row = document.getElementById('rvRow'); if (!row) return;
    var cards = [].slice.call(row.querySelectorAll('.rv')), n = cards.length; if (n < 2) return;
    var lbBox = document.getElementById('lbDlg');
    var pad = function(x){ return (x < 10 ? '0' : '') + x; };
    var arr = function(d){ return '<button class="cf-arr" type="button" data-rv="' + d + '" aria-controls="rvRow" aria-label="' + (d < 0 ? 'Предыдущий' : 'Следующий') + ' отзыв"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'; };

    row.classList.add('is-focus');
    row.removeAttribute('role');
    row.setAttribute('aria-roledescription', 'карусель');
    cards.forEach(function(c, k){ c.setAttribute('role', 'group'); c.setAttribute('aria-roledescription', 'отзыв'); c.setAttribute('aria-label', (k + 1) + ' из ' + n); });

    /* Под карточками: полоса времени и точки; на телефоне ещё стрелки со счётчиком */
    var ctl = document.createElement('div'); ctl.className = 'rv-ctl';
    ctl.innerHTML = '<div class="rv-prog" aria-hidden="true"><i></i></div><div class="rv-dots"></div>';
    var dots = ctl.querySelector('.rv-dots');
    cards.forEach(function(c, k){
      var b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<span></span>';
      b.setAttribute('aria-label', 'Отзыв ' + (k + 1) + ' из ' + n + ': ' + c.querySelector('.rv-who b').textContent);
      b.addEventListener('click', function(){ go(k); });
      dots.appendChild(b);
    });
    var pnav = document.createElement('div'); pnav.className = 'rv-pnav';
    pnav.innerHTML = arr(-1) + '<span class="rv-num" aria-hidden="true"><b>01</b> / ' + pad(n) + '</span>' + arr(1);
    row.parentNode.insertBefore(pnav, row.nextSibling);
    row.parentNode.insertBefore(ctl, pnav);
    var bar = ctl.querySelector('.rv-prog i'), num = pnav.querySelector('.rv-num b');

    /* «Читать полностью» на телефоне: открывает окно с полным текстом и фото */
    cards.forEach(function(c){
      var p = c.querySelector('.rv-text'), b = document.createElement('button');
      b.type = 'button'; b.className = 'rv-full'; b.hidden = true; b.textContent = 'Читать полностью';
      b.addEventListener('click', function(){ var pic = c.querySelector('[data-lb]'); if (pic) pic.click(); else { p.style.webkitLineClamp = 'unset'; p.style.display = 'block'; b.hidden = true; fit(); } });
      p.parentNode.insertBefore(b, p.nextSibling);
    });

    var i = 0, elapsed = 0, last = null, hover = false, inside = false, touch = false, vis = false;
    var dur = function(){ var L = cards[i].querySelector('.rv-text').textContent.length; return Math.max(6000, Math.min(14000, 5000 + L * 30)); };
    var layout = function(){
      var W = row.clientWidth, cw = cards[0].offsetWidth, dx = cw * 0.85, phone = W < 600;
      cards.forEach(function(c, k){
        var rel = ((k - i) % n + n) % n; if (rel > n / 2) rel -= n;
        var a = Math.abs(rel), on = a === 0;
        c.style.transform = 'translateX(' + Math.round(rel * dx) + 'px) translateY(-50%) rotateY(' + (rel * -22) + 'deg) scale(' + [1, .82, .68][Math.min(a, 2)] + ')';
        c.style.opacity = on ? 1 : a === 1 ? .5 : (a === 2 && !phone ? .14 : 0);
        c.style.zIndex = 10 - a;
        c.style.filter = on ? '' : 'blur(' + Math.min(a, 2) * 2 + 'px)';
        c.classList.toggle('on', on);
        c.setAttribute('aria-hidden', on ? 'false' : 'true');
        c.querySelectorAll('button, a').forEach(function(x){ x.tabIndex = on ? 0 : -1; });
      });
      [].forEach.call(dots.children, function(d, k){ d.classList.toggle('on', k === i); d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
      num.textContent = pad(i + 1);
    };
    /* Высота сцены — по самой высокой карточке; «Читать полностью» — только там, где текст обрезан */
    var fit = function(){
      var H = 0;
      cards.forEach(function(c){
        var p = c.querySelector('.rv-text'), b = c.querySelector('.rv-full');
        b.hidden = true; b.hidden = !(p.scrollHeight > p.clientHeight + 2);
        H = Math.max(H, c.offsetHeight);
      });
      row.style.height = (H + (row.clientWidth < 600 ? 12 : 24)) + 'px';
      layout();
    };
    var go = function(k){ i = ((k % n) + n) % n; elapsed = 0; bar.style.transform = 'scaleX(0)'; layout(); };

    document.querySelectorAll('[data-rv]').forEach(function(b){ b.addEventListener('click', function(){ go(i + (+b.dataset.rv)); }); });
    /* Нажатие на соседнюю карточку делает её главной (и не открывает фото) */
    row.addEventListener('click', function(e){
      var c = e.target.closest('.rv'); if (!c || c.classList.contains('on')) return;
      e.preventDefault(); e.stopPropagation(); go(cards.indexOf(c));
    }, true);
    /* Свайп пальцем и жест тачпадом влево-вправо */
    var tx = null;
    row.addEventListener('touchstart', function(e){ touch = true; tx = e.touches[0].clientX; }, {passive: true});
    row.addEventListener('touchend', function(e){ touch = false; if (tx === null) return; var d = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(d) > 40) go(i + (d < 0 ? 1 : -1)); }, {passive: true});
    row.addEventListener('touchcancel', function(){ touch = false; tx = null; }, {passive: true});
    var wsum = 0, wlock = 0;
    row.addEventListener('wheel', function(e){
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      var now = performance.now(); if (now < wlock) return;
      wsum += e.deltaX; if (Math.abs(wsum) > 60) { go(i + (wsum > 0 ? 1 : -1)); wsum = 0; wlock = now + 600; }
    }, {passive: false});
    row.addEventListener('pointerenter', function(e){ if (e.pointerType === 'mouse') hover = true; });
    row.addEventListener('pointerleave', function(e){ if (e.pointerType === 'mouse') hover = false; });
    row.addEventListener('focusin', function(){ inside = true; });
    row.addEventListener('focusout', function(e){ if (!row.contains(e.relatedTarget)) inside = false; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ vis = es[0].isIntersecting; }, {threshold: .3}).observe(row); else vis = true;

    var lastW = 0;
    if ('ResizeObserver' in window) new ResizeObserver(function(){ if (row.clientWidth !== lastW) { lastW = row.clientWidth; fit(); } }).observe(row);
    else window.addEventListener('resize', fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener('load', fit);
    fit();
    if (reduce) return;
    (function tick(ts){
      if (last !== null && vis && !hover && !inside && !touch && !document.hidden && !(lbBox && lbBox.open)) {
        elapsed += Math.min(ts - last, 64);
        var D = dur();
        if (elapsed >= D) go(i + 1); else bar.style.transform = 'scaleX(' + (elapsed / D).toFixed(4) + ')';
      }
      last = ts; requestAnimationFrame(tick);
    })(performance.now());
  })();

  /* Не оставляем одно слово на последней строке абзаца */
  document.querySelectorAll('.sec-head p, .lead, .kz-note, .cb-t p, .sky-text p, .xcard p, .foot p, .want').forEach(function(p){
    var w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), n, lastN = null;
    while ((n = w.nextNode())) if (n.nodeValue.trim()) lastN = n;
    if (lastN) lastN.nodeValue = lastN.nodeValue.replace(/ (\S+\s*)$/, ' $1');
  });

  show(0);
})();
