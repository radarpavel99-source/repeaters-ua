// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// v2.3: компактне меню «Ще» з групами та налаштування з розділами, що згортаються.

const MENU = [
  ['Ефір', [['me', '📻', 'Мій позивний'], ['log', '📒', 'Журнал'], ['net', '👥', 'Сітки й план'], ['rem', '⏰', 'Сеанси'], ['stats', '📊', 'Статистика']]],
  ['Рація', [['sets', '🗂', 'Набори каналів'], ['bk', '💾', 'Копії рації']]],
  ['Карта й база', [['add', '➕', 'Додати репітер'], ['route', '🛣', 'Маршрут'], ['share', '🔁', 'Обмін базою'], ['fox', '🦊', 'Лисиця']]],
  ['Безпека', [['ci', '🆘', 'На зв\'язку'], ['kit', '🎒', 'Спорядження']]],
  ['Навчання', [['guide', '📖', 'Довідник'], ['learn', '🎓', 'Тренування'], ['morse', '•−', 'Морзе'], ['calc', '🧮', 'Калькулятори'], ['time', '🕒', 'Час і сонце']]],
  ['', [['set', '⚙️', 'Налаштування']]],
];
const menuName = k => { for (const [, l] of MENU) for (const x of l) if (x[0] === k) return x[2]; return ''; };

// Замість довгого ряду кнопок — одна кнопка «назад до меню».
moreTabs = function () {
  return `<div class="chips"><button class="chip" data-ms="menu">‹ Меню</button></div>`;
};

function renderMenu(m) {
  $('#title').textContent = 'Ще';
  m.innerHTML = `<div class="form" style="padding-top:4px">${MENU.map(([g, l]) => `${g ? `<div class="muted" style="margin:12px 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.06em">${g}</div>` : '<div style="height:12px"></div>'}
   <div style="display:grid;grid-template-columns:repeat(${l.length === 1 ? 1 : 3},1fr);gap:8px">${l.map(([k, i, n]) =>
    `<button class="mi" data-ms="${k}"><span style="font-size:22px">${i}</span><span>${n}</span></button>`).join('')}</div>`).join('')}</div>`;
  bindMoreTabs(m);
}

const _renderMore5 = renderMore;
renderMore = function (m) {
  if (!msub || msub === 'menu' || !menuName(msub)) { msub = 'menu'; return renderMenu(m); }
  _renderMore5(m);
  if (msub === 'set') groupSettings();
};

// Налаштування: кожен блок — розділ, що згортається; у заголовку — коротко поточний стан.
function groupSettings() {
  const f = $('.form'); if (!f) return;
  const kids = [...f.children], H = t => kids.findIndex(e => e.tagName === 'H3' && e.textContent.includes(t));
  const iG = H('Геолокація'), iC = kids.findIndex(e => e.tagName === 'LABEL' && /Мій позивний/.test(e.textContent)), iM = H('Офлайн-карта'), iU = H('Оновлення');
  const iB = kids.findIndex(e => e.id !== undefined && e.querySelector && e.querySelector('#fbexp'));
  const take = (a, b) => a < 0 ? [] : kids.slice(a, b < 0 ? undefined : b);
  const cur = window.Android && Android.appVersion ? Android.appVersion() : '—', info = LS('updInfo', null);
  const upNew = info && info.url && newer(info.tag, cur);
  const secs = [
    ['call', '📻', 'Позивний', myCall() || 'не вказано', take(iC, iC + 2)],
    ['gps', '📍', 'Геолокація', localStorage.gps === '0' ? 'вимкнено' : 'увімкнено', take(iG, iC > iG ? iC : iM).slice(1)],
    ['upd', '⬆️', 'Оновлення', upNew ? 'є нова версія ' + String(info.tag).replace(/^v/i, '') : 'версія ' + cur, take(iU, iB).slice(1)],
    ['map', '🗺', 'Офлайн-карта', 'у кеші ' + ((f.querySelector('#tci') || {}).textContent || '—'), take(iM, iU).slice(1)],
    ['bk', '💾', 'Тема й резервна копія', ({dark: 'темна', light: 'світла', red: 'нічна'})[localStorage.theme || 'dark'], take(iB, iB + 1)],
  ];
  const open = LS('setOpen', upNew ? ['upd'] : []);
  f.innerHTML = '';
  secs.forEach(([k, i, t, s, els]) => {
    if (!els.length) return;
    const d = document.createElement('details'); d.className = 'sec'; d.open = open.includes(k);
    d.innerHTML = `<summary><span style="font-size:20px">${i}</span><span style="flex:1"><b>${t}</b><br><span class="muted" style="font-size:13px${k === 'upd' && upNew ? ';color:#5FD3B4' : ''}">${esc(s)}</span></span><span class="chev">›</span></summary><div class="secb"></div>`;
    els.forEach(e => { if (e.tagName === 'H3') e.remove(); else d.querySelector('.secb').appendChild(e); });
    d.ontoggle = () => { const o = LS('setOpen', []).filter(x => x !== k); if (d.open) o.push(k); SS('setOpen', o); };
    f.appendChild(d);
  });
}

// Стилі меню й розділів
document.head.insertAdjacentHTML('beforeend', `<style>
.mi{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:76px;padding:8px 4px;border-radius:14px;border:1px solid #24323A;background:#131C20;color:#E6EEF0;font:inherit;font-size:13px;line-height:1.15;text-align:center}
.mi:active{background:#1C2A30}
details.sec{border:1px solid #24323A;border-radius:14px;background:#131C20;margin:0 0 10px;overflow:hidden}
details.sec>summary{display:flex;gap:12px;align-items:center;padding:12px 14px;cursor:pointer;list-style:none}
details.sec>summary::-webkit-details-marker{display:none}
details.sec .chev{color:#8FA3A9;font-size:22px;transition:transform .15s}
details.sec[open] .chev{transform:rotate(90deg)}
.secb{padding:0 14px 12px}
.secb .box{background:transparent;border:0;padding:0;margin:8px 0}
</style>`);

// «Ще» завжди відкривається з меню; «Назад» у підрозділі повертає до меню.
window.addEventListener('DOMContentLoaded', () => {
  const nb = document.querySelector('nav [data-t="more"]');
  if (nb) nb.addEventListener('click', () => { msub = 'menu'; localStorage.msub = 'menu'; }, true);
  if (typeof goBack === 'function') {
    const gb = goBack;
    goBack = function () { if (tab === 'more' && msub !== 'menu' && !detail && redit === null && !document.getElementById('emv')) { msub = 'menu'; localStorage.msub = 'menu'; render(); return true; } return gb(); };
  }
  if (tab === 'more') render();
});
