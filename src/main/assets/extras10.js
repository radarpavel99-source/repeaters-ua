// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ===== v4.4: Антени своїми руками — калькулятор та інструкції =====
(function () {
  const C = 299.792458;
  const cm = v => (v * 100).toFixed(1) + ' см';
  const Y433 = {mat: ['Траверса: суха дерев’яна рейка або пластикова труба 20 мм. Метал не підходить: він змінює розміри', 'Пруток Ø 4 мм: мідь, латунь або алюміній (зварювальний дріт чи пруток)', 'Кабель 50 Ом, до 3 м: RG-58, краще тонкий спінений; роз’єм під ваш приймач чи рацію', '3 феритові кільця або защіпки на кабель', 'Пластикова коробочка для точки живлення, термоклей або стяжки'],
      st: ['Наріжте елементи точно за кресленням. Похибка 1 мм припустима, 3 мм уже ні. Інша товщина прутка потребує інших довжин.', 'Розмітьте траверсу від рефлектора й просвердліть отвори 4 мм по одній лінії.', 'Вставте рефлектор і директори, середина кожного має бути посередині траверси. Закріпіть клеєм.', 'Вібратор складається з двох однакових половин із зазором 8 мм. Повна довжина із зазором — та, що на кресленні.', 'Припаяйте жилу кабелю до однієї половини, обплетення до другої. Виводи не довші за 1 см. Алюміній не паяється: стисніть гвинтами М3 з пелюстками.', 'Одягніть феритові кільця на кабель упритул до вібратора: без них кабель сам стає антеною, і напрямок псується.', 'Кабель ведіть уздовж траверси назад, за рефлектор, а тримайте антену ззаду.', 'Закрийте точку живлення коробочкою й залийте клеєм від вологи.', 'Перевірте КСХ на 430, 435 і 440 МГц: має бути до 1,5. Якщо краще внизу діапазону, вібратор трохи задовгий.', 'Для рацій і Meshtastic тримайте елементи вертикально.']};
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
    y433: {t: 'Яги 433: 5 елементів', fix: 1, d: 'Готове креслення на 430–440 МГц. Підсилення 10,7 dBi, назад на 18 дБ слабше, 50 Ом без узгодження. Для пеленгу, дальніх репітерів і Meshtastic 433.',
      calc: () => [['Рефлектор', '339 мм'], ['Вібратор (із зазором 8 мм)', '326 мм'], ['Директор 1 / 2 / 3', '303 / 301 / 294 мм'], ['Від рефлектора до вібратора', '142 мм'], ['до директорів', '227 / 416 / 572 мм'], ['Траверса', '640 мм']], ...Y433},
    y433s: {t: 'Яги 433: 3 елементи', fix: 1, d: 'Коротка, для рук і походу: траверса 36 см. Підсилення 7,9 dBi, назад на 17 дБ слабше, 50 Ом без узгодження.',
      calc: () => [['Рефлектор', '337 мм'], ['Вібратор (із зазором 8 мм)', '318 мм'], ['Директор', '284 мм'], ['Від рефлектора до вібратора', '159 мм'], ['до директора', '286 мм'], ['Траверса', '360 мм']], ...Y433},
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
      ${a.fix ? `<div data-zoomsvg style="background:#fff;border-radius:14px;overflow:hidden;margin:10px 0">${window.yagiSvg(ak).replace(/ width="\d+" height="\d+" font/, ' style="width:100%;height:auto;display:block" font')}</div><button class="btn" id="aPng">🖼 Зберегти креслення картинкою</button>` : ''}
      <div class="box"><b>${a.fix ? 'Розміри' : 'Калькулятор'}</b><div ${a.fix ? 'style="display:none"' : ''}>
        <label>Частота, МГц</label><input id="aF" inputmode="decimal" value="${f}">
        <div class="chips" style="margin-top:6px">${[['2 м', 145.5], ['70 см', 435], ['PMR', 446.1], ['APRS', 144.8], ['МКС', 145.8]].map(([n, v]) => `<button class="chip" data-af="${v}">${n} ${v}</button>`).join('')}</div>
        <label>Коефіцієнт укорочення провідника (тонкий дріт 0,97, пруток 4–6 мм 0,95, труба 0,93)</label><input id="aK" inputmode="decimal" value="${k}">
        ${ak === 'coax' ? `<label>Коефіцієнт укорочення кабелю</label><input id="aV" inputmode="decimal" value="${vf}">` : ''}
        <div class="muted" style="margin-top:8px">Довжина хвилі λ = ${cm(l)}</div></div>
        <table style="width:100%;margin-top:6px;font-size:16px">${res.map(([n, v]) => `<tr><td>${n}</td><td class="mono" style="text-align:right;font-weight:700;color:#5FD3B4">${typeof v === 'number' && v < 50 ? cm(v) : v}</td></tr>`).join('')}</table>
        <div class="muted" style="margin-top:6px">${a.fix ? 'Ріжте точно, без запасу. Розраховано програмою NEC-2 для прутка 4 мм, на залізі я цю антену не міряв.' : 'Розміри — стартові. Ріжте на 1–2 см довше й підганяйте за КСХ.'}</div></div>
      <div class="box"><b>Що потрібно</b><ul style="margin:6px 0 0 18px">${a.mat.map(x => `<li>${x}</li>`).join('')}</ul></div>
      <div class="box"><b>Покроково</b><ol style="margin:6px 0 0 18px">${a.st.map(x => `<li style="margin-bottom:4px">${x}</li>`).join('')}</ol></div>
      <div class="box"><b>Налаштування за КСХ</b><div class="muted" style="margin-top:4px">• Найкраще — NanoVNA (див. «Довідник»). Без нього — КСХ-метр між рацією й антеною, передача на малій потужності, коротко.<br>• Виміряйте КСХ на нижньому й верхньому краї діапазону. Якщо краще внизу — антена задовга, вкорочуйте. Якщо краще вгорі — антена закоротка, її треба подовжити (тому ріжте із запасом).<br>• КСХ до 1,5 — відмінно, до 2 — нормально для рації.<br>• Налаштовуйте антену на місці встановлення: поруч метал і стіни зсувають резонанс.</div></div>
      <button class="btn" id="aSh">📤 Поділитися розмірами</button></div>`;
    m.querySelectorAll('[data-ak]').forEach(b => b.onclick = () => { ak = b.dataset.ak; render(); });
    m.querySelectorAll('[data-af]').forEach(b => b.onclick = () => { LS.antF = b.dataset.af; render(); });
    const num = (id, key) => { const e = $(id); if (e) e.onchange = () => { const v = parseFloat(e.value.replace(',', '.')); if (v > 0) { LS[key] = v; render(); } }; };
    num('#aF', 'antF'); num('#aK', 'antK'); num('#aV', 'antV');
    if ($('#aPng')) $('#aPng').onclick = async () => { try { const u = await labPng(window.yagiSvg(ak), a.t), n = ak + '.png'; if (window.Android && Android.shareFile) Android.shareFile(n, u); else { const x = document.createElement('a'); x.href = u; x.download = n; x.click(); } } catch (e) { alert('Не вдалося: ' + e.message); } };
    $('#aSh').onclick = () => shareTxt('antenna.txt', a.t + ' — ' + f + (a.fix ? ' (430–440)' : '') + ' МГц\n' + res.map(([n, v]) => n + ': ' + (typeof v === 'number' && v < 50 ? cm(v) : v)).join('\n') + '\n\n' + a.st.map((x, i) => (i + 1) + '. ' + x).join('\n'));
  }
  window.openAnt = k => { ak = k; tab = 'more'; msub = 'ant'; detail = null; render(); scrollTo(0, 0); };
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
      out[n - 1] = {name: nmFit(g('Name')), rx, off: dup === '-' ? -ov : dup === '+' ? ov : 0, tone, txoff: dup === 'off',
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
      if (a && !document.getElementById('rfile')) a.closest('.row').insertAdjacentHTML('beforebegin', '<div class="row"><button class="btn pri" id="rfile" style="width:100%">📂 Записати файл з каналами в рацію</button></div><div class="muted" style="margin:-4px 16px 8px">CSV CHIRP, .cxf з CPS або .bin копія рації — одразу в рацію</div>');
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

// ===== v4.9: екран рації наживо (F4HWN SCREENSHOT) + розпізнавання частот =====
(function () {
  const BIG = [[252,254,254,6,6,6,6,254,254,252,63,127,127,96,96,96,96,127,127,63],[0,0,24,28,254,254,254,0,0,0,0,0,96,96,127,127,127,96,96,0],[28,30,30,6,6,6,134,254,254,124,96,112,120,124,110,103,99,97,96,96],[12,14,14,134,134,134,134,254,254,124,48,112,112,97,97,97,97,127,127,62],[128,192,224,112,56,28,14,254,254,254,15,15,15,12,12,12,12,127,127,127],[254,254,254,198,198,198,198,198,198,134,48,112,112,96,96,96,96,127,127,63],[248,252,254,198,198,198,198,198,198,128,63,127,127,96,96,96,96,127,127,63],[14,14,14,6,6,134,230,254,126,30,0,0,0,0,124,127,127,3,0,0],[124,254,254,134,134,134,134,254,254,124,63,127,127,97,97,97,97,127,127,63],[252,254,254,6,6,6,6,254,254,252,1,99,99,99,99,99,99,127,63,31]];
  let fb = null, on = false, cur = {}, found = JSON.parse(localStorage.scrFound || '[]');
  const bit = (x, y) => (fb[(y * 128 + x) >> 3] >> ((y * 128 + x) & 7)) & 1;
  const col = (x, s) => { let v = 0; for (let b = 0; b < 8; b++) v |= bit(x, s * 8 + b) << b; return v; };
  function ocr() {
    const out = [];
    for (let s = 1; s <= 6; s++) {
      const top = [], bot = []; for (let x = 0; x < 128; x++) { top[x] = col(x, s); bot[x] = col(x, s + 1); }
      const hits = [];
      for (let x = 0; x <= 118; x++) for (let d = 0; d < 10; d++) {
        let ok = true; for (let k = 0; k < 10 && ok; k++) ok = top[x + k] === BIG[d][k] && bot[x + k] === BIG[d][10 + k];
        if (ok) { hits.push([x, d]); break; }
      }
      if (hits.length < 3) continue;
      let str = String(hits[0][1]);
      for (let i = 1; i < hits.length; i++) {
        const gap = hits[i][0] - hits[i - 1][0];
        if (gap === 13) str += hits[i][1];
        else if (gap === 16 && bot[hits[i - 1][0] + 11] === 0x60 && top[hits[i - 1][0] + 11] === 0) str += '.' + hits[i][1];
        else { if (/\./.test(str)) out.push([s, str]); str = String(hits[i][1]); }
      }
      if (/\./.test(str)) out.push([s, str]);
    }
    return out.map(([s, t]) => [s, parseFloat(t)]).filter(([, f]) => f >= 18 && f <= 1300);
  }
  function draw() {
    const cv = document.getElementById('scv'); if (!cv || !fb) return;
    const g = cv.getContext('2d'), im = g.createImageData(128, 64);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) { const o = (y * 128 + x) * 4, p = bit(x, y); im.data[o] = p ? 20 : 202; im.data[o + 1] = p ? 20 : 205; im.data[o + 2] = p ? 20 : 190; im.data[o + 3] = 255; }
    g.putImageData(im, 0, 0);
  }
  function track() {
    const now = Date.now(), fs = ocr(), el = document.getElementById('scf');
    if (el) el.innerHTML = fs.length ? 'На екрані: ' + fs.map(([, f]) => '<b class="mono">' + f.toFixed(3) + '</b>').join(' · ') : 'Частоту на екрані не розпізнано';
    const seen = {};
    fs.forEach(([s, f]) => {
      seen[s] = 1; const c = cur[s];
      if (!c || Math.abs(c.f - f) > 1e-6) { if (window.airHop) airHop(s, c, f, now); cur[s] = {f, t: now, done: false}; }
      else if (!c.done && now - c.t > 2500) {   // частота тримається 2,5 с — сканування зупинилося на сигналі
        c.done = true; if (window.airHit) airHit(s, f, now);
        const last = found[0];
        if (!(last && Math.abs(last.f - f) < 1e-6 && now - last.t < 60000)) { found.unshift({f, t: now}); found = found.slice(0, 200); localStorage.scrFound = JSON.stringify(found); listF(); }
      }
    });
    Object.keys(cur).forEach(k => { if (!seen[k]) delete cur[k]; });
  }

  // ── Великий спектр (екран спектра F4HWN): підписи шрифтом 3x5 у рядку y=57, крива у рядках 16…48
  const F35 = {'0': [0x1e, 0x11, 0x0f], '1': [0x02, 0x1f, 0x00], '2': [0x19, 0x15, 0x12], '3': [0x11, 0x15, 0x0a], '4': [0x07, 0x04, 0x1f], '5': [0x17, 0x15, 0x09], '6': [0x1e, 0x15, 0x1d], '7': [0x19, 0x05, 0x03], '8': [0x1f, 0x15, 0x1f], '9': [0x17, 0x15, 0x0f], '.': [0x00, 0x10, 0x00]};
  const c35 = x => { let v = 0; for (let j = 0; j < 6; j++) if (x < 128) v |= bit(x, 57 + j) << j; return v; };
  function rd35(x0) {
    let t = '';
    for (let x = x0; x + 2 < 128; x += 4) {
      const g = [c35(x), c35(x + 1), c35(x + 2)]; const ch = Object.keys(F35).find(k => F35[k].every((v, i) => v === g[i]));
      if (!ch) break; t += ch;
    }
    return t;
  }
  let spPk = [];
  function spectrum() {
    const box = document.getElementById('spbox'); if (!box || !fb) return;
    const a = parseFloat(rd35(0)), b = parseFloat(rd35(93));
    if (!(a > 0 && b > a && b - a < 500)) { box.style.display = 'none'; return; }
    box.style.display = '';
    const lv = [];
    for (let x = 0; x < 128; x++) {
      let v = 0; for (let y = 16; y <= 48; y++) if (bit(x, y) && (bit(x, y + 1) || bit(x, y + 2))) { v = 48 - y; break; }
      lv.push(v);
    }
    const fx = x => a + (b - a) * x / 127;
    const cv = document.getElementById('spc'), g = cv.getContext('2d'), W = cv.width, H = cv.height, B = 50;
    g.fillStyle = '#0d1117'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#263040'; g.fillStyle = '#8b96a5'; g.font = '30px sans-serif';
    for (let i = 0; i <= 4; i++) { const x = i / 4 * (W - 1); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H - B); g.stroke(); const t = fx(i / 4 * 127).toFixed(3); g.textAlign = i === 0 ? 'left' : i === 4 ? 'right' : 'center'; g.fillText(t, x, H - 12); }
    const bw = W / 128;
    for (let x = 0; x < 128; x++) { const h = lv[x] / 32 * (H - B - 10); g.fillStyle = lv[x] > 20 ? '#F2A65A' : '#5FD3B4'; g.fillRect(x * bw, H - B - h, bw - 1, h); }
    // піки: локальні максимуми, помітно вищі за середній рівень
    const avg = lv.reduce((s, v) => s + v, 0) / 128; spPk = [];
    for (let x = 1; x < 127; x++) if (lv[x] >= avg + 6 && lv[x] >= lv[x - 1] && lv[x] > lv[x + 1]) spPk.push({x, v: lv[x], f: fx(x)});
    spPk.sort((p, q) => q.v - p.v); spPk = spPk.slice(0, 5);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 20px sans-serif';
    spPk.forEach(p => { const y = H - B - p.v / 32 * (H - B - 10); g.fillText('▼', p.x * bw + bw / 2, Math.max(20, y - 4)); });
    document.getElementById('spr').textContent = a.toFixed(5) + ' … ' + b.toFixed(5) + ' МГц · крок ' + ((b - a) / 127 * 1000).toFixed(1) + ' кГц/піксель';
    document.getElementById('spl').innerHTML = spPk.length ? spPk.map(p => `<button class="chip" data-spf="${p.f}">➕ ${p.f.toFixed(4)}</button>`).join(' ') : '<span class="muted">Піків немає</span>';
    document.querySelectorAll('[data-spf]').forEach(e => e.onclick = () => spAdd(+e.dataset.spf));
  }
  function spAdd(f) {
    found.unshift({f, t: Date.now()}); localStorage.scrFound = JSON.stringify(found.slice(0, 200)); listF();
    addChannels([{name: ('S' + f.toFixed(3)).slice(0, 10), rx: f, off: 0, tone: '', narrow: false, power: 0, txoff: !(f >= 144 && f <= 146 || f >= 430 && f <= 440)}]);
  }
  window.__spRead = () => [rd35(0), rd35(93), spPk];
  window.radioScreen = function (b64) {
    const s = atob(b64); fb = new Uint8Array(1024); for (let i = 0; i < 1024; i++) fb[i] = s.charCodeAt(i);
    draw(); track(); spectrum();
  };
  function listF() {
    const el = document.getElementById('scl'); if (!el) return;
    const g = {}; found.forEach(x => { const k = x.f.toFixed(5); (g[k] = g[k] || {f: x.f, n: 0, t: x.t}).n++; });
    const l = Object.values(g).sort((a, b) => b.t - a.t);
    el.innerHTML = l.length ? l.map((x, i) => `<div class="freq"><div><div class="mono" style="font-size:20px;font-weight:700">${x.f.toFixed(4)}</div><div class="muted">${new Date(x.t).toLocaleString('uk-UA', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'})} · разів: ${x.n}</div></div><button class="chip" data-sadd="${x.f}">➕ У канали</button></div>`).join('') : '<div class="muted">Поки нічого. Запустіть сканування на рації — частоти, на яких воно зупиняється (є сигнал), з’являться тут.</div>';
    el.querySelectorAll('[data-sadd]').forEach(b => b.onclick = () => { const f = +b.dataset.sadd; addChannels([{name: ('S' + f.toFixed(3)).slice(0, 10), rx: f, off: 0, tone: '', narrow: f >= 446 && f < 446.2, power: 0, txoff: !(f >= 144 && f <= 146 || f >= 430 && f <= 440)}]); });
  }
  function renderScr(m) {
    m.innerHTML = moreTabs() + `<div class="form">
      <div class="muted">Екран рації на телефоні в реальному часі. Застосунок читає частоту з екрана, і коли сканування зупиняється на сигналі, записує її в список нижче — звідти можна додати в канали.<br><b>Прошивка визначається сама:</b> F4HWN зі SCREENSHOT — показує екран і ловить частоти; інші (стокова, Каріна тощо) — показує рівень сигналу, якщо прошивка його віддає. Рацію підключіть кабелем і ввімкніть звичайно.</div>
      <canvas id="scv" width="128" height="64" style="width:100%;image-rendering:pixelated;border-radius:8px;background:#cacdbe;margin-top:8px"></canvas>
      <div id="spbox" style="display:none;margin-top:8px"><b>📊 Спектр з рації</b> <span class="muted" id="spr"></span>
        <canvas id="spc" width="1024" height="440" style="width:100%;border-radius:8px;margin-top:4px"></canvas>
        <div class="muted">Торкніться графіка, щоб узяти частоту. Піки (▼) — одним натиском у канали:</div><div id="spl"></div></div>
      <div id="scf" class="box">${on ? '' : 'Натисніть «Показати екран»'}</div>
      <button class="btn ${on ? '' : 'pri'}" id="scgo">${on ? '⏹ Зупинити' : '📺 Показати екран'}</button>
      <div class="box mono" id="rlog" style="font-size:13px;white-space:pre-wrap">${esc(rlog.join('\n')) || ''}</div>
      <h3 style="margin:14px 0 4px">Знайдені частоти</h3><div id="scl" class="list"></div>
      <div class="row"><button class="btn" id="scsh">📤 Зберегти список (CSV)</button><button class="btn" id="sccl">🗑 Очистити</button></div></div>`;
    $('#scgo').onclick = () => {
      if (!window.Android || !Android.screenStart) return alert('Працює лише в застосунку на телефоні');
      if (on) { Android.screenStop(); on = false; } else { on = true; rlog = []; cur = {}; Android.screenStart(); }
      render();
    };
    $('#scsh').onclick = () => shareTxt('found_freqs.csv', 'Location,Name,Frequency,Duplex,Offset,Tone,rToneFreq,cToneFreq,DtcsCode,DtcsPolarity,Mode,TStep,Skip,Comment\n' +
      [...new Set(found.map(x => x.f.toFixed(5)))].map((f, i) => [i, 'S' + (+f).toFixed(3), (+f).toFixed(6), '', '0.000000', '', 88.5, 88.5, '023', 'NN', 'FM', '12.50', '', 'знайдено сканом ' + new Date(found.find(x => x.f.toFixed(5) === f).t).toLocaleString('uk-UA').replace(/,/g, '')].join(',')).join('\n'));
    $('#sccl').onclick = () => { if (confirm('Очистити список знайдених частот?')) { found = []; localStorage.scrFound = '[]'; listF(); } };
    const sc = document.getElementById('spc');
    sc.onclick = e => { const r = sc.getBoundingClientRect(), a = parseFloat(rd35(0)), b = parseFloat(rd35(93)); if (!(b > a)) return; const f = a + (b - a) * Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); if (confirm('Додати ' + f.toFixed(4) + ' МГц у канали?')) spAdd(Math.round(f * 2000) / 2000); };
    draw(); listF(); spectrum();
  }
  const g = MENU.find(x => x[0] === 'Рація'); if (g) g[1].push(['scr', '📺', 'Екран рації наживо']);
  if (typeof DESC === 'object') DESC.scr = 'що сканує рація, знайдені частоти';
  window.addEventListener('DOMContentLoaded', () => {
    const _rm = renderMore;
    renderMore = function (m) { if (msub === 'scr') { $('#title').textContent = 'Екран рації наживо'; return renderScr(m); } _rm(m); };
    const r0 = render; render = function () { if (on && !(tab === 'more' && msub === 'scr') && window.Android && Android.screenStop) { Android.screenStop(); on = false; } return r0.apply(this, arguments); };
    const _msg = radioMsg; radioMsg = function (t, done) { if (on && done) on = false; return _msg(t, done); };
  });
  window.scrFallback = function (fw) {
    const el = document.getElementById('scf');
    if (el) el.innerHTML = 'Прошивка: <b>' + esc(fw) + '</b> — екран не транслює.<br>Режим рівня сигналу: <span id="scr2" class="mono">…</span>';
    const c = document.getElementById('scv'); if (c) c.style.display = 'none';
  };
  const _rd = window.rssiData;
  window.rssiData = function (r, n, g) {
    if (_rd) try { _rd(r, n, g); } catch (e) {}
    const el = document.getElementById('scr2'); if (!el) return;
    const d = r / 2 - 160, s = d <= -73 ? Math.max(0, Math.round((d + 127) / 6)) : 9;
    el.innerHTML = '<span style="font-size:22px;font-weight:700">' + d.toFixed(1) + ' дБм</span> · S' + s + (d > -73 ? '+' + Math.round(d + 73) : '') +
      '<div style="height:10px;background:#333;border-radius:5px;margin-top:4px"><div style="height:10px;border-radius:5px;background:' + (d > -100 ? '#4c4' : '#888') + ';width:' + Math.min(100, Math.max(0, (d + 130) / 80 * 100)) + '%"></div></div>' +
      (d > -100 ? '<b>Є сигнал!</b> Подивіться частоту на рації.' : 'Тиша');
  };
  window.__scrOcr = () => ocr();
  if (typeof CHANGES === 'object') CHANGES['5.0'] = ['Рація → Екран рації наживо (F4HWN): що сканує рація видно на телефоні; частоти, де сканування зупинилося, зберігаються в список — у канали або CSV', 'Автовизначення прошивки: якщо екран не транслюється (стокова, Каріна…), показується рівень сигналу']; if (typeof CHANGES === 'object') CHANGES['5.2'] = ['Великий спектр на телефоні: увімкніть спектр на рації з F4HWN — у «Екран рації наживо» він показується на весь екран з підписами частот, піки й частоту під пальцем можна додати в канали']; if (typeof CHANGES === 'object') CHANGES['5.1'] = ['Рівень сигналу: замість «тайм-аут» — зрозуміле пояснення, якщо прошивка його не підтримує'];
})();
// ── Прошивки для UV-K1 / K5 V3: вбудовані, з GitHub, пакети F4HWN v7 і мультизавантаження
(function () {
  const REPO = 'armel/uv-k1-k5v3-firmware-custom';
  const BUILT = [
    {f: 'fw/k1.stock.v7.03.01.bin', n: '🏭 Заводська UV-K1 v7.03.01', d: 'оригінальна прошивка Quansheng — повернення «як з коробки»', ver: '7.03.01', sn: 'Stock'},
    {f: 'fw/k1.stock.v7.02.02.bin', n: '🏭 Заводська UV-K1 v7.02.02', d: 'попередня оригінальна версія', ver: '7.02.02', sn: 'Stock'},
    {f: 'fw/f4hwn.fusion.v7.0.0.bin', n: 'F4HWN Fusion v7.0.0', d: 'з екраном і спектром на телефоні, мультизавантаження', ver: 'v7.0.0', sn: 'Fusion'},
    {f: 'fw/f4hwn.fusion.v8.0.0-ua.bin', n: 'F4HWN Fusion v8.0.0 українською', d: 'те саме з українським меню й назвами каналів; переклад — PavelRadar. На справжній рації ще не перевірено: спершу збережіть копію калібрування', ver: 'v8.0.0', sn: 'Fusion'},
    {f: 'fw/gogufw.v5.1.0-ua.bin', n: '✉ GOGUFW 5.1.0 з повідомленнями, українською', d: 'листи з рації на рацію, на основі F4HWN 7. Для UV-K1 і K5 V3. Автор прошивки Gogu-Qs, переклад — PavelRadar. На справжній рації ще не перевірено: спершу збережіть копію калібрування', ver: 'v5.1.0', sn: 'GOGUFW'},
    {f: 'fw/f4hwn.service.v7.0.0.bin', n: 'F4HWN Service v7.0.0', d: 'сервісна збірка (калібрування, тести)', ver: 'v7.0.0', sn: 'Service'},
    {f: 'fw/ukraine.v1.0.1.bin', n: 'Ukraine v1.0.1', d: 'на основі F4HWN v7.0.0', ver: 'v1.0.1', sn: 'Ukraine'},
    {f: 'fw/karina-k1.packed.bin', n: 'Каріна 22.11 для UV-K1', d: 'шифрований файл — розпаковується автоматично; без мультизавантаження', ver: '22.11', sn: 'Karina'},
    {f: 'fw/karina-k1-ua.packed.bin', n: 'Каріна 22.11 українською для UV-K1', d: 'та сама Каріна з українським меню й назвами каналів; переклад — PavelRadar. На справжній рації ще не перевірено: спершу збережіть копію калібрування', ver: '22.11', sn: 'Karina'},
    {f: 'fw/karina-v3.packed.bin', n: 'Каріна 22.11 (v3, для K5 V3)', d: 'шифрований файл — розпаковується автоматично; без мультизавантаження', ver: '22.11', sn: 'Karina'},
    {f: 'fw/karina-v3-ua.packed.bin', n: 'Каріна 22.11 українською (v3, для K5 V3)', d: 'та сама Каріна з українським меню й назвами каналів; переклад — PavelRadar. На справжній рації ще не перевірено: спершу збережіть копію калібрування', ver: '22.11', sn: 'Karina'},
    {f: 'fw/karina-k5-ua.packed.bin', n: 'Каріна 02.11 українською для UV-K5, K5(8), K6', d: 'та сама Каріна з українським меню й назвами каналів; переклад — PavelRadar. На справжній рації ще не перевірено: спершу збережіть копію калібрування', ver: '02.11', sn: 'Karina'},
    {f: 'fw/karina-k5.packed.bin', n: 'Каріна 02.11 для UV-K5, K5(8), K6', d: 'оригінал англійською, щоб було на що повернутися', ver: '02.11', sn: 'Karina'}];
  const le = (u, o) => (u[o] | u[o + 1] << 8 | u[o + 2] << 16 | u[o + 3] << 24) >>> 0;
  // Пакет F4HWN v7: програма + шрифти/меню + 16 байт трейлера «FWAT»
  window.fwSplit = function (u) {
    if (u.length < 64) return null; const t = u.length - 16;
    if (le(u, t) !== 0x54415746) return null; const a = le(u, t + 4), b = le(u, t + 8);
    if (a + b !== t || !a || b < 32) return null; return {img: u.subarray(0, a), pack: u.subarray(a, t)};
  };
  const _chk = fwCheck;
  fwCheck = function (u) { const p = fwSplit(u); return _chk(p ? p.img : u); };
  const b64 = u => { let s = ''; for (let j = 0; j < u.length; j += 8192) s += String.fromCharCode.apply(null, u.subarray(j, j + 8192)); return btoa(s); };
  function setFw(name, u, meta) {
    const pk = fwCheck(u) ? k10Unpack(u) : null; if (pk) { u = pk.img; name += ' (розпаковано)'; }
    const e = fwCheck(u); if (e) { alert(e); return; }
    window._fw = {name, b: u, meta: meta || {}}; render();
  }
  window.__setFw = setFw;
  async function getFusion(btn) {
    const info = document.getElementById('fwi');
    try {
      btn.disabled = true; info.textContent = 'Шукаю найновішу F4HWN Fusion…';
      const l = await (await fetch('https://api.github.com/repos/' + REPO + '/contents/archive')).json();
      if (!Array.isArray(l)) throw new Error('GitHub не відповів (спробуйте пізніше)');
      const v = n => (n.match(/^f4hwn\.fusion\.v(\d+)\.(\d+)\.(\d+)\.bin$/) || []).slice(1).map(Number);
      const c = l.filter(x => v(x.name).length).sort((a, b) => { const p = v(a.name), q = v(b.name); return q[0] - p[0] || q[1] - p[1] || q[2] - p[2]; })[0];
      if (!c) throw new Error('Файл прошивки не знайдено');
      info.textContent = 'Завантажую ' + c.name + '…';
      const u = new Uint8Array(await (await fetch(c.download_url)).arrayBuffer());
      setFw(c.name + ' (з GitHub)', u, {sn: 'Fusion', ver: 'v' + v(c.name).join('.')});
    } catch (er) { info.textContent = 'Не вдалося: ' + er.message; btn.disabled = false; }
  }
  window.slotList = function (j) {
    const el = document.getElementById('fwsl'); if (!el) return;
    const a = JSON.parse(j);
    el.innerHTML = a.map(o => `<div>Слот ${o.slot}: ${o.status === 0 ? '<b>' + esc(o.name || '?') + '</b> ' + esc(o.ver || '') + ' · ' + (o.size / 1024).toFixed(1) + ' КБ' : '<span class="muted">порожній</span>'}</div>`).join('');
  };
  window.addEventListener('DOMContentLoaded', () => {
    const _rf = renderFw;
    renderFw = function (m) {
      _rf(m);
      const f = document.getElementById('fwf'); if (!f) return;
      const d = document.createElement('div'); d.className = 'box';
      d.innerHTML = '<b>📦 Прошивки для UV-K1 / UV-K5 V3</b><div class="muted" style="margin:4px 0">Лише для K1 і K5 V3 — на старий UV-K5 не шити!</div>' +
        BUILT.map((x, i) => `<button class="btn" style="margin:3px 0;text-align:left" data-bfw="${i}"><b>${esc(x.n)}</b><br><span class="muted" style="font-size:12px">${esc(x.d)}</span></button>`).join('') +
        '<button class="btn" id="fwfu">⬇ Найновіша F4HWN Fusion з GitHub</button>';
      f.parentNode.insertBefore(d, f);
      d.querySelectorAll('[data-bfw]').forEach(b => b.onclick = () => {
        const x = BUILT[+b.dataset.bfw];
        if (!window.Android || !Android.assetB64) return alert('Працює лише в застосунку на телефоні');
        const s = atob(Android.assetB64(x.f)); const u = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) u[k] = s.charCodeAt(k);
        setFw(x.n, u, x);
      });
      document.getElementById('fwfu').onclick = e => getFusion(e.target);
      const pk = window._fw && fwSplit(_fw.b);
      const info = document.getElementById('fwi');
      if (pk && info) info.innerHTML += `<br>Пакет F4HWN v7: програма ${(pk.img.length / 1024).toFixed(1)} КБ + шрифти й меню ${(pk.pack.length / 1024).toFixed(1)} КБ. «⚡ Прошити» запише обидві частини (друга — після перезапуску рації).`;
      // мультизавантаження
      const go = document.getElementById('fwgo'); if (!go) return;
      const mb = document.createElement('div'); mb.className = 'box';
      mb.innerHTML = `<b>🔀 Мультизавантаження (F4HWN v7)</b><div class="muted" style="margin:4px 0">Рація з F4HWN Fusion / Service v7 зберігає до 4 прошивок у своїй пам'яті і дає вибрати потрібну в меню рації — без кабелю. Рацію ввімкніть <b>звичайно</b> (не в режимі прошивки). Сюди — лише прошивки F4HWN v7 (Fusion, Service, Ukraine): Каріна не має цього меню, і повернутись з неї можна тільки перепрошивкою.</div>
        <div class="row"><select id="fwsn">${[1, 2, 3, 4].map(n => `<option value="${n}">Слот ${n}</option>`).join('')}</select>
        <button class="btn" id="fwsw" ${pk ? '' : 'disabled'}>📥 Записати в слот</button></div>
        <div class="row"><button class="btn" id="fwss">📋 Що в слотах</button><button class="btn" id="fwas" ${pk ? '' : 'disabled'}>📝 Дописати шрифти й меню</button></div>
        <div id="fwsl" class="muted"></div>`;
      go.parentNode.insertBefore(mb, go.nextSibling);
      const need = () => { if (!window.Android || !Android.fwSlots) { alert('Працює лише в застосунку на телефоні'); return false; } rlog = []; return true; };
      $('#fwss').onclick = () => need() && Android.fwSlots();
      $('#fwas').onclick = () => need() && Android.fwAssets(JSON.stringify({b64: b64(_fw.b)}));
      $('#fwsw').onclick = () => {
        const sl = +$('#fwsn').value, mt = _fw.meta || {};
        if (!confirm(`Записати «${_fw.name}» у слот ${sl}?\nТе, що там було, зітреться. Поточна прошивка рації не зміниться.`)) return;
        need() && Android.fwSlot(JSON.stringify({b64: b64(_fw.b), slot: sl, name: (mt.sn || _fw.name).slice(0, 15), ver: (mt.ver || '').slice(0, 15)}));
      };
    };
  });
  if (typeof CHANGES === 'object') CHANGES['5.5'] = ['Додано прошивку Каріна 22.11 для UV-K1'];; CHANGES['6.0'] = ['Прошивка рації: заводські прошивки UV-K1 7.03.01 і 7.02.02 — повернення на оригінал однією кнопкою']; CHANGES['5.9'] = ['Запис каналів і налаштувань у рацію з прошивкою Каріна']; CHANGES['5.8'] = ['Запис каналів і налаштувань у рацію з прошивкою F4HWN (зокрема v7)']; CHANGES['5.7'] = ['Прошивка: якщо рація перезапустилась посеред запису — застосунок сам починає запис заново (до 6 спроб)']; CHANGES['5.6'] = ['Прошивка K1 / K5 V3 / K10: довше очікування й до 12 повторів сторінки — менше збоїв «Збій на сторінці…»']; CHANGES['5.4'] = ['Прошивка рації: вбудовані прошивки для UV-K1 — F4HWN Fusion 7.0.0, Service 7.0.0, Ukraine 1.0.1, Каріна 22.11', 'Пакети F4HWN v7: прошивка в два етапи — програма, потім шрифти й меню', 'Мультизавантаження: запис прошивок у слоти 1–4 рації, перегляд слотів', 'Виправлено: прошивка UV-K1 помилково вважалась прошивкою для K10'];
})();
