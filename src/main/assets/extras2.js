// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ===== Друга частина: шаблон рації, порівняння копій, маршрут, режим дороги, обмін базою,
// тренування, Морзе, калькулятори, таймер передачі, нагадування, віджет, позивний =====

// ---------- Позивний: перше налаштування й показ у шапці ----------
function callHeader() {
  const c = myCall(), h = document.getElementById('callh');
  if (h) h.textContent = c ? c : 'Позивний не вказано';
}
function askCallOnce() {
  if (myCall() || localStorage.callAsked) return;
  localStorage.callAsked = '1';
  const ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;background:#000c;z-index:9000;display:flex;align-items:center;justify-content:center;padding:20px';
  ov.innerHTML = `<div class="box" style="margin:0;width:100%;max-width:360px"><h2 style="margin:0 0 8px">Ваш позивний</h2>
  <div class="muted" style="margin-bottom:8px">Його підставлятимуть MAYDAY, інструкція з виходу в ефір, журнал і ADIF, тренажер Морзе й нагадування. Змінити можна в Ще → Налаштування.</div>
  <input id="fcall" placeholder="UR0ABC" autocapitalize="characters">
  <p style="display:flex;gap:8px"><button class="btn pri" id="fcok">Зберегти</button><button class="btn" id="fcno">Пізніше</button></p></div>`;
  document.body.appendChild(ov);
  ov.querySelector('#fcok').onclick = () => { const c = ov.querySelector('#fcall').value.trim().toUpperCase();
    if (c && !/^[A-Z0-9/]{3,12}$/.test(c)) return alert('Позивний латиницею й цифрами, напр. UR0ABC');
    localStorage.prof = JSON.stringify({...prof(), call: c}); ov.remove(); callHeader(); render(); };
  ov.querySelector('#fcno').onclick = () => ov.remove();
}
function callField() {
  return `<label>Мій позивний (підставляється в MAYDAY, інструкцію, журнал, ADIF, Морзе, нагадування)</label>
  <div style="display:flex;gap:8px"><input id="scall" value="${esc(myCall())}" placeholder="UR0ABC" autocapitalize="characters"><button class="btn pri" id="scok" style="flex:0 0 110px">Зберегти</button></div>`;
}
function bindCallField() {
  const b = document.getElementById('scok'); if (!b) return;
  b.onclick = () => { const c = $('#scall').value.trim().toUpperCase();
    if (c && !/^[A-Z0-9/]{3,12}$/.test(c)) return alert('Позивний латиницею й цифрами, напр. UR0ABC');
    localStorage.prof = JSON.stringify({...prof(), call: c}); callHeader(); alert('Збережено: ' + (c || 'без позивного')); };
}

// ---------- Розширена вкладка «Ще» ----------
const MORE2 = [['route','Маршрут'],['share','Обмін базою'],['learn','Тренування'],['morse','Морзе'],['calc','Калькулятори'],['rem','Сеанси']];
const _moreTabs1 = moreTabs;
moreTabs = function () {
  return _moreTabs1().replace('</div>', MORE2.map(([k, l]) => `<button class="chip ${k === msub ? 'on' : ''}" data-ms="${k}">${l}</button>`).join('') + '</div>');
};
const _renderMore1 = renderMore;
renderMore = function (m) {
  const F = {route: renderRoute, share: renderShare, learn: renderLearn, morse: renderMorse, calc: renderCalc, rem: renderRem};
  if (F[msub]) { $('#title').textContent = (MORE2.find(x => x[0] === msub) || [])[1]; F[msub](m); bindMoreTabs(m); return; }
  _renderMore1(m);
  if (msub === 'set') { $('.form').insertAdjacentHTML('afterbegin', callField()); bindCallField(); }
  if (msub === 'bk') addCompare(m);
};

// ---------- 2. Шаблон «чиста рація» ----------
function cleanTemplate(nRep) {
  const ch = [], add = (name, rx, o = {}) => ch.push({name, rx, off: 0, tone: '', narrow: false, am: false, power: 2, scan1: true, scan2: false, txoff: false, ...o});
  add('CALL 2M', 145.5); add('CALL 70', 433.5);
  all().filter(analog).map(r => ({...r, d: dist(me, r)})).sort((a, b) => a.d - b.d).slice(0, nRep)
    .forEach(r => add(String(r.call).slice(0, 10), +r.rx, {off: +r.off || 0, tone: normTone(r.tone)}));
  for (let i = 0; i < 8; i++) add('PMR ' + (i + 1), +(446.00625 + i * 0.0125).toFixed(5), {narrow: true, txoff: true, scan1: false, scan2: true});
  add('LPD 1', 433.075, {narrow: true, txoff: true, scan1: false, scan2: true});
  add('MARINE 16', 156.8, {txoff: true, scan1: false, scan2: true});
  add('AIR 121.5', 121.5, {am: true, txoff: true, scan1: false, scan2: true});
  return ch.map((c, i) => ({...c, n: i + 1}));
}
function applyTemplate() {
  if (!rch) return alert('Спершу зчитайте канали з рації (кнопка «Зчитати з рації»).');
  const k = prompt('Скільки найближчих репітерів додати? (1–60)', '20'); if (k === null) return;
  const list = cleanTemplate(Math.max(1, Math.min(60, parseInt(k) || 20)));
  if (!confirm(`Шаблон: ${list.length} каналів — виклик 145.500/433.500, ${list.length - 13} найближчих репітерів, PMR 1–8, LPD 1, морський 16 і авіаційний 121.5 (останні — лише прийом, передачу вимкнено). Інші канали рації буде очищено. Продовжити?`)) return;
  applySet(list, true);
}

// ---------- 3. Порівняння двох резервних копій ----------
function addCompare(m) {
  const list = window.Android && Android.listBackups ? JSON.parse(Android.listBackups()) : [];
  if (list.length < 2) return;
  const opt = list.slice().reverse().map(b => `<option value="${esc(b.name)}">${new Date(b.time).toLocaleString('uk-UA')}</option>`).join('');
  m.insertAdjacentHTML('beforeend', `<div class="box"><b>Порівняти дві копії</b><label>Стара</label><select id="cmpA">${opt}</select><label>Нова</label><select id="cmpB">${opt}</select>
  <p><button class="btn" id="cmpGo">Порівняти</button></p><div id="cmpOut" class="mono" style="font-size:13px;line-height:1.6"></div></div>`);
  $('#cmpA').selectedIndex = 1;
  $('#cmpGo').onclick = () => {
    const A = JSON.parse(Android.backupChannels($('#cmpA').value)), B = JSON.parse(Android.backupChannels($('#cmpB').value)), out = [];
    const t = c => c ? `${c.name || '—'} ${fmtF(c.rx)}${c.off ? ' ' + c.off : ''}${c.tone ? ' ' + toneShort(c.tone) : ''}` : 'порожньо';
    for (let n = 1; n <= 200; n++) { const a = A.find(c => c.n === n), b = B.find(c => c.n === n);
      if (!a && !b) continue; if (a && b && sameCh(a, b) && !!a.txoff === !!b.txoff) continue;
      out.push(`<b>${n}</b>: ${esc(t(a))} → <span style="color:#F2A65A">${esc(t(b))}</span>`); }
    $('#cmpOut').innerHTML = out.join('<br>') || 'Канали однакові';
  };
}

// ---------- 4. Маршрут ----------
let route = JSON.parse(localStorage.route || '[]'), routeW = +localStorage.routeW || 15;
function distToSeg(p, a, b) {
  const kx = 111.32 * Math.cos(p.lat * Math.PI / 180), ky = 110.57;
  const ax = (a.lon - p.lon) * kx, ay = (a.lat - p.lat) * ky, bx = (b.lon - p.lon) * kx, by = (b.lat - p.lat) * ky;
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
  return {d: Math.hypot(ax + t * dx, ay + t * dy), t};
}
function routeRepeaters() {
  if (route.length < 2) return [];
  let acc = 0; const segLen = route.slice(1).map((b, i) => dist(route[i], b)), out = [];
  for (const r of all()) {
    let best = null, along = 0;
    route.slice(1).forEach((b, i) => { const s = distToSeg(r, route[i], b), pos = along + s.t * segLen[i]; if (!best || s.d < best.d) best = {d: s.d, pos}; along += segLen[i]; });
    if (best.d <= routeW) out.push({...r, off_route: best.d, pos: best.pos});
  }
  return out.sort((a, b) => a.pos - b.pos);
}
function renderRoute(m) {
  const reps = routeRepeaters(), total = route.slice(1).reduce((s, b, i) => s + dist(route[i], b), 0);
  m.innerHTML = moreTabs() + `<div class="note">Торкайтеся карти, щоб поставити точки маршруту по порядку. Застосунок знайде репітери вздовж дороги.</div>
  <div id="rmap" style="height:300px;margin:0 16px;border-radius:14px;overflow:hidden"></div>
  <div class="form"><div style="display:flex;gap:8px;align-items:end"><div style="flex:1"><label>Смуга вздовж маршруту, км</label><input id="rw" inputmode="numeric" value="${routeW}"></div>
  <button class="btn" id="rundo" style="flex:1">Прибрати точку</button><button class="btn" id="rclr" style="flex:1">Очистити</button></div>
  <p class="muted">Точок: ${route.length} · довжина ~${Math.round(total)} км · репітерів: ${reps.length} (аналогових ${reps.filter(analog).length})</p>
  <p><button class="btn pri" id="rset" ${reps.filter(analog).length ? '' : 'disabled'}>Зробити набір каналів «Маршрут»</button></p></div>
  <div class="list">${reps.map(r => `<button class="card" data-id="${esc(r.id)}"><div class="km"><b class="mono">${Math.round(r.pos)}</b><span>км шляху</span></div>
  <div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between"><b>${esc(r.call)}</b><span class="muted">${esc(r.mode)}</span></div>
  <div class="mono f">${fmtF(r.rx)} <span class="sh">${r.off || ''}</span></div><div class="muted">${r.tone ? esc(toneTxt(r.tone)) + ' · ' : ''}${esc(r.city)} · ${fmtKm(r.off_route)} км від дороги</div></div></button>`).join('')}</div>`;
  const rm = L.map('rmap').setView(route.length ? [route[0].lat, route[0].lon] : [me.lat, me.lon], 7);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 18, attribution: '© OpenStreetMap'}).addTo(rm);
  if (route.length) { L.polyline(route.map(p => [p.lat, p.lon]), {color: '#4DA3FF', weight: 4}).addTo(rm); route.forEach((p, i) => L.circleMarker([p.lat, p.lon], {radius: 6, color: '#fff', fillColor: '#4DA3FF', fillOpacity: 1}).bindTooltip(String(i + 1)).addTo(rm)); }
  reps.forEach(r => L.circleMarker([r.lat, r.lon], {radius: 5, color: colorOf(r), fillOpacity: .9}).addTo(rm));
  if (route.length > 1) rm.fitBounds(route.map(p => [p.lat, p.lon]), {padding: [20, 20]});
  rm.on('click', e => { route.push({lat: e.latlng.lat, lon: e.latlng.lng}); localStorage.route = JSON.stringify(route); render(); });
  $('#rw').onchange = () => { routeW = Math.max(1, Math.min(100, parseInt($('#rw').value) || 15)); localStorage.routeW = routeW; render(); };
  $('#rundo').onclick = () => { route.pop(); localStorage.route = JSON.stringify(route); render(); };
  $('#rclr').onclick = () => { route = []; localStorage.route = '[]'; render(); };
  $('#rset').onclick = () => {
    const list = [{name: 'CALL 2M', rx: 145.5, off: 0, tone: ''}].concat(reps.filter(analog).slice(0, 199))
      .map((r, i) => ({n: i + 1, name: String(r.name || r.call).slice(0, 10), rx: +r.rx, off: +r.off || 0, tone: normTone(r.tone), narrow: false, am: false, power: 2, scan1: true, scan2: false}));
    sets['Маршрут'] = list; saveSets(); alert('Набір «Маршрут» збережено: ' + list.length + ' каналів. Застосувати — Ще → Набори.');
  };
  m.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { detail = b.dataset.id; tab = 'list'; render(); });
}

// ---------- 5. Режим дороги: голосові підказки ----------
let roadOn = false, roadLast = '';
function roadTick() {
  if (!roadOn) return;
  const f = covBand === '70 см' ? 438.8 : 145.6;
  const r = all().filter(analog).map(x => ({...x, d: dist(me, x)})).sort((a, b) => a.d - b.d)[0];
  if (!r) return;
  const k = rangeKm(r.rx < 200 ? ANT[0].g2 : ANT[0].g70, r.rx, r.hgt);
  const key = r.id + (r.d <= k ? 'in' : 'out');
  if (r.d <= k && key !== roadLast) {
    roadLast = key;
    const t = `${r.call.split('').join(' ')}. ${String(r.rx).replace('.', ' крапка ')}. ${r.tone ? (isDcs(normTone(r.tone)) ? 'код ' + normTone(r.tone).slice(1, 4) : 'тон ' + String(r.tone).replace('.', ' крапка ')) : 'без тону'}. ${r.d < 1 ? 'менше кілометра' : Math.round(r.d) + ' кілометрів'}.`;
    if (window.Android && Android.speak) Android.speak(t);
    const el = document.getElementById('roadInfo'); if (el) el.textContent = `${r.call} ${fmtF(r.rx)} ${toneTxt(r.tone)} · ${fmtKm(r.d)} км`;
  }
  updWidget();
}
function roadButton() {
  return `<div class="row"><button class="btn ${roadOn ? 'pri' : ''}" id="road">${roadOn ? 'Режим дороги: увімкнено' : 'Режим дороги (голосові підказки)'}</button></div>
  ${roadOn ? '<div class="note" id="roadInfo">Чекаю на зону репітера…</div><div class="note">Працює, поки застосунок відкритий на екрані. Екран не гасне.</div>' : ''}`;
}
function bindRoad() {
  const b = document.getElementById('road'); if (!b) return;
  b.onclick = () => { roadOn = !roadOn; roadLast = ''; if (window.Android && Android.keepOn) Android.keepOn(roadOn); if (roadOn && window.Android && Android.speak) Android.speak('Режим дороги увімкнено'); render(); roadTick(); };
}
setInterval(roadTick, 15000);

// ---------- 6. Додавання репітера довгим натисканням на карті ----------
function bindMapLongPress(map) {
  map.on('contextmenu', e => {
    if (!confirm(`Додати репітер у точці ${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}?`)) return;
    window._preLL = e.latlng; tab = 'more'; msub = 'add'; localStorage.msub = 'add'; render();
    $('#fla').value = e.latlng.lat.toFixed(5); $('#flo').value = e.latlng.lng.toFixed(5);
  });
}

// ---------- 7. Обмін базою ----------
function renderShare(m) {
  m.innerHTML = moreTabs() + `<div class="note">Файл містить ваші репітери, позначки «працює / не відкривається» і за бажанням журнал. Надішліть його другу — він імпортує файл у себе.</div>
  <div class="form"><label><input type="checkbox" id="shl" style="width:auto"> Додати журнал зв'язків</label>
  <p><button class="btn pri" id="shx">Експорт (${mine.length} репітерів, ${Object.keys(marks).length} позначок)</button></p>
  <p><button class="btn" id="shi">Імпорт файлу</button></p></div>`;
  $('#shx').onclick = () => shareTxt('repeaters-share.json', JSON.stringify({app: 'RepeatersUA', v: 1, from: myCall(), mine, marks, logs: $('#shl').checked ? logs : undefined}));
  $('#shi').onclick = () => pickFile(t => {
    let d; try { d = JSON.parse(t); } catch (e) { return alert('Не JSON-файл'); }
    if (d.app !== 'RepeatersUA') return alert('Це не файл застосунку «Репітери»');
    let nr = 0, nm = 0, nl = 0;
    const have = new Set(mine.map(keyR).concat(base.map(keyR)));
    (d.mine || []).forEach(r => { if (r && r.rx > 0 && isFinite(r.lat) && isFinite(r.lon) && !have.has(keyR(r))) { mine.push({...r, id: 'u' + Date.now() + nr, call: String(r.call).slice(0, 16)}); nr++; } });
    Object.entries(d.marks || {}).forEach(([k, v]) => { if (!marks[k] && v && (v.s === 'ok' || v.s === 'bad')) { marks[k] = v; nm++; } });
    (d.logs || []).forEach(q => { if (q && q.call && !logs.some(x => x.call === q.call && x.d === q.d && x.t === q.t)) { logs.push(q); nl++; } });
    save(); localStorage.marks = JSON.stringify(marks); saveLogs();
    alert(`Імпортовано: репітерів ${nr}, позначок ${nm}, записів журналу ${nl}${d.from ? ' (від ' + d.from + ')' : ''}`); render();
  });
}

// ---------- 8. Тренування (Q-коди, фонетика, рапорти) ----------
const QCODES = [['QRA','Назва вашої станції'],['QRG','Точна частота'],['QRK','Розбірливість сигналу'],['QRL','Частота зайнята'],['QRM','Завади від інших станцій'],['QRN','Атмосферні (природні) завади'],['QRO','Збільшити потужність'],['QRP','Зменшити потужність / мала потужність'],['QRQ','Передавати швидше'],['QRS','Передавати повільніше'],['QRT','Припинити передачу'],['QRU','Для вас нічого немає'],['QRV','Я готовий'],['QRX','Зачекайте'],['QRZ','Хто мене кличе?'],['QSA','Сила сигналу'],['QSB','Завмирання сигналу'],['QSL','Підтверджую прийом'],['QSO','Радіозв\'язок'],['QSY','Перейти на іншу частоту'],['QTH','Місцезнаходження'],['QTR','Точний час']];
let quiz = null;
function newQuiz() {
  const kinds = ['q', 'qr', 'ph', 'rs'], k = kinds[Math.floor(Math.random() * kinds.length)];
  const pick = (arr, n) => arr.slice().sort(() => Math.random() - .5).slice(0, n);
  if (k === 'q' || k === 'qr') { const [c] = pick(QCODES, 1), wrong = pick(QCODES.filter(x => x !== c), 3);
    return k === 'q' ? {q: `Що означає ${c[0]}?`, a: c[1], o: pick([c, ...wrong], 4).map(x => x[1])} : {q: `Який код означає «${c[1]}»?`, a: c[0], o: pick([c, ...wrong], 4).map(x => x[0])}; }
  if (k === 'ph') { const L = Object.keys(NATO).filter(x => /[A-Z]/.test(x)), [c] = pick(L, 1);
    return {q: `Фонетичне слово для літери ${c}?`, a: NATO[c], o: pick([c, ...pick(L.filter(x => x !== c), 3)], 4).map(x => NATO[x])}; }
  const R = [['59', 'Цілком розбірливо, дуже сильний сигнал'], ['55', 'Цілком розбірливо, сигнал середній'], ['39', 'Розбірливо з труднощами, сигнал дуже сильний'], ['11', 'Нерозбірливо, сигнал ледь чутно']];
  const [c] = pick(R, 1); return {q: `Що означає рапорт ${c[0]}?`, a: c[1], o: pick(R, 4).map(x => x[1])};
}
function renderLearn(m) {
  if (!quiz) quiz = {cur: newQuiz(), ok: 0, all: 0};
  const c = quiz.cur;
  m.innerHTML = moreTabs() + `<div class="note">Тренування з Q-кодів, фонетичної абетки й рапортів RS. Офіційних питань іспиту на позивний тут немає — для підготовки до іспиту потрібен перелік від регулятора.</div>
  <div class="box"><div class="muted">Правильно: ${quiz.ok} з ${quiz.all}</div><h2 style="margin:8px 0 12px;font-size:20px">${esc(c.q)}</h2>
  ${c.o.map((o, i) => `<p><button class="btn" data-qa="${i}" style="height:auto;min-height:48px;padding:10px">${esc(o)}</button></p>`).join('')}<div id="qres"></div></div>
  <div class="box"><b>Довідка: Q-коди</b><div class="muted" style="line-height:1.7;margin-top:6px">${QCODES.map(x => `<b class="mono">${x[0]}</b> — ${esc(x[1])}`).join('<br>')}</div></div>`;
  m.querySelectorAll('[data-qa]').forEach(b => b.onclick = () => {
    if (c.done) return; c.done = true; quiz.all++; const ok = c.o[+b.dataset.qa] === c.a; if (ok) quiz.ok++;
    b.style.background = ok ? '#5FD3B4' : '#F25F5C'; b.style.color = '#0E1417';
    $('#qres').innerHTML = (ok ? '<p style="color:#5FD3B4">Правильно!</p>' : `<p style="color:#F25F5C">Правильна відповідь: ${esc(c.a)}</p>`) + '<p><button class="btn pri" id="qnext">Далі</button></p>';
    $('#qnext').onclick = () => { quiz.cur = newQuiz(); render(); };
  });
}

// ---------- 9. Тренажер Морзе ----------
const MORSE = {A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.','/':'-..-.','?':'..--..'};
let mwpm = +localStorage.mwpm || 15, mset = localStorage.mset || 'KMRSUAPTLO', mcur = '', mctx = null;
function playMorse(text) {
  if (mctx) mctx.close(); mctx = new (window.AudioContext || window.webkitAudioContext)();
  const u = 1.2 / mwpm, o = mctx.createOscillator(), g = mctx.createGain(); o.frequency.value = 650; g.gain.value = 0; o.connect(g).connect(mctx.destination);
  let t = mctx.currentTime + 0.1;
  for (const ch of text.toUpperCase()) {
    if (ch === ' ') { t += 7 * u; continue; } const code = MORSE[ch]; if (!code) continue;
    for (const s of code) { g.gain.setValueAtTime(0.6, t); t += (s === '.' ? 1 : 3) * u; g.gain.setValueAtTime(0, t); t += u; }
    t += 2 * u;
  }
  o.start(); o.stop(t + 0.1);
}
function renderMorse(m) {
  const c = myCall();
  m.innerHTML = moreTabs() + `<div class="form"><div style="display:flex;gap:8px"><div style="flex:1"><label>Швидкість, слів/хв</label><input id="mw" inputmode="numeric" value="${mwpm}"></div>
  <div style="flex:2"><label>Літери для тренування</label><input id="ms" value="${esc(mset)}" autocapitalize="characters"></div></div>
  <div class="box" style="margin:12px 0"><b>Прослуховування</b><div class="muted" style="margin:4px 0 8px">Натисніть «Грати», введіть почуте.</div>
  <div style="display:flex;gap:8px"><button class="btn pri" id="mplay">Грати 5 знаків</button><button class="btn" id="mrep">Повтор</button></div>
  <label>Що почули</label><input id="mans" autocapitalize="characters"><p><button class="btn" id="mchk">Перевірити</button></p><div id="mres"></div></div>
  ${c ? `<p><button class="btn" id="mmy">Прослухати мій позивний: ${esc(c)}</button></p>` : '<p class="muted">Вкажіть позивний у Налаштуваннях — зможете тренувати його.</p>'}
  <p><button class="btn" id="msos">Прослухати SOS</button></p></div>
  <div class="box"><b>Абетка</b><div class="mono" style="columns:2;line-height:1.7;margin-top:6px">${Object.entries(MORSE).map(([k, v]) => `<b>${k}</b> ${v.replace(/\./g, '·').replace(/-/g, '—')}`).join('<br>')}</div></div>`;
  const keep = () => { mwpm = Math.max(5, Math.min(40, parseInt($('#mw').value) || 15)); localStorage.mwpm = mwpm; mset = $('#ms').value.toUpperCase().replace(/[^A-Z0-9/?]/g, '') || 'KM'; localStorage.mset = mset; };
  $('#mplay').onclick = () => { keep(); mcur = Array.from({length: 5}, () => mset[Math.floor(Math.random() * mset.length)]).join(''); playMorse(mcur); $('#mres').textContent = ''; $('#mans').value = ''; };
  $('#mrep').onclick = () => mcur && playMorse(mcur);
  $('#mchk').onclick = () => { if (!mcur) return; const a = $('#mans').value.toUpperCase().replace(/\s/g, ''); let ok = 0; for (let i = 0; i < 5; i++) if (a[i] === mcur[i]) ok++;
    $('#mres').innerHTML = `<p>Було: <b class="mono">${mcur}</b> · вгадано ${ok} з 5</p>`; };
  if (c) $('#mmy').onclick = () => { keep(); playMorse(c); };
  $('#msos').onclick = () => { keep(); playMorse('SOS'); };
}

// ---------- 10. Калькулятори ----------
const CABLES = {'RG-58': [17.6, 32.8], 'RG-8X': [13.1, 23.6], 'RG-213': [8.5, 15.7], 'LMR-400': [5.0, 8.9]}; // дБ/100 м на 145 і 435 МГц, типові довідкові значення
function cableLoss(type, f) { const [a, b] = CABLES[type]; const k = Math.log(b / a) / Math.log(435 / 145); return a * Math.pow(f / 145, k); }
function renderCalc(m) {
  m.innerHTML = moreTabs() + `<div class="box"><b>Довжина антени</b><label>Частота, МГц</label><input id="cf" inputmode="decimal" value="145.5"><div id="cfo" class="mono" style="margin-top:8px;line-height:1.7"></div></div>
  <div class="box"><b>КСХ (SWR)</b><div style="display:flex;gap:8px"><div style="flex:1"><label>Пряма, Вт</label><input id="cpf" inputmode="decimal" value="5"></div><div style="flex:1"><label>Відбита, Вт</label><input id="cpr" inputmode="decimal" value="0.2"></div></div><div id="cso" class="mono" style="margin-top:8px;line-height:1.7"></div></div>
  <div class="box"><b>Вт ↔ дБм</b><div style="display:flex;gap:8px"><div style="flex:1"><label>Вт</label><input id="cw" inputmode="decimal" value="5"></div><div style="flex:1"><label>дБм</label><input id="cdb" inputmode="decimal"></div></div></div>
  <div class="box"><b>Втрати в кабелі</b><div style="display:flex;gap:8px"><div style="flex:1"><label>Кабель</label><select id="cct">${Object.keys(CABLES).map(k => `<option>${k}</option>`).join('')}</select></div>
  <div style="flex:1"><label>Довжина, м</label><input id="ccl" inputmode="decimal" value="10"></div><div style="flex:1"><label>МГц</label><input id="ccf" inputmode="decimal" value="145.5"></div></div>
  <div id="cco" class="mono" style="margin-top:8px;line-height:1.7"></div><div class="muted">Типові довідкові значення; точні — у паспорті вашого кабелю.</div></div>`;
  const num = id => parseFloat($(id).value.replace(',', '.'));
  const upd = () => {
    const f = num('#cf'); if (f > 0) { const l = 300 / f; $('#cfo').innerHTML = `Довжина хвилі: ${l.toFixed(3)} м<br>1/4 λ штир: <b>${(l / 4 * 0.95 * 100).toFixed(1)} см</b><br>1/2 λ диполь: <b>${(l / 2 * 0.95 * 100).toFixed(1)} см</b> (2 × ${(l / 4 * 0.95 * 100).toFixed(1)})<br>5/8 λ: <b>${(l * 5 / 8 * 0.95 * 100).toFixed(1)} см</b><div class="muted">З урахуванням вкорочення 0.95; остаточно підганяйте за КСХ.</div>`; }
    const pf = num('#cpf'), pr = num('#cpr'); if (pf > 0 && pr >= 0 && pr < pf) { const g = Math.sqrt(pr / pf), swr = (1 + g) / (1 - g);
      $('#cso').innerHTML = `КСХ: <b>${swr.toFixed(2)}</b><br>Зворотні втрати: ${(-20 * Math.log10(g || 1e-9)).toFixed(1)} дБ<br>До антени: ${((pf - pr) / pf * 100).toFixed(1)}% потужності<br>${swr <= 1.5 ? 'Добре' : swr <= 2 ? 'Прийнятно' : 'Погано: перевірте антену й кабель'}`; } else $('#cso').textContent = 'Відбита має бути менша за пряму';
    const ct = $('#cct').value, cl = num('#ccl'), cf = num('#ccf'); if (cl > 0 && cf > 0) { const db = cableLoss(ct, cf) * cl / 100; $('#cco').innerHTML = `Втрати: <b>${db.toFixed(2)} дБ</b> · доходить ${(100 * Math.pow(10, -db / 10)).toFixed(0)}% потужності (з 5 Вт → ${(5 * Math.pow(10, -db / 10)).toFixed(2)} Вт)`; }
  };
  ['#cf', '#cpf', '#cpr', '#cct', '#ccl', '#ccf'].forEach(i => $(i).oninput = upd);
  $('#cw').oninput = () => { const w = num('#cw'); if (w > 0) $('#cdb').value = (10 * Math.log10(w * 1000)).toFixed(1); };
  $('#cdb').oninput = () => { const d = num('#cdb'); if (isFinite(d)) $('#cw').value = +(Math.pow(10, d / 10) / 1000).toPrecision(4); };
  $('#cw').oninput(); upd();
}

// ---------- 11. Таймер передачі ----------
let txT = null, txStart = 0, txLim = +localStorage.txLim || 120;
function txButton() {
  return `<div class="row"><button class="btn ${txT ? 'red' : ''}" id="txb" style="height:56px;font-size:16px">${txT ? 'Передача: <span id="txs">0</span> с — натисніть, щоб зупинити' : `Таймер передачі (ліміт ${txLim} с)`}</button></div>`;
}
function bindTx() {
  const b = document.getElementById('txb'); if (!b) return;
  b.onclick = () => {
    if (txT) { clearInterval(txT); txT = null; render(); return; }
    txStart = Date.now(); let warned = false;
    txT = setInterval(() => { const s = Math.floor((Date.now() - txStart) / 1000), el = document.getElementById('txs'); if (el) el.textContent = s;
      if (s >= txLim - 10 && !warned) { warned = true; if (window.Android && Android.vibrate) Android.vibrate(300); }
      if (s >= txLim && (s - txLim) % 5 === 0) { if (window.Android && Android.vibrate) Android.vibrate(800); beep(); } }, 1000);
    render();
  };
  b.oncontextmenu = e => { e.preventDefault(); const v = prompt('Ліміт передачі, секунд', txLim); if (v) { txLim = Math.max(10, parseInt(v) || 120); localStorage.txLim = txLim; render(); } };
}
function beep() { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(); o.frequency.value = 1200; o.connect(a.destination); o.start(); o.stop(a.currentTime + 0.4); setTimeout(() => a.close(), 600); } catch (e) {} }

// ---------- 12. Сеанси в ефірі (нагадування) ----------
let rems = JSON.parse(localStorage.rems || '[]');
const DOW = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
function saveRems() { localStorage.rems = JSON.stringify(rems); if (window.Android && Android.setReminders) Android.setReminders(JSON.stringify(rems.map(r => ({...r, text: `${r.title} · ${r.freq} · о ${pad(r.h)}:${pad(r.m)}${myCall() ? ' · ваш позивний ' + myCall() : ''}`})))); }
function renderRem(m) {
  m.innerHTML = moreTabs() + `<div class="form"><label>Назва сеансу</label><input id="rt" placeholder="Недільна перекличка">
  <label>Частота або репітер</label><input id="rf" placeholder="UR0WVC 145.650">
  <div style="display:flex;gap:8px"><div style="flex:1"><label>День</label><select id="rd">${DOW.map((d, i) => `<option value="${i + 1}">${d}</option>`).join('')}</select></div>
  <div style="flex:1"><label>Час (місцевий)</label><input id="rh" type="time" value="20:00"></div><div style="flex:1"><label>Нагадати за, хв</label><input id="rb" inputmode="numeric" value="10"></div></div>
  <p><button class="btn pri" id="radd2">Додати сеанс</button></p><div class="muted">Сповіщення може прийти з затримкою до 5 хвилин — Android економить батарею.</div></div>
  <div class="list">${rems.map((r, i) => `<div class="freq"><div><b>${esc(r.title)}</b><div class="muted">${DOW[r.dow - 1]} ${pad(r.h)}:${pad(r.m)} · ${esc(r.freq)} · за ${r.before} хв</div></div><button class="chip" data-rdel="${i}" aria-label="Видалити">✕</button></div>`).join('') || '<div class="note">Сеансів немає</div>'}</div>`;
  $('#radd2').onclick = () => { const [h, mm] = $('#rh').value.split(':').map(Number), t = $('#rt').value.trim();
    if (!t) return alert('Вкажіть назву'); rems.push({title: t, freq: $('#rf').value.trim(), dow: +$('#rd').value, h, m: mm, before: Math.max(0, parseInt($('#rb').value) || 0), on: true}); saveRems(); render(); };
  m.querySelectorAll('[data-rdel]').forEach(b => b.onclick = () => { rems.splice(+b.dataset.rdel, 1); saveRems(); render(); });
}

// ---------- 13. Віджет ----------
function updWidget() {
  if (!(window.Android && Android.setWidget)) return;
  const r = all().filter(analog).map(x => ({...x, d: dist(me, x)})).sort((a, b) => a.d - b.d)[0];
  if (!r) return;
  const key = r.id + Math.round(r.d * 10); if (key === updWidget.k) return; updWidget.k = key;
  Android.setWidget('Найближчий репітер' + (myCall() ? ' · ' + myCall() : ''), `${r.call} ${fmtF(r.rx)}`, `${toneTxt(r.tone) || 'без тону'} · ${fmtKm(r.d)} км ${dirName(az(me, r))}`);
}
