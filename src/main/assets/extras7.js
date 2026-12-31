// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// v3.0: вкладки-«складки» зверху, Головна, Частоти, МКС і супутники (прогноз прольотів за TLE, satellite.js).

// ---------- Мережа через Android (без CORS) ----------
const _fetchCb = {};
function fetchDone(id, t) { const c = _fetchCb[id]; delete _fetchCb[id]; c && c.ok(t); }
function fetchFail(id, e) { const c = _fetchCb[id]; delete _fetchCb[id]; c && c.fail(new Error(e)); }
/** api.github.com дає 60 запитів на годину на адресу, а мобільні оператори ділять одну адресу між багатьма. Тому відповідь тримаємо 10 хвилин, а свої прошивки беремо й з файла. */
const _gh = {}, GH_OWN = 'radarpavel99-source/repeaters-ua';
function fetchText(url) {
  if (!url.startsWith('https://api.github.com/repos/')) return fetchRaw(url);
  const c = _gh[url]; if (c && Date.now() - c.t < 6e5) return c.p;
  const p = fetchRaw(url).catch(e => {
    if (!/\b(403|429)\b/.test(e.message)) throw e;
    if (url.includes('/' + GH_OWN + '/releases?')) return fetchRaw('https://raw.githubusercontent.com/' + GH_OWN + '/main/own-fw.json');
    throw new Error('GitHub тимчасово обмежив запити з вашої адреси. Спробуйте за годину або через іншу мережу');
  });
  _gh[url] = {t: Date.now(), p}; p.catch(() => delete _gh[url]); return p;
}
function fetchRaw(url) {
  if (window.Android && Android.fetchUrl) {
    const id = 'f' + Date.now() + Math.random().toString(36).slice(2, 6);
    return new Promise((ok, fail) => { _fetchCb[id] = {ok, fail}; Android.fetchUrl(id, url); setTimeout(() => fetchFail(id, 'тайм-аут'), 60000); });
  }
  return fetch(url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); });
}

// ---------- Супутники ----------
const SATS = [
  {id: 25544, n: 'МКС', full: 'Міжнародна космічна станція (ISS)', note: 'Голосові сеанси екіпажу нерегулярні. Найчастіше чути APRS-пакети й SSTV-сесії (картинки) на 145.800.',
   f: [['145.800', 'FM', 'Голос екіпажу, SSTV — прийом'], ['145.200', 'FM', 'Голос — передача до МКС (Регіон 1)'], ['145.825', 'FM', 'APRS / пакети, симплекс'], ['437.800', 'FM', 'Репітер, вихід (вхід 145.990, тон 67.0)']],
   ch: [{name: 'ISS VOICE', rx: 145.8, off: -0.6}, {name: 'ISS SSTV', rx: 145.8, off: 0, txoff: true}, {name: 'ISS APRS', rx: 145.825, off: 0},
        ...[-10, -5, 0, 5, 10].map(d => ({name: 'ISS RPT' + (d ? (d > 0 ? '+' : '') + d : ''), rx: +(437.8 + d / 1000).toFixed(4), off: +(145.99 - 437.8 - d / 1000).toFixed(4), tone: '67'}))]},
  {id: 27607, n: 'SO-50', full: 'SaudiSat-1C (SO-50)', note: 'FM-ретранслятор. Щоб увімкнути, 2 с передайте з тоном 74.4, потім працюйте з тоном 67.0. Стан супутника перевіряйте на amsat.org.',
   f: [['436.795', 'FM', 'Вихід (±10 кГц Доплер)'], ['145.850', 'FM', 'Вхід, тон 67.0 (увімкнення 74.4)']],
   ch: [-10, -5, 0, 5, 10].map(d => ({name: 'SO50' + (d ? (d > 0 ? '+' : '') + d : ''), rx: +(436.795 + d / 1000).toFixed(4), off: +(145.85 - 436.795 - d / 1000).toFixed(4), tone: '67'}))},
  {id: 43678, n: 'PO-101', full: 'Diwata-2 (PO-101)', note: 'FM-ретранслятор вмикають за розкладом (див. акаунт @Diwata2PH). Вхід з тоном 141.3.',
   f: [['145.900', 'FM', 'Вихід'], ['437.500', 'FM', 'Вхід, тон 141.3']],
   ch: [{name: 'PO101', rx: 145.9, off: 291.6, tone: '141.3'}]},
];
const TLE_URL = 'https://celestrak.org/NORAD/elements/gp.php?GROUP=amateur&FORMAT=TLE';
let tleBusy = false, passCache = null;
function tleStore() { return LS('tle', null); }
function tleFor(id) {
  const t = tleStore(); if (!t) return null;
  const L = t.text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  for (let i = 0; i < L.length - 1; i++) if (L[i].startsWith('1 ') && +L[i].slice(2, 7) === id && L[i + 1].startsWith('2 ')) return [L[i], L[i + 1]];
  return null;
}
const tleAgeDays = () => { const t = tleStore(); return t ? (Date.now() - t.at) / 864e5 : Infinity; };
async function updateTle(manual) {
  if (tleBusy) return; tleBusy = true;
  try {
    const t = await fetchText(TLE_URL);
    if (!/^1 25544/m.test(t)) throw new Error('у відповіді немає даних МКС');
    SS('tle', {at: Date.now(), text: t}); passCache = null;
    if (['home', 'iss'].includes(tab)) render();
  } catch (e) { if (manual) alert('Не вдалося оновити орбіти: ' + e.message); }
  tleBusy = false;
}
function satrecOf(s) { const t = tleFor(s.id); return t ? satellite.twoline2satrec(t[0], t[1]) : null; }
function look(rec, date) {
  const pv = satellite.propagate(rec, date); if (!pv || !pv.position) return null;
  const g = satellite.gstime(date), ecf = satellite.eciToEcf(pv.position, g);
  const la = satellite.ecfToLookAngles({latitude: me.lat * Math.PI / 180, longitude: me.lon * Math.PI / 180, height: 0.15}, ecf);
  const gd = satellite.eciToGeodetic(pv.position, g);
  return {az: (la.azimuth * 180 / Math.PI + 360) % 360, el: la.elevation * 180 / Math.PI, range: la.rangeSat, lat: gd.latitude * 180 / Math.PI, lon: gd.longitude * 180 / Math.PI, h: gd.height};
}
// Доплер: зміна відстані за 1 с → зсув частоти
function doppler(rec, date, mhz) { const a = look(rec, date), b = look(rec, new Date(+date + 1000)); if (!a || !b) return 0; return -(b.range - a.range) / 299792.458 * mhz * 1e6; }
function findPasses(rec, from, hours) {
  const out = [], step = 20000, end = +from + hours * 36e5;
  let prev = look(rec, from), cur = null;
  if (prev && prev.el > 0) cur = {aos: +from, max: prev.el, tca: +from, aosAz: prev.az, track: [{t: +from, az: prev.az, el: prev.el}], inProgress: true};
  for (let t = +from + step; t <= end; t += step) {
    const l = look(rec, new Date(t)); if (!l) break;
    if (l.el > 0 && !cur) { const k = prev.el / (prev.el - l.el); cur = {aos: t - step + k * step, max: l.el, tca: t, aosAz: l.az, track: []}; }
    if (cur) {
      cur.track.push({t, az: l.az, el: Math.max(0, l.el)});
      if (l.el > cur.max) { cur.max = l.el; cur.tca = t; }
      if (l.el <= 0) { const k = prev.el / (prev.el - l.el); cur.los = t - step + k * step; cur.losAz = l.az; out.push(cur); cur = null; }
    }
    prev = l;
  }
  return out;
}
function allPasses() {
  const key = (tleStore() || {}).at + '|' + me.lat.toFixed(2) + '|' + me.lon.toFixed(2);
  if (passCache && passCache.key === key && Date.now() - passCache.at < 5 * 60000) return passCache.list;
  const list = [];
  for (const s of SATS) { const r = satrecOf(s); if (r) findPasses(r, new Date(), 48).forEach(p => list.push({...p, s, rec: r})); }
  list.sort((a, b) => a.aos - b.aos);
  passCache = {key, at: Date.now(), list}; return list;
}
const hm = t => new Date(t).toLocaleTimeString('uk', {hour: '2-digit', minute: '2-digit'});
const dayName = t => { const d = new Date(t), n = new Date(); const k = Math.round((new Date(d.toDateString()) - new Date(n.toDateString())) / 864e5); return k === 0 ? 'сьогодні' : k === 1 ? 'завтра' : d.toLocaleDateString('uk', {weekday: 'short', day: 'numeric'}); };
function cd(t) { const s = Math.round((t - Date.now()) / 1000); if (s <= 0) return 'зараз'; const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h} год ${m} хв` : m ? `${m} хв ${s % 60} с` : `${s} с`; }
const elColor = e => e >= 40 ? '#5FD3B4' : e >= 20 ? '#F2C94C' : '#F2A65A';

function polarSvg(p, size) {
  const c = size / 2, R = c - 14, xy = (az, el) => { const r = R * (90 - el) / 90, a = az * Math.PI / 180; return [c + r * Math.sin(a), c - r * Math.cos(a)]; };
  const path = p.track.map((q, i) => (i ? 'L' : 'M') + xy(q.az, q.el).map(v => v.toFixed(1)).join(' ')).join('');
  const st = xy(p.track[0].az, p.track[0].el), en = xy(p.track[p.track.length - 1].az, p.track[p.track.length - 1].el);
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  ${[0, 30, 60].map(e => `<circle cx="${c}" cy="${c}" r="${R * (90 - e) / 90}" fill="none" stroke="#2A3A40"/>`).join('')}
  <line x1="${c}" y1="${c - R}" x2="${c}" y2="${c + R}" stroke="#2A3A40"/><line x1="${c - R}" y1="${c}" x2="${c + R}" y2="${c}" stroke="#2A3A40"/>
  ${[['Пн', c, 10], ['Сх', size - 6, c + 4], ['Пд', c, size - 2], ['Зх', 7, c + 4]].map(([t, x, y]) => `<text x="${x}" y="${y}" fill="#8FA3A9" font-size="10" text-anchor="middle">${t}</text>`).join('')}
  <path d="${path}" fill="none" stroke="${elColor(p.max)}" stroke-width="3" stroke-linecap="round"/>
  <circle cx="${st[0]}" cy="${st[1]}" r="4" fill="#5FD3B4"/><circle cx="${en[0]}" cy="${en[1]}" r="4" fill="#F25F5C"/></svg>`;
}

// ---------- Канали в рацію (спільне) ----------
function addChannels(list) {
  if (!rch) { if (confirm('Спершу треба зчитати канали з рації, щоб знайти вільні. Перейти на вкладку «Рація»?')) { tab = 'radio'; detail = null; render(); } return; }
  const added = [];
  for (const c of list) {
    let dup = false; for (let n = 1; n <= 200; n++) { const x = chan(n); if (x && Math.abs(x.rx - c.rx) < 0.0005 && Math.abs((x.off || 0) - (c.off || 0)) < 0.0005) { dup = true; break; } }
    if (dup) continue;
    let n = 1; while (n <= 200 && chan(n)) n++; if (n > 200) break;
    rchg[n] = {name: String(c.name).slice(0, 10), rx: c.rx, off: c.off || 0, tone: normTone(c.tone || ''), narrow: !!c.narrow, am: !!c.am, power: c.power ?? 2, scan1: false, scan2: false, txoff: !!c.txoff};
    added.push(n);
  }
  saveR();
  if (!added.length) return alert('Ці канали вже є в рації.');
  if (confirm(`Додано в канали ${added.join(', ')}. Щоб вони з'явилися в рації, натисніть «Записати зміни» на вкладці «Рація». Перейти зараз?`)) { tab = 'radio'; rmode = 'edit'; detail = null; render(); }
}

// ---------- Вкладка «МКС» ----------
let issSel = null, issMin = +(localStorage.issMin || 0);
function renderIss(m) {
  $('#title').textContent = 'МКС і супутники';
  const age = tleAgeDays();
  if (!tleStore()) {
    m.innerHTML = `<div class="box"><b>Потрібні дані орбіт</b><div class="muted" style="margin:6px 0 10px">Для прогнозу прольотів завантажуються свіжі орбітальні елементи (TLE) з CelesTrak — кілька кілобайт, раз на день. Далі розрахунок працює без інтернету.</div><button class="btn pri" id="tleu">${tleBusy ? 'Завантажую…' : 'Завантажити'}</button></div>`;
    $('#tleu').onclick = () => { updateTle(true); $('#tleu').textContent = 'Завантажую…'; };
    return;
  }
  const ps = allPasses().filter(p => p.max >= issMin), now = Date.now();
  const nowIss = (() => { const r = satrecOf(SATS[0]); return r ? look(r, new Date()) : null; })();
  m.innerHTML = `${age > 3 ? `<div class="note" style="color:#F2A65A">Орбіти оновлено ${Math.floor(age)} дн. тому — точність падає. <a href="#" id="tleu2" style="color:#5FD3B4">Оновити</a></div>` : ''}
  ${nowIss ? `<div class="box" style="display:flex;justify-content:space-between;gap:10px"><div><b>МКС зараз</b><div class="muted" id="issnow">${issNowTxt(nowIss)}</div></div><div style="text-align:right"><div class="mono" style="font-size:20px;color:${nowIss.el > 0 ? '#5FD3B4' : '#8FA3A9'}" id="issel">${nowIss.el > 0 ? 'НАД ВАМИ' : Math.round(nowIss.el) + '°'}</div><div class="muted">${nowIss.el > 0 ? 'слухайте 145.800' : 'під горизонтом'}</div></div></div>` : ''}
  <div class="chips">${[[0, 'Усі прольоти'], [20, 'вище 20°'], [40, 'вище 40°']].map(([v, l]) => `<button class="chip ${issMin === v ? 'on' : ''}" data-mn="${v}">${l}</button>`).join('')}</div>
  <div class="list">${ps.slice(0, 30).map((p, i) => `<button class="card" data-ps="${i}" style="flex-wrap:wrap">
   <div class="km"><b class="mono" style="color:${elColor(p.max)}">${Math.round(p.max)}°</b><span>макс.</span></div>
   <div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between"><b>${esc(p.s.n)}</b><span class="muted">${dayName(p.aos)}</span></div>
   <div class="mono f">${hm(p.aos)} – ${hm(p.los)}</div><div class="muted">${dirName(p.aosAz)} → ${dirName(p.losAz)} · ${Math.round((p.los - p.aos) / 60000)} хв${p.aos > now ? ' · через <span data-cd="' + p.aos + '">' + cd(p.aos) + '</span>' : ' · <b style="color:#5FD3B4">іде зараз</b>'}</div></div>
   ${issSel === i ? `<div style="width:100%;display:flex;gap:12px;align-items:center;margin-top:10px">${polarSvg(p, 150)}<div class="muted" style="line-height:1.6">Початок ${hm(p.aos)} · ${Math.round(p.aosAz)}°<br>Макс. ${hm(p.tca)} · ${Math.round(p.max)}°<br>Кінець ${hm(p.los)} · ${Math.round(p.losAz)}°<br>Доплер на 437.8: ${dopTxt(p)}</div></div>` : ''}</button>`).join('') || '<div class="note">Прольотів за 48 год немає (з таким фільтром).</div>'}</div>
  ${SATS.map(s => `<div class="box"><b>${esc(s.full)}</b>${s.f.map(([f, md, d]) => `<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid #22313A"><span class="mono">${f}</span><span class="muted" style="text-align:right">${md} · ${esc(d)}</span></div>`).join('')}
   <div class="muted" style="margin:8px 0">${esc(s.note)}</div><button class="btn" data-sch="${s.id}">📻 Записати канали ${esc(s.n)} в рацію (${s.ch.length})</button></div>`).join('')}
  <div class="note">Прогноз: SGP4 (satellite.js), орбіти CelesTrak від ${new Date(tleStore().at).toLocaleString('uk')}. Для МКС достатньо штатної антени: висота понад 30° — чути добре. На UV-K1 канали з різними діапазонами прийому й передачі записуються як зсув; перевірте передачу на першому прольоті.</div>
  <div class="row"><button class="btn" id="tleu3">Оновити орбіти</button></div>`;
  if ($('#tleu2')) $('#tleu2').onclick = e => { e.preventDefault(); updateTle(true); };
  $('#tleu3').onclick = () => { $('#tleu3').textContent = 'Оновлюю…'; updateTle(true).then(() => tab === 'iss' && render()); };
  m.querySelectorAll('[data-mn]').forEach(b => b.onclick = () => { issMin = +b.dataset.mn; localStorage.issMin = issMin; issSel = null; render(); });
  m.querySelectorAll('[data-ps]').forEach(b => b.onclick = () => { issSel = issSel === +b.dataset.ps ? null : +b.dataset.ps; render(); });
  m.querySelectorAll('[data-sch]').forEach(b => b.onclick = () => addChannels(SATS.find(s => s.id === +b.dataset.sch).ch));
}
function issNowTxt(l) { return `${l.lat.toFixed(1)}°, ${l.lon.toFixed(1)}° · висота ${Math.round(l.h)} км · від вас ${Math.round(l.range)} км`; }
function dopTxt(p) { const a = doppler(p.rec, new Date(p.aos + 30000), 437.8), b = doppler(p.rec, new Date(p.los - 30000), 437.8); return `${a > 0 ? '+' : ''}${(a / 1000).toFixed(1)} → ${(b / 1000).toFixed(1)} кГц`; }

// ---------- Вкладка «Частоти» ----------
const CB = [26.965, 26.975, 26.985, 27.005, 27.015, 27.025, 27.035, 27.055, 27.065, 27.075, 27.085, 27.105, 27.115, 27.125, 27.135, 27.155, 27.165, 27.175, 27.185, 27.205, 27.215, 27.225, 27.255, 27.235, 27.245, 27.265, 27.275, 27.285, 27.295, 27.305, 27.315, 27.325, 27.335, 27.345, 27.355, 27.365, 27.375, 27.385, 27.395, 27.405];
// [частота, назва, режим, можна передавати на UV-K1 з аматорським свідоцтвом/безліцензійно]
const FREQS = [
  ['2 м — аматорський', '144–146 МГц. Потрібне свідоцтво радіоаматора.', [
    [145.500, 'Виклична FM', 'FM', 1], [145.800, 'МКС: голос, SSTV', 'FM', 0], [144.800, 'APRS (Європа)', 'FM', 1],
    ...[145.2, 145.225, 145.25, 145.275, 145.3, 145.325, 145.35, 145.375, 145.4, 145.425, 145.45, 145.475, 145.525, 145.55, 145.575].map(f => [f, 'Симплекс FM', 'FM', 1]),
    [144.050, 'CW, виклична (UV-K1 — лише прийом)', 'CW', 0], [144.300, 'SSB, виклична (UV-K1 — лише прийом)', 'USB', 0]]],
  ['70 см — аматорський', '430–440 МГц. Потрібне свідоцтво радіоаматора.', [
    [433.500, 'Виклична FM', 'FM', 1], ...[433.4, 433.425, 433.45, 433.475, 433.525, 433.55, 433.575].map(f => [f, 'Симплекс FM', 'FM', 1]),
    [432.200, 'SSB, виклична (лише прийом)', 'USB', 0], [437.800, 'МКС: репітер, вихід', 'FM', 0], [436.795, 'SO-50: вихід', 'FM', 0]]],
  ['PMR446', '16 каналів, без ліцензії, лише 0,5 Вт і незнімна антена. UV-K1 формально не є PMR-рацією — за потреби тільки Low.', Array.from({length: 16}, (_, i) => [+(446.00625 + i * 0.0125).toFixed(5), 'PMR ' + (i + 1) + (i === 7 ? ' — аварійний' : ''), 'NFM', 2])],
  ['LPD433', '69 каналів, 10 мВт. Обмін з дешевими рацiями LPD.', Array.from({length: 69}, (_, i) => [+(433.075 + i * 0.025).toFixed(3), 'LPD ' + (i + 1), 'NFM', 0])],
  ['CB 27 МГц (сітка C, Європа)', 'UV-K1 — лише прийом, якщо прошивка дозволяє 27 МГц. 9 — аварійний, 15 — далекобійники.', CB.map((f, i) => [f, 'CB ' + (i + 1) + (i === 8 ? ' — аварійний' : i === 14 ? ' — траса' : ''), i === 14 ? 'AM/FM' : 'AM', 0])],
  ['Морські УКХ', 'Лише прийом. Передача — тільки при загрозі життю.', [[156.800, 'Канал 16 — лихо, виклик', 'FM', 0], [156.300, 'Канал 6 — судно-судно, пошук і рятування', 'FM', 0], [156.650, 'Канал 13 — навігаційна безпека', 'FM', 0], [156.450, 'Канал 9', 'FM', 0]]],
  ['Авіація', 'Лише прийом, AM.', [[121.500, 'Аварійна', 'AM', 0], [123.450, 'Повітря-повітря', 'AM', 0]]],
];
let fq = '';
const ffmt = f => f.toFixed(5).replace(/0{1,2}$/, '');
function renderFreq(m) {
  $('#title').textContent = 'Частоти';
  const s = fq.toLowerCase().replace(',', '.'), open = LS('fopen', ['2 м — аматорський']);
  m.innerHTML = `<div class="form" style="padding-bottom:6px"><input id="fqs" placeholder="🔍 Частота або назва (напр. 145.5, PMR, аварійна)" value="${esc(fq)}"></div>
  <div class="form" style="padding-top:0">${FREQS.map(([g, d, l]) => {
    const rows = l.filter(([f, n]) => !s || String(f).includes(s) || n.toLowerCase().includes(s) || g.toLowerCase().includes(s));
    if (!rows.length) return '';
    return `<details class="sec" data-g="${esc(g)}" ${s || open.includes(g) ? 'open' : ''}><summary><span style="flex:1"><b>${esc(g)}</b><br><span class="muted" style="font-size:12px">${rows.length} частот</span></span><span class="chev">›</span></summary><div class="secb">
     <div class="muted" style="margin-bottom:6px">${esc(d)}</div>${rows.map(([f, n, md, tx]) => `<div style="display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid #22313A">
     <span class="mono" style="flex:0 0 92px;font-size:16px">${ffmt(f)}</span><span style="flex:1;font-size:14px">${esc(n)}<br><span class="muted">${md}${tx ? '' : ' · лише прийом'}</span></span>
     ${md === 'FM' || md === 'NFM' || md === 'AM' || md === 'AM/FM' ? `<button class="chip" data-fadd="${f}|${esc(n)}|${md}|${tx}" aria-label="Додати в рацію">📻</button>` : ''}</div>`).join('')}</div></details>`;
  }).join('') || '<div class="note">Нічого не знайдено</div>'}</div>
  <div class="note">📻 — додати частоту в рацію (вільний канал; «лише прийом» записується без можливості передачі).</div>`;
  const q = $('#fqs'); q.oninput = () => { fq = q.value; renderFreq(m); const n = $('#fqs'); n.focus(); n.setSelectionRange(fq.length, fq.length); };
  m.querySelectorAll('details[data-g]').forEach(d => d.ontoggle = () => { if (fq) return; const o = LS('fopen', ['2 м — аматорський']).filter(x => x !== d.dataset.g); if (d.open) o.push(d.dataset.g); SS('fopen', o); });
  m.querySelectorAll('[data-fadd]').forEach(b => b.onclick = () => {
    const [f, n, md, tx] = b.dataset.fadd.split('|');
    addChannels([{name: (n.match(/^(PMR|LPD|CB) \d+/) || [])[0] || ffmt(+f), rx: +f, off: 0, txoff: tx === '0', narrow: md === 'NFM', am: md === 'AM' || md === 'AM/FM', power: tx === '2' ? 0 : 2}]);
  });
}

// ---------- Вкладка «Головна» ----------
function renderHome(m) {
  $('#title').textContent = myCall() ? 'Привіт, ' + myCall() : 'Головна';
  const now = new Date(), st = typeof sunTimes === 'function' ? sunTimes(now, me.lat, me.lon) : null;
  const near = all().filter(r => r.mode === 'FM').map(r => ({...r, d: dist(me, r)})).sort((a, b) => a.d - b.d)[0];
  let next = null; try { if (tleStore()) next = allPasses().find(p => p.s.id === 25544 && p.max >= 10 && p.los > Date.now()); } catch (e) {}
  const tile = (t, i, n, d) => `<button class="mi" data-go="${t}"><span style="font-size:22px">${i}</span><span style="text-align:left"><b style="display:block">${n}</b><span class="muted" style="font-size:12px">${d}</span></span></button>`;
  m.innerHTML = `<div class="box" style="display:flex;justify-content:space-between;align-items:center">
    <div><div class="mono" style="font-size:38px;font-weight:700" id="hclk">${now.toLocaleTimeString('uk', {hour: '2-digit', minute: '2-digit'})}</div><div class="muted">${now.toLocaleDateString('uk', {weekday: 'long', day: 'numeric', month: 'long'})}</div></div>
    <div style="text-align:right"><div class="mono" style="font-size:22px;color:#5FD3B4" id="hutc">${now.toISOString().slice(11, 16)} UTC</div><div class="muted">${loc(me.lat, me.lon)}</div>
    ${st ? `<div class="muted">☀ ${hm(st.rise)} – ${hm(st.set)}</div>` : ''}</div></div>
  ${!myCall() ? `<div class="box" style="border:1px solid #F2A65A"><b>Вкажіть свій позивний</b><div class="muted" style="margin:4px 0 8px">Він підставиться в журнал, MAYDAY та інструкції.</div><button class="btn" data-go="more:set">Вказати</button></div>` : ''}
  <button class="box" data-go="iss" style="display:block;width:calc(100% - 32px);text-align:left;border:0;color:inherit;font:inherit">
   <div style="display:flex;justify-content:space-between"><b>🛰 Наступний проліт МКС</b><span class="muted">›</span></div>
   ${next ? `<div style="display:flex;justify-content:space-between;align-items:end;margin-top:6px"><div><div class="mono" style="font-size:22px">${dayName(next.aos)} ${hm(next.aos)}</div><div class="muted">${dirName(next.aosAz)} → ${dirName(next.losAz)} · макс. ${Math.round(next.max)}° · ${Math.round((next.los - next.aos) / 60000)} хв</div></div>
    <div class="mono" style="color:${elColor(next.max)};text-align:right">${next.aos > Date.now() ? 'через<br><span data-cd="' + next.aos + '">' + cd(next.aos) + '</span>' : 'ЗАРАЗ'}</div></div><div class="muted" style="margin-top:4px">Слухайте 145.800 FM</div>`
    : `<div class="muted" style="margin-top:6px">${tleStore() ? 'Немає прольотів вище 10° за 48 год' : 'Торкніться, щоб завантажити дані орбіт'}</div>`}</button>
  <div class="form" style="padding-top:0"><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
   ${tile('freq', '📶', 'Частоти', '2 м, 70 см, PMR, CB')}${tile('sos', '🆘', 'SOS', 'аварійні частоти, порядок')}
   ${tile('list', '📡', 'Репітери', near ? 'найближчий ' + esc(near.call) + ' · ' + fmtKm(near.d) + ' км' : 'список за відстанню')}${tile('map', '🗺', 'Карта', 'покриття, висоти')}
   ${tile('radio', '📻', 'Рація', rch ? 'канали зчитано' : 'UV-K1 через OTG')}${tile('more:log', '📒', 'Журнал', logs.length + ' QSO')}
  </div></div>`;
  m.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const [t, s] = b.dataset.go.split(':'); tab = t; detail = null; if (s) { msub = s; localStorage.msub = s; } else if (t === 'more') msub = 'menu'; render(); });
}

// ---------- Живий годинник і зворотний відлік ----------
setInterval(() => {
  const c = $('#hclk'); if (c) { const n = new Date(); c.textContent = n.toLocaleTimeString('uk', {hour: '2-digit', minute: '2-digit'}); $('#hutc').textContent = n.toISOString().slice(11, 16) + ' UTC'; }
  document.querySelectorAll('[data-cd]').forEach(e => e.textContent = cd(+e.dataset.cd));
  const w = $('#issnow'); if (w && tab === 'iss') { const r = satrecOf(SATS[0]), l = r && look(r, new Date()); if (l) { w.textContent = issNowTxt(l); const e = $('#issel'); e.textContent = l.el > 0 ? 'НАД ВАМИ' : Math.round(l.el) + '°'; } }
}, 1000);

// ---------- Нова навігація: складки зверху ----------
const TABS = [['home', '🏠', 'Головна'], ['radio', '📻', 'Рація'], ['more:mesh', '🕸', 'LoRa'], ['more:ats', '🎛', 'АТС міні'], ['more:sdr', '📡', 'SDR'], ['list', '🗼', 'Репітери'], ['more:set', '⚙️', 'Налаштування'], ['freq', '📶', 'Частоти'], ['iss', '🛰', 'МКС'], ['map', '🗺', 'Карта'], ['sos', '🆘', 'SOS'], ['more', '☰', 'Меню']];
const TAB_KEY = () => { const k = tab + ':' + (msub === 'mc' || msub === 'lo' ? 'mesh' : msub); return tab === 'more' && TABS.some(t => t[0] === k) ? k : tab; };
document.head.insertAdjacentHTML('beforeend', `<style>
header{padding:8px 14px 2px}h1{font-size:19px}
nav#tabs{order:-1;display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;border:0;border-bottom:1px solid #2A3A40;background:#0B1013;padding:6px 8px 0;flex:none}
nav#tabs::-webkit-scrollbar{display:none}
nav#tabs button{flex:none;display:flex;align-items:center;gap:5px;padding:8px 12px 9px;border:1px solid transparent;border-bottom:0;border-radius:10px 10px 0 0;color:#8FA3A9;font-size:14px;font-weight:600;white-space:nowrap;margin-bottom:-1px}
nav#tabs button.on{background:#0E1417;border-color:#2A3A40;color:#5FD3B4}
nav#tabs button[data-t=sos]{color:#F25F5C}
nav#tabs button[data-t=more]{position:sticky;right:-8px;background:#0B1013;box-shadow:-10px 0 10px #0B1013;padding-right:16px}
#app>main{padding-top:6px}
</style>`);
window.addEventListener('DOMContentLoaded', () => {
  const nav = document.querySelector('nav'); nav.id = 'tabs';
  nav.innerHTML = TABS.map(([k, i, n]) => `<button data-t="${k}"><span>${i}</span>${n}</button>`).join('');
  const hdr = document.querySelector('header'); hdr.after(nav);
  nav.querySelectorAll('button').forEach(b => b.onclick = () => { const [t, sub] = b.dataset.t.split(':'); tab = t; detail = null; redit = null; if (tab === 'more') { msub = sub || 'menu'; localStorage.msub = msub; } localStorage.tab = tab; render(); });
  const _r = render;
  render = function () {
    if (!detail && ['home', 'freq', 'iss'].includes(tab)) {
      document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
      if (map) { map.remove(); map = null; }
      const m = $('#main'); m.scrollTop = 0;
      ({home: renderHome, freq: renderFreq, iss: renderIss})[tab](m);
      applyTheme && applyTheme();
      return;
    }
    _r();
  };
  const gb = goBack;
  goBack = function () { if (tab !== 'home' && tab !== 'list' && !detail && redit === null && !(tab === 'more' && msub !== 'menu') && !document.getElementById('emv')) { tab = 'home'; render(); return true; } if (tab === 'list' && !detail) { tab = 'home'; render(); return true; } return gb(); };
  tab = 'home';
  render();
  if (tleAgeDays() > 1) updateTle(false);
});
