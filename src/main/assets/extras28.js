// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── 7.9: зона покриття вузла Meshtastic: рельєф + параметри LoRa, підігнані під виміряний сигнал
(function () {
  const X = window.meshX, {nodes, nm} = X, J = (k, d) => { try { return JSON.parse(localStorage[k]) || d; } catch (e) { return d; } }, L10 = Math.log10, RE = 6371e3 * 4 / 3;
  // режим: [SF, смуга кГц, назва]
  const PR = {0: [11, 250, 'LongFast'], 7: [11, 125, 'LongModerate'], 1: [12, 125, 'LongSlow'], 4: [9, 250, 'MediumFast'], 3: [10, 250, 'MediumSlow'], 6: [7, 250, 'ShortFast'], 5: [8, 250, 'ShortSlow'], 8: [7, 500, 'ShortTurbo'], 9: [11, 500, 'LongTurbo']};
  const LIM = {5: -2.5, 6: -5, 7: -7.5, 8: -10, 9: -12.5, 10: -15, 11: -17.5, 12: -20}; // найменший SNR, за якого LoRa ще приймається
  const ENV = {open: ['поле, вода', 3], vill: ['село, дерева', 12], wood: ['ліс', 18], city: ['місто', 22]}, RAY = 240, ST = 160;
  const CL = [[20, '#2ECC71', 'впевнено'], [10, '#F2D15A', 'добре'], [0, '#F2843A', 'на межі']], colM = m => m >= 20 ? CL[0][1] : m >= 10 ? CL[1][1] : m >= 0 ? CL[2][1] : '#F25F5C';

  // ---------- журнал сигналу: прямі пакети з відомими місцями обох вузлів ----------
  let S = J('meshSig', []), sT = 0; const saveS = () => { clearTimeout(sT); sT = setTimeout(() => localStorage.meshSig = JSON.stringify(S = S.slice(-2500)), 2000); };
  const r5 = v => +v.toFixed(5), blur = o => o && o.pb && o.pb < 32 ? 23.3 * 2 ** (10 - o.pb) : 0; // км: наскільки вузол огрубив своє місце
  // свіжість GPS: після запуску в me лежить старе місце, за ним сигнал записувати не можна
  let gpsT = 0; window.addEventListener('DOMContentLoaded', () => { const u = updPos; updPos = function () { const r = u.apply(this, arguments); if (me !== updPos.m) { if (updPos.m && !me.approx && !me.manual) gpsT = Date.now(); updPos.m = me; } return r; }; updPos.m = me; });
  /** Де зараз мій вузол: через Bluetooth/USB він поруч із телефоном, через Wi-Fi може бути деінде. */
  const mine = () => { const o = nodes[X.my()]; if (/^(\d|wi-?fi)/i.test(X.how() || '')) return o && o.lat && !blur(o) ? o : null; return me.approx || me.manual || localStorage.gps === '0' || Date.now() - gpsT > 12e4 ? o && o.lat && !blur(o) && !me.approx && dist(o, me) < .3 ? o : null : me; };
  X.onHear = (n, snr, rssi) => {
    const a = mine(), o = nodes[n]; if (!a || !o || !o.lat) return; const d = dist(a, o); if (d < .1 || blur(o) > d * .2) return;
    const q = S.find(s => s.n === n && dist(s, a) < .03 && dist({lat: s.bl, lon: s.bo}, o) < .05);
    if (q) { const k = Math.min(q.c, 9); q.s = +((q.s * k + snr) / (k + 1)).toFixed(1); if (rssi) q.r = Math.round(((q.r || rssi) * k + rssi) / (k + 1)); q.c++; q.t = Date.now(); } else S.push({n, lat: r5(a.lat), lon: r5(a.lon), bl: r5(o.lat), bo: r5(o.lon), s: +snr.toFixed(1), r: rssi || 0, c: 1, t: Date.now()});
    saveS();
  };
  /** Усі виміряні зв'язки одного місця: інший кінець, SNR або null; ok=0 — відповіді не було. */
  function links(c) {
    const out = [], near = (p, q) => dist(p, q) < .15, add = (a, b, s, r, ok, t) => { const o = near(a, c) ? b : near(b, c) ? a : null; if (o && dist(o, c) >= .1) out.push({lat: o.lat, lon: o.lon, s, r, ok, t}); };
    for (const x of S) add(x, {lat: x.bl, lon: x.bo}, x.s, x.r, 1, x.t);
    for (const p of J('meshRange', [])) { const o = nodes[p.n]; if (!o || !o.lat || blur(o) > .15 || p.ok && p.hop) continue; add(p, o, p.ok ? p.snr : null, 0, p.ok, p.t); }
    return out;
  }

  // ---------- розрахунок ----------
  const Jv = v => v <= -.78 ? 0 : 6.9 + 20 * L10(Math.sqrt((v - .1) ** 2 + 1) + v - .1);
  /** Втрати на перешкодах (Дейгу): головний гребінь і по одному з кожного боку. h — висоти з кривизною Землі. */
  function edge(h, dx, i0, h0, i1, h1, lam, deep) {
    let bv = -9, bi = -1; const D = (i1 - i0) * dx;
    for (let i = i0 + 1; i < i1; i++) { const d1 = (i - i0) * dx, d2 = D - d1, x = i * dx, los = h0 + (h1 - h0) * d1 / D, v = (h[i] - x * x / (2 * RE) - los) * Math.sqrt(2 * D / (lam * d1 * d2)); if (v > bv) { bv = v; bi = i; } }
    if (bi < 0 || bv <= -.78) return 0; let l = Jv(bv);
    if (deep && bv > 0) { const t = h[bi] - (bi * dx) ** 2 / (2 * RE); l += edge(h, dx, i0, h0, bi, t, lam, 0) + edge(h, dx, bi, t, i1, h1, lam, 0); } return l;
  }
  /** Додаткові втрати за радіогоризонтом над гладкою Землею (Рекомендація МСЕ-R P.526, п. 3). h — висоти над середнім рельєфом траси. */
  function round(d, f, h1, h2) {
    const x = 2.188 * Math.cbrt(f) * 8500 ** (-2 / 3) * d, k = 9.575e-3 * f ** (2 / 3) * 8500 ** (-1 / 3), F = x >= 1.6 ? 11 + 10 * L10(x) - 17.6 * x : -20 * L10(x) - 5.6488 * x ** 1.425, G = h => { const B = k * h; return B > 2 ? 17.6 * Math.sqrt(B - 1.1) - 5 * L10(B - 1.1) - 8 : 20 * L10(B + .1 * B ** 3); };
    return Math.max(0, -(F + G(h1) + G(h2)));
  }
  /** Повні втрати, дБ. t1, t2 — висоти антен над середнім рельєфом траси: гора працює як висока щогла, але перші 10 м нерівностей не рахуємо. */
  function total(d, f, h1, h2, t1, t2, ed) {
    const e1 = Math.max(h1, t1), e2 = Math.max(h2, t2), fs = 20 * L10(d / 1000) + 20 * L10(f) + 32.44, pe = 40 * L10(d) - 20 * L10(Math.max(1, h1, t1 - 10)) - 20 * L10(Math.max(1, h2, t2 - 10)); let L = Math.max(fs, pe) + ed;
    if (d > 4124 * (Math.sqrt(e1) + Math.sqrt(e2))) L = Math.max(L, fs + round(d / 1000, f, e1, e2)); return L;
  }
  /** Втрати траси за профілем висот h із кроком dx, м. */
  function loss(h, dx, ha, hb, f) { const n = h.length - 1, d = n * dx; let s = 0; for (const v of h) s += v; s /= n + 1; return total(d, f, ha, hb, h[0] + ha - s, h[n] + hb - s, edge(h, dx, 0, h[0] + ha, n, h[n] - d * d / (2 * RE) + hb, 299.8 / f, 1)); }
  /** SNR у кожній точці променів без поправки на забудову. */
  function field(el, km, o) {
    const dx = km * 1000 / ST, lam = 299.8 / o.f, N = -174 + 10 * L10(o.bw * 1000) + 6, out = new Float32Array(RAY * ST), h = new Float64Array(ST + 1);
    for (let a = 0; a < RAY; a++) {
      h[0] = el[0]; for (let i = 1; i <= ST; i++) h[i] = el[1 + a * ST + i - 1]; const ha = h[0] + o.h; let sum = h[0];
      for (let i = 1; i <= ST; i++) { const d = i * dx, hb = h[i] - d * d / (2 * RE) + o.rh, avg = (sum += h[i]) / (i + 1), L = total(d, o.f, o.h, o.rh, ha - avg, h[i] + o.rh - avg, edge(h, dx, 0, ha, i, hb, lam, 1)); out[a * ST + i - 1] = o.p + o.g + o.rg - L - N; }
    } return out;
  }
  const look = (F, p) => { const d = dist(F.c, p); if (d > F.km) return null; const a = (Math.round(az(F.c, p) / 360 * RAY) % RAY + RAY) % RAY, i = Math.max(0, Math.min(ST - 1, Math.round(d / F.km * ST) - 1)); return F.snr[a * ST + i] + F.b; };
  /** Поправка b: наскільки справжній сигнал відрізняється від прогнозу. Без вимірів — типове загасання місцевості. */
  function fit(F, o) {
    const pr = -ENV[o.env][1], M = links(F.c).map(l => { F.b = 0; const p = look(F, l); return p === null ? null : {...l, p, m: l.s === null || l.s === undefined ? null : l.s > 6 && l.r ? Math.max(l.s, l.r + 174 - 6 - 10 * L10(o.bw * 1000)) : l.s, cap: l.s > 6 && !l.r}; }).filter(Boolean);
    const hub = e => Math.abs(e) < 1.5 ? e * e : 3 * Math.abs(e) - 2.25; let best = 1e18, b = pr;
    for (let t = -60; t <= 25; t += .5) { let c = ((t - pr) / 10) ** 2; for (const m of M) { const q = m.p + t; if (!m.ok) c += q > o.lim ? hub((q - o.lim) / 8) : 0; else if (m.m === null) c += q < o.lim ? hub((q - o.lim) / 8) : 0; else c += m.cap && q > m.m ? 0 : hub((q - m.m) / 8); } if (c < best) { best = c; b = t; } }
    F.b = b; F.M = M.map(m => ({...m, q: m.p + b})); const E = F.M.filter(m => m.ok && m.m !== null && !(m.cap && m.q > m.m)); F.err = E.length ? E.reduce((s, m) => s + Math.abs(m.q - m.m), 0) / E.length : null; F.n = E.length; F.fail = F.M.filter(m => !m.ok).length; F.dif = b - pr;
  }
  /** Точка на відстані d км за азимутом t (радіани), на кулі: на сотнях кілометрів плоска формула вже бреше. */
  const go = (c, t, d) => { const R = Math.PI / 180, w = d / 6371, p = c.lat * R, s = Math.sin(p) * Math.cos(w) + Math.cos(p) * Math.sin(w) * Math.cos(t); return [+(Math.asin(s) / R).toFixed(5), +(c.lon + Math.atan2(Math.sin(t) * Math.sin(w) * Math.cos(p), Math.cos(w) - Math.sin(p) * s) / R).toFixed(5)]; };
  const pts = (c, km, ray = RAY, st = ST) => { const o = [[c.lat, c.lon]]; for (let a = 0; a < ray; a++) for (let i = 1; i <= st; i++) o.push(go(c, a / ray * 2 * Math.PI, km * i / st)); return o; };
  /** Детальність рельєфу за радіусом: до 40 км найкраща, далі грубіша, щоб квадратів карти лишалося близько сотні. */
  const zoom = km => Math.max(6, Math.min(12, Math.floor(Math.log2(170900 / km)))), KMS = [3, 5, 10, 20, 30, 40, 50, 100, 200, 300, 500, 1000];
  /** Чи можна рахувати: рельєф уже є або користувач дозволив завантажити. */
  const allow = (cs, km) => { const A = window.Android, z = zoom(km); if (!A || !A.elevHave) return true; const q = JSON.stringify(cs.flatMap(c => pts(c, km, 72, 20))); return (z < 12 && A.elevHaveZ ? A.elevHaveZ(q, z) : A.elevHave(q)) || confirm(`Рельєфу цього району немає в пам'яті. Завантажити з інтернету${km > 40 ? ', до 15 МБ' : ''}? Потім він працюватиме без мережі. Сервер побачить квадрати карти приблизно ${Math.round(26290 / 2 ** z)} км, але не точні координати.`); };
  const box = f => { const a = f.km / 111.195, l = Math.asin(Math.min(1, Math.sin(a * Math.PI / 180) / Math.cos(f.c.lat * Math.PI / 180))) * 180 / Math.PI; return [f.c.lat - a, f.c.lon - l, f.c.lat + a, f.c.lon + l]; };
  const EL = {}; let run = 0;
  async function terrain(c, km, say) {
    const key = [r5(c.lat), r5(c.lon), km].join(); if (EL[key]) return EL[key]; const P = pts(c, km), out = [], n = 4800, z = zoom(km);
    for (let i = 0; i < P.length; i += n) { say(Math.round(i / P.length * 100)); out.push(...await getElev(P.slice(i, i + n), z)); } if (z < 12) out[0] = (await getElev([P[0]], 12))[0]; /* висота самої антени — точна */ if (out.length !== P.length || out.some(v => typeof v !== 'number')) throw new Error('рельєф неповний'); for (let i = 0; i < out.length; i++) if (out[i] < -30) out[i] = 0; /* дно моря */ const ks = Object.keys(EL); if (ks.length > 9) delete EL[ks[0]]; return EL[key] = out;
  }

  // ---------- малювання ----------
  let Z = null, layer = null;
  function paint(fs, lim) {
    const b = fs.map(box);
    const B = [Math.min(...b.map(x => x[0])), Math.min(...b.map(x => x[1])), Math.max(...b.map(x => x[2])), Math.max(...b.map(x => x[3]))], C = document.createElement('canvas'), n = C.width = C.height = fs.length > 1 ? 440 : 400, g = C.getContext('2d'), I = g.createImageData(n, n), my = l => Math.log(Math.tan(Math.PI / 4 + l * Math.PI / 360)), y1 = my(B[2]), y0 = my(B[0]);
    const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), RG = CL.map(c => [c[0], rgb(c[1])]); let cnt = 0;
    for (let y = 0; y < n; y++) { const lat = (Math.atan(Math.exp(y1 + (y0 - y1) * (y + .5) / n)) * 2 - Math.PI / 2) * 180 / Math.PI; for (let x = 0; x < n; x++) { const p = {lat, lon: B[1] + (B[3] - B[1]) * (x + .5) / n}; let m = -99; for (const f of fs) { const d = dist(f.c, p); if (d > f.km) continue; const a = Math.round(az(f.c, p) / 360 * RAY) % RAY, i = Math.max(0, Math.min(ST - 1, Math.round(d / f.km * ST) - 1)), q = f.snr[a * ST + i] + f.b - lim; if (q > m) m = q; } const c = RG.find(r => m >= r[0]); if (c) { cnt += Math.cos(lat * Math.PI / 180) ** 2; I.data.set([...c[1], 155], (y * n + x) * 4); } } }
    g.putImageData(I, 0, 0); return {url: C.toDataURL(), B: [[B[0], B[1]], [B[2], B[3]]], km2: cnt / n / n * (y1 - y0) * (B[3] - B[1]) * Math.PI / 180 * 6371 ** 2};
  }
  function show(zoom) {
    if (layer) { try { layer.remove(); } catch (e) {} layer = null; } if (!Z && X.map && X.map.__lg) { try { X.map.__lg.remove(); } catch (e) {} X.map.__lg = null; } if (!Z || !X.map || !document.getElementById('mmap')) return; layer = L.layerGroup().addTo(X.map);
    L.imageOverlay(Z.im.url, Z.im.B, {opacity: 1, interactive: false}).addTo(layer);
    for (const f of Z.fs) { L.circleMarker([f.c.lat, f.c.lon], {radius: 5, color: '#fff', weight: 2, fillColor: '#000', fillOpacity: 1, interactive: false}).addTo(layer); for (const m of f.M) L.circleMarker([m.lat, m.lon], {radius: 6, color: '#0E1417', weight: 1.5, fillColor: !m.ok ? '#F25F5C' : m.s === null ? '#8FA3AB' : colM(m.s - Z.o.lim), fillOpacity: 1}).bindPopup(`<b>Виміряно</b> ${new Date(m.t).toLocaleDateString('uk')}<br>${!m.ok ? 'відповіді не було' : m.s === null ? 'зв\'язок був' : 'SNR ' + (+m.s).toFixed(1) + ' дБ'}<br>Прогноз: SNR ${m.q.toFixed(1)} дБ<br>${dist(f.c, m).toFixed(2)} км`).addTo(layer); }
    if (!X.map.__lg) { const c = X.map.__lg = L.control({position: 'topright'}); c.onAdd = () => { const d = L.DomUtil.create('div'); d.style.cssText = 'background:#0E1417d9;color:#E6EEF0;border-radius:10px;padding:6px 10px;font:12px/1.5 sans-serif'; d.innerHTML = CL.map(q => `<div><span style="color:${q[1]}">■</span> ${q[2]}</div>`).join(''); return d; }; c.addTo(X.map); }
    if (zoom) X.map.fitBounds(Z.im.B, {padding: [10, 10], animate: false});
  }
  const word = m => m >= 20 ? 'впевнений зв\'язок' : m >= 10 ? 'добрий зв\'язок' : m >= 0 ? 'на межі, з пропусками' : m >= -8 ? 'навряд, хіба що з високого місця' : 'зв\'язку не буде';
  function tap(e) { if (X.placing) return; if (arm && $('#cvk')) return setPt(e.latlng); if (!Z) return; const p = {lat: e.latlng.lat, lon: e.latlng.lng}; let b = null; for (const f of Z.fs) { const q = look(f, p); if (q !== null && (!b || q > b.q)) b = {q, f}; } if (b) covPin.pop(X.map, e.latlng, `<b>${word(b.q - Z.o.lim)}</b><br>Прогноз SNR ${b.q > 12 ? 'понад 12' : b.q.toFixed(0)} дБ, запас ${Math.round(b.q - Z.o.lim)} дБ<br>${dist(b.f.c, p).toFixed(1)} км до «${esc(b.f.name)}»`, setPt); else covPin.pop(X.map, e.latlng, 'Поза зоною розрахунку.', setPt); }

  /** Своя точка для розрахунку: торкнутися карти, далі можна тягнути. Одна на обидві карти покриття, лише в пам'яті пристрою. */
  window.covPin = {
    get: () => { const p = J('covPt', null); return p && isFinite(p.lat) && isFinite(p.lon) ? p : null; }, mk: null,
    show(map, on, moved) { if (this.mk) { try { this.mk.remove(); } catch (e) {} this.mk = null; } const p = this.get(); if (!on || !p || !map) return; this.mk = L.marker([p.lat, p.lon], {draggable: true, zIndexOffset: 900, icon: L.divIcon({className: '', iconSize: [36, 36], iconAnchor: [18, 34], html: '<div style="font-size:32px;line-height:36px;text-align:center;filter:drop-shadow(0 1px 2px #000)">📌</div>'})}).addTo(map); this.mk.on('dragend', () => { const q = this.mk.getLatLng(); this.set(q); moved(); }); },
    set(l) { localStorage.covPt = JSON.stringify({lat: r5(l.lat), lon: r5(l.lng)}); },
    /** Вікно з прогнозом у місці дотику: звідси ж можна перерахувати. */
    pop(map, ll, html, go) { const d = document.createElement('div'); d.innerHTML = html + '<br><button style="margin-top:8px;padding:8px 12px;border-radius:10px;border:0;background:#5FD3B4;color:#0E1518;font-weight:700">📌 Рахувати звідси</button>'; d.querySelector('button').onclick = () => { map.closePopup(); go(ll); }; L.popup().setLatLng(ll).setContent(d).openOn(map); }};
  let arm = false; const setPt = ll => { covPin.set(ll); arm = false; const s = $('#cvk'); if (!s) return X.covOpen('pt', 1); s.value = 'pt'; s.onchange(); $('#cvgo').click(); };
  const pin = () => covPin.show(X.map, $('#cvk') && $('#cvk').value === 'pt', () => $('#cvgo') && $('#cvgo').click()), hint = () => { const h = $('#cvh1'); if (h) h.textContent = arm ? '👆 Торкніться карти там, де стоятиме антена.' : $('#cvk').value === 'pt' ? 'Шпильку 📌 можна перетягнути: зона перерахується.' : ''; if (arm) { const m = document.getElementById('mmap'); if (m) m.scrollIntoView({block: 'start'}); } };

  // ---------- панель ----------
  const num = (id, d, lo, hi) => { const e = $('#' + id), v = parseFloat(String(e.value).replace(',', '.')); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
  const place = k => { if (k === 'pt') { const p = covPin.get(); return p && {...p, name: 'Своя точка'}; } if (k === 'me') return {lat: me.lat, lon: me.lon, name: 'Телефон'}; if (k === 'c') { const c = X.map.getCenter(); return {lat: c.lat, lon: c.lng, name: 'Точка на карті'}; } const o = nodes[k]; return o && o.lat ? {lat: o.lat, lon: o.lon, name: nm(+k), blur: blur(o)} : null; };
  const reg = () => X.val(6, 7) || +localStorage.meshReg || 0, sf = () => X.cfg[6] && !X.val(6, 1) && X.val(6, 4) ? [X.val(6, 4), {31: 31.25, 62: 62.5}[X.val(6, 3)] || X.val(6, 3) || 250, 'свій режим вузла'] : null;
  const P0 = () => { const r = reg(), t = X.val(6, 10), m = {15: 14, 14: 10, 2: 10}[r] || 22; return t ? Math.min(t, 30) : r ? m : 14; };
  X.covOpen = (k, go) => {
    const b = $('#mbox2'); if (!b) return; if (X.cfg[6]) localStorage.meshReg = X.val(6, 7);
    const pos = Object.keys(nodes).filter(n => nodes[n].lat).sort((a, c) => (+c === X.my()) - (+a === X.my()) || (nodes[c].heard || 0) - (nodes[a].heard || 0)), sv = J('meshCov', {}), G = {rh: 1.5, rg: 2, env: 'vill', km: 10, ...sv.g}; k = k && (pos.includes(k) || k === 'me' || k === 'pt' || k === 'c' || k === 'all' && pos.length > 1) ? k : pos.includes(String(sv.k)) || ['me', 'c'].includes(sv.k) || sv.k === 'pt' && covPin.get() || sv.k === 'all' && pos.length > 1 ? sv.k : pos[0] || 'me';
    const own = sf(), pre = own ? 'own' : X.cfg[6] ? X.val(6, 2) : G.pre || 0, sel = (id, L, v) => `<select id="${id}">${L.map(([a, n]) => `<option value="${a}" ${String(a) === String(v) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`, inp = (id, v) => `<input id="${id}" inputmode="decimal" value="${v}">`;
    b.innerHTML = `<div class="box"><div style="display:flex;justify-content:space-between;align-items:center"><b>📡 Зона покриття</b><button class="chip" id="cvx">✕</button></div>
      <label>Звідки рахувати</label>${sel('cvk', [...pos.map(n => [n, (+n === X.my() ? '★ ' : '') + nm(+n) + (blur(nodes[n]) ? ' (місце приблизне)' : '')]), ...(pos.length > 1 ? [['all', `Уся мережа разом (до 8 вузлів)`]] : []), ['me', '📍 Де я зараз'], ['pt', '📌 Своя точка на карті'], ['c', '✛ Центр карти']], k)}
      <button class="btn" id="cvpt" style="margin-top:8px">📌 Поставити точку на карті</button><div class="muted" id="cvh1" style="margin:6px 0"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label>Антена вузла над землею, м</label>${inp('cvh', '')}</div><div><label>Підсилення антени, dBi</label>${inp('cvg', '')}</div><div><label>Потужність, дБм</label>${inp('cvp', '')}</div><div><label>Радіус</label>${sel('cvr', KMS.map(k => [k, k + ' км']), G.km)}</div><div><label>Антена другого вузла, м</label>${inp('cvrh', G.rh)}</div><div><label>Її підсилення, dBi</label>${inp('cvrg', G.rg)}</div></div>
      <label>Навколо здебільшого</label>${sel('cve', Object.entries(ENV).map(([a, x]) => [a, x[0]]), G.env)}
      <label>Режим LoRa</label>${sel('cvm', [...(own ? [['own', `${own[2]}: SF${own[0]}, ${own[1]} кГц`]] : []), ...Object.entries(PR).map(([a, x]) => [a, `${x[2]} (SF${x[0]})`])], pre)}
      <button class="btn pri" id="cvgo" style="margin-top:12px">Показати зону</button><div id="cvo" style="margin-top:10px"></div></div>`;
    const load = () => { const q = {h: $('#cvk').value === 'all' ? 5 : 2, g: 2, p: P0(), ...(sv.n || {})[$('#cvk').value]}; $('#cvh').value = q.h; $('#cvg').value = q.g; $('#cvp').value = q.p; };
    load(); const store = () => { const id = $('#cvk').value; sv.k = id; sv.n = sv.n || {}; if (id !== 'c') sv.n[id] = {h: num('cvh', 2, .5, 20000), g: num('cvg', 2, -10, 30), p: num('cvp', 14, 0, 37)}; sv.g = {rh: num('cvrh', 1.5, .5, 20000), rg: num('cvrg', 2, -10, 30), env: $('#cve').value, km: +$('#cvr').value, pre: $('#cvm').value === 'own' ? 0 : +$('#cvm').value}; localStorage.meshCov = JSON.stringify(sv); };
    const chg = () => { load(); arm = $('#cvk').value === 'pt' && !covPin.get(); pin(); hint(); }; $('#cvk').onchange = chg; $('#cvpt').onclick = () => { $('#cvk').value = 'pt'; load(); arm = true; pin(); hint(); }; arm = $('#cvk').value === 'pt' && !covPin.get(); pin(); hint(); $('#cvx').onclick = () => { run++; Z = null; arm = false; show(); b.innerHTML = ''; pin(); }; $('#cvgo').onclick = () => { store(); calc(pos, sv); }; if (Z) info(); if (go) $('#cvgo').click(); else if (arm) hint(); else b.scrollIntoView();
  };
  async function calc(pos, sv) {
    const id = $('#cvk').value, me0 = ++run, out = t => { const e = $('#cvo'); if (e && me0 === run) e.innerHTML = t; }, w = $('#cvm').value === 'own' ? sf() : PR[$('#cvm').value], km = +$('#cvr').value;
    const base = {f: [2, 14].includes(reg()) ? 433.5 : reg() === 1 ? 915 : 868, bw: w[1], lim: LIM[w[0]], rh: num('cvrh', 1.5, .5, 20000), rg: num('cvrg', 2, -10, 30), env: $('#cve').value}, now = {h: num('cvh', 2, .5, 20000), g: num('cvg', 2, -10, 30), p: num('cvp', 14, 0, 37)};
    const T = id === 'all' ? pos.filter(n => blur(nodes[n]) <= .15).slice(0, 8).map(n => ({c: place(n), o: {...base, ...now, ...(+n === X.my() || (sv.n || {})[n] ? (sv.n || {})[n] : {})}})) : [{c: place(id), o: {...base, ...now}}]; if (id === 'pt' && !T[0].c) { arm = true; hint(); return; } if (!T.length || !T[0].c) return out('<p>Немає вузлів із точним місцем.</p>');
    if (!allow(T.map(t => t.c), km)) return;
    try {
      const fs = []; for (const [i, t] of T.entries()) { const el = await terrain(t.c, km, p => out(`<p class="muted">Рельєф${T.length > 1 ? ` ${i + 1} з ${T.length}` : ''}: ${p}%</p>`)); if (me0 !== run) return; out('<p class="muted">Рахую…</p>'); await new Promise(r => setTimeout(r, 20)); const F = {c: t.c, name: t.c.name, km, snr: field(el, km, t.o)}; fit(F, t.o); fs.push(F); }
      if (me0 !== run) return; Z = {fs, o: base, mode: w[2], im: paint(fs, base.lim)}; show(true); info(); const mm = document.getElementById('mmap'); if (mm) mm.scrollIntoView({block: 'start'});
    } catch (e) { out(`<p>⚠ Не вдалося: ${esc(e.message)}. Завантажене збереглося, натисніть ще раз.</p>`); }
  }
  /** Крок розрахунку — 1/160 радіуса: для малої зони великий радіус надто грубий. */
  const small = (far, km) => { const b = KMS.find(k => k >= Math.max(3, Math.max(far, km / ST) * 1.4)); return km > 5 && far < km * .1 && b < km ? b : 0; };
  function info() {
    const e = $('#cvo'); if (!e || !Z) return; const {fs, o, im} = Z, n = fs.reduce((s, f) => s + f.n, 0), bad = fs.reduce((s, f) => s + f.fail, 0), F = fs[0]; let far = 0, edgeN = 0; const R = [];
    for (const f of fs) for (let a = 0; a < RAY; a++) { let r = 0; for (let i = 0; i < ST; i++) if (f.snr[a * ST + i] + f.b >= o.lim) r = (i + 1) / ST * f.km; R.push(r); if (r > far) far = r; if (r >= f.km * .99) edgeN++; } R.sort((a, b) => a - b);
    const err = fs.filter(f => f.err !== null), avg = err.length ? err.reduce((s, f) => s + f.err * f.n, 0) / n : 0;
    e.innerHTML = `<div style="display:flex;gap:12px;flex-wrap:wrap;font-size:13px">${CL.map(c => `<span><span style="color:${c[1]}">■</span> ${c[2]}</span>`).join('')}<span class="muted">без кольору — немає</span></div>
      <p style="margin:8px 0">Площа: <b>${im.km2 < 10 ? im.km2.toFixed(1) : Math.round(im.km2)} км²</b>. Найдалі: <b>${far.toFixed(1)} км</b>, зазвичай ${R[R.length >> 1].toFixed(1)} км.${edgeN > RAY * .05 ? ' Зона виходить за край: збільште радіус.' : ''}${small(far, F.km) ? ` Зона значно менша за радіус: виберіть ${small(far, F.km)} км, буде точніше.` : ''}</p>
      <p style="margin:8px 0">${n || bad ? `✓ <b>Підігнано під ваш сигнал</b>: вимірів ${n}${bad ? `, місць без відповіді ${bad}` : ''}.${n ? ` Середня похибка ${avg.toFixed(0)} дБ.` : ''}${fs.length === 1 ? Math.abs(F.dif) < 3 ? ' Прогноз майже збігся.' : ` Сигнал ${F.dif < 0 ? 'слабший' : 'кращий'} за типовий на ${Math.abs(F.dif).toFixed(0)} дБ.` : ''}${n + bad < 5 ? ' Вимірів ще мало, тому зона приблизна.' : ''}` : '⚠ <b>Лише прогноз</b>: вимірів для цього місця ще немає. Пройдіться з вузлом: застосунок сам запише сигнал прямих пакетів. Швидше буде через вкладку «📶 Дальність».'}</p>
      ${fs.some(f => f.c.blur) ? `<p style="margin:8px 0">⚠ Вузол передає приблизне місце, похибка до ${fs.find(f => f.c.blur).c.blur.toFixed(1)} км. Зона може бути зсунута.</p>` : ''}
      <p class="muted">Дотик до карти — прогноз у цій точці, звідти ж можна перерахувати. Кружечки — виміряний сигнал. Рельєф враховано, окремі будинки й дерева — ні. ${Z.mode}, потрібен SNR від ${o.lim} дБ.</p>${S.length ? `<button class="chip" id="cvc">🗑 Стерти журнал сигналу (${S.length})</button>` : ''}`;
    if ($('#cvc')) $('#cvc').onclick = () => { if (confirm('Стерти записаний сигнал? Точки тесту дальності залишаться.')) { S = []; clearTimeout(sT); localStorage.removeItem('meshSig'); $('#cvc').remove(); } };
  }
  const rm = X.renderMap; X.renderMap = m => { rm(m); layer = null; X.map.on('click', tap); $('#mcov').onclick = () => X.covOpen(); show(); };
  const rr = X.renderRng; X.renderRng = m => { rr(m); const g = document.getElementById('rgm'); if (g) { g.insertAdjacentHTML('afterend', '<div class="form"><button class="btn pri" id="rgz">📡 Зона покриття за цими вимірами</button></div>'); $('#rgz').onclick = () => { const k = $('#rgn').value; if (!nodes[k] || !nodes[k].lat) return alert('Цей вузол не передає свого місця, тому зону від нього не порахувати.'); X.go('map'); X.covOpen(k); }; } };
  window.__cov = {loss, allow, KMS, small, round, box, terrain, paint, CL, ENV, PR, LIM, reg, sf, P0, blur, colM, word,field, fit, links, look, edge, calc, get Z() { return Z; }, get S() { return S; }, RAY, ST};
  if (typeof CHANGES === 'object') CHANGES['7.9'] = ['📡 Мештастік → Карта → «Зона покриття»: де вузол чути впевнено, добре й на межі. Враховано рельєф, антену, потужність і режим LoRa', 'Зона сама підлаштовується під виміряний сигнал: застосунок записує силу прямих пакетів, поки ви ходите чи їдете', 'Можна приміряти нове місце для вузла або побачити зону всієї мережі'];
})();
