// ── Meshtastic: карта вузлів, маршрут, налаштування вузла (AdminMessage), канали й QR
(function () {
  const X = window.meshX, {rd, W, g1, str, flt, i32, hex, nm, nodes} = X, ALL = 0xffffffff;
  const S = 'width:100%;height:46px;border-radius:12px;background:#162026;color:#E6EEF0;border:1px solid #2A3A40;padding:0 12px;font-size:15px';
  const bytes = t => new TextEncoder().encode(t).length;

  // ---------- карта ----------
  let map = null, lay = null, last = 0, trT = 0;
  const at = n => n === X.my() ? (nodes[n] && nodes[n].lat ? nodes[n] : me) : nodes[n];
  const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'щойно' : m < 60 ? m + ' хв тому' : m < 2880 ? Math.round(m / 60) + ' год тому' : Math.round(m / 1440) + ' дн тому'; };
  const col = o => { const h = (Date.now() - (o.heard || 0)) / 36e5; return h < 1 ? '#5FD3B4' : h < 24 ? '#F2C15A' : '#7b8a92'; };
  const snrC = s => s === null || s === undefined ? '#8FA3AB' : s > 0 ? '#5FD3B4' : s > -10 ? '#F2C15A' : '#F25F5C';
  function draw() {
    if (!map) return; if (lay) lay.remove(); lay = L.layerGroup().addTo(map); last = Date.now();
    const my = X.my(), ln = (a, b, o, tip) => { const p = at(a), q = at(b); if (p && q && p.lat && q.lat) L.polyline([[p.lat, p.lon], [q.lat, q.lon]], o).bindTooltip(tip).addTo(lay); };
    for (const [k, o] of Object.entries(nodes)) if (+k !== my && o.lat && o.hops === 0 && Date.now() - (o.heard || 0) < 864e5) ln(my, +k, {color: snrC(o.snr), weight: 3}, `Напряму${o.snr !== undefined ? ', SNR ' + (+o.snr).toFixed(1) : ''}`);
    for (const l of Object.values(X.links)) if (Date.now() - l.t < 864e5) ln(l.a, l.b, {color: snrC(l.snr), weight: 2, dashArray: '6 6'}, `${esc(nm(l.a))} ↔ ${esc(nm(l.b))}${l.snr !== null ? ', SNR ' + (+l.snr).toFixed(1) : ''}`);
    if (X.overlay) X.overlay(lay);
    if (X.route) X.route.path.slice(1).forEach((b, i) => ln(X.route.path[i], b, {color: '#FF9B3D', weight: 5, opacity: .8}, 'Маршрут'));
    L.circleMarker([me.lat, me.lon], {radius: 7, color: '#fff', fillColor: '#4DA3FF', fillOpacity: 1}).bindTooltip('Телефон').addTo(lay);
    for (const [k, o] of Object.entries(nodes)) if (o.lat) {
      const mine = +k === my, c = mine ? '#4DA3FF' : col(o);
      const w = document.createElement('div'); w.innerHTML = `<b>${esc(o.long || hex(+k))}</b><br>${mine ? 'мій вузол' : o.heard ? ago(o.heard) : ''}${o.snr !== undefined ? '<br>SNR ' + (+o.snr).toFixed(1) : ''}${o.hops !== undefined ? '<br>стрибків: ' + o.hops : ''}${o.bat ? '<br>🔋 ' + (o.bat > 100 ? 'живлення' : o.bat + '%') : ''}${o.alt ? '<br>висота ' + o.alt + ' м' : ''}<br>${dist(me, o).toFixed(1)} км, азимут ${Math.round(az(me, o))}°`;
      if (!mine) { const b = document.createElement('button'); b.textContent = '🧭 Маршрут'; b.style.cssText = 'margin-top:6px;padding:8px 12px;border-radius:10px;border:0;background:#5FD3B4;font-weight:700'; b.onclick = () => X.trace(+k); w.appendChild(document.createElement('br')); w.appendChild(b); const q = document.createElement('button'); q.textContent = '⛰ Профіль траси'; q.style.cssText = b.style.cssText + ';margin-left:6px'; q.onclick = () => X.profile({lat: o.lat, lon: o.lon}, nm(+k)); w.appendChild(q); }
      if (X.covOpen) { const z = document.createElement('button'); z.textContent = '📡 Зона покриття'; z.style.cssText = 'margin-top:6px;padding:8px 12px;border-radius:10px;border:0;background:#4DA3FF;font-weight:700;display:block'; z.onclick = () => { map.closePopup(); X.covOpen(String(k)); }; w.appendChild(z); }
      L.marker([o.lat, o.lon], {icon: L.divIcon({className: '', iconSize: [38, 26], html: `<div style="background:${c};color:#0E1417;border-radius:13px;height:26px;line-height:26px;text-align:center;font-weight:700;font-size:12px;box-shadow:0 1px 4px #000">${esc((o.short || hex(+k).slice(-4)).slice(0, 4))}</div>`})}).bindPopup(w).addTo(lay);
    }
    const nf = document.getElementById('mmi'); if (nf) { const a = Object.values(nodes), g = a.filter(o => o.lat).length; nf.innerHTML = (X.route ? `🧭 ${X.route.path.map(n => esc(nm(n))).join(' → ')}<br>` : '') + `На карті ${g} з ${a.length} вузлів.${g < a.length ? ' Решта не передає координат.' : ''}`; }
  }
  X.redraw = () => draw();
  X.renderMap = m => {
    m.insertAdjacentHTML('beforeend', `<div id="mmap" style="height:58vh;margin:0 16px;border-radius:14px;overflow:hidden"></div><div class="form"><div id="mmi" class="muted" style="margin:10px 0"></div>
      <div class="muted" style="font-size:13px"><span style="color:#5FD3B4">●</span> до години · <span style="color:#F2C15A">●</span> до доби · <span style="color:#7b8a92">●</span> давніше<br>Суцільна лінія — чую напряму, пунктир — сусіди інших вузлів (якщо в них увімкнено Neighbor Info), помаранчева — маршрут. Дотик до вузла — деталі.</div>
      <button class="btn pri" id="mcov" style="margin-top:10px">📡 Зона покриття за сигналом</button><div class="row" style="padding:10px 0"><button class="btn" id="mfit">⤢ Показати всі</button><button class="btn" id="mofl">🗺 Карта без інтернету</button>${X.route ? '<button class="btn" id="mrx">✕ Прибрати маршрут</button>' : ''}</div></div>`);
    if (map) { try { map.remove(); } catch (e) {} } lay = null;
    map = L.map('mmap', {zoomControl: false, zoomAnimation: false, fadeAnimation: false, inertia: false}).setView([me.lat, me.lon], 10);
    X.base(map); X.map = map;
    draw(); const fit = () => { const p = Object.values(nodes).filter(o => o.lat).map(o => [o.lat, o.lon]).concat([[me.lat, me.lon]]); if (p.length > 1) map.fitBounds(p, {padding: [40, 40], maxZoom: 14}); }; fit();
    $('#mfit').onclick = fit; $('#mofl').onclick = () => X.offBox(); m.insertAdjacentHTML('beforeend', '<div class="form" id="mbox2"></div>'); if ($('#mrx')) $('#mrx').onclick = () => { X.route = null; render(); };
  };
  X.tick = sub => { if (sub === 'map' && document.getElementById('mmap') && Date.now() - last > 3000 && !document.querySelector('.leaflet-popup')) draw(); if (sub === 'set') { const c = document.getElementById('msc'); if (c) c.innerHTML = head(); if (!drawn && X.ready && X.on()) render(); } };
  X.trace = n => {
    if (!X.on()) return alert('Спершу підключіть пристрій');
    if (Date.now() - trT < 30000) return alert('Запит маршруту можна робити раз на 30 секунд.'); trT = Date.now();
    X.send(W().b(1, W().f32(2, n).b(4, W().v(1, 70).b(2, new Uint8Array(0)).v(3, 1).out()).f32(6, rnd()).v(10, 1).out()).out());
    alert(`Шукаю маршрут до «${nm(n)}». Відповідь може йти до хвилини.`);
  };
  X.onRoute = () => { const r = X.route; if (tab === 'more' && msub === 'mesh') { if (localStorage.meshSub === 'map') { draw(); return; } if (confirm('🧭 ' + r.path.map(nm).join(' → ') + (r.path.length === 2 ? '\n(чутно напряму)' : '') + '\n\nПоказати на карті?')) X.go('map'); } };

  // ---------- налаштування ----------
  const rnd = () => (Math.random() * 0xffffffff) >>> 0 || 1;
  /** Змінює окремі поля protobuf, решту байтів лишає як є (зокрема поля, яких застосунок не знає). */
  function patch(u, ch) {
    const out = []; let i = 0; const vi = () => { let r = 0, s = 0, b; do { b = u[i++]; r += (b & 127) * 2 ** s; s += 7; } while (b & 128 && i < u.length); return r; };
    while (i < u.length) { const st = i, k = vi(), n = Math.floor(k / 8), t = k & 7; if (t === 0) vi(); else if (t === 1) i += 8; else if (t === 2) { const l = vi(); i += l; } else if (t === 5) i += 4; else break; if (!(n in ch)) out.push(...u.subarray(st, i)); }
    const w = W(); for (const [n, v] of Object.entries(ch)) { if (v === null || v === 0 || v === false || v === '') continue; if (typeof v === 'string') w.s(+n, v); else if (v instanceof Uint8Array) { if (v.length) w.b(+n, v); } else w.v(+n, +v); }
    return new Uint8Array([...out, ...w.out()]);
  }
  X.patch = patch;
  const admin = (n, v) => { const a = W(); if (v instanceof Uint8Array) a.b(n, v); else a.v(n, v); const id = rnd(); X.send(W().b(1, W().f32(2, X.my()).b(4, W().v(1, 6).b(2, a.out()).out()).f32(6, id).v(10, 1).out()).out()); return id; };
  /** Пише пакет змін одним блоком: begin → зміни → commit. */
  function apply(list, note) {
    // приватність: жоден запис не вмикає MQTT
    list = list.map(([n, v]) => { if (n === 33) { const c = rd(v); if (!c[2]) return [n, v]; const st = g1(c, 2), ch = {5: null, 6: null}; if (X.locLock()) { const ms = rd(st)[7]; if (ms) ch[7] = patch(g1(rd(st), 7), {1: null}); } return [n, patch(v, {2: patch(st, ch)})]; }
      if (n === 34 && rd(v)[2] && X.locLock()) return [n, W().b(2, patch(g1(rd(v), 2), {2: null, 3: null, 4: null, 13: null})).out()]; // замок місця: GPS вузла лишається вимкненим
      if (n === 34 && rd(v)[6]) return [n, W().b(6, patch(g1(rd(v), 6), {104: 1, 105: null})).out()]; return [n, v]; });
    admin(64, 1); list.forEach(([n, v]) => admin(n, v)); admin(65, 1); drawn = false;
    alert((note || 'Надіслано на вузол.') + ' Вузол може перезапуститися — зв\'язок відновиться за кілька секунд.');
    setTimeout(() => { if (X.on()) X.reload(); }, 6000);
  }
  const cfg = k => X.cfg[k] || new Uint8Array(0), val = (k, n, d = 0) => { const v = g1(rd(cfg(k)), n); return v === undefined ? d : v; };
  const RG = [[15, 'Україна 868 МГц'], [14, 'Україна 433 МГц'], [3, 'Європа 868 МГц'], [2, 'Європа 433 МГц'], [1, 'США 915 МГц'], [0, 'не задано — вузол не передає']];
  const PR = [[0, 'LongFast — стандартний'], [7, 'LongModerate — далі, повільніше'], [1, 'LongSlow — найдалі, дуже повільно'], [4, 'MediumFast'], [3, 'MediumSlow'], [6, 'ShortFast — близько, швидко'], [5, 'ShortSlow'], [8, 'ShortTurbo — смуга 500 кГц']];
  const RL = [[0, 'Клієнт — звичайний вузол'], [1, 'Клієнт без ретрансляції'], [8, 'Прихований клієнт'], [12, 'Домашня база (дах, горище)'], [2, 'Маршрутизатор — лише дуже висока точка'], [11, 'Пізній маршрутизатор'], [5, 'Трекер (GPS)'], [6, 'Датчик']];
  const sel = (id, o, v) => `<select id="${id}" style="${S}">${(o.some(x => x[0] === v) ? o : [[v, 'інше (' + v + ') — не змінювати'], ...o]).map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  const chan = i => { const c = rd(X.ch[i] || new Uint8Array(0)), s = c[2] ? g1(c, 2) : new Uint8Array(0), f = rd(s); return {i, role: g1(c, 3) || 0, raw: s, name: str(g1(f, 3)), psk: g1(f, 2) || new Uint8Array(0)}; };
  const kind = p => p.length === 0 ? '⚠ без шифрування' : p.length === 1 ? (p[0] === 0 ? '⚠ без шифрування' : '🔓 загальновідомий ключ') : '🔒 свій ключ ' + p.length * 8 + ' біт';
  const chans = () => [...Array(8).keys()].map(chan).filter(c => c.role);
  let drawn = false;
  const head = () => X.on() ? (X.ready ? `🟢 ${esc(nm(X.my()))} ${hex(X.my())}` : '🟡 Читаю налаштування з вузла…') : '⚪ Підключіть вузол на вкладці «Зв\'язок і вузли»';
  X.onCfg = () => { if (tab === 'more' && msub === 'mesh' && localStorage.meshSub === 'set' && !drawn) render(); };

  X.renderSet = m => {
    const rdy = X.on() && X.ready && X.cfg[6]; drawn = !!rdy;
    let h = `<div class="form"><div class="box" id="msc" style="margin:0 0 12px">${head()}</div>`;
    if (!rdy) { m.insertAdjacentHTML('beforeend', h + '</div>'); return; }
    const o = rd(X.own || new Uint8Array(0)), lora = rd(cfg(6)), up = g1(lora, 1) !== undefined ? g1(lora, 1) : 0;
    h += X.privBox() + `<h3>Вузол</h3><label>Повна назва (позивний, ім'я)</label><input id="sl" value="${esc(str(g1(o, 2)))}"><label>Коротка — до 4 знаків латиницею або 2 українських</label><input id="ss" value="${esc(str(g1(o, 3)))}" maxlength="4"><label>Роль</label>${sel('sr', RL, val(1, 1))}
      <h3>Радіо</h3><label>Регіон</label>${sel('sg', RG, val(6, 7))}<label>Режим — однаковий в усіх вузлів групи</label>${up ? sel('sp', PR, val(6, 2)) : '<div class="muted">Задано власні параметри модему — тут не змінюються.</div>'}
      <label>Стрибків (ретрансляцій)</label>${sel('sh', [1, 2, 3, 4, 5, 6, 7].map(k => [k, k + (k === 3 ? ' — стандарт' : '')]), val(6, 8, 3))}<label>Потужність, дБм (0 — дозволений максимум)</label><input id="sw" type="number" min="0" max="30" value="${val(6, 10)}">
      <h3>Координати</h3>${X.locLock() ? '<p class="muted">🔒 Замок місця увімкнено: вузол координат не передає, його GPS вимкнено. Зняти замок можна вище, у «Приватності».</p>' : ''}<div style="display:${X.locLock() ? 'none' : 'block'}"><label>GPS вузла</label>${sel('sm', [[0, 'вимкнено'], [1, 'увімкнено'], [2, 'немає модуля']], val(2, 13))}<label>Надсилати координати кожні, хв (0 — стандартно)</label><input id="si" type="number" min="0" value="${Math.round(val(2, 1) / 60)}"></div>
      <button class="btn pri" id="sok" style="margin-top:14px">💾 Записати у вузол</button>
      <button class="btn" id="sfx" style="margin-top:8px;${X.locLock() ? 'display:none' : ''}">📍 Закріпити за вузлом координати телефона</button>
      <p class="muted">Координати бачать усі, хто має ключ каналу. Під час війни краще не передавати їх у відкритому каналі.</p>
      <h3>Wi-Fi вузла</h3><label style="display:flex;gap:10px;align-items:center"><input type="checkbox" style="width:22px;height:22px;flex:0 0 auto" id="sfe" ${val(4, 1) ? 'checked' : ''}> Увімкнено</label><input id="sfn" placeholder="Назва мережі" value="${esc(str(g1(rd(cfg(4)), 3)))}"><input id="sfp" type="password" placeholder="Пароль (порожньо — не змінювати)" style="margin-top:8px"><button class="btn" id="sfo" style="margin-top:8px">💾 Записати Wi-Fi</button><p class="muted">Лише для плат на ESP32. Коли Wi-Fi увімкнено, Bluetooth на них вимикається: далі підключайтеся за IP або кабелем.</p>
      <h3>Канали</h3>${chans().map(c => `<div class="freq" style="margin-bottom:6px"><div><b>${esc(c.name || (c.i === 0 ? 'Основний' : 'Канал ' + c.i))}</b><div class="muted" style="font-size:13px">${c.i === 0 ? 'головний · ' : ''}${kind(c.psk)}</div></div><div style="display:flex;gap:6px"><button class="chip" data-ce="${c.i}">✎</button>${c.i ? `<button class="chip" data-cd="${c.i}">✕</button>` : ''}</div></div>`).join('')}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><button class="btn pri" id="cad">➕ Канал групи</button><button class="btn" id="cqr">📱 QR і посилання</button></div>
      <div id="cbox"></div><h3>Приєднатися до групи</h3><p class="muted">Відскануйте QR групи камерою телефона, скопіюйте посилання meshtastic.org/e/… і вставте сюди.</p><input id="cin" placeholder="https://meshtastic.org/e/#…" value="${esc(localStorage.meshChLink || '')}"><button class="btn" id="cim" style="margin-top:8px">📥 Прочитати посилання</button></div>`;
    m.insertAdjacentHTML('beforeend', h); X.bindPriv(m);
    $('#sok').onclick = () => {
      const l = $('#sl').value.trim(), s = $('#ss').value.trim(); if (!l || !s) return alert('Вкажіть повну й коротку назву'); if (bytes(l) > 39) return alert('Повна назва задовга: до 39 латинських або 19 українських літер'); if (bytes(s) > 4) return alert('Коротка назва: до 4 латинських або 2 українських літер');
      const L0 = [], n = i => +$('#' + i).value, reg = n('sg'); if (n('sw') < 0 || n('sw') > 30) return alert('Потужність: 0–30 дБм');
      if (l !== str(g1(o, 2)) || s !== str(g1(o, 3))) L0.push([32, patch(X.own || new Uint8Array(0), {2: l, 3: s})]);
      if (n('sr') !== val(1, 1)) L0.push([34, W().b(1, patch(cfg(1), {1: n('sr')})).out()]);
      const lc = {7: reg, 8: n('sh'), 10: n('sw')}; if ($('#sp')) lc[2] = n('sp'); if (reg !== val(6, 7) || n('sh') !== val(6, 8, 3) || n('sw') !== val(6, 10) || (lc[2] !== undefined && lc[2] !== val(6, 2))) { if (reg && !val(6, 7)) lc[9] = 1; L0.push([34, W().b(6, patch(cfg(6), lc)).out()]); }
      const sec = Math.max(0, n('si')) * 60; if (n('sm') !== val(2, 13) || Math.round(sec / 60) !== Math.round(val(2, 1) / 60)) L0.push([34, W().b(2, patch(cfg(2), {13: n('sm'), 1: sec})).out()]);
      if (!L0.length) return alert('Нічого не змінено'); if (reg && reg !== val(6, 7) && !confirm('Антену до вузла прикручено? Після вибору регіону він почне передавати.')) return; apply(L0);
    };
    $('#sfx').onclick = () => { if (X.locLock()) return; if (!confirm(`Вузол вважатиме, що стоїть тут: ${me.lat.toFixed(5)}, ${me.lon.toFixed(5)}${me.approx ? '\n\n⚠ Це приблизне місце: GPS телефона вимкнено.' : ''}\nі повідомлятиме це мережі. Продовжити?`)) return; const q = v => Math.round(v * 1e7) >>> 0; admin(41, W().f32(1, q(me.lat)).f32(2, q(me.lon)).out()); alert('Надіслано.'); setTimeout(() => X.on() && X.reload(), 4000); };
    $('#sfo').onclick = () => { const e = $('#sfe').checked, n = $('#sfn').value.trim(), p = $('#sfp').value; if (e && !n) return alert('Вкажіть назву мережі'); if (e && !confirm('Після запису Bluetooth вузла вимкнеться (на ESP32). Продовжити?')) return; const c = {1: e ? 1 : 0, 3: n}; if (p) c[4] = p; apply([[34, W().b(4, patch(cfg(4), c)).out()]]); };
    m.querySelectorAll('[data-ce]').forEach(b => b.onclick = () => edit(chan(+b.dataset.ce)));
    m.querySelectorAll('[data-cd]').forEach(b => b.onclick = () => {
      const i = +b.dataset.cd; if (!confirm(`Видалити канал «${chan(i).name}»? Без QR його ключ не відновити.`)) return;
      const rest = chans().filter(c => c.i > i), L1 = []; let k = i; rest.forEach(c => L1.push([33, mk(k++, 2, c.raw)])); L1.push([33, mk(k, 0, new Uint8Array(0))]); apply(L1); // канали мають іти підряд
    });
    $('#cad').onclick = () => { const u = chans().map(c => c.i); let i = 1; while (u.includes(i)) i++; if (i > 7) return alert('Каналів уже 8 — це максимум'); edit({i, role: 0, raw: new Uint8Array(0), name: '', psk: crypto.getRandomValues(new Uint8Array(32)), fresh: 1}); };
    $('#cqr').onclick = share; $('#cim').onclick = join;
  };
  const mk = (i, role, st) => { const w = W(); if (i) w.v(1, i); w.b(2, st); if (role) w.v(3, role); return w.out(); };
  function edit(c) {
    $('#cbox').innerHTML = `<div class="box" style="margin:12px 0"><b>${c.fresh ? 'Новий канал' : 'Канал ' + c.i}</b><label>Назва — до 11 латинських літер</label><input id="cn" value="${esc(c.name)}" autocapitalize="off"><label>Ключ</label><select id="ck" style="${S}">${c.fresh ? '' : `<option value="k">лишити: ${kind(c.psk)}</option>`}<option value="n">🔒 новий випадковий, 256 біт</option></select><p class="muted">Назва й ключ мають бути однакові в усіх. Після запису покажіть групі QR.</p><button class="btn pri" id="cs">💾 Записати</button></div>`;
    $('#cbox').scrollIntoView({block: 'center'});
    $('#cs').onclick = () => { const n = $('#cn').value.trim(), k = $('#ck').value; if (c.i && !n) return alert('Вкажіть назву'); if (bytes(n) > 11) return alert('Назва задовга: до 11 латинських або 5 українських літер'); if (!c.fresh && k !== 'k' && !confirm('Ключ зміниться: старі учасники перестануть вас чути, доки не отримають новий QR.')) return;
      const psk = k === 'k' ? c.psk : crypto.getRandomValues(new Uint8Array(32)); apply([[33, mk(c.i, c.i === 0 ? 1 : 2, patch(c.raw, {2: psk, 3: n}))]]); };
  }
  const link = l => { const w = W(); l.forEach(c => w.b(1, patch(c.raw, {5: null, 6: null}))); w.b(2, patch(cfg(6), {104: 1, 105: null})); let s = ''; for (const x of w.out()) s += String.fromCharCode(x); return 'https://meshtastic.org/e/#' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  function share() {
    const l = chans().filter(c => c.psk.length > 1); if (!l.length) return alert('Немає закритих каналів. Спершу увімкніть приватність або створіть канал групи.'); $('#cbox').innerHTML = `<div class="box" style="margin:12px 0"><b>Чим поділитися</b>${l.map(c => `<label style="display:flex;gap:10px;align-items:center"><input type="checkbox" style="width:22px;height:22px;flex:0 0 auto" data-cq="${c.i}" checked> ${esc(c.name || (c.i ? 'Канал ' + c.i : 'Основний'))}</label>`).join('')}<div id="cqi" style="background:#fff;border-radius:12px;padding:10px;margin:10px 0"></div><button class="btn" id="cqs">📤 Надіслати посилання</button><button class="btn" id="cqb" style="margin-top:8px">💾 Покласти в копію застосунку</button><p class="muted">Підходить і для офіційного застосунку Meshtastic. Хто має цей QR — читає ваші канали, тож не викладайте його відкрито.</p></div>`;
    const dr = () => { const p = l.filter(c => $(`[data-cq="${c.i}"]`).checked); if (!p.length) { $('#cqi').innerHTML = ''; return ''; } const u = link(p), q = qrcode(0, 'L'); q.addData(u); q.make(); $('#cqi').innerHTML = q.createSvgTag({cellSize: 4, margin: 8, scalable: true}); return u; };
    document.querySelectorAll('[data-cq]').forEach(x => x.onchange = dr); dr(); $('#cqb').onclick = () => { const u = dr(); if (u && confirm('Ключі каналів потраплять у файл копії (Налаштування → копія). Хто отримає цей файл, зможе читати ваш чат. Покласти?')) { localStorage.meshChLink = u; alert('✓ Покладено. Тепер зробіть копію застосунку в Налаштуваннях.'); } }; $('#cqs').onclick = () => { const u = dr(); if (u) shareTxt('Канали Meshtastic', u); }; $('#cbox').scrollIntoView({block: 'start'});
  }
  function parse(t) { const h = t.trim().match(/meshtastic\.org\/e\/[^#]*#([A-Za-z0-9_\-=+/]+)/i); if (!h) throw new Error('Це не посилання Meshtastic'); const a = atob(h[1].replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '')), u = Uint8Array.from(a, c => c.charCodeAt(0)), f = rd(u); if (!f[1]) throw new Error('У посиланні немає каналів'); return {ch: f[1].map(raw => { const s = rd(raw); return {raw: raw.slice(), name: str(g1(s, 3)), psk: g1(s, 2) || new Uint8Array(0)}; }), lora: f[2] ? g1(f, 2).slice() : null}; }
  function join() {
    let p, nOpen = 0; try { p = parse($('#cin').value); nOpen = p.ch.filter(c => c.psk.length < 2).length; p.ch = p.ch.filter(c => c.psk.length > 1); if (!p.ch.length) throw new Error('У посиланні лише відкриті канали, а чат тільки закритий'); } catch (e) { return alert('❌ ' + (e.message.includes('atob') ? 'Посилання пошкоджене' : e.message)); }
    const L2 = p.lora ? rd(p.lora) : {}, reg = g1(L2, 7) || 0, same = p.lora && reg === val(6, 7) && (g1(L2, 2) || 0) === val(6, 2);
    $('#cbox').innerHTML = `<div class="box" style="margin:12px 0"><b>У посиланні:</b><ul>${p.ch.map(c => `<li>${esc(c.name || 'Основний')} — ${kind(c.psk)}</li>`).join('')}</ul>${nOpen ? `<p class="muted">Відкритих каналів пропущено: ${nOpen}.</p>` : ''}<button class="btn pri" id="ca">➕ Додати до моїх каналів</button><button class="btn" id="cr" style="margin-top:8px">♻️ Замінити всі мої канали</button><p class="muted">${p.lora ? (same ? 'Регіон і режим збігаються.' : '⚠ Регіон або режим інші. «Додати» їх не змінює, тож група може вас не чути; «Замінити» бере налаштування радіо з посилання.') : ''}</p></div>`;
    $('#cbox').scrollIntoView({block: 'center'});
    $('#ca').onclick = () => { const have = chans(), nw = p.ch.filter(c => !have.some(h => h.name === c.name && String(h.psk) === String(c.psk))); if (!nw.length) return alert('Ці канали у вас уже є'); const u = have.map(c => c.i), fr = [1, 2, 3, 4, 5, 6, 7].filter(i => !u.includes(i)); if (nw.length > fr.length) return alert('Не вистачає місця: каналів може бути 8'); apply(nw.map((c, k) => [33, mk(fr[k], 2, c.raw)])); };
    $('#cr').onclick = () => { if (p.ch.length > 8) return alert('Забагато каналів'); if (!confirm('Усі ваші канали буде стерто. Продовжити?')) return; const l = p.ch.map((c, i) => [33, mk(i, i ? 2 : 1, c.raw)]); for (let i = p.ch.length; i < 8; i++) if (chan(i).role) l.push([33, mk(i, 0, new Uint8Array(0))]); if (p.lora && reg) { const ch = {}; [1, 2, 3, 4, 5, 7, 8, 11].forEach(n => ch[n] = g1(L2, n) ?? null); if (!val(6, 7)) ch[9] = 1; l.push([34, W().b(6, patch(cfg(6), ch)).out()]); } apply(l); };
  }
  Object.assign(X, {apply, cfg, val, chan, chanList: chans, mk, rnd, kind, ago});
  window.__ms = {patch, link, parse, chans};
  if (typeof CHANGES === 'object') CHANGES['6.5'] = ['Meshtastic → 🗺 Карта: вузли, прямий зв\'язок, сусіди, маршрут до вузла', 'Meshtastic → ⚙️ Налаштування вузла: назва, роль, регіон (зокрема Україна 868 і 433), режим, канали, Wi-Fi', 'QR і посилання для групи, приєднання за посиланням', 'Зв\'язок і сповіщення, коли застосунок згорнуто; сам під\'єднується після обриву', 'Позначки доставки повідомлень'];
})();
