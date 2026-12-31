// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Meshtastic: хто поблизу онлайн, разом із чужими вузлами
(function () {
  const X = window.meshX, {rd, W, g1, str, flt, i32, patch, hex, nodes} = X, L = localStorage, now = () => Date.now(), e4 = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  const near = {}, FRESH = 9e5;

  // Ім'я чужого вузла загальної мережі зашифровано ключем, який однаковий у всіх і надрукований у прошивці.
  // Розкриваємо ним лише картку вузла (порт 4). Чужих листів не читаємо.
  const KEY = [0xd4, 0xf1, 0xbb, 0x3a, 0x20, 0x29, 0x07, 0x59, 0xf0, 0xbc, 0xff, 0xab, 0xcf, 0x4e, 0x69, 0x01], SB = new Uint8Array(256), xt = a => (a << 1 ^ (a & 128 ? 0x11b : 0)) & 255;
  { let p = 1, q = 1; do { p = p ^ xt(p); q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255; if (q & 128) q ^= 9; const r = n => (q << n | q >> 8 - n) & 255; SB[p] = q ^ r(1) ^ r(2) ^ r(3) ^ r(4) ^ 0x63; } while (p !== 1); SB[0] = 0x63; }
  function expand(k) { const w = [...k]; for (let i = 16, c = 1; i < 176; i += 4) { let t = w.slice(i - 4, i); if (i % 16 === 0) { t = [SB[t[1]] ^ c, SB[t[2]], SB[t[3]], SB[t[0]]]; c = xt(c); } for (let j = 0; j < 4; j++) w.push(w[i - 16 + j] ^ t[j]); } return w; }
  function block(w, b) {
    let s = b.map((x, i) => x ^ w[i]); for (let r = 1; r <= 10; r++) { const t = s.map((_, i) => SB[s[(i + 4 * (i % 4)) % 16]]); if (r < 10) for (let c = 0; c < 16; c += 4) { const a = t.slice(c, c + 4), m = a[0] ^ a[1] ^ a[2] ^ a[3]; for (let j = 0; j < 4; j++) t[c + j] = a[j] ^ m ^ xt(a[j] ^ a[(j + 1) % 4]); } s = t.map((x, i) => x ^ w[r * 16 + i]); }
    return s;
  }
  function ctr(key, id, from, u) { const w = expand(key), o = new Uint8Array(u.length), le = n => [n & 255, n >>> 8 & 255, n >>> 16 & 255, n >>> 24]; for (let i = 0, c = 0; i < u.length; i += 16, c++) { const k = block(w, [...le(id), 0, 0, 0, 0, ...le(from), c >>> 24, c >>> 16 & 255, c >>> 8 & 255, c & 255]); for (let j = 0; j < 16 && i + j < u.length; j++) o[i + j] = u[i + j] ^ k[j]; } return o; }
  X.ctr = ctr;

  X.onEnc = p => {
    const from = g1(p, 1) >>> 0; if (!from || from === X.my() || g1(p, 14)) return; const o = near[from] = near[from] || {}; o.t = now(); o.hops = p[15] ? Math.max(0, g1(p, 15) - (g1(p, 9) || 0)) : 0;
    if (!o.hops) { if (p[8]) o.snr = flt(g1(p, 8)); if (p[12]) o.rssi = i32(g1(p, 12)); }
    if ((g1(p, 2) >>> 0) === 0xffffffff && !o.n) try { const d = rd(ctr(KEY, g1(p, 6) >>> 0, from, g1(p, 5))); if (g1(d, 1) === 4) { const u = rd(g1(d, 2)); if (str(g1(u, 1)) === hex(from)) o.n = str(g1(u, 2)); } } catch (e) {}
  };

  // ---------- чи слухає плата загальну мережу ----------
  const pubSlot = () => { const s = {...__rf.of(X.cfg[6]), slot: 0, ovr: 0}, c = __rf.calc(s, ''); return c ? c.i + 1 : 0; };
  const cname = () => (X.chanList().find(c => c.i === 0) || {}).name || '';
  const open = () => { const a = __rf.calc(__rf.of(X.cfg[6]), cname()), s = pubSlot(); return !!a && a.i + 1 === s && !X.val(6, 14) && ![2, 3, 4].includes(X.val(1, 6)); };
  X.nearSet = on => {
    if (!X.on() || !X.ready || !X.cfg[1]) return; const id = X.my(), P = (() => { try { return JSON.parse(L.meshPub) || {}; } catch (e) { return {}; } })(), s = pubSlot(); if (!s) return alert('Спершу виберіть частоту на вкладці «📡 Частоти».');
    const to = on ? __rf.calc({...__rf.of(X.cfg[6]), slot: s, ovr: 0}, '').f.toFixed(3).replace('.', ',') : '';
    if (!confirm(on ? `Плата перейде на частоту загальної мережі: ${to} МГц.\n\n✅ Ваш чат лишиться закритим, ім'я й місце плата не оголошуватиме.\n\n⚠ Зробіть те саме на ВСІХ своїх платах, інакше вони не чутимуть одна одну.\n⚠ Плата передаватиме далі й чужі зашифровані пакети, тож її сигнал в ефірі буде частіше.\n\nПродовжити?` : 'Повернути свою частоту? Чужих вузлів більше не буде видно.\n\n⚠ Зробіть те саме на ВСІХ своїх платах, інакше вони не чутимуть одна одну.')) return;
    const was = P[id] || {}; if (on) P[id] = {slot: X.val(6, 11), ovr: X.cfg[6] && rd(X.cfg[6])[14] ? g1(rd(X.cfg[6]), 14) : 0, rb: X.val(1, 6)}; else delete P[id]; L.meshPub = JSON.stringify(P);
    let lora = X.fput(patch(X.cfg[6], {11: on ? s : was.slot || 0}), 14, on ? 0 : was.ovr ? flt(was.ovr) : 0);
    const cl = X.chanList().filter(c => c.psk.length > 1); if (cl.length && !L.meshGrpNo) L.meshGrp = JSON.stringify({u: __ms.link(cl, lora), n: cl[0].name || 'Group', reg: X.val(6, 7), t: now(), node: id});
    for (const k in near) delete near[k]; X.apply([[34, W().b(1, patch(X.cfg[1], {6: on ? 0 : was.rb === undefined ? 2 : was.rb})).out()], [34, W().b(6, lora).out()]], on ? '👀 Плата слухає загальну мережу.' : '🙈 Плата знову на своїй частоті.');
  };

  X.nearCard = () => {
    if (!X.on() || !X.ready || !X.cfg[6] || !X.val(6, 7)) return ''; const t = now(), all = [];
    for (const n of Object.keys(nodes)) if (+n !== X.my() && X.pres(n) === 2) all.push({n: +n, own: 1, t: nodes[n].heard, s: X.sig(+n, 1) + X.dbm(nodes[n]), l: X.level(nodes[n].snr, nodes[n].rssi)});
    for (const n of Object.keys(near)) if (t - near[n].t < FRESH && !all.some(x => x.n === +n)) { const o = near[n], l = X.level(o.snr, o.rssi); all.push({n: +n, t: o.t, l, nm: o.n, s: o.hops ? X.relay(o.hops) : l === null ? '' : X.sigW(l, 1, o.rssi) + X.dbm(o)}); }
    all.sort((a, b) => (b.own || 0) - (a.own || 0) || (b.l || 0) - (a.l || 0)); const st = X.stab('near', all, x => x.n); all.splice(0, all.length, ...st); const op = open(), f = X.rfNow();
    return `<div class="box" id="nrc" style="margin:0 0 4px"><b>🟢 Поблизу онлайн: ${all.length}</b>${all.slice(0, 12).map(x => `<div ${x.own ? `role="button" onclick="meshX.openChat('d${x.n}')"` : ''} style="padding:7px 0;border-top:1px solid #22313A;margin-top:6px"><b>${e4(x.nm || (nodes[x.n] && (nodes[x.n].long || x.own) ? X.nm(x.n) : 'Вузол ' + hex(x.n)))}</b>${x.own ? '' : ' <span class="muted">чужий</span>'}<div style="font-size:13px">${x.s ? x.s + ' · ' : ''}<span class="muted">чули ${X.ago(x.t)}${X.hzOf && X.hzOf(x.n) ? ' · 📡 ' + X.hzOf(x.n) : ''}</span></div>${x.own && X.telTxt && X.telTxt(x.n) ? `<div style="font-size:13px">${X.telTxt(x.n)}</div>` : ''}</div>`).join('')}${all.length > 12 ? `<div class="muted">і ще ${all.length - 12}</div>` : ''}
      <div class="muted" style="font-size:13px;margin-top:6px">${op ? `Слухаю загальну мережу, ${f}. Вузол з'явиться, коли щось передасть, а прихований — лише коли пише.` : `Видно тільки свої плати: ваша група на окремій частоті, ${f}.`}</div><button class="chip" style="margin-top:8px" onclick="meshX.nearSet(${op ? 0 : 1})">${op ? '🙈 Лише свої' : '👀 Бачити й чужі вузли'}</button></div>`;
  };
  window.__near = near;
})();
