// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Meshtastic через USB-кабель: кадри 94 C3 <len BE> + protobuf ToRadio / FromRadio (meshtastic/protobufs mesh.proto)
(function () {
  // ---------- мінімальний protobuf ----------
  function rd(u) {
    const f = {}; let i = 0;
    // від'ємне число плата передає десятьма байтами: звичайне додавання втратило б молодші розряди (так губилися дБм)
    const vint = () => { let r = 0, s = 0, b; const i0 = i; do { b = u[i++]; r += (b & 0x7f) * 2 ** s; s += 7; } while (b & 0x80 && i < u.length); if (s < 70) return r; let q = 0n; for (let k = i0; k < i; k++) q |= BigInt(u[k] & 0x7f) << BigInt(7 * (k - i0)); return Number(BigInt.asIntN(64, q)); };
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
  const W = () => { const o = []; const vi = v => { v = Math.floor(v); if (v < 0) { let q = BigInt.asUintN(64, BigInt(v)); while (q > 127n) { o.push(Number(q & 127n) | 128); q >>= 7n; } o.push(Number(q)); return; } while (v > 127) { o.push(v & 127 | 128); v = Math.floor(v / 128); } o.push(v); };
    return {
      v(n, v) { vi(n * 8); vi(v); return this; },
      f32(n, v) { vi(n * 8 + 5); o.push(v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255); return this; },
      b(n, u) { vi(n * 8 + 2); vi(u.length); for (const x of u) o.push(x); return this; },
      s(n, t) { return this.b(n, new TextEncoder().encode(t)); },
      out() { return new Uint8Array(o); }
    }; };

  // ---------- стан ----------
  let cutL = false, on = false, buf = new Uint8Array(0), my = +localStorage.meshMy || 0, fw = '', cfgId = 0, hb = null, logTxt = '';
  const nodes = JSON.parse(localStorage.meshNodes || '{}'), chans = {};
  let msgs = JSON.parse(localStorage.meshMsgs || '[]'), chSel = +(localStorage.meshCh || 0);
  // Одним телефоном можна по черзі підключати дві плати: кожна має своє листування.
  // Інакше лист, надісланий з однієї й отриманий другою, здавався б повтором.
  const own = m => m.me || (m.mine ? m.from : m.to !== 0xffffffff ? m.to : 0), vis = m => !my || !own(m) || own(m) === my, V = () => msgs.filter(vis);
  const save = () => { localStorage.meshNodes = JSON.stringify(nodes); localStorage.meshMsgs = JSON.stringify(msgs.slice(-1000)); };
  const hex = n => '!' + (n >>> 0).toString(16).padStart(8, '0');
  // Своє ім'я для чужого вузла живе лише в телефоні; власна плата показує те, що записано на ній
  let als = {}; try { als = JSON.parse(localStorage.meshAlias) || {}; } catch (e) {}
  const nm = n => n === 0xffffffff ? 'усім' : n !== my && als[n] || (nodes[n] && (nodes[n].long || nodes[n].short)) || hex(n);
  const b64 = u => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); };

  function send(toRadio) {
    if (window.Android && Android.meshSend) Android.meshSend(b64(toRadio));
  }
  let how = '', found = {}; const X0 = {};
  X0.alias = (k, v) => { if (v === undefined) return als[k] || ''; if (v) als[k] = v; else delete als[k]; localStorage.meshAlias = JSON.stringify(als); if (can('meshAlias')) Android.meshAlias(localStorage.meshAlias); };
  // ---------- сам під'єднується до знайомої плати ----------
  let lk = 0, lkm = '', trying = '', byHand = false, autoT = 0, rdy = 0;
  const can = k => { try { return !!window.Android && typeof Android[k] === 'function'; } catch (e) { return false; } };
  const known = () => { try { return can('meshKnown') ? JSON.parse(Android.meshKnown()).filter(k => !/^meshcore/i.test(k[1]) && !(localStorage.meshNot || '').includes(k[0])) : []; } catch (e) { return []; } };
  const mine = () => { const k = known(); return k.find(x => x[0] === localStorage.meshLast) || (!localStorage.meshLast && k.length === 1 ? k[0] : null); }; // вибрано одну плату — до іншої сам не чіпляється
  const mcOn = () => !!(window.__mc && __mc.state().on);
  const dial = a => { trying = a; localStorage.meshNot = (localStorage.meshNot || '').replace(a + ' ', ''); rlog = []; byHand = false; lk = 1; autoT = Date.now(); lkm = 'Під\'єднуюсь до плати…'; Android.meshBle(a); };
  /** Стан беремо зі служби, якщо сторінка його проґавила; інакше під'єднуємось до своєї плати. */
  function wake() {
    if (on || !window.Android) return; if (can('meshUp')) { const h = Android.meshUp(); if (h) return window.meshState(1, h); }
    // 1 — людина відкрила вибір плати; якщо так і не вибрала, за півтори хвилини повертаємось до своєї. true — сама відключила
    if (byHand === 1 && Date.now() - autoT > 90000) { if (lk) Android.meshStop(); byHand = false; lk = 0; other = false; }
    if (lk || byHand || mcOn() || document.hidden && !window.PC) return; if (usb()) return;
    if (Date.now() - autoT < Math.min(120000, 30000 * autoN)) return; const k = mine(); if (k) { autoN++; dial(k[0]); return; }
    if (!scan1 && !window.PC && !known().length && X.isOpenPage && X.isOpenPage() && ['chat', 'con'].includes(sub) && can('meshScan') && can('meshUsb')) { scan1 = 1; hunt(); } // ще жодної плати: одразу показуємо, які поруч
  }
  /** Кабель: свою плату впізнаємо за кодом USB, незнайому пробуємо лише на сторінці Meshtastic. Не відповіла — порт одразу звільняємо. */
  let autoN = 0, scan1 = 0, ut = 0, uNow = null; const U = {};
  function usb() {
    if (!can('meshUsb')) return false; let l; try { l = JSON.parse(Android.meshUsb() || '[]'); } catch (e) { return false; } if (!l) return false;
    for (const n in U) if (!l.some(d => d[0] === n) && !uNow) delete U[n]; // витягли — наступного разу пробуємо знову
    const pg = tab === 'more' && msub === 'mesh' && sub !== 'fw', ok = (localStorage.meshUsb || '').split(' '), d = l.find(([n, k]) => !U[n] && (pg || tab === 'home' && ok.includes(k))); if (!d) return false;
    U[d[0]] = 1; uNow = d; X.usbId = 0; lk = 1; lkm = 'Під\'єднуюсь кабелем…'; Android.meshUsbStart(d[0]); clearTimeout(ut);
    ut = setTimeout(() => { uNow = null; if (X.usbId) return; if (on && how === 'USB') Android.meshStop(); lk = 0; lkm = ''; autoT = 0; upd(); }, 25000); upd(); return true;
  }
  const usbMine = () => { if (!uNow || how !== 'USB') return; X.usbId = 1; const l = (localStorage.meshUsb || '').split(' ').filter(Boolean); if (!l.includes(uNow[1])) localStorage.meshUsb = l.concat(uNow[1]).join(' '); };
  setInterval(() => { try { wake(); } catch (e) {} }, 10000); setTimeout(() => { try { wake(); } catch (e) {} }, 1500);
  X0.wake = wake;
  /** Чому чат не працює і що натиснути. */
  const off = () => { const k = mine(); return mcOn() ? ['🔀 Зараз підключено плату MeshCore', 'Її чат — на вкладці «MeshCore» вгорі. Meshtastic і MeshCore одне одного не чують.', ''] : lk && /^Шукаю пристрої/.test(lkm) ? ['🔎 Шукаю плату поруч…', 'Це триває 10 секунд. Знайдена плата з\'явиться нижче, торкніться її.', ''] : lk ? ['🟡 Під\'єднуюсь…', esc(lkm), can('meshAgain') && /^Bluetooth|^Плату не чути/.test(lkm) ? '🔄 Почати заново' : can('meshAgain') && /^📲/.test(lkm) ? '⚙ Відкрити налаштування Bluetooth' : ''] : ['⚪ Застосунок не підключено до плати', k ? (byHand === true ? 'Ви відключили плату. Натисніть, щоб під\'єднатися знову.' : 'Під\'єднається сама, щойно плата буде поруч.') + why() : (window.PC ? 'Вставте кабель USB, і плата під\'єднається сама. Для Bluetooth виберіть її один раз, далі програма пам\'ятатиме.' : 'Виберіть плату один раз, далі вона під\'єднуватиметься сама.') + why(), k ? '🔌 Під\'єднатися до ' + bn(k) : 'Підключити']; };
  const why = () => lkm && !/відключено\.?$|^Bluetooth$|^USB$/.test(lkm) ? '<br><b style="color:#F2A65A">' + esc(lkm) + '</b>' : '', bn = k => X.devName ? X.devName(k) : k[1];
  /** Вибір однієї плати просто в чатах: знайомі, щойно знайдені та пошук нової. */
  const hz = n => { const f = X.devHz && X.devHz(n); return f ? '📡 ' + f : ''; };
  let other = false; const herePin = () => /^📲/.test(lkm) && can('meshHere') && trying ? '<button class="btn" id="pkh" style="margin-top:8px">🔑 Не виходить? Ввести PIN тут</button>' : '';
  const pick = () => { if (on || mcOn() || !can('meshScan')) return ''; const M = mine(); if (M && !other) return `<div class="box" style="margin:0 0 4px"><b>📌 Моя плата: ${esc(bn(M))}</b><div class="muted" style="font-size:13px;margin:4px 0 0">Телефон підключається тільки до неї. Не виходить? Відключіть її в іншому телефоні, закрийте застосунок Meshtastic і натисніть на платі RST.</div>${lk ? '<button class="btn" id="pkc" style="margin-top:8px">⏹ Скасувати</button>' : ''}<button class="btn" id="pko" style="margin-top:8px">🔁 Замінити на іншу плату</button></div>`; const K = known(), F = stab('dev', Object.entries(found), x => x[0]).filter(([a]) => !K.some(k => k[0] === a)), sc = lk && /^Шукаю пристрої/.test(lkm), b = (a, n, d) => `<button class="btn" data-pk="${esc(a)}" style="margin-top:8px">${lk && !sc && a === trying ? '⏳ ' : '🔌 '}${esc(n)}${d ? ` <span class="muted">${d}</span>` : ''}</button>`;
    return `<div class="box" style="margin:0 0 4px"><b>Яку плату підключити?</b>${herePin()}${K.map(k => b(k[0], bn(k), hz(k[1]))).join('')}${F.map(([a, o]) => b(a, o.n || 'Meshtastic', hz(o.n) || 'нова · частоту покажу після під\'єднання')).join('')}<button class="btn" id="pks" style="margin-top:8px">${sc ? '🔎 Шукаю…' : '➕ Знайти нову плату'}</button>${lk ? '<button class="btn" id="pkc" style="margin-top:8px">⏹ Скасувати</button>' : ''}<p class="muted" style="font-size:13px;margin:10px 0 0">Досить однієї: далі телефон підключатиметься тільки до неї. Не підключається? Відключіть її в іншому телефоні й закрийте застосунок Meshtastic, натисніть на платі RST. Знову питає PIN — <a href="#" id="pkd" style="color:#7fd8ff">видаліть її й додайте заново</a>.</p></div>`; };
  /** Шукаємо нову плату в «Чатах»: там видно і хід пошуку, і знайдене. */
  const hunt = () => { if (on || lk) Android.meshStop(); other = true; byHand = 1; autoT = Date.now(); lk = 0; trying = ''; found = {}; rlog = []; lkm = ''; Android.meshScan(); };
  const bindPick = e => { const o = e.querySelector('#pko'); if (o) o.onclick = () => { other = true; byHand = 1; autoT = Date.now(); if (lk) { lk = 0; Android.meshStop(); } lkm = ''; upd(); }; e.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { dial(b.dataset.pk); upd(); }); const p = e.querySelector('#pkh'); if (p) p.onclick = () => { const a = trying; Android.meshHere(a); trying = a; }; const s = e.querySelector('#pks'), c = e.querySelector('#pkc'), d = e.querySelector('#pkd'); if (s) s.onclick = hunt; if (c) c.onclick = () => { byHand = true; lk = 0; lkm = ''; Android.meshStop(); lkm = ''; upd(); }; if (d) d.onclick = v => { v.preventDefault(); X.go('con'); }; };
  /** Сталий порядок: хто вже в списку, той не міняє місця, нові стають унизу. */
  const ords = {}, stab = (k, l, key) => { const o = ords[k] = ords[k] || {n: 0, m: {}}; for (const x of l) if (!(key(x) in o.m)) o.m[key(x)] = o.n++; return l.slice().sort((a, b) => o.m[key(a)] - o.m[key(b)]); };
  window.meshFound = function (a, n, r) { found[a] = {n, r}; upd(); };
  window.meshPkt = function (s) { const a = atob(s), u = new Uint8Array(a.length); for (let k = 0; k < a.length; k++) u[k] = a.charCodeAt(k); try { fromRadio(rd(u)); } catch (e) {} upd(); };
  window.meshState = function (s, m) {
    if (m) { rlog.push(m); const L = document.getElementById('rlog'); if (L) L.textContent = rlog.join('\n'); }
    lk = s === 3 ? 1 : s === 2 ? lk : 0; if (m) lkm = m; if (s === 3) on = false;
    if (s === 0 && trying && /^Це не пристрій Meshtastic/.test(m || '')) localStorage.meshNot = (localStorage.meshNot || '') + trying + ' ';
    if (s === 0) { autoT = Date.now(); uNow = null; } // не хапати першу плату, коли людина підключає другу
    if (s === 1) { byHand = false; autoN = 0; if (/^Bluetooth/.test(m || '') && trying) localStorage.meshLast = trying; other = false; }
    // Плата перезапускалася чи зникала: після повернення налаштування треба прочитати знову, інакше лишилися б старі або обірвані.
    if (s === 3 && on) cutL = true; if (s === 2 || s === 3) return upd();
    const was = on && !cutL; if (cutL && s === 1) { X.ready = false; buf = new Uint8Array(0); } cutL = false; on = s === 1; if (on) how = m || ''; if ((how === 'USB' || !on) && window.Android && Android.meshLinkState) Android.meshLinkState(on);
    if (on && !was) {
      cfgId = (Math.random() * 0xfffffff) | 1;
      setTimeout(() => send(W().v(3, cfgId).out()), 300);
      clearInterval(rdy); let n = 0; rdy = setInterval(() => { if (!on || X.ready || ++n > 4) return clearInterval(rdy); cfgId = (Math.random() * 0xfffffff) | 1; send(W().v(3, cfgId).out()); }, 15000);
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
      if (window.Android && Android.meshFeed) try { Android.meshFeed(b64(buf.subarray(i + 4, i + 4 + l))); } catch (e) {}
      i += 4 + l;
    }
    buf = buf.slice(i);
    upd();
  };
  const live = new Set(); let hold = [];
  const X = {mod: {}, cfg: {}, ch: {}, own: null, links: JSON.parse(localStorage.meshLinks || '{}'), ready: false};
  function user(n, u) { const o = nodes[n] = nodes[n] || {}; o.id = str(g1(u, 1)); o.long = str(g1(u, 2)); o.short = str(g1(u, 3)); o.hw = g1(u, 5) || 0; o.pk = u[8] && g1(u, 8).length === 32 ? 1 : 0; }
  function pos(n, p, rt) { const la = g1(p, 1), lo = g1(p, 2); if (la === undefined || lo === undefined || (!la && !lo)) return; const o = nodes[n] = nodes[n] || {}; o.lat = i32(la) / 1e7; o.lon = i32(lo) / 1e7; o.alt = i32(g1(p, 3) || 0); o.pb = g1(p, 23) || 0; const t = (g1(p, 4) || 0) * 1000 || rt || 0; if (X.onPos) X.onPos(n, o, t > 1.6e12 && t < Date.now() + 6e4 ? t : rt === undefined ? 0 : Date.now()); }
  function fromRadio(f) {
    if (f[3]) { usbMine(); X.ui = null; live.clear(); X.ready = false; X.mod = {}; X.ch = {}; X.cfg = {}; const was = my; my = g1(rd(g1(f, 3)), 1) >>> 0; localStorage.meshMy = my;
      // Інша плата: що чула попередня, ця могла й не чути. Свіжі дані вона зараз надішле сама.
      if (was && was !== my) for (const n in nodes) for (const k of ['heard', 'snr', 'rssi', 'hops', 'sigT', 'pf']) delete nodes[n][k]; }
    if (f[4]) {
      const ni = rd(g1(f, 4)), n = g1(ni, 1) >>> 0, o = nodes[n] = nodes[n] || {};
      if (ni[2] && n === my) X.own = g1(ni, 2).slice();
      if (ni[2]) user(n, rd(g1(ni, 2)));
      if (ni[3]) pos(n, rd(g1(ni, 3)));
      if (ni[4]) o.snr = flt(g1(ni, 4));
      if (ni[5]) o.heard = Math.max(o.heard || 0, g1(ni, 5) * 1000);
      if (ni[6]) { const dm = rd(g1(ni, 6)); if (dm[1]) o.bat = g1(dm, 1); if (dm[2]) o.volt = flt(g1(dm, 2)); }
      if (ni[9] !== undefined) o.hops = g1(ni, 9);
    }
    if (f[10]) { const c = rd(g1(f, 10)), idx = g1(c, 1) || 0, role = g1(c, 3) || 0, st = c[2] ? rd(g1(c, 2)) : {}; if (role) live.add(idx); else delete chans[idx];
      if (role) chans[idx] = str(g1(st, 3)) || (idx === 0 ? 'Основний' : 'Канал ' + idx); }
    if (f[5]) { const c = rd(g1(f, 5)); for (const k in c) X.cfg[k] = g1(c, k).slice(); }
    if (f[17]) X.ui = g1(f, 17).slice(); // пам'ять екрана: яскравість
    if (f[9]) { const c = rd(g1(f, 9)); for (const k in c) X.mod[k] = g1(c, k).slice(); }
    if (f[10]) X.ch[g1(rd(g1(f, 10)), 1) || 0] = g1(f, 10).slice();
    if (f[7]) { for (const k in chans) if (!live.has(+k)) delete chans[k]; X.ready = true; X.rdAt = Date.now(); const h = hold; hold = []; h.forEach(packet); if (X.mask) X.mask(); if (X.onCfg) X.onCfg(); }
    if (f[11]) { const s = rd(g1(f, 11)), id = g1(s, 4), m = id && !g1(s, 1) && V().find(x => x.mine && x.id === id); if (m) m.air = id; } // плата взяла лист і передає
    if (f[13]) fw = str(g1(rd(g1(f, 13)), 1));
    // поки каналів не прочитано, не відомо, з якого каналу лист: притримуємо, а не викидаємо
    if (f[2]) { const k = rd(g1(f, 2).slice()); if (X.ready) packet(k); else { hold.push(k); if (hold.length > 500) hold.shift(); } }
    save();
  }
  function packet(p) {
    const from = g1(p, 1) >>> 0, to = g1(p, 2) >>> 0, ch = g1(p, 3) || 0;
    if (X.onPkt) X.onPkt(p);
    if (!p[4]) { if (p[5] && X.onEnc) X.onEnc(p); return; } const d = rd(g1(p, 4)), p0 = g1(d, 1) || 0, sns = p0 === 10, port = sns ? 1 : p0, pl = g1(d, 2) || new Uint8Array(0);
    const o = nodes[from] = nodes[from] || {}; 
    if (!g1(p, 14) && from !== my) o.heard = Date.now(); // своя плата «в мережі» не рахується
    // сигнал пакета через ретранслятор — це сигнал ретранслятора, а не автора: до вузла його не записуємо
    const hop = p[15] ? Math.max(0, g1(p, 15) - (g1(p, 9) || 0)) : null, sn = p[8] ? flt(g1(p, 8)) : undefined, rs = p[12] ? i32(g1(p, 12)) : undefined;
    if (!g1(p, 14) && from !== my) { if (hop !== null) o.hops = hop; if (!hop) { if (sn !== undefined) o.snr = sn; if (rs !== undefined) o.rssi = rs; if (sn !== undefined || rs !== undefined) o.sigT = Date.now(); } if (hop === 0 && sn !== undefined && X.onHear) X.onHear(from, sn, rs); }
    if (g1(p, 14)) return; // пройшло через MQTT — не приймаємо
    if (sns && (from === my || !X.isClosed || !X.isClosed(ch))) return; // сигнали датчиків — лише із закритої групи
    if (port === 1 && X.isClosed && !X.isClosed(ch) && !g1(p, 17)) { if (!X.chan(ch).role) return; if (to === my && from !== my) exch(from); } // відкрите показуємо з позначкою, але самі відкрито не пишемо
    if (port === 1) {
      const id = g1(p, 6), txt = sns ? X.senMsg(str(pl)) : str(pl), rt = (g1(p, 7) || 0) * 1000, rep = g1(d, 7), t = rt > 1.6e12 && rt < Date.now() + 6e4 ? rt : Date.now(); if (id && V().some(q => q.id === id && q.from === from)) return;
      // Відправник не чує підтверджень плати й просить наше: у полі 5 — номер першої спроби. За ним упізнаємо й повтори.
      const oi = to !== 0xffffffff && from !== my && g1(d, 5) || 0; if (oi && id) { if (Date.now() - t < 6e5 && dl.push([from, id, g1(p, 17) ? 1 : 0, ch]) > 20) dl.shift(); setTimeout(sendRead, 1500); if (V().some(q => q.from === from && (q.id === oi || q.oi === oi))) return; }
      if (to !== 0xffffffff && from !== my && txt.length > 6 && !g1(d, 8) && V().some(q => q.from === from && q.to === to && q.txt === txt && Math.abs(t - q.t) < 6e5)) { if (id && dl.push([from, id, g1(p, 17) ? 1 : 0, ch]) > 20) dl.shift(); setTimeout(sendRead, 1500); return; } // повтор, бо відправник не почув підтвердження плати: кажемо йому ще й самі
      if (g1(d, 8) && rep) { const m = V().find(q => q.id === rep); if (m) { m.rx = m.rx || {}; m.rx[from] = txt; } return; }
      if (X.onText && !sns) X.onText(from, txt, o, {to, ch, t});
      const m = {me: my, from, to, ch, t, txt, id, snr: sn, rssi: rs}; if (rep) m.re = rep; if (oi) m.oi = oi; if (rep && from !== my) { const r = V().find(q => q.mine && q.to === from && (q.id === rep || q.ids && q.ids.includes(rep))); if (r) { r.st = 'ok'; r.okT = r.okT || Date.now(); } } if (X.isClosed && !X.isClosed(ch) && !g1(p, 17)) m.op = 1; if (g1(p, 15)) m.hop = g1(p, 15) - (g1(p, 9) || 0); if (from !== my && id && !m.op) m.nr = 1; if (from !== my && !seen(keyOf(m))) m.u = 1; msgs.push(m);
      if (from !== my) { if (navigator.vibrate) navigator.vibrate(80); if (how === 'USB' && !m.op) { if (can('meshMsg')) Android.meshMsg(keyOf(m), '🕸 ' + nm(from) + (to === ALL ? ' (група)' : ''), txt, sigN(m)); else if (can('meshNote')) Android.meshNote('🕸 ' + nm(from), txt); } }
    }
    else if (port === 256) { if (from !== my && (g1(p, 17) || !X.isClosed || X.isClosed(ch))) gotRead(from, pl, (g1(p, 7) || 0) * 1000); }
    else if (port === 5) { const id = g1(d, 6), er = g1(rd(pl), 3) || 0; if (id && !er && from !== my) for (const q of V()) if (q.rq && q.ri === id) { delete q.rq; delete q.ri; } if (chk && chk.id === id && (er || from === chk.n)) told(from === chk.n); if (ping && ping.id === id) pong(from === ping.n && !er ? 1 : er ? -1 : 0); const m = id && V().find(q => q.id === id || q.ids && q.ids.includes(id));
      // На текст із позначкою «потрібна відповідь» кожен вузол каналу відповідає кодом 8 «немає що відповісти»: отже, повідомлення він отримав
      if (m && !er && m.to === from && nodes[from]) delete nodes[from].na;
      if (m && er === 8) { if (from !== my) { (m.got = m.got || {})[from] = Date.now(); m.st = 'ok'; } }
      else if (m) { if (er) { if (m.st !== 'ok') m.st = 'e' + er; } else if (m.st !== 'ok') m.st = from === my && m.to !== 0xffffffff ? 'rl' : 'ok'; if (m.st === 'ok' && !m.okT) m.okT = Date.now(); } if (m && m.pki && NOKEY.test(m.st || '')) exch(m.to); if (X.onAck) X.onAck(id, er, from, p); }
    else if (port === 6) { if (from === my && X.onAdmin) X.onAdmin(rd(pl)); }
    else if (port === 71) { const q = rd(pl), a = g1(q, 1) || from; (q[4] || []).forEach(z => { const y = rd(z); if (y[1]) X.link(a, g1(y, 1), y[2] ? flt(g1(y, 2)) : null); }); }
    else if (port === 70 && d[6]) { const q = rd(pl), f32s = l => (l || []).flatMap(v => typeof v === 'number' ? [v] : Array.from({length: v.length >> 2}, (_, k) => (v[k * 4] | v[k * 4 + 1] << 8 | v[k * 4 + 2] << 16 | v[k * 4 + 3] << 24) >>> 0)); X.route = {t: Date.now(), to: from, path: [my, ...f32s(q[1]), from], back: f32s(q[3])}; if (X.onRoute) X.onRoute(); }
    else if (port === 3) pos(from, rd(pl), (g1(p, 7) || 0) * 1000);
    else if (port === 8) { if (X.onWay && (!X.isClosed || X.isClosed(ch))) X.onWay(from, ch, rd(pl), g1(p, 6)); }
    else if (port === 4) { user(from, rd(pl)); if (from !== my && o.pk) again(from); }
    else if (port === 67) { const t = rd(pl); if (chk && from === chk.n && g1(d, 6) === chk.id) told(true); if (X.onTele) X.onTele(from, t); if (t[2]) { const dm = rd(g1(t, 2)); if (dm[1]) o.bat = g1(dm, 1); if (dm[2]) o.volt = flt(g1(dm, 2)); } }
  }
  // Вузол приймає від телефона не більше одного тексту за 2 с, тому відправлення йде чергою
  const bytes = t => new TextEncoder().encode(t).length, LIM = 200; let q = [], qT = null, last = 0;
  function pump() {
    clearTimeout(qT); qT = null; if (!q.length) return; const w = last + 2500 - Date.now(); if (w > 0) { qT = setTimeout(pump, w); return; }
    const {m, react} = q.shift(); if (!react && m.tr && m.st === 'ok') return pump(); // підтвердження надійшло, поки повтор чекав у черзі
    if (!on || !m.pki && X.isClosed && !X.isClosed(m.ch)) { if (m.id) m.st = on ? 'e6' : 'off'; }
    else {
      const d = W().v(1, 1).s(2, m.txt); if (!react && m.to !== ALL && (m.tr > 1 || (nodes[m.to] || {}).na)) d.f32(5, m.ids && m.ids[0] || m.id); if (m.re) d.f32(7, m.re); if (react) d.f32(8, 1); else if (m.to === ALL && cfOn()) { d.v(3, 1); m.cf = 1; }
      send(W().b(1, W().f32(2, m.to >>> 0).v(3, m.ch).b(4, d.out()).f32(6, m.id).v(10, 1).v(17, m.pki ? 1 : 0).out()).out()); last = Date.now(); m.at = last; delete m.st;
    }
    save(); upd(); if (q.length) pump();
  }
  // Зворотний зв'язок: у каналі просимо кожен вузол підтвердити, особисте повторюємо, доки отримувач не підтвердить
  const cf = () => localStorage.meshCf !== '0', cfOn = () => cf() && active() <= 15, TRY = 3, wait = m => cf() && m.mine && m.to !== ALL && m.at && m.st !== 'ok' && m.st !== 'q' && (m.tr || 1) < TRY && !/^e(1|2|4|6|7|34|35|39)$/.test(m.st || '') && Date.now() - m.t < 9e5;
  // Отримувача не чути вже 10 хв перед відправкою (off): лист чекає до двох діб і йде сам, щойно його вузол почуто після останньої спроби
  const wtOn = () => localStorage.meshWait !== '0', later = m => wtOn() && m.off && m.mine && !wait(m) && bad(m) && !/^e(2|6|7|34|35|39)$/.test(m.st || '') && (m.wq || 0) < 4 && Date.now() - m.t < 1728e5;
  X.later = later;
  setInterval(() => { if (!on || !X.ready || q.length || X.sweeping && X.sweeping()) return; const pr = !X.audit || !(X.audit() || [1]).length, t = Date.now(), h = m => (nodes[m.to] || {}).heard || 0; const m = V().slice(-200).find(m => later(m) && (m.pki ? pki(m.to) : pr && X.isClosed && X.isClosed(m.ch)) && h(m) > (m.at || m.t) + 3000 && t - h(m) < 6e5 && t - (m.at || 0) > 12e4 * (m.wq || 0)); if (!m) return; m.wq = (m.wq || 0) + 1; m.ids = (m.ids || []).concat(m.id); m.id = newId(); m.tr = Math.max(TRY, (m.tr || 1) + 1); m.st = 'q'; q.push({m}); pump(); }, 7000);
  setInterval(() => { if (!on || !X.ready) return; const pr = !X.audit || !(X.audit() || [1]).length; for (const m of V().slice(-60)) if ((m.pki || pr) && wait(m) && !q.some(x => x.m === m) && Date.now() - m.at > (m.st && m.st[0] === 'e' ? 15e3 : 9e4)) { m.ids = (m.ids || []).concat(m.id); m.id = newId(); m.tr = (m.tr || 1) + 1; m.st = 'q'; q.push({m}); pump(); break; } }, 5000);
  // ---------- «прочитано» ----------
  // У Meshtastic такої позначки немає, тож застосунок надсилає її сам: службовий пакет «RD1» + номери листів,
  // тільки авторові й тільки зашифровано. Інші застосунки його мовчки пропускають.
  const rdOn = () => localStorage.meshRd !== '0', dl = []; let rdT = 0, dlT = null;
  /** Чекаємо підтвердження власного листа: в ефірі зараз краще мовчати, щоб його не заглушити. */
  const due = () => V().slice(-30).some(m => m.mine && m.at && Date.now() - m.at < 3e4 && m.to !== ALL && !(nodes[m.to] || {}).na && m.st !== 'ok' && !/^e/.test(m.st || ''));
  function gotRead(from, u, rt) {
    const got = u[0] === 68 && u[1] === 76; if (u.length < 7 || u[2] !== 49 || !got && (u[0] !== 82 || u[1] !== 68)) return; const t = rt > 1.6e12 && rt < Date.now() + 6e4 ? rt : Date.now(), dv = new DataView(u.slice().buffer);
    for (let k = 3; k + 4 <= u.length; k += 4) { const id = dv.getUint32(k, true), m = V().find(x => x.mine && (x.id === id || x.ids && x.ids.includes(id))); if (!m || m.to !== ALL && m.to !== from) continue; if (m.to !== ALL && m.st !== 'ok' && nodes[from]) nodes[from].na = 1; // лист дійшов, а підтвердження плати ми не почули
      if (got) { if (m.to !== ALL) { m.okT = m.okT || t; m.st = 'ok'; } continue; } m.rb = m.rb || {}; m.rb[from] = m.rb[from] || t; if (m.to === ALL) { m.got = m.got || {}; m.got[from] = m.got[from] || t; } else m.okT = m.okT || t; m.st = 'ok'; }
  }
  function markRead(L) { let z = false; for (const m of L) if (m.nr) { delete m.nr; z = true; if (rdOn() && Date.now() - m.t < 6048e5) m.rq = 1; } if (z) { save(); setTimeout(sendRead, 1500); } }
  function sendRead() {
    if (!on || !X.ready || q.length || Date.now() - Math.max(last, rdT) < 2500 || !dl.length && due()) { if (dl.length && on) { clearTimeout(dlT); dlT = setTimeout(sendRead, 700); } return; }
    if (dl.length) { const [n, x, k, c] = dl.shift(), u = new Uint8Array(7); if (k ? pki(n) : X.isClosed && X.isClosed(c)) { u.set([68, 76, 49]); new DataView(u.buffer).setUint32(3, x, true); rdT = Date.now(); send(W().b(1, W().f32(2, n).v(3, k ? 0 : c).b(4, W().v(1, 256).b(2, u).out()).f32(6, newId()).v(10, 1).v(17, k).out()).out()); return; } }
    if (!rdOn()) return;
    const pr = !X.audit || !(X.audit() || [1]).length, can1 = m => pki(m.from) || pr && X.isClosed && X.isClosed(m.ch), L = V().filter(m => m.rq && !(m.ra && Date.now() - m.ra < 6e4) && can1(m)); if (!L.length) return;
    const f = L[0], pk = pki(f.from), S = L.filter(m => m.from === f.from && (pk || m.ch === f.ch)).slice(0, 40), u = new Uint8Array(3 + S.length * 4), dv = new DataView(u.buffer), id = newId(); u.set([82, 68, 49]);
    S.forEach((m, k) => { dv.setUint32(3 + k * 4, m.id, true); m.ra = Date.now(); m.ri = id; if (++m.rq > ((nodes[f.from] || {}).na ? 2 : 4)) delete m.rq; }); rdT = Date.now();
    send(W().b(1, W().f32(2, f.from).v(3, pk ? 0 : f.ch).b(4, W().v(1, 256).b(2, u).out()).f32(6, id).v(10, 1).v(17, pk ? 1 : 0).out()).out()); save();
  }
  setInterval(sendRead, 5000);
  const mem = c => { const s = new Set(); for (const m of V()) if (m.to === ALL && m.ch === c) { if (!isMe(m)) s.add(m.from); for (const n in m.got || {}) s.add(+n); } return [...s]; };
  const newId = () => (Math.random() * 0xfffffffe >>> 0) + 1;
  // ---------- особисте: шифрується ключем отримувача ----------
  // Поле 17 вимагає саме цього: без ключа плата відмовить, а не пошле відкрито. Тому канали тут ні до чого.
  const NOKEY = /^e(34|35|39)$/, exT = {}, pki = n => n !== ALL && !!(nodes[n] || {}).pk && !(X.own && g1(rd(X.own), 6));
  /** Просить у вузла його ключ і дає свій. */
  function exch(n) { if (!on || !X.own || X.isClosed && !X.isClosed(0) || Date.now() - (exT[n] || 0) < 60000) return false; exT[n] = Date.now(); send(W().b(1, W().f32(2, n).b(4, W().v(1, 4).b(2, X.own).v(3, 1).out()).f32(6, newId()).v(10, 1).out()).out()); return true; }
  /** Ключ надійшов — надсилаємо те, що без нього не пішло. */
  function again(n) { for (const m of V().slice(-60)) if (m.mine && m.to === n && NOKEY.test(m.st || '') && !m.kx && Date.now() - m.t < 9e5) { m.kx = 1; m.pki = 1; m.ids = (m.ids || []).concat(m.id); m.id = newId(); m.st = 'q'; q.push({m}); } pump(); }
  /** Чи можна писати. Особисте з ключем не потребує закритого каналу. */
  function may(to, force) {
    if (X.sweeping && X.sweeping()) { alert('🔎 Триває пошук частот, передавач плати вимкнено. Зупинити його можна на вкладці «📡 Частоти».'); return false; }
    if (to === ALL || !X.guardDm) return !X.guard || X.guard(force); if (pki(to)) return X.guardDm(force);
    if (X.isClosed(chSel)) return X.guard(force);
    exch(to); alert(X.own && g1(rd(X.own), 6) ? 'На платі ввімкнено режим радіоаматора (Licensed): у ньому шифрування немає. Вимкніть його, щоб писати закрито.' : `Телефон ще не має ключа вузла «${nm(to)}», а без нього повідомлення прочитав би будь-хто.\n\nЯкщо це ваша плата, з'єднайте обидві: у «Чатах» є кнопка «🔗 З'єднати дві плати», далі телефон познайомить їх сам.`); return false;
  }
  function sendText(txt, to, force, re) {
    if (!may(to, force)) return false;
    const pk = pki(to), m = {me: my, from: my, to, ch: pk ? 0 : chSel, ...(pk ? {pki: 1} : {}), t: Date.now(), txt, mine: 1, id: newId(), st: 'q'}; if (re) m.re = re; if (to !== ALL && !(((nodes[to] || {}).heard || 0) > m.t - 6e5)) m.off = 1;
    msgs.push(m); force ? (q.unshift({m}), last = 0) : q.push({m}); pump(); save(); upd(); return true;
  }
  /** Ділить довгий текст на частини до 200 байтів, по словах і не розриваючи знаків. */
  function split(t) {
    if (bytes(t) <= LIM) return [t]; const o = []; let c = '';
    for (const w of t.split(/(\s+)/)) { if (bytes(c + w) <= LIM - 8) { c += w; continue; } if (c.trim()) o.push(c.trim()); c = ''; for (const x of w) { if (bytes(c + x) > LIM - 8) { o.push(c); c = ''; } c += x; } } if (c.trim()) o.push(c.trim());
    return o.map((x, i) => `${x} (${i + 1}/${o.length})`);
  }
  X.split = split;

  // ---------- сторінка ----------
  const ALL = 0xffffffff, keyOf = m => m.to === ALL ? 'c' + m.ch : 'd' + (m.mine || m.from === my ? m.to : m.from), isMe = m => m.mine || m.from === my;
  let more = false, sub = localStorage.meshSub || 'chat', conv = '', re = null, plus = false, find = '', shown = '', seenHtml = ''; const draft = {};
  /** Чи дивиться людина на вікно: на ПК воно може бути відкрите, але під іншими. */
  const away = () => document.hidden || !!window.PC && (!!window.PCBG || !document.hasFocus());
  const page = () => tab === 'more' && msub === 'mesh', seen = k => page() && sub === 'chat' && conv === k && !away(), dmN = k => k[0] === 'd' ? +k.slice(1) : 0;
  const isOp = k => k[0] === 'c' && on && X.ready && X.isClosed && !X.isClosed(+k.slice(1));
  const title = k => k[0] === 'c' ? (isOp(k) ? '🔓 ' : '') + (chans[k.slice(1)] || 'Канал ' + k.slice(1)) : nm(dmN(k)), unread = k => V().reduce((n, m) => n + (m.u && (!k || keyOf(m) === k) ? 1 : 0), 0);
  const ERR = {e1: 'немає маршруту', e2: 'відхилено', e3: 'час вийшов', e4: 'радіо вузла вимкнено', e5: 'ніхто не підтвердив', e6: 'немає такого каналу', e7: 'задовге', e8: 'немає відповіді', e9: 'ліміт часу передачі', e34: 'помилка шифрування', e35: 'немає ключа, обмінююся', e39: 'немає ключа, обмінююся', e38: 'зачасто', off: 'вузол відключено'};
  const bad = m => m.mine && !wait(m) && (/^(e|off)/.test(m.st || '') || !m.st && Date.now() - (m.at || m.t) > 12e4 || m.st === 'q' && !q.some(x => x.m === m));
  const RD = '#7FD8FF', rdN = m => Object.keys(m.rb || {}).length;
  const stTxt = m => !m.mine ? '' : rdN(m) ? `<b style="color:${RD}">✓✓ ${m.to === ALL ? 'прочитали: ' + rdN(m) + (mem(m.ch).length > rdN(m) ? ' з ' + mem(m.ch).length : '') : 'прочитано ' + hm(Object.values(m.rb)[0])}</b>` : m.st === 'ok' ? m.to === ALL ? m.got ? `<b style="color:#5FD3B4">✓✓ дійшло: ${Object.keys(m.got).length}${mem(m.ch).length > Object.keys(m.got).length ? ' з ' + mem(m.ch).length : ''}</b>` : m.cf ? '✓ передано, чекаю підтверджень' : '✓ передано в мережу' : '<b style="color:#5FD3B4">✓✓ доставлено</b>' : m.st === 'rl' ? '✓ передано, чекаю отримувача' : m.st === 'q' && !bad(m) ? '🕓 у черзі' : later(m) ? '🕓 чекає, коли ' + esc(nm(m.to)) + ' з\'явиться' : bad(m) && m.to !== ALL && /^(e[358])?$/.test(m.st || '') ? '✓ передано · без підтвердження' : bad(m) ? '⚠ ' + (ERR[m.st] || (m.st && m.st !== 'q' ? 'помилка ' + m.st.slice(1) : 'не підтверджено')) : m.tr ? `🕓 спроба ${m.tr} з ${TRY}` : m.air === m.id ? '✓ передано, чекаю підтвердження' : '🕓 надсилаю';
  // ---------- сигнал словами ----------
  // Відстань точно з сигналу не видно: стіни й антена важать не менше. Тому лише приблизно і лише для вузла, чутого напряму.
  const LIMS = {5: -2.5, 6: -5, 7: -7.5, 8: -10, 9: -12.5, 10: -15, 11: -17.5, 12: -20}, SG = [['на межі', 'дуже далеко або за перешкодами', '#ff7a6b'], ['слабкий', 'далеко', '#F2A65A'], ['середній', 'не дуже далеко', '#F2C15A'], ['сильний', 'близько', '#3ddc84'], ['дуже сильний', 'зовсім поруч', '#3ddc84']];
  const sfNow = () => { try { return __rf.calc(__rf.of(X.cfg[6]), '').sf || 11; } catch (e) { return 11; } };
  /** 0…4 або null, коли даних немає. Запас рахуємо від межі, нижче якої радіо вже не розбирає. */
  function level(snr, rssi) { if (snr === undefined && !rssi) return null; if (rssi && rssi >= -60) return 4; const m = snr === undefined ? 99 : snr - (LIMS[sfNow()] || -17.5); return m < 4 ? 0 : m < 9 || rssi && rssi < -118 ? 1 : m < 16 || rssi && rssi < -95 ? 2 : 3; }
  /** Скільки паличок із 7: слово дає межі, а дБм уточнює всередині них. */
  const seven = (l, r) => [1, 2, r && r >= -105 ? 4 : 3, r && r >= -78 ? 6 : 5, 7][l];
  const bars = (l, r) => { const k = seven(l, r); return `<span role="img" aria-label="сигнал ${k} з 7" style="display:inline-flex;align-items:flex-end;gap:2px;height:15px;vertical-align:-2px">${[3, 5, 7, 9, 11, 13, 15].map((h, i) => `<i style="width:3px;height:${h}px;border-radius:1px;background:${i < k ? SG[l][2] : '#3A4A52'}"></i>`).join('')}</span>`; };
  const sigW = (l, far, r) => `<span style="color:${SG[l][2]}">${bars(l, r)} ${SG[l][0]}${far ? ' · ' + SG[l][1] : ''}</span>`;
  /** Те саме для сповіщення, без розмітки. */
  function sigN(m) { if (m.hop) return '🔁 через ретранслятор'; const l = level(m.snr, m.rssi); return l === null ? '' : `📶 ${seven(l, m.rssi)}/7 · ${SG[l][0]} · ${l ? SG[l][1] : 'дуже далеко'}${m.rssi ? ' · −' + Math.abs(m.rssi) + ' дБм' : ''}`; }
  const relay = h => `🔁 через ${h} ${h === 1 ? 'вузол' : h < 5 ? 'вузли' : 'вузлів'}: напряму не чути`;
  function sig(n, far) { const o = nodes[n] || {}; if (o.hops > 0) return relay(o.hops); const l = level(o.snr, o.rssi), t = o.sigT || o.heard; if (l === null || !t) return ''; return Date.now() - t > 9e5 ? `<span class="muted">сигнал був ${SG[l][0]} (${ago(t)})</span>` : sigW(l, far, o.rssi); }
  const dbm = o => o && o.rssi && !o.hops ? ' · −' + Math.abs(o.rssi) + ' дБм' : '';
  /** Рядок у шапці розмови: чий це сигнал, наскільки сильний і коли виміряний. */
  function sigLine(n) { const o = nodes[n] || {}, s = sig(n, 1), h = (nm(n) || 'ноди').slice(0, 16); return `<div class="msg1" style="padding:8px 14px;border-bottom:1px solid #22313A;font-size:14px;line-height:1.35">📡 ${s ? o.hops > 0 ? s : `сигнал «${esc(h)}»: ${s}${dbm(o)}${Date.now() - (o.sigT || o.heard) > 9e5 ? '' : ' · ' + ago(o.sigT || o.heard)}` : 'сигнал ноди ще не виміряно: натисніть 📶'}${X.grHas && X.grHas(n) ? ` <button class="chip" style="padding:4px 10px" onclick="meshX.openGr(${n})">📈</button>` : ''}${X.telTxt && X.telTxt(n) ? '<br>' + X.telTxt(n) : ''}</div>`; }
  X.dbm = dbm; X.level = level; X.sig = sig; X.sigW = sigW; X.relay = relay; X.pres = n => pres(n); X.ago = t => ago(t);
  // Meshtastic не має статусу «онлайн»: судимо з того, коли вузол востаннє було чути
  const mutes = n => { const o = nodes[n] || {}; return o.pf && o.pf > (o.heard || 0) && Date.now() - o.pf < 18e5; }, pres = n => { const t = (nodes[n] || {}).heard || 0, a = Date.now() - t; return mutes(n) ? 0 : a < 9e5 ? 2 : a < 72e5 ? 1 : 0; }, PC = ['#6b7a80', '#F2C15A', '#3ddc84'], dot = n => `<i class="mpr" style="background:${PC[pres(n)]}"></i>`, presTxt = n => { const p = pres(n), t = (nodes[n] || {}).heard; return chk && chk.n === +n && p !== 2 ? 'перевіряю…' : mutes(n) ? `<span style="color:#F2A65A">не відповідає</span>${t ? ' · чули ' + ago(t) : ''}` : p === 2 ? '<b style="color:#3ddc84">в мережі</b>' : t ? 'чули ' + ago(t) : 'ще не чути'; };
  const active = () => Object.keys(nodes).filter(n => +n !== my && pres(n) === 2).length;
  // Прихована плата мовчить, доки їй не напишуть. Тому, поки відкрито чати, тихо питаємо своїх: «ти тут?»
  let chk = null; const pol = {}, polOn = () => localStorage.meshPol !== '0';
  const peers = () => { const s = new Set(); try { Object.keys(JSON.parse(localStorage.meshMine || '{}')).forEach(n => s.add(+n)); } catch (e) {} for (const m of V().slice(-300)) if (!m.op) { const n = m.mine ? m.to : m.from; if (n !== ALL) s.add(n); for (const g of Object.keys(m.got || {})) s.add(+g); } s.delete(my); return [...s].filter(n => nodes[n] && Date.now() - (nodes[n].heard || 0) < 12096e5).sort((a, b) => (nodes[b].heard || 0) - (nodes[a].heard || 0)).slice(0, 8); };
  function told(ok) { const c = chk; if (!c) return; clearTimeout(c.w); chk = null; const p = pol[c.n]; if (ok) p.f = 0; else { p.f++; (nodes[c.n] = nodes[c.n] || {}).pf = Date.now(); save(); } upd(); }
  function poll() {
    if (chk || !on || !X.ready || !polOn() || document.hidden || !page() || sub !== 'chat' || q.length || ping && ping.id || due() || Date.now() - last < 3000 || !X.val || !X.val(6, 7)) return;
    const pr = !X.audit || !(X.audit() || [1]).length, t = Date.now(), pn = peers(), GAP = Math.max(X.every ? X.every() : 12e4, pn.length * 3e4), n = pn.find(n => { const p = pol[n] = pol[n] || {t: 0, f: 0}; return t - (nodes[n].heard || 0) > (p.now ? 5e3 : GAP) && t - p.t > (p.now ? 5e3 : [GAP, GAP, Math.max(GAP, 3e5), Math.max(GAP, 6e5)][Math.min(p.f, 3)]) && (pki(n) || pr && X.isClosed && X.isClosed(0)); }); if (!n) return;
    const id = newId(), k = pki(n), z = X.telReq ? X.telReq(n) : 0; pol[n].t = t; pol[n].now = 0; chk = {id, n, w: setTimeout(() => told(false), 45000)}; send(W().b(1, W().f32(2, n).b(4, (z ? W().v(1, 67).b(2, W().b(z, new Uint8Array(0)).out()).v(3, 1) : W().v(1, 256).s(2, 'ping')).out()).f32(6, id).v(10, 1).v(17, k ? 1 : 0).out()).out()); upd();
  }
  setInterval(poll, 3000);
  const pollNow = () => { for (const n of peers()) pol[n] = {t: 0, f: 0, now: 1}; poll(); };
  /** Чи плата вже з кимось листувалася закрито: тоді підказки «з'єднати дві плати» не потрібні. */
  X.linked = () => V().some(m => !m.op && (!isMe(m) || m.to !== ALL && m.st === 'ok' || m.got));
  let ping = null; const pong = r => { if (r === 0) return; clearTimeout(ping.t); ping = {n: ping.n, r, at: Date.now()}; upd(); };
  const doPing = n => { if (!on) return alert('Спершу підключіть вузол'); if (ping && ping.id) return; if (!may(n)) return; const id = newId(), k = pki(n); ping = {id, n, t: setTimeout(() => pong(-1), 60000)}; send(W().b(1, W().f32(2, n).v(3, k ? 0 : chSel).b(4, W().v(1, 256).s(2, 'ping').out()).f32(6, id).v(10, 1).v(17, k ? 1 : 0).out()).out()); upd(); };
  const hm = t => new Date(t).toLocaleTimeString('uk-UA', {hour: '2-digit', minute: '2-digit'}), day = t => { const d = new Date(t), n = new Date(), y = new Date(Date.now() - 864e5); return d.toDateString() === n.toDateString() ? 'Сьогодні' : d.toDateString() === y.toDateString() ? 'Учора' : d.toLocaleDateString('uk-UA', {day: 'numeric', month: 'long'}); };
  const hue = n => `hsl(${(n >>> 0) * 47 % 360} 55% 62%)`, ava = k => { const n = dmN(k), o = nodes[n] || {}, t = k[0] === 'c' ? '👥' : esc((o.short || hex(n).slice(-4)).slice(0, 4)); return `<span class="mav" style="background:${k[0] === 'c' ? '#22313A' : hue(n)}">${t}${n ? dot(n) : ''}</span>`; };
  const ago = t => { if (!t) return ''; const a = Math.round((Date.now() - t) / 60000); return a < 1 ? 'щойно' : a < 60 ? a + ' хв тому' : a < 1440 ? Math.round(a / 60) + ' год тому' : Math.round(a / 1440) + ' дн. тому'; };
  document.head.insertAdjacentHTML('beforeend', `<style>
.mpr{position:absolute;right:-1px;bottom:-1px;width:13px;height:13px;border-radius:8px;border:2px solid #0E1417}.mav{position:relative;flex:0 0 44px;width:44px;height:44px;border-radius:22px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;color:#0E1417}
.mtop{display:flex;gap:8px;align-items:center;padding:8px 16px}
.mbd{background:#5FD3B4;color:#0E1417;border-radius:10px;padding:1px 7px;font-size:12px;font-weight:700;margin-left:5px}
.mcv{position:absolute;inset:0;display:flex;flex-direction:column;background:#0E1417}
.mhd{display:flex;gap:10px;align-items:center;padding:6px 10px;border-bottom:1px solid #22313A;flex:none}.mhd button{background:none;border:0;color:#E6EEF0;font-size:24px;min-width:40px;height:44px}
.mls{flex:1;overflow-y:auto;padding:8px 12px;display:flex;flex-direction:column}
.mdy{align-self:center;background:#162026;color:#8FA3A9;border-radius:10px;padding:3px 10px;font-size:12px;margin:10px 0 4px}
.mbb{max-width:84%;padding:7px 11px 5px;border-radius:16px;margin-top:6px;background:#222a35;align-self:flex-start;border-bottom-left-radius:5px;overflow-wrap:anywhere;white-space:pre-wrap;font-size:16px;line-height:1.35;-webkit-user-select:none;user-select:none}
.mbb.i{background:#1f4d40;align-self:flex-end;border-radius:16px;border-bottom-right-radius:5px}.mbb.s{margin-top:2px}.mbb.sos{background:#5a1f22}
.mbb .m{display:block;text-align:right;font-size:11px;color:#9fb4b9;margin-top:2px;white-space:normal}.mbb .q{border-left:3px solid #5FD3B4;padding:2px 8px;margin-bottom:4px;font-size:13px;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mrx{display:inline-block;background:#0E1417;border-radius:10px;padding:1px 7px;margin:4px 4px 0 0;font-size:13px}
.min{display:flex;gap:6px;align-items:flex-end;padding:8px;border-top:1px solid #22313A;flex:none}.min textarea{flex:1;min-width:0;resize:none;max-height:120px;border-radius:20px;border:1px solid #2A3A40;background:#162026;color:#E6EEF0;font:inherit;font-size:16px;padding:10px 14px;line-height:1.3}.min button{flex:0 0 46px;height:46px;border-radius:23px;border:0;font-size:20px;background:#22313A;color:#E6EEF0}.min button.pri{background:#5FD3B4;color:#0E1417}
.msh{position:fixed;inset:0;background:#000a;z-index:60;display:flex;align-items:flex-end}.msh>div{background:#162026;width:100%;border-radius:18px 18px 0 0;padding:14px 16px 20px}
</style>`);
  let limS = 0, sk = null; function look() { const k = page() && sub === 'chat' && !away() ? conv : ''; if (k !== sk && can('meshSeen')) Android.meshSeen(sk = k); }
  function upd() { look(); badge(); if (page()) { if (X.tick) X.tick(sub); fill(); } }
  function badge() { const b = document.querySelector('nav [data-t="more:mesh"]'), n = unread(); if (n !== badge.n && window.Android && Android.meshUnread) Android.meshUnread(badge.n = n); if (!b) return; let e = b.querySelector('.mbd'); if (!n) { if (e) e.remove(); return; } if (!e) { e = document.createElement('span'); e.className = 'mbd'; b.appendChild(e); } if (e.textContent !== String(n)) e.textContent = n; }
  const closedCh = () => Object.keys(chans).filter(k => !X.isClosed || X.isClosed(+k));
  const linkify = t => esc(t).replace(/https?:\/\/[^\s<]+/g, u => `<a href="#" data-mlk="${u}" style="color:#7fd8ff">${u}</a>`).replace(/(-?\d{1,2}\.\d{4,})([,; ]+)(-?\d{1,3}\.\d{4,})/, (z, a, s, b) => `<a href="#" data-mgeo="${a},${b}" style="color:#7fd8ff">📍 ${a}, ${b}</a>`);
  const act = () => document.querySelectorAll('[data-mbl]').forEach(b => b.onclick = () => { dial(b.dataset.mbl); upd(); });
  function fill() {
    if (sub === 'chat') return conv ? fillConv() : fillList(); if (sub !== 'con') return; const st = document.getElementById('mst'); if (!st) return;
    st.innerHTML = on ? `🟢 Підключено (${esc(how)})${my ? ' · мій вузол <b>' + esc(nm(my)) + '</b> ' + hex(my) : ' · отримую налаштування…'}${fw ? ' · прошивка ' + esc(fw) : ''}` : off().slice(0, 2).map((x, i) => i ? `<div class="muted" style="margin-top:4px">${x}</div>` : x).join('');
    $('#mgo').textContent = on ? '⏹ Відключити' : lk ? '⏹ Скасувати' : '🔌 USB';
    const kn = known().filter(k => !found[k[0]]).map(k => [k[0], {n: k[1], r: null}]), fl = kn.concat(Object.entries(found)).sort((a, b) => b[1].r - a[1].r);
{ // рядки не перемальовуємо: оновлюється лише сигнал, тож список не бігає й дотик не губиться
      const l = on ? [] : stab('dev', fl, x => x[0]), e = $('#mfound'), k = l.map(([a, o]) => a + (o.n || '')).join('|'), d = ([a, o]) => o.r === null ? 'спарована з телефоном' : a + ' · ' + o.r + ' дБм';
      if (e.dvh !== k) { e.dvh = k; e.innerHTML = l.map(x => `<div class="freq"><div><b>${esc(x[1].n || 'Meshtastic')}</b><div class="muted" data-mdb="${x[0]}" style="font-size:12px;white-space:nowrap">${d(x)}</div></div><button class="chip" data-mbl="${x[0]}">Підключити</button></div>`).join(''); }
      else if (Date.now() - (e.dvt || 0) > 1500) { e.dvt = Date.now(); for (const x of l) { const q = e.querySelector(`[data-mdb="${x[0]}"]`); if (q && q.textContent !== d(x)) q.textContent = d(x); } }
    } act();
    if (X.devs) X.devs($('#mdv')); { const b = $('#mcl2'), t = b && X.cleanBox ? X.cleanBox() : ''; if (b && b.dvh !== t) { b.dvh = t; b.innerHTML = t; X.cleanBind(b); } }
    if (X.banner) $('#mpv').innerHTML = X.banner(); document.querySelectorAll('[data-pvf]').forEach(b => b.onclick = () => X.fixPriv());
    const nl = stab('nod', Object.entries(nodes).filter(([n]) => +n !== my).sort((a, b) => (b[1].heard || 0) - (a[1].heard || 0)), x => x[0]);
    $('#mnodes').innerHTML = nl.length ? nl.map(([n, o]) => {
      const d = o.lat ? dist(me, {lat: o.lat, lon: o.lon}) : null;
      return `<div class="freq"><div><span style="color:${PC[pres(n)]}">●</span> <b>${esc(nm(+n))}</b> <span class="muted">${esc(o.short || '')}</span><div class="muted" style="font-size:12px">${sig(n, 1) ? `<div style="font-size:14px">${sig(n, 1)}</div>` : ''}${ago(o.heard)}${o.snr !== undefined && !o.hops ? ' · SNR ' + (+o.snr).toFixed(1) + (o.rssi ? ' · ' + o.rssi + ' дБм' : '') : ''}${X.telTxt && X.telTxt(n) ? '<br>' + X.telTxt(n) + '<br>' : ''}${d !== null ? ' · ' + (d < 10 ? d.toFixed(1) : Math.round(d)) + ' км ' + dirName(az(me, {lat: o.lat, lon: o.lon})) : ''}</div></div><div style="display:flex;gap:6px"><button class="chip" data-mtr="${n}" title="Маршрут">🧭</button><button class="chip" data-mdm="${n}">✉</button><button class="chip" data-mrw="${n}" aria-label="Перейменувати">✏️</button><button class="chip" data-mrn="${n}" aria-label="Видалити вузол">🗑</button></div></div>`;
    }).join('') : '<div class="muted">Вузлів ще немає</div>';
    document.querySelectorAll('[data-mdm]').forEach(b => b.onclick = () => openConv('d' + b.dataset.mdm)); document.querySelectorAll('[data-mrw]').forEach(b => b.onclick = () => X.rename(b.dataset.mrw)); document.querySelectorAll('[data-mrn]').forEach(b => b.onclick = () => X.rmNode && X.rmNode(+b.dataset.mrn)); document.querySelectorAll('[data-mtr]').forEach(b => b.onclick = () => X.trace && X.trace(+b.dataset.mtr));
    $('#mlog').textContent = logTxt.slice(-1500);
  }
  // ---------- список чатів ----------
  function fillList() {
    const e = document.getElementById('mcl'); if (!e) return; if (on && X.ready && X.cfg[6] && can('meshLim')) { const z = LIMS[sfNow()]; if (z && z !== limS) Android.meshLim(limS = z); } const s2 = $('#mst2'); if (s2) s2.textContent = on ? X.ready ? `🟢 ${nm(my)}${X.rfNow && X.rfNow() ? ' · ' + X.rfNow() : ''} · інших у мережі ${active()} 🔄` : '🟡 Читаю налаштування плати…' : lk ? /^Шукаю пристрої/.test(lkm) ? '🔎 Шукаю плату…' : '🟡 Під\'єднуюсь…' : '⚪ Не підключено'; const keys = closedCh(); if (keys.length && !keys.includes(String(chSel))) chSel = +keys[0];
    const L = new Map(keys.map(k => ['c' + k, null])); for (const m of V()) { const k = keyOf(m); if (k[0] === 'c' && on && X.ready && !keys.includes(k.slice(1)) && !m.op) continue; L.set(k, m); }
    for (const [n] of stab('cht', Object.entries(nodes).filter(([n, o]) => +n !== my && (o.long || o.heard)).sort((a, b) => (b[1].heard || 0) - (a[1].heard || 0)).slice(0, 40), x => x[0])) if (!L.has('d' + n)) L.set('d' + n, null);
    const f = find.toLowerCase(), hits = f ? V().filter(m => m.txt.toLowerCase().includes(f)).slice(-40).reverse() : null;
    const row = (k, m, t) => `<button class="card" data-mk="${k}"${t ? ` data-mj="${t}"` : ''} style="padding:10px 12px">${ava(k)}<span style="flex:1;min-width:0"><span style="display:flex;justify-content:space-between;gap:8px"><b style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(title(k))}</b><span class="muted" style="flex:none">${m ? (day(m.t) === 'Сьогодні' ? hm(m.t) : day(m.t)) : ''}</span></span><span style="display:flex;justify-content:space-between;gap:8px"><span class="muted" style="font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${draft[k] && !t ? '<span style="color:#F2A65A">Чернетка:</span> ' + esc(draft[k]) : m ? (isMe(m) ? (bad(m) ? '⚠ ' : m.st === 'ok' ? m.to === ALL && !m.got ? '✓ ' : `<span style="color:${rdN(m) ? RD : '#5FD3B4'}">✓✓</span> ` : m.st === 'rl' ? '✓ ' : m.mine ? '🕓 ' : '') + 'Я: ' : k[0] === 'c' ? esc(nm(m.from)) + ': ' : '') + esc(m.txt) : 'Повідомлень ще немає'}</span>${!t && unread(k) ? `<span class="mbd">${unread(k)}</span>` : ''}</span>${!t && on && dmN(k) ? `<span class="muted" style="display:block;font-size:12px">${presTxt(dmN(k))}${pres(dmN(k)) === 2 && sig(dmN(k)) ? ' · ' + sig(dmN(k)) : ''}</span>` : ''}</span></button>`;
    const mute = can('noteOk') && !Android.noteOk();
    const h = (mute ? '<div class="box" style="margin:0 0 4px;border:1px solid #F2A65A"><b>🔕 Телефон не показує сповіщень</b><div class="muted" style="margin:4px 0 8px">Дозвольте їх, щоб бачити текст нових повідомлень.</div><button class="btn pri" id="mnk">🔔 Увімкнути сповіщення</button></div>' : '') + (on ? X.banner ? X.banner() : '' : `<div class="box" style="margin:0 0 4px"><b>${off()[0]}</b><div class="muted" style="margin:4px 0 8px">${off()[1]}</div>${off()[2] ? `<button class="btn pri" id="mcn">${esc(off()[2])}</button>` : ''}</div>${pick()}`) + (on && X.swNote ? X.swNote() : '') + (on && !hits && X.ask ? '<button class="btn pri" onclick="meshX.ask()">✍️ Написати: у групу чи особисто</button><button class="btn" onclick="meshX.tplSheet()">📝 Шаблони повідомлень</button>' : '') + (on && !hits && X.ownCard ? X.ownCard() : '') + (on && !hits && X.nearCard ? X.nearCard() : '') + (hits ? hits.map(m => row(keyOf(m), m, m.t)).join('') || '<div class="muted">Нічого не знайдено</div>' : [...L].sort((a, b) => (b[1] ? b[1].t : 0) - (a[1] ? a[1].t : 0)).map(([k, m]) => row(k, m)).join('') || (on ? '<div class="muted">Закритих каналів ще немає.</div>' : ''));
    if (h === seenHtml && e.innerHTML) return; seenHtml = h; e.innerHTML = h; bindPick(e); const nk = $('#mnk'); if (nk) nk.onclick = () => Android.noteOpen(); e.querySelectorAll('[data-mk]').forEach(b => b.onclick = () => openConv(b.dataset.mk, +b.dataset.mj)); e.querySelectorAll('[data-pvf]').forEach(b => b.onclick = () => X.fixPriv()); const c = $('#mcn'); if (c) c.onclick = () => { if (lk && can('meshAgain')) { rlog = []; autoT = Date.now(); return Android.meshAgain(); } const k = mine(); if (k) { dial(k[0]); upd(); } else X.go('con'); };
  }
  let jump = 0; function openConv(k, t) { conv = k; re = null; plus = false; jump = t || 0; if (k[0] === 'c') { chSel = +k.slice(1); localStorage.meshCh = chSel; } sub = localStorage.meshSub = 'chat'; tab = 'more'; msub = 'mesh'; render(); }
  X.openChat = openConv; X.redraw = X.refresh = () => upd();
  // ---------- розмова ----------
  function fillConv() {
    const e = document.getElementById('mls'); if (!e) return; const n = dmN(conv), o = nodes[n] || {}; let ch = false; if (!away()) for (const m of V()) if (m.u && keyOf(m) === conv) { delete m.u; ch = true; } if (ch) { save(); badge(); } if (!away()) markRead(V().filter(m => m.nr && keyOf(m) === conv));
    const pg = ping && ping.n === n ? ping.id ? ' · перевіряю…' : Date.now() - ping.at < 6e4 ? ping.r === 1 ? ' · ✓ відповів' : ' · ✗ не відповів' : '' : '';
    const dt = document.querySelector('.mhd .mpr'); if (dt && n) dt.style.background = PC[pres(n)];
    $('#mhs').innerHTML = (on ? '' : (lk ? '🟡 під\'єднуюсь · ' : '⚪ мій вузол не підключено · ')) + (n ? `${presTxt(n)}${pg} · ${o.pk ? '🔐 особисте' : X.isClosed && X.isClosed(chSel) ? '⚠ без особистого ключа: прочитає й група' : '🔑 ще немає ключа'}` : isOp(conv) ? '🔓 відкритий: лише читання' : `🔒 закритий · інших у мережі ${active()}`);
    { const g = $('#mhg'), t = n ? sigLine(n) : ''; if (g && g.dvh !== t) { g.dvh = t; g.innerHTML = t; } }
    const hb = $('#mht'), lm = V().filter(m => m.mine && keyOf(m) === conv).pop(); if (hb) { const t = !on || !X.ready ? '' : !X.val(6, 7) ? '📡 На платі не вибрано частоту, тому вона мовчить.' : isOp(conv) ? '🔓 Це відкритий канал: його читає будь-хто, тому писати сюди застосунок не дає. Відповісти особисто можна дотиком до повідомлення, а для спільного чату створіть закриту групу.' : lm && bad(lm) && n ? `Плата «${esc(nm(n))}» не відповіла. Вона ввімкнена, з антеною й на тій самій частоті? Після зміни групи обидві плати мають бути в одній групі.` : ''; if (hb.dataset.t !== t) { hb.dataset.t = t; hb.innerHTML = t ? `<div class="box" style="margin:0 8px 6px;font-size:14px">${t}<button class="chip" style="margin-top:6px;display:block">🚀 Налаштувати плати</button></div>` : ''; const z = hb.querySelector('button'); if (z) z.onclick = () => { conv = ''; X.go('qs'); }; } }
    const L = V().filter(m => keyOf(m) === conv), cut = Math.max(0, L.length - 300); let pd = '', pf = null, pt = 0;
    const h = L.slice(jump ? 0 : cut).map(m => {
      const i = isMe(m), d = day(m.t), nd = d !== pd, same = !nd && pf === (i ? 0 : m.from) && m.t - pt < 3e5; pd = d; pf = i ? 0 : m.from; pt = m.t; const r = m.re && V().find(x => x.id === m.re), rx = Object.entries(m.rx || {}).filter(x => x[1]);
      return (nd ? `<div class="mdy">${d}</div>` : '') + `<div class="mbb${i ? ' i' : ''}${same ? ' s' : ''}${/🆘|\bSOS\b/.test(m.txt) ? ' sos' : ''}" data-mi="${msgs.indexOf(m)}" data-mt="${m.t}">${!i && !same && !n ? `<b style="display:block;font-size:13px;color:${hue(m.from)}">${esc(nm(m.from))}</b>` : ''}${m.re ? `<div class="q">${r ? esc((isMe(r) ? 'Я' : nm(r.from)) + ': ' + r.txt) : 'повідомлення не збереглося'}</div>` : ''}${linkify(m.txt)}<span class="m"${bad(m) ? ' style="color:#F2A65A"' : ''}>${m.op ? '🔓 ' : ''}${i ? hm(m.t) + ' ' + stTxt(m) : 'прийнято ' + (day(m.t) === 'Сьогодні' ? '' : new Date(m.t).toLocaleDateString('uk-UA', {day: '2-digit', month: '2-digit'}) + ', ') + hm(m.t) + (m.hop ? `<br>🔁 через ${m.hop} ${m.hop === 1 ? 'вузол' : m.hop < 5 ? 'вузли' : 'вузлів'}` : level(m.snr, m.rssi) === null ? '' : '<br>' + sigW(level(m.snr, m.rssi), 1, m.rssi) + (m.rssi ? ' · −' + Math.abs(m.rssi) + ' дБм' : ''))}</span>${rx.length ? `<div>${rx.map(([w, x]) => `<span class="mrx">${esc(x)}${n ? '' : ' ' + esc((+w === my ? 'я' : (nodes[w] || {}).short || hex(+w).slice(-4)))}</span>`).join('')}</div>` : ''}</div>`;
    }).join('') || `<div class="muted" style="margin:auto;text-align:center">${n ? 'Напишіть першими' : 'Тут пишуть усі, хто має ключ цього каналу'}</div>`;
    if (h === seenHtml && shown === conv) return; const fresh = shown !== conv, end = fresh || e.scrollHeight - e.scrollTop - e.clientHeight < 80; seenHtml = h; shown = conv; e.innerHTML = h;
    e.querySelectorAll('[data-mlk]').forEach(a => a.onclick = v => { v.preventDefault(); v.stopPropagation(); if (window.Android && Android.openUrl && a.dataset.mlk.startsWith('https://')) Android.openUrl(a.dataset.mlk); }); e.querySelectorAll('[data-mgeo]').forEach(a => a.onclick = v => { v.preventDefault(); v.stopPropagation(); const c = a.dataset.mgeo.split(',').map(Number); if (Math.abs(c[0]) > 90 || Math.abs(c[1]) > 180) return; X.go('map'); if (X.map) { X.map.setView(c, 14); L_pin(c); } });
    e.querySelectorAll('[data-mi]').forEach(b => b.onclick = () => sheet(msgs[+b.dataset.mi])); const nb = $('#mnw');
    if (jump) { const x = e.querySelector(`[data-mt="${jump}"]`); if (x) { x.scrollIntoView({block: 'center'}); x.style.outline = '2px solid #5FD3B4'; } if (!fresh) jump = 0; } else if (end) { e.scrollTop = e.scrollHeight; nb.style.display = 'none'; } else if (ch) nb.style.display = '';
  }
  const L_pin = c => window.L.marker(c).addTo(X.map).bindPopup('Місце з повідомлення').openPopup();
  function sheet(m) {
    if (!m) return; const s = document.createElement('div'); s.className = 'msh'; const mine = isMe(m), can = on && m.id && X.isClosed;
    const G = m.got || {}, no = mine && m.to === ALL && m.cf ? mem(m.ch).filter(n => !G[n]) : [];
    const way = !mine ? '' : `<div class="box" id="mway" style="margin:0 0 10px"><div>✓ Надіслано <span class="muted">${hm(m.t)}</span></div>${m.to === ALL ? '' : `<div>${m.st === 'ok' ? `<span style="color:#5FD3B4">✓✓</span> Доставлено на плату <span class="muted">${m.okT ? hm(m.okT) : ''}</span>` : bad(m) ? '<span class="muted">○ Підтвердження не надійшло. Лист міг дійти: якщо плати в різних групах, листи проходять, а підтвердження ні. Зберіть обидві в одну групу: «🚀 Старт» → «Друга плата, та сама група».</span>' : '<span class="muted">○ Ще не доставлено</span>'}</div>`}${rdN(m) ? Object.entries(m.rb).map(([n, t]) => `<div><span style="color:${RD}">✓✓</span> ${m.to === ALL ? 'Прочитано: ' + esc(nm(+n)) : 'Прочитано'} <span class="muted">${hm(t)}</span></div>`).join('') : '<div class="muted">○ Позначки «прочитано» ще немає. Її надсилає лише застосунок «Репітери» 10.3 або новіший.</div>'}</div>`;
    s.innerHTML = `<div style="max-height:85vh;overflow-y:auto">${way}${mine && m.cf ? `<div class="box" style="margin:0 0 10px"><b>${Object.keys(G).length ? '✓✓ Дійшло до вузлів' : 'Підтверджень ще немає'}</b>${Object.entries(G).map(([n, t]) => `<div>✓ ${esc(nm(+n))} <span class="muted">${hm(t)}</span></div>`).join('')}${no.length ? `<div class="muted" style="margin-top:6px">Не підтвердили: ${no.map(n => esc(nm(n))).join(', ')}</div>` : ''}</div>` : ''}${no.length && on ? `<button class="btn pri" data-a="mis" style="margin-bottom:8px">↻ Надіслати їм особисто (${no.length})</button>` : ''}${can ? `<div style="display:flex;justify-content:space-between;margin-bottom:10px">${['👍', '❤️', '😂', '👌', '❓', '🙏'].map(x => `<button class="chip" style="font-size:22px;height:46px;padding:0 11px" data-e="${x}">${x}</button>`).join('')}</div>` : ''}${m.id ? '<button class="btn" data-a="re" style="margin-bottom:8px">↩ Відповісти</button>' : ''}<button class="btn" data-a="fw" style="margin-bottom:8px">↪ Переслати: у групу чи чат</button><button class="btn" data-a="cp" style="margin-bottom:8px">📋 Копіювати</button>${bad(m) ? '<button class="btn pri" data-a="rs" style="margin-bottom:8px">↻ Надіслати ще раз</button>' : ''}${!mine && keyOf(m)[0] === 'c' ? '<button class="btn" data-a="dm" style="margin-bottom:8px">✉ Написати особисто</button>' : ''}<button class="btn" data-a="rm">🗑 Видалити в себе</button><p class="muted" style="margin:10px 0 0">${new Date(m.t).toLocaleString('uk')}${mine ? ' · ' + stTxt(m) : (m.hop ? '' : level(m.snr, m.rssi) !== null ? ' · сигнал ' + sigW(level(m.snr, m.rssi), 1, m.rssi) : '') + (m.snr !== undefined ? ' · SNR ' + (+m.snr).toFixed(1) + ' дБ' : '') + (m.rssi ? ' · ' + m.rssi + ' дБм' : '') + (m.hop !== undefined ? m.hop ? ' · стрибків: ' + m.hop : ' · напряму' : '')}</p></div>`;
    s.onclick = v => { const b = v.target.closest('button'); if (!b && v.target !== s) return; s.remove(); if (!b) return; const a = b.dataset.a;
      if (b.dataset.e) { const T = conv[0] === 'c' ? ALL : dmN(conv); if (!may(T)) return; const x = b.dataset.e; m.rx = {...m.rx, [my]: x}; q.push({m: {to: T, ch: pki(T) ? 0 : chSel, pki: pki(T), txt: x, re: m.id, id: newId()}, react: 1}); save(); pump(); upd(); }
      else if (a === 'fw') X.ask(m.txt, 1); else if (a === 're') { re = m.id; reBar(); $('#mtx').focus(); } else if (a === 'cp') { if (window.Android && Android.copy) Android.copy(m.txt); else { const t = document.createElement('textarea'); t.value = m.txt; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); } }
      else if (a === 'rs') { if (!on) return alert('Спершу підключіть вузол'); if (sendText(m.txt, m.to, false, m.re)) { msgs.splice(msgs.indexOf(m), 1); save(); upd(); } } else if (a === 'dm') openConv('d' + m.from); else if (a === 'mis') { for (const n of no.slice(0, 8)) if (sendText(m.txt, n) === false) break; } else if (a === 'rm') { msgs.splice(msgs.indexOf(m), 1); save(); upd(); } };
    document.body.appendChild(s);
  }
  X.closeSheet = () => { const s = document.querySelector('.msh'); if (s) s.remove(); return !!s; };
  function reBar() { const b = $('#mrb'), m = re && V().find(x => x.id === re); if (!b) return; b.innerHTML = m ? `<div style="display:flex;align-items:center;gap:8px;padding:6px 12px;border-top:1px solid #22313A"><span style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" class="muted">↩ ${esc((isMe(m) ? 'Я' : nm(m.from)) + ': ' + m.txt)}</span><button class="chip" id="mrc">✕</button></div>` : ''; if (m) $('#mrc').onclick = () => { re = null; reBar(); }; }
  function renderConv(m) {
    const n = dmN(conv); shown = ''; m.innerHTML = `<div class="mcv"><div class="mhd"><button id="mbk" aria-label="Назад">‹</button>${ava(conv)}<div style="flex:1;min-width:0"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(title(conv))}</b><div class="muted" id="mhs"></div></div>${n ? '<button id="mrw" aria-label="Перейменувати" style="font-size:18px">✏️</button><button id="mpi" aria-label="Перевірити зв\'язок" style="font-size:18px">📶</button>' : ''}<button id="mcx" aria-label="Очистити" style="font-size:18px">🗑</button></div><div id="mhg"></div><div class="mls" id="mls"></div><button class="chip on" id="mnw" style="display:none;align-self:center;flex:none;margin:4px">↓ Нові повідомлення</button><div id="mht"></div><div id="mrb"></div>
      <div id="mpl" style="display:${plus ? 'block' : 'none'};border-top:1px solid #22313A;padding-top:6px"><div class="chips">${X.tpl().map(x => `<button class="chip" data-mq="${esc(x)}">${esc(x)}</button>`).join('')}<button class="chip" id="mtp">📝 Шаблони…</button><button class="chip" id="mlo">${X.locLock && X.locLock() ? '🔒' : '📍'} Моє місце</button></div><label style="display:flex;gap:10px;align-items:center;margin:0;padding:0 16px 8px"><input type="checkbox" id="mcf" style="width:22px;height:22px;flex:0 0 auto" ${cf() ? 'checked' : ''}> <span>Підтвердження доставки${n ? ': повторювати до 3 разів' : ': хто отримав'}${n || active() <= 15 ? '' : ' (зараз вимкнено: у мережі понад 15 вузлів)'}</span></label>${n ? `<label style="display:flex;gap:10px;align-items:center;margin:0;padding:0 16px 8px"><input type="checkbox" id="mwt" style="width:22px;height:22px;flex:0 0 auto" ${wtOn() ? 'checked' : ''}> <span>Не дійшло — надіслати, щойно вузол з'явиться (чекати до 2 діб)</span></label>` : ''}${n ? '' : '<div style="padding:0 16px 8px"><button class="btn red" id="msos">🆘 SOS з координатами у закритий канал</button></div>'}</div>
      <div class="muted" id="mcnt" style="padding:0 16px;text-align:right"></div><div class="min"><button id="mpb" aria-label="Швидкі відповіді">＋</button><textarea id="mtx" rows="1" placeholder="Повідомлення"></textarea><button class="pri" id="msend" aria-label="Надіслати">➤</button></div></div>`;
    if (n) $('#mrw').onclick = () => X.rename(n);
    if (n && on && X.ready && !pki(n)) exch(n);
    const t = $('#mtx'); t.value = draft[conv] || ''; const size = () => { t.style.height = 'auto'; t.style.height = Math.min(120, t.scrollHeight + 2) + 'px'; const p = split(t.value.trim()), b = bytes(t.value.trim()); $('#mcnt').textContent = p.length > 1 ? `буде ${p.length} повідомлення поспіль` : b > 140 ? `ще ${LIM - b} байт (літера українською — 2)` : ''; };
    t.oninput = () => { draft[conv] = t.value; size(); }; size();
    const go = (x, r) => { if (!on) { wake(); if (!on) { alert(off()[0] + '\n\n' + off()[1].replace(/<br>/g, '\n') + '\n\nТекст збережено.'); return false; } } const p = split(x); if (p.length > 5) { alert('Задовге: скоротіть текст.'); return false; } for (let i = 0; i < p.length; i++) if (!sendText(p[i], n || ALL, false, i ? 0 : r)) return false; $('#mls').scrollTop = 1e7; return true; };
    $('#msend').onclick = () => { const x = t.value.trim(); if (x && go(x, re)) { t.value = ''; delete draft[conv]; re = null; reBar(); size(); } };
    $('#mbk').onclick = () => { conv = ''; render(); }; $('#mpb').onclick = () => { plus = !plus; $('#mpl').style.display = plus ? 'block' : 'none'; }; m.querySelectorAll('[data-mq]').forEach(b => b.onclick = () => go(X.tplFill(b.dataset.mq))); $('#mtp').onclick = () => X.tplSheet(conv);
    $('#mlo').onclick = () => { if (X.locLock && X.locLock()) return alert('🔒 Місце закрито: застосунок нікуди його не передає.\n\nВідкрити можна на вкладці «Вузол» → «Приватність».'); if (confirm(`Надіслати своє місце ${n ? 'вузлу «' + nm(n) + '»' + ((nodes[n] || {}).pk ? '' : ' (прочитає й група)') : 'всім у каналі «' + title(conv) + '»'}?\n${me.lat.toFixed(5)}, ${me.lon.toFixed(5)}${me.approx ? '\n\n⚠ Це приблизне місце, GPS вимкнено.' : ''}`)) go(`📍 ${me.lat.toFixed(5)}, ${me.lon.toFixed(5)}${me.approx ? ' (приблизно)' : ''}`); };
    { const b = $('#mwt'); if (b) b.onchange = e => { localStorage.meshWait = e.target.checked ? '1' : '0'; upd(); }; } $('#mcf').onchange = e => { localStorage.meshCf = e.target.checked ? '1' : '0'; upd(); };
    if ($('#msos')) { $('#msos').onclick = () => X.sos && X.sos(); if (X.sosBtn) X.sosBtn(); } $('#mnw').onclick = () => { $('#mls').scrollTop = 1e7; $('#mnw').style.display = 'none'; }; $('#mls').onscroll = () => { const l = $('#mls'); if (l.scrollHeight - l.scrollTop - l.clientHeight < 40) $('#mnw').style.display = 'none'; };
    if ($('#mpi')) $('#mpi').onclick = () => doPing(n); $('#mcx').onclick = () => { if (confirm(`Видалити листування «${title(conv)}» у цьому телефоні?`)) { msgs = msgs.filter(x => !vis(x) || keyOf(x) !== conv); save(); upd(); } }; reBar(); fill();
  }
  const subs = () => `<div class="chips">${[['chat', '💬 Чати'], ['con', '🔌 Зв\'язок і вузли'], ['qs', '🚀 Старт'], ['how', '🤝 Як з\'єднати дві плати'], ['rf', '📡 Частоти'], ['map', '🗺 Карта'], ['rng', '📶 Дальність'], ['ant', '📐 Антена'], ['wr', '🔧 Датчики'], ['wt', '👁 Свої'], ['gr', '📈 Графіки'], ['set', '⚙️ Вузол'], ['fw', '⚡ Прошивка']].map(([k, n]) => `<button class="chip ${k === sub ? 'on' : ''}" data-msb="${k}">${n}</button>`).join('')}</div>`;
  const bindSubs = m => m.querySelectorAll('[data-msb]').forEach(b => b.onclick = () => { sub = b.dataset.msb; localStorage.meshSub = sub; render(); });
  /** Лише домашня мережа: 10.x, 172.16–31.x, 192.168.x, 169.254.x, *.local. */
  const lan = a => { const h = a.replace(/^https?:\/\//, '').replace(/[/:].*$/, '').toLowerCase(), p = h.split('.').map(Number); return /^[a-z0-9-]+\.local$/.test(h) || /^\d+(\.\d+){3}$/.test(h) && p.every(x => x < 256) && (p[0] === 10 || p[0] === 192 && p[1] === 168 || p[0] === 172 && p[1] > 15 && p[1] < 32 || p[0] === 169 && p[1] === 254); };
  X.stab = stab; X.hunt = () => { conv = ''; X.go('chat'); hunt(); window.scrollTo(0, 0); }; X.linkUp = () => on && !cutL; X.title = title; X.dial = dial;
  /** Надіслати в чат k: «c0» — група, «d…» — особисто. */
  X.sendTo = (k, x) => { if (!on || !X.ready) { alert('Спершу підключіть плату.'); return false; } const p = split(x); if (p.length > 5) { alert('Задовге: скоротіть текст.'); return false; } if (k[0] === 'c') { chSel = +k.slice(1); localStorage.meshCh = chSel; } for (const t of p) if (!sendText(t, k[0] === 'c' ? ALL : dmN(k), false)) return false; return true; };
  /** Стерти листи, для яких f(m) істинна. gone і keep: видалений канал і номери тих, що лишились, — вони зсуваються. */
  X.wipeMsgs = (f, gone, keep) => { const mineCh = m => m.to === ALL && (m.me === undefined || m.me === my); if (keep) { msgs = msgs.filter(m => !(mineCh(m) && f(m)) || keep.includes(m.ch)); for (const m of msgs) if (mineCh(m)) m.ch = keep.indexOf(m.ch); chSel = 0; localStorage.meshCh = 0; q = q.filter(x => x.m && x.m.to !== ALL); } else { msgs = msgs.filter(m => !f(m)); q = []; } conv = ''; re = null; save(); upd(); };
  X.lan = lan; X.setUser = (n, u) => { user(n, rd(u)); save(); upd(); };
  X.known = known; X.alias = X0.alias; X.dropNode = n => { delete nodes[n]; save(); upd(); };
  X.isUp = a => on && /^Bluetooth/.test(how) && a === trying;
  X.undial = a => { byHand = true; if (a === trying) { trying = ''; lk = 0; } delete found[a]; };
  /** ПК: плату вибрано у вікні браузера. */
  X.picked = a => { trying = a; localStorage.meshNot = (localStorage.meshNot || '').replace(a + ' ', ''); byHand = false; other = false; lk = 1; autoT = Date.now(); lkm = 'Під\'єднуюсь до плати…'; upd(); };
  X.drop = () => { byHand = true; lk = 0; if (window.Android && Android.meshStop) Android.meshStop(); found = {}; upd(); };
  function renderMesh(m) {
    wake(); look();
    seenHtml = '';
    if (sub === 'map' && X.renderMap) { m.innerHTML = moreTabs() + subs(); bindSubs(m); X.renderMap(m); return; }
    for (const [k, f] of [['qs', X.renderQs], ['how', X.renderHow], ['rf', X.renderRf], ['ant', X.renderAnt], ['wr', X.renderWr], ['rng', X.renderRng], ['gr', X.renderGr], ['wt', X.renderWt]]) if (sub === k && f) { m.innerHTML = moreTabs() + subs(); bindSubs(m); f(m); return; }
    if (sub === 'fw' && X.renderFw) { m.innerHTML = moreTabs() + subs(); bindSubs(m); X.renderFw(m); return; }
    if (sub === 'set' && X.renderSet) { m.innerHTML = moreTabs() + subs(); bindSubs(m); X.renderSet(m); return; }
    if (sub !== 'con') {
      sub = 'chat'; if (conv) return renderConv(m); m.innerHTML = `<div class="mtop"><div style="flex:1;min-width:0"><b style="font-size:20px">Чати</b><div class="muted" id="mst2" role="button" style="font-size:13px"></div></div><button class="chip" id="msr" aria-label="Пошук">🔍</button><button class="chip${more ? ' on' : ''}" id="mmo">⚙ Плата</button></div><div id="mmb" style="display:${more ? 'block' : 'none'}">${moreTabs() + subs()}</div>` + `<div class="form" id="mfb" style="padding-top:0;padding-bottom:8px;display:${find ? 'block' : 'none'}"><input id="mfd" placeholder="🔍 Пошук у повідомленнях" value="${esc(find)}"></div><div class="list" id="mcl"></div>`;
      $('#mst2').onclick = () => { if (on && X.ready) { pollNow(); if (X.tell) X.tell(polOn() ? '📶 Перевіряю, хто в мережі…' : 'Перевірку вимкнено: ⚙ Плата → 🔌 Зв\'язок і вузли.'); } };
      $('#mmo').onclick = () => { more = !more; render(); }; $('#msr').onclick = () => { const b = $('#mfb'); b.style.display = b.style.display === 'none' ? 'block' : 'none'; if (b.style.display === 'block') $('#mfd').focus(); };
      bindSubs(m); $('#mfd').oninput = e => { find = e.target.value.trim(); fillList(); }; return fill();
    }
    m.innerHTML = moreTabs() + subs() + `<div class="form">
      <div class="box" id="mst" style="margin:10px 0;min-height:92px;box-sizing:border-box"></div>
      <div class="row" style="padding-left:0;padding-right:0"><button class="btn pri" id="mgo"></button><button class="btn" id="mbt">📶 Bluetooth</button></div>
      <div class="row" style="padding-left:0;padding-right:0"><input id="mip" placeholder="IP вузла для Wi-Fi, напр. 192.168.1.50" value="${esc(localStorage.meshIp || '')}" style="flex:1;min-width:0;width:auto"><button class="btn" id="mwf" style="flex:0 0 auto;width:auto;padding:0 18px">🌐 Wi-Fi</button></div>
      <div id="mfound"></div><div id="mdv"></div><div id="mpv"></div>
      <div class="muted">🔌 USB-кабель через OTG. 📶 Bluetooth: введіть 6 цифр з екрана плати, щоразу вони нові. Без екрана: 123456. 🌐 Wi-Fi: лише домашня мережа. Застосунок сам Wi-Fi на платі не вмикає: так вона не має виходу в інтернет.</div>
      <label style="display:flex;gap:10px;align-items:center;margin:10px 0"><input type="checkbox" style="width:22px;height:22px;flex:0 0 auto" id="mbg" ${!window.Android || !Android.meshBg || Android.meshBg() ? 'checked' : ''}> Тримати зв'язок і сповіщати, коли застосунок згорнуто</label>
      <label style="display:flex;gap:10px;align-items:center;margin:10px 0"><input type="checkbox" style="width:22px;height:22px;flex:0 0 auto" id="mrd" ${rdOn() ? 'checked' : ''}> Показувати співрозмовнику, що я прочитав</label>
      <label style="display:flex;gap:10px;align-items:center;margin:10px 0"><input type="checkbox" style="width:22px;height:22px;flex:0 0 auto" id="mpo" ${polOn() ? 'checked' : ''}> Перевіряти, хто в мережі, поки відкрито чати</label>
      <button class="btn" onclick="meshX.telSet()">⏱ Час оновлення й датчики</button>
      <h3 style="margin:14px 0 4px">Вузли мережі</h3><div id="mnodes" class="list"></div><div id="mcl2"></div>
      <details style="margin-top:8px"><summary class="muted">Журнал пристрою</summary><pre id="mlog" class="mono" style="font-size:11px;white-space:pre-wrap;max-height:200px;overflow:auto"></pre></details>
      <div class="box mono" id="rlog" style="font-size:13px;white-space:pre-wrap">${esc(rlog.join('\n'))}</div></div>`;
    const ok = () => (window.Android && Android.meshStart) || (alert('Працює лише в застосунку на телефоні'), false);
    $('#mgo').onclick = () => { if (!ok()) return; if (on || lk) { byHand = true; lk = 0; Android.meshStop(); upd(); } else { rlog = []; Android.meshStart(); } };
    $('#mbt').onclick = () => { if (!ok()) return; if (on || lk) Android.meshStop(); byHand = 1; autoT = Date.now(); lk = 0; found = {}; rlog = []; Android.meshScan(); };
    $('#mwf').onclick = () => { if (!ok()) return; const ip = $('#mip').value.trim(); if (!ip) return alert('Вкажіть IP-адресу вузла'); if (!lan(ip)) return alert('🔒 Можна лише адресу з вашої домашньої мережі, напр. 192.168.1.50. Підключення до плати через інтернет заборонено.'); localStorage.meshIp = ip; if (on || lk) Android.meshStop(); byHand = true; trying = ''; rlog = []; Android.meshWifi(ip); };
    $('#mpo').onchange = e => { localStorage.meshPol = e.target.checked ? '1' : '0'; };
    $('#mrd').onchange = e => { localStorage.meshRd = e.target.checked ? '1' : '0'; };
    bindSubs(m); $('#mbg').onchange = e => { if (window.Android && Android.meshSetBg) Android.meshSetBg(e.target.checked); };
    fill();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (page()) wake(); upd(); } });
  const g = MENU.find(x => x[0] === 'Ефір'); if (g) g[1].push(['mesh', '🕸', 'Meshtastic']);
  if (typeof DESC === 'object') DESC.mesh = 'листування та вузли через пристрій Meshtastic';
  window.addEventListener('DOMContentLoaded', () => {
    const _rm = renderMore;
    setInterval(() => { if (page() && sub === 'chat') fill(); }, 30000);
    const gb = goBack; goBack = function () { if (X.closeSheet()) return true; if (page() && sub === 'chat' && conv && !detail) { conv = ''; render(); return true; } return gb(); };
    setTimeout(badge, 0);
    renderMore = function (m) { if (msub === 'mesh') { $('#title').textContent = 'Meshtastic'; return renderMesh(m); } _rm(m); };
  });
  X.link = (a, b, snr) => { X.links[a + '-' + b] = {a, b, snr, t: Date.now()}; localStorage.meshLinks = JSON.stringify(X.links); };
  Object.assign(X, {fw: () => fw, newId, closedCh: () => closedCh(), rd, W, g1, str, flt, i32, hex, nm, nodes, chans, send, sendText, upd, ch0: () => chSel, isOpenPage: () => tab === 'more' && msub === 'mesh', my: () => my, on: () => on, how: () => how, go: k => { sub = k; if (k === 'chat') conv = ''; localStorage.meshSub = k; render(); }, reload: () => send(W().v(3, (Math.random() * 0xfffffff) | 1).out())});
  window.meshX = X;
  window.openMesh = k => { if (k && /^[cd]\d+$/.test(k)) return openConv(k); tab = 'more'; msub = 'mesh'; detail = null; const u = V().filter(m => m.u).pop(); if (u) { sub = localStorage.meshSub = 'chat'; conv = keyOf(u); if (conv[0] === 'c') chSel = +conv.slice(1); } render(); };
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => { if (window.Android && Android.meshReady) Android.meshReady(); const hk = /^#mesh(?:=([cd]\d+))?$/.exec(location.hash); if (hk) openMesh(hk[1]); if (window.PC) for (const e of ['focus', 'blur']) addEventListener(e, () => { look(); if (page()) upd(); }); }, 300));
  window.__mesh = {rd, W, nodes, msgs: () => msgs, chans};
  if (typeof CHANGES === 'object') CHANGES['6.1'] = ['Ефір → 🕸 Meshtastic: підключення пристрою по USB, Bluetooth або Wi-Fi, листування в каналах і особисто, список вузлів із зарядом і відстанню', 'Запис каналів дозволено на будь-якій прошивці (для незнайомої — попередження і резервна копія перед записом)'];
})();
