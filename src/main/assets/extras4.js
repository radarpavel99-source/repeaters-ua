// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// v2.1: друк, перевірка каналів, тема, пошук, повна копія, перевірка перед записом, акумулятори,
// спорядження, сітки, лисиця, карта QSO, статистика, висоти, видимість, шари карти, план зв'язку, таймер «на зв'язку», APRS.

const LS = (k, d) => { try { return JSON.parse(localStorage[k] || 'null') ?? d; } catch (e) { return d; } };
const SS = (k, v) => localStorage[k] = JSON.stringify(v);
function dl(name, text, mime) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type: mime || 'application/json'}));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
function locToLL(g) {
  g = String(g || '').trim().toUpperCase(); if (!/^[A-R]{2}\d{2}([A-X]{2})?$/.test(g)) return null;
  let lon = (g.charCodeAt(0) - 65) * 20 - 180 + (+g[2]) * 2, lat = (g.charCodeAt(1) - 65) * 10 - 90 + (+g[3]);
  if (g.length === 6) { lon += (g.charCodeAt(4) - 65) / 12 + 1 / 24; lat += (g.charCodeAt(5) - 65) / 24 + 1 / 48; } else { lon += 1; lat += 0.5; }
  return {lat, lon};
}

// ---------- 6. Тема: темна / світла / нічна червона ----------
function applyTheme() {
  const t = localStorage.theme || 'dark';
  document.documentElement.style.filter = t === 'light' ? 'invert(1) hue-rotate(180deg)' : t === 'red' ? 'sepia(1) saturate(6) hue-rotate(-50deg) brightness(.7)' : '';
  document.querySelectorAll('.leaflet-tile-pane').forEach(p => p.style.filter = t === 'light' ? 'invert(1) hue-rotate(180deg)' : '');
}
applyTheme();

// ---------- 2 і 10. Перевірка каналів ----------
function chIssues(list) {
  const out = [], seen = {};
  for (const c of list) {
    if (!c) continue;
    const tx = c.rx + (c.off || 0), k = c.rx.toFixed(4) + '|' + (c.off || 0) + '|' + (c.tone || '');
    if (seen[k]) out.push(`Канал ${c.n}: дублює канал ${seen[k]}`); else seen[k] = c.n;
    if (!c.txoff) {
      if (tx >= 156 && tx <= 162.1) out.push(`Канал ${c.n}: передача ${fmtF(tx)} — морський діапазон, аматорам передавати не можна (лише лихо)`);
      else if (tx >= 118 && tx <= 137) out.push(`Канал ${c.n}: передача ${fmtF(tx)} — авіадіапазон, передача заборонена`);
      else if (!(tx >= 144 && tx <= 146) && !(tx >= 430 && tx <= 440) && !(tx >= 446 && tx <= 446.2)) out.push(`Канал ${c.n}: передача ${fmtF(tx)} МГц поза аматорськими 144–146 / 430–440 МГц і PMR`);
      if (tx >= 446 && tx <= 446.2 && c.power > 0) out.push(`Канал ${c.n}: PMR446 дозволено лише 0,5 Вт — поставте Low`);
    }
    if (/\d{2}[.,]\d{2,}|\d{2}°|N\d|E\d/i.test(c.name || '')) out.push(`Канал ${c.n}: назва «${c.name}» схожа на координати — у війну не пишіть так позиції`);
  }
  return out;
}
function allChans() { const l = []; for (let n = 1; n <= 200; n++) { const c = chan(n); if (c) l.push({...c, n}); } return l; }
function preTx(list) {
  const p = chIssues(list).filter(x => !/дублює/.test(x));
  return !p.length || confirm('Перевірка перед записом:\n\n' + p.join('\n') + '\n\nВсе одно записати?');
}

// ---------- 1. Друк / PDF ----------
function printChannels() {
  const l = allChans(); if (!l.length) return alert('Немає каналів. Спершу зчитайте рацію.');
  const html = `<html><head><meta charset="utf-8"><style>body{font:11px sans-serif}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:3px 5px;text-align:left}</style></head><body>
  <h3>Канали Quansheng UV-K1 ${esc(myCall())} · ${new Date().toLocaleDateString('uk')}</h3><table><tr><th>№</th><th>Назва</th><th>RX</th><th>Зсув</th><th>Тон</th><th>Режим</th><th>Потужн.</th></tr>
  ${l.map(c => `<tr><td>${c.n}</td><td>${esc(c.name)}</td><td>${fmtF(c.rx)}</td><td>${c.txoff ? 'лише RX' : c.off || ''}</td><td>${esc(toneShort(c.tone))}</td><td>${c.am ? 'AM' : c.narrow ? 'NFM' : 'FM'}</td><td>${['Low', 'Mid', 'High'][c.power] || ''}</td></tr>`).join('')}</table></body></html>`;
  if (window.Android && Android.printHtml) Android.printHtml('Канали UV-K1', html);
  else { const w = window.open(''); w.document.write(html); w.print(); }
}

function patchRadio4() {
const _renderRadio4 = renderRadio;
renderRadio = function (m) {
  _renderRadio4(m);
  if (redit !== null || rmode === 'auto') {
    const w = $('#rw'); if (w) w.addEventListener('click', e => { if (!preTx(radioList().map((r, i) => ({n: i + 1, rx: +r.rx, off: +r.off || 0, tone: r.tone, name: r.call || r.name, power: 2})))) e.stopImmediatePropagation(); }, true);
    return;
  }
  const rwe = $('#rwe');
  if (rwe) {
    rwe.parentElement.insertAdjacentHTML('afterend', `<div class="row"><button class="btn" id="rprint">Друк / PDF</button><button class="btn" id="rchk">Перевірити канали</button></div>`);
    rwe.addEventListener('click', e => { if (!preTx(allChans())) e.stopImmediatePropagation(); }, true);
    $('#rprint').onclick = printChannels;
    $('#rchk').onclick = () => { const p = chIssues(allChans()); alert(p.length ? p.join('\n') : 'Проблем не знайдено: дублікатів і заборонених частот передачі немає.'); };
  }
};

}
// ---------- 8. Пошук у списку; 20, 18, 19 — карта ----------
let q4 = '';
function patchRender4() {
const _render4 = render;
render = function () {
  _render4();
  applyTheme();
  const m = $('#main');
  if (tab === 'list' && !detail) {
    m.insertAdjacentHTML('afterbegin', `<div class="form" style="padding-bottom:0"><input id="srch" placeholder="Пошук: позивний, місто, частота" value="${esc(q4)}"></div>`);
    const f = () => { const s = q4.toLowerCase(); m.querySelectorAll('.list [data-id]').forEach(c => c.style.display = !s || c.textContent.toLowerCase().includes(s) ? '' : 'none'); };
    $('#srch').oninput = e => { q4 = e.target.value; f(); }; f();
  }
  if (tab === 'map' && map && !detail) mapExtras(map);
};
}
const LAYERS = {
  'Схема': ['https://tile.openstreetmap.org/{z}/{x}/{y}.png', '© OpenStreetMap'],
  'Топо': ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', 'Tiles © Esri'],
  'Супутник': ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', 'Tiles © Esri, Maxar, Earthstar'],
};
let mapTool = '';
function mapExtras(mp) {
  const ly = localStorage.layer || 'Схема';
  if (ly !== 'Схема') { mp.eachLayer(l => { if (l instanceof L.TileLayer) mp.removeLayer(l); }); L.tileLayer(LAYERS[ly][0], {maxZoom: 18, attribution: LAYERS[ly][1]}).addTo(mp).bringToBack(); }
  const c = L.control({position: 'bottomleft'});
  c.onAdd = () => {
    const d = L.DomUtil.create('div');
    d.style.cssText = 'background:#0E1417e6;padding:8px;border-radius:12px;display:flex;flex-wrap:wrap;gap:6px;max-width:260px';
    d.innerHTML = Object.keys(LAYERS).map(k => `<button class="chip ${k === ly ? 'on' : ''}" data-ly="${k}" style="height:30px">${k}</button>`).join('') +
      `<button class="chip ${mapTool === 'h' ? 'on' : ''}" data-mt="h" style="height:30px">Висота точки</button><button class="chip" data-mt="vs" style="height:30px">Видимість</button><button class="chip" data-mt="top" style="height:30px">Найвища точка</button><div id="mtout" style="color:#E6EEF0;font-size:12px;width:100%"></div>`;
    L.DomEvent.disableClickPropagation(d);
    d.querySelectorAll('[data-ly]').forEach(b => b.onclick = () => { localStorage.layer = b.dataset.ly; render(); });
    d.querySelectorAll('[data-mt]').forEach(b => b.onclick = () => {
      const t = b.dataset.mt;
      if (t === 'h') { mapTool = mapTool === 'h' ? '' : 'h'; b.classList.toggle('on', !!mapTool); d.querySelector('#mtout').textContent = mapTool ? 'Торкніться точки на карті' : ''; }
      if (t === 'vs') viewshed(mp, d.querySelector('#mtout'));
      if (t === 'top') highest(mp, d.querySelector('#mtout'));
    });
    return d;
  };
  c.addTo(mp);
  mp.on('click', async e => {
    if (mapTool !== 'h') return;
    const o = $('#mtout'); o.textContent = 'Запит висоти…';
    try { const [h] = await getElev([{lat: e.latlng.lat, lon: e.latlng.lng}]);
      L.popup().setLatLng(e.latlng).setContent(`Висота ${Math.round(h)} м<br>${loc(e.latlng.lat, e.latlng.lng)} · ${fmtKm(dist(me, {lat: e.latlng.lat, lon: e.latlng.lng}))} км`).openOn(mp); o.textContent = '';
    } catch (err) { o.textContent = 'Помилка: ' + err.message; }
  });
  (LS('fox', [])).forEach(b => foxLine(mp, b));
  const qs = logs.filter(x => x.g && locToLL(x.g));
  if (localStorage.qsomap === '1') qs.forEach(x => { const p = locToLL(x.g); L.polyline([[me.lat, me.lon], [p.lat, p.lon]], {color: '#B58CFF', weight: 1}).addTo(mp); L.circleMarker([p.lat, p.lon], {radius: 5, color: '#B58CFF'}).bindTooltip(x.call + ' ' + x.g).addTo(mp); });
}
// Висоти запитуємо порціями послідовно: зворотний виклик один.
async function elevBatch(pts, o) { const out = []; for (let i = 0; i < pts.length; i += 60) { if (o) o.textContent = `Висоти: ${i}/${pts.length}…`; out.push(...await getElev(pts.slice(i, i + 60))); } return out; }
const offs = (p, km, b) => { const t = Math.PI / 180; return {lat: p.lat + km / 111.32 * Math.cos(b * t), lon: p.lon + km / (111.32 * Math.cos(p.lat * t)) * Math.sin(b * t)}; };
async function viewshed(mp, o) {
  const R = 20, N = 36, S = 20, pts = [];
  for (let a = 0; a < N; a++) for (let s = 0; s <= S; s++) pts.push(offs(me, R * s / S, a * 360 / N));
  try {
    const h = await elevBatch(pts, o), h0 = h[0] + 1.5, kE = 4 / 3 * 6371;
    for (let a = 0; a < N; a++) {
      let maxAng = -1e9;
      for (let s = 1; s <= S; s++) {
        const d = R * s / S, hh = h[a * (S + 1) + s] - d * d / (2 * kE) * 1000, ang = (hh - h0) / d, vis = ang >= maxAng;
        maxAng = Math.max(maxAng, ang);
        L.circleMarker([pts[a * (S + 1) + s].lat, pts[a * (S + 1) + s].lon], {radius: 3, stroke: false, fillColor: vis ? '#5FD3B4' : '#F25F5C', fillOpacity: .7}).addTo(mp);
      }
    }
    o.textContent = 'Зелене — пряма видимість з рівня 1,5 м, червоне — у тіні рельєфу (20 км, без будинків і лісу).';
  } catch (e) { o.textContent = 'Помилка: ' + e.message; }
}
async function highest(mp, o) {
  const pts = []; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) pts.push(offs(offs(me, i, 0), j, 90));
  try { const h = await elevBatch(pts, o); let k = 0; h.forEach((v, i) => { if (v > h[k]) k = i; });
    L.marker([pts[k].lat, pts[k].lon]).bindPopup(`Найвища точка в радіусі ~6 км: ${Math.round(h[k])} м<br>${fmtKm(dist(me, pts[k]))} км · ${dirName(az(me, pts[k]))}`).addTo(mp).openPopup();
    o.textContent = '';
  } catch (e) { o.textContent = 'Помилка: ' + e.message; }
}

// ---------- 15. Полювання на лисицю ----------
function foxLine(mp, b) { const e = offs(b, 30, b.az); L.polyline([[b.lat, b.lon], [e.lat, e.lon]], {color: '#F2A65A', weight: 2}).bindTooltip(`Пеленг ${Math.round(b.az)}°`).addTo(mp); }
function foxFix(bs) {
  const res = [];
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
    const a = bs[i], b = bs[j], kx = 111.32 * Math.cos(a.lat * Math.PI / 180), t = Math.PI / 180;
    const bx = (b.lon - a.lon) * kx, by = (b.lat - a.lat) * 111.32, d1 = [Math.sin(a.az * t), Math.cos(a.az * t)], d2 = [Math.sin(b.az * t), Math.cos(b.az * t)];
    const den = d1[0] * d2[1] - d1[1] * d2[0]; if (Math.abs(den) < 0.05) continue;
    const s = (bx * d2[1] - by * d2[0]) / den; if (s < 0) continue;
    res.push({lat: a.lat + s * d1[1] / 111.32, lon: a.lon + s * d1[0] / kx});
  }
  return res;
}
let foxT = null;
function renderFox(m) {
  const bs = LS('fox', []), fx = foxFix(bs);
  m.innerHTML = moreTabs() + `<div class="form"><div class="note">Направте верх телефона на найсильніший сигнал (антена-«хвильовий канал» або тіло як екран) і натисніть «Записати пеленг». Зробіть 2–3 пеленги з різних місць — перетин покаже лисицю.</div>
  <div style="font-size:48px;text-align:center" class="mono" id="hd">—</div>
  <div style="display:flex;gap:8px"><input id="haz" inputmode="numeric" placeholder="або азимут вручну, °"><button class="btn pri" id="fadd">Записати пеленг</button></div>
  <div class="list">${bs.map((b, i) => `<div class="freq"><div class="mono">${Math.round(b.az)}° з ${b.lat.toFixed(4)}, ${b.lon.toFixed(4)}</div><button class="chip" data-fd="${i}">✕</button></div>`).join('')}</div>
  ${fx.length ? `<div class="box"><b>Ймовірне місце</b>${fx.map(p => `<div class="mono">${p.lat.toFixed(4)}, ${p.lon.toFixed(4)} · ${fmtKm(dist(me, p))} км · ${dirName(az(me, p))}</div>`).join('')}<div class="muted">Пеленги видно на вкладці «Карта».</div></div>` : ''}
  <div class="row" style="padding:0"><button class="btn" id="fclr" ${bs.length ? '' : 'disabled'}>Очистити</button></div></div>`;
  const hd = () => { const h = window.Android && Android.heading ? Android.heading() : -1; const e = $('#hd'); if (!e) { clearInterval(foxT); window.Android && Android.stopCompass && Android.stopCompass(); return; } e.textContent = h < 0 ? 'компаса немає' : Math.round(h) + '° ' + dirName(h); return h; };
  clearInterval(foxT); foxT = setInterval(hd, 300); hd();
  $('#fadd').onclick = () => { const v = parseFloat($('#haz').value); const h = v >= 0 ? v : hd(); if (!(h >= 0)) return alert('Немає компаса — введіть азимут вручну'); bs.push({lat: me.lat, lon: me.lon, az: h % 360}); SS('fox', bs); render(); };
  m.querySelectorAll('[data-fd]').forEach(b => b.onclick = () => { bs.splice(+b.dataset.fd, 1); SS('fox', bs); render(); });
  $('#fclr').onclick = () => { SS('fox', []); render(); };
}

// ---------- 11, 12, 13. Акумулятори, спорядження, розрахунок роботи ----------
const KIT = ['Рація заряджена', 'Запасний акумулятор / павербанк', 'Кабель програмування + OTG', 'Антена NA-771 або складна', 'Штатна антена (запасна)', 'Гарнітура', 'Ліхтарик, запасні батарейки', 'Папірець з частотами (друк з застосунку)', 'Аптечка', 'Вода', 'Документи, свідоцтво оператора'];
function renderKit(m) {
  const ck = LS('kitck', {}), bats = LS('bats', []), my = LS('kitmy', []);
  const items = KIT.concat(my);
  m.innerHTML = moreTabs() + `<div class="form"><b>Чек-лист перед виходом</b>
  ${items.map((t, i) => `<label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" data-ck="${esc(t)}" ${ck[t] ? 'checked' : ''} style="width:auto">${esc(t)}${i >= KIT.length ? ` <button class="chip" data-kd="${i - KIT.length}">✕</button>` : ''}</label>`).join('')}
  <div style="display:flex;gap:8px"><input id="kn" placeholder="Своє спорядження"><button class="btn" id="kadd" style="flex:0 0 90px">Додати</button></div>
  <div class="row" style="padding:0"><button class="btn" id="kclr">Зняти всі позначки</button></div>
  <b style="display:block;margin-top:16px">Акумулятори</b>
  <div style="display:flex;gap:8px"><input id="bn" placeholder="Назва (напр. K1 №1)"><input id="bm" inputmode="numeric" placeholder="мА·год" style="flex:0 0 90px"></div>
  <button class="btn" id="badd">Додати акумулятор</button>
  ${bats.map((b, i) => `<div class="freq"><div><b>${esc(b.n)}</b> <span class="muted">${b.mah} мА·год · циклів: ${b.c} · заряджено: ${b.last || '—'}</span></div><div style="display:flex;gap:4px"><button class="chip" data-bc="${i}">+ заряд</button><button class="chip" data-bd="${i}">✕</button></div></div>`).join('')}
  <b style="display:block;margin-top:16px">Скільки пропрацює рація</b>
  <label>Ємність, мА·год</label><input id="cm" inputmode="numeric" value="${localStorage.cm || 1600}">
  <div style="display:flex;gap:8px"><div style="flex:1"><label>Передача, %</label><input id="ct" inputmode="numeric" value="${localStorage.ct || 10}"></div><div style="flex:1"><label>Потужність</label><select id="cp"><option value="1500">High ~1,5 А</option><option value="900">Mid ~0,9 А</option><option value="450">Low ~0,45 А</option></select></div></div>
  <div class="box mono" id="cr"></div><div class="muted">Прийом ~60 мА, очікування з енергозбереженням ~25 мА. Оцінка, реальний акумулятор старіє.</div></div>`;
  const calc = () => { const c = +$('#cm').value || 0, t = Math.min(100, +$('#ct').value || 0) / 100, tx = +$('#cp').value, avg = tx * t + 60 * (1 - t) * .4 + 25 * (1 - t) * .6;
    localStorage.cm = c; localStorage.ct = t * 100; $('#cr').textContent = `≈ ${(c * .85 / avg).toFixed(1)} год (середній струм ${Math.round(avg)} мА)`; };
  ['#cm', '#ct', '#cp'].forEach(s => $(s).oninput = calc); calc();
  m.querySelectorAll('[data-ck]').forEach(b => b.onchange = () => { ck[b.dataset.ck] = b.checked; SS('kitck', ck); });
  m.querySelectorAll('[data-kd]').forEach(b => b.onclick = e => { e.preventDefault(); my.splice(+b.dataset.kd, 1); SS('kitmy', my); render(); });
  $('#kadd').onclick = () => { const v = $('#kn').value.trim(); if (v) { my.push(v); SS('kitmy', my); render(); } };
  $('#kclr').onclick = () => { SS('kitck', {}); render(); };
  $('#badd').onclick = () => { const n = $('#bn').value.trim(); if (!n) return; bats.push({n, mah: +$('#bm').value || 0, c: 0, last: ''}); SS('bats', bats); render(); };
  m.querySelectorAll('[data-bc]').forEach(b => b.onclick = () => { const x = bats[+b.dataset.bc]; x.c++; x.last = new Date().toLocaleDateString('uk'); SS('bats', bats); render(); });
  m.querySelectorAll('[data-bd]').forEach(b => b.onclick = () => { bats.splice(+b.dataset.bd, 1); SS('bats', bats); render(); });
}

// ---------- 14 і 21. Сітки (перекличка) та план зв'язку ----------
function renderNet(m) {
  const nets = LS('nets', []), plan = LS('plan', []), cur = LS('netcur', null);
  m.innerHTML = moreTabs() + `<div class="form"><b>Перекличка (сітка)</b>
  ${cur ? `<div class="box"><b>Йде перекличка: ${esc(cur.name)}</b> <span class="muted">з ${esc(cur.at)}</span>
   <div style="display:flex;gap:8px;margin-top:6px"><input id="nc" autocapitalize="characters" placeholder="Позивний, що відмітився"><button class="btn pri" id="ncin" style="flex:0 0 90px">Є</button></div>
   ${cur.list.map(x => `<div class="mono">${esc(x.t)} ${esc(x.c)}</div>`).join('')}
   <div class="row" style="padding:0"><button class="btn" id="nend">Завершити й у журнал</button></div></div>` :
  `<div style="display:flex;gap:8px"><input id="nn" placeholder="Назва, напр. «Ранкова сітка R2»"><button class="btn pri" id="nst" style="flex:0 0 90px">Почати</button></div>`}
  ${nets.slice(-5).reverse().map(n => `<div class="freq"><div><b>${esc(n.name)}</b> <span class="muted">${esc(n.at)} · ${n.list.length} учасн.</span></div></div>`).join('')}
  <b style="display:block;margin-top:16px">План зв'язку групи</b>
  <div class="muted">Канали групи: основний, запасний, аварійний. Обмінюйтеся файлом з учасниками.</div>
  <div style="display:flex;gap:6px"><input id="pr" placeholder="Роль (Основний)"><input id="pf" inputmode="decimal" placeholder="МГц" style="flex:0 0 90px"><input id="pt" placeholder="Тон" style="flex:0 0 70px"></div>
  <input id="pnote" placeholder="Коли використовувати (напр. «якщо нема відповіді 3 хв»)"><button class="btn" id="padd">Додати в план</button>
  ${plan.map((p, i) => `<div class="freq"><div><b>${esc(p.r)}</b> <span class="mono">${esc(p.f)}</span> ${esc(toneShort(p.t))}<div class="muted">${esc(p.n)}</div></div><button class="chip" data-pd="${i}">✕</button></div>`).join('')}
  <div class="row" style="padding:0"><button class="btn" id="pexp" ${plan.length ? '' : 'disabled'}>Поділитися</button><button class="btn" id="pimp">Імпорт</button><button class="btn" id="pprn" ${plan.length ? '' : 'disabled'}>Друк</button></div></div>`;
  if (cur) {
    $('#ncin').onclick = () => { const c = $('#nc').value.trim().toUpperCase(); if (!c) return; cur.list.push({c, t: new Date().toTimeString().slice(0, 5)}); SS('netcur', cur); render(); };
    $('#nend').onclick = () => { const d = new Date(), p = x => String(x).padStart(2, '0');
      cur.list.forEach(x => logs.push({d: `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`, t: `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`, call: x.c, f: localStorage.lastF || '145.500', m: 'FM', s: '59', r: '59', n: 'Сітка ' + cur.name}));
      saveLogs(); nets.push(cur); SS('nets', nets); localStorage.removeItem('netcur'); render(); };
  } else $('#nst').onclick = () => { SS('netcur', {name: $('#nn').value.trim() || 'Сітка', at: new Date().toLocaleString('uk'), list: []}); render(); };
  $('#padd').onclick = () => { const f = $('#pf').value.trim().replace(',', '.'); if (!(parseFloat(f) > 0)) return alert('Вкажіть частоту'); plan.push({r: $('#pr').value.trim() || 'Канал', f, t: normTone($('#pt').value), n: $('#pnote').value.trim()}); SS('plan', plan); render(); };
  m.querySelectorAll('[data-pd]').forEach(b => b.onclick = () => { plan.splice(+b.dataset.pd, 1); SS('plan', plan); render(); });
  const txt = JSON.stringify({type: 'comms-plan', from: myCall(), plan});
  $('#pexp').onclick = () => window.Android && Android.share ? Android.share(txt) : dl('plan.json', txt);
  $('#pprn').onclick = () => { const h = `<html><meta charset="utf-8"><body style="font:13px sans-serif"><h3>План зв'язку ${esc(myCall())}</h3>${plan.map(p => `<p><b>${esc(p.r)}</b>: ${esc(p.f)} МГц ${esc(toneTxt(p.t))}<br>${esc(p.n)}</p>`).join('')}</body></html>`;
    window.Android && Android.printHtml ? Android.printHtml('План зв\'язку', h) : (w => { w.document.write(h); w.print(); })(window.open('')); };
  $('#pimp').onclick = () => { const t = prompt('Вставте текст плану (JSON) або залиште порожнім, щоб вибрати файл');
    const take = s => { try { const j = JSON.parse(s); if (j.type !== 'comms-plan') throw 0; SS('plan', j.plan); render(); } catch (e) { alert('Це не план зв\'язку'); } };
    if (t) take(t); else if (typeof pickFile === 'function') pickFile(take); };
}

// ---------- 17. Статистика ----------
function renderStats(m) {
  const by = (f) => { const o = {}; logs.forEach(q => { const k = f(q); o[k] = (o[k] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
  const bar = (rows) => { const mx = Math.max(1, ...rows.map(r => r[1])); return rows.slice(0, 10).map(([k, v]) => `<div style="display:flex;gap:8px;align-items:center;margin:3px 0"><span style="flex:0 0 90px" class="mono">${esc(k)}</span><span style="height:10px;border-radius:5px;background:#5FD3B4;width:${v / mx * 60}%"></span><span class="muted">${v}</span></div>`).join(''); };
  const g = logs.filter(q => q.g && locToLL(q.g)).map(q => dist(me, locToLL(q.g)));
  const mk = LS('marks', {});
  m.innerHTML = moreTabs() + `<div class="form"><div class="box"><b>${logs.length}</b> QSO · <b>${new Set(logs.map(q => q.call)).size}</b> позивних · найдальший: <b>${g.length ? fmtKm(Math.max(...g)) + ' км' : '—'}</b></div>
  <b>За місяцями</b>${bar(by(q => (q.d || '').slice(0, 7)).sort())}
  <b>За режимами</b>${bar(by(q => q.m))}
  <b>Частоти</b>${bar(by(q => q.f))}
  <b>Найчастіші кореспонденти</b>${bar(by(q => q.call))}
  <div class="box">Репітерів у базі: ${all().length} · позначено «працює»: ${Object.values(mk).filter(x => x && x.s === 'ok').length}</div>
  <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="qm" style="width:auto" ${localStorage.qsomap === '1' ? 'checked' : ''}>Показувати QSO на карті (за локатором кореспондента)</label></div>`;
  $('#qm').onchange = e => localStorage.qsomap = e.target.checked ? '1' : '0';
}

// ---------- 22. Таймер «на зв'язку» ----------
function checkinPerm(ok) { alert(ok ? 'Дозвіл на SMS надано, таймер увімкнено' : 'Без дозволу SMS таймер не надішле повідомлення'); render(); }
function ciSave(c) { SS('ci', c); if (window.Android && Android.setCheckin) return Android.setCheckin(JSON.stringify({...c, lat: me.lat, lon: me.lon, call: myCall()})); return 'ok'; }
function renderCheckin(m) {
  const c = LS('ci', {on: false, phone: '', mins: 120, text: ''}), left = c.on ? Math.round((c.deadline - Date.now()) / 60000) : 0;
  m.innerHTML = moreTabs() + `<div class="form"><div class="note">Ідете в поле чи на висоту? Задайте час. Якщо до нього не натиснете «Я на зв'язку», телефон сам надішле SMS довіреній людині з вашими координатами. Працює без інтернету, потрібен лише мобільний зв'язок.</div>
  <label>Телефон довіреної людини</label><input id="cph" inputmode="tel" value="${esc(c.phone)}" placeholder="+380…">
  <label>Інтервал, хвилин</label><input id="cmn" inputmode="numeric" value="${c.mins}">
  <label>Текст (маршрут, де шукати)</label><input id="ctx" value="${esc(c.text)}" placeholder="Іду на г. Говерла з Козьмещика">
  ${c.on ? `<div class="box"><b style="color:${left < 15 ? '#F25F5C' : '#5FD3B4'}">Увімкнено: SMS через ${left} хв</b> (о ${new Date(c.deadline).toLocaleTimeString('uk').slice(0, 5)})</div>
  <button class="btn pri" id="cok" style="font-size:20px;height:64px">Я на зв'язку (+${c.mins} хв)</button><button class="btn" id="coff">Вимкнути</button>` : `<button class="btn pri" id="con">Увімкнути таймер</button>`}
  ${c.sent ? `<div class="muted">Останнє SMS надіслано ${new Date(c.sent).toLocaleString('uk')}</div>` : ''}
  <div class="muted">Координати беруться в момент вмикання/продовження. Перевірте один раз на короткому інтервалі.</div></div>`;
  const rd = () => ({...c, phone: $('#cph').value.trim(), mins: Math.max(5, +$('#cmn').value || 120), text: $('#ctx').value.trim()});
  const go = () => { const x = rd(); if (!/^\+?\d{9,13}$/.test(x.phone)) return alert('Вкажіть телефон'); x.on = true; x.deadline = Date.now() + x.mins * 60000; delete x.sent; const r = ciSave(x); if (r !== 'need-permission' && r !== 'ok') alert(r); render(); };
  if ($('#con')) $('#con').onclick = go;
  if ($('#cok')) $('#cok').onclick = go;
  if ($('#coff')) $('#coff').onclick = () => { ciSave({...rd(), on: false}); render(); };
}

// ---------- 9. Повна копія застосунку ----------
function backupBlock() {
  return `<div class="box"><b>Повна копія застосунку</b><div class="muted" style="margin:4px 0 8px">Усі ваші дані: позивний, свої репітери, журнал, набори, позначки, нагадування, план. Збережіть файл перед перевстановленням.</div>
  <div style="display:flex;gap:8px"><button class="btn" id="fbexp">Зберегти у файл</button><button class="btn" id="fbimp">Відновити з файлу</button></div>
  <label style="margin-top:10px">Тема</label><div class="chips" style="padding:0">${[['dark', 'Темна'], ['light', 'Світла'], ['red', 'Нічна червона']].map(([k, l]) => `<button class="chip ${(localStorage.theme || 'dark') === k ? 'on' : ''}" data-th="${k}">${l}</button>`).join('')}</div></div>`;
}
function bindBackup() {
  $('#fbexp').onclick = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!/^(base|baseM|baseH)$/.test(k)) o[k] = localStorage[k]; }
    dl('repeaters-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({type: 'repeaters-full', v: 1, data: o})); };
  $('#fbimp').onclick = () => pickFile(s => { try { const j = JSON.parse(s); if (j.type !== 'repeaters-full') throw 0;
    if (!confirm('Замінити поточні дані даними з файлу?')) return; Object.entries(j.data).forEach(([k, v]) => localStorage[k] = v); location.reload(); } catch (e) { alert('Це не файл повної копії'); } });
  document.querySelectorAll('[data-th]').forEach(b => b.onclick = () => { localStorage.theme = b.dataset.th; render(); });
}

// ---------- 16. Локатор кореспондента в журналі ----------
function logExtras() {
  const lc = $('#lc'); if (!lc) return;
  lc.insertAdjacentHTML('afterend', '<label>Локатор кореспондента (необов\'язково)</label><input id="lg" autocapitalize="characters" placeholder="KO50fk">');
  $('#lsv').addEventListener('click', () => { const g = $('#lg').value.trim(), n = logs.length;
    if (g && !locToLL(g)) return; setTimeout(() => { if (logs.length > n && g) { logs[logs.length - 1].g = g.slice(0, 4).toUpperCase() + g.slice(4).toLowerCase(); saveLogs(); } }, 0); }, true);
}

// ---------- 4. APRS ----------
GUIDES.aprs = ['APRS', `<h3>APRS — автоматичні звіти про позицію</h3>
<p>APRS (Automatic Packet Reporting System) — пакетна передача позиції, повідомлень і телеметрії на одній спільній частоті. У Європі й Україні це <b>144.800 МГц</b>, AFSK 1200 бод.</p>
<h4>Що потрібно</h4><ul><li>Рація UV-K1 сама APRS не кодує. Потрібен TNC: апаратний (Mobilinkd) або програмний — застосунок APRSdroid на телефоні + кабель/адаптер аудіо (APRS-K1, «APRS cable»).</li>
<li>Позивний з SSID: {CALL}-7 для рації в руках, -9 для авто, -10 для iGate.</li></ul>
<h4>Налаштування APRSdroid</h4><ol><li>Позивний і SSID, пароль APRS-IS (для iGate).</li><li>Підключення: «Audio (AFSK)», VOX на рації або PTT через адаптер.</li><li>Шлях (Path): WIDE1-1,WIDE2-1. Не ставте більше 2 стрибків.</li><li>Інтервал маяка: пішки 10 хв, авто — SmartBeaconing.</li></ol>
<h4>Безпека у війну</h4><p><b>APRS передає ваші точні координати у відкритий ефір і в інтернет (aprs.fi).</b> Під час воєнного стану НЕ вмикайте маяк позиції. Можна лише приймати або передавати повідомлення без координат, з урахуванням чинних обмежень для радіоаматорів.</p>`];

// ---------- Підключення вкладок ----------
const MORE4 = [['fox', 'Лисиця'], ['kit', 'Спорядження'], ['net', 'Сітки й план'], ['stats', 'Статистика'], ['ci', 'На зв\'язку']];
const _moreTabs4 = moreTabs;
moreTabs = function () { return _moreTabs4().replace(/<\/div>$/, MORE4.map(([k, l]) => `<button class="chip ${k === msub ? 'on' : ''}" data-ms="${k}">${l}</button>`).join('') + '</div>'); };
const _renderMore4 = renderMore;
renderMore = function (m) {
  const F = {fox: renderFox, kit: renderKit, net: renderNet, stats: renderStats, ci: renderCheckin};
  if (F[msub]) { $('#title').textContent = MORE4.find(x => x[0] === msub)[1]; F[msub](m); bindMoreTabs(m); return; }
  _renderMore4(m);
  if (msub === 'set') { $('.form').insertAdjacentHTML('beforeend', backupBlock()); bindBackup(); }
  if (msub === 'log') logExtras();
};

// Основний скрипт index.html оголошує render/renderRadio пізніше, тому підміняємо їх після завантаження.
window.addEventListener('DOMContentLoaded', () => { patchRadio4(); patchRender4(); render(); });

// ---------- Налаштування → Оновлення ----------
function updBlock() {
  const cur = window.Android && Android.appVersion ? Android.appVersion() : '—', i = LS('updInfo', null), au = localStorage.autoUpd || 'day';
  const has = i && i.url && newer(i.tag, cur), t = x => x ? new Date(+x || x).toLocaleString('uk') : 'ще не перевірялося';
  return `<h3 style="margin:16px 0 4px">Оновлення</h3>
  <div class="box"><b>Застосунок</b>
   <div class="muted" style="margin:4px 0">Встановлено: <b>${esc(cur)}</b> · на GitHub: <b>${i ? esc(String(i.tag).replace(/^v/i, '')) : '—'}</b>${i && i.size ? ' (' + (i.size / 1048576).toFixed(1) + ' МБ)' : ''}</div>
   <div class="muted">Перевірено: ${t(localStorage.updC)}</div>
   ${has ? `<div style="color:#5FD3B4;margin:6px 0"><b>Доступна нова версія ${esc(String(i.tag).replace(/^v/i, ''))}</b></div>${i.notes ? `<div class="muted" style="white-space:pre-wrap;margin-bottom:6px">${esc(i.notes)}</div>` : ''}<button class="btn pri" id="uinst">Завантажити й встановити</button>` : i ? '<div style="margin:6px 0">У вас найновіша версія</div>' : ''}
   <div style="display:flex;gap:8px;margin-top:8px"><button class="btn" id="chu2">Перевірити зараз</button><button class="btn" id="urel">Сторінка релізів</button></div>
   <label style="margin-top:10px">Автоматична перевірка</label>
   <div class="chips" style="padding:0">${[['start', 'При кожному запуску'], ['day', 'Раз на день'], ['off', 'Вимкнено']].map(([k, l]) => `<button class="chip ${au === k ? 'on' : ''}" data-au="${k}">${l}</button>`).join('')}</div>
   <div class="muted" style="margin-top:6px">${window.PC ? 'Програма сама завантажує нову версію, перевіряє підпис і вмикає її з наступним запуском. Ваші дані зберігаються.' : 'Оновлення ставиться поверх, усі ваші дані зберігаються. Android попросить дозвіл «Встановлення невідомих застосунків» — це нормально.'}</div></div>
  ${window.PC ? '' : `<div class="box"><b>💻 Версія для комп'ютера</b><div class="muted" style="margin:4px 0 8px">Та сама програма для Windows 10 і 11. Оновлюється сама. Дані переносить повна копія з телефона.</div><button class="btn" id="pcl">Надіслати посилання</button></div>`}
  <div class="box"><b>База репітерів</b>
   <div class="muted" style="margin:4px 0">Оновлено: ${esc(upd)} · у базі ${all().length}</div>
   <button class="btn" id="ubase">Оновити базу зараз</button><div class="muted" id="ubs"></div></div>`;
}
function bindUpdBlock() {
  $('#chu2').onclick = async () => { $('#chu2').textContent = 'Перевіряю…'; await checkUpdate(true); render(); };
  $('#urel').onclick = () => { const u = 'https://github.com/' + UPDATE_REPO + '/releases'; window.Android && Android.openUrl ? Android.openUrl(u) : window.open(u); };
  const ins = $('#uinst'); if (ins) ins.onclick = () => { const i = LS('updInfo', {}); window.Android && Android.installUpdate ? (Android.installUpdate(i.url), ins.textContent = 'Завантажую…') : location.href = i.url; };
  const pl = $('#pcl'); if (pl) pl.onclick = () => { const u = 'https://github.com/' + UPDATE_REPO + '/releases/latest/download/Repeaters-PC-Setup.msi'; window.Android && Android.share ? Android.share('Репітери для ПК', u) : prompt('Посилання:', u); };
  document.querySelectorAll('[data-au]').forEach(b => b.onclick = () => { localStorage.autoUpd = b.dataset.au; render(); });
  $('#ubase').onclick = () => { $('#ubs').textContent = 'Оновлюю…'; updateBase(true); };
}
