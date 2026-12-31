// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── APRS-передача звуком, запис ефіру за сигналом, «папуга», маяк, інші супутники
(function () {
  const LAW = '<p class="muted">Передавати можна лише з чинним дозволом, на дозволених частотах і з урахуванням обмежень воєнного стану. Перед передачею послухайте, чи вільний канал.</p>';
  const keep = v => { if (window.Android && Android.keepOn) Android.keepOn(v); };
  let ac = null; const audio = () => { if (!ac || ac.state === 'closed') ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; };
  let cur = null;
  const play = (x, sr) => new Promise(ok => { const c = audio(), b = c.createBuffer(1, x.length, sr); b.copyToChannel(x, 0); const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.onended = () => { if (cur === s) cur = null; ok(); }; cur = s; s.start(); });
  const hush = () => { if (cur) try { cur.stop(); } catch (e) {} };

  // ---------- AX.25 / AFSK ----------
  function ax25(src, dst, path, info) {
    const o = [], call = (c, last, h) => { const m = /^([A-Z0-9]{1,6})(?:-(\d{1,2}))?$/.exec(c); if (!m || +(m[2] || 0) > 15) throw new Error('Неправильний позивний: ' + c); for (let i = 0; i < 6; i++) o.push((m[1].charCodeAt(i) || 32) << 1); o.push(0x60 | h | (+(m[2] || 0)) << 1 | (last ? 1 : 0)); };
    call(dst, false, 0x80); call(src, !path.length, 0); path.forEach((p, i) => call(p, i === path.length - 1, 0));
    o.push(3, 0xf0, ...new TextEncoder().encode(info)); const c = crc16x25(o, o.length); o.push(c & 255, c >> 8); return o;
  }
  /** Звук пакета: прапорці (TXDELAY), біти зі вставкою нулів, NRZI, тони 1200/2200 Гц без стрибків фази. */
  function afsk(fr, delay, sr = 48000) {
    const bits = [], fl = n => { while (n--) for (let i = 0; i < 8; i++) bits.push(0x7e >> i & 1); }; fl(Math.max(8, Math.round(delay * 150)));
    let ones = 0; for (const b of fr) for (let i = 0; i < 8; i++) { const v = b >> i & 1; bits.push(v); if (v) { if (++ones === 5) { bits.push(0); ones = 0; } } else ones = 0; } fl(4);
    const x = new Float32Array(Math.ceil(bits.length * sr / 1200)); let ph = 0, tone = 1200, i = 0; bits.forEach((b, k) => { if (!b) tone = tone === 1200 ? 2200 : 1200; for (const e = Math.round((k + 1) * sr / 1200); i < e && i < x.length; i++) { ph += 2 * Math.PI * tone / sr; x[i] = .7 * Math.sin(ph); } }); return x;
  }
  const aLat = (v, p, n, w) => { const a = Math.abs(v), t = Math.round(a * 6000), d = Math.floor(t / 6000), m = (t - d * 6000) / 100; return String(d).padStart(w, '0') + m.toFixed(2).padStart(5, '0') + (v < 0 ? n : p); };
  const posInfo = (la, lo, sym, c) => `!${aLat(la, 'N', 'S', 2)}${sym[0]}${aLat(lo, 'E', 'W', 3)}${sym[1]}${c}`;
  window.__tx = {ax25, afsk, posInfo};
  let atT = null, atL = JSON.parse(localStorage.aprsTx || 'null') || {ssid: 7, sym: '/[', path: 0, net: 0, d: .5, c: '', every: 0};
  const SY = [['/[', '🚶 пішки'], ['/>', '🚗 авто'], ['/-', '🏠 дім'], ['/b', '🚲 велосипед'], ['/;', '⛺ табір'], ['/r', '📡 ретранслятор']];
  const stA = () => { clearInterval(atT); atT = null; keep(false); };
  function renderTx(m) {
    const c = (myCall() || '').toUpperCase().split(/[-/]/)[0], sv = () => { atL = {ssid: +$('#xs').value, sym: $('#xy').value, path: +$('#xp').value, net: $('#xn').checked ? 1 : 0, d: +$('#xd').value, c: $('#xc').value.trim(), every: +$('#xe').value}; localStorage.aprsTx = JSON.stringify(atL); };
    const o = (l, v) => l.map(([k, n]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${n}</option>`).join('');
    m.innerHTML = moreTabs() + `<div class="form"><p class="muted">Телефон відтворює пакет звуком, рація його передає. Увімкніть у рації <b>VOX</b> і піднесіть мікрофон до динаміка телефона, або з'єднайте їх кабелем. Частота <b>144.800 FM</b>. Гучність телефона — 60–80 %.</p>${c ? '' : '<p class="note">Спершу вкажіть позивний: Меню → Налаштування.</p>'}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label>Позивний</label><input value="${esc(c)}" disabled></div><div><label>SSID</label><select id="xs">${o([...Array(16).keys()].map(i => [i, i ? '-' + i + ({7: ' ручна рація', 9: ' авто', 5: ' телефон'}[i] || '') : 'без SSID']), atL.ssid)}</select></div></div>
      <label>Значок</label><select id="xy">${o(SY, atL.sym)}</select><label>Коментар</label><input id="xc" maxlength="43" value="${esc(atL.c)}">
      <label>Ретрансляція радіо</label><select id="xp">${o([[0, 'ні — лише напряму'], [1, 'один ретранслятор (WIDE1-1)'], [2, 'два (WIDE1-1, WIDE2-1)']], atL.path)}</select>
      <label>Пауза перед пакетом (щоб встиг спрацювати VOX)</label><select id="xd">${o([[.3, '0.3 с'], [.5, '0.5 с'], [.8, '0.8 с'], [1.2, '1.2 с']], atL.d)}</select>
      <label style="display:flex;gap:10px;align-items:center;margin-top:10px"><input type="checkbox" id="xn" style="width:22px;height:22px;flex:0 0 auto" ${atL.net ? 'checked' : ''}> Дозволити передавати мої дані в інтернет (aprs.fi)</label><p class="muted">Без галочки в пакет додається NOGATE: шлюзи просять не викладати його в інтернет. Більшість це виконує, але гарантії немає, а в ефірі пакет чують усі.</p>
      <h3>📍 Координати</h3><p class="muted mono">${me.lat.toFixed(5)}, ${me.lon.toFixed(5)}${me.approx ? ' — приблизно, немає GPS' : ''}</p><label>Повторювати</label><select id="xe">${o([[0, 'ні, один раз'], [2, 'кожні 2 хвилини'], [5, 'кожні 5 хвилин'], [10, 'кожні 10 хвилин'], [30, 'кожні 30 хвилин']], atL.every)}</select><button class="btn pri" id="xg" style="margin-top:8px">${atT ? '⏹ Зупинити' : '📡 Передати координати'}</button>
      <h3>✉ Повідомлення</h3><label>Кому (позивний із SSID)</label><input id="xt" autocapitalize="characters" placeholder="UR0ABC-7"><label>Текст, до 67 знаків латиницею</label><input id="xm" maxlength="67"><button class="btn" id="xo" style="margin-top:8px">📡 Передати повідомлення</button>
      <p class="muted">Відповіді видно в «APRS-приймачі».</p>${LAW}</div>`;
    const path = () => [...['WIDE1-1', 'WIDE2-1'].slice(0, atL.path), ...(atL.net ? [] : ['NOGATE'])], src = () => c + (atL.ssid ? '-' + atL.ssid : '');
    const tx = async info => { if (!c) { alert('Спершу вкажіть позивний у налаштуваннях'); return false; } try { await play(afsk(ax25(src(), 'APZRPT', path(), info), atL.d), 48000); return true; } catch (e) { alert(e.message); return false; } };
    const pos = () => { if (me.approx) return Promise.resolve(false); return tx(posInfo(me.lat, me.lon, atL.sym, atL.c)); };
    $('#xg').onclick = async () => { if (atT) { stA(); $('#xg').textContent = '📡 Передати координати'; return; } sv(); if (me.approx) return alert('Немає точних координат GPS: у пакеті було б хибне місце. Увімкніть GPS.'); if (!confirm(`Передати в ефір ваші координати${atL.every ? ' і повторювати кожні ' + atL.every + ' хв' : ''}? Їх почують усі на частоті.`)) return; if (atL.every) { atT = setInterval(pos, atL.every * 60000); keep(true); $('#xg').textContent = '⏹ Зупинити'; } pos(); };
    $('#xo').onclick = () => { sv(); const t = $('#xt').value.trim().toUpperCase(), x = $('#xm').value.trim(); if (!/^[A-Z0-9]{1,6}(-\d{1,2})?$/.test(t)) return alert('Вкажіть позивний отримувача'); if (!x || /[^\x20-\x7a]/.test(x)) return alert('Текст — лише латиниця, цифри й розділові знаки'); tx(`:${t.padEnd(9)}:${x}{${Math.floor(Math.random() * 999) + 1}`); };
  }

  // ---------- запис за сигналом ----------
  let db = null; const DB = () => db || (db = new Promise((ok, no) => { const r = indexedDB.open('ether', 1); r.onupgradeneeded = () => r.result.createObjectStore('rec', {keyPath: 't'}); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
  const st = async (mode, f) => { const d = await DB(); return new Promise((ok, no) => { const t = d.transaction('rec', mode), r = f(t.objectStore('rec')); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }); };
  /** Ділить звук на передачі: поріг, пів секунди до початку, 2 с тиші — кінець. */
  class Vox {
    constructor(sr, th, done) { this.k = Math.max(1, Math.round(sr / 16000)); this.sr = sr / this.k; this.th = th; this.done = done; this.pre = []; this.pl = 0; this.cur = null; this.q = 0; this.a = 0; this.n = 0; this.lvl = 0; this.mute = false; }
    push(x) {
      const o = new Int16Array(Math.floor((x.length + this.n) / this.k)); let w = 0, e = 0;
      for (let i = 0; i < x.length; i++) { this.a += x[i]; e += x[i] * x[i]; if (++this.n === this.k) { o[w++] = Math.max(-1, Math.min(1, this.a / this.k)) * 32767; this.a = this.n = 0; } }
      this.lvl = Math.sqrt(e / x.length); const dt = x.length / this.sr / this.k; if (this.mute) { this.pre = []; this.pl = 0; return; }
      const b = o.subarray(0, w); if (this.cur) { this.cur.push(b); this.len += w; this.q = this.lvl > this.th ? 0 : this.q + dt; if (this.lvl > this.th) this.on += dt; if (this.q > 2 || this.len > this.sr * 600) this.end(); return; }
      this.pre.push(b); this.pl += w; while (this.pl - this.pre[0].length > this.sr * .5) this.pl -= this.pre.shift().length;
      if (this.lvl > this.th) { this.cur = this.pre; this.len = this.pl; this.pre = []; this.pl = 0; this.q = 0; this.on = dt; this.t = Date.now(); }
    }
    end() { if (!this.cur) return; const c = this.cur, o = new Int16Array(this.len); let p = 0; c.forEach(b => { o.set(b, p); p += b.length; }); this.cur = null; if (this.on > .25) this.done(o.subarray(0, Math.max(1, o.length - Math.round(Math.max(0, this.q - .4) * this.sr))), this.sr, this.t); }
  }
  window.__tx.Vox = Vox;
  function wav(x, sr) { const b = new ArrayBuffer(44 + x.length * 2), d = new DataView(b), s = (o, t) => [...t].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); d.setUint32(4, 36 + x.length * 2, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, x.length * 2, true); new Int16Array(b, 44).set(x); return new Blob([b], {type: 'audio/wav'}); }
  let vx = null, par = false, url = null, busy = false;
  const recOff = () => { if (vx) { vx.end(); vx = null; } if (micOwner === 'rec') micStop(); keep(false); };
  async function saved(x, sr, t) {
    const r = {t, f: localStorage.recF || '', d: +(x.length / sr).toFixed(1), w: wav(x, sr)};
    try { await st('readwrite', s => s.put(r)); const all = await st('readonly', s => s.getAllKeys()); if (all.length > 500) for (const k of all.slice(0, all.length - 500)) await st('readwrite', s => s.delete(k)); } catch (e) { alert('Не вдалося зберегти запис: ' + e.message); recOff(); }
    list();
    if (par && vx && !busy) { busy = true; const v = vx; v.mute = true; const F = new Float32Array(x.length + sr * .4 | 0); for (let i = 0; i < sr * .3; i++) F[i] = .4 * Math.sin(i * 2 * Math.PI * 800 / sr); for (let i = 0; i < x.length; i++) F[i + (sr * .4 | 0)] = x[i] / 32768; await new Promise(q => setTimeout(q, 500)); if (par && vx) await play(F, sr); setTimeout(() => { v.mute = false; busy = false; }, 1500); }
  }
  async function list() {
    if (!$('#rcl')) return; let a = []; try { a = (await st('readonly', s => s.getAll())).reverse(); } catch (e) {} const e = $('#rcl'); if (!e) return;
    e.innerHTML = a.length ? a.slice(0, 100).map(r => `<div class="freq" style="margin-bottom:6px"><div><b>${new Date(r.t).toLocaleString('uk', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit'})}</b><div class="muted" style="font-size:13px">${r.f ? esc(r.f) + ' · ' : ''}${r.d} с</div></div><div style="display:flex;gap:6px"><button class="chip" data-rp="${r.t}">▶</button><button class="chip" data-rs="${r.t}">📤</button><button class="chip" data-rd="${r.t}">✕</button></div></div>`).join('') : '<div class="muted">Записів ще немає</div>';
    const G = k => st('readonly', s => s.get(+k));
    e.querySelectorAll('[data-rp]').forEach(b => b.onclick = async () => { const r = await G(b.dataset.rp), p = $('#rca'); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(r.w); p.src = url; p.style.display = 'block'; if (vx) { vx.end(); vx.mute = true; p.onended = p.onpause = () => { if (vx && !busy) vx.mute = false; }; } p.play(); });
    e.querySelectorAll('[data-rs]').forEach(b => b.onclick = async () => { const r = await G(b.dataset.rs), n = 'efir_' + new Date(r.t).toISOString().slice(0, 19).replace(/[^0-9]/g, '') + '.wav', fr = new FileReader(); fr.onload = () => { if (window.Android && Android.shareFile) Android.shareFile(n, fr.result); else { const a = document.createElement('a'); a.href = fr.result; a.download = n; a.click(); } }; fr.readAsDataURL(r.w); });
    e.querySelectorAll('[data-rd]').forEach(b => b.onclick = async () => { if (confirm('Видалити запис?')) { await st('readwrite', s => s.delete(+b.dataset.rd)); list(); } });
  }
  function renderRec(m) {
    const th = +localStorage.recT || 5;
    m.innerHTML = moreTabs() + `<div class="form"><p class="muted">Покладіть телефон біля динаміка рації з увімкненим шумодавом. Запис іде лише тоді, коли хтось говорить. Екран залишайте ввімкненим.</p><label>Частота або назва каналу (для підпису)</label><input id="rcf" value="${esc(localStorage.recF || '')}" placeholder="145.500">
      <label>Чутливість: спрацьовує, коли смуга за рискою</label><input type="range" id="rct" min="1" max="30" value="${th}" style="width:100%;padding:0"><div style="position:relative;height:14px;background:#22313A;border-radius:7px;overflow:hidden"><div id="rcv" style="height:100%;width:0;background:#5FD3B4"></div><div id="rcm" style="position:absolute;top:0;bottom:0;width:3px;background:#F2A65A;left:${th * 3}%"></div></div>
      <button class="btn pri" id="rcg" style="margin-top:12px">${vx ? '⏹ Зупинити' : '🔴 Записувати'}</button><div class="muted" id="rcs" style="margin:8px 0"></div>
      <label style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="rcp" style="width:22px;height:22px;flex:0 0 auto" ${par ? 'checked' : ''}> 🦜 «Папуга»: одразу повторювати почуте</label><p class="muted">Разом із VOX у рації це простий симплексний ретранслятор або перевірка, як вас чути.</p>
      <audio id="rca" controls style="display:none;width:100%;margin:8px 0"></audio><h3>Записи</h3><div id="rcl"></div><button class="btn" id="rcx" style="margin-top:8px">🗑 Видалити всі</button><p class="muted">Зберігаються лише в телефоні, останні 500. У копію застосунку не входять. Записувати й поширювати чужі розмови може бути заборонено.</p>${LAW}</div>`;
    const ui = () => { const s = $('#rcs'); if (!s || !vx) return; $('#rcv').style.width = Math.min(100, vx.lvl * 300) + '%'; s.textContent = busy ? '🦜 Повторюю…' : vx.cur ? '🔴 Пишу…' : 'Слухаю, тиша'; };
    $('#rcf').onchange = e => localStorage.recF = e.target.value.trim(); $('#rct').oninput = e => { localStorage.recT = e.target.value; $('#rcm').style.left = e.target.value * 3 + '%'; if (vx) vx.th = e.target.value / 100; };
    $('#rcp').onchange = e => { if (e.target.checked && !confirm('Телефон відтворюватиме почуте, і рація з VOX передасть це в ефір. Увімкнути?')) { e.target.checked = false; return; } par = e.target.checked; };
    $('#rcg').onclick = async () => { if (vx) { recOff(); $('#rcg').textContent = '🔴 Записувати'; $('#rcs').textContent = ''; return; } $('#rcg').textContent = '⏹ Зупинити'; const ok = await micStart('rec', (x, sr) => { if (!vx) vx = new Vox(sr, (+localStorage.recT || 5) / 100, saved); vx.push(x); ui(); }); if (!ok) $('#rcg').textContent = '🔴 Записувати'; else keep(true); };
    $('#rcx').onclick = async () => { if (confirm('Видалити всі записи?')) { await st('readwrite', s => s.clear()); list(); } }; list();
  }

  // ---------- маяк ----------
  let bt = null, bn = 0, B = JSON.parse(localStorage.bcn || 'null') || {k: 'cw', t: '', e: 10, w: 15, max: 60};
  const MC = c => (typeof MORSE === 'object' && MORSE[c]) || '';
  function cwWave(t, w, sr = 24000) { const u = 1.2 / w, seg = [[1, .3], [0, .5]]; for (const c of t.toUpperCase()) { if (c === ' ') { seg.push([0, 4 * u]); continue; } for (const e of MC(c)) seg.push([1, (e === '.' ? 1 : 3) * u], [0, u]); seg.push([0, 2 * u]); } const x = new Float32Array(Math.ceil(seg.reduce((s, q) => s + q[1], 0) * sr) + seg.length); let p = 0, ph = 0; for (const [on, d] of seg) { const n = Math.round(d * sr); for (let i = 0; i < n; i++) { ph += 2 * Math.PI * 700 / sr; x[p++] = on ? .7 * Math.min(1, i / 120, (n - i) / 120) * Math.sin(ph) : 0; } } return x; }
  window.__tx.cwWave = cwWave;
  const bOff = () => { clearInterval(bt); bt = null; hush(); keep(false); const b = $('#bg'); if (b) b.textContent = '▶ Запустити'; const s = $('#bs'); if (s) s.textContent = bn ? 'Зупинено, передано: ' + bn : ''; };
  async function bGo() { bn++; const s = $('#bs'); if (s) s.textContent = `Передаю… (${bn}-й раз)`; if (B.k === 'cw') await play(cwWave(B.t, B.w), 24000); else { const sr = 24000, x = new Float32Array(sr * .5); for (let i = 0; i < x.length * .7; i++) x[i] = .5 * Math.sin(i * 2 * Math.PI * 800 / sr); await play(x, sr); if (window.Android && Android.speak) Android.speak(B.t); } const q = $('#bs'); if (q && bt) q.textContent = `Передано: ${bn}. Наступна через ${B.e} хв`; if (bt && bn >= Math.ceil(B.max / B.e)) bOff(); }
  function renderB(m) {
    if (!B.t) B.t = myCall() ? `VVV DE ${myCall()} ${loc(me.lat, me.lon).slice(0, 4)} K` : '';
    const o = (l, v) => l.map(([k, n]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${n}</option>`).join('');
    m.innerHTML = moreTabs() + `<div class="form"><p class="muted">Телефон сам передає ваш текст через рівні проміжки. Рація — з увімкненим VOX або через схему PTT з Майстерні. Короткий тон на початку вмикає VOX.</p><label>Чим передавати</label><select id="bk">${o([['cw', 'Морзе'], ['say', 'голосом']], B.k)}</select><label>Текст (для Морзе — латиницею)</label><input id="bx" maxlength="120" value="${esc(B.t)}"><label>Швидкість Морзе, слів/хв</label><input id="bw" type="number" min="5" max="35" value="${B.w}">
      <label>Кожні</label><select id="be">${o([[1, '1 хвилину'], [2, '2 хвилини'], [5, '5 хвилин'], [10, '10 хвилин'], [15, '15 хвилин'], [30, '30 хвилин']], B.e)}</select><label>Зупинити через</label><select id="bm">${o([[30, '30 хвилин'], [60, '1 годину'], [180, '3 години'], [360, '6 годин']], B.max)}</select>
      <button class="btn pri" id="bg" style="margin-top:12px">${bt ? '⏹ Зупинити' : '▶ Запустити'}</button><button class="btn" id="bp" style="margin-top:8px">🔊 Прослухати один раз</button><div id="bs" class="muted" style="margin:8px 0"></div><p class="muted">Стежте за нагрівом рації: ставте малу потужність і довші паузи.</p>${LAW}</div>`;
    const rd = () => { B = {k: $('#bk').value, t: $('#bx').value.trim(), w: Math.max(5, Math.min(35, +$('#bw').value || 15)), e: +$('#be').value, max: +$('#bm').value}; localStorage.bcn = JSON.stringify(B); if (!B.t) { alert('Введіть текст'); return false; } if (B.k === 'cw' && [...B.t.toUpperCase()].some(c => c !== ' ' && !MC(c))) { alert('Для Морзе пишіть латиницею, цифрами та / ?'); return false; } return true; };
    $('#bp').onclick = () => { if (bt || !rd()) return; bn = 0; bGo().then(() => { bn = 0; const s = $('#bs'); if (s) s.textContent = ''; }); };
    $('#bg').onclick = () => { if (bt) return bOff(); if (!rd()) return; const c = myCall(); if (!c) return alert('Спершу вкажіть позивний у налаштуваннях: маяк має його називати'); if (B.k === 'cw' && !B.t.toUpperCase().includes(c.toUpperCase())) return alert('Додайте в текст свій позивний'); if (!confirm('Маяк передаватиме в ефір сам. Почати?')) return; bn = 0; keep(true); bt = setInterval(bGo, B.e * 60000); $('#bg').textContent = '⏹ Зупинити'; bGo(); };
  }

  // ---------- інші супутники ----------
  const own = () => JSON.parse(localStorage.satX || '[]');
  if (typeof SATS !== 'undefined') own().forEach(s => { if (!SATS.some(x => x.id === s.id)) SATS.push({id: s.id, n: s.n, full: s.n, note: 'Додано вами. Частоти дивіться на сайті AMSAT.', f: [], ch: [], own: 1}); });
  function satBox() {
    const m = document.getElementById('main') || document.querySelector('main'), t = tleStore(); if (!m || !t || $('#sxa')) return;
    SATS.filter(s => s.own).forEach(s => { const b = m.querySelector(`[data-sch="${s.id}"]`); if (b) { b.textContent = '✕ Прибрати ' + s.n; b.onclick = () => { localStorage.satX = JSON.stringify(own().filter(x => x.id !== s.id)); SATS.splice(SATS.indexOf(s), 1); passCache = null; render(); }; } });
    const L = t.text.split(/\r?\n/).map(x => x.trim()), l = []; for (let i = 0; i < L.length - 2; i++) if (/^1 /.test(L[i + 1]) && /^2 /.test(L[i + 2])) l.push([+L[i + 1].slice(2, 7), L[i]]);
    const fr = l.filter(x => !SATS.some(s => s.id === x[0])).sort((a, b) => a[1].localeCompare(b[1])); m.insertAdjacentHTML('beforeend', `<div class="box"><b>➕ Інші аматорські супутники</b><select id="sxl" style="margin:8px 0">${fr.map(([i, n]) => `<option value="${i}">${esc(n)}</option>`).join('')}</select><button class="btn" id="sxa">Додати в розклад</button><div class="muted" style="margin-top:8px">Не всі зі списку працюють: стан дивіться на amsat.org/status.</div></div>`);
    $('#sxa').onclick = () => { const i = +$('#sxl').value, n = (fr.find(x => x[0] === i) || [])[1]; if (!n) return; localStorage.satX = JSON.stringify([...own(), {id: i, n}]); SATS.push({id: i, n, full: n, note: 'Додано вами. Частоти дивіться на сайті AMSAT.', f: [], ch: [], own: 1}); passCache = null; render(); };
  }

  const g = MENU.find(x => x[0] === 'Ефір'); if (g) g[1].push(['atx', '📡', 'APRS-передача'], ['erec', '🔴', 'Запис ефіру'], ['bcn', '🔁', 'Маяк']);
  if (typeof DESC === 'object') Object.assign(DESC, {atx: 'координати й повідомлення через рацію', erec: 'пише, коли хтось говорить; «папуга»', bcn: 'сам передає ваш текст'});
  const PG = {atx: ['APRS-передача', renderTx], erec: ['Запис ефіру', renderRec], bcn: ['Маяк', renderB]};
  window.addEventListener('DOMContentLoaded', () => {
    const p = window.renderMore; window.renderMore = m => { if (msub !== 'erec' && vx) recOff(); if (PG[msub]) { $('#title').textContent = PG[msub][0]; PG[msub][1](m); bindMoreTabs(m); } else p(m); };
    const r = window.render; window.render = function () { if (tab !== 'more') { if (vx) recOff(); } const q = r.apply(this, arguments); if (tab === 'iss') satBox(); return q; };
  });
  if (typeof CHANGES === 'object') CHANGES['6.8'] = ['Меню → Ефір: 📡 APRS-передача (координати й повідомлення), 🔴 запис ефіру за сигналом із «папугою», 🔁 маяк Морзе або голосом', 'Супутники: можна додати будь-який аматорський у розклад прольотів', 'Майстерня → 🧰 Проєкти: КСХ-метр, поворотка, маяк, частотомір, метеостанція з вебсторінкою', 'Meshtastic: канали з ключами можна покласти в копію застосунку'];
})();
