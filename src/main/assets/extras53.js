// ── Екран, підсвітка й енергозбереження плати: Meshtastic → Налаштування
(function () {
  const X = window.meshX, {W, rd, g1, patch} = X, $ = s => document.querySelector(s), NV = 4294967295;
  const S = 'width:100%;height:46px;border-radius:12px;background:#162026;color:#E6EEF0;border:1px solid #2A3A40;padding:0 12px;font-size:15px';
  const val = (k, n) => { const v = X.cfg[k] ? g1(rd(X.cfg[k]), n) : 0; return typeof v === 'number' ? v : 0; }, ui = n => { const v = g1(rd(X.ui), n); return typeof v === 'number' ? v : 0; };
  const MIN = [[15, '15 с'], [30, '30 с'], [60, '1 хв'], [120, '2 хв'], [300, '5 хв'], [600, '10 хв'], [1800, '30 хв'], [3600, '1 год']];
  // [ключ, розділ налаштувань плати, поле, підпис, варіанти]; розділ 0 — пам'ять екрана. Варіант зі списку [число, текст]
  const F = [
    ['on', 5, 1, 'Екран світиться після натискання чи повідомлення', [[0, 'стандартно, 10 хв'], ...MIN.filter(x => x[0] !== 600), [NV, 'завжди']]],
    ['br', 0, 2, 'Яскравість', [[1, 'мінімальна'], [64, 'низька'], [128, 'середня'], [153, 'стандартна'], [255, 'найбільша']]],
    ['ca', 5, 3, 'Самому гортати сторінки', [[0, 'ні'], [5, 'кожні 5 с'], [10, 'кожні 10 с'], [30, 'кожні 30 с'], [60, 'щохвилини']]],
    ['fl', 5, 5, 'Перевернути зображення', [[0, 'ні'], [1, 'так, на 180°']]],
    ['ck', 5, 12, 'Годинник', [[0, '24 години'], [1, '12 годин']]],
    ['ps', 3, 1, 'Глибоке енергозбереження (плати ESP32: Heltec, T-Beam, T-Deck)', [[0, 'вимкнено'], [1, 'увімкнено: плата засинає']]],
    ['bt', 3, 4, 'Засинати, якщо телефон мовчить', [[0, 'стандартно, через 1 хв'], ...MIN.filter(x => x[0] > 60 && x[0] < 3600)]],
    ['ls', 3, 7, 'Прокидатися для перевірки', [[0, 'стандартно, кожні 5 хв'], [60, 'щохвилини'], [900, 'кожні 15 хв'], [1800, 'кожні 30 хв'], [3600, 'щогодини']]],
    ['of', 3, 2, 'Вимкнути плату, коли зникне зовнішнє живлення', [[0, 'ніколи'], [60, 'через 1 хв'], [300, 'через 5 хв'], [1800, 'через 30 хв'], [3600, 'через 1 год']]],
    ['ld', 1, 12, 'Світлодіод, що блимає', [[0, 'блимає'], [1, 'вимкнений']]]];
  const get = f => f[1] ? (f[0] === 'ls' && val(3, 7) === 300 ? 0 : f[0] === 'on' && val(5, 1) === 600 ? 0 : f[0] === 'bt' && val(3, 4) === 60 ? 0 : val(f[1], f[2])) : ui(f[2]);
  const PRE = {std: {on: 0, br: 153, ca: 0, ps: 0, bt: 0, ls: 0, ld: 0}, eco: {on: 15, br: 64, ca: 0, ps: 0, bt: 0, ls: 0, ld: 1}, max: {on: 15, br: 1, ca: 0, ps: 1, bt: 0, ls: 0, ld: 1}};
  const shown = () => F.filter(f => f[1] || X.ui);
  /** Записи для плати: лише те, що справді змінилося. Решту полів розділу лишаємо як є. */
  X.scrPlan = v => {
    const ch = {}; for (const f of shown()) if (f[0] in v && v[f[0]] !== get(f)) (ch[f[1]] = ch[f[1]] || {})[f[2]] = f[0] === 'ls' && !v.ls ? 300 : v[f[0]]; // 0 у «прокидатися» прошивка розуміє як «не спати»
    return Object.entries(ch).map(([k, c]) => +k ? [34, W().b(+k, patch(X.cfg[k] || new Uint8Array(0), c)).out()] : [46, patch(X.ui, c)]);
  };
  X.scrBox = () => `<h3>🔆 Екран і батарея плати</h3><div class="muted" style="margin-bottom:6px">Готові набори, які можна підправити нижче:</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="chip" data-pre="std">Звичайний</button><button class="chip" data-pre="eco">🔋 Ощадний, зв'язок лишається</button><button class="chip" data-pre="max">🌙 Найдовше від батареї</button></div>
    ${shown().map(([id, , , t, o], i) => { const v = get(F.find(f => f[0] === id)), l = o.some(x => x[0] === v) ? o : [[v, 'зараз: ' + v + (id === 'br' ? ' з 255' : ' с')], ...o]; return `<label>${t}</label><select id="q${id}" style="${S}">${l.map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`; }).join('')}
    <div id="qw" class="muted" style="margin-top:8px"></div><button class="btn pri" id="qok" style="margin-top:12px">💾 Записати екран і батарею</button>`;
  const NOTE = '🌙 Уві сні плата приймає й ретранслює, але її Bluetooth вимкнено: телефон і ПК від\'єднаються. Прокинеться від кнопки на платі або від нового повідомлення, і програма під\'єднається сама.';
  function bind(e) {
    const q = id => e.querySelector('#q' + id), warn = () => { const s = q('ps').value === '1'; e.querySelector('#qw').textContent = (s ? NOTE : '') + (+q('of').value ? ' 🔌 Після вимкнення плату вмикають кнопкою або подачею живлення.' : ''); ['bt', 'ls'].forEach(k => { q(k).style.display = q(k).previousElementSibling.style.display = s ? '' : 'none'; }); };
    e.querySelectorAll('select').forEach(s => s.onchange = warn); warn();
    e.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => { const p = PRE[b.dataset.pre]; for (const k in p) if (q(k)) q(k).value = p[k]; warn(); });
    e.querySelector('#qok').onclick = () => {
      if (!X.on() || !X.ready) return alert('Спершу підключіть плату'); const v = {}; for (const f of shown()) v[f[0]] = +q(f[0]).value; const l = X.scrPlan(v); if (!l.length) return alert('Нічого не змінено');
      if (v.ps && !val(3, 1) && !confirm(NOTE + '\n\nУвімкнути?')) return;
      for (const [n, u] of l) if (n === 46) X.ui = u; else { const c = rd(u); for (const k in c) X.cfg[k] = g1(c, k).slice(); }
      X.apply(l, 'Екран і батарею записано.');
    };
  }
  X.scrOpen = () => { X.go('set'); const q = $('#qbox'); if (q) q.scrollIntoView({block: 'start'}); };
  const rs = X.renderSet; X.renderSet = m => { rs(m); const a = $('#sok'); if (!a) return; const d = document.createElement('div'); d.id = 'qbox'; d.innerHTML = X.scrBox(); (a.parentNode.querySelector('#sfx') || a).nextElementSibling.after(d); bind(d); };
  /** Зона покриття з будь-якої вкладки LoRa: рельєф і формула однакові, потрібні лише точка й режим. */
  X.covGo = () => { tab = 'more'; msub = localStorage.msub = 'mesh'; X.go('map'); X.covOpen('pt'); };
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => { const p = window.renderMore; window.renderMore = m => { p(m); const y = m.querySelector('#lsy'); if (['mc', 'lo'].includes(msub) && y && !m.querySelector('#lcov')) { const b = document.createElement('button'); b.className = 'btn'; b.id = 'lcov'; b.style.cssText = 'margin:8px 14px;width:calc(100% - 28px)'; b.textContent = '📡 Зона покриття: поставити точку'; b.onclick = X.covGo; y.after(b); } }; }, 5));
  if (typeof CHANGES === 'object') CHANGES['10.9.3'].unshift('Зона покриття рації та LoRa: ставте точку самі дотиком до карти, шпильку можна перетягувати', 'Графіки плати: температура, вологість, тиск, напруга й заряд, струм; значення й час під пальцем, таблиця CSV', 'Налаштування плати: час і яскравість екрана, гортання сторінок, світлодіод, енергозбереження, готові набори для батареї');
  if (typeof CHANGES === 'object') CHANGES['10.13.0'] = ['🗼 Де поставити ретранслятор: позначте на карті точки А, Б, В, і програма знайде, скільки ретрансляторів треба й на яких висотах. Меню → Рація, також із «Зони покриття» та карти Meshtastic', 'Для LoRa, рацій і своєї частоти: ланцюжок між точками, до трьох варіантів, спільна зона покриття', 'Висоту ретранслятора й антени в кожній точці задаєте самі, а програма підкаже, якої щогли вистачить', 'Зона покриття краще враховує антени на горах'];
  if (typeof CHANGES === 'object') CHANGES['10.12.0'] = ['🗺 Зона покриття: радіус до 1000 км, також у LoRa', 'Вкладки: Рація, Репітери, LoRa, Сі-Бі та «Своя» з будь-якою частотою. Кожна пам\'ятає свої налаштування', 'Висота антени тепер до 20 000 м, раніше програма мовчки брала не більше 600', 'Далекі зони рахуються з кривизною Землі, тому за горизонтом прогноз став чеснішим'];
  if (typeof CHANGES === 'object') CHANGES['10.11.2'] = ['🤝 LoRa → Meshtastic: така сама покрокова інструкція «Як з\'єднати дві плати». Показує частоту й групу підключеної плати та має потрібні кнопки'];
  if (typeof CHANGES === 'object') CHANGES['10.11.1'] = ['🤝 LoRa → MeshCore: покрокова інструкція «Як з\'єднати дві плати». Показує, чи правильне радіо на підключеній платі, і має потрібні кнопки'];
  if (typeof CHANGES === 'object') CHANGES['10.11.0'] = ['🎁 Передати програму: чистий файл для телефона, посилання й QR для телефона і ПК. Меню → Передати програму', 'Код налаштувань вашої плати для інших: частота, режим, екран, батарея. Без ключів, груп, імен і паролів', 'В інсталяторі для Windows більше немає позивного автора'];
  if (typeof CHANGES === 'object') CHANGES['10.10.0'] = ['🚨 Повітряна тривога для ваших районів: гучний сигнал, голос, відбій. Працює й у фоні, ключ не потрібен. Меню → Ефір → Повітряна тривога', 'Тривогу й відбій можна надсилати в закриту групу Meshtastic, із дзвінком на бузер. Спершу вимкнено', '🕓 Особистий лист чекає, доки вузол з\'явиться в мережі, і йде сам (до 2 діб)', 'Тест дальності: підпишіть антену, і застосунок порівняє їх у таблиці'];
  if (typeof CHANGES === 'object') CHANGES['10.9.7'] = ['📖 Як користуватися мультипрошивкою: покрокова інструкція з малюнками. LoRa → ⚡ Прошивка → рамка «Мультипрошивка українською»'];
  if (typeof CHANGES === 'object') CHANGES['10.9.6'] = ['Виправлено «Не вдалося перевірити оновлення: HTTP 403»: коли GitHub обмежує запити, програма бере версію іншим шляхом. Так само завантажується й список українських прошивок'];
  if (typeof CHANGES === 'object') CHANGES['10.9.5'] = ['🔒 Мультипрошивка, випуск 2: найбільша приватність одразу після запису. Плата себе не оголошує й місця не дає. Зняти можна в застосунку, а в MeshCore ще й на самій платі', '✉ Українська прошивка Meshtastic: новий лист одразу відкривається текстом на екрані плати', 'Чужу мультипрошивку в списку підписано, щоб не сплутати з вашою'];
  if (typeof CHANGES === 'object') CHANGES['10.9.4'] = ['LoRa → ⚡ Прошивка, плата Heltec V3: 🔀 мультипрошивка українською. Meshtastic, MeshCore, RNode і сканер 433 МГц на одній платі, вибір на екрані під час увімкнення', 'Її можна поставити поверх Meshtastic: канали, імена й ключі лишаться', 'Звичайне оновлення Meshtastic більше не запишеться поверх мультипрошивки помилково'];
})();
