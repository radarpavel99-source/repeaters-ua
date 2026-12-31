// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ===== Додаткові функції: профіль, журнал, час, набори каналів, копії, профіль траси, позначки, аварійний режим =====
let msub = localStorage.msub || 'me';
const prof = () => JSON.parse(localStorage.prof || '{}');
const myCall = () => (prof().call || '').toUpperCase();
const myName = () => prof().name || '';

// ---------- Фонетична абетка ----------
const NATO = {A:'Alfa',B:'Bravo',C:'Charlie',D:'Delta',E:'Echo',F:'Foxtrot',G:'Golf',H:'Hotel',I:'India',J:'Juliett',K:'Kilo',L:'Lima',M:'Mike',N:'November',O:'Oscar',P:'Papa',Q:'Quebec',R:'Romeo',S:'Sierra',T:'Tango',U:'Uniform',V:'Victor',W:'Whiskey',X:'X-ray',Y:'Yankee',Z:'Zulu','0':'Zero','1':'One','2':'Two','3':'Three','4':'Four','5':'Five','6':'Six','7':'Seven','8':'Eight','9':'Nine','/':'Stroke'};
const UKR = {A:'Анна',B:'Борис',C:'Цапля',D:'Дмитро',E:'Олена',F:'Федір',G:'Григорій',H:'Харитон',I:'Іван',J:'Йосип',K:'Київ',L:'Леонід',M:'Марія',N:'Микола',O:'Ольга',P:'Павло',Q:'Щука',R:'Роман',S:'Семен',T:'Тетяна',U:'Уляна',V:'Женя',W:'Василь',X:'Знак',Y:'Игрек',Z:'Зіна','0':'нуль','1':'один','2':'два','3':'три','4':'чотири','5':"п'ять",'6':'шість','7':'сім','8':'вісім','9':"дев'ять",'/':'дріб'};
const spell = (c, t) => [...c].map(ch => t[ch] || ch).join(' ');

// ---------- Вкладка «Ще» ----------
function moreTabs() {
  return `<div class="chips">${[['me','Мій позивний'],['log','Журнал'],['time','Час'],['sets','Набори'],['bk','Копії рації'],['add','Додати репітер'],['set','Налаштування']]
    .map(([k, l]) => `<button class="chip ${k === msub ? 'on' : ''}" data-ms="${k}">${l}</button>`).join('')}</div>`;
}
function bindMoreTabs(m) {
  m.querySelectorAll('[data-ms]').forEach(b => b.onclick = () => { msub = b.dataset.ms; localStorage.msub = msub; render(); });
}
function renderMore(m) {
  const T = {me:'Мій позивний',log:'Журнал зв\'язків',time:'Час і Сонце',sets:'Набори каналів',bk:'Резервні копії рації',set:'Налаштування'};
  $('#title').textContent = T[msub] || 'Ще';
  ({me: renderMe, log: renderLog, time: renderTime, sets: renderSets, bk: renderBackups, set: renderSettings}[msub] || renderMe)(m);
  bindMoreTabs(m);
}

// ---------- Мій позивний + інструкція ----------
function renderMe(m) {
  const p = prof(), c = myCall() || 'UR0ABC', nm = myName() || '[ІМ\'Я]', rep = nearestFm();
  m.innerHTML = moreTabs() + `<div class="form">
  <label>Позивний</label><input id="pc" value="${esc(p.call || '')}" placeholder="UR0ABC" autocapitalize="characters">
  <label>Ім'я для ефіру</label><input id="pn" value="${esc(p.name || '')}" placeholder="Олександр">
  <label>QTH (місто / район)</label><input id="pq" value="${esc(p.qth || '')}" placeholder="Київ, Оболонь">
  <p><button class="btn pri" id="psv">Зберегти</button></p>
  <div class="muted">QTH-локатор за GPS: <b class="mono">${loc(me.lat, me.lon)}</b></div></div>
  <div class="doc">
  ${p.call ? '' : '<div class="warn">Введіть свій позивний — інструкція нижче підставить його у фрази.</div>'}
  <h3>Ваш позивний по буквах</h3>
  <div class="say">${esc(spell(c, NATO))}</div>
  <div class="say" style="margin-top:6px">${esc(spell(c, UKR))}</div>
  <h3>Перед виходом в ефір</h3>
  <ol><li>Переконайтеся, що маєте право передавати на цій частоті (категорія позивного, обмеження воєнного стану — див. SOS → Закон і правила).</li>
  <li>Налаштуйте рацію: частота виходу репітера, зсув і субтон (у застосунку — Рація → Редактор каналів).</li>
  <li><b>Послухайте 30–60 секунд.</b> Не перебивайте чужий зв'язок.</li>
  <li>Тисніть PTT, зачекайте пів секунди, тоді говоріть. Тримайте рацію за 5–10 см від рота.</li></ol>
  <h3>Перевірка репітера</h3>
  <div class="say">${esc(c)} тест через ${esc(rep ? rep.call : '[репітер]')}</div>
  <p>Відпустіть PTT. Почули «хвіст» репітера (коротке шипіння або сигнал) — ви до нього дістаєте.</p>
  <h3>Загальний виклик (CQ)</h3>
  <div class="say">Всім, всім, тут ${esc(c)}. ${esc(spell(c, UKR))}. Хто мене чує — прийом.</div>
  <h3>Виклик конкретної станції</h3>
  <div class="say">UR0XYZ, тут ${esc(c)}, прийом.</div>
  <h3>Під час зв'язку</h3>
  <ul><li>Обмін: ім'я (${esc(nm)}), QTH (${esc(p.qth || '[місто]')}), рапорт — наприклад «чую на 5 і 9».</li>
  <li>Короткі передачі. Між ними — пауза 2–3 секунди, щоб інші могли вклинитися.</li>
  <li>Називайте свій позивний на початку й у кінці зв'язку, а в довгому зв'язку — що 10 хвилин.</li>
  <li>Наприкінці: «${esc(c)}, дякую, до зв'язку, сімдесят три (73)».</li></ul>
  <h3>Рапорт RS</h3>
  <ul><li><b>R</b> — розбірливість 1–5 (5 — все чути без втрат).</li><li><b>S</b> — сила сигналу 1–9 (за S-метром або на слух).</li></ul>
  <h3>Корисні вирази</h3>
  <ul><li><b>Прийом</b> — ваша черга говорити.</li><li><b>73</b> — найкращі побажання.</li><li><b>QTH</b> — місцезнаходження.</li>
  <li><b>QRZ?</b> — хто мене кличе?</li><li><b>QSY</b> — перехід на іншу частоту.</li><li><b>QRM / QRN</b> — завади від станцій / природні.</li><li><b>Break</b> — прохання перервати зв'язок (лише терміново).</li></ul>
  <h3>Не можна</h3>
  <ul><li>Працювати без позивного або під чужим.</li><li>Лаятися, вести комерційні переговори, транслювати музику.</li>
  <li>Під час війни — називати військові об'єкти, техніку, наслідки ударів.</li></ul>
  <p class="muted">Записуйте кожен зв'язок у Журнал — кнопка нижче.</p>
  <p><button class="btn" id="tolog">Відкрити журнал</button></p></div>`;
  $('#psv').onclick = () => {
    const c2 = $('#pc').value.trim().toUpperCase();
    if (c2 && !/^[A-Z0-9/]{3,12}$/.test(c2)) return alert('Позивний латиницею й цифрами, напр. UR0ABC');
    localStorage.prof = JSON.stringify({call: c2, name: $('#pn').value.trim(), qth: $('#pq').value.trim()}); render();
  };
  $('#tolog').onclick = () => { msub = 'log'; localStorage.msub = msub; render(); };
}
function nearestFm() {
  return all().filter(r => r.mode === 'FM').map(r => ({...r, d: dist(me, r)})).sort((a, b) => a.d - b.d)[0];
}

// ---------- Журнал + ADIF ----------
let logs = JSON.parse(localStorage.logs || '[]');
const saveLogs = () => localStorage.logs = JSON.stringify(logs);
const pad = n => String(n).padStart(2, '0');
function renderLog(m) {
  const now = new Date(), d = `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())}`, t = `${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}`;
  m.innerHTML = moreTabs() + `<div class="form">
  <div style="display:flex;gap:8px"><div style="flex:1"><label>Дата (UTC)</label><input id="ld" type="date" value="${d}"></div><div style="flex:1"><label>Час (UTC)</label><input id="lt" type="time" value="${t}"></div></div>
  <label>Позивний кореспондента</label><input id="lc" autocapitalize="characters" placeholder="UR0XYZ">
  <div style="display:flex;gap:8px"><div style="flex:1"><label>Частота, МГц</label><input id="lf" inputmode="decimal" value="${localStorage.lastF || '145.500'}"></div>
  <div style="flex:1"><label>Режим</label><select id="lm">${['FM','AM','SSB','CW','FT8','RTTY','DMR','C4FM','D-STAR'].map(x => `<option ${x === (localStorage.lastM || 'FM') ? 'selected' : ''}>${x}</option>`).join('')}</select></div></div>
  <div style="display:flex;gap:8px"><div style="flex:1"><label>RS надіслано</label><input id="ls" value="59"></div><div style="flex:1"><label>RS отримано</label><input id="lr" value="59"></div></div>
  <label>Ім'я / QTH / примітка</label><input id="ln">
  <p><button class="btn pri" id="lsv">Записати в журнал</button></p>
  <div class="row" style="padding:0"><button class="btn" id="ladi" ${logs.length ? '' : 'disabled'}>Експорт ADIF</button><button class="btn" id="lcsv" ${logs.length ? '' : 'disabled'}>Експорт CSV</button></div></div>
  <div class="list">${logs.slice().reverse().map((q, i) => `<div class="freq"><div><b class="mono">${esc(q.call)}</b> <span class="muted">${esc(q.d)} ${esc(q.t)} UTC</span>
  <div class="muted">${esc(q.f)} МГц ${esc(q.m)} · ${esc(q.s)}/${esc(q.r)}${q.n ? ' · ' + esc(q.n) : ''}</div></div><button class="chip" data-ldel="${logs.length - 1 - i}" aria-label="Видалити">✕</button></div>`).join('') || '<div class="note">Журнал порожній</div>'}</div>`;
  $('#lsv').onclick = () => {
    const q = {d: $('#ld').value, t: $('#lt').value, call: $('#lc').value.trim().toUpperCase(), f: $('#lf').value.trim().replace(',', '.'), m: $('#lm').value, s: $('#ls').value.trim(), r: $('#lr').value.trim(), n: $('#ln').value.trim()};
    if (!q.call) return alert('Вкажіть позивний кореспондента');
    if (!(parseFloat(q.f) > 0)) return alert('Вкажіть частоту');
    localStorage.lastF = q.f; localStorage.lastM = q.m; logs.push(q); saveLogs(); render();
  };
  m.querySelectorAll('[data-ldel]').forEach(b => b.onclick = () => { if (confirm('Видалити запис?')) { logs.splice(+b.dataset.ldel, 1); saveLogs(); render(); } });
  $('#ladi').onclick = () => shareTxt('log.adi', adif());
  $('#lcsv').onclick = () => shareTxt('log.csv', 'date_utc,time_utc,call,freq_mhz,mode,rst_sent,rst_rcvd,note\n' + logs.map(q => [q.d, q.t, q.call, q.f, q.m, q.s, q.r, '"' + String(q.n).replace(/"/g, '""') + '"'].join(',')).join('\n'));
}
function adif() {
  const f = (k, v) => v ? `<${k}:${new TextEncoder().encode(String(v)).length}>${v} ` : '';
  const band = mhz => mhz >= 144 && mhz <= 148 ? '2m' : mhz >= 430 && mhz <= 440 ? '70cm' : mhz >= 50 && mhz <= 54 ? '6m' : ([[1.8, 2, '160m'], [3.5, 4, '80m'], [5.06, 5.45, '60m'], [7, 7.3, '40m'], [10.1, 10.15, '30m'], [14, 14.35, '20m'], [18.068, 18.168, '17m'], [21, 21.45, '15m'], [24.89, 24.99, '12m'], [28, 29.7, '10m']].find(b => mhz >= b[0] && mhz <= b[1]) || [])[2] || '';
  const mode = m => m === 'C4FM' ? 'DIGITALVOICE' : m === 'D-STAR' ? 'DIGITALVOICE' : m;
  return `Repeaters UA log export\n${f('ADIF_VER', '3.1.4')}${f('PROGRAMID', 'RepeatersUA')}<EOH>\n` + logs.map(q =>
    f('CALL', q.call) + f('QSO_DATE', q.d.replace(/-/g, '')) + f('TIME_ON', q.t.replace(':', '')) + f('FREQ', parseFloat(q.f).toFixed(6)) +
    f('BAND', band(parseFloat(q.f))) + f('MODE', mode(q.m)) + f('RST_SENT', q.s) + f('RST_RCVD', q.r) + f('STATION_CALLSIGN', myCall()) +
    (q.g ? f('GRIDSQUARE', q.g) : '') + f('MY_GRIDSQUARE', loc(me.lat, me.lon)) + f('COMMENT', q.n) + (q.swl ? f('SWL', 'Y') : '') + '<EOR>').join('\n') + '\n';
}

// ---------- Час UTC, схід і захід Сонця (алгоритм NOAA) ----------
function sunTimes(date, lat, lon) {
  const rad = Math.PI / 180, J = date.getTime() / 864e5 + 2440587.5, n = Math.round(J - 2451545 - 0.0009 + lon / 360);
  const Js = 2451545 + 0.0009 - lon / 360 + n, M = (357.5291 + 0.98560028 * (Js - 2451545)) % 360;
  const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
  const L = (M + 102.9372 + C + 180) % 360, Jt = Js + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad);
  const dec = Math.asin(Math.sin(L * rad) * Math.sin(23.44 * rad));
  const cw = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
  if (cw < -1 || cw > 1) return null;
  const w = Math.acos(cw) / rad, d = j => new Date((j - 2440587.5) * 864e5);
  return {rise: d(Jt - w / 360), set: d(Jt + w / 360), noon: d(Jt)};
}
let clockT = null;
function renderTime(m) {
  const fmt = (d, utc) => d ? (utc ? `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` : `${pad(d.getHours())}:${pad(d.getMinutes())}`) : '—';
  const st = sunTimes(new Date(), me.lat, me.lon), dayLen = st ? (st.set - st.rise) / 36e5 : 0;
  m.innerHTML = moreTabs() + `<div class="grid" style="margin-top:4px"><div><span class="muted">UTC</span><b class="mono" id="cu" style="font-size:30px">--:--:--</b></div>
  <div><span class="muted">Місцевий</span><b class="mono" id="cl" style="font-size:30px">--:--:--</b></div></div>
  <div class="grid"><div><span class="muted">Схід Сонця</span><b class="mono">${fmt(st && st.rise)}</b><span class="muted">${fmt(st && st.rise, 1)} UTC</span></div>
  <div><span class="muted">Захід Сонця</span><b class="mono">${fmt(st && st.set)}</b><span class="muted">${fmt(st && st.set, 1)} UTC</span></div>
  <div><span class="muted">Сонячний полудень</span><b class="mono" style="font-size:18px">${fmt(st && st.noon)}</b></div>
  <div><span class="muted">Тривалість дня</span><b class="mono" style="font-size:18px">${Math.floor(dayLen)} год ${Math.round(dayLen % 1 * 60)} хв</b></div></div>
  <div class="note">Для ${loc(me.lat, me.lon)} (${me.lat.toFixed(3)}, ${me.lon.toFixed(3)}). Точність ±1–2 хв. У журналі й ADIF час — UTC.</div>`;
  clearInterval(clockT);
  const tick = () => { const d = new Date(), u = $('#cu'); if (!u) return clearInterval(clockT);
    u.textContent = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`; $('#cl').textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
  tick(); clockT = setInterval(tick, 1000);
}

// ---------- Набори каналів ----------
let sets = JSON.parse(localStorage.sets || '{}');
const saveSets = () => localStorage.sets = JSON.stringify(sets);
function currentChannels() { const out = []; for (let n = 1; n <= 200; n++) { const c = chan(n); if (c) out.push({...c, n}); } return out; }
function renderSets(m) {
  const cur = currentChannels();
  m.innerHTML = moreTabs() + `<div class="note">Набір — це знімок каналів рації (наприклад «Дорога», «Похід», «Місто»). Застосування додає зміни в Редактор каналів; у рацію вони потрапляють після «Записати зміни».</div>
  <div class="form"><label>Назва нового набору</label><input id="sn" placeholder="Похід">
  <p><button class="btn pri" id="ssv" ${cur.length ? '' : 'disabled'}>Зберегти поточні канали (${cur.length})</button></p>
  ${cur.length ? '' : '<div class="muted">Спершу зчитайте канали з рації або імпортуйте CSV у Редакторі каналів.</div>'}
  <label><input type="checkbox" id="sclr" style="width:auto" checked> Під час застосування очищати канали, яких немає в наборі</label></div>
  <div class="list">${Object.keys(sets).map(k => `<div class="freq"><div><b>${esc(k)}</b><div class="muted">${sets[k].length} каналів</div></div>
  <div style="display:flex;gap:6px"><button class="chip on" data-sap="${esc(k)}">Застосувати</button><button class="chip" data-sdel="${esc(k)}" aria-label="Видалити">✕</button></div></div>`).join('') || '<div class="note">Наборів ще немає</div>'}</div>`;
  $('#ssv').onclick = () => { const k = $('#sn').value.trim(); if (!k) return alert('Вкажіть назву'); if (sets[k] && !confirm('Замінити набір «' + k + '»?')) return; sets[k] = cur; saveSets(); render(); };
  m.querySelectorAll('[data-sdel]').forEach(b => b.onclick = () => { if (confirm('Видалити набір?')) { delete sets[b.dataset.sdel]; saveSets(); render(); } });
  m.querySelectorAll('[data-sap]').forEach(b => b.onclick = () => applySet(sets[b.dataset.sap], $('#sclr').checked));
}
const sameCh = (a, b) => a && b && ['name','rx','off','tone','power'].every(k => String(a[k] ?? '') === String(b[k] ?? '')) && ['narrow','am','scan1','scan2','txoff'].every(k => !!a[k] === !!b[k]);
function applySet(list, clear) {
  if (!rch) return alert('Спершу зчитайте канали з рації (Рація → Редактор каналів), щоб застосунок знав, що в ній зараз.');
  const want = {}; list.forEach(c => want[c.n] = c);
  rchg = {};
  for (let n = 1; n <= 200; n++) {
    const has = (rch || []).find(c => c.n === n), w = want[n];
    if (w) { const {n: _, ...c} = w; if (!sameCh(has, c)) rchg[n] = c; }
    else if (clear && has) rchg[n] = {empty: true};
  }
  saveR(); tab = 'radio'; rmode = 'edit'; render();
  alert('Змін: ' + Object.keys(rchg).length + '. Перевірте й натисніть «Записати зміни».');
}

// ---------- Імпорт CSV CHIRP у редактор ----------
function importChirpCsv(text) {
  const lines = text.replace(/\r/g, '').split('\n').filter(Boolean);
  const h = lines.shift().split(',').map(s => s.trim());
  const ix = k => h.indexOf(k), cnt = {ok: 0, skip: 0};
  if (ix('Frequency') < 0) return alert('Це не CSV CHIRP: немає колонки Frequency');
  const base = ix('Location') >= 0 && lines.some(l => +l.split(',')[ix('Location')] === 0) ? 1 : 0;
  lines.forEach(l => {
    const p = l.split(','), g = k => (p[ix(k)] || '').trim();
    const n = (parseInt(g('Location')) || 0) + base, rx = parseFloat(g('Frequency'));
    if (n < 1 || n > 200 || !(rx > 0)) return cnt.skip++;
    const dup = g('Duplex'), offv = parseFloat(g('Offset')) || 0, off = dup === '-' ? -offv : dup === '+' ? offv : 0;
    const tm = g('Tone'), mode = g('Mode');
    const tone = tm === 'Tone' || tm === 'TSQL' ? String(parseFloat(g('rToneFreq'))) : tm === 'DTCS' ? 'D' + g('DtcsCode').padStart(3, '0') + (g('DtcsPolarity')[0] === 'R' ? 'I' : 'N') : '';
    rchg[n] = {name: g('Name').replace(/[^ -~]/g, '').slice(0, 10), rx, off, tone, narrow: mode === 'NFM' || mode === 'NAM', am: mode === 'AM' || mode === 'NAM', power: 2, scan1: g('Skip') !== 'S', scan2: false};
    cnt.ok++;
  });
  saveR(); render();
  alert(`Імпортовано каналів: ${cnt.ok}${cnt.skip ? ', пропущено: ' + cnt.skip : ''}. Перевірте й натисніть «Записати зміни».`);
}
function pickFile(cb) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.csv,text/csv,text/plain,*/*';
  i.onchange = () => { const f = i.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => cb(r.result); r.readAsText(f); };
  i.click();
}

// ---------- Резервні копії рації ----------
function renderBackups(m) {
  const list = window.Android && Android.listBackups ? JSON.parse(Android.listBackups()) : [];
  m.innerHTML = moreTabs() + `<div class="note">Копія пам'яті рації створюється автоматично перед кожним читанням і записом. <b>«Лише канали»</b> — перенести канали з копії в будь-яку рацію K-серії, навіть з іншою прошивкою (спершу зчитайте ту рацію). <b>«Відновити все»</b> — повна копія з налаштуваннями, лише для тієї самої рації й прошивки.</div>
  <button class="btn" id="bimp">📂 Відкрити файл копії (.bin)</button>
  <div class="box mono" id="rlog" style="font-size:13px;white-space:pre-wrap">${esc(rlog.join('\n')) || 'Журнал порожній'}</div>
  <div class="list">${list.slice().reverse().map(b => `<div class="freq" style="flex-wrap:wrap;gap:8px"><div><b>${new Date(b.time).toLocaleString('uk-UA')}</b><div class="muted mono">${esc(b.name)} · ${(b.size / 1024).toFixed(1)} КБ</div></div>
  <div style="display:flex;gap:6px"><button class="chip on" data-bch="${esc(b.name)}">📻 Лише канали</button><button class="chip" data-bre="${esc(b.name)}">Відновити все</button><button class="chip" data-bex="${esc(b.name)}">Зберегти</button><button class="chip" data-bdl="${esc(b.name)}" aria-label="Видалити">✕</button></div></div>`).join('') || '<div class="note">Копій ще немає. Зчитайте рацію у вкладці «Рація».</div>'}</div>`;
  m.querySelectorAll('[data-bre]').forEach(b => b.onclick = () => { if (confirm('Записати в рацію ВСЮ копію ' + b.dataset.bre + '?\n\nУсе в рації (канали й налаштування) буде замінено. Робіть це лише для тієї самої рації з тією самою прошивкою. Для іншої рації натисніть «Лише канали».')) { rlog = []; Android.radioRestoreFile(b.dataset.bre); } });
  m.querySelectorAll('[data-bch]').forEach(b => b.onclick = () => {
    if (!rch) return alert('Спершу підключіть рацію, в яку переносите канали, і натисніть «Зчитати з рації» на вкладці «Рація». Потім поверніться сюди.');
    let L; try { L = JSON.parse(Android.backupChannels(b.dataset.bch)); } catch (e) { return alert('Не вдалося прочитати копію'); }
    const by = {}; L.forEach(c => by[c.n] = c); let k = 0;
    for (let n = 1; n <= 200; n++) { const c = by[n] || null, cur = chan(n);
      if (JSON.stringify(c && {...c, n: 0}) !== JSON.stringify(cur && {...cur, n: 0})) { if (c) { const x = {...c}; delete x.n; rchg[n] = x; } else rchg[n] = {empty: true}; k++; } }
    saveR();
    if (!k) return alert('Канали в копії такі самі, як у рації.');
    if (confirm(`У редактор перенесено ${k} змін каналів. Налаштування рації не змінюються. Перейти на вкладку «Рація», щоб переглянути й «Записати зміни»?`)) { tab = 'radio'; rmode = 'edit'; detail = null; render(); }
  });
  if ($('#bimp')) $('#bimp').onclick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.bin,*/*';
    i.onchange = () => { const f = i.files[0]; if (!f) return; const r = new FileReader();
      r.onload = () => { const u = new Uint8Array(r.result); let s = ''; for (let j = 0; j < u.length; j += 8192) s += String.fromCharCode.apply(null, u.subarray(j, j + 8192));
        const e = Android.importBackup(f.name, btoa(s)); if (e) alert(e); else render(); };
      r.readAsArrayBuffer(f); };
    i.click(); };
  m.querySelectorAll('[data-bex]').forEach(b => b.onclick = () => alert(Android.exportBackup(b.dataset.bex)));
  m.querySelectorAll('[data-bdl]').forEach(b => b.onclick = () => { if (confirm('Видалити копію?')) { Android.deleteBackup(b.dataset.bdl); render(); } });
}

// ---------- Налаштування ----------
function renderSettings(m) {
  const ti = window.Android && Android.tileCacheInfo ? Android.tileCacheInfo() : '—';
  m.innerHTML = moreTabs() + `<div class="form">
  <h3 style="margin:8px 0 4px">Офлайн-карта</h3>
  <div class="muted">Тайли карти, які ви переглядали з інтернетом, зберігаються на телефоні й показуються без мережі (до 30 днів, потім оновлюються). Щоб мати карту в поході, заздалегідь перегляньте потрібний район на кількох масштабах. Масове завантаження цілих областей заборонене правилами OpenStreetMap.</div>
  <p class="muted">У кеші: <b id="tci">${esc(ti)}</b></p>
  <p><button class="btn" id="tcl">Очистити кеш карти</button></p>
  ${updBlock()}</div>`;
  $('#tcl').onclick = () => { if (window.Android && confirm('Видалити збережені тайли?')) { Android.clearTiles(); render(); } };
  bindUpdBlock();
}

// ---------- Позначки репітерів ----------
let marks = JSON.parse(localStorage.marks || '{}');
const markOf = r => marks[r.call + '|' + Number(r.rx).toFixed(3)];
function markDot(r) { const k = markOf(r); return k ? `<span title="${k.s === 'ok' ? 'працює звідси' : 'не відкривається'}" style="display:inline-block;width:10px;height:10px;border-radius:5px;margin-left:6px;background:${k.s === 'ok' ? '#5FD3B4' : '#F25F5C'}"></span>` : ''; }
function setMark(r, s) {
  const key = r.call + '|' + Number(r.rx).toFixed(3);
  if (s) marks[key] = {s, t: new Date().toLocaleDateString('uk-UA'), at: loc(me.lat, me.lon)}; else delete marks[key];
  localStorage.marks = JSON.stringify(marks);
}

// ---------- Профіль траси ----------
let _elev = null;
function elevDone(a) { _elev && _elev.ok(a); }
function elevFail(e) { _elev && _elev.fail(new Error(e)); }
function getElev(pts, z) {
  if (!(window.Android && Android.elevations)) return Promise.reject(new Error('Працює лише в Android-застосунку'));
  return new Promise((ok, fail) => { _elev = {ok, fail}; if (z && z < 12 && Android.elevationsZ) Android.elevationsZ(JSON.stringify(pts), z); else Android.elevations(JSON.stringify(pts)); setTimeout(() => fail(new Error('тайм-аут')), 90000); });
}
function detailExtras(r) {
  const k = markOf(r);
  return `<div class="box"><b>Ваша позначка</b><div class="muted" style="margin:4px 0 8px">${k ? (k.s === 'ok' ? 'Працює звідси' : 'Не відкривається') + ' · ' + esc(k.t) + ' · ' + esc(k.at) : 'Ще не позначено'}</div>
  <div style="display:flex;gap:8px"><button class="btn" id="mk1" style="${k && k.s === 'ok' ? 'background:#5FD3B4;color:#0E1417' : ''}">Працює</button><button class="btn" id="mk0" style="${k && k.s === 'bad' ? 'background:#F25F5C;color:#0E1417' : ''}">Не відкривається</button>${k ? '<button class="btn" id="mkx" style="flex:0 0 60px">✕</button>' : ''}</div></div>
  <div class="box"><b>Профіль траси</b><div class="muted" style="margin:4px 0 8px">Рельєф між вами й репітером за відкритими даними висот (крок ~30 м). Будинки й ліс не враховано.</div>
  <div style="display:flex;gap:8px;align-items:end"><div style="flex:1"><label>Висота вашої антени, м</label><input id="ph" inputmode="decimal" value="${localStorage.myH || '1.5'}"></div><button class="btn pri" id="pgo" style="flex:1">Побудувати</button></div>
  <div id="pout"></div></div>`;
}
function bindDetailExtras(r) {
  $('#mk1').onclick = () => { setMark(r, 'ok'); render(); };
  $('#mk0').onclick = () => { setMark(r, 'bad'); render(); };
  if ($('#mkx')) $('#mkx').onclick = () => { setMark(r, null); render(); };
  $('#pgo').onclick = async () => {
    const hMe = parseFloat($('#ph').value.replace(',', '.')) || 1.5; localStorage.myH = hMe;
    const N = 120, pts = []; for (let i = 0; i <= N; i++) pts.push([me.lat + (r.lat - me.lat) * i / N, me.lon + (r.lon - me.lon) * i / N]);
    $('#pout').innerHTML = '<p class="muted">Завантажую рельєф…</p>';
    try { const el = await getElev(pts); $('#pout').innerHTML = profileSvg(el, dist(me, r), hMe, r.hgt || 30, r.rx); }
    catch (e) { $('#pout').innerHTML = '<p style="color:#F25F5C">Не вдалося: ' + esc(e.message) + '</p>'; }
  };
}
// Пряма видимість з урахуванням кривизни Землі (k = 4/3) і 60% першої зони Френеля
function profileAnalysis(el, dKm, hMe, hRep, fMHz) {
  const N = el.length - 1, R = 6371e3 * 4 / 3, D = dKm * 1000, lam = 300 / fMHz;
  const a0 = el[0] + hMe, a1 = el[N] + hRep;
  let worst = Infinity, worstI = 0, blocked = false, fres = false; const pts = [];
  for (let i = 0; i <= N; i++) {
    const d1 = D * i / N, d2 = D - d1, bulge = d1 * d2 / (2 * R);
    const ground = el[i] + bulge, los = a0 + (a1 - a0) * i / N, f1 = i > 0 && i < N ? Math.sqrt(lam * d1 * d2 / D) : 0;
    const clr = los - ground; pts.push({ground, los, f1});
    if (i > 0 && i < N) { if (clr < 0) blocked = true; else if (clr < 0.6 * f1) fres = true; if (clr - 0.6 * f1 < worst) { worst = clr - 0.6 * f1; worstI = i; } }
  }
  return {pts, blocked, fres, worstKm: dKm * worstI / N, a0, a1};
}
function profileSvg(el, dKm, hMe, hRep, fMHz) {
  const A = profileAnalysis(el, dKm, hMe, hRep, fMHz), W = 340, H = 170, P = 24;
  const ys = A.pts.flatMap(p => [p.ground, p.los + p.f1]), lo = Math.min(...A.pts.map(p => p.ground)) - 10, hi = Math.max(...ys) + 10;
  const X = i => P + (W - 2 * P) * i / (A.pts.length - 1), Y = v => H - P - (H - 2 * P) * (v - lo) / (hi - lo);
  const ground = A.pts.map((p, i) => `${X(i).toFixed(1)},${Y(p.ground).toFixed(1)}`).join(' ');
  const fz = A.pts.map((p, i) => `${X(i).toFixed(1)},${Y(p.los - 0.6 * p.f1).toFixed(1)}`).join(' ');
  const verdict = A.blocked ? ['Пряма видимість перекрита рельєфом', '#F25F5C', 'Зв\'язок можливий лише відбитим сигналом або з вищої точки.']
    : A.fres ? ['Видимість є, але зона Френеля частково перекрита', '#F2A65A', 'Можливі втрати 3–6 дБ. Підніміться вище або візьміть кращу антену.']
    : ['Пряма видимість чиста', '#5FD3B4', 'Рельєф не заважає. Будинки й ліс можуть додати втрат.'];
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${verdict[0]}" style="margin-top:10px;background:#0E1417;border-radius:10px">
  <polygon points="${P},${H - P} ${ground} ${W - P},${H - P}" fill="#3A4A3F"/>
  <polyline points="${fz}" fill="none" stroke="#F2A65A" stroke-width="1" stroke-dasharray="3 3"/>
  <line x1="${X(0)}" y1="${Y(A.a0)}" x2="${X(A.pts.length - 1)}" y2="${Y(A.a1)}" stroke="${verdict[1]}" stroke-width="2"/>
  <circle cx="${X(0)}" cy="${Y(A.a0)}" r="4" fill="#4DA3FF"/><circle cx="${X(A.pts.length - 1)}" cy="${Y(A.a1)}" r="4" fill="#E6EEF0"/>
  <text x="${P}" y="14" fill="#8FA3A9" font-size="10">${Math.round(hi)} м</text><text x="${P}" y="${H - 8}" fill="#8FA3A9" font-size="10">0 км · ${Math.round(el[0])} м</text>
  <text x="${W - P}" y="${H - 8}" fill="#8FA3A9" font-size="10" text-anchor="end">${fmtKm(dKm)} км · ${Math.round(el[el.length - 1])} м + ${hRep} м</text></svg>
  <p style="margin:8px 0 2px;color:${verdict[1]};font-weight:700">${verdict[0]}</p><p class="muted" style="margin:0">${verdict[2]}${A.blocked || A.fres ? ' Найгірша точка — ' + fmtKm(A.worstKm) + ' км від вас.' : ''}</p>
  <p class="muted" style="margin:4px 0 0">Помаранчевий пунктир — межа 60% першої зони Френеля. Кривизна Землі врахована (k = 4/3).</p>`;
}

// ---------- Аварійний режим ----------
let emT = null, emAudio = null, emOn = false;
function emergencyMode() {
  if (window.Android && Android.keepOn) Android.keepOn(true);
  const ov = document.createElement('div'); ov.id = 'emv';
  ov.style.cssText = 'position:fixed;inset:0;background:#000;z-index:9999;display:flex;flex-direction:column;gap:12px;padding:20px;overflow:auto';
  const bat = window.Android && Android.battery ? Android.battery() : null;
  ov.innerHTML = `<div style="display:flex;justify-content:space-between;color:#E6EEF0"><b style="font-size:22px">Аварійний режим</b><span class="mono">${bat != null ? 'Батарея ' + bat + '%' : ''}</span></div>
  <div class="muted mono">${me.lat.toFixed(5)}, ${me.lon.toFixed(5)} · ${loc(me.lat, me.lon)}</div>
  <button class="btn red" id="em112" style="height:80px;font-size:24px">Подзвонити 112</button>
  <button class="btn" id="emmay" style="height:64px;font-size:18px">Текст MAYDAY з координатами</button>
  <button class="btn" id="emtor" style="height:64px;font-size:18px">Ліхтарик</button>
  <button class="btn" id="emsos" style="height:64px;font-size:18px">SOS спалахами ліхтарика</button>
  <button class="btn" id="emsnd" style="height:64px;font-size:18px">SOS звуком</button>
  <button class="btn" id="emscr" style="height:64px;font-size:18px">Білий екран-маяк</button>
  <div class="muted" style="line-height:1.5">Економія батареї: вимкніть Wi-Fi і Bluetooth, зменште яскравість. Рацію тримайте на прийомі й виходьте на передачу коротко, з паузами 1–2 хв.</div>
  <button class="btn" id="emx" style="height:56px">Вийти з аварійного режиму</button>`;
  document.body.appendChild(ov);
  const stop = () => { clearTimeout(emT); emT = null; if (window.Android && Android.torch) Android.torch(false); if (emAudio) { emAudio.close(); emAudio = null; } ov.style.background = '#000'; };
  $('#em112').onclick = () => window.Android ? Android.dial('112') : location.href = 'tel:112';
  $('#emmay').onclick = () => shareTxt('MAYDAY', maydayText());
  $('#emtor').onclick = () => { const on = !emOn; stop(); emOn = on; if (window.Android) Android.torch(on); };
  $('#emsos').onclick = () => { stop(); emOn = false; morseLoop(v => window.Android && Android.torch(v)); };
  $('#emsnd').onclick = () => { stop(); emAudio = new (window.AudioContext || window.webkitAudioContext)(); const o = emAudio.createOscillator(), g = emAudio.createGain(); o.frequency.value = 1000; g.gain.value = 0; o.connect(g).connect(emAudio.destination); o.start(); morseLoop(v => g.gain.value = v ? 0.8 : 0); };
  $('#emscr').onclick = () => { stop(); ov.style.background = '#fff'; ov.onclick = e => { if (e.target === ov) { ov.style.background = '#000'; ov.onclick = null; } }; };
  $('#emx').onclick = () => { stop(); emOn = false; ov.remove(); if (window.Android && Android.keepOn) Android.keepOn(false); };
}
// ··· ——— ··· : крапка 1 одиниця, тире 3, пауза між знаками 1, між літерами 3, між повтореннями 7
function morseLoop(set) {
  const u = 250, seq = [];
  ['...', '---', '...'].forEach((l, li) => { [...l].forEach((s, si) => { seq.push([1, s === '.' ? 1 : 3]); if (si < l.length - 1) seq.push([0, 1]); }); seq.push([0, li < 2 ? 3 : 7]); });
  let i = 0; const step = () => { const [v, d] = seq[i % seq.length]; set(!!v); i++; emT = setTimeout(step, d * u); }; step();
}
function maydayText() {
  return `MAYDAY MAYDAY MAYDAY\nТут ${myCall() || "[позивний або ім'я]"}${myName() ? ' (' + myName() + ')' : ''}\nКоординати: ${me.lat.toFixed(5)}, ${me.lon.toFixed(5)} (${loc(me.lat, me.lon)})\nЩо сталося: [ОПИС]\nЛюдей: [К-СТЬ]\nЩо потрібно: [ДОПОМОГА]`;
}
