// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// v3.2: декодери SSTV і APRS (AFSK1200) зі звуку мікрофона або аудіофайлу.

// ---------- Звук: мікрофон або файл ----------
let micCtx = null, micNode = null, micStream = null, micCb = null, micOwner = '';
async function micStart(owner, cb) {
  micStop(); micCb = cb; micOwner = owner;
  try {
    micStream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}});
  } catch (e) { micOwner = ''; alert('Немає доступу до мікрофона. Дозвольте застосунку запис звуку.\n' + (e.message || e)); return false; }
  micCtx = new (window.AudioContext || window.webkitAudioContext)();
  const src = micCtx.createMediaStreamSource(micStream);
  micNode = micCtx.createScriptProcessor(4096, 1, 1);
  micNode.onaudioprocess = e => { if (micCb) micCb(new Float32Array(e.inputBuffer.getChannelData(0)), micCtx.sampleRate); };
  const mute = micCtx.createGain(); mute.gain.value = 0;
  src.connect(micNode); micNode.connect(mute); mute.connect(micCtx.destination);
  return true;
}
function micStop() {
  try { micNode && micNode.disconnect(); } catch (e) {}
  try { micStream && micStream.getTracks().forEach(t => t.stop()); } catch (e) {}
  try { micCtx && micCtx.close(); } catch (e) {}
  micCtx = micNode = micStream = micCb = null; micOwner = '';
}
function feedFile(cb, done) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'audio/*,.wav,.mp3,.ogg,.m4a';
  i.onchange = () => { const f = i.files[0]; if (!f) return; const r = new FileReader();
    r.onload = () => { const ctx = new (window.AudioContext || window.webkitAudioContext)();
      ctx.decodeAudioData(r.result, buf => { ctx.close(); const ch = buf.getChannelData(0), sr = buf.sampleRate; let p = 0;
        const step = () => { const e = Math.min(ch.length, p + sr); cb(ch.subarray(p, e), sr); p = e; if (p < ch.length) setTimeout(step, 0); else done && done(); };
        step(); }, () => { ctx.close(); alert('Не вдалося прочитати аудіофайл'); }); };
    r.readAsArrayBuffer(f); };
  i.click();
}
const rms = a => { let s = 0; for (let i = 0; i < a.length; i += 4) s += a[i] * a[i]; return Math.sqrt(s / (a.length / 4)); };
const lvlHtml = v => { const p = Math.min(100, Math.round(v * 300)); return `<div style="height:8px;background:#22313A;border-radius:4px;overflow:hidden"><div style="height:100%;width:${p}%;background:${p > 90 ? '#F25F5C' : p > 8 ? '#5FD3B4' : '#F2C94C'}"></div></div>`; };

// ---------- APRS: демодулятор AFSK1200 + HDLC + AX.25 ----------
function crc16x25(b, n) { let c = 0xffff; for (let i = 0; i < n; i++) { c ^= b[i]; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0x8408 : c >>> 1; } return (~c) & 0xffff; }
class Afsk {
  constructor(sr, onFrame, spaceGain) {
    const N = Math.round(sr / 1200); this.N = N; this.onFrame = onFrame; this.g2 = spaceGain * spaceGain;
    this.r = [0, 1, 2, 3].map(() => new Float64Array(N)); this.s = [0, 0, 0, 0]; this.k = 0;
    this.pm = 0; this.ps = 0; this.wm = 2 * Math.PI * 1200 / sr; this.ws = 2 * Math.PI * 2200 / sr;
    this.ph = 0; this.inc = 1200 / sr; this.ls = false; this.lb = 0;
    this.bs = 0; this.st = 0; this.buf = []; this.bb = 0x80;
  }
  push(x) {
    const r = this.r, s = this.s;
    for (let i = 0; i < x.length; i++) {
      const v = x[i], k = this.k;
      const a = [v * Math.cos(this.pm), v * Math.sin(this.pm), v * Math.cos(this.ps), v * Math.sin(this.ps)];
      for (let j = 0; j < 4; j++) { s[j] += a[j] - r[j][k]; r[j][k] = a[j]; }
      this.k = (k + 1) % this.N;
      this.pm += this.wm; if (this.pm > 6.283185307179586) this.pm -= 6.283185307179586;
      this.ps += this.ws; if (this.ps > 6.283185307179586) this.ps -= 6.283185307179586;
      const sign = (s[0] * s[0] + s[1] * s[1]) > (s[2] * s[2] + s[3] * s[3]) * this.g2;
      if (sign !== this.ls) { this.ph -= (this.ph - 0.5) * 0.3; this.ls = sign; }
      this.ph += this.inc;
      if (this.ph >= 1) { this.ph -= 1; const b = sign ? 1 : 0, bit = b === this.lb ? 1 : 0; this.lb = b; this.hdlc(bit); }
    }
    if (this.k === 0) for (let j = 0; j < 4; j++) { let t = 0; for (const q of r[j]) t += q; s[j] = t; }
  }
  hdlc(b) {
    this.bs = ((this.bs << 1) | b) & 0xffff;
    if ((this.bs & 0xff) === 0x7e) {
      if (this.st && this.buf.length >= 17) { const n = this.buf.length; if (crc16x25(this.buf, n - 2) === (this.buf[n - 2] | this.buf[n - 1] << 8)) this.onFrame(Uint8Array.from(this.buf.slice(0, n - 2))); }
      this.st = 1; this.buf = []; this.bb = 0x80; return;
    }
    if ((this.bs & 0x7f) === 0x7f) { this.st = 0; return; }
    if (!this.st) return;
    if ((this.bs & 0x3f) === 0x3e) return; // вставлений нуль
    if (this.bs & 1) this.bb |= 0x100;
    if (this.bb & 1) { this.buf.push(this.bb >> 1); this.bb = 0x80; if (this.buf.length > 400) this.st = 0; return; }
    this.bb >>= 1;
  }
}
function ax25Parse(b) {
  const call = o => { let s = ''; for (let i = 0; i < 6; i++) { const c = b[o + i] >> 1; if (c > 32) s += String.fromCharCode(c); } const ss = (b[o + 6] >> 1) & 15; return s + (ss ? '-' + ss : ''); };
  if (b.length < 16) return null;
  const dst = call(0), src = call(7), path = []; let o = 14;
  if (!(b[13] & 1)) while (o + 7 <= b.length) { path.push(call(o) + (b[o + 6] & 0x80 ? '*' : '')); o += 7; if (b[o - 1] & 1) break; }
  const info = new TextDecoder('utf-8').decode(b.subarray(o + 2));
  return {dst, src, path, info};
}
function aprsPos(dst, info) {
  const t = info[0];
  if (t === "'" || t === '`') return micE(dst, info);
  let s = null;
  if (t === '!' || t === '=') s = info.slice(1); else if (t === '/' || t === '@') s = info.slice(8); else if (t === ';' && info.length > 18) s = info.slice(18); else if (t === ')') { const k = info.search(/[!_]/); if (k > 0) s = info.slice(k + 1); }
  if (!s) { const k = info.indexOf('!'); if (k > 0 && k < 40) s = info.slice(k + 1); else return null; }
  const m = s.match(/^(\d{2})([\d ]{2}\.[\d ]{2})([NS])(.)(\d{3})([\d ]{2}\.[\d ]{2})([EW])(.)/);
  if (m) { let lat = +m[1] + parseFloat(m[2].replace(/ /g, '0')) / 60, lon = +m[5] + parseFloat(m[6].replace(/ /g, '0')) / 60;
    if (m[3] === 'S') lat = -lat; if (m[7] === 'W') lon = -lon; return {lat, lon, sym: m[4] + m[8], cmt: s.slice(19).trim()}; }
  if (/^[\/\\A-Za-j]/.test(s) && s.length >= 10) {
    const d = x => [...x].reduce((a, c) => a * 91 + c.charCodeAt(0) - 33, 0);
    const lat = 90 - d(s.slice(1, 5)) / 380926, lon = -180 + d(s.slice(5, 9)) / 190463;
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return {lat, lon, sym: s[0] + s[9], cmt: s.slice(13).trim()};
  }
  return null;
}
function micE(dst, info) {
  const d = dst.split('-')[0]; if (d.length < 6 || info.length < 9) return null;
  const dig = c => { const k = c.charCodeAt(0); return k >= 48 && k <= 57 ? k - 48 : k >= 65 && k <= 74 ? k - 65 : k >= 80 && k <= 89 ? k - 80 : 0; };
  let lat = dig(d[0]) * 10 + dig(d[1]) + (dig(d[2]) * 10 + dig(d[3]) + (dig(d[4]) * 10 + dig(d[5])) / 100) / 60;
  if (d.charCodeAt(3) < 80) lat = -lat;
  let deg = info.charCodeAt(1) - 28 + (d.charCodeAt(4) >= 80 ? 100 : 0);
  if (deg >= 180 && deg <= 189) deg -= 80; else if (deg >= 190 && deg <= 199) deg -= 190;
  let min = info.charCodeAt(2) - 28; if (min >= 60) min -= 60;
  let lon = deg + (min + (info.charCodeAt(3) - 28) / 100) / 60; if (d.charCodeAt(5) >= 80) lon = -lon;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return {lat, lon, sym: info[8] + info[7], cmt: info.slice(9).replace(/^[>\]`'][^ ]*/, '').trim()};
}
const APRS = {dec: null, sr: 0, pk: [], seen: new Map(), lvl: 0, src: ''};
function aprsFeed(x, sr) {
  if (!APRS.dec || APRS.sr !== sr) { APRS.sr = sr; APRS.dec = [1, 2.2].map(g => new Afsk(sr, aprsFrame, g)); }
  APRS.dec.forEach(d => d.push(x)); APRS.lvl = rms(x); aprsUi();
}
function aprsFrame(b) {
  const f = ax25Parse(b); if (!f) return;
  const key = f.src + '>' + f.info, now = Date.now();
  if (now - (APRS.seen.get(key) || 0) < 20000) return; APRS.seen.set(key, now);
  const pos = aprsPos(f.dst, f.info); f.t = now; f.pos = pos;
  APRS.pk.unshift(f); APRS.pk.length = Math.min(APRS.pk.length, 100);
  if (pos) { const st = LS('aprsSt', {}); st[f.src] = {lat: pos.lat, lon: pos.lon, t: now, sym: pos.sym, cmt: (pos.cmt || '').slice(0, 80), path: f.path.join(',')};
    const ks = Object.keys(st); if (ks.length > 300) ks.sort((a, b) => st[a].t - st[b].t).slice(0, ks.length - 300).forEach(k => delete st[k]); SS('aprsSt', st); }
  APRS.dirty = true; aprsUi();
}
let aprsUiT = 0;
function aprsUi() {
  if (Date.now() - aprsUiT < 250 && !APRS.dirty) return; aprsUiT = Date.now();
  const l = $('#alv'); if (l) l.innerHTML = lvlHtml(APRS.lvl);
  if (APRS.dirty && $('#apk')) { APRS.dirty = false; $('#apk').innerHTML = aprsList(); }
}
function aprsList() {
  if (!APRS.pk.length) return '<div class="muted">Пакетів ще немає</div>';
  return APRS.pk.map(f => `<div class="box" style="margin:6px 0;padding:8px 10px"><div style="display:flex;justify-content:space-between"><b class="mono">${esc(f.src)}</b><span class="muted">${hm(f.t)}${f.pos ? ` · ${fmtKm(dist(me, f.pos))} км ${dirName(az(me, f.pos))}` : ''}</span></div>
    <div class="mono" style="font-size:12px;word-break:break-all">${esc(f.dst)}${f.path.length ? ',' + esc(f.path.join(',')) : ''}: ${esc(f.info)}</div></div>`).join('');
}
function renderAprs(m) {
  const on = micOwner === 'aprs', n = Object.keys(LS('aprsSt', {})).length;
  m.innerHTML = moreTabs() + `<div class="form"><div class="note">Приймач APRS (AFSK 1200). Налаштуйте рацію на <b>144.800</b> МГц (Європа) або <b>145.825</b> (МКС), шумодав увімкнений. Покладіть телефон біля динаміка або підключіть кабелем. Станції з координатами з'являться на карті.</div>
  <div class="row" style="padding:0"><button class="btn ${on ? '' : 'pri'}" id="aon">${on ? '■ Зупинити' : '▶ Слухати мікрофон'}</button><button class="btn" id="afile">📂 Аудіофайл</button></div>
  <div class="row" style="padding:0"><button class="btn" id="ach">📻 Канали APRS у рацію</button><button class="btn" id="amap">🗺 На карті (${n})</button></div>
  <label>Рівень звуку</label><div id="alv">${lvlHtml(on ? APRS.lvl : 0)}</div>
  <div id="apk">${aprsList()}</div>
  ${n ? '<button class="btn" id="aclr">Очистити станції</button>' : ''}</div>`;
  $('#aon').onclick = async () => { if (on) micStop(); else await micStart('aprs', aprsFeed); render(); };
  $('#afile').onclick = () => { micStop(); feedFile(aprsFeed, () => { const k = APRS.pk.length; alert(k ? `Готово, прийнято пакетів: ${k}` : 'У файлі не знайдено пакетів APRS'); render(); }); };
  $('#ach').onclick = () => addChannels([{name: 'APRS', rx: 144.8, narrow: false}, {name: 'ISS APRS', rx: 145.825}]);
  $('#amap').onclick = () => { localStorage.aprsShow = '1'; tab = 'map'; detail = null; render(); };
  if ($('#aclr')) $('#aclr').onclick = () => { if (confirm('Видалити всі станції APRS з карти?')) { SS('aprsSt', {}); render(); } };
}
let aprsLayer = null;
function aprsMap() {
  if (typeof map === 'undefined' || !map || !window.L) return;
  if (aprsLayer) { aprsLayer.remove(); aprsLayer = null; }
  const st = LS('aprsSt', {}), ks = Object.keys(st); if (!ks.length || localStorage.aprsShow === '0') return;
  aprsLayer = L.layerGroup(ks.map(k => { const s = st[k], old = Date.now() - s.t > 3 * 36e5;
    return L.circleMarker([s.lat, s.lon], {radius: 7, color: old ? '#8FA3A9' : '#F2A65A', fillOpacity: .8, weight: 2})
      .bindPopup(`<b>${esc(k)}</b> · APRS<br>${dayName(s.t)} ${hm(s.t)}<br>${esc(s.cmt || '')}${s.path ? `<br><span style="font-size:11px">${esc(s.path)}</span>` : ''}`); })).addTo(map);
}

// ---------- SSTV ----------
class FmDemod {
  constructor(sr) {
    this.sr = sr; this.dec = Math.max(1, Math.round(sr / 11025)); this.fs = sr / this.dec;
    this.w = 2 * Math.PI * 1900 / sr; this.ph = 0; const L = Math.max(2, Math.round(sr / 3800)); this.L = L;
    this.ma = [0, 1, 2, 3].map(() => ({r: new Float64Array(L), s: 0})); this.k = 0; this.pi = 1; this.pq = 0; this.acc = 0; this.cnt = 0;
  }
  push(x, out) {
    const L = this.L, ma = this.ma, K = this.sr / (2 * Math.PI);
    for (let i = 0; i < x.length; i++) {
      let I = x[i] * Math.cos(this.ph), Q = -x[i] * Math.sin(this.ph);
      this.ph += this.w; if (this.ph > 6.283185307179586) this.ph -= 6.283185307179586;
      const k = this.k;
      let m = ma[0]; m.s += I - m.r[k]; m.r[k] = I; I = m.s / L;
      m = ma[1]; m.s += Q - m.r[k]; m.r[k] = Q; Q = m.s / L;
      m = ma[2]; m.s += I - m.r[k]; m.r[k] = I; I = m.s / L;
      m = ma[3]; m.s += Q - m.r[k]; m.r[k] = Q; Q = m.s / L;
      this.k = (k + 1) % L;
      let f = 1900 + Math.atan2(Q * this.pi - I * this.pq, I * this.pi + Q * this.pq) * K;
      this.pi = I; this.pq = Q;
      if (!(f > 900)) f = 900; else if (f > 2700) f = 2700;
      this.acc += f; if (++this.cnt === this.dec) { out.push(this.acc / this.dec); this.acc = 0; this.cnt = 0; }
    }
    if (this.k === 0) for (const m of ma) { let t = 0; for (const q of m.r) t += q; m.s = t; }
  }
}
// Режими: час у мс. ch — канали рядка [початок, тривалість, тип]. sync — де синхроімпульс від початку рядка.
const SSTV_MODES = (() => {
  const pd = (name, vis, w, h, px) => { const c = w * px, a = 22.08; return {name, vis, w, h, kind: 'pd', rows: 2, len: a + 4 * c, sync: 0, syncLen: 20, first: 0, ch: [[a, c, 'Y0'], [a + c, c, 'Cr'], [a + 2 * c, c, 'Cb'], [a + 3 * c, c, 'Y1']]}; };
  const martin = (name, vis, c) => ({name, vis, w: 320, h: 256, kind: 'rgb', rows: 1, len: 4.862 + 4 * 0.572 + 3 * c, sync: 0, syncLen: 4.862, first: 0,
    ch: [[5.434, c, 'G'], [5.434 + c + 0.572, c, 'B'], [5.434 + 2 * (c + 0.572), c, 'R']]});
  const scottie = (name, vis, c) => ({name, vis, w: 320, h: 256, kind: 'rgb', rows: 1, len: 3 * c + 13.5, sync: 3 + 2 * c, syncLen: 9, first: 9,
    ch: [[1.5, c, 'G'], [3 + c, c, 'B'], [13.5 + 2 * c, c, 'R']]});
  return [
    {name: 'Robot 36', vis: 8, w: 320, h: 240, kind: 'r36', rows: 1, len: 150, sync: 0, syncLen: 9, first: 0, ch: [[12, 88, 'Y'], [106, 44, 'C']]},
    {name: 'Robot 72', vis: 12, w: 320, h: 240, kind: 'yuv', rows: 1, len: 300, sync: 0, syncLen: 9, first: 0, ch: [[12, 138, 'Y'], [156, 69, 'Cr'], [231, 69, 'Cb']]},
    martin('Martin M1', 44, 146.432), martin('Martin M2', 40, 73.216),
    scottie('Scottie S1', 60, 138.24), scottie('Scottie S2', 56, 88.064),
    pd('PD 50', 93, 320, 256, 0.286), pd('PD 90', 99, 320, 256, 0.532), pd('PD 120', 95, 640, 496, 0.19),
    pd('PD 160', 98, 512, 400, 0.382), pd('PD 180', 96, 640, 496, 0.286), pd('PD 240', 97, 640, 496, 0.382), pd('PD 290', 94, 800, 616, 0.286),
  ];
})();
const lum = f => f <= 1500 ? 0 : f >= 2300 ? 255 : (f - 1500) * 0.31875;
function yuvPx(d, o, Y, Cr, Cb) {
  d[o] = Y + 1.402 * (Cr - 128); d[o + 1] = Y - 0.344136 * (Cb - 128) - 0.714136 * (Cr - 128); d[o + 2] = Y + 1.772 * (Cb - 128); d[o + 3] = 255;
}
class SstvDec {
  constructor(fs, ev) { this.fs = fs; this.ev = ev; this.cap = Math.round(fs * 40); this.f = new Float32Array(this.cap); this.c = new Float64Array(this.cap + 1); this.n = 0; this.st = 'vis'; this.scan = 0; }
  ms(x) { return x * this.fs / 1000; }
  avg(a, b) { a = Math.max(0, Math.floor(a)); b = Math.min(this.n, Math.floor(b)); if (b <= a) b = Math.min(this.n, a + 1); return b > a ? (this.c[b] - this.c[a]) / (b - a) : 1500; }
  push(arr) {
    if (this.n + arr.length > this.cap) this.grow(arr.length);
    for (let i = 0; i < arr.length; i++) { this.f[this.n] = arr[i]; this.c[this.n + 1] = this.c[this.n] + arr[i]; this.n++; }
    this.work();
  }
  grow(need) {
    if (this.st === 'vis') { // відкидаємо старе, лишаємо 2 с
      const keep = Math.min(this.n, Math.round(this.fs * 2)), cut = this.n - keep;
      this.f.copyWithin(0, cut, this.n); const base = this.c[cut]; for (let i = 0; i <= keep; i++) this.c[i] = this.c[cut + i] - base;
      this.n = keep; this.scan = Math.max(0, this.scan - cut);
      if (this.n + need <= this.cap) return;
    }
    const cap = Math.max(this.cap * 2, this.n + need + 1), f = new Float32Array(cap), c = new Float64Array(cap + 1);
    f.set(this.f.subarray(0, this.n)); c.set(this.c.subarray(0, this.n + 1)); this.f = f; this.c = c; this.cap = cap;
  }
  work() {
    if (this.st === 'vis') {
      const step = Math.max(1, Math.round(this.ms(1)));
      if (this.scan < this.ms(260)) this.scan = Math.round(this.ms(260));
      while (this.scan + this.ms(305) < this.n) { if (this.vis(this.scan)) break; this.scan += step; }
    }
    if (this.st === 'img') this.lines();
  }
  vis(p) {
    const a = (x, y) => this.avg(p + this.ms(x), p + this.ms(y)), near = (v, f, t) => Math.abs(v - f) < t;
    if (!near(a(-250, -20), 1900, 60) || !near(a(4, 26), 1200, 70) || !near(a(274, 296), 1200, 70)) return false;
    let code = 0, ones = 0;
    for (let i = 0; i < 8; i++) { const v = a(35 + 30 * i, 55 + 30 * i); if (!near(v, 1200, 190)) return false; if (v < 1200) { if (i < 7) code |= 1 << i; ones++; } }
    if (ones % 2) return false;
    const mode = SSTV_MODES.find(m => m.vis === code);
    let q = p - Math.round(this.ms(10)); while (q < p + this.ms(10) && this.avg(q, q + this.ms(1)) > 1550) q++;
    if (!mode) { this.ev('unknown', code); this.scan = q + Math.round(this.ms(300)); return true; }
    this.start(mode, q + this.ms(300)); return true;
  }
  start(mode, at) {
    this.m = mode; this.t0 = at + this.ms(mode.first); this.drift = 0; this.line = 0; this.st = 'img';
    this.img = new Uint8ClampedArray(mode.w * mode.h * 4); for (let i = 3; i < this.img.length; i += 4) this.img[i] = 255;
    this.cr = new Float32Array(mode.w).fill(128); this.cb = new Float32Array(mode.w).fill(128);
    this.ev('start', mode);
  }
  findSync(E, len) {
    let best = -1e9, bi = -1; const w = this.ms(4), sl = this.ms(Math.min(len, 5)), pre = this.ms(1.5);
    for (let c = Math.round(E - w); c <= E + w; c++) { const lo = this.avg(c, c + sl); if (lo > 1380) continue; const s = this.avg(c - pre, c) - lo; if (s > best) { best = s; bi = c; } }
    return best > 230 ? bi : -1;
  }
  lines() {
    const m = this.m, L = this.ms(m.len);
    while (this.line < m.h / m.rows) {
      const k = this.line, E0 = this.t0 + k * L + this.drift;
      if (E0 + L + this.ms(6) > this.n) return;
      const Es = E0 + this.ms(m.sync), c = this.findSync(Es, m.syncLen);
      if (c >= 0) { const e = c - Es; if (Math.abs(e) < this.ms(4)) this.drift += e * (k < 3 ? 0.8 : 0.4); }
      this.draw(k, this.t0 + k * L + this.drift);
      this.line++;
    }
    this.st = 'vis'; this.scan = Math.round(this.t0 + this.line * L + this.drift); this.ev('done', m);
  }
  chan(E, [at, dur], w) {
    const o = new Float32Array(w), px = dur / w;
    for (let x = 0; x < w; x++) o[x] = lum(this.avg(E + this.ms(at + x * px), E + this.ms(at + (x + 1) * px)));
    return o;
  }
  draw(k, E) {
    const m = this.m, w = m.w, d = this.img, ch = {};
    m.ch.forEach(c => ch[c[2]] = this.chan(E, c, w));
    const row = (y, f) => { if (y >= m.h) return; for (let x = 0; x < w; x++) f(x, (y * w + x) * 4); };
    if (m.kind === 'rgb') row(k, (x, o) => { d[o] = ch.R[x]; d[o + 1] = ch.G[x]; d[o + 2] = ch.B[x]; });
    else if (m.kind === 'pd') { row(2 * k, (x, o) => yuvPx(d, o, ch.Y0[x], ch.Cr[x], ch.Cb[x])); row(2 * k + 1, (x, o) => yuvPx(d, o, ch.Y1[x], ch.Cr[x], ch.Cb[x])); }
    else if (m.kind === 'yuv') row(k, (x, o) => yuvPx(d, o, ch.Y[x], ch.Cr[x], ch.Cb[x]));
    else { // Robot 36: парні рядки несуть R-Y, непарні B-Y
      if (k % 2 === 0) { this.cr = ch.C; this.py = ch.Y; row(k, (x, o) => yuvPx(d, o, ch.Y[x], this.cr[x], this.cb[x])); }
      else { this.cb = ch.C; row(k - 1, (x, o) => yuvPx(d, o, this.py[x], this.cr[x], this.cb[x])); row(k, (x, o) => yuvPx(d, o, ch.Y[x], this.cr[x], this.cb[x])); }
    }
    this.ev('line', k);
  }
}
const SSTV = {fm: null, dec: null, sr: 0, buf: [], lvl: 0, msg: 'Очікую сигнал (VIS-код на початку картинки)…', gallery: [], dirty: false};
function sstvFeed(x, sr) {
  if (!SSTV.fm || SSTV.sr !== sr) { SSTV.sr = sr; SSTV.fm = new FmDemod(sr); SSTV.dec = new SstvDec(SSTV.fm.fs, sstvEv); }
  const out = []; SSTV.fm.push(x, out); SSTV.dec.push(out); SSTV.lvl = rms(x); sstvUi();
}
function sstvEv(t, a) {
  const d = SSTV.dec;
  if (t === 'start') { SSTV.msg = `Приймаю: ${a.name}, ${a.w}×${a.h}`; SSTV.cur = {mode: a, t: Date.now()}; SSTV.newImg = true; }
  if (t === 'line') { SSTV.msg = `Приймаю: ${d.m.name} — ${Math.round((a + 1) / (d.m.h / d.m.rows) * 100)}%`; }
  if (t === 'done') { SSTV.msg = `Прийнято: ${a.name}. Очікую наступну картинку…`; SSTV.gallery.unshift({mode: a.name, t: Date.now(), url: sstvUrl()}); SSTV.gallery.length = Math.min(SSTV.gallery.length, 12); SSTV.done = true; }
  if (t === 'unknown') SSTV.msg = `Невідомий режим (VIS ${a}), спробуйте «Почати вручну»`;
  SSTV.dirty = true;
}
function sstvUrl() { const d = SSTV.dec, m = d.m, cv = document.createElement('canvas'); cv.width = m.w; cv.height = m.h; cv.getContext('2d').putImageData(new ImageData(d.img, m.w, m.h), 0, 0); return cv.toDataURL('image/png'); }
let sstvUiT = 0;
function sstvUi(force) {
  if (!force && Date.now() - sstvUiT < 300) return; sstvUiT = Date.now();
  const l = $('#slv'); if (l) l.innerHTML = lvlHtml(SSTV.lvl);
  const s = $('#sst'); if (s) s.textContent = SSTV.msg;
  const cv = $('#scv'), d = SSTV.dec;
  if (cv && d && d.img && d.m) { if (cv.width !== d.m.w || cv.height !== d.m.h) { cv.width = d.m.w; cv.height = d.m.h; } cv.getContext('2d').putImageData(new ImageData(d.img, d.m.w, d.m.h), 0, 0); cv.style.display = ''; }
  if (SSTV.done && $('#sgal')) { SSTV.done = false; $('#sgal').innerHTML = sstvGal(); bindGal(); }
}
function sstvGal() {
  return SSTV.gallery.map((g, i) => `<div style="display:inline-block;width:48%;margin:1%;vertical-align:top"><img src="${g.url}" style="width:100%;border-radius:6px"><div class="muted" style="font-size:12px">${g.mode} · ${hm(g.t)} <button class="chip" data-sg="${i}">⤴</button></div></div>`).join('');
}
function bindGal() {
  document.querySelectorAll('[data-sg]').forEach(b => b.onclick = () => { const g = SSTV.gallery[+b.dataset.sg], name = 'sstv-' + new Date(g.t).toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.png';
    if (window.Android && Android.shareFile) Android.shareFile(name, g.url); else { const a = document.createElement('a'); a.href = g.url; a.download = name; a.click(); } });
}
function renderSstv(m) {
  const on = micOwner === 'sstv', sel = localStorage.sstvMode || 'PD 120';
  m.innerHTML = moreTabs() + `<div class="form"><div class="note">Приймач картинок SSTV. МКС під час подій ARISS передає на <b>145.800</b> МГц FM (PD 120 / PD 180). Широка смуга, шумодав вимкнений, гучність середня; телефон біля динаміка або кабель. Режим визначається автоматично.</div>
  <div class="row" style="padding:0"><button class="btn ${on ? '' : 'pri'}" id="son">${on ? '■ Зупинити' : '▶ Слухати мікрофон'}</button><button class="btn" id="sfile">📂 Аудіофайл</button></div>
  <button class="btn" id="sch">📻 145.800 МГц у рацію</button>
  <label>Рівень звуку</label><div id="slv">${lvlHtml(on ? SSTV.lvl : 0)}</div>
  <div id="sst" class="muted" style="margin:6px 0">${SSTV.msg}</div>
  <canvas id="scv" width="320" height="256" style="width:100%;background:#000;border-radius:8px;image-rendering:auto;display:${SSTV.dec && SSTV.dec.m ? '' : 'none'}"></canvas>
  <details class="sec"><summary>Почати вручну (якщо початок пропущено)</summary><div style="display:flex;gap:8px;margin-top:8px"><select id="smode">${SSTV_MODES.map(x => `<option ${x.name === sel ? 'selected' : ''}>${x.name}</option>`).join('')}</select><button class="btn" id="sforce">Почати зараз</button></div></details>
  <div id="sgal">${sstvGal()}</div></div>`;
  $('#son').onclick = async () => { if (on) micStop(); else await micStart('sstv', sstvFeed); render(); };
  $('#sfile').onclick = () => { micStop(); SSTV.fm = null; feedFile(sstvFeed, () => { sstvUi(true); if (!SSTV.gallery.length) alert('Картинку SSTV у файлі не знайдено'); }); };
  $('#sch').onclick = () => addChannels([{name: 'ISS SSTV', rx: 145.8}]);
  $('#smode').onchange = e => localStorage.sstvMode = e.target.value;
  $('#sforce').onclick = () => { if (!SSTV.dec) return alert('Спершу увімкніть прослуховування'); SSTV.dec.start(SSTV_MODES.find(x => x.name === $('#smode').value), SSTV.dec.n); sstvUi(true); };
  bindGal(); sstvUi(true);
}

// ---------- Підключення ----------
(function () {
  const g = MENU.find(x => x[0] === 'Ефір'); if (g) g[1].push(['sstv', '🖼', 'SSTV-картинки'], ['aprs', '📍', 'APRS-приймач']);
  if (typeof DESC === 'object') { DESC.sstv = 'прийом картинок, МКС'; DESC.aprs = 'пакети й станції на карті'; }
  if (typeof CHANGES === 'object') CHANGES['4.0'] = ['Прошивка UV-K10 / K10 Pro з файлу .bin (протокол f0c/uv-k10-pro-flasher)', 'Захист: прошивку для K10 не можна залити в K1/K5 і навпаки']; CHANGES['3.3'] = ['Рація: підтримка UV-K5(8) і UV-K10 Pro, підключення напряму через USB-C', 'Якщо рацію не видно — застосунок підкаже причину й покаже код пристрою'];
  CHANGES['3.2'] = ['Меню → SSTV-картинки: прийом SSTV з мікрофона або аудіофайлу (Robot, Martin, Scottie, PD — як з МКС)',
    'Меню → APRS-приймач: декодер AFSK 1200, станції з координатами — на карті'];
})();
window.addEventListener('DOMContentLoaded', () => {
  const _rm = renderMore;
  renderMore = function (m) {
    if (msub === 'sstv') { $('#title').textContent = 'SSTV-картинки'; return renderSstv(m); }
    if (msub === 'aprs') { $('#title').textContent = 'APRS-приймач'; return renderAprs(m); }
    _rm(m);
  };
  const _r = render;
  render = function () {
    _r();
    try {
      const here = tab === 'more' && (msub === 'sstv' || msub === 'aprs');
      if (micOwner && !here && !(micOwner === 'aprs' && tab === 'map')) micStop();
      if (tab === 'map' && !detail) setTimeout(aprsMap, 50);
    } catch (e) { console.error(e); }
  };
});

// ---------- Діагностика USB ----------
window.addEventListener('DOMContentLoaded', () => {
  const _r = render;
  render = function () {
    _r();
    try {
      if (tab === 'radio' && $('#rr') && !$('#rusb')) {
        $('#rr').closest('.row').insertAdjacentHTML('afterend', '<div class="row"><button class="btn" id="rusb">🔌 Перевірити USB</button></div><div id="rusbo"></div>');
        $('#rusb').onclick = () => {
          const t = window.Android && Android.usbInfo ? Android.usbInfo() : 'Працює лише в застосунку на телефоні';
          const none = /Пристроїв USB: 0/.test(t);
          $('#rusbo').innerHTML = `<div class="box mono" style="white-space:pre-wrap;font-size:13px">${esc(t)}</div><div class="note">${none
            ? 'Телефон не бачить жодного USB-пристрою. Причина не в застосунку: перевірте OTG-перехідник, увімкніть OTG у налаштуваннях телефона, спробуйте інший кабель (багато кабелів USB-C лише заряджають). На UV-K5(8) роз\'єм USB-C лише для зарядки — потрібен кабель для програмування (Kenwood, 2 штекери).'
            : 'Зробіть знімок екрана й надішліть розробнику.'}</div>`;
        };
      }
    } catch (e) { console.error(e); }
  };
});

// ---------- Прошивка рації з файлу .bin ----------
// Офіційний _publish.bin для UV-K10: CRC-16/XMODEM в кінці, XOR 128-байтовим ключем, 16 байт версії на 0x2000 (за f0c/uv-k10-pro-flasher).
const K10KEY = '4722c0525d574894b16060db6fe34c7cd84ad68b30ec25e04cd9007fbfe35405e93a976bb06e0cfbb11ae2c9c15647e9baf142b6675f0f96f7c93c841b26e14e3b6f66e6a06ab0bfc6a5703aba189e271a535b71b1941e18f2d6810222fd5a2891dbba5d64c6fe86839c501c730311d6af30f42c77b27dbb3f29285722d6928b'.match(/../g).map(h => parseInt(h, 16));
function k10Unpack(u) {
  if (u.length <= 0x2012 || u.length > 140 * 1024) return null;
  const n = u.length - 2; let c = 0;
  for (let i = 0; i < n; i++) { c ^= u[i] << 8; for (let k = 0; k < 8; k++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; }
  if (c !== (u[n] | u[n + 1] << 8)) return null;
  const d = new Uint8Array(n); for (let i = 0; i < n; i++) d[i] = u[i] ^ K10KEY[i & 127];
  let ver = ''; for (let i = 0x2000; i < 0x2010 && d[i]; i++) ver += String.fromCharCode(d[i]);
  const img = new Uint8Array(n - 16); img.set(d.subarray(0, 0x2000), 0); img.set(d.subarray(0x2010), 0x2000);
  const w = o => (img[o] | img[o + 1] << 8 | img[o + 2] << 16 | img[o + 3] << 24) >>> 0;
  const k5 = (w(4) & 1) && w(4) >= 0xC0 && w(4) < 0xF000 && img.length <= 0xF000; // UV-K5 / K5(8) / K6: адреси від нуля, до 60 КБ
  if ((w(0) >>> 24) !== 0x20 || !k5 && (w(4) < 0x08002000 || w(4) >= 0x08020000)) return null;
  return {img, ver, k5};
}
function fwCheck(u) {
  // Незашифрована прошивка Cortex-M починається з таблиці векторів: стек 0x20xxxxxx, адреса старту — непарна, у флеші.
  const w = o => (u[o] | u[o + 1] << 8 | u[o + 2] << 16 | u[o + 3] << 24) >>> 0;
  if (u.length < 4096) return 'Файл замалий для прошивки.';
  if (u.length > 120 * 1024) return 'Файл завеликий (більше 120 КБ) — це не прошивка рації.';
  const sp = w(0), rs = w(4);
  if ((sp >>> 24) !== 0x20 || !(rs & 1) || rs > 0x08100000 || (rs >>> 24 !== 0 && rs >>> 24 !== 8))
    return 'Це не схоже на незашифровану прошивку. Можливо, файл зашифрований (офіційний «packed»). Візьміть незашифрований .bin (зазвичай без слова «packed» у назві).';
  return '';
}
function renderFw(m) {
  m.innerHTML = moreTabs() + `<div class="form"><div class="note" style="border-left:3px solid #F25F5C"><b>Увага: прошивка замінює програму рації.</b> Неправильний файл або обрив кабелю під час запису можуть залишити рацію без прошивки. Відновити її тоді можна повторною прошивкою (завантажувач не перезаписується). Налаштування й канали зазвичай зберігаються, але зробіть копію: «Рація» → «Зчитати з рації».</div>
  <div class="box"><b>Підтримується</b><div class="muted" style="margin-top:4px">• UV-K1, UV-K5 V3 — завантажувач 7.x, файл до 120 КБ<br>• UV-K5, UV-K5(8), UV-K6 — завантажувач 2.x–5.x, файл до 60 КБ<br>• UV-K10 / K10 Pro — «сирий» .bin для K10 (напр. f4hwn.k10.bin) або офіційний <b>_publish.bin</b> — розпакується автоматично, до 120 КБ; підключення USB-C. Калібрування не зачіпається, але спершу збережіть його<br>• Невідомі завантажувачі — застосунок зупиниться, нічого не записавши</div></div>
  <div class="box"><b>Як прошити</b><div class="muted" style="margin-top:4px">1. Виберіть файл .bin саме для вашої моделі.<br>2. Вимкніть рацію, підключіть кабель.<br>3. Затисніть <b>PTT</b> і ввімкніть рацію — екран темний, світиться ліхтарик (режим прошивки). Відпустіть PTT.<br>4. Натисніть «Прошити». Не від'єднуйте кабель до слова «Готово».</div></div>
  <button class="btn" id="fwf">📂 Вибрати файл .bin</button><div id="fwi" class="muted" style="margin:6px 0">${window._fw ? `Файл: <b>${esc(_fw.name)}</b>, ${(_fw.b.length / 1024).toFixed(1)} КБ` : 'Файл не вибрано'}</div>
  <button class="btn pri" id="fwgo" ${window._fw ? '' : 'disabled'}>⚡ Прошити</button>
  <div class="box mono" id="rlog" style="font-size:13px;white-space:pre-wrap">${esc(rlog.join('\n')) || 'Журнал порожній'}</div></div>`;
  $('#fwf').onclick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.bin,application/octet-stream,*/*';
    i.onchange = () => { const f = i.files[0]; if (!f) return; const r = new FileReader();
      r.onload = () => { let u = new Uint8Array(r.result), nm = f.name; const pk = fwCheck(u) ? k10Unpack(u) : null;
        if (pk) { u = pk.img; nm = f.name + ' → розпаковано (' + (pk.k5 ? 'K5 ' : 'K10 ') + (pk.ver || '?') + ')'; }
        const e = fwCheck(u); if (e) { window._fw = null; render(); return alert(e); } window._fw = {name: nm, b: u}; render(); };
      r.readAsArrayBuffer(f); };
    i.click(); };
  $('#fwgo').onclick = () => {
    if (!window._fw) return; if (!window.Android || !Android.flashFirmware) return alert('Працює лише в застосунку на телефоні');
    if (!confirm(`Прошити рацію файлом ${_fw.name}?\n\nПереконайтеся, що файл саме для вашої моделі, а рація в режимі прошивки (ввімкнена з натиснутим PTT).`)) return;
    let s = ''; for (let j = 0; j < _fw.b.length; j += 8192) s += String.fromCharCode.apply(null, _fw.b.subarray(j, j + 8192));
    rlog = []; Android.flashFirmware(btoa(s));
  };
}
(function () {
  const g = MENU.find(x => x[0] === 'Рація'); if (g) g[1].push(['fw', '⚡', 'Прошивка рації']);
  if (typeof DESC === 'object') DESC.fw = 'залити .bin у K1, K5(8)';
  if (typeof CHANGES === 'object') CHANGES['3.9'] = ['Меню → Прошивка рації: заливання прошивки з файлу .bin у UV-K1 / K5 V3 та UV-K5 / K5(8) / K6', 'Копії рації: «Лише канали» — перенести канали в іншу рацію', 'Запис каналів для прошивки autumn rain'];
})();
window.addEventListener('DOMContentLoaded', () => {
  const _rm = renderMore;
  renderMore = function (m) { if (msub === 'fw') { $('#title').textContent = 'Прошивка рації'; return renderFw(m); } _rm(m); };
  const _msg = radioMsg;
  radioMsg = function (t, done) { if (/^Прошивка… /.test(t) && /^Прошивка… /.test(rlog[rlog.length - 1] || '')) rlog.pop(); _msg(t, done); };
});

// ===== v4.0: аварійні частоти з підписами — експорт і запис у рацію =====
(function () {
  const NM = {'145.500':'CALL 2M','433.500':'CALL 70CM','27.065':'CB9 SOS','27.135':'CB15 TRASA','446.00625':'PMR1','446.09375':'PMR8 SOS','433.075':'LPD1','121.5':'AIR SOS','243.0':'MIL SOS','156.800':'MAR CH16'};
  function emergList() {
    const out = [];
    Object.entries(EMERG).forEach(([grp, l]) => l.forEach(e => {
      if (/кГц/.test(e[0]) || e[2] === 'DSC' || e[2] === 'Маяк') return;
      const f = +e[0]; if (!(f > 0)) return;
      const ham = grp === 'Аматорські', pmr = /PMR|LPD/.test(e[1]);
      out.push({name: (NM[e[0]] || (f < 30 ? 'HF ' + e[0] : e[0])).slice(0, 10), rx: f, off: 0, tone: '',
        mode: ['AM', 'USB', 'LSB'].includes(e[2]) ? e[2] : pmr ? 'NFM' : 'FM', am: e[2] === 'AM', narrow: pmr,
        power: pmr ? 0 : 2, txoff: !ham && !pmr, note: grp + ': ' + e[1]});
    }));
    return out;
  }
  function emergCsv() {
    const h = 'Location,Name,Frequency,Duplex,Offset,Tone,rToneFreq,cToneFreq,DtcsCode,DtcsPolarity,Mode,TStep,Skip,Comment,URCALL,RPT1CALL,RPT2CALL';
    return h + '\n' + emergList().map((c, i) => [i, c.name, c.rx.toFixed(6), c.txoff ? 'off' : '', '0.000000', '', 88.5, 88.5, '023', 'NN', c.mode, c.rx < 30 ? '1.00' : c.narrow ? '6.25' : '12.50', '', c.note.replace(/,/g, ';'), '', '', ''].join(',')).join('\n');
  }
  window.emergCsv = emergCsv; window.emergList = emergList;
  window.addEventListener('DOMContentLoaded', () => {
    if (typeof render !== 'function') return;
    const r0 = render;
    render = function () {
      const res = r0.apply(this, arguments);
      const b = document.getElementById('exE');
      if (b && !document.getElementById('emR')) {
        b.textContent = '📤 Експорт CSV';
        b.onclick = () => shareTxt('emergency_UR.csv', emergCsv());
        const r = document.createElement('button'); r.className = 'btn pri'; r.id = 'emR'; r.textContent = '📻 Записати в рацію';
        r.onclick = () => { const l = emergList().filter(c => c.rx >= 18 && c.rx <= 1300 && !/SB/.test(c.mode));
          if (confirm('Додати в рацію ' + l.length + ' аварійних каналів з підписами (' + l.map(c => c.name).join(', ') + ')?\nНеаматорські — лише прийом (TX вимкнено), PMR/LPD — мала потужність. КХ (SSB) рація не приймає — пропущено.')) addChannels(l); };
        b.parentNode.insertBefore(r, b.nextSibling);
      }
      return res;
    };
  });
  if (typeof CHANGES === 'object') { CHANGES['4.2'] = ['UV-K10: прийом офіційних _publish.bin (розпаковуються автоматично)', 'Рація → Налаштування рації: кнопки, шумоподавлення, підсвітка, VOX, мова тощо — усе українською']; CHANGES['4.1'] = ['SOS: аварійні частоти з підписами (CALL 2M, PMR8 SOS, MAR CH16…) — експорт CSV і «Записати в рацію», як репітери; неаматорські лише на прийом']; }
})();

// ===== v4.2: налаштування рації (0x0E70…0x0EFF, розмітка як у CHIRP uvk5) =====
(function () {
  const ON = ['Вимк', 'Увімк'];
  const KEYS = ['Нічого', 'Ліхтарик', 'Потужність', 'Монітор', 'Сканування', 'VOX', 'Тривога', 'FM-радіо', 'Тон 1750 Гц'];
  const range = (a, b, f) => Array.from({length: b - a + 1}, (_, i) => [a + i, f ? f(a + i) : String(a + i)]);
  const L = a => a.map((t, i) => [i, t]);
  // [зміщення від 0x0E70, назва, варіанти [[значення, текст]...]]
  const F = [
    ['Кнопки', null],
    [0x21, 'Бічна 1 — коротко', L(KEYS)], [0x22, 'Бічна 1 — довго', L(KEYS)],
    [0x23, 'Бічна 2 — коротко', L(KEYS)], [0x24, 'Бічна 2 — довго', L(KEYS)],
    ['Прийом і передача', null],
    [0x01, 'Шумоподавлення', range(0, 9)],
    [0x02, 'Обмеження передачі', range(1, 10, v => v + ' хв')],
    [0x05, 'VOX', L(ON)], [0x06, 'Чутливість VOX', range(0, 9, v => 'Рівень ' + (v + 1))],
    [0x07, 'Чутливість мікрофона', range(0, 4, v => String(v))],
    [0x0C, 'Подвійний прийом', L(['Вимк', 'Смуга A', 'Смуга B'])],
    [0x0A, 'Крос-бенд прийом/передача', L(['Вимк', 'Смуга A', 'Смуга B'])],
    [0x0E, 'Придушення хвостового тону', L(ON)],
    [0x3A, 'Хвіст ретранслятора', L(['Вимк'].concat(range(1, 9, v => v * 100 + ' мс').map(x => x[1])))],
    [0x39, 'Сигнал кінця передачі', L(['Вимк', 'ROGER', 'MDC'])],
    [0x25, 'Відновлення сканування', L(['Через 5 с (TO)', 'Після зникнення сигналу (CO)', 'Зупинка на сигналі (SE)'])],
    [0x03, 'Автосканування NOAA', L(ON)],
    [0x00, 'Канал виклику однією кнопкою', range(0, 199, v => 'Канал ' + (v + 1))],
    [0x38, 'Режим тривоги', L(['На місці (SITE)', 'Тоном в ефір (TONE)'])],
    ['Екран і звук', null],
    [0x0D, 'Підсвітка', L(['Вимк', '1 с', '2 с', '3 с', '4 с', '5 с'])],
    [0x09, 'Показ каналу', L(['Частота', 'Номер каналу', 'Назва каналу'])],
    [0x27, 'Екран при ввімкненні', L(['Весь екран', 'Вітальний напис', 'Напруга'])],
    [0x20, 'Звук клавіш', L(ON)],
    [0x30, 'Голосові підказки', L(['Вимк', 'Китайська', 'Англійська'])],
    [0x31, 'Мова меню', L(['Китайська', 'Англійська'])],
    ['Живлення і блокування', null],
    [0x0B, 'Енергозбереження', L(['Вимк', '1:1', '1:2', '1:3', '1:4'])],
    [0x26, 'Автоблокування клавіатури', L(ON)],
    [0x0F, 'Режим VFO дозволено', L(ON)]
  ];
  window.__rsetF = F;
  window.radioSettings = function (b64) {
    const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    window._rset = u; window._rset0 = u.slice(); render();
  };
  function logo(u, o) { let t = ''; for (let i = 0; i < 16 && u[o + i] && u[o + i] !== 0xff; i++) t += String.fromCharCode(u[o + i]); return t; }
  function renderSet(m) {
    const u = window._rset;
    let h = moreTabs() + `<div class="form"><div class="note">Загальні налаштування рації UV-K1 / K5 (як у програмі CPS). Спершу зчитайте їх, змініть і запишіть. Канали не змінюються.</div>
      <button class="btn" id="srd">📥 Зчитати з рації</button>`;
    if (u) {
      F.forEach(f => {
        if (!f[2]) { h += `<h3 style="margin:14px 0 4px">${f[0]}</h3>`; return; }
        const v = u[f[0]], known = f[2].some(o => o[0] === v);
        h += `<label class="muted" style="display:block;margin-top:6px">${f[1]}</label><select data-so="${f[0]}">${known ? '' : `<option value="${v}" selected>Невідоме значення (${v})</option>`}${f[2].map(o => `<option value="${o[0]}" ${o[0] === v ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`;
      });
      h += `<h3 style="margin:14px 0 4px">Вітальний напис</h3>
        <label class="muted">Рядок 1 (латиниця, до 16)</label><input id="sl1" maxlength="16" value="${esc(logo(u, 0x40))}">
        <label class="muted">Рядок 2</label><input id="sl2" maxlength="16" value="${esc(logo(u, 0x50))}">
        <button class="btn pri" id="swr" style="margin-top:12px">📤 Записати в рацію</button>`;
    }
    h += `<div class="box mono" id="rlog" style="font-size:13px;white-space:pre-wrap">${esc(rlog.join('\n')) || 'Журнал порожній'}</div></div>`;
    m.innerHTML = h;
    $('#srd').onclick = () => { if (!window.Android || !Android.settingsRead) return alert('Працює лише в застосунку на телефоні'); rlog = []; Android.settingsRead(); };
    if (!u) return;
    m.querySelectorAll('[data-so]').forEach(e => e.onchange = () => { u[+e.dataset.so] = +e.value; });
    const setLogo = (id, o) => { const t = $(id).value.replace(/[^ -~]/g, '').slice(0, 16); for (let i = 0; i < 16; i++) u[o + i] = i < t.length ? t.charCodeAt(i) : 0; };
    $('#swr').onclick = () => {
      setLogo('#sl1', 0x40); setLogo('#sl2', 0x50);
      const ch = []; F.forEach(f => { if (f[2] && u[f[0]] !== _rset0[f[0]]) ch.push(f[1] + ': ' + ((f[2].find(o => o[0] === u[f[0]]) || [0, u[f[0]]])[1])); });
      if (logo(u, 0x40) !== logo(_rset0, 0x40) || logo(u, 0x50) !== logo(_rset0, 0x50)) ch.push('Вітальний напис');
      if (!ch.length) return alert('Нічого не змінено.');
      if (!confirm('Записати в рацію?\n\n' + ch.join('\n'))) return;
      let s = ''; u.forEach(b => s += String.fromCharCode(b)); rlog = []; Android.settingsWrite(btoa(s)); _rset0 = u.slice();
    };
  }
  const g = MENU.find(x => x[0] === 'Рація'); if (g) g[1].push(['rset', '⚙️', 'Налаштування рації']);
  if (typeof DESC === 'object') DESC.rset = 'кнопки, шумодав, підсвітка';
  window.addEventListener('DOMContentLoaded', () => {
    const _rm = renderMore;
    renderMore = function (m) { if (msub === 'rset') { $('#title').textContent = 'Налаштування рації'; return renderSet(m); } _rm(m); };
  });
})();
if (typeof CHANGES === 'object') CHANGES['4.3'] = ['Канал: усі поля як у CPS — частота передачі, субтон на прийом, крок, скремблер, PTT ID, заборона на зайнятому, реверс, DTMF', 'Потужність показано у ватах (приблизно)'];
