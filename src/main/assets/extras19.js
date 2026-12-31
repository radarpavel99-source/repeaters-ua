// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── ATS Mini (ESP32-S3 + SI4732): керування протоколом Ad hoc — за документацією esp32-si4732/ats-mini
(function () {
  // Порядок діапазонів як у прошивці: команда B/b перемикає на сусідній.
  const BD = [['VHF', 64e6, 108e6], ['ALL', 15e4, 3e7], ['11M', 256e5, 261e5], ['13M', 215e5, 219e5], ['15M', 189e5, 191e5], ['16M', 174e5, 181e5], ['19M', 151e5, 159e5], ['22M', 135e5, 139e5], ['25M', 11e6, 13e6], ['31M', 9e6, 11e6], ['41M', 7e6, 9e6], ['49M', 5e6, 7e6], ['60M', 4e6, 51e5], ['75M', 35e5, 4e6], ['90M', 3e6, 35e5], ['MW3', 17e5, 35e5], ['MW2', 495e3, 1701e3], ['MW1', 15e4, 18e5], ['160M', 18e5, 2e6], ['80M', 35e5, 4e6], ['40M', 7e6, 73e5], ['30M', 1e7, 102e5], ['20M', 14e6, 144e5], ['17M', 18e6, 182e5], ['15M', 21e6, 215e5], ['12M', 248e5, 25e6], ['10M', 28e6, 297e5], ['CB', 25e6, 28e6]];
  const PRE = [['FT8', [[3573, 'USB'], [7074, 'USB'], [10136, 'USB'], [14074, 'USB'], [18100, 'USB'], [21074, 'USB'], [28074, 'USB']]], ['Аварійні частоти IARU', [[3760, 'LSB'], [7110, 'LSB'], [14300, 'USB'], [18160, 'USB'], [21360, 'USB']]], ['SSTV', [[14230, 'USB']]], ['Маяки NCDXF (Морзе)', [[14100, 'USB'], [18110, 'USB'], [21150, 'USB'], [24930, 'USB'], [28200, 'USB']]], ['Сі-Бі', [[27065, 'AM'], [27135, 'AM']]], ['Точний час WWV', [[5000, 'AM'], [10000, 'AM'], [15000, 'AM']]]];
  let on = false, how = '', note = '', S = null, buf = [], found = {}, W = [], lastS = 0, tries = 0, tm = null, hist = [], mem = J('atsMem', []), rdM = null, shot = null, busy = '', stopQ = false, sc = null;
  function J(k, d) { try { return JSON.parse(localStorage[k]) || d; } catch (e) { return d; } }
  const $$ = id => document.getElementById(id), sleep = t => new Promise(r => setTimeout(r, t));
  const tx = s => { if (window.Android && Android.atsSend) Android.atsSend(btoa(s)); };
  const fkhz = f => f >= 64e6 ? (f / 1e6).toFixed(2) + ' МГц' : (f / 1e3).toFixed(f % 1000 ? 2 : 0) + ' кГц';
  /** Чекає стан, що підходить; false — не дочекався. */
  const until = (ok, ms = 2500) => new Promise(r => { const w = {ok, r}; W.push(w); setTimeout(() => { const i = W.indexOf(w); if (i >= 0) { W.splice(i, 1); r(false); } }, ms); });
  const fresh = () => until(() => true);

  window.atsFound = (a, n, r) => { found[a] = {n, r}; ui(); };
  window.atsState = (s, m) => {
    note = m || ''; if (s === 1) { on = true; how = m; note = ''; S = null; buf = []; tries = 0; lastS = Date.now(); hist = []; clearInterval(tm); tm = setInterval(watch, 500); } else if (s === 0) { on = false; stopQ = true; clearInterval(tm); shot = null; if (rdM) rdM.end(false); } ui(); };
  // «t» перемикає звіт туди-сюди, тому шлемо його лише тоді, коли звіту немає
  function watch() { if (on && !shot && Date.now() - lastS > (S ? 2500 : 1300) && tries < 8) { tries++; lastS = Date.now(); tx('\n'); tx('t'); if (tries === 4) { note = 'Приймач мовчить. Перевірте в ньому Settings: для цього з\'єднання має бути вибрано Ad hoc.'; ui(); } } }
  window.atsRx = b => {
    const a = atob(b); for (let i = 0; i < a.length; i++) {
      const c = a.charCodeAt(i);
      if (shot) { shot.t = Date.now(); if (shot.d.length || c === 66) { shot.d.push(c); if (shot.d.length === 2 && c !== 77) shot.d = c === 66 ? [66] : []; } if (shot.d.length === 6) shot.n = shot.d[2] | shot.d[3] << 8 | shot.d[4] << 16; if (shot.n && shot.d.length >= shot.n) { const s = shot; shot = null; buf = []; s.end(Uint8Array.from(s.d)); } continue; }
      if (c === 10 || c === 13) { if (buf.length) line(String.fromCharCode(...buf)); buf = []; } else if (buf.length < 400) buf.push(c);
    } };
  function line(t) {
    const m = t.match(/^(\d+),(\d+),(-?\d+),(-?\d+),([^,]+),(FM|LSB|USB|AM),([^,]*),([^,]*),(\d+),(\d+),(\d+),(\d+),(\d+),([\d.]+),(\d+)$/);
    if (m) {
      const fm = m[6] === 'FM', first = !S || /мовчить/.test(note); S = {ver: +m[1], f: fm ? +m[2] * 1e4 : +m[2] * 1000 + (/SB/.test(m[6]) ? +m[3] : 0), band: m[5], mode: m[6], step: m[7], bw: m[8], agc: +m[9], vol: +m[10], rssi: +m[11], snr: +m[12], v: +m[14]}; lastS = Date.now(); tries = 0; if (/мовчить/.test(note)) note = ''; if (first) ui();
      hist.push([S.rssi, S.snr]); if (hist.length > 170) hist.shift(); if (rdM && Date.now() - rdM.t > 250) rdM.end(true); W = W.filter(w => !(w.ok(S) && (w.r(true), 1))); live(); return; }
    const q = t.match(/^#(\d\d),([^,]+),(\d+),(FM|LSB|USB|AM)(?:,(.*))?$/); if (q && rdM) { rdM.l.push({s: +q[1], b: q[2], f: +q[3], m: q[4], n: q[5] || ''}); rdM.t = Date.now(); return; }
    const e = t.match(/Error: (.*)/); if (e) { note = '⚠ Приймач: ' + ({'Frequency is out of range for the current band': 'частота поза діапазоном', 'Invalid memory slot number': 'немає такої комірки', 'Invalid frequency or mode': 'частота або режим не підходять до діапазону', 'No such band': 'немає такого діапазону', 'No such mode': 'немає такого режиму'}[e[1]] || e[1]); err = e[1]; ui(); }
  }
  let err = '';
  const inB = (b, f) => f >= b[1] && f <= b[2];
  const bi = () => BD.findIndex(b => b[0] === S.band && inB(b, S.f));

  /** Налаштувати: діапазон → режим → частота, щоразу звіряючи відповідь приймача. */
  async function tune(f, mode) {
    if (!S) return false; const fm = f >= 64e6 && f <= 108e6; if (!fm && (f < 15e4 || f > 3e7)) { alert('ATS Mini приймає 150 кГц – 30 МГц і 64–108 МГц'); return false; }
    if (fm) mode = 'FM'; else if (!mode || mode === 'FM') mode = S.mode === 'FM' ? 'AM' : S.mode;
    const cur = BD.find(b => b[0] === S.band && inB(b, S.f)); const stay = cur && inB(cur, f) && (cur[0] === 'VHF') === fm;
    if (!stay) {
      const want = fm ? 'VHF' : 'ALL', to = BD.findIndex(b => b[0] === want), n = BD.length; let i = bi();
      if (i >= 0) { let d = (to - i + n) % n; const up = d <= n / 2; if (!up) d = n - d; for (let k = 0; k < d; k++) { tx(up ? 'B' : 'b'); await sleep(120); } await until(s => s.band === want, 4000); }
      for (let k = 0; S.band !== want && k < 40; k++) { tx('b'); if (!await fresh()) return false; await fresh(); } // інша прошивка — інший порядок
      if (S.band !== want) { note = '⚠ Не вдалося перемкнути діапазон'; ui(); return false; }
    }
    for (let k = 0; S.mode !== mode && k < 5; k++) { tx('M'); await until(s => s.mode === mode, 1200); }
    if (S.mode !== mode) { note = '⚠ Не вдалося перемкнути режим'; ui(); return false; }
    tx('F' + Math.round(f) + '\n'); const ok = await until(s => Math.abs(s.f - f) < (fm ? 1e4 : 1e3), 2500); if (!ok) { note = '⚠ Частоту не встановлено. Якщо прошивка стара, оновіть її.'; ui(); } return ok;
  }
  async function run(t, fn) { if (busy) return; if (!on || !S) return alert('Спершу підключіть приймач'); busy = t; note = ''; stopQ = false; ui(); try { await fn(); } catch (e) { note = '⚠ ' + e.message; } busy = ''; ui(); }
  const readMem = () => new Promise(r => { const t = setTimeout(() => rdM && rdM.end(false), 9000); rdM = {l: [], t: Date.now(), end: ok => { const l = rdM.l; rdM = null; clearTimeout(t); r(ok ? l : null); }}; tx('$'); });
  const mline = x => `#${String(x.s).padStart(2, '0')},${x.b},${x.f},${x.m}${S && S.ver < 242 ? '' : ',' + x.n}\n`, clean = t => t.replace(/[^\x20-\x7e]/g, '').replace(/,/g, ' ').slice(0, 9);
  async function writeMem(l) { let bad = 0; for (const x of l) { err = ''; tx(mline(x)); if (!await fresh()) throw new Error('приймач не відповідає'); await sleep(60); if (err) bad++; } return bad; }
  const save = () => localStorage.atsMem = JSON.stringify(mem);

  // ---------- сторінка ----------
  const T = [['main', '🎛 Керування'], ['mem', '⭐ Пам\'ять'], ['scan', '📊 Огляд'], ['scr', '🖼 Екран']]; let sub = 'main'; const EXT = {};
  const sUnit = r => { if (!S || S.mode === 'FM') return ''; const d = [[74, 'S9+40'], [64, 'S9+30'], [54, 'S9+20'], [44, 'S9+10'], [34, 'S9'], [28, 'S8'], [22, 'S7'], [16, 'S6'], [10, 'S5'], [4, 'S4']].find(x => r > x[0]); return d ? d[1] : 'S0–3'; };
  function live() {
    if (!$$('atf') || !S) return; $$('atf').textContent = fkhz(S.f); $$('atm').textContent = `${S.band} · ${S.mode} · крок ${S.step} · смуга ${S.bw}`;
    $$('ats1').innerHTML = `<b>${S.rssi} дБмкВ</b> ${sUnit(S.rssi)} · SNR ${S.snr} дБ · гучність ${S.vol} · ${S.agc ? 'АТТ ' + (S.agc - 1) : 'АРП'} · 🔋 ${S.v.toFixed(2)} В`;
    const c = $$('atc'); if (c) { const x = c.getContext('2d'); x.fillStyle = '#10181C'; x.fillRect(0, 0, 680, 120); [[0, '#5FD3B4'], [1, '#F2A65A']].forEach(([k, cl]) => { x.strokeStyle = cl; x.lineWidth = 3; x.beginPath(); hist.forEach((h, i) => { const X = 680 - (hist.length - 1 - i) * 4, Y = 114 - Math.min(80, h[k]) / 80 * 108; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); }); }
  }
  function ui() {
    const e = $$('atst'); if (!e) return; e.innerHTML = (on ? `🟢 Підключено (${esc(how)})${S ? ' · прошивка ' + (S.ver / 100).toFixed(2) : ' · чекаю дані…'}` : '⚪ Не підключено') + (busy ? `<br>⏳ ${esc(busy)}` : '') + (note ? `<br>${esc(note)}` : '');
    $$('atcon').style.display = on ? 'none' : ''; $$('atoff').style.display = on ? '' : 'none'; $$('atstop').style.display = busy ? '' : 'none';
    $$('atfl').innerHTML = on ? '' : Object.entries(found).map(([a, o]) => `<div class="freq"><div><b>${esc(o.n || 'ATS Mini')}</b><div class="muted" style="font-size:12px">${esc(a)} · ${o.r} дБм</div></div><button class="chip" data-ab="${esc(a)}">Підключити</button></div>`).join('');
    document.querySelectorAll('[data-ab]').forEach(b => b.onclick = () => Android.atsBle(b.dataset.ab)); live();
  }
  const kn = (n, a, b) => `<div style="display:grid;grid-template-columns:56px 1fr 56px;gap:8px;align-items:center;margin:6px 0"><button class="btn" data-ak="${a}" style="padding:0">−</button><div style="text-align:center">${n}</div><button class="btn" data-ak="${b}" style="padding:0">＋</button></div>`;
  function pMain() {
    return `<div class="box" style="margin:10px 0;text-align:center"><div id="atf" class="mono" style="font-size:36px;font-weight:700;color:#5FD3B4">—</div><div id="atm" class="muted"></div><canvas id="atc" width="680" height="120" style="width:100%;height:64px;border-radius:8px;margin:8px 0"></canvas><div id="ats1" style="font-size:14px"></div><div class="muted" style="font-size:12px">зелена — рівень, помаранчева — SNR</div></div>
      <div style="display:grid;grid-template-columns:1fr 92px 92px;gap:8px"><input id="ati" inputmode="decimal" placeholder="кГц, напр. 7110"><select id="atq"><option value="">режим</option><option>AM</option><option>LSB</option><option>USB</option></select><button class="btn pri" id="atg">➤</button></div><p class="muted">Для FM пишіть у МГц: 101.5</p>
      ${kn('Частота (ручка)', 'r', 'R')}${kn('Діапазон', 'b', 'B')}${kn('Режим', 'm', 'M')}${kn('Крок', 's', 'S')}${kn('Смуга', 'w', 'W')}${kn('Гучність', 'v', 'V')}${kn('Підсилення / атенюатор', 'a', 'A')}${kn('Підсвітка', 'l', 'L')}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><button class="btn" data-ak="e">⏺ Натиснути ручку</button><button class="btn" data-ak="O">🌙 Екран вимкнути</button><button class="btn" id="atsv">⭐ У пам'ять</button><button class="btn" data-ak="o">☀️ Екран увімкнути</button></div>
      <h3>Швидкі частоти</h3>${PRE.map(([n, l]) => `<div class="muted" style="margin:8px 0 4px">${n}</div><div style="display:flex;flex-wrap:wrap;gap:6px">${l.map(([f, m]) => `<button class="chip" data-at="${f}|${m}">${f} ${m}</button>`).join('')}</div>`).join('')}
      <h3>Декодувати звук</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn" data-ago="cwrx">•− Морзе</button><button class="btn" data-ago="sstv">🖼 SSTV</button></div><p class="muted">Покладіть телефон біля динаміка приймача.</p>`;
  }
  function pMem() {
    return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px"><button class="btn pri" id="amr">📥 Зчитати з приймача</button><button class="btn" id="amw">📤 Записати в приймач</button><button class="btn" id="ame">💾 Файл</button><button class="btn" id="ami">📂 З файлу</button></div><p class="muted">Список зберігається й у телефоні. Назви — до 9 латинських знаків. Запис змінює лише комірки з цього списку.</p>
      ${mem.length ? mem.map((x, i) => `<div class="freq" style="margin-bottom:6px"><div data-amt="${i}"><b>${esc(x.n || fkhz(x.f))}</b><div class="muted" style="font-size:13px">№${x.s} · ${x.n ? fkhz(x.f) + ' · ' : ''}${x.m} · ${esc(x.b)}</div></div><div style="display:flex;gap:6px"><button class="chip" data-amp="${i}">▶</button><button class="chip" data-amn="${i}">✎</button><button class="chip" data-amd="${i}">✕</button></div></div>`).join('') : '<p class="muted">Список порожній.</p>'}`;
  }
  function pScan() {
    return `<p class="muted">Телефон проходить діапазон і малює, де є сигнал. Приблизно 2 точки на секунду.</p><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px"><div><label>Від, кГц</label><input id="as1" inputmode="decimal" value="${localStorage.atsA || 9400}"></div><div><label>До, кГц</label><input id="as2" inputmode="decimal" value="${localStorage.atsZ || 9900}"></div><div><label>Крок, кГц</label><input id="as3" inputmode="decimal" value="${localStorage.atsT || 5}"></div></div>
      <div class="chips" style="padding:8px 0">${[['49 м', 5900, 6200, 5], ['41 м', 7200, 7450, 5], ['31 м', 9400, 9900, 5], ['25 м', 11600, 12100, 5], ['19 м', 15100, 15800, 5], ['СХ', 531, 1602, 9], ['FM', 87500, 108000, 100]].map(x => `<button class="chip" data-asp="${x.slice(1).join('|')}">${x[0]}</button>`).join('')}</div><button class="btn pri" id="asg">▶ Почати огляд</button><div id="asr"></div>`;
  }
  const pScr = () => `<p class="muted">Знімок екрана приймача. Через кабель — кілька секунд, через Bluetooth довше.</p><button class="btn pri" id="axg">📸 Зробити знімок</button><div id="axr" style="margin-top:10px"></div>`;
  function scanUi() {
    const e = $$('asr'); if (!e || !sc || !sc.p.length) return; const p = sc.p, W0 = 340, mx = Math.max(30, ...p.map(q => q[1])), x = f => (f - sc.a) / (sc.z - sc.a || 1) * W0;
    const med = [...p].map(q => q[1]).sort((a, b) => a - b)[p.length >> 1], pk = p.filter((q, i) => q[1] >= med + 6 && q[1] >= (p[i - 1] || [0, 0])[1] && q[1] > (p[i + 1] || [0, 0])[1]).sort((a, b) => b[1] - a[1]).slice(0, 20);
    e.innerHTML = `<svg viewBox="0 0 340 120" width="100%" style="background:#10181C;border-radius:10px;margin:10px 0"><path d="${p.map((q, i) => (i ? 'L' : 'M') + x(q[0]).toFixed(1) + ' ' + (100 - q[1] / mx * 92).toFixed(1)).join('')}" fill="none" stroke="#5FD3B4" stroke-width="1.5"/><text x="4" y="114" fill="#8FA3AB" font-size="10">${fkhz(sc.a)}</text><text x="336" y="114" text-anchor="end" fill="#8FA3AB" font-size="10">${fkhz(sc.z)}</text></svg><div class="muted">${p.length} точок${pk.length ? '. Найсильніші — торкніться, щоб слухати:' : ', виразних сигналів немає'}</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${pk.map(q => `<button class="chip" data-at="${q[0] / 1000}|">${fkhz(q[0])} · ${q[1]}</button>`).join('')}</div>`; bindT(e);
  }
  const bindT = m => m.querySelectorAll('[data-at]').forEach(b => b.onclick = () => { const [f, md] = b.dataset.at.split('|'); run('Налаштовую ' + fkhz(+f * 1000), () => tune(+f * 1000, md)); });
  const free = () => { for (let i = 1; i < 100; i++) if (!mem.some(x => x.s === i)) return i; return 0; };
  function renderAts(m) {
    m.innerHTML = moreTabs() + `<div class="form"><div class="box" id="atst" style="margin:0 0 10px"></div><button class="btn" id="atstop" style="display:none;margin-bottom:8px">⏹ Перервати</button>
      <div id="atcon"><p class="muted">Спершу на приймачі: <b>Settings → USB Port</b>, <b>Bluetooth</b> або <b>TCP Port → Ad hoc</b>. Потрібна прошивка esp32-si4732/ats-mini 2.34 або новіша; для Wi-Fi — від 2.39, для назв комірок — від 2.42. Версію видно в Settings → About.</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn pri" id="atu">🔌 Кабель</button><button class="btn" id="atb">📶 Bluetooth</button></div><div style="display:grid;grid-template-columns:1fr 110px;gap:8px;margin-top:8px"><input id="ath" value="${esc(localStorage.atsIp || '10.1.1.1')}"><button class="btn" id="atw">🌐 Wi-Fi</button></div><p class="muted">10.1.1.1 — коли телефон підключено до мережі «ATS-Mini» (на приймачі Wi-Fi → AP Only). У домашній мережі впишіть IP приймача.</p></div><div id="atfl"></div><button class="btn" id="atoff" style="display:none">⏹ Відключити</button>
      <div class="chips" style="padding:10px 0">${T.map(([k, n]) => `<button class="chip ${k === sub ? 'on' : ''}" data-as="${k}">${n}</button>`).join('')}</div><div id="atp">${(({main: pMain, mem: pMem, scan: pScan, scr: pScr})[sub] || EXT[sub].page)()}</div></div>`;
    const re = () => { renderAts(m); bindMoreTabs(m); }, A = () => (window.Android && Android.atsUsb) || (alert('Працює лише в застосунку на телефоні'), false), q = (s, f) => m.querySelectorAll(s).forEach(f), own = () => { if (!$$('atst')) return; re(); };
    $$('atu').onclick = () => { if (A()) { note = ''; rlog = []; Android.atsUsb(); } }; $$('atb').onclick = () => { if (A()) { found = {}; Android.atsScan(); } };
    $$('atw').onclick = () => { if (!A()) return; const h = $$('ath').value.trim().replace(/^https?:\/\//, '').replace(/[/:].*$/, ''); if (!h) return; localStorage.atsIp = h; Android.atsWifi(h); };
    $$('atoff').onclick = () => { stopQ = true; if (S && on) tx('t'); setTimeout(() => Android.atsStop(), 200); }; $$('atstop').onclick = () => { stopQ = true; };
    q('[data-as]', b => b.onclick = () => { sub = b.dataset.as; re(); }); q('[data-ak]', b => b.onclick = () => { if (!on) return alert('Спершу підключіть приймач'); if (!busy) tx(b.dataset.ak); }); q('[data-ago]', b => b.onclick = () => { msub = b.dataset.ago; render(); }); bindT(m);
    if (sub === 'main') {
      const go = () => { let f = parseFloat($$('ati').value.replace(',', '.')); if (!f) return; f = f >= 64 && f <= 108 ? f * 1e6 : f * 1e3; run('Налаштовую ' + fkhz(f), () => tune(f, $$('atq').value)); }; $$('atg').onclick = go; $$('ati').onkeydown = e => { if (e.key === 'Enter') go(); };
      $$('atsv').onclick = () => { if (!S) return alert('Спершу підключіть приймач'); const s = free(); if (!s) return alert('Усі комірки зайняті'); const n = prompt('Назва, до 9 латинських знаків', ''); if (n === null) return; const x = {s, b: S.band, f: S.f, m: S.mode, n: clean(n)}; run('Перевіряю вільну комірку', async () => { const l = await readMem(); if (!l) throw new Error('не вдалося зчитати пам\'ять'); mem = l; x.s = free(); if (!x.s) throw new Error('вільних комірок немає'); if (await writeMem([x])) return; mem.push(x); save(); note = `✓ Збережено в комірку ${x.s}`; }); };
    }
    if (sub === 'mem') {
      $$('amr').onclick = () => { if (mem.length && !confirm('Список у телефоні буде замінено тим, що в приймачі. Продовжити?')) return; run('Читаю пам\'ять…', async () => { const l = await readMem(); if (!l) throw new Error('не вдалося зчитати пам\'ять'); mem = l; save(); note = `✓ Зчитано комірок: ${l.length}`; }).then(own); };
      $$('amw').onclick = () => { if (!mem.length) return alert('Список порожній'); if (!confirm(`Записати комірок: ${mem.length}? Те, що в приймачі під цими номерами, буде замінено.`)) return; run('Записую…', async () => { const b = await writeMem(mem); note = b ? `⚠ Не прийнято комірок: ${b}. Перевірте частоту, режим і діапазон.` : '✓ Записано'; }); };
      $$('ame').onclick = () => { if (!mem.length) return alert('Список порожній'); const t = JSON.stringify({type: 'ats-mini', v: 1, mem}); if (window.Android && Android.shareFile) Android.shareFile('ats-mini-memory.json', t); else shareTxt('ATS Mini', t); };
      $$('ami').onclick = () => pickFile(s => { try { const j = JSON.parse(s); if (j.type !== 'ats-mini' || !Array.isArray(j.mem)) throw 0; const l = j.mem.filter(x => x && x.s >= 1 && x.s <= 99 && x.f > 0 && /^(FM|LSB|USB|AM)$/.test(x.m) && /^\w{2,5}$/.test(x.b)).map(x => ({s: x.s | 0, b: x.b, f: Math.round(x.f), m: x.m, n: clean(String(x.n || ''))})); if (!l.length) throw 0; if (mem.length && !confirm('Замінити поточний список?')) return; mem = l; save(); re(); } catch (e) { alert('Це не файл пам\'яті ATS Mini з цього застосунку'); } });
      const M = b => mem[b.dataset.amp ?? b.dataset.amn ?? b.dataset.amd];
      q('[data-amp]', b => b.onclick = () => run('Налаштовую', () => tune(M(b).f, M(b).m)));
      q('[data-amn]', b => b.onclick = () => { const x = M(b), n = prompt('Назва, до 9 латинських знаків', x.n); if (n === null) return; x.n = clean(n); save(); re(); if (on && S) run('Записую назву', () => writeMem([x])); });
      q('[data-amd]', b => b.onclick = () => { const x = M(b); if (!confirm(`Видалити комірку ${x.s}${on ? ' у приймачі й телефоні' : ' зі списку в телефоні'}?`)) return; mem = mem.filter(y => y !== x); save(); if (on && S) run('Видаляю', () => writeMem([{...x, f: 0, n: ''}])).then(own); else re(); });
    }
    if (sub === 'scan') {
      q('[data-asp]', b => b.onclick = () => { [$$('as1').value, $$('as2').value, $$('as3').value] = b.dataset.asp.split('|'); }); scanUi();
      $$('asg').onclick = () => { const v = i => parseFloat($$(i).value.replace(',', '.')) * 1000, a = v('as1'), z = v('as2'), d = v('as3'), fm = a >= 64e6; if (!(z > a) || !(d > 0) || (z - a) / d > 1500) return alert('Перевірте межі й крок: щонайбільше 1500 точок'); if (fm ? z > 108e6 : z > 3e7 || a < 15e4) return alert('Межі: 150–30000 кГц або 64000–108000 кГц'); localStorage.atsA = a / 1000; localStorage.atsZ = z / 1000; localStorage.atsT = d / 1000;
        run('Огляд діапазону…', async () => { const f0 = S.f, m0 = S.mode; if (!await tune(a, fm ? 'FM' : 'AM')) return; sc = {a, z, p: []}; if (window.Android && Android.keepOn) Android.keepOn(true);
          try { await sweep(a, z, d, (f, r, n) => { sc.p.push([f, r, n]); if (sc.p.length % 4 === 0) scanUi(); }); } finally { if (window.Android && Android.keepOn) Android.keepOn(false); } scanUi(); if (on) await tune(f0, m0); }); };
    }
    if (sub === 'scr') $$('axg').onclick = () => run('Отримую знімок…', async () => {
      if (S.ver < 241) throw new Error('для знімка потрібна прошивка 2.41 або новіша');
      const u = await new Promise(r => { const s = shot = {d: [], n: 0, t: Date.now(), end: r}, k = setInterval(() => { if (shot !== s) clearInterval(k); else if (stopQ || !on || Date.now() - s.t > 6000) { clearInterval(k); shot = null; r(null); } }, 300); tx('c'); }); lastS = 0; tries = 0;
      if (!u) throw new Error('знімок не отримано. Можливо, прошивка стара'); const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error('знімок пошкоджено')); im.src = URL.createObjectURL(new Blob([u], {type: 'image/bmp'})); }); if (!$$('axr')) return;
      const c = document.createElement('canvas'); c.width = im.width * 3; c.height = im.height * 3; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, c.width, c.height); const p = c.toDataURL('image/png'); $$('axr').innerHTML = `<img src="${p}" style="width:100%;border-radius:10px"><button class="btn" id="axs" style="margin-top:8px">📤 Поділитися</button>`; $$('axs').onclick = () => { if (window.Android && Android.shareFile) Android.shareFile('ats-mini.png', p); }; });
    if (EXT[sub] && EXT[sub].bind) EXT[sub].bind(m, re);
    ui();
  }
  /** Прохід діапазону: at(частота, рівень, SNR) на кожній точці. Діапазон і режим уже мають бути вибрані. */
  async function sweep(a, z, d, at) {
    const fm = a >= 64e6;
    for (let f = a; f <= z && !stopQ && on; f += d) { tx('F' + Math.round(f) + '\n'); const t0 = Date.now(); if (!await until(s => Date.now() - t0 > 90 && Math.abs(s.f - f) < (fm ? 1e4 : 1e3), 2500)) { await fresh(); continue; } at(f, S.rssi, S.snr); }
  }
  window.__ats = {tune, sweep, run, fkhz, bindT, sUnit, on: () => on, stopped: () => stopQ, stop: () => { stopQ = true; }, S: () => S, mem: () => mem, sc: () => sc, busy: () => busy, note: t => { note = t; ui(); }, setBusy: t => { busy = t; ui(); }, reg: (k, n, page, bind, before) => { EXT[k] = {page, bind}; const i = T.findIndex(x => x[0] === before); T.splice(i < 0 ? T.length : i, 0, [k, n]); }, go: k => { sub = k; }, sub: () => sub};
  const g = MENU.find(x => x[0] === 'Ефір'); if (g) g[1].push(['ats', '📻', 'ATS Mini']); if (typeof DESC === 'object') DESC.ats = 'приймач SI4732: керування, пам\'ять, огляд';
  window.addEventListener('DOMContentLoaded', () => { const p = window.renderMore; window.renderMore = m => { if (msub === 'ats') { $('#title').textContent = 'ATS Mini'; renderAts(m); bindMoreTabs(m); } else p(m); }; });
  if (typeof CHANGES === 'object') CHANGES['7.0'] = ['Іконка застосунку: рація й mesh-мережа'];
  if (typeof CHANGES === 'object') CHANGES['6.9'] = ['Нова іконка застосунку', 'Меню → Ефір → 📻 ATS Mini: керування приймачем через кабель, Bluetooth або Wi-Fi', 'ATS Mini: пам\'ять із назвами, огляд діапазону з графіком, знімок екрана, швидкі частоти'];
})();
