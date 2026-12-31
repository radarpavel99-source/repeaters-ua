// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// v3.1: обмін з Portable Radio CPS (.cxf), сповіщення про МКС, стрілка-компас, віджет,
// голосові нотатки, конвертер координат, тренажер позивних на слух, копія через «Поділитися», огляд змін перед записом.

// ---------- CPS (.cxf) ----------
const CX_T = [67.0, 69.3, 71.9, 74.4, 77.0, 79.7, 82.5, 85.4, 88.5, 91.5, 94.8, 97.4, 100.0, 103.5, 107.2, 110.9, 114.8, 118.8, 123.0, 127.3, 131.8, 136.5, 141.3, 146.2, 151.4, 156.7, 159.8, 162.2, 165.5, 167.9, 171.3, 173.8, 177.3, 179.9, 183.5, 186.2, 189.9, 192.8, 196.6, 199.5, 203.5, 206.5, 210.7, 218.1, 225.7, 229.1, 233.6, 241.8, 250.3, 254.1];
const CX_D = [23, 25, 26, 31, 32, 36, 43, 47, 51, 53, 54, 65, 71, 72, 73, 74, 114, 115, 116, 122, 125, 131, 132, 134, 143, 145, 152, 155, 156, 162, 165, 172, 174, 205, 212, 223, 225, 226, 243, 244, 245, 246, 251, 252, 255, 261, 263, 265, 266, 271, 274, 306, 311, 315, 325, 331, 332, 343, 346, 351, 356, 364, 365, 371, 411, 412, 413, 423, 431, 432, 445, 446, 452, 454, 455, 462, 464, 465, 466, 503, 506, 516, 523, 526, 532, 546, 565, 606, 612, 624, 627, 631, 632, 654, 662, 664, 703, 712, 723, 731, 732, 734, 743, 754];
const CX_MR = 160;
const cxNum = s => parseFloat(String(s || '').replace(',', '.'));
const cxFreq = f => f.toFixed(5).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
const cxEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function cxTone(flag, idx) {
  flag = +flag; idx = +idx;
  if (flag === 1 && CX_T[idx]) return String(CX_T[idx]);
  if ((flag === 2 || flag === 3) && CX_D[idx] != null) return 'D' + String(CX_D[idx]).padStart(3, '0') + (flag === 3 ? 'I' : 'N');
  return '';
}
function cxToneOut(t) {
  t = normTone(t || ''); if (!t) return [0, 0];
  if (isDcs(t)) { const i = CX_D.indexOf(+t.slice(1, 4)); return i < 0 ? [0, 0] : [t[4] === 'I' ? 3 : 2, i]; }
  let best = 0; CX_T.forEach((v, i) => { if (Math.abs(v - +t) < Math.abs(CX_T[best] - +t)) best = i; });
  return Math.abs(CX_T[best] - +t) < 0.2 ? [1, best] : [0, 0];
}
// Розбір файлу CPS. Недопустимі для XML символи (у полях DTMF) прибираємо лише для розбору.
function cxfParse(text) {
  const s = text.replace(/^\uFEFF/, '').replace(/&#x([0-8BCbcEeFf]|1[0-9A-Fa-f]);/g, '');
  const d = new DOMParser().parseFromString(s, 'application/xml');
  if (d.querySelector('parsererror') || !d.querySelector('Channels_MR')) throw new Error('це не файл Portable Radio CPS (.cxf)');
  const g = (e, k) => { const x = e.querySelector(k); return x ? x.textContent.trim() : ''; };
  const scan = [0, 1].map(i => { const l = d.querySelector(`ScanLists ScanList[listIndex="${i}"] ChanIndexes`); return new Set(l ? l.textContent.split('|').filter(Boolean).map(Number) : []); });
  const out = [];
  d.querySelectorAll('Channels_MR > Channel').forEach(e => {
    const i = +e.getAttribute('chanIndex'); if (!(i >= 0 && i < 200)) return;
    const rx = cxNum(g(e, 'RxFreq')), tx = cxNum(g(e, 'TxFreq'));
    if (!(rx >= 18 && rx <= 1300) || Math.abs(rx - 600) < 1e-6) { out[i] = null; return; }
    const tone = cxTone(g(e, 'AnaTxCTCFlag'), g(e, 'AnaTxCTCIndex')) || cxTone(g(e, 'AnaRxCTCFlag'), g(e, 'AnaRxCTCIndex'));
    out[i] = {name: (e.getAttribute('Name') || '').slice(0, 10), rx, off: tx >= 18 && tx <= 1300 ? Math.round((tx - rx) * 1e5) / 1e5 : 0, tone,
      narrow: g(e, 'BandWidth') === '1', am: g(e, 'AMChanFlag') === '1', power: Math.min(2, Math.max(0, +g(e, 'TxPowerLevel') || 0)),
      scan1: scan[0].has(i), scan2: scan[1].has(i), txoff: false};
  });
  return out;
}
const cxSame = (a, b) => !a && !b || a && b && a.name === b.name && Math.abs(a.rx - b.rx) < 5e-6 && Math.abs((a.off || 0) - (b.off || 0)) < 5e-6 &&
  normTone(a.tone) === normTone(b.tone) && !!a.narrow === !!b.narrow && !!a.am === !!b.am && (a.power ?? 2) === (b.power ?? 2) && !!a.scan1 === !!b.scan1 && !!a.scan2 === !!b.scan2;
function cxfImport() {
  if (!rch) return alert('Спершу зчитайте канали з рації (кнопка «Зчитати з рації»). Тоді застосунок покаже, що саме зміниться, і запише лише різницю.');
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.cxf,application/xml,text/xml,*/*';
  i.onchange = () => { const f = i.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => {
    let list; try { list = cxfParse(r.result); } catch (e) { return alert('Не вдалося відкрити: ' + e.message); }
    const ch = [];
    for (let n = 1; n <= CX_MR; n++) { const c = list[n - 1] || null; if (!cxSame(chan(n), c)) ch.push([n, c]); }
    try { localStorage.cxfTpl = r.result; localStorage.cxfName = f.name; } catch (e) {}
    if (!ch.length) return alert('Канали у файлі такі самі, як у рації. Файл запам\'ятав як шаблон для «Зберегти для CPS».');
    if (!confirm(`У файлі ${ch.length} каналів відрізняються від рації:\n\n${ch.slice(0, 15).map(([n, c]) => `${n}: ${chLine(chan(n))} → ${chLine(c)}`).join('\n')}${ch.length > 15 ? '\n…' : ''}\n\nПеренести в редактор? (у рацію запишеться після «Записати зміни»)`)) return;
    ch.forEach(([n, c]) => { rchg[n] = c ? c : {empty: true}; });
    saveR(); rmode = 'edit'; render();
  }; r.readAsText(f, 'utf-8'); };
  i.click();
}
function chLine(c) { return !c ? '(порожній)' : `${c.name || '—'} ${c.rx.toFixed(4).replace(/0+$/, '')}${c.off ? (c.off > 0 ? ' +' : ' ') + c.off.toFixed(3).replace(/0+$/, '').replace(/\.$/, '') : ''}${c.tone ? ' ' + toneShort(c.tone) : ''}`; }
function cxfExport() {
  const tpl = localStorage.cxfTpl;
  if (!tpl) return alert('Потрібен шаблон: збережіть у Portable Radio CPS будь-який файл (.cxf) з вашої рації і відкрийте його тут кнопкою «Відкрити файл CPS». Застосунок збереже в ньому всі ваші налаштування рації й замінить лише канали.');
  if (!rch) return alert('Спершу зчитайте канали з рації або відкрийте файл CPS.');
  const lost = []; for (let n = CX_MR + 1; n <= 200; n++) if (chan(n)) lost.push(n);
  if (lost.length && !confirm(`У файлі CPS лише ${CX_MR} каналів. Канали ${lost.join(', ')} у файл не потраплять. Продовжити?`)) return;
  const nl = /\r\n/.test(tpl) ? '\r\n' : '\n';
  const set = (body, tag, v) => body.replace(new RegExp(`<${tag}>[^<]*</${tag}>`), `<${tag}>${v}</${tag}>`);
  let out = tpl.replace(/<Channels_MR>[\s\S]*?<\/Channels_MR>/, sec => sec.replace(/<Channel Name="[^"]*" chanIndex="(\d+)">([\s\S]*?)<\/Channel>/g, (all, idx, body) => {
    const c = chan(+idx + 1);
    if (!c) { body = set(set(body, 'TxFreq', '600'), 'RxFreq', '600'); return all.replace(/<Channel [^>]*>[\s\S]*<\/Channel>/, m => m.slice(0, m.indexOf('>') + 1) + body + '</Channel>'); }
    const [tf, ti] = cxToneOut(c.tone);
    const tx = c.txoff ? 600 : c.rx + (c.off || 0);
    [['BandWidth', c.narrow ? 1 : 0], ['TxFreq', c.txoff ? '600' : cxFreq(tx)], ['RxFreq', cxFreq(c.rx)], ['TxPowerLevel', c.power ?? 2],
      ['AnaTxCTCFlag', tf], ['AnaTxCTCIndex', ti], ['AMChanFlag', c.am ? 1 : 0]].forEach(([k, v]) => body = set(body, k, v));
    return `<Channel Name="${cxEsc(c.name || '')}" chanIndex="${idx}">${body}</Channel>`;
  }));
  out = out.replace(/(<ScanList [^>]*listIndex="([01])"[^>]*>[\s\S]*?<ChanIndexes>)[^<]*(<\/ChanIndexes>)/g, (a, p, li, q) => {
    const k = li === '0' ? 'scan1' : 'scan2', l = []; for (let n = 1; n <= CX_MR; n++) { const c = chan(n); if (c && c[k]) l.push(n - 1); } return p + l.join('|') + q;
  });
  out = out.replace(/\r?\n/g, nl); if (!out.startsWith('\uFEFF')) out = '\uFEFF' + out;
  const name = 'UV-K1_' + new Date().toISOString().slice(0, 10) + '.cxf';
  if (window.Android && Android.shareFile) Android.shareFile(name, out); else dl(name, out, 'application/xml');
}
function cpsBox() {
  return `<div class="box" id="cpsbox"><b>Обмін з Portable Radio CPS (комп'ютер)</b><div class="muted" style="margin:4px 0 8px">Файл .cxf. «Відкрити» — перенести канали з CPS у телефон (потім «Записати зміни»). «Зберегти» — отримати файл для CPS: решта налаштувань рації береться з останнього відкритого файлу${localStorage.cxfName ? ` (<b>${cxEsc(localStorage.cxfName)}</b>)` : ''}.</div>
  <div style="display:flex;gap:8px"><button class="btn" id="cxi">📂 Відкрити файл CPS</button><button class="btn" id="cxo">💾 Зберегти для CPS</button></div></div>`;
}

// ---------- Огляд змін перед записом ----------
function diffWrap() {
  const b = $('#rwe'); if (!b || b.dataset.dw) return; b.dataset.dw = 1;
  const orig = b.onclick; if (!orig) return;
  b.onclick = e => {
    const ns = Object.keys(rchg).map(Number).sort((a, b) => a - b);
    const old = n => (rch || []).find(c => c.n === n) || null;
    const t = ns.map(n => `${n}: ${chLine(old(n))} → ${chLine(chan(n))}`);
    if (confirm(`Буде записано ${ns.length} змін:\n\n${t.slice(0, 25).join('\n')}${t.length > 25 ? '\n…' : ''}\n\nЗаписати в рацію?`)) orig.call(b, e);
  };
}

// ---------- Сповіщення про прольоти МКС і рядок у віджеті ----------
let passSyncAt = 0;
function syncPasses(force) {
  if (!window.Android || typeof allPasses !== 'function' || !tleStore()) return;
  if (!force && Date.now() - passSyncAt < 10 * 60000) return; passSyncAt = Date.now();
  let ps; try { ps = allPasses().filter(p => p.s.id === 25544 && p.max >= 10 && p.aos > Date.now()); } catch (e) { return; }
  if (Android.setWidgetPass) Android.setWidgetPass(ps[0] ? `МКС ${dayName(ps[0].aos)} ${hm(ps[0].aos)}, ${Math.round(ps[0].max)}°` : '');
  if (Android.setPassAlarms) Android.setPassAlarms(JSON.stringify(localStorage.passAlarm === '1' ? ps.slice(0, 10).map(p => ({at: p.aos - 5 * 60000, text: `МКС через 5 хв (${hm(p.aos)}), макс. ${Math.round(p.max)}°, з ${dirName(p.aosAz)}`})) : []));
}

// ---------- Стрілка на МКС під час прольоту ----------
let issT = null;
function issArrow() {
  const m = $('#main'); if (!m || !tleStore()) return;
  const now = Date.now(); let p;
  try { p = allPasses().find(q => q.s.id === 25544 && q.los > now && q.aos - 15 * 60000 < now); } catch (e) { return; }
  m.insertAdjacentHTML('afterbegin', `<div class="box" style="margin:10px 12px 0"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>${p ? (p.aos > now ? 'МКС скоро зійде' : 'МКС зараз над вами') : 'Сповіщення про МКС'}</b>
    <label style="display:flex;align-items:center;gap:6px;margin:0"><input type="checkbox" id="palr" ${localStorage.passAlarm === '1' ? 'checked' : ''}> за 5 хв</label></div>
    ${p ? `<div style="display:flex;align-items:center;gap:14px;margin-top:8px"><svg id="iarr" width="90" height="90" viewBox="-50 -50 100 100"><circle r="46" fill="none" stroke="#2A3A40" stroke-width="3"/><path d="M0 -40 L13 12 L0 4 L-13 12Z" fill="#5FD3B4"/></svg><div class="mono" id="iinfo">…</div></div>` : ''}</div>`);
  $('#palr').onchange = e => { localStorage.passAlarm = e.target.checked ? '1' : '0'; if (e.target.checked && !window.Android) alert('Сповіщення працюють у застосунку на телефоні'); syncPasses(true); };
  clearInterval(issT); if (!p) return;
  const upd = () => {
    const a = $('#iarr'); if (!a || tab !== 'iss') { clearInterval(issT); window.Android && Android.stopCompass && Android.stopCompass(); return; }
    const l = look(p.rec, new Date()), up = l && l.el > 0, az = up ? l.az : p.aosAz, el = up ? l.el : 0;
    const h = window.Android && Android.heading ? Android.heading() : -1;
    a.style.transform = `rotate(${h >= 0 ? az - h : az}deg)`;
    $('#iinfo').innerHTML = `${up ? 'Азимут' : 'Зійде з'} ${Math.round(az)}° ${dirName(az)}<br>${up ? 'Висота ' + Math.round(el) + '°' : 'через ' + cd(p.aos)}<br><span class="muted">${h >= 0 ? 'стрілка — куди повернути антену' : 'немає компаса: стрілка від півночі'}</span>`;
  };
  issT = setInterval(upd, 300); upd();
}

// ---------- Голосова нотатка в журналі ----------
function voiceNote() {
  const ln = $('#ln'); if (!ln || $('#lmic') || !window.Android || !Android.listen) return;
  ln.insertAdjacentHTML('afterend', '<button class="btn" id="lmic" type="button" style="margin-top:6px">🎤 Надиктувати примітку</button>');
  $('#lmic').onclick = () => { window.speechDone = t => { const e = $('#ln'); if (e && t) e.value = (e.value ? e.value + ' ' : '') + t; }; Android.listen(); };
}

// ---------- Копія через «Поділитися» (Google Диск, Telegram, пошта) ----------
function shareBackup() {
  const b = $('#fbexp'); if (!b || $('#fbsh') || !window.Android || !Android.shareFile) return;
  b.insertAdjacentHTML('afterend', '<button class="btn" id="fbsh">☁️ Надіслати</button>');
  $('#fbsh').onclick = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!/^(base|baseM|baseH|cxfTpl)$/.test(k)) o[k] = localStorage[k]; }
    Android.shareFile('repeaters-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({type: 'repeaters-full', v: 1, data: o})); };
}

// ---------- Конвертер координат: градуси ↔ QTH-локатор → MGRS/UTM ----------
function toUtm(lat, lon) {
  const zone = Math.floor((lon + 180) / 6) + 1, l0 = ((zone - 1) * 6 - 180 + 3) * Math.PI / 180, ph = lat * Math.PI / 180;
  const a = 6378137, f = 1 / 298.257223563, e2 = f * (2 - f), ep2 = e2 / (1 - e2), k0 = 0.9996;
  const N = a / Math.sqrt(1 - e2 * Math.sin(ph) ** 2), T = Math.tan(ph) ** 2, C = ep2 * Math.cos(ph) ** 2, A = Math.cos(ph) * (lon * Math.PI / 180 - l0);
  const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * ph - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * ph) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * ph) - 35 * e2 ** 3 / 3072 * Math.sin(6 * ph));
  const E = k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5 / 120) + 500000;
  let Nn = k0 * (M + N * Math.tan(ph) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6 / 720));
  if (lat < 0) Nn += 1e7;
  return {zone, band: 'CDEFGHJKLMNPQRSTUVWXX'[Math.floor((lat + 80) / 8)], E, N: Nn};
}
function toMgrs(lat, lon) {
  if (lat < -80 || lat > 84) return '—';
  const u = toUtm(lat, lon), set = (u.zone - 1) % 3;
  const col = ['ABCDEFGH', 'JKLMNPQR', 'STUVWXYZ'][set][Math.floor(u.E / 1e5) - 1];
  const row = 'ABCDEFGHJKLMNPQRSTUV'[(Math.floor(u.N / 1e5) + (u.zone % 2 ? 0 : 5)) % 20];
  const p = v => String(Math.floor(v % 1e5)).padStart(5, '0');
  return `${u.zone}${u.band} ${col}${row} ${p(u.E)} ${p(u.N)}`;
}
const dms = (v, p, n) => { const s = v < 0 ? n : p; v = Math.abs(v); const d = Math.floor(v), m = Math.floor((v - d) * 60), x = ((v - d) * 60 - m) * 60; return `${d}°${String(m).padStart(2, '0')}′${x.toFixed(1).padStart(4, '0')}″${s}`; };
function parseCoord(s) {
  s = s.trim();
  if (/^[A-Ra-r]{2}\d{2}([A-Xa-x]{2})?$/.test(s)) { const p = locToLL(s); return p && {lat: p.lat, lon: p.lon}; }
  const m = s.replace(/[°′″'"]/g, ' ').match(/^(-?\d+(?:[.,]\d+)?)\s*[NnПп]?\s*[,; ]\s*(-?\d+(?:[.,]\d+)?)\s*[EeСс]?$/);
  if (m) { const lat = +m[1].replace(',', '.'), lon = +m[2].replace(',', '.'); if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return {lat, lon}; }
  return null;
}
function renderCoord(m) {
  m.innerHTML = moreTabs() + `<div class="form"><div class="note">Введіть координати у градусах (<span class="mono">49.233, 28.468</span>) або QTH-локатор (<span class="mono">KN69</span>, <span class="mono">KN69ef</span>). Нижче — усі формати.</div>
  <input id="cin" placeholder="49.233, 28.468 або KN69ef" autocapitalize="characters"><div class="row" style="padding:0"><button class="btn" id="cme">📍 Моє місце</button></div><div id="cout"></div></div>`;
  const show = () => {
    const p = parseCoord($('#cin').value), o = $('#cout');
    if (!p) { o.innerHTML = $('#cin').value.trim() ? '<div class="muted">Не розпізнано</div>' : ''; return; }
    const u = toUtm(p.lat, p.lon);
    o.innerHTML = [['Градуси', `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}`], ['Гр./хв./сек.', `${dms(p.lat, 'N', 'S')} ${dms(p.lon, 'E', 'W')}`], ['QTH-локатор', loc(p.lat, p.lon)],
      ['MGRS', toMgrs(p.lat, p.lon)], ['UTM', `${u.zone}${u.band} ${Math.round(u.E)} E ${Math.round(u.N)} N`], ['Від мене', `${fmtKm(dist(me, p))} км · азимут ${Math.round(az(me, p))}° ${dirName(az(me, p))}`]]
      .map(([k, v]) => `<div class="freq"><div><div class="muted">${k}</div><div class="mono">${v}</div></div><button class="chip" data-cp="${cxEsc(v)}">⧉</button></div>`).join('');
    o.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(b.dataset.cp); b.textContent = '✓'; });
  };
  $('#cin').oninput = show;
  $('#cme').onclick = () => { $('#cin').value = me.lat.toFixed(5) + ', ' + me.lon.toFixed(5); show(); };
}

// ---------- Тренажер: позивні на слух (Морзе й фонетика) ----------
const CW8 = {A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', '/': '-..-.'};
const NATO8 = {A: 'Alfa', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot', G: 'Golf', H: 'Hotel', I: 'India', J: 'Juliett', K: 'Kilo', L: 'Lima', M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa', Q: 'Quebec', R: 'Romeo', S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Victor', W: 'Whiskey', X: 'X-ray', Y: 'Yankee', Z: 'Zulu',
  0: 'Zero', 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Niner', '/': 'Stroke'};
function randCall() {
  const r = s => s[Math.floor(Math.random() * s.length)], L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const pre = r(['UR', 'UT', 'US', 'UX', 'UY', 'UZ', 'UW', 'UV', 'UU', 'EM', 'EO', 'EN']) + r('0123456789');
  let s = pre + r(L) + r(L) + (Math.random() < 0.6 ? r(L) : '');
  if (Math.random() < 0.1) s += r(['/P', '/M']);
  return s;
}
let earCtx = null, earCall = '', earStop = false;
function playCw(text, wpm, hz) {
  earCtx = earCtx || new (window.AudioContext || window.webkitAudioContext)();
  const c = earCtx, u = 1.2 / wpm, o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.value = 0; o.connect(g); g.connect(c.destination);
  let t = c.currentTime + 0.1;
  for (const ch of text) { const s = CW8[ch]; if (!s) { t += 7 * u; continue; }
    for (const e of s) { const d = e === '.' ? u : 3 * u; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.005); g.gain.setValueAtTime(0.5, t + d - 0.005); g.gain.linearRampToValueAtTime(0, t + d); t += d + u; }
    t += 2 * u; }
  o.start(); o.stop(t + 0.1);
}
function sayCall(text) {
  if (!window.speechSynthesis) return alert('На цьому телефоні немає синтезу мовлення');
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance([...text].map(c => NATO8[c] || c).join(', ')); u.lang = 'en-US'; u.rate = +(localStorage.earRate || 0.9); speechSynthesis.speak(u);
}
function renderEar(m) {
  const mode = localStorage.earMode || 'cw', wpm = +(localStorage.earWpm || 18), sc = LS('earScore', {ok: 0, all: 0});
  m.innerHTML = moreTabs() + `<div class="form"><div class="note">Прослухайте позивний і введіть його. Позивні — випадкові, в українському форматі.</div>
  <div class="chips" style="padding:0">${[['cw', 'Морзе'], ['ph', 'Фонетика (Alfa, Bravo…)']].map(([k, l]) => `<button class="chip ${mode === k ? 'on' : ''}" data-em="${k}">${l}</button>`).join('')}</div>
  ${mode === 'cw' ? `<label>Швидкість: <b id="ewv">${wpm}</b> сл./хв</label><input type="range" id="ew" min="8" max="35" value="${wpm}">` : ''}
  <div class="row" style="padding:0"><button class="btn pri" id="eplay">▶ Новий позивний</button><button class="btn" id="erep" ${earCall ? '' : 'disabled'}>↻ Ще раз</button></div>
  <input id="ein" autocapitalize="characters" autocomplete="off" placeholder="Що ви почули?"><button class="btn" id="eok">Перевірити</button>
  <div id="eres" class="mono" style="margin-top:8px"></div>
  <div class="muted">Правильно: ${sc.ok} з ${sc.all}${sc.all ? ` (${Math.round(sc.ok / sc.all * 100)}%)` : ''} <button class="chip" id="eclr">скинути</button></div></div>`;
  const play = () => mode === 'cw' ? playCw(earCall, wpm, 650) : sayCall(earCall);
  m.querySelectorAll('[data-em]').forEach(b => b.onclick = () => { localStorage.earMode = b.dataset.em; render(); });
  if ($('#ew')) $('#ew').oninput = e => { localStorage.earWpm = e.target.value; $('#ewv').textContent = e.target.value; };
  $('#eplay').onclick = () => { earCall = randCall(); $('#erep').disabled = false; $('#eres').textContent = ''; $('#ein').value = ''; play(); $('#ein').focus(); };
  $('#erep').onclick = () => earCall && play();
  $('#eok').onclick = () => { if (!earCall) return; const a = $('#ein').value.trim().toUpperCase(), ok = a === earCall; const s = LS('earScore', {ok: 0, all: 0}); s.all++; if (ok) s.ok++; SS('earScore', s);
    $('#eres').innerHTML = ok ? `<span style="color:#5FD3B4">✓ ${earCall}</span>` : `<span style="color:#F25F5C">✗</span> було <b>${earCall}</b>${mode === 'cw' ? ' — ' + [...earCall].map(c => CW8[c] || '').join(' ') : ''}`; earCall = ''; $('#erep').disabled = true; };
  $('#eclr').onclick = () => { SS('earScore', {ok: 0, all: 0}); render(); };
}

// ---------- Підключення ----------
(function () {
  const learn = MENU.find(g => g[0] === 'Навчання'); if (learn) learn[1].push(['ear', '👂', 'Позивні на слух'], ['coord', '🌐', 'Координати']);
  if (typeof DESC === 'object') { DESC.ear = 'тренажер: Морзе й фонетика'; DESC.coord = 'градуси, локатор, MGRS'; }
  if (typeof CHANGES === 'object') CHANGES['3.1'] = ['Обмін з Portable Radio CPS: «Відкрити файл CPS» і «Зберегти для CPS» на вкладці «Рація»', 'Перед записом у рацію — список усіх змін',
    'Сповіщення за 5 хв до прольоту МКС, стрілка-компас на МКС', 'У віджеті — час UTC і наступний проліт МКС', 'Голосова примітка в журналі (🎤)',
    'Меню → Координати: градуси, QTH-локатор, MGRS/UTM', 'Меню → Позивні на слух: тренажер Морзе й фонетики', 'Копія даних: кнопка «Надіслати» (Google Диск, Telegram…)'];
})();
window.addEventListener('DOMContentLoaded', () => {
  const _rm = renderMore;
  renderMore = function (m) {
    if (msub === 'ear') { $('#title').textContent = 'Позивні на слух'; return renderEar(m); }
    if (msub === 'coord') { $('#title').textContent = 'Координати'; return renderCoord(m); }
    _rm(m); if (msub === 'set') shareBackup();
  };
  const _r = render;
  render = function () {
    _r();
    try {
      if (tab === 'radio') { const m = $('#main'); if (m && !detail && !$('#cpsbox') && $('#rwe')) { const anchor = $('#rwe').closest('.row'); anchor.insertAdjacentHTML('afterend', cpsBox()); $('#cxi').onclick = cxfImport; $('#cxo').onclick = cxfExport; } diffWrap(); }
      if (tab === 'iss' && !detail) issArrow();
      voiceNote();
      if (tab === 'home' || tab === 'iss') syncPasses();
    } catch (e) { console.error(e); }
  };
  setTimeout(() => syncPasses(true), 3000);
});
