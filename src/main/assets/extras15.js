// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Декодер Морзе з мікрофона + схема з конструктора картинкою
(function () {
  const LAT = {'.-': 'A', '-...': 'B', '-.-.': 'C', '-..': 'D', '.': 'E', '..-.': 'F', '--.': 'G', '....': 'H', '..': 'I', '.---': 'J', '-.-': 'K', '.-..': 'L', '--': 'M', '-.': 'N', '---': 'O', '.--.': 'P', '--.-': 'Q', '.-.': 'R', '...': 'S', '-': 'T', '..-': 'U', '...-': 'V', '.--': 'W', '-..-': 'X', '-.--': 'Y', '--..': 'Z'};
  const UKR = {'.-': 'А', '-...': 'Б', '.--': 'В', '--.': 'Г', '-..': 'Д', '.': 'Е', '..-..': 'Є', '...-': 'Ж', '--..': 'З', '-.--': 'И', '..': 'І', '.---.': 'Ї', '.---': 'Й', '-.-': 'К', '.-..': 'Л', '--': 'М', '-.': 'Н', '---': 'О', '.--.': 'П', '.-.': 'Р', '...': 'С', '-': 'Т', '..-': 'У', '..-.': 'Ф', '....': 'Х', '-.-.': 'Ц', '---.': 'Ч', '----': 'Ш', '--.-': 'Щ', '-..-': 'Ь', '..--': 'Ю', '.-.-': 'Я'};
  const COM = {'-----': '0', '.----': '1', '..---': '2', '...--': '3', '....-': '4', '.....': '5', '-....': '6', '--...': '7', '---..': '8', '----.': '9', '.-.-.-': '.', '--..--': ',', '..--..': '?', '-..-.': '/', '-...-': '=', '.-.-.': '+', '-....-': '-', '.--.-.': '@', '-.--.': '(', '-.--.-': ')', '---...': ':', '...-.-': ' <SK> ', '........': ' <помилка> '};

  /** Декодер без прив'язки до екрана: feed(звук) → text(). Крок огинаючої 2 мс. */
  class Cw {
    constructor(fs, o = {}) { this.fs = fs; this.hop = Math.round(fs * .002); this.f = o.f || 0; this.auto = !o.f; this.tab = o.ukr ? UKR : LAT; this.done = ''; this.runs = []; this.hist = []; this.ph = 0; this.box = []; this.ai = this.aq = 0; this.n = 0; this.env = 0; this.pk = 0; this.fl = 0; this.on = false; this.len = 0; this.cand = 0; this.dot = 40; this.ring = new Float32Array(32768); this.rp = 0; this.cnt = 0; this.sp = null; this.trace = []; this.tot = 0; }
    /** Пошук тону 350–1200 Гц: найсильніша частота в останніх ~85 мс, згладжена в часі. */
    seek() {
      const N = Math.min(4096, Math.round(this.fs * .085)), lo = 350, st = 12.5, K = 69; if (!this.sp) this.sp = new Float32Array(K); let sum = 0;
      for (let k = 0; k < K; k++) { const c = 2 * Math.cos(2 * Math.PI * (lo + k * st) / this.fs); let a = 0, b = 0; for (let i = 0; i < N; i++) { const w = .5 - .5 * Math.cos(2 * Math.PI * i / N), x = this.ring[(this.rp - N + i + 65536) & 32767] * w + c * a - b; b = a; a = x; } const p = a * a + b * b - c * a * b; this.sp[k] = this.sp[k] * .8 + p; sum += this.sp[k]; }
      let m = 1; for (let k = 1; k < K - 1; k++) if (this.sp[k] > this.sp[m]) m = k;
      if (this.sp[m] < sum / K * 5) return; // лише шум
      const y = i => Math.log(this.sp[i] + 1e-20), d = (y(m - 1) - y(m + 1)) / (2 * (y(m - 1) - 2 * y(m) + y(m + 1)) || 1), f = lo + (m + Math.max(-.5, Math.min(.5, d))) * st;
      this.f = this.f && Math.abs(f - this.f) < 40 ? this.f * .7 + f * .3 : f;
    }
    feed(x) {
      for (let i = 0; i < x.length; i++) {
        this.ring[this.rp] = x[i]; this.rp = (this.rp + 1) & 32767; this.tot++;
        if (this.auto && ++this.cnt >= this.fs * .1) { this.cnt = 0; const was = this.f; this.seek();
          // тон щойно знайдено: перечитуємо останні пів секунди, щоб не загубити перший знак
          if (!was && this.f) { const n = Math.min(this.tot, 32000), q = this.pre = []; for (let k = n; k > 1; k--) this.mix(this.ring[(this.rp - k + 65536) & 32767]); this.pre = null; const z = [...q].sort((a, b) => a - b); this.pk = z[z.length - 1] || 0; this.fl = Math.max(z[z.length >> 3] || 0, this.pk / 60); q.forEach(e => this.step(e)); } }
        if (this.f) this.mix(x[i]);
      }
    }
    mix(v) {
        this.ph += 2 * Math.PI * this.f / this.fs; if (this.ph > 6.283185307) this.ph -= 6.283185307;
        this.ai += v * Math.cos(this.ph); this.aq += v * Math.sin(this.ph);
        if (++this.n === this.hop) { this.box.push([this.ai, this.aq]); this.ai = this.aq = this.n = 0; const L = Math.max(4, Math.min(12, Math.round(this.dot * .45 / 2))); while (this.box.length > L) this.box.shift(); let a = 0, b = 0; for (const q of this.box) { a += q[0]; b += q[1]; } const e = Math.hypot(a, b) / (this.box.length * this.hop) * 2; if (this.pre) this.pre.push(e); else this.step(e); }
    }
    step(e) {
      // рівень сигналу й шуму: пік спадає повільно, дно повільно росте
      this.pk = e > this.pk ? this.pk + (e - this.pk) * .25 : this.pk * .9993;
      if (!this.fl) this.fl = e; else if (e < this.fl) this.fl += (e - this.fl) * .012; else if (!this.on || this.len > 3000) this.fl += (Math.min(e, this.fl * 3) - this.fl) * .004;
      const ok = this.pk > this.fl * 4 && this.pk > 1e-4, th = this.fl + (this.pk - this.fl) * (this.on ? .4 : .55), now = ok && e > th;
      this.env = this.pk ? Math.min(1, e / this.pk) : 0; this.trace.push(now ? 1 : 0); if (this.trace.length > 1500) this.trace.shift();
      this.len += 2; if (now === this.on) { this.cand = 0; } else { this.cand += 2; if (this.cand >= Math.max(6, this.dot * .3)) { const L = this.len - this.cand; if (this.on || this.runs.length) this.runs.push([this.on, L]); this.on = now; this.len = this.cand; this.cand = 0; this.speed(); this.trim(); } }
      if (!this.on && this.runs.length && this.len > Math.max(1200, this.dot * 12)) { this.done += this.dec(this.runs) + ' '; this.runs = []; } // довга пауза — фразу завершено
    }
    speed() {
      const m = this.runs.filter(r => r[0]).slice(-24).map(r => Math.log(r[1])); if (!m.length) return;
      let a = Math.min(...m), b = Math.max(...m); for (let k = 0; k < 8; k++) { const t = (a + b) / 2, s = m.filter(x => x <= t), l = m.filter(x => x > t); if (s.length) a = s.reduce((p, q) => p + q) / s.length; if (l.length) b = l.reduce((p, q) => p + q) / l.length; }
      const S = Math.exp(a), L = Math.exp(b); let d;
      if (L / S > 1.8) d = (S + L / 3) / 2;
      else { const g = this.runs.filter(r => !r[0]).slice(-24).map(r => r[1]).sort((p, q) => p - q), mm = (S + L) / 2; d = g.length && mm > g[Math.floor(g.length / 4)] * 2 ? mm / 3 : g.length ? mm : this.dot > mm / 1.8 ? mm : mm / 3; }
      this.dot = Math.max(20, Math.min(300, d)); // 4–60 слів/хв
    }
    dec(runs, tail) {
      let out = '', c = ''; const d = this.dot, T = k => { if (k) out += this.tab[k] || COM[k] || '□'; };
      for (const [on, L] of runs) if (on) c += L < d * 2 ? '.' : '-'; else if (L > d * 2) { T(c); c = ''; if (L > d * 5) out += ' '; }
      if (!tail || (!this.on && this.len > d * 2)) T(c); return out;
    }
    trim() { if (this.runs.length < 160) return; for (let i = 80; i < this.runs.length; i++) if (!this.runs[i][0] && this.runs[i][1] > this.dot * 2) { this.done += this.dec(this.runs.splice(0, i + 1)); return; } }
    text() { return this.done + this.dec(this.runs, true); }
    wpm() { return Math.round(1200 / this.dot); }
  }
  window.__cw = Cw;

  let s = null, keepT = '', ukr = localStorage.cwU === '1', man = +localStorage.cwF || 0;
  const make = fs => new Cw(fs, {f: man, ukr});
  function stop() { if (!s) return; const q = s; s = null; clearInterval(q.tm); keepT = (keepT + ' ' + q.cw.text()).trim().slice(-5000); try { q.st.getTracks().forEach(t => t.stop()); q.ctx.close(); } catch (e) {} }
  async function start() {
    let st; try { st = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}}); } catch (e) { return alert('Немає доступу до мікрофона. Дозвольте застосунку запис звуку.'); }
    if (!document.getElementById('cwt')) { st.getTracks().forEach(t => t.stop()); return; }
    const ctx = new (window.AudioContext || window.webkitAudioContext)(), pr = ctx.createScriptProcessor(2048, 1, 1), g = ctx.createGain(); g.gain.value = 0;
    s = {st, ctx, pr, cw: make(ctx.sampleRate)}; pr.onaudioprocess = e => { if (s) s.cw.feed(e.inputBuffer.getChannelData(0)); };
    ctx.createMediaStreamSource(st).connect(pr); pr.connect(g).connect(ctx.destination); s.tm = setInterval(show, 120); show(); btn();
  }
  const btn = () => { const b = document.getElementById('cwg'); if (b) b.textContent = s ? '⏹ Зупинити' : '🎙 Слухати'; };
  function show() {
    const el = document.getElementById('cwt'); if (!el) return stop(); const c = s && s.cw;
    const t = (keepT + (c ? ' ' + c.text() : '')).trim(); if (el.textContent !== t) { el.textContent = t; el.scrollTop = el.scrollHeight; }
    document.getElementById('cwi').textContent = c ? (c.f ? `Тон ${Math.round(c.f)} Гц` : 'Шукаю тон…') + (c.runs.length ? ` · ${c.wpm()} слів/хв` : '') : 'Зупинено';
    const cv = document.getElementById('cwc'), x = cv.getContext('2d'); x.fillStyle = '#10181C'; x.fillRect(0, 0, 750, 40); if (c) { x.fillStyle = '#5FD3B4'; const a = c.trace; for (let i = 0; i < a.length; i++) if (a[i]) x.fillRect(750 - (a.length - i) / 2, 8, 1, 24); }
  }
  function renderCw(m) {
    m.innerHTML = moreTabs() + `<div class="form"><p class="muted">Піднесіть телефон до динаміка приймача або підключіть звук кабелем. На SSB/CW-приймачі налаштуйте тон 500–900 Гц. Швидкість визначається сама, 5–40 слів/хв.</p>
      <div class="chips" style="padding:0"><button class="chip ${ukr ? '' : 'on'}" id="cwl">Латиниця</button><button class="chip ${ukr ? 'on' : ''}" id="cwu">Українська</button></div>
      <canvas id="cwc" width="750" height="40" style="width:100%;height:36px;border-radius:10px;margin:10px 0 6px"></canvas><div id="cwi" class="muted"></div>
      <div id="cwt" class="mono" style="background:#162026;border-radius:12px;padding:12px;min-height:150px;max-height:44vh;overflow:auto;font-size:19px;line-height:1.5;margin:8px 0;white-space:pre-wrap;word-break:break-word"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn pri" id="cwg"></button><button class="btn" id="cwx">🗑 Очистити</button><button class="btn" id="cws">📤 Поділитися</button></div>
      <label>Тон, Гц (порожньо — шукати сам)</label><input id="cwf" inputmode="numeric" value="${man || ''}">
      <p class="muted">□ — знак не розпізнано. Краще за все читає рівну передачу з ключа-автомата; слабкий сигнал у шумі або кілька станцій поруч дають помилки. Якщо заважає сусідня станція, задайте тон вручну.</p></div>`;
    const re = () => { if (s) { keepT = (keepT + ' ' + s.cw.text()).trim(); s.cw = make(s.ctx.sampleRate); } };
    $('#cwg').onclick = () => { if (s) { stop(); btn(); show(); } else start(); };
    $('#cwx').onclick = () => { keepT = ''; if (s) s.cw = make(s.ctx.sampleRate); show(); };
    $('#cws').onclick = () => { const t = $('#cwt').textContent; if (t) shareTxt('Морзе', t); };
    $('#cwl').onclick = $('#cwu').onclick = e => { ukr = e.target.id === 'cwu'; localStorage.cwU = ukr ? '1' : '0'; re(); $('#cwl').classList.toggle('on', !ukr); $('#cwu').classList.toggle('on', ukr); };
    $('#cwf').onchange = e => { const v = +e.target.value || 0; if (v && (v < 200 || v > 2500)) return alert('Тон: 200–2500 Гц'); man = v; localStorage.cwF = v; re(); };
    btn(); show();
  }
  const g = MENU.find(x => x[0] === 'Ефір'); if (g) g[1].push(['cwrx', '•−', 'Декодер Морзе']);
  if (typeof DESC === 'object') DESC.cwrx = 'читає телеграф із мікрофона';
  window.addEventListener('DOMContentLoaded', () => { const p = window.renderMore; window.renderMore = m => { if (msub === 'cwrx') { $('#title').textContent = 'Декодер Морзе'; renderCw(m); bindMoreTabs(m); } else { if (s) stop(); p(m); } }; });

  // ---------- схема картинкою ----------
  window.labPng = (svgText, title) => new Promise((ok, no) => {
    const v = svgText.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/), w = +v[1], h = +v[2], k = Math.min(4, 8000 / h), top = 26, im = new Image();
    im.onload = () => { const c = document.createElement('canvas'); c.width = w * k; c.height = (h + top) * k; const x = c.getContext('2d'); x.scale(k, k); x.fillStyle = '#10181C'; x.fillRect(0, 0, w, h + top); x.fillStyle = '#fff'; x.font = '700 12px sans-serif'; x.fillText(title, 8, 17, w - 16); x.drawImage(im, 0, top, w, h); ok(c.toDataURL('image/png')); };
    im.onerror = () => no(new Error('не вдалося намалювати схему'));
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText.replace('width="100%"', `width="${w}" height="${h}"`));
  });
  if (typeof CHANGES === 'object') CHANGES['6.6'] = ['Меню → Ефір → Декодер Морзе: читає телеграф із мікрофона, латиниця або українська', 'Майстерня: RFID RC522, клавіатура 4×4, кроковий двигун, датчик газу MQ-2, GSM-модуль SIM800L', 'Майстерня → Конструктор → 🖼 Схема картинкою'];
})();
