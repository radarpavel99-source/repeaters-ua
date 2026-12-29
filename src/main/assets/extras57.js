// ── 10.13: де поставити ретранслятори, щоб з'єднати точки А, Б, В: LoRa, рації, своя частота
(function () {
  const $$ = id => document.getElementById(id), J = (k, d) => { try { return JSON.parse(localStorage[k]) || d; } catch (e) { return d; } }, L10 = Math.log10, KY = 111.195, LT = 'АБВГДЕЖЗ';
  const nv = (id, d, lo, hi) => { const v = parseFloat(String($$(id).value).replace(',', '.')), r = isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; $$(id).value = r; return r; };
  const sel = (id, l, v) => `<select id="${id}">${l.map(([a, n]) => `<option value="${a}" ${String(a) === String(v) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`, inp = (id, v) => `<input id="${id}" inputmode="decimal" value="${v}">`, fld = (n, x) => `<div><label>${n}</label>${x}</div>`;
  const VT = [['lo', '🛰 LoRa'], ['ra', '📻 Рація'], ['my', '🎛 Своя']], ENVW = {open: 1, vill: 7, wood: 13, city: 16}, BANDS = {2: ['2 м (145 МГц)', 145.5], 70: ['70 см (435 МГц)', 435], cb: ['Сі-Бі (27 МГц)', 27.2]};
  const D0 = {lo: {b: 433.5, md: 0, p: 22, g: 2, pg: 2, h: 8, ph: 1.5, env: 'vill', link: 'mesh', res: 6}, ra: {b: '2', p: 5, g: 6, pg: -4, h: 20, ph: 1.5, env: 'vill', link: 'link', res: 6}, my: {f: 145.5, p: 10, g: 6, pg: 2, h: 20, ph: 2, env: 'vill', link: 'link', res: 6}};
  let mp = null, lay = null, R = null, run = 0, vi = 0, ok1 = false;
  const pts = () => J('rplPts', []), saveP = P => { localStorage.rplPts = JSON.stringify(P); }, lab = i => LT[i], xy = p => [+p.lat.toFixed(6), +p.lon.toFixed(6)];
  const st = () => { const o = J('rpl', {}); return {t: 'lo', T: {}, ...o}; };

  // ---------- радіочастина ----------
  /** Що рахуємо: частота, бюджет лінії точка-ретранслятор (pr) і ретранслятор-ретранслятор (rr), дБ допустимих втрат. */
  function radio(t, q) {
    const f = t === 'lo' ? +q.b : t === 'my' ? q.f : BANDS[q.b][1], he = h => t === 'lo' ? h : Math.hypot(h, .64 * 299.8 / f);
    if (t === 'lo') { const m = __cov.PR[q.md] || __cov.PR[0], n = -174 + 10 * L10(m[1] * 1000) + 6, b = q.p - n - __cov.LIM[m[0]] - __cov.ENV[q.env][1]; return {f, pr: b + q.g + q.pg, rr: b + 2 * q.g, pp: b + 2 * q.pg, hr: q.h, hp: q.ph, he}; }
    // ЧМ 12,5 кГц, розбірливо від 10 дБ; рація в руках втрачає ще 4 дБ; шум ефіру як у «Зоні покриття»
    const n = -174 + 10 * L10(12500) + 6 + (f < 50 ? 18 : f < 200 ? 6 : 2), b = 30 + 10 * L10(q.p) - n - 10 - ENVW[q.env]; return {f, pr: b + q.g + q.pg - (t === 'ra' ? 4 : 0), rr: b + 2 * q.g, pp: b + 2 * q.pg - (t === 'ra' ? 8 : 0), hr: he(q.h), hp: he(q.ph), he};
  }
  const flat = (km, ha, hb, f) => __cov.loss(new Float64Array(33), km * 1000 / 32, ha, hb, f);
  /** Дальність над рівною землею: з неї беруться крок пошуку й межі. */
  function reach(b, ha, hb, f) { let lo = .05, hi = 400; for (let i = 0; i < 24; i++) { const m = Math.sqrt(lo * hi); if (flat(m, ha, hb, f) <= b) lo = m; else hi = m; } return lo; }

  // ---------- оптимальна мережа ----------
  /** Найдешевше дерево, що з'єднує всі кінці (Дрейфус — Вагнер, вага на вершинах). adj[v] = [[u, ціна ребра]…]; thru — чи передають далі самі точки. */
  function tree(n, k, w, adj, thru) {
    const A = 1 << (k - 1), root = k - 1, D = [], P = [], pass = v => v >= k || thru;
    for (let s = 1; s < A; s++) {
      const d = D[s] = new Float64Array(n).fill(1e9), p = P[s] = new Array(n), one = (s & (s - 1)) === 0, me1 = one ? Math.log2(s) : -1; if (one) d[me1] = 0;
      else for (let a = (s - 1) & s; a > (s ^ a); a = (a - 1) & s) { const x = D[a], y = D[s ^ a]; for (let v = 0; v < n; v++) if (pass(v)) { const c = x[v] + y[v] - w[v]; if (c < d[v]) { d[v] = c; p[v] = [1, a]; } } }
      const H = []; const push = (c, v) => { let i = H.push([c, v]) - 1; while (i) { const q = (i - 1) >> 1; if (H[q][0] <= H[i][0]) break; [H[q], H[i]] = [H[i], H[q]]; i = q; } }, pop = () => { const r = H[0], e = H.pop(); if (H.length) { H[0] = e; let i = 0; for (;;) { let l = 2 * i + 1; if (l >= H.length) break; if (l + 1 < H.length && H[l + 1][0] < H[l][0]) l++; if (H[i][0] <= H[l][0]) break; [H[l], H[i]] = [H[i], H[l]]; i = l; } } return r; };
      for (let v = 0; v < n; v++) if (d[v] < 1e8) push(d[v], v);
      while (H.length) { const [c, v] = pop(); if (c > d[v]) continue; if (!pass(v) && v !== me1) continue; for (const [u, e] of adj[v]) { if (!thru && u < k && v < k) continue; const x = c + w[u] + e; if (x < d[u] - 1e-9) { d[u] = x; p[u] = [2, v]; push(x, u); } } }
    }
    if (D[A - 1][root] > 1e8) return null; const E = new Map(), V = new Set();
    (function back(s, v) { V.add(v); const p = P[s][v]; if (!p) return; if (p[0] === 1) { back(p[1], v); back(s ^ p[1], v); } else { E.set(Math.min(v, p[1]) + '_' + Math.max(v, p[1]), [v, p[1]]); back(s, p[1]); } })(A - 1, root);
    return {V: [...V], E: [...E.values()], c: D[A - 1][root]};
  }
  /** Найменше окремих репітерів, щоб кожну точку чув хоча б один. */
  function cover(n, k, w, mat) {
    const F = 1 << k, best = new Map(); for (let v = k; v < n; v++) { let m = 0, q = 0; for (let i = 0; i < k; i++) { const x = mat(i, v); if (x >= 0) { m |= 1 << i; q += Math.min(20, x); } } if (m) { const c = w[v] - q / 400, o = best.get(m); if (!o || c < o[0]) best.set(m, [c, v]); } }
    const d = new Float64Array(F).fill(1e9), p = []; d[0] = 0; for (let s = 0; s < F; s++) if (d[s] < 1e8) for (const [m, [c, v]] of best) { const t = s | m; if (t !== s && d[s] + c < d[t]) { d[t] = d[s] + c; p[t] = [s, v]; } }
    if (d[F - 1] > 1e8) return null; const S = []; for (let s = F - 1; s; s = p[s][0]) S.push(p[s][1]); const E = []; for (let i = 0; i < k; i++) { const v = S.reduce((a, b) => mat(i, b) > mat(i, a) ? b : a); E.push([i, v]); } return {V: [...Array(k).keys(), ...S], E, c: d[F - 1]};
  }
  window.__rpl = {tree, cover, radio, reach, get R() { return R; }};

  // ---------- рельєф ----------
  /** Висоти точок із детальністю z. Дозвіл на завантаження питаємо один раз. */
  async function elev(P, z, alive) {
    const A = window.Android, o = []; if (!ok1 && A && A.elevHave) { const q = JSON.stringify(P); if (!(z < 12 && A.elevHaveZ ? A.elevHaveZ(q, z) : A.elevHave(q))) { if (!confirm('Рельєфу цього району немає в пам\'яті. Завантажити з інтернету, до 30 МБ? Потім він працюватиме без мережі. Сервер побачить квадрати карти від 6 км завбільшки, але не ваші точки.')) throw new Error('без рельєфу порахувати не можна'); ok1 = true; } }
    for (let i = 0; i < P.length; i += 4800) { o.push(...await getElev(P.slice(i, i + 4800), z)); if (!alive()) throw 0; }
    if (o.length !== P.length || o.some(v => typeof v !== 'number')) throw new Error('рельєф неповний'); return o.map(v => v < -30 ? 0 : v);
  }
  /** Сітка висот прямокутника з двовимірною інтерполяцією. */
  async function grid(b, nx, ny, z, alive) {
    const P = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) P.push([+(b[0] + (b[2] - b[0]) * j / (ny - 1)).toFixed(6), +(b[1] + (b[3] - b[1]) * i / (nx - 1)).toFixed(6)]); const H = Float32Array.from(await elev(P, z, alive));
    return {b, nx, ny, H, in: (a, o) => a >= b[0] && a <= b[2] && o >= b[1] && o <= b[3], at(a, o) { const x = Math.max(0, Math.min(nx - 1.001, (o - b[1]) / (b[3] - b[1]) * (nx - 1))), y = Math.max(0, Math.min(ny - 1.001, (a - b[0]) / (b[2] - b[0]) * (ny - 1))), i = x | 0, j = y | 0, u = x - i, v = y - j, q = j * nx + i; return (H[q] * (1 - u) + H[q + 1] * u) * (1 - v) + (H[q + nx] * (1 - u) + H[q + nx + 1] * u) * v; }};
  }
  /** Найвищі точки клітинок cell км у межах сітки. */
  function peaks(g, cell, kx, keep) {
    const M = new Map(); for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) { const lat = g.b[0] + (g.b[2] - g.b[0]) * j / (g.ny - 1), lon = g.b[1] + (g.b[3] - g.b[1]) * i / (g.nx - 1), k = Math.floor((lat - g.b[0]) * KY / cell) + '_' + Math.floor((lon - g.b[1]) * kx / cell), h = g.H[j * g.nx + i], o = M.get(k); if ((!o || h > o.h) && keep({lat, lon})) M.set(k, {lat, lon, h}); } return [...M.values()];
  }

  // ---------- пошук ----------
  async function find(t, q) {
    const id = ++run, alive = () => id === run, out = x => { const e = $$('rpo'); if (e && alive()) e.innerHTML = x; }, say = x => { out(`<p class="muted">${x}</p>`); return new Promise(r => setTimeout(r, 0)); }, T = pts(), k = T.length; if (k < 2) return out('<p>Поставте на карті щонайменше дві точки.</p>');
    const kx = KY * Math.cos(T.reduce((s, p) => s + p.lat, 0) / k * Math.PI / 180), o = radio(t, q), rp = reach(o.pr - q.res, o.hr, o.hp, o.f), rr = reach(o.rr - q.res, o.hr, o.hr, o.f), thru = q.link === 'mesh', solo = q.link === 'solo', pad = Math.max(1, Math.min(40, rp * 1.5));
    let span = 0; T.forEach(a => T.forEach(b => { span = Math.max(span, dist(a, b)); })); if (span > 300) return out('<p>⚠ Точки задалеко: найбільше 300 км між крайніми.</p>'); if (span < .05) return out('<p>⚠ Точки стоять в одному місці.</p>');
    try {
      await say('Читаю рельєф…'); const B = [Math.min(...T.map(p => p.lat)) - pad / KY, Math.min(...T.map(p => p.lon)) - pad / kx, Math.max(...T.map(p => p.lat)) + pad / KY, Math.max(...T.map(p => p.lon)) + pad / kx], wk = (B[3] - B[1]) * kx, hk = (B[2] - B[0]) * KY, half = Math.max(wk, hk) / 2, zg = Math.max(6, Math.min(12, Math.floor(Math.log2(170900 / half)))), nx = Math.max(30, Math.min(400, Math.round(Math.sqrt(19000 * wk / hk)))), ny = Math.max(30, Math.min(400, Math.round(19000 / nx))), G = await grid(B, nx, ny, zg, alive);
      // біля точок — детальніше: там рація чи вузол із низькою антеною дістає лише кілька кілометрів
      const LG = [], lr = Math.min(pad, 25), step = Math.max(wk / nx, hk / ny); if (step > lr / 25) { const z = Math.max(8, Math.min(12, Math.floor(Math.log2(52580 / lr)))); for (const [i, p] of T.entries()) { await say(`Рельєф біля точки ${lab(i)}…`); LG.push(await grid([p.lat - lr / KY, p.lon - lr / kx, p.lat + lr / KY, p.lon + lr / kx], 48, 48, z, alive)); } }
      const hz = (a, b) => { for (const g of LG) if (g.in(a, b)) return g.at(a, b); return G.at(a, b); };
      await say('Шукаю висоти…'); const near = p => { for (let i = 0; i < k; i++) { const di = dist(p, T[i]); if (di < pad) return true; for (let j = 0; j < i; j++) if (di + dist(p, T[j]) < dist(T[i], T[j]) * 1.12 + 2) return true; } return false; };
      let cell = Math.max(step * 1.01, Math.min(rr / 4, half / 5)), C = peaks(G, cell, kx, near); while (C.length > 520) { cell *= 1.2; C = peaks(G, cell, kx, near); }
      LG.forEach((g, i) => C.push(...peaks(g, lr / 5, kx, p => dist(p, T[i]) < lr))); C = C.filter((c, i) => T.every(p => dist(p, c) > .03) && !C.some((x, j) => j < i && dist(x, c) < Math.min(.3, step)));
      // уточнюємо вершини кандидатів, щоб радити саму гору, а не її схил
      const F = [], fr = c => Math.min(step, .8); for (const c of C) for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) F.push([+(c.lat + y * fr(c) / 3 / KY).toFixed(6), +(c.lon + x * fr(c) / 3 / kx).toFixed(6)]); const zf = half > 60 ? 10 : half > 25 ? 11 : 12, fh = await elev(F, zf, alive); C = C.map((c, i) => { let m = i * 49 + 24; for (let j = i * 49; j < i * 49 + 49; j++) if (fh[j] > fh[m] + 1) m = j; return {lat: F[m][0], lon: F[m][1], h: fh[m]}; });
      const N = [...T, ...C], n = N.length, th = await elev(T.map(xy), 12, alive); T.forEach((p, i) => { N[i] = {...p, h: th[i]}; });
      const ht = i => i < k ? T[i].m ? o.he(T[i].m) : o.hp : o.hr, PF = new Map(), bud = (i, j) => i < k && j < k ? o.pp : i < k || j < k ? o.pr : o.rr, MT = new Float32Array(n * n).fill(-99), set = (i, j, v) => { MT[i * n + j] = MT[j * n + i] = v; }, prof = new Float64Array(41);
      for (let i = 0; i < n; i++) {
        if (i % 12 === 0) { await say(`Перевіряю траси: ${Math.round((1 - ((n - i) / n) ** 2) * 100)}%`); if (!alive()) return; }
        for (let j = Math.max(i + 1, solo ? k : 0); j < n; j++) { if (solo && i >= k) break; const a = N[i], b = N[j], d = dist(a, b), bu = bud(i, j) - q.res; if (d < .02 || 32.44 + 20 * L10(d) + 20 * L10(o.f) > bu) continue; const s = Math.max(4, Math.min(40, Math.ceil(d / step * 1.3))), P = s === 40 ? prof : new Float64Array(s + 1); P[0] = a.h; P[s] = b.h; for (let x = 1; x < s; x++) P[x] = hz(a.lat + (b.lat - a.lat) * x / s, a.lon + (b.lon - a.lon) * x / s); set(i, j, bu - __cov.loss(P, d * 1000 / s, ht(i), ht(j), o.f)); }
      }
      // точна перевірка обраних трас; що не підтвердилося — відкидаємо й шукаємо знову
      const seen = new Set(), exact = async E => { const L = E.filter(([a, b]) => !seen.has(Math.min(a, b) * n + Math.max(a, b))); if (!L.length) return; const s = 160, by = {}; for (const e of L) { const d = dist(N[e[0]], N[e[1]]), z = d > 100 ? 10 : d > 40 ? 11 : 12; (by[z] = by[z] || []).push(e); } for (const z in by) { const P = by[z].flatMap(([a, b]) => Array.from({length: s + 1}, (_, x) => xy({lat: N[a].lat + (N[b].lat - N[a].lat) * x / s, lon: N[a].lon + (N[b].lon - N[a].lon) * x / s}))), H = await elev(P, +z, alive); by[z].forEach(([a, b], i) => { const p = Float64Array.from(H.slice(i * (s + 1), (i + 1) * (s + 1))); p[0] = N[a].h; p[s] = N[b].h; PF.set(Math.min(a, b) * n + Math.max(a, b), [a, b, p]); set(a, b, bud(a, b) - q.res - __cov.loss(p, dist(N[a], N[b]) * 1000 / s, ht(a), ht(b), o.f)); seen.add(Math.min(a, b) * n + Math.max(a, b)); }); } };
      const pairs = []; for (let i = 0; i < k; i++) for (let j = 0; j < i; j++) pairs.push([j, i]); if (o.pp > 0) await exact(pairs); const dir = pairs.map(([a, b]) => [a, b, MT[a * n + b]]);
      const w = new Float64Array(n).fill(1); for (let i = 0; i < k; i++) w[i] = 0; const vars = [], cost = v => .12 * Math.max(0, 20 - v) / 20 + .001;
      const solve = () => { if (solo) return cover(n, k, w, (i, v) => MT[i * n + v]); const adj = Array.from({length: n}, () => []); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const v = MT[i * n + j]; if (v >= 0) { const c = cost(v); adj[i].push([j, c]); adj[j].push([i, c]); } } return tree(n, k, w, adj, thru); };
      for (let v = 0; v < 3; v++) { let r = null; for (let it = 0; it < 14; it++) { await say(`Складаю мережу, варіант ${v + 1}…`); if (!alive()) return; r = solve(); if (!r) break; await exact(r.E); if (r.E.every(([a, b]) => MT[a * n + b] >= 0)) break; r = {...r, weak: true}; } if (!r || r.weak && v) break; const S = r.V.filter(x => x >= k); if (vars.some(x => x.S.join() === S.join())) break; vars.push({S, E: r.E.map(([a, b]) => [a, b, MT[a * n + b]]), weak: r.weak}); if (!S.length) break; for (let i = k; i < n; i++) if (S.some(s => dist(N[s], N[i]) < Math.max(cell, .5))) w[i] += .6; }
      // якщо всіх не з'єднати — хто до кого дістає хоча б через ретранслятори
      let grp = null; if (!vars.length) { const c = [...Array(n).keys()], f = x => c[x] === x ? x : c[x] = f(c[x]); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (MT[i * n + j] >= 0 && (thru || i >= k || j >= k)) c[f(i)] = f(j); const m = {}; for (let i = 0; i < k; i++) (m[f(i)] = m[f(i)] || []).push(lab(i)); grp = Object.values(m); }
      // найнижча щогла, з якою всі лінії цього місця ще мають запас
      vars.forEach(v => { v.mast = {}; for (const s of v.S) { const L = v.E.filter(x => x[0] === s || x[1] === s).map(([a, b]) => PF.get(Math.min(a, b) * n + Math.max(a, b))).filter(Boolean), okH = h => L.every(([a, b, p]) => bud(a, b) - q.res - __cov.loss(p, dist(N[a], N[b]) * 1000 / 160, a === s ? o.he(h) : ht(a), b === s ? o.he(h) : ht(b), o.f) >= 0); v.mast[s] = [1, 2, 3, 5, 7, 10, 15, 20, 25, 30, 40, 50, 70, 100, 150].find(okH) || 0; } });
      const nums = vars.map(v => { const m = {}; v.S.sort((a, b) => dist(N[a], T[0]) - dist(N[b], T[0])).forEach((s, i) => { m[s] = i + 1; }); return m; });
      R = {t, q, o, T: T.map(p => ({...p})), N: N.map(p => ({lat: p.lat, lon: p.lon, h: p.h})), k, vars, nums, dir, grp, rp, rr, zone: null}; vi = 0; draw(true); info(); $$('rpm').scrollIntoView({block: 'center'});
    } catch (e) { if (e !== 0 && alive()) out(`<p>⚠ Не вдалося: ${esc(e.message || String(e))}. Завантажене збереглося, можна натиснути ще раз.</p>`); }
  }
  const nameOf = (i, v) => i < R.k ? 'точка ' + lab(i) : (R.t === 'lo' ? 'ретранслятор ' : 'репітер ') + R.nums[v][i], wd = m => m >= 14 ? 'впевнено' : m >= 6 ? 'добре' : m >= 0 ? 'є, із запасом' : 'не підтверджено', col = m => m >= 14 ? '#2ECC71' : m >= 6 ? '#F2D15A' : m >= 0 ? '#F2843A' : '#F25F5C';
  /** Скільки передач треба між найдальшими точками: від цього залежить ліміт стрибків у Meshtastic. */
  function hops(v) { const A = {}; v.E.forEach(([a, b]) => { (A[a] = A[a] || []).push(b); (A[b] = A[b] || []).push(a); }); let mx = 0; for (let i = 0; i < R.k; i++) { const d = {[i]: 0}, Q = [i]; while (Q.length) { const x = Q.shift(); for (const y of A[x] || []) if (d[y] === undefined) { d[y] = d[x] + 1; Q.push(y); } } for (let j = 0; j < R.k; j++) mx = Math.max(mx, d[j] || 0); } return mx; }
  function info() {
    const e = $$('rpo'); if (!e || !R) return; const lo = R.t === 'lo', word = lo ? 'ретрансляторів' : 'репітерів', d1 = R.dir.filter(x => x[2] >= 0), dirT = `<p>Напряму, без ${word}: ${d1.length ? d1.map(x => lab(x[0]) + '–' + lab(x[1])).join(', ') : 'жодна пара точок не дістає'}.</p>`, note = `<p class="muted">Прогноз за рельєфом: будинків і дерев він не бачить. Перед встановленням перевірте місце з ${lo ? 'платою' : 'рацією'} в руках і чи можна туди потрапити. Кожна лінія має запас ${R.q.res} дБ.</p>`;
    if (!R.vars.length) { e.innerHTML = dirT + `<p>⚠ <b>З такими умовами всі точки не з'єднати.</b>${R.grp && R.grp.length > 1 ? ' Виходять окремі групи: ' + R.grp.map(g => g.join(', ')).join(' | ') + '.' : ''}</p><p>Над рівною землею тут дістає: від точки до ${lo ? 'ретранслятора' : 'репітера'} близько ${R.rp.toFixed(1)} км${R.q.link === 'solo' ? '' : `, між ${lo ? 'ретрансляторами' : 'репітерами'} ${R.rr.toFixed(1)} км`}. Спробуйте вище поставити антени${lo ? ', повільніший режим' : ''} або менший запас.</p>` + note; return; }
    const v = R.vars[vi], n = v.S.length, h = hops(v);
    e.innerHTML = dirT + (R.vars.length > 1 ? `<div class="chips" style="padding:0 0 8px">${R.vars.map((x, i) => `<button class="chip ${i === vi ? 'on' : ''}" data-rpv="${i}">Варіант ${i + 1}: ${x.S.length}</button>`).join('')}</div>` : '') + (n ? `<p><b>${v.weak ? '⚠ Потрібно щонайменше' : '✓ Вистачить'} ${word}: ${n}</b>${v.weak ? '. Частину ліній точна перевірка не підтвердила, їх показано червоним' : ''}.</p>` : `<p><b>✓ ${lo ? 'Ретранслятори' : 'Репітери'} не потрібні</b>: точки й так з'єднані${thruT()}.</p>`)
      + v.S.map(s => { const p = R.N[s], L = v.E.filter(x => x[0] === s || x[1] === s); return `<div class="box" style="margin:8px 0;background:#0E1417"><b>${lo ? '🗼 Ретранслятор' : '📡 Репітер'} ${R.nums[vi][s]}</b><div class="muted">${Math.round(p.h)} м над морем · ${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}</div>${mast(v.mast[s])}${L.map(x => { const y = x[0] === s ? x[1] : x[0]; return `<div style="font-size:14px"><span style="color:${col(x[2])}">●</span> ${nameOf(y, vi)}: ${dist(p, R.N[y]).toFixed(1)} км ${dirName(az(p, R.N[y]))}, ${wd(x[2])}</div>`; }).join('')}<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="chip" data-rps="${s}">🗺 Показати</button><button class="chip" data-rpn="${s}">🧭 У Google Карти</button><button class="chip" data-rpc="${s}">📋 Координати</button></div></div>`; }).join('')
      + v.E.filter(x => x[0] < R.k && x[1] < R.k).map(x => `<div style="font-size:14px"><span style="color:${col(x[2])}">●</span> ${lab(x[0])} – ${lab(x[1])} напряму: ${wd(x[2])}</div>`).join('')
      + (lo && h > 3 ? `<p>Між крайніми точками ${h} передачі. У Meshtastic поставте ліміт стрибків <b>${Math.min(7, h - 1)}</b>${h > 8 ? ', а це вже більше за дозволені 7: частина точок не почує одна одну' : ''}.</p>` : '') + (!lo && R.q.link === 'link' && n > 1 ? '<p>Репітери треба зв\'язати між собою окремим каналом (лінком): кожен має чути сусіднього.</p>' : '') + (R.q.link === 'solo' && n > 1 ? '<p>Репітери окремі: абоненти різних репітерів одне одного не почують.</p>' : '')
      + (n ? `<button class="btn" id="rpz">📡 Показати спільну зону покриття</button><div id="rpzo" class="muted" style="margin:6px 0"></div>` : '') + note;
    e.querySelectorAll('[data-rpv]').forEach(b => b.onclick = () => { vi = +b.dataset.rpv; R.zone = null; draw(true); info(); });
    e.querySelectorAll('[data-rps]').forEach(b => b.onclick = () => { const p = R.N[b.dataset.rps]; mp.setView([p.lat, p.lon], 14, {animate: false}); $$('rpm').scrollIntoView({block: 'center'}); });
    e.querySelectorAll('[data-rpn]').forEach(b => b.onclick = () => { const p = R.N[b.dataset.rpn], u = `https://www.google.com/maps/search/?api=1&query=${p.lat.toFixed(5)},${p.lon.toFixed(5)}`; if (window.Android && Android.openUrl) Android.openUrl(u); else window.open(u); });
    e.querySelectorAll('[data-rpc]').forEach(b => b.onclick = () => { const p = R.N[b.dataset.rpc], x = `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}`; if (window.Android && Android.share) Android.share('Місце для антени', x); else navigator.clipboard && navigator.clipboard.writeText(x); });
    if ($$('rpz')) $$('rpz').onclick = zone;
  }
  const mast = h => `<div style="font-size:14px">📏 Щогла: пораховано для ${R.q.h} м. ${!h ? 'Самою висотою тут не допомогти' : h > R.q.h ? `Треба щонайменше <b>${h} м</b>` : h === R.q.h || h > R.q.h * .85 ? 'Нижче не можна' : `За прогнозом вистачить і <b>${h} м</b>, якщо інші висоти не міняти`}.</div>`;
  const thruT = () => R.q.link === 'mesh' && R.k > 2 ? ', далі передають самі плати' : '';
  async function zone() {
    const id = ++run, o = R.o, v = R.vars[vi], km = __cov.KMS.find(x => x >= Math.min(100, Math.max(3, R.rp * 1.6))) || 100, fs = [], say = x => { const e = $$('rpzo'); if (e && id === run) e.textContent = x; }, b0 = o.pr - R.q.g - R.q.pg;
    try {
      for (const [i, s] of v.S.slice(0, 8).entries()) { const c = {lat: R.N[s].lat, lon: R.N[s].lon}; if (!i && !ok1 && !__cov.allow(v.S.slice(0, 8).map(x => R.N[x]), km)) return say(''); const el = await __cov.terrain(c, km, p => say(`Зона ${i + 1} з ${Math.min(8, v.S.length)}: рельєф ${p}%`)); if (id !== run) return; say('Рахую…'); await new Promise(r => setTimeout(r, 10));
        // field повертає сигнал/шум; переводимо в запас лінії: бюджет b0 уже містить шум, поріг і місцевість
        const N = -174 + 10 * L10(12500) + 6; fs.push({c, km, b: 0, snr: __cov.field(el, km, {f: o.f, bw: 12.5, p: b0 + N, g: R.q.g, h: o.hr, rg: R.q.pg, rh: o.hp})}); }
      if (id !== run) return; R.zone = __cov.paint(fs, 0); draw(false); mp.fitBounds(R.zone.B, {padding: [8, 8], animate: false}); say(`Площа разом близько ${Math.round(R.zone.km2)} км². Зелене — впевнено, жовте — добре, помаранчеве — на межі.`); $$('rpm').scrollIntoView({block: 'center'});
    } catch (e) { say('⚠ Не вдалося: ' + e.message); }
  }

  // ---------- карта ----------
  const pinI = (x, bg, fg) => L.divIcon({className: '', iconSize: [30, 30], iconAnchor: [15, 15], html: `<div style="width:30px;height:30px;border-radius:15px;background:${bg};color:${fg};border:2px solid #0E1417;text-align:center;line-height:26px;font-weight:700;box-sizing:border-box">${x}</div>`});
  function draw(fit) {
    if (!mp) return; if (lay) lay.remove(); lay = L.layerGroup().addTo(mp); const P = pts();
    if (R && R.zone) L.imageOverlay(R.zone.url, R.zone.B, {interactive: false}).addTo(lay);
    if (R && R.vars.length) { const v = R.vars[vi]; v.E.forEach(([a, b, m]) => L.polyline([[R.N[a].lat, R.N[a].lon], [R.N[b].lat, R.N[b].lon]], {color: col(m), weight: 4, dashArray: m < 0 ? '4 8' : null, interactive: false}).addTo(lay)); v.S.forEach(s => L.marker([R.N[s].lat, R.N[s].lon], {icon: pinI(R.nums[vi][s], '#F2D15A', '#0E1417'), zIndexOffset: 500}).bindTooltip(`${Math.round(R.N[s].h)} м`).addTo(lay)); }
    P.forEach((p, i) => { const m = L.marker([p.lat, p.lon], {draggable: true, icon: pinI(lab(i), '#4DA3FF', '#fff'), zIndexOffset: 900}).addTo(lay); m.on('dragend', () => { const q = m.getLatLng(), A = pts(); if (A[i]) { A[i] = {...A[i], lat: q.lat, lon: q.lng, n: ''}; saveP(A); } drop(); }); });
    const F = [...P, ...(R && R.vars.length ? R.vars[vi].S.map(s => R.N[s]) : [])]; if (fit && F.length) { if (F.length > 1) mp.fitBounds(F.map(p => [p.lat, p.lon]), {padding: [30, 30], animate: false}); else mp.setView([F[0].lat, F[0].lon], 11, {animate: false}); }
  }
  /** Точки змінилися: попередній результат більше не чинний. */
  const drop = () => { run++; R = null; if ($$('rpo')) $$('rpo').innerHTML = ''; draw(false); list(); };
  const addP = p => { const A = pts(); if (A.length >= 8) return alert('Не більше 8 точок за раз'); if (A.some(x => dist(x, p) < .02)) return; A.push(p); saveP(A); drop(); };
  function list() {
    const e = $$('rpl'); if (!e) return; const P = pts();
    e.innerHTML = P.map((p, i) => `<div style="display:flex;gap:10px;align-items:center;margin:6px 0"><b style="flex:0 0 28px;height:28px;line-height:28px;text-align:center;border-radius:14px;background:#4DA3FF;color:#fff">${lab(i)}</b><span style="flex:1;min-width:0">${p.n ? esc(p.n) : `${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}`}${i ? `<span class="muted"> · ${dist(P[0], p).toFixed(1)} км від А</span>` : ''}</span><input data-rph="${i}" inputmode="decimal" placeholder="висота" value="${p.m || ''}" aria-label="Висота антени в точці ${lab(i)}, м" style="flex:0 0 84px;width:84px;min-width:0"><button class="chip" data-rpd="${i}" aria-label="Прибрати точку ${lab(i)}">✕</button></div>`).join('') || '<p class="muted">Торкніться карти там, де мають бути точки А, Б, В… Можна до 8. Точки можна перетягувати.</p>'; if (P.length) e.innerHTML += '<p class="muted">Праворуч — висота антени саме в цій точці, м. Порожньо — береться спільна з поля нижче.</p>'; e.querySelectorAll('[data-rph]').forEach(b => b.onchange = () => { const A = pts(), i = +b.dataset.rph, v = parseFloat(b.value.replace(',', '.')); if (!A[i]) return; if (v > 0) A[i].m = Math.max(.5, Math.min(5000, v)); else delete A[i].m; saveP(A); drop(); });
    e.querySelectorAll('[data-rpd]').forEach(b => b.onclick = () => { const A = pts(); A.splice(+b.dataset.rpd, 1); saveP(A); drop(); }); $$('rpx').style.display = P.length ? '' : 'none';
  }
  function page(m) {
    const S = st(), t = VT.some(x => x[0] === S.t) ? S.t : 'lo', s = {...D0[t], ...S.T[t]}, lo = t === 'lo', X = window.meshX, w = lo ? 'ретранслятора' : 'репітера', N = lo && X ? Object.keys(X.nodes).filter(n => X.nodes[n].lat).slice(0, 40) : [];
    m.innerHTML = moreTabs() + `<div class="chips">${VT.map(([k, n]) => `<button class="chip ${k === t ? 'on' : ''}" data-rpt="${k}">${n}</button>`).join('')}</div><div id="rpm" style="height:46vh;margin:0 16px;border-radius:14px;overflow:hidden"></div>
      <div class="form"><div id="rpl" style="margin-top:8px"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"><button class="chip" id="rpme">📍 Додати де я</button><button class="chip" id="rpx">🗑 Стерти точки</button></div>${N.length ? sel('rpnd', [['', '🛰 Додати мій вузол…'], ...N.map(n => [n, X.nm(+n)])], '') : ''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${fld(`Висота ${w}, м`, inp('rph', s.h))}${fld('Висота антен у точках, м', inp('rpi', s.ph))}${lo ? fld('Частота', sel('rpb', [[433.5, '433 МГц'], [868, '868 МГц'], [915, '915 МГц']], s.b)) + fld('Режим', sel('rpq', Object.entries(__cov.PR).map(([k, x]) => [k, `${x[2]} (SF${x[0]})`]), s.md)) : t === 'ra' ? fld('Діапазон', sel('rpb', Object.entries(BANDS).map(([k, x]) => [k, x[0]]), s.b)) : fld('Частота, МГц', inp('rpf', s.f))}${fld(lo ? 'Потужність, дБм' : 'Потужність рацій, Вт', inp('rpp', s.p))}
        ${fld(`Антена ${w}, dBi`, inp('rpa', s.g))}${fld('Антени в точках, dBi', inp('rpj', s.pg))}${fld('Навколо здебільшого', sel('rpe', [['open', 'поле, вода'], ['vill', 'село, дерева'], ['wood', 'ліс'], ['city', 'місто']], s.env))}${fld('Запас сигналу', sel('rpr', [[0, 'без запасу'], [6, '6 дБ, звичайний'], [12, '12 дБ, надійний']], s.res))}</div>
      <label>Як має працювати</label>${sel('rpk', lo ? [['mesh', 'Усі плати передають далі, і в точках теж'], ['link', 'Далі передають лише ретранслятори']] : [['link', 'Репітери зв\'язані між собою'], ['solo', 'Репітери окремі: лише накрити точки']], s.link)}
      <button class="btn pri" id="rpg" style="margin-top:8px">🗼 Знайти місця</button><div id="rpo" style="margin:10px 0"></div></div>`;
    if (mp) try { mp.remove(); } catch (e) {} lay = null; mp = L.map('rpm', {zoomControl: false, zoomAnimation: false, fadeAnimation: false}).setView([me.lat, me.lon], 9); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 18, attribution: '© OpenStreetMap'}).addTo(mp); mp.on('click', e => addP({lat: e.latlng.lat, lon: e.latlng.lng}));
    const keep = () => { const q = {p: lo ? nv('rpp', 22, 0, 37) : nv('rpp', 5, .01, 1500), h: nv('rph', D0[t].h, .5, 5000), g: nv('rpa', D0[t].g, -20, 30), ph: nv('rpi', 1.5, .5, 5000), pg: nv('rpj', D0[t].pg, -20, 30), env: $$('rpe').value, res: +$$('rpr').value, link: $$('rpk').value}; if ($$('rpb')) q.b = $$('rpb').value; if ($$('rpq')) q.md = $$('rpq').value; if ($$('rpf')) q.f = nv('rpf', 145.5, 25, 3000); const o = st(); o.t = t; o.T[t] = q; localStorage.rpl = JSON.stringify(o); return q; };
    if (R && R.t !== t) R = null; m.querySelectorAll('[data-rpt]').forEach(b => b.onclick = () => { if (b.dataset.rpt === t) return; keep(); const o = st(); o.t = b.dataset.rpt; localStorage.rpl = JSON.stringify(o); run++; R = null; render(); });
    $$('rpme').onclick = () => { addP({lat: me.lat, lon: me.lon, n: 'Я'}); draw(true); }; $$('rpx').onclick = () => { if (confirm('Стерти всі точки?')) { saveP([]); drop(); } }; if ($$('rpnd')) $$('rpnd').onchange = e => { const n = e.target.value; e.target.value = ''; if (n) { addP({lat: X.nodes[n].lat, lon: X.nodes[n].lon, n: X.nm(+n)}); draw(true); } }; $$('rpg').onclick = () => find(t, keep()); list(); draw(true); info();
  }
  /** Відкрити сторінку на потрібній вкладці. */
  const open = window.openRpl = t => { const o = st(); if (t) o.t = t; localStorage.rpl = JSON.stringify(o); tab = 'more'; msub = localStorage.msub = 'rplan'; render(); };
  const x = MENU.find(q => q[0] === 'Рація'); if (x) x[1].push(['rplan', '🗼', 'Де поставити ретранслятор']); if (typeof DESC === 'object') DESC.rplan = 'місця, щоб з\'єднати точки А, Б, В: LoRa й рації';
  window.addEventListener('DOMContentLoaded', () => { const p = window.renderMore; window.renderMore = m => { if (msub === 'rplan') { $('#title').textContent = 'Де поставити ретранслятор'; page(m); bindMoreTabs(m); } else p(m); if (msub === 'rcov' && $$('rct') && !$$('rcrp')) { $$('rct').insertAdjacentHTML('beforeend', '<button class="chip" id="rcrp">🗼 Де ретранслятор</button>'); $$('rcrp').onclick = () => open(J('rcov', {}).t === 'lo' ? 'lo' : 'ra'); } }; });
  if (window.meshX) { const r = meshX.renderMap; meshX.renderMap = m => { r(m); const b = $$('mrl'); if (b) b.parentNode.insertAdjacentHTML('afterend', '<button class="btn" id="mrpl" style="margin-top:8px">🗼 Кілька ретрансляторів між точками А, Б, В</button>'); if ($$('mrpl')) $$('mrpl').onclick = () => open('lo'); }; }
})();
