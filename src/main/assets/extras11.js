// ── Meshtastic через USB-кабель: кадри 94 C3 <len BE> + protobuf ToRadio / FromRadio (meshtastic/protobufs mesh.proto)
(function () {
  // ---------- мінімальний protobuf ----------
  function rd(u) {
    const f = {}; let i = 0;
    const vint = () => { let r = 0, s = 0, b; do { b = u[i++]; r += (b & 0x7f) * 2 ** s; s += 7; } while (b & 0x80 && i < u.length); return r; };
    while (i < u.length) {
      const k = vint(), n = Math.floor(k / 8), t = k & 7; let v;
      if (t === 0) v = vint();
      else if (t === 1) { v = u.subarray(i, i + 8); i += 8; }
      else if (t === 2) { const l = vint(); v = u.subarray(i, i + l); i += l; }
      else if (t === 5) { v = (u[i] | u[i + 1] << 8 | u[i + 2] << 16 | u[i + 3] << 24) >>> 0; i += 4; }
      else break;
      (f[n] = f[n] || []).push(v);
    }
    return f;
  }
  const g1 = (f, n) => f[n] && f[n][f[n].length - 1];
  const str = b => b ? new TextDecoder().decode(b) : '';
  const i32 = v => v | 0;
  const flt = v => { const d = new DataView(new ArrayBuffer(4)); d.setUint32(0, v, true); return d.getFloat32(0, true); };
  const W = () => { const o = []; const vi = v => { v = Math.floor(v); while (v > 127) { o.push(v & 127 | 128); v = Math.floor(v / 128); } o.push(v); };
    return {
      v(n, v) { vi(n * 8); vi(v); return this; },
      f32(n, v) { vi(n * 8 + 5); o.push(v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255); return this; },
      b(n, u) { vi(n * 8 + 2); vi(u.length); for (const x of u) o.push(x); return this; },
      s(n, t) { return this.b(n, new TextEncoder().encode(t)); },
      out() { return new Uint8Array(o); }
    }; };

  // ---------- стан ----------
  let on = false, buf = new Uint8Array(0), my = 0, fw = '', cfgId = 0, hb = null, logTxt = '';
  const nodes = JSON.parse(localStorage.meshNodes || '{}'), chans = {};
  let msgs = JSON.parse(localStorage.meshMsgs || '[]'), chSel = +(localStorage.meshCh || 0);
  const save = () => { localStorage.meshNodes = JSON.stringify(nodes); localStorage.meshMsgs = JSON.stringify(msgs.slice(-300)); };
  const hex = n => '!' + (n >>> 0).toString(16).padStart(8, '0');
  const nm = n => n === 0xffffffff ? 'усім' : (nodes[n] && (nodes[n].long || nodes[n].short)) || hex(n);
  const b64 = u => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); };

  function send(toRadio) {
    if (window.Android && Android.meshSend) Android.meshSend(b64(toRadio));
  }
  let how = '', found = {};
  window.meshFound = function (a, n, r) { found[a] = {n, r}; upd(); };
  window.meshPkt = function (s) { const a = atob(s), u = new Uint8Array(a.length); for (let k = 0; k < a.length; k++) u[k] = a.charCodeAt(k); try { fromRadio(rd(u)); } catch (e) {} upd(); };
  window.meshState = function (s, m) {
    if (m) { rlog.push(m); const L = document.getElementById('rlog'); if (L) L.textContent = rlog.join('\n'); }
    if (s === 3) on = false;
    if (s === 2 || s === 3) return upd();
    const was = on; on = s === 1; if (on) how = m || '';
    if (on && !was) {
      cfgId = (Math.random() * 0xfffffff) | 1;
      setTimeout(() => send(W().v(3, cfgId).out()), 300);
      clearInterval(hb); hb = setInterval(() => send(W().b(7, new Uint8Array(0)).out()), 240000);
    } else if (!on) clearInterval(hb);
    upd();
  };
  window.meshRx = function (s) {
    const a = atob(s), u = new Uint8Array(buf.length + a.length); u.set(buf); for (let k = 0; k < a.length; k++) u[buf.length + k] = a.charCodeAt(k); buf = u;
    let i = 0;
    while (true) {
      let j = i; while (j + 1 < buf.length && !(buf[j] === 0x94 && buf[j + 1] === 0xc3)) j++;
      if (j > i) { logTxt = (logTxt + new TextDecoder().decode(buf.subarray(i, j))).slice(-3000); i = j; }
      if (i + 4 > buf.length) break;
      const l = buf[i + 2] << 8 | buf[i + 3];
      if (l > 512) { i += 2; continue; }
      if (i + 4 + l > buf.length) break;
      try { fromRadio(rd(buf.subarray(i + 4, i + 4 + l))); } catch (e) {}
      i += 4 + l;
    }
    buf = buf.slice(i);
    upd();
  };
  const live = new Set();
  const X = {mod: {}, cfg: {}, ch: {}, own: null, links: JSON.parse(localStorage.meshLinks || '{}'), ready: false};
  function user(n, u) { const o = nodes[n] = nodes[n] || {}; o.id = str(g1(u, 1)); o.long = str(g1(u, 2)); o.short = str(g1(u, 3)); o.hw = g1(u, 5) || 0; }
  function pos(n, p) { const la = g1(p, 1), lo = g1(p, 2); if (la === undefined || lo === undefined || (!la && !lo)) return; const o = nodes[n] = nodes[n] || {}; o.lat = i32(la) / 1e7; o.lon = i32(lo) / 1e7; o.alt = i32(g1(p, 3) || 0); }
  function fromRadio(f) {
    if (f[3]) { live.clear(); X.ready = false; X.mod = {}; X.ch = {}; X.cfg = {}; my = g1(rd(g1(f, 3)), 1) >>> 0; }
    if (f[4]) {
      const ni = rd(g1(f, 4)), n = g1(ni, 1) >>> 0, o = nodes[n] = nodes[n] || {};
      if (ni[2] && n === my) X.own = g1(ni, 2).slice();
      if (ni[2]) user(n, rd(g1(ni, 2)));
      if (ni[3]) pos(n, rd(g1(ni, 3)));
      if (ni[4]) o.snr = flt(g1(ni, 4));
      if (ni[5]) o.heard = g1(ni, 5) * 1000;
      if (ni[6]) { const dm = rd(g1(ni, 6)); if (dm[1]) o.bat = g1(dm, 1); if (dm[2]) o.volt = flt(g1(dm, 2)); }
      if (ni[9] !== undefined) o.hops = g1(ni, 9);
    }
    if (f[10]) { const c = rd(g1(f, 10)), idx = g1(c, 1) || 0, role = g1(c, 3) || 0, st = c[2] ? rd(g1(c, 2)) : {}; if (role) live.add(idx); else delete chans[idx];
      if (role) chans[idx] = str(g1(st, 3)) || (idx === 0 ? 'Основний' : 'Канал ' + idx); }
    if (f[5]) { const c = rd(g1(f, 5)); for (const k in c) X.cfg[k] = g1(c, k).slice(); }
    if (f[9]) { const c = rd(g1(f, 9)); for (const k in c) X.mod[k] = g1(c, k).slice(); }
    if (f[10]) X.ch[g1(rd(g1(f, 10)), 1) || 0] = g1(f, 10).slice();
    if (f[7]) { for (const k in chans) if (!live.has(+k)) delete chans[k]; X.ready = true; if (X.mask) X.mask(); if (X.onCfg) X.onCfg(); }
    if (f[13]) fw = str(g1(rd(g1(f, 13)), 1));
    if (f[2]) packet(rd(g1(f, 2)));
    save();
  }
  function packet(p) {
    const from = g1(p, 1) >>> 0, to = g1(p, 2) >>> 0, ch = g1(p, 3) || 0;
    if (!p[4]) return; const d = rd(g1(p, 4)), port = g1(d, 1) || 0, pl = g1(d, 2) || new Uint8Array(0);
    const o = nodes[from] = nodes[from] || {}; o.heard = Date.now();
    if (p[8]) o.snr = flt(g1(p, 8)); if (p[12]) o.rssi = i32(g1(p, 12));
    if (g1(p, 14)) return; // пройшло через MQTT — не приймаємо
    if (port === 1 && X.isClosed && !X.isClosed(ch) && !g1(p, 17)) return; // відкритий канал
    if (port === 1) { if (X.onText) X.onText(from, str(pl), o); msgs.push({from, to, ch, t: Date.now(), txt: str(pl), snr: o.snr, rssi: o.rssi}); if (from !== my) { if (navigator.vibrate) navigator.vibrate(80); if (how === 'USB' && window.Android && Android.meshNote) Android.meshNote('🕸 ' + nm(from), str(pl)); } }
    else if (port === 5) { const id = g1(d, 6), er = g1(rd(pl), 3) || 0, m = msgs.find(q => q.id === id); if (m) { if (er) m.st = 'e' + er; else if (m.st !== 'ok') m.st = from === my && m.to !== 0xffffffff ? 'rl' : 'ok'; } if (X.onAck) X.onAck(id, er, from, p); }
    else if (port === 71) { const q = rd(pl), a = g1(q, 1) || from; (q[4] || []).forEach(z => { const y = rd(z); if (y[1]) X.link(a, g1(y, 1), y[2] ? flt(g1(y, 2)) : null); }); }
    else if (port === 70 && d[6]) { const q = rd(pl), f32s = l => (l || []).flatMap(v => typeof v === 'number' ? [v] : Array.from({length: v.length >> 2}, (_, k) => (v[k * 4] | v[k * 4 + 1] << 8 | v[k * 4 + 2] << 16 | v[k * 4 + 3] << 24) >>> 0)); X.route = {t: Date.now(), to: from, path: [my, ...f32s(q[1]), from], back: f32s(q[3])}; if (X.onRoute) X.onRoute(); }
    else if (port === 3) pos(from, rd(pl));
    else if (port === 4) user(from, rd(pl));
    else if (port === 67) { const t = rd(pl); if (X.onTele) X.onTele(from, t); if (t[2]) { const dm = rd(g1(t, 2)); if (dm[1]) o.bat = g1(dm, 1); if (dm[2]) o.volt = flt(g1(dm, 2)); } }
  }
  function sendText(txt, to, force) {
    if (X.guard && !X.guard(force)) return false;
    const data = W().v(1, 1).s(2, txt).out();
    const id = (Math.random() * 0xffffffff) >>> 0;
    const pk = W().f32(2, to >>> 0).v(3, chSel).b(4, data).f32(6, id).v(10, 1).out();
    send(W().b(1, pk).out());
    msgs.push({from: my, to, ch: chSel, t: Date.now(), txt, mine: 1, id}); save(); upd(); return true;
  }

  // ---------- сторінка ----------
  let dmTo = 0xffffffff;
  function upd() { if (tab === 'more' && msub === 'mesh') { if (X.tick) X.tick(sub); const st = document.getElementById('mst'); if (st) { fill(); } } }
  function fill() {
    const st = document.getElementById('mst'); if (!st) return;
    st.innerHTML = on ? `🟢 Підключено (${esc(how)})${my ? ' · мій вузол <b>' + esc(nm(my)) + '</b> ' + hex(my) : ' · отримую налаштування…'}${fw ? ' · прошивка ' + esc(fw) : ''}` : '⚪ Не підключено';
    $('#mgo').textContent = on ? '⏹ Відключити' : '🔌 USB';
    const fl = Object.entries(found).sort((a, b) => b[1].r - a[1].r);
    $('#mfound').innerHTML = on ? '' : fl.map(([a, o]) => `<div class="freq"><div><b>${esc(o.n || 'Meshtastic')}</b><div class="muted" style="font-size:12px">${a} · ${o.r} дБм</div></div><button class="chip" data-mbl="${a}">Підключити</button></div>`).join('');
    document.querySelectorAll('[data-mbl]').forEach(b => b.onclick = () => { rlog = []; Android.meshBle(b.dataset.mbl); });
    const cs = $('#mch'); const keys = Object.keys(chans).filter(k => !X.isClosed || X.isClosed(+k)); if (keys.length && !keys.includes(String(chSel))) chSel = +keys[0];
    if (X.banner) $('#mpv').innerHTML = X.banner(); document.querySelectorAll('[data-pvf]').forEach(b => b.onclick = () => X.fixPriv());
    cs.innerHTML = !keys.length ? '<option value="0">немає закритих каналів</option>' : keys.map(k => `<option value="${k}" ${+k === chSel ? 'selected' : ''}>${esc(chans[k] || 'Канал ' + k)}</option>`).join('');
    $('#mto').textContent = dmTo === 0xffffffff ? 'Кому: усім у каналі' : 'Кому: ' + nm(dmTo) + ' (особисто) ✕';
    const ml = $('#mmsg');
    const vis = msgs.filter(m => dmTo === 0xffffffff ? (m.to === 0xffffffff && m.ch === chSel) : ((m.from === dmTo && m.to === my) || (m.to === dmTo && m.from === my)));
    ml.innerHTML = vis.slice(-80).map(m => `<div style="margin:4px 0;${m.mine || m.from === my ? 'text-align:right' : ''}"><div style="display:inline-block;max-width:85%;padding:6px 10px;border-radius:12px;background:${m.mine || m.from === my ? '#1f4d40' : '#222a35'}"><div class="muted" style="font-size:11px">${esc(m.mine || m.from === my ? 'Я' : nm(m.from))} · ${new Date(m.t).toLocaleTimeString('uk-UA', {hour: '2-digit', minute: '2-digit'})}${m.mine && m.id ? (m.st === 'ok' ? ' ✓' : m.st === 'rl' ? ' · у мережі, без підтвердження' : m.st ? ' ✗ ' + ({e1: 'немає маршруту', e3: 'час вийшов', e5: 'не доставлено', e6: 'немає каналу', e9: 'ліміт часу передачі'}[m.st] || 'помилка ' + m.st.slice(1)) : ' …') : ''}${m.snr !== undefined && !m.mine ? ' · SNR ' + (+m.snr).toFixed(1) : ''}</div>${esc(m.txt)}</div></div>`).join('') || '<div class="muted">Повідомлень ще немає</div>';
    ml.scrollTop = ml.scrollHeight;
    const nl = Object.entries(nodes).filter(([n]) => +n !== my).sort((a, b) => (b[1].heard || 0) - (a[1].heard || 0));
    $('#mnodes').innerHTML = nl.length ? nl.map(([n, o]) => {
      const d = o.lat ? dist(me, {lat: o.lat, lon: o.lon}) : null;
      const ago = o.heard ? Math.round((Date.now() - o.heard) / 60000) : null;
      return `<div class="freq"><div><b>${esc(o.long || hex(+n))}</b> <span class="muted">${esc(o.short || '')}</span><div class="muted" style="font-size:12px">${ago !== null ? (ago < 1 ? 'щойно' : ago < 60 ? ago + ' хв тому' : Math.round(ago / 60) + ' год тому') : ''}${o.snr !== undefined ? ' · SNR ' + (+o.snr).toFixed(1) : ''}${o.hops !== undefined ? ' · стрибків ' + o.hops : ''}${o.bat ? ' · 🔋' + (o.bat > 100 ? 'живлення' : o.bat + '%') : ''}${d !== null ? ' · ' + (d < 10 ? d.toFixed(1) : Math.round(d)) + ' км ' + dirName(az(me, {lat: o.lat, lon: o.lon})) : ''}</div></div><div style="display:flex;gap:6px"><button class="chip" data-mtr="${n}" title="Маршрут">🧭</button><button class="chip" data-mdm="${n}">✉</button></div></div>`;
    }).join('') : '<div class="muted">Вузлів ще немає</div>';
    document.querySelectorAll('[data-mdm]').forEach(b => b.onclick = () => { dmTo = +b.dataset.mdm; fill(); $('#mtx').focus(); });
    document.querySelectorAll('[data-mtr]').forEach(b => b.onclick = () => X.trace && X.trace(+b.dataset.mtr));
    $('#mlog').textContent = logTxt.slice(-1500);
  }
  let sub = localStorage.meshSub || 'chat';
  const subs = () => `<div class="chips">${[['chat', '💬 Чат і вузли'], ['map', '🗺 Карта'], ['rng', '📶 Дальність'], ['gr', '📈 Графіки'], ['set', '⚙️ Вузол']].map(([k, n]) => `<button class="chip ${k === sub ? 'on' : ''}" data-msb="${k}">${n}</button>`).join('')}</div>`;
  const bindSubs = m => m.querySelectorAll('[data-msb]').forEach(b => b.onclick = () => { sub = b.dataset.msb; localStorage.meshSub = sub; render(); });
  function renderMesh(m) {
    if (sub === 'map' && X.renderMap) { m.innerHTML = moreTabs() + subs(); bindSubs(m); X.renderMap(m); return; }
    for (const [k, f] of [['rng', X.renderRng], ['gr', X.renderGr]]) if (sub === k && f) { m.innerHTML = moreTabs() + subs(); bindSubs(m); f(m); return; }
    if (sub === 'set' && X.renderSet) { m.innerHTML = moreTabs() + subs(); bindSubs(m); X.renderSet(m); return; }
    m.innerHTML = moreTabs() + subs() + `<div class="form">
      <div class="muted">Підключіть пристрій Meshtastic (Heltec, T-Beam, RAK, T-Echo тощо) одним із трьох способів: 🔌 USB-кабелем через OTG, 📶 Bluetooth (PIN показує екран пристрою, типово 123456) або 🌐 Wi-Fi — якщо вузол підключений до тієї ж мережі (увімкніть у ньому Network → WiFi, IP видно на його екрані). Можна листуватися в каналах і особисто, бачити вузли мережі, їхній заряд і відстань до них.</div>
      <div class="box" id="mst" style="margin:10px 0"></div>
      <div class="row" style="padding-left:0;padding-right:0"><button class="btn pri" id="mgo"></button><button class="btn" id="mbt">📶 Bluetooth</button></div>
      <div class="row" style="padding-left:0;padding-right:0"><input id="mip" placeholder="IP вузла для Wi-Fi, напр. 192.168.1.50" value="${esc(localStorage.meshIp || '')}" style="flex:1;min-width:0;width:auto"><button class="btn" id="mwf" style="flex:0 0 auto;width:auto;padding:0 18px">🌐 Wi-Fi</button></div>
      <div id="mfound"></div><div id="mpv"></div>
      <div class="row" style="padding-left:0;padding-right:0;margin-top:8px"><select id="mch"></select><button class="chip" id="mto"></button></div>
      <div id="mmsg" class="box" style="margin:10px 0;max-height:340px;overflow:auto"></div>
      <div class="row" style="padding-left:0;padding-right:0"><input id="mtx" placeholder="Повідомлення…" maxlength="200" style="flex:1;min-width:0;width:auto"><button class="btn pri" id="msend" style="flex:0 0 auto;width:auto;padding:0 18px">➤</button></div>
      <button class="btn red" id="msos" style="margin-top:10px">🆘 SOS з координатами у закритий канал</button>
      <label style="display:flex;gap:10px;align-items:center;margin:10px 0"><input type="checkbox" style="width:22px;height:22px;flex:0 0 auto" id="mbg" ${!window.Android || !Android.meshBg || Android.meshBg() ? 'checked' : ''}> Тримати зв'язок і сповіщати, коли застосунок згорнуто</label>
      <h3 style="margin:14px 0 4px">Вузли мережі</h3><div id="mnodes" class="list"></div>
      <div class="row" style="padding-left:0;padding-right:0"><button class="btn" id="mclr">🗑 Очистити листування</button></div>
      <details style="margin-top:8px"><summary class="muted">Журнал пристрою</summary><pre id="mlog" class="mono" style="font-size:11px;white-space:pre-wrap;max-height:200px;overflow:auto"></pre></details>
      <div class="box mono" id="rlog" style="font-size:13px;white-space:pre-wrap">${esc(rlog.join('\n'))}</div></div>`;
    const ok = () => (window.Android && Android.meshStart) || (alert('Працює лише в застосунку на телефоні'), false);
    $('#mgo').onclick = () => { if (!ok()) return; if (on) Android.meshStop(); else { rlog = []; Android.meshStart(); } };
    $('#mbt').onclick = () => { if (!ok()) return; if (on) Android.meshStop(); found = {}; rlog = []; Android.meshScan(); };
    $('#mwf').onclick = () => { if (!ok()) return; const ip = $('#mip').value.trim(); if (!ip) return alert('Вкажіть IP-адресу вузла'); localStorage.meshIp = ip; if (on) Android.meshStop(); rlog = []; Android.meshWifi(ip); };
    bindSubs(m); $('#mbg').onchange = e => { if (window.Android && Android.meshSetBg) Android.meshSetBg(e.target.checked); };
    $('#mch').onchange = e => { chSel = +e.target.value; localStorage.meshCh = chSel; fill(); };
    $('#mto').onclick = () => { dmTo = 0xffffffff; fill(); };
    const go = () => { const t = $('#mtx').value.trim(); if (!t) return; if (!on) return alert('Спершу підключіть пристрій'); if (sendText(t, dmTo)) $('#mtx').value = ''; };
    $('#msend').onclick = go; $('#mtx').onkeydown = e => { if (e.key === 'Enter') go(); };
    $('#msos').onclick = () => X.sos && X.sos();
    $('#mclr').onclick = () => { if (confirm('Видалити все листування?')) { msgs = []; save(); fill(); } };
    fill();
  }
  const g = MENU.find(x => x[0] === 'Ефір'); if (g) g[1].push(['mesh', '🕸', 'Meshtastic']);
  if (typeof DESC === 'object') DESC.mesh = 'листування та вузли через пристрій Meshtastic';
  window.addEventListener('DOMContentLoaded', () => {
    const _rm = renderMore;
    renderMore = function (m) { if (msub === 'mesh') { $('#title').textContent = 'Meshtastic'; return renderMesh(m); } _rm(m); };
  });
  X.link = (a, b, snr) => { X.links[a + '-' + b] = {a, b, snr, t: Date.now()}; localStorage.meshLinks = JSON.stringify(X.links); };
  Object.assign(X, {rd, W, g1, str, flt, i32, hex, nm, nodes, chans, send, sendText, upd, ch0: () => chSel, isOpenPage: () => tab === 'more' && msub === 'mesh', my: () => my, on: () => on, go: k => { sub = k; localStorage.meshSub = k; render(); }, reload: () => send(W().v(3, (Math.random() * 0xfffffff) | 1).out())});
  window.meshX = X;
  window.openMesh = () => { tab = 'more'; msub = 'mesh'; detail = null; render(); };
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => { if (window.Android && Android.meshReady) Android.meshReady(); if (location.hash === '#mesh') openMesh(); }, 300));
  window.__mesh = {rd, W, nodes, msgs: () => msgs, chans};
  if (typeof CHANGES === 'object') CHANGES['6.1'] = ['Ефір → 🕸 Meshtastic: підключення пристрою по USB, Bluetooth або Wi-Fi, листування в каналах і особисто, список вузлів із зарядом і відстанню', 'Запис каналів дозволено на будь-якій прошивці (для незнайомої — попередження і резервна копія перед записом)'];
})();
