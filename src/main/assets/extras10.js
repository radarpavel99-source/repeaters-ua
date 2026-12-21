// ===== v4.4: Антени своїми руками — калькулятор та інструкції =====
(function () {
  const C = 299.792458;
  const cm = v => (v * 100).toFixed(1) + ' см';
  const A = {
    gp: {t: 'Ground Plane (штир з радіалами)', d: 'Найпростіша вертикальна антена для бази чи балкона. Кругова діаграма, опір ≈ 50 Ом при радіалах під 45°.',
      calc: (l, k) => [['Штир (вертикальний)', l / 4 * k], ['Радіали ×4 (кожен)', l / 4 * 1.05]],
      mat: ['Роз’єм SO-239 (PL-259 «мама») на фланці', 'Мідний/латунний дріт 2–4 мм або сталевий пруток (штир)', '4 шматки такого ж дроту (радіали)', 'Кабель 50 Ом (RG-58, RG-213, 5D-FB), гвинти М3, паяльник'],
      st: ['Відріжте штир на 1–2 см довшим за розрахунок — вкоротите при налаштуванні.', 'Припаяйте штир до центрального контакту роз’єму.', 'Закріпіть 4 радіали до фланця (корпусу) роз’єму гвинтами, рівномірно по колу (через 90°).', 'Зігніть радіали вниз під кутом 40–45° — так опір наближається до 50 Ом (горизонтальні дають ≈ 36 Ом).', 'Підключіть кабель, загерметизуйте роз’єм (термоусадка, герметик).', 'Налаштування: виміряйте КСХ на краях діапазону. Якщо мінімум нижче за частоту — вкорочуйте штир по 2–3 мм.']},
    dip: {t: 'Півхвильовий диполь', d: 'Базова антена: два плечі по λ/4. Вертикально — кругова діаграма, горизонтально — «вісімка».',
      calc: (l, k) => [['Загальна довжина', l / 2 * k], ['Кожне плече', l / 4 * k - 0.005], ['Зазор у центрі', 0.01]],
      mat: ['Дріт або трубка 2–10 мм', 'Ізолятор у центрі (пластина текстоліту, PVC-трубка)', 'Кабель 50 Ом', 'Феритові кільця або 5–6 витків кабелю (симетрування)'],
      st: ['Виріжте два однакових плеча трохи довшими за розрахунок.', 'Закріпіть плечі на ізоляторі з зазором ≈ 1 см.', 'Центральну жилу кабелю — до одного плеча, обплетення — до другого.', 'Біля точки живлення зробіть дросель: 5–6 витків кабелю діаметром 8–10 см або кілька феритових кілець на кабель — інакше кабель стає частиною антени.', 'Відводьте кабель перпендикулярно до диполя хоча б на λ/4.', 'Налаштування: обидва плеча вкорочуйте однаково, по 2–3 мм.']},
    j: {t: 'J-Pole (J-антена)', d: 'Півхвильовий вертикал без радіалів, живлення через чвертьхвильовий шлейф. Добре працює з даху, балкона, щогли. Легко зробити з мідної труби або «стрічкового» кабелю 300 Ом (Slim Jim).',
      calc: (l, k) => [['Довгий елемент (A)', 0.75 * l * k], ['Короткий елемент (B)', 0.25 * l * k], ['Відстань між елементами', l * 0.025], ['Точка живлення від низу (початково)', l * 0.035]],
      mat: ['Мідна труба 12–15 мм або алюмінієва трубка / пруток 4–6 мм', 'Мідна перемичка внизу (U-подібне з’єднання)', 'Кабель 50 Ом, хомути', 'Діелектрична розпірка вгорі шлейфу'],
      st: ['Виготовте U-подібну основу: два паралельні елементи, з’єднані знизу перемичкою, відстань між ними — за розрахунком.', 'Довгий елемент A і короткий B відраховуються від перемички.', 'Центральну жилу кабелю приєднайте до довгого елемента, обплетення — до короткого, на висоті «точки живлення».', 'Зсуваючи точку живлення вгору/вниз по шлейфу, знайдіть мінімум КСХ (це підбирає опір).', 'Резонанс (частоту мінімуму) підстроюйте довжиною верхньої частини A.', 'Зробіть дросель на кабелі (5–6 витків) одразу під антеною.']},
    yagi: {t: 'Яги 3 елементи', d: 'Спрямована антена, підсилення ≈ 7 дБі, придушення ззаду. Для дальніх репітерів, супутників (ручна), полювання на лисицю.',
      calc: (l, k) => [['Рефлектор', l * 0.5 * k / 0.95 * 0.99], ['Активний (диполь)', l * 0.473 * k / 0.95], ['Директор', l * 0.44 * k / 0.95], ['Відстань рефлектор–активний', l * 0.2], ['Відстань активний–директор', l * 0.15]],
      mat: ['Траверса: дерев’яна рейка, PVC або алюмінієвий квадрат 15–20 мм', 'Елементи: алюмінієвий/мідний пруток 3–6 мм або сталеві рулетки (для «лисиці»)', 'Кабель 50 Ом, феритові кільця', 'Для узгодження: шпилька (hairpin) або чвертьхвильовий трансформатор'],
      st: ['Розмітьте на траверсі позиції елементів за розрахунком.', 'Пасивні елементи (рефлектор, директор) — цілі, кріпляться по центру (на металевій траверсі — через ізолятор, або враховуйте поправку).', 'Активний елемент розрізаний посередині, як диполь, зазор ≈ 1 см.', 'Опір 3-елементної Яги ≈ 25–30 Ом. Найпростіше узгодження: шпилька між половинами активного елемента або λ/4-відрізок з двох паралельних кабелів 75 Ом (дає ≈ 37 Ом).', 'Дросель на кабелі обов’язковий.', 'Налаштування: КСХ — довжиною активного елемента; діаграму перевіряйте за сигналом репітера (спереду/ззаду).']},
    y2: {t: 'Яги 2 елементи (HB9CV-спрощена)', d: 'Компактна спрямована антена ≈ 5 дБі. Легка, для походу.',
      calc: (l, k) => [['Рефлектор', l * 0.5 * k / 0.95 * 0.99], ['Активний', l * 0.473 * k / 0.95], ['Відстань', l * 0.2]],
      mat: ['Траверса', 'Пруток 3–5 мм або рулетка', 'Кабель 50 Ом'],
      st: ['Закріпіть рефлектор і активний елемент на відстані за розрахунком.', 'Живлення — як у диполя, з дроселем на кабелі.', 'Опір ≈ 35 Ом, КСХ ≈ 1,4 без узгодження — для рації цілком прийнятно.']},
    coax: {t: 'Чвертьхвильовий трансформатор і дросель', d: 'Допоміжні розрахунки: відрізок кабелю для узгодження опорів і дросель-балун.',
      calc: (l, k, vf) => [['λ/4 у кабелі (з коеф. укорочення ' + vf + ')', l / 4 * vf], ['3λ/4 у кабелі (якщо λ/4 закоротка)', l * 0.75 * vf], ['Дросель: витків на оправці 8–10 см', 6]],
      mat: ['Кабель 75 Ом ×2 (паралельно = 37,5 Ом) — для Яги', 'Кабель 50 Ом для дроселя'],
      st: ['Трансформатор λ/4 з опором Z перетворює R в Z²/R. Два паралельні кабелі 75 Ом (37,5 Ом) узгоджують 28 Ом з 50 Ом.', 'Коефіцієнт укорочення: суцільний поліетилен (RG-58, RG-213) — 0,66; спінений (5D-FB, RG-6) — 0,80–0,85.', 'Дросель: 5–7 витків кабелю, зв’язаних у бухту, біля антени.']}
  };
  let ak = 'gp';
  function renderAnt(m) {
    const f = +(LS.antF || 145.5), k = +(LS.antK || 0.95), vf = +(LS.antV || 0.66), l = C / f, a = A[ak];
    const res = a.calc(l, k, vf);
    m.innerHTML = moreTabs() + `<div class="form">
      <div class="chips">${Object.keys(A).map(x => `<button class="chip ${x === ak ? 'on' : ''}" data-ak="${x}">${A[x].t.split(' (')[0]}</button>`).join('')}</div>
      <h2 style="margin:8px 0 2px">${a.t}</h2><div class="muted">${a.d}</div>
      <div class="box"><b>Калькулятор</b>
        <label>Частота, МГц</label><input id="aF" inputmode="decimal" value="${f}">
        <div class="chips" style="margin-top:6px">${[['2 м', 145.5], ['70 см', 435], ['PMR', 446.1], ['APRS', 144.8], ['МКС', 145.8]].map(([n, v]) => `<button class="chip" data-af="${v}">${n} ${v}</button>`).join('')}</div>
        <label>Коефіцієнт укорочення провідника (тонкий дріт 0,97, пруток 4–6 мм 0,95, труба 0,93)</label><input id="aK" inputmode="decimal" value="${k}">
        ${ak === 'coax' ? `<label>Коефіцієнт укорочення кабелю</label><input id="aV" inputmode="decimal" value="${vf}">` : ''}
        <div class="muted" style="margin-top:8px">Довжина хвилі λ = ${cm(l)}</div>
        <table style="width:100%;margin-top:6px;font-size:16px">${res.map(([n, v]) => `<tr><td>${n}</td><td class="mono" style="text-align:right;font-weight:700;color:#5FD3B4">${typeof v === 'number' && v < 50 ? cm(v) : v}</td></tr>`).join('')}</table>
        <div class="muted" style="margin-top:6px">Розміри — стартові. Ріжте на 1–2 см довше й підганяйте за КСХ.</div></div>
      <div class="box"><b>Що потрібно</b><ul style="margin:6px 0 0 18px">${a.mat.map(x => `<li>${x}</li>`).join('')}</ul></div>
      <div class="box"><b>Покроково</b><ol style="margin:6px 0 0 18px">${a.st.map(x => `<li style="margin-bottom:4px">${x}</li>`).join('')}</ol></div>
      <div class="box"><b>Налаштування за КСХ</b><div class="muted" style="margin-top:4px">• Найкраще — NanoVNA (див. «Довідник»). Без нього — КСХ-метр між рацією й антеною, передача на малій потужності, коротко.<br>• Виміряйте КСХ на нижньому й верхньому краї діапазону. Якщо краще внизу — антена задовга, вкорочуйте. Якщо краще вгорі — антена закоротка, її треба подовжити (тому ріжте із запасом).<br>• КСХ до 1,5 — відмінно, до 2 — нормально для рації.<br>• Налаштовуйте антену на місці встановлення: поруч метал і стіни зсувають резонанс.</div></div>
      <button class="btn" id="aSh">📤 Поділитися розмірами</button></div>`;
    m.querySelectorAll('[data-ak]').forEach(b => b.onclick = () => { ak = b.dataset.ak; render(); });
    m.querySelectorAll('[data-af]').forEach(b => b.onclick = () => { LS.antF = b.dataset.af; render(); });
    const num = (id, key) => { const e = $(id); if (e) e.onchange = () => { const v = parseFloat(e.value.replace(',', '.')); if (v > 0) { LS[key] = v; render(); } }; };
    num('#aF', 'antF'); num('#aK', 'antK'); num('#aV', 'antV');
    $('#aSh').onclick = () => shareTxt('antenna.txt', a.t + ' — ' + f + ' МГц\n' + res.map(([n, v]) => n + ': ' + (typeof v === 'number' && v < 50 ? cm(v) : v)).join('\n') + '\n\n' + a.st.map((x, i) => (i + 1) + '. ' + x).join('\n'));
  }
  const g = MENU.find(x => x[0] === 'Навчання'); if (g) g[1].push(['ant', '📡', 'Антени своїми руками']);
  if (typeof DESC === 'object') DESC.ant = 'калькулятор та інструкції';
  if (typeof CHANGES === 'object') CHANGES['4.4'] = ['Навчання → Антени своїми руками: Ground Plane, диполь, J-Pole, Яги 2 і 3 ел., трансформатор λ/4 — калькулятор розмірів і покрокові інструкції'];
  window.addEventListener('DOMContentLoaded', () => {
    const _rm = renderMore;
    renderMore = function (m) { if (msub === 'ant') { $('#title').textContent = 'Антени своїми руками'; return renderAnt(m); } _rm(m); };
  });
})();
if (typeof CHANGES === 'object') CHANGES['4.5'] = ['Канали: кнопки «⬆ Вище / ⬇ Нижче» у вікні каналу — переставляють канал, номери комірок лишаються'];

// ===== v4.6: перетягування каналів пальцем (довге натискання → тягнути) =====
(function () {
  let st = null, timer = null, justDragged = 0;
  const cp = x => { if (!x) return {empty: true}; const y = {...x}; delete y.n; return y; };
  function moveCh(from, to) {
    if (from === to) return;
    const d = from < to ? 1 : -1, src = chan(from), vals = [];
    for (let k = from + d; k !== to + d; k += d) vals.push(chan(k));
    let k = from; for (const v of vals) { rchg[k] = cp(v); k += d; }
    rchg[to] = cp(src); saveR();
  }
  const cardAt = (x, y) => { const e = document.elementFromPoint(x, y); return e && e.closest && e.closest('[data-ch]'); };
  function clearMark() { document.querySelectorAll('[data-ch].dragover').forEach(e => { e.classList.remove('dragover'); e.style.boxShadow = ''; }); }
  document.addEventListener('touchstart', e => {
    const c = e.target.closest && e.target.closest('[data-ch]'); if (!c || e.touches.length > 1) return;
    const t = e.touches[0], x0 = t.clientX, y0 = t.clientY;
    clearTimeout(timer);
    st = {c, x0, y0, on: false};
    timer = setTimeout(() => {
      if (!st || st.c !== c) return;
      if (!chan(+c.dataset.ch)) { st = null; return; }
      st.on = true; navigator.vibrate && navigator.vibrate(30);
      const r = c.getBoundingClientRect(), g = c.cloneNode(true);
      Object.assign(g.style, {position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', zIndex: 999, opacity: .9, pointerEvents: 'none', transform: 'scale(1.03)', boxShadow: '0 8px 24px rgba(0,0,0,.6)'});
      document.body.appendChild(g); st.g = g; st.dy = y0 - r.top; c.style.opacity = .3;
    }, 450);
  }, {passive: true});
  document.addEventListener('touchmove', e => {
    if (!st) return;
    const t = e.touches[0];
    if (!st.on) { if (Math.abs(t.clientY - st.y0) > 10 || Math.abs(t.clientX - st.x0) > 10) { clearTimeout(timer); st = null; } return; }
    e.preventDefault();
    st.g.style.top = (t.clientY - st.dy) + 'px';
    clearMark(); const o = cardAt(t.clientX, t.clientY); if (o && o !== st.c) { o.classList.add('dragover'); o.style.boxShadow = '0 0 0 2px #5FD3B4'; }
    const h = window.innerHeight; if (t.clientY < 120) window.scrollBy(0, -12); else if (t.clientY > h - 80) window.scrollBy(0, 12);
    st.lx = t.clientX; st.ly = t.clientY;
  }, {passive: false});
  const end = () => {
    clearTimeout(timer); if (!st) return;
    const s = st; st = null; if (!s.on) return;
    s.g.remove(); s.c.style.opacity = ''; clearMark(); justDragged = Date.now();
    const o = s.ly != null && cardAt(s.lx, s.ly);
    if (o && o !== s.c) { const a = +s.c.dataset.ch, b = +o.dataset.ch; if (!chan(b)) { rchg[b] = cp(chan(a)); rchg[a] = {empty: true}; saveR(); } else moveCh(a, b); render(); }
  };
  document.addEventListener('touchend', end); document.addEventListener('touchcancel', end);
  document.addEventListener('click', e => { if (Date.now() - justDragged < 500 && e.target.closest && e.target.closest('[data-ch]')) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('[data-ch]')) e.preventDefault(); });
  window.moveCh = moveCh;
  if (typeof CHANGES === 'object') CHANGES['4.6'] = ['Канали: перетягування пальцем — затисніть канал у списку й тягніть на нове місце; інші зсуваються, номери комірок лишаються'];
})();

// ===== v4.7: записати файл з каналами в рацію (CSV CHIRP, .cxf CPS, .bin копія) =====
(function () {
  function parseCsv(text) {
    const lines = text.replace(/^\uFEFF/, '').replace(/\r/g, '').split('\n').filter(Boolean);
    const h = lines.shift().split(',').map(s => s.trim()), ix = k => h.indexOf(k);
    if (ix('Frequency') < 0) throw new Error('це не CSV CHIRP (немає колонки Frequency)');
    const base = ix('Location') >= 0 && lines.some(l => +l.split(',')[ix('Location')] === 0) ? 1 : 0, out = [];
    lines.forEach((l, i) => {
      const p = l.split(','), g = k => (p[ix(k)] || '').trim();
      const n = ix('Location') >= 0 ? (parseInt(g('Location')) || 0) + base : i + 1, rx = parseFloat(g('Frequency'));
      if (n < 1 || n > 200 || !(rx >= 18 && rx <= 1300)) return;
      const dup = g('Duplex'), ov = parseFloat(g('Offset')) || 0, tm = g('Tone'), mode = g('Mode');
      const tone = tm === 'Tone' || tm === 'TSQL' ? String(parseFloat(g('rToneFreq'))) : tm === 'DTCS' ? 'D' + g('DtcsCode').padStart(3, '0') + (g('DtcsPolarity')[0] === 'R' ? 'I' : 'N') : '';
      out[n - 1] = {name: g('Name').replace(/[^ -~]/g, '').slice(0, 10), rx, off: dup === '-' ? -ov : dup === '+' ? ov : 0, tone, txoff: dup === 'off',
        narrow: mode === 'NFM' || mode === 'NAM', am: mode === 'AM' || mode === 'NAM', power: 2, scan1: g('Skip') !== 'S', scan2: false};
    });
    return out;
  }
  function fileToRadio() {
    if (!window.Android || !Android.radioEdit) return alert('Працює лише в застосунку на телефоні');
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.csv,.cxf,.bin,text/*,application/*,*/*';
    i.onchange = () => {
      const f = i.files[0]; if (!f) return; const r = new FileReader(), nm = f.name.toLowerCase();
      r.onload = () => {
        let list;
        try {
          if (nm.endsWith('.bin')) {
            const u = new Uint8Array(r.result); let s = ''; for (let j = 0; j < u.length; j += 8192) s += String.fromCharCode.apply(null, u.subarray(j, j + 8192));
            const js = Android.decodeImage ? Android.decodeImage(btoa(s)) : ''; if (!js) throw new Error('це не копія пам\'яті рації UV-K1/K5');
            list = []; JSON.parse(js).forEach(c => { const n = c.n; delete c.n; list[n - 1] = c; });
          } else {
            const t = new TextDecoder('utf-8').decode(r.result);
            list = /<\?xml|<Channels_MR|Channels_MR/.test(t.slice(0, 4000)) || nm.endsWith('.cxf') ? cxfParse(t) : parseCsv(t);
          }
        } catch (e) { return alert('Не вдалося відкрити файл: ' + e.message); }
        const cnt = list.filter(Boolean).length; if (!cnt) return alert('У файлі немає каналів.');
        const clear = confirm(`У файлі ${cnt} каналів.\n\nОчистити в рації канали, яких немає у файлі?\nОК — рація буде точно як файл.\nСкасувати — лише записати канали з файлу, інші не чіпати.`);
        const ch = [];
        for (let n = 1; n <= 200; n++) {
          // Не порівнюємо з попередньо зчитаною рацією: можна підключити іншу рацію.
          // Застосунок сам зчитає підключену рацію й запише лише змінені блоки.
          const c = list[n - 1] || null;
          if (c) ch.push({...c, n}); else if (clear) ch.push({n, empty: true});
        }
                if (!confirm(`Записати в підключену рацію канали з «${f.name}»: ${cnt}${clear ? ', решту очистити' : ''}?\n\n${ch.filter(c => !c.empty).slice(0, 12).map(c => c.n + ': ' + chLine(c.empty ? null : c)).join('\n')}${cnt > 12 ? '\n…' : ''}\n\nРацію ввімкніть і підключіть кабелем. Можна підключити будь-яку UV-K1 / K5 — застосунок спершу зчитає саме її і збереже резервну копію.`)) return;
        rchg = {}; saveR(); rlog = []; window._pend = ch; Android.radioEdit(JSON.stringify(ch)); render();
      };
      r.readAsArrayBuffer(f);
    };
    i.click();
  }
  window.fileToRadio = fileToRadio;
  window.addEventListener('DOMContentLoaded', () => {
    const r0 = render;
    render = function () {
      const res = r0.apply(this, arguments);
      const a = document.getElementById('rcsv');
      if (a && !document.getElementById('rfile')) a.closest('.row').insertAdjacentHTML('beforebegin', '<div class="row"><button class="btn pri" id="rfile" style="width:100%">📂 Записати файл з каналами в рацію</button></div><div class="muted" style="margin:-4px 0 8px">CSV CHIRP, .cxf з CPS або .bin копія рації — одразу в рацію</div>');
      const b = document.getElementById('rfile'); if (b) b.onclick = fileToRadio;
      return res;
    };
  });
  if (typeof CHANGES === 'object') CHANGES['4.7'] = ['Рація: «📂 Записати файл з каналами в рацію» — CSV CHIRP, .cxf CPS або .bin копія одразу в рацію, з вибором «точно як файл» чи «лише додати»'];
})();

if (typeof CHANGES === 'object') CHANGES['4.8'] = ['Канали: у списку видно порожні комірки — канал можна перетягнути в будь-яку (перемикач «порожні»)'];

// ===== v4.8: зберегти зчитане з рації у файл (.bin і CSV) =====
(function () {
  function chCsv() {
    const h = 'Location,Name,Frequency,Duplex,Offset,Tone,rToneFreq,cToneFreq,DtcsCode,DtcsPolarity,Mode,TStep,Skip,Comment,URCALL,RPT1CALL,RPT2CALL', rows = [];
    for (let n = 1; n <= 200; n++) {
      const c = chan(n); if (!c) continue;
      const tn = normTone(c.tone || ''), dc = isDcs(tn), t = dc ? 0 : parseFloat(tn) || 0, o = +c.off || 0;
      rows.push([n, String(c.name || '').replace(/,/g, ' '), (+c.rx).toFixed(6), c.txoff ? 'off' : o > 0 ? '+' : o < 0 ? '-' : '', Math.abs(o).toFixed(6),
        dc ? 'DTCS' : t ? 'Tone' : '', t || 88.5, t || 88.5, dc ? tn.slice(1, 4) : '023', dc ? (tn[4] === 'I' ? 'RN' : 'NN') : 'NN',
        c.am ? (c.narrow ? 'NAM' : 'AM') : c.narrow ? 'NFM' : 'FM', '12.50', c.scan1 ? '' : 'S', '', '', '', ''].join(','));
    }
    return h + '\n' + rows.join('\n');
  }
  window.chCsv = chCsv;
  window.addEventListener('DOMContentLoaded', () => {
    const r0 = render;
    render = function () {
      const res = r0.apply(this, arguments);
      const a = document.getElementById('rfile');
      if (a && rch && !document.getElementById('rsvb')) {
        a.closest('.row').insertAdjacentHTML('beforebegin', '<div class="row"><button class="btn" id="rsvb">💾 Зберегти зчитане (.bin)</button><button class="btn" id="rsvc">💾 Зберегти як CSV</button></div>');
        $('#rsvb').onclick = () => {
          if (!window.Android || !Android.listBackups) return alert('Працює лише в застосунку на телефоні');
          const l = JSON.parse(Android.listBackups()); if (!l.length) return alert('Ще нічого не зчитано.');
          const r = Android.exportBackup(l[l.length - 1].name); alert(r + (/^Збережено/.test(r) ? '\n\nЦей файл можна потім записати в будь-яку рацію кнопкою «📂 Записати файл з каналами в рацію».' : ''));
        };
        $('#rsvc').onclick = () => shareTxt('radio_channels.csv', chCsv());
      }
      return res;
    };
  });
  if (typeof CHANGES === 'object') (CHANGES['4.8'] = CHANGES['4.8'] || []).push('Рація: «💾 Зберегти зчитане» — повна копія .bin у «Завантаження» або канали як CSV (CHIRP)');
})();

// ===== v4.9: спектроаналізатор звуку (спектр + водоспад) =====
(function () {
  let sp = null, rng = +(localStorage.specR || 3000);
  const CT = [67.0,69.3,71.9,74.4,77.0,79.7,82.5,85.4,88.5,91.5,94.8,97.4,100.0,103.5,107.2,110.9,114.8,118.8,123.0,127.3,131.8,136.5,141.3,146.2,151.4,156.7,159.8,162.2,165.5,167.9,171.3,173.8,177.3,179.9,183.5,186.2,189.9,192.8,196.6,199.5,203.5,206.5,210.7,218.1,225.7,229.1,233.6,241.8,250.3,254.1];
  const DR = [697, 770, 852, 941], DC = [1209, 1336, 1477, 1633], DK = ['123A', '456B', '789C', '*0#D'];
  function stop() { if (!sp) return; cancelAnimationFrame(sp.raf); try { sp.st.getTracks().forEach(t => t.stop()); sp.ctx.close(); } catch (e) {} sp = null; }
  async function start() {
    stop();
    let st; try { st = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}}); }
    catch (e) { return alert('Немає доступу до мікрофона. Дозвольте застосунку запис звуку.'); }
    const ctx = new (window.AudioContext || window.webkitAudioContext)(), an = ctx.createAnalyser();
    an.fftSize = 16384; an.smoothingTimeConstant = 0.5; an.minDecibels = -110; an.maxDecibels = -20;
    ctx.createMediaStreamSource(st).connect(an);
    sp = {st, ctx, an, buf: new Float32Array(an.frequencyBinCount), peak: 0, hold: null};
    loop();
  }
  function loop() {
    if (!sp) return;
    const cv = document.getElementById('spc'), wf = document.getElementById('spw');
    if (!cv || !wf) return stop();
    const {an, buf, ctx} = sp; an.getFloatFrequencyData(buf);
    const bw = ctx.sampleRate / an.fftSize, nb = Math.min(buf.length, Math.ceil(rng / bw)), W = cv.width, H = cv.height;
    const g = cv.getContext('2d'); g.fillStyle = '#0d1117'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#263040'; g.fillStyle = '#6b7685'; g.font = '20px sans-serif';
    const step = rng <= 300 ? 50 : rng <= 3000 ? 500 : 2000;
    for (let f = 0; f <= rng; f += step) { const x = f / rng * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.fillText(f >= 1000 ? f / 1000 + 'к' : f, x + 3, H - 6); }
    const val = i => Math.max(0, Math.min(1, (buf[i] + 110) / 90));
    g.beginPath(); g.strokeStyle = '#5FD3B4'; g.lineWidth = 2;
    let pk = 0, pi = 1;
    for (let x = 0; x < W; x++) {
      const i0 = Math.floor(x / W * nb), i1 = Math.max(i0 + 1, Math.floor((x + 1) / W * nb)); let m = 0;
      for (let i = i0; i < i1; i++) { const v = val(i); if (v > m) m = v; }
      const y = H - 30 - m * (H - 40); x ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
    for (let i = 2; i < nb; i++) if (buf[i] > pk || i === 2) { if (i === 2 || buf[i] > buf[pi]) pi = i; }
    // уточнення піку параболою
    const a = buf[pi - 1], b = buf[pi], c = buf[pi + 1] ?? b, d = (a - c) / (2 * (a - 2 * b + c) || 1), pf = (pi + d) * bw;
    const px = pf / rng * W; g.strokeStyle = '#F2A65A'; g.beginPath(); g.moveTo(px, 0); g.lineTo(px, H - 25); g.stroke();
    // водоспад
    const wg = wf.getContext('2d'); wg.drawImage(wf, 0, 0, wf.width, wf.height - 1, 0, 1, wf.width, wf.height - 1);
    const row = wg.createImageData(wf.width, 1);
    for (let x = 0; x < wf.width; x++) {
      const i0 = Math.floor(x / wf.width * nb), i1 = Math.max(i0 + 1, Math.floor((x + 1) / wf.width * nb)); let m = 0;
      for (let i = i0; i < i1; i++) { const v = val(i); if (v > m) m = v; }
      const o = x * 4; row.data[o] = Math.min(255, m * 2 * 255 - 80); row.data[o + 1] = Math.min(255, m * 300 - 60); row.data[o + 2] = Math.min(255, 90 + m * 200); row.data[o + 3] = 255;
    }
    wg.putImageData(row, 0, 0);
    // підписи: пік, CTCSS, DTMF
    const lvl = b, info = [];
    if (lvl > -75) {
      info.push(`Пік: <b>${pf.toFixed(pf < 400 ? 1 : 0)} Гц</b> (${lvl.toFixed(0)} дБ)`);
      if (pf > 60 && pf < 260) { const t = CT.reduce((x, y) => Math.abs(y - pf) < Math.abs(x - pf) ? y : x); if (Math.abs(t - pf) < 1.5) info.push(`субтон CTCSS ≈ <b>${t}</b>`); }
      const at = f => { const i = Math.round(f / bw); return Math.max(buf[i - 1], buf[i], buf[i + 1]); };
      const r = DR.map(at), cc = DC.map(at), ri = r.indexOf(Math.max(...r)), ci = cc.indexOf(Math.max(...cc));
      if (r[ri] > -60 && cc[ci] > -60 && r[ri] - Math.min(...r.filter((_, k) => k !== ri)) > 15) info.push(`DTMF: <b>${DK[ri][ci]}</b>`);
      if (Math.abs(pf - 1750) < 15) info.push('<b>тон 1750 Гц</b> (виклик репітера)');
    } else info.push('Тиша (немає звуку)');
    const el = document.getElementById('spi'); if (el) el.innerHTML = info.join(' · ');
    sp.raf = requestAnimationFrame(loop);
  }
  function renderSpec(m) {
    m.innerHTML = moreTabs() + `<div class="form">
      <div class="muted">Аналіз звуку з мікрофона телефону: піднесіть його до динаміка рації (або підключіть кабель). Показує спектр, «водоспад», частоту піку, субтон CTCSS, DTMF і тон 1750 Гц. Радіоспектр (ефір) рація через кабель не передає — для нього є вбудований аналізатор у прошивках F4HWN / egzumer.</div>
      <div class="chips" style="margin-top:8px">${[[300, 'Субтони 0–300 Гц'], [3000, 'Голос 0–3 кГц'], [6000, '0–6 кГц'], [12000, '0–12 кГц']].map(([v, l]) => `<button class="chip ${v === rng ? 'on' : ''}" data-sr="${v}">${l}</button>`).join('')}</div>
      <canvas id="spc" width="800" height="300" style="width:100%;border-radius:10px;margin-top:8px"></canvas>
      <canvas id="spw" width="800" height="300" style="width:100%;border-radius:10px;background:#000"></canvas>
      <div id="spi" class="box" style="min-height:24px">${sp ? '' : 'Натисніть «Старт»'}</div>
      <button class="btn ${sp ? '' : 'pri'}" id="spgo">${sp ? '⏹ Стоп' : '▶ Старт'}</button>
      <div class="box"><b>📶 Що приймає рація (через кабель)</b><div class="muted" style="margin-top:4px">Рівень сигналу на частоті, де зараз стоїть рація (або куди зупинилося сканування), у реальному часі. Перемкнути частоту чи «прогнати» діапазон через кабель рація не дозволяє — це вміє лише вбудований аналізатор у прошивках F4HWN / egzumer.</div>
        <div id="rsv" class="mono" style="font-size:28px;font-weight:700;margin-top:8px">${rs.on ? '…' : '—'}</div><div id="rsx" class="muted"></div>
        <canvas id="rsc" width="800" height="200" style="width:100%;border-radius:10px;background:#0d1117;margin-top:6px"></canvas>
        <button class="btn ${rs.on ? '' : 'pri'}" id="rsgo">${rs.on ? '⏹ Зупинити' : '▶ Слухати рацію'}</button></div></div>`;
    m.querySelectorAll('[data-sr]').forEach(b => b.onclick = () => { rng = +b.dataset.sr; localStorage.specR = rng; const on = !!sp; render(); if (on) { cancelAnimationFrame(sp.raf); loop(); } });
    $('#spgo').onclick = async () => { if (sp) { stop(); render(); } else { await start(); render(); if (sp) { cancelAnimationFrame(sp.raf); loop(); } } };
    if (sp) { cancelAnimationFrame(sp.raf); loop(); }
    $('#rsgo').onclick = () => {
      if (!window.Android || !Android.rssiStart) return alert('Працює лише в застосунку на телефоні');
      if (rs.on) { Android.rssiStop(); rs.on = false; } else { rs.on = true; rs.h = []; rlog = []; Android.rssiStart(); }
      render();
    };
    drawRs();
  }
  const rs = {on: false, h: []};
  const sUnit = d => d >= -73 ? 'S9+' + Math.round(d + 73) + ' дБ' : 'S' + Math.max(0, Math.min(9, Math.round((d + 127) / 6)));
  function drawRs() {
    const cv = document.getElementById('rsc'); if (!cv) return;
    const g = cv.getContext('2d'), W = cv.width, H = cv.height; g.fillStyle = '#0d1117'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#263040'; g.fillStyle = '#6b7685'; g.font = '18px sans-serif';
    for (let d = -130; d <= -40; d += 20) { const y = H - (d + 140) / 110 * H; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.fillText(d + ' дБм', 4, y - 3); }
    g.strokeStyle = '#5FD3B4'; g.lineWidth = 2; g.beginPath();
    rs.h.forEach((d, i) => { const x = W - (rs.h.length - 1 - i) * 3, y = H - (d + 140) / 110 * H; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
  }
  window.rssiData = function (r, noise, glitch) {
    const d = r / 2 - 160; rs.h.push(d); if (rs.h.length > 270) rs.h.shift();
    const v = document.getElementById('rsv'); if (v) { v.textContent = d.toFixed(1) + ' дБм · ' + sUnit(d); v.style.color = d > -100 ? '#5FD3B4' : d > -115 ? '#F2A65A' : '#6b7685'; }
    const x = document.getElementById('rsx'); if (x) x.textContent = (d > -110 ? 'Є сигнал' : 'Ефір порожній') + ' · шум ' + noise + ' · завади ' + glitch;
    drawRs();
  };
  const g = MENU.find(x => x[0] === 'Ефір'); if (g) g[1].push(['spec', '📈', 'Спектроаналізатор']);
  if (typeof DESC === 'object') DESC.spec = 'спектр звуку, водоспад, CTCSS, DTMF';
  window.addEventListener('DOMContentLoaded', () => {
    const _rm = renderMore;
    renderMore = function (m) { if (msub === 'spec') { $('#title').textContent = 'Спектроаналізатор'; return renderSpec(m); } stop(); _rm(m); };
    const _msg = radioMsg; radioMsg = function (t, done) { if (rs.on && done) { rs.on = false; if (!/зупинено/.test(t)) alert(t); if (tab === 'more' && msub === 'spec') render(); } return _msg(t, done); };
    const r0 = render; render = function () { if (!(tab === 'more' && msub === 'spec')) { if (sp) stop(); if (rs.on && window.Android && Android.rssiStop) { Android.rssiStop(); rs.on = false; } } return r0.apply(this, arguments); };
  });
  if (typeof CHANGES === 'object') CHANGES['4.9'] = ['Ефір → Спектроаналізатор: спектр і «водоспад» звуку з рації, частота піку, визначення субтону CTCSS, DTMF і тону 1750 Гц'];
})();
if (typeof CHANGES === 'object' && CHANGES['4.9']) CHANGES['4.9'].push('Спектроаналізатор: рівень сигналу з підключеної рації в реальному часі (дБм, S-метр, графік)');
