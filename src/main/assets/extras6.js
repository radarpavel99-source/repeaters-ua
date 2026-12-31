// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// v2.4: знайомство з застосунком, «Що нового», опис і пошук у меню, обрані репітери,
// «Додати в рацію» з картки репітера, покрокова підказка на вкладці «Рація».

const NEW_INSTALL = !localStorage.callAsked && !localStorage.onb;
if (NEW_INSTALL) localStorage.callAsked = '1'; // замість окремого запиту позивного — знайомство

const CHANGES = {
  '3.0': ['Нова навігація: вкладки-«складки» зверху', 'Головна: годинник, UTC, локатор, схід і захід сонця, наступний проліт МКС', 'Вкладка «Частоти»: 2 м, 70 см, PMR446, LPD, CB, морські, авіа — з пошуком і записом у рацію', 'Вкладка «МКС»: прогноз прольотів на 48 год, траєкторія на небі, Доплер, частоти МКС, SO-50, PO-101', 'Запис каналів супутників у рацію одним натиском', 'Репітери перенесено на окрему вкладку'],
  '2.4': ['Знайомство з застосунком при першому запуску', 'Меню «Ще»: опис кожного пункту й пошук', 'Обрані репітери ★ і фільтр «Обрані»', 'Кнопка «Додати в рацію» на картці репітера', 'Покрокова підказка на вкладці «Рація»', 'Розділ «Довідка» з поясненнями термінів'],
  '2.3': ['Компактне меню «Ще» з групами', 'Налаштування з розділами, що згортаються', 'Автоматичні релізи на GitHub'],
};

function overlay(html) {
  const ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;background:#000d;z-index:9000;display:flex;align-items:center;justify-content:center;padding:18px';
  ov.innerHTML = `<div style="background:#131C20;border:1px solid #24323A;border-radius:18px;padding:20px;max-width:420px;width:100%;max-height:90vh;overflow:auto">${html}</div>`;
  document.body.appendChild(ov); return ov;
}

// ---------- Знайомство ----------
const ONB = [
  ['📡', 'Репітери поруч', 'На вкладці <b>Список</b> — репітери, відсортовані за відстанню від вас: частота, зсув, субтон. Торкніться репітера — побачите напрямок, профіль траси й чи дістанете до нього.'],
  ['🗺', 'Карта', 'Репітери на карті, зони покриття ваших антен, висоти й видимість. Карта, яку ви переглянули, працює й без інтернету.'],
  ['🆘', 'SOS', 'Аварійні частоти всіх діапазонів, порядок дій і правила виходу в ефір, коли є загроза життю.'],
  ['📻', 'Рація', 'Quansheng UV-K1 через кабель і OTG: зчитати канали, змінити, записати. Перед кожним записом робиться копія.'],
  ['☰', 'Ще', 'Журнал, сітки, навчання, довідник, безпека й налаштування — усе в одному меню.'],
];
function onboarding() {
  let i = 0;
  const ov = overlay('<div id="onb"></div>');
  const draw = () => {
    const last = i === ONB.length;
    ov.querySelector('#onb').innerHTML = (last ? `<div style="font-size:40px">👋</div><h2 style="margin:8px 0">Останній крок</h2>
      <label>Ваш позивний (можна пізніше)</label><input id="obc" autocapitalize="characters" placeholder="UR0ABC" value="${esc(myCall())}">
      <label style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" id="obg" style="width:auto" ${localStorage.gps === '0' ? '' : 'checked'}>Дозволити GPS — щоб рахувати відстань до репітерів</label>`
      : `<div style="font-size:44px">${ONB[i][0]}</div><h2 style="margin:8px 0">${ONB[i][1]}</h2><div style="line-height:1.45">${ONB[i][2]}</div>`) +
      `<div style="display:flex;gap:6px;justify-content:center;margin:16px 0">${ONB.concat([0]).map((_, k) => `<span style="width:8px;height:8px;border-radius:4px;background:${k === i ? '#5FD3B4' : '#2A3A40'}"></span>`).join('')}</div>
      <div style="display:flex;gap:8px">${i ? '<button class="btn" id="obp">Назад</button>' : '<button class="btn" id="obs">Пропустити</button>'}<button class="btn pri" id="obn">${last ? 'Почати' : 'Далі'}</button></div>`;
    const done = () => { localStorage.onb = '1'; localStorage.seenVer = curVer(); ov.remove(); render(); };
    if (ov.querySelector('#obs')) ov.querySelector('#obs').onclick = () => { i = ONB.length; draw(); };
    if (ov.querySelector('#obp')) ov.querySelector('#obp').onclick = () => { i--; draw(); };
    ov.querySelector('#obn').onclick = () => {
      if (!last) { i++; return draw(); }
      const c = $('#obc').value.trim().toUpperCase();
      if (c && !/^[A-Z0-9/]{3,12}$/.test(c)) return alert('Позивний латиницею й цифрами, напр. UR0ABC');
      localStorage.prof = JSON.stringify({...prof(), call: c}); callHeader();
      if ($('#obg').checked) { localStorage.gps = '1'; startGps(); } else { localStorage.gps = '0'; stopGps(); }
      updPos(); done();
    };
  };
  draw();
}
const curVer = () => window.Android && Android.appVersion ? Android.appVersion() : '2.4';
function whatsNew(force) {
  const v = curVer(), l = CHANGES[v];
  if (!l) return force && alert('Опису змін для версії ' + v + ' немає');
  const ov = overlay(`<div style="font-size:40px">✨</div><h2 style="margin:8px 0">Що нового у версії ${esc(v)}</h2>
   <ul style="padding-left:20px;line-height:1.5">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul><button class="btn pri" id="wnok">Зрозуміло</button>`);
  ov.querySelector('#wnok').onclick = () => { localStorage.seenVer = v; ov.remove(); };
}

// ---------- Меню «Ще»: опис і пошук ----------
const DESC = {me: 'як виходити в ефір', log: 'записи QSO, ADIF', net: 'перекличка, план групи', rem: 'нагадування про сеанси', stats: 'підсумки журналу',
  sets: 'готові списки каналів', bk: 'копії пам\'яті рації', add: 'свій репітер вручну', route: 'репітери вздовж шляху', share: 'передати базу іншим', fox: 'пеленг передавача',
  ci: 'SMS, якщо не відмітились', kit: 'чек-лист, акумулятори', guide: 'антени, NanoVNA, LoRa, APRS', learn: 'Q-коди, алфавіт, RS', morse: 'тренажер азбуки', calc: 'антена, КСХ, потужність', time: 'UTC, схід і захід',
  help: 'терміни й поради', set: 'позивний, GPS, оновлення, тема'};
MENU[MENU.length - 1][1].unshift(['help', '❓', 'Довідка']);
let mq = '';
renderMenu = function (m) {
  $('#title').textContent = 'Ще';
  const s = mq.toLowerCase();
  const groups = MENU.map(([g, l]) => [g, l.filter(([k, , n]) => !s || (n + ' ' + (DESC[k] || '')).toLowerCase().includes(s))]).filter(([, l]) => l.length);
  m.innerHTML = `<div class="form" style="padding-top:4px"><input id="mq" placeholder="🔍 Що шукаєте? (напр. журнал, антена)" value="${esc(mq)}">
  ${groups.map(([g, l]) => `${g ? `<div class="muted" style="margin:14px 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.06em">${g}</div>` : '<div style="height:14px"></div>'}
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${l.map(([k, i, n]) =>
    `<button class="mi" data-ms="${k}"><span style="font-size:22px">${i}</span><span style="text-align:left"><b style="display:block">${n}</b><span class="muted" style="font-size:12px">${DESC[k] || ''}</span></span></button>`).join('')}</div>`).join('') || '<div class="note">Нічого не знайдено</div>'}
  <div class="row" style="padding:12px 0 0"><button class="btn" id="wn">✨ Що нового у версії ${esc(curVer())}</button></div></div>`;
  bindMoreTabs(m);
  const q = $('#mq'); q.oninput = () => { mq = q.value; renderMenu(m); const n = $('#mq'); n.focus(); n.setSelectionRange(mq.length, mq.length); };
  $('#wn').onclick = () => whatsNew(true);
};
document.head.insertAdjacentHTML('beforeend', `<style>.mi{flex-direction:row;justify-content:flex-start;gap:10px;min-height:64px;padding:10px 12px}</style>`);

// ---------- Довідка ----------
const TERMS = [
  ['Репітер', 'Ретранслятор на висоті: приймає вас на одній частоті (вхід) і одночасно передає на іншій (вихід). Дає зв\'язок на десятки кілометрів з ручною рацією.'],
  ['RX / TX', 'RX — прийом (вихід репітера, його ви слухаєте). TX — передача (вхід репітера). Різниця між ними — зсув.'],
  ['Зсув (offset)', 'На скільки МГц частота передачі відрізняється від прийому. Зазвичай −0.6 МГц у 2 м і −7.6 МГц у 70 см.'],
  ['Субтон CTCSS / DCS', 'Неочутний тон, що «відкриває» репітер. Без правильного субтону репітер вас не почує, хоча ви його чутимете.'],
  ['2 м / 70 см', 'Аматорські діапазони УКХ: 144–146 МГц і 430–440 МГц. UV-K1 працює в обох.'],
  ['FM / NFM', 'Звичайна й вузька частотна модуляція. Для аматорських репітерів — FM (широка, 25 кГц).'],
  ['DMR, C4FM', 'Цифрові режими. UV-K1 їх не приймає — такі репітери в списку для довідки.'],
  ['Локатор (QTH)', 'Квадрат Maidenhead, напр. KO50gk — коротко й без точних координат вказує місцевість.'],
  ['RS (59)', 'Оцінка сигналу: R — розбірливість 1–5, S — сила 1–9. «59» — чудово.'],
  ['КСХ (SWR)', 'Наскільки антена узгоджена з рацією. 1.0–1.5 — добре, понад 2 — антену варто налаштувати.'],
];
const TIPS = ['Не чуєте репітер — перевірте частоту виходу й зсув, потім субтон.', 'Чуєте, але вас не відкриває — найчастіше неправильний субтон або ви далеко: спробуйте вищу точку чи кращу антену.',
  'Перед записом у рацію застосунок робить копію — відновити можна в Ще → Копії рації.', 'Під час воєнного стану не передавайте в ефір координати, позиції й назви об\'єктів.'];
function renderHelp(m) {
  $('#title').textContent = 'Довідка';
  m.innerHTML = moreTabs() + `<div class="form"><b>Поради</b><ul style="padding-left:18px;line-height:1.45">${TIPS.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
  <b>Терміни</b>${TERMS.map(([t, d]) => `<details class="sec"><summary><b style="flex:1">${t}</b><span class="chev">›</span></summary><div class="secb">${esc(d)}</div></details>`).join('')}
  <div class="row" style="padding:8px 0 0"><button class="btn" id="hon">Показати знайомство ще раз</button></div></div>`;
  bindMoreTabs(m);
  $('#hon').onclick = onboarding;
}
const _renderMore6 = renderMore;
renderMore = function (m) { if (msub === 'help') return renderHelp(m); _renderMore6(m); };

// ---------- Обрані ----------
let favs = LS('favs', []), favOnly = localStorage.favOnly === '1';
const isFav = id => favs.includes(id);
function toggleFav(id) { favs = isFav(id) ? favs.filter(x => x !== id) : favs.concat(id); SS('favs', favs); }

// ---------- Додати в рацію ----------
function addToRadio(r) {
  if (r.mode && r.mode !== 'FM') return alert(`${r.call} — цифровий режим ${r.mode}. UV-K1 працює лише з аналоговим FM, тому цей репітер записати не можна.`);
  if (!rch) { if (confirm('Спершу треба зчитати канали з рації, щоб знайти вільний. Перейти на вкладку «Рація»?')) { detail = null; tab = 'radio'; render(); } return; }
  for (let n = 1; n <= 200; n++) {
    const c = chan(n);
    if (c && Math.abs(c.rx - r.rx) < 0.0005 && (c.off || 0) === (+r.off || 0)) return alert(`Цей репітер уже є в каналі ${n}.`);
  }
  let n = 1; while (n <= 200 && chan(n)) n++;
  if (n > 200) return alert('Вільних каналів немає');
  rchg[n] = {name: String(r.call).slice(0, 10), rx: +r.rx, off: +r.off || 0, tone: normTone(r.tone), narrow: false, am: false, power: 2, scan1: true, scan2: false, txoff: false};
  saveR();
  if (confirm(`Додано в канал ${n}. Щоб він з'явився в рації, натисніть «Записати зміни» на вкладці «Рація». Перейти зараз?`)) { detail = null; tab = 'radio'; rmode = 'edit'; render(); }
}

// ---------- Підключення до основного скрипта ----------
window.addEventListener('DOMContentLoaded', () => {
  const _r = render;
  render = function () {
    _r();
    const m = $('#main');
    if (tab === 'list' && !detail) {
      const ch = m.querySelector('.chips');
      if (ch) {
        ch.insertAdjacentHTML('afterbegin', `<button class="chip ${favOnly ? 'on' : ''}" id="favf">★ Обрані${favs.length ? ' ' + favs.length : ''}</button>`);
        $('#favf').onclick = () => { favOnly = !favOnly; localStorage.favOnly = favOnly ? '1' : '0'; render(); };
      }
      m.querySelectorAll('.list [data-id]').forEach(c => {
        const f = isFav(c.dataset.id);
        if (f) c.querySelector('b').insertAdjacentHTML('afterbegin', '<span style="color:#F2C94C">★ </span>');
        if (favOnly && !f) c.remove();
      });
      if (favOnly && !m.querySelector('.list [data-id]')) m.querySelector('.list').innerHTML = '<div class="note">Обраних ще немає. Відкрийте репітер і натисніть ☆, щоб додати.</div>';
    }
    if (detail) {
      const r = all().find(x => x.id === detail); if (!r) return;
      const n = m.querySelector('.note');
      n.insertAdjacentHTML('beforebegin', `<div class="row"><button class="btn" id="fav" style="flex:0 0 auto">${isFav(r.id) ? '★ В обраних' : '☆ В обрані'}</button><button class="btn pri" id="a2r">📻 Додати в рацію</button></div>`);
      $('#fav').onclick = () => { toggleFav(r.id); render(); };
      $('#a2r').onclick = () => addToRadio(r);
    }
  };
  const _rr = renderRadio;
  renderRadio = function (m) {
    _rr(m);
    if (redit !== null || rmode === 'auto') return;
    const nch = Object.keys(rchg).length, step = !rch ? 1 : nch ? 4 : 3;
    const S = [['🔌', 'Під\'єднайте', 'кабель через OTG, рація ввімкнена'], ['⬇️', 'Зчитайте', 'кнопка «Зчитати з рації»'], ['✏️', 'Змініть', 'торкніться каналу або «+ Новий»'], ['⬆️', 'Запишіть', '«Записати зміни»']];
    m.querySelector('.note').outerHTML = `<div class="steps">${S.map(([i, t, d], k) => `<div class="st ${k + 1 < step ? 'ok' : k + 1 === step ? 'cur' : ''}"><span>${k + 1 < step ? '✓' : i}</span><b>${t}</b><small>${d}</small></div>`).join('')}</div>`;
  };
  render();
  if (NEW_INSTALL) onboarding();
  else if (localStorage.seenVer !== curVer()) whatsNew();
});
document.head.insertAdjacentHTML('beforeend', `<style>
.steps{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:10px 16px}
.st{display:flex;flex-direction:column;align-items:center;text-align:center;gap:3px;padding:8px 4px;border-radius:12px;border:1px solid #24323A;opacity:.55}
.st span{font-size:20px}.st b{font-size:13px}.st small{font-size:10.5px;color:#8FA3A9;line-height:1.2}
.st.cur{opacity:1;border-color:#5FD3B4;background:#15302A}.st.ok{opacity:.85}.st.ok span{color:#5FD3B4}
</style>`);
