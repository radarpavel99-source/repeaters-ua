// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Точний час на платі: щойно підключилася — звіряємо годинник і часовий пояс
(function () {
  const X = window.meshX, {W, rd, g1, str, patch} = X, L = localStorage, now = () => Date.now(), at = {}, J = () => { try { return JSON.parse(L.meshTz) || {}; } catch (e) { return {}; } };
  /** Пояс у записі POSIX, який розуміє прошивка: з правилом переходу на літній час, щоб плата переводила годинник сама. */
  X.posixTz = (z = Intl.DateTimeFormat().resolvedOptions().timeZone || '', y = new Date().getFullYear()) => {
    const of = m => { try { const d = new Date(Date.UTC(y, m, 15, 12)), p = {}; new Intl.DateTimeFormat('en-US', {timeZone: z || undefined, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric'}).formatToParts(d).forEach(q => p[q.type] = +q.value); return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - d) / 6e4); } catch (e) { return -new Date(y, m, 15).getTimezoneOffset(); } };
    const a = of(0), b = of(6); if (/^Europe\//.test(z) && b === a + 60) { const s = {0: 'GMT0BST,M3.5.0/1,M10.5.0', 60: 'CET-1CEST,M3.5.0,M10.5.0/3', 120: 'EET-2EEST,M3.5.0/3,M10.5.0/4'}[a]; if (s) return s; }
    const o = a === b ? a : of(new Date().getMonth()), h = Math.floor(Math.abs(o) / 60), m = Math.abs(o) % 60, f = String(h).padStart(2, '0') + (m ? String(m).padStart(2, '0') : ''); return `<${o < 0 ? '-' : '+'}${f}>${o > 0 ? '-' : ''}${h}${m ? ':' + String(m).padStart(2, '0') : ''}`;
  };
  const ok = () => X.on() && X.ready && X.my();
  /** Лише час: без перезапуску плати. */
  X.syncTime = () => { if (!ok()) return false; X.send(W().b(1, W().f32(2, X.my()).b(4, W().v(1, 6).b(2, W().f32(43, Math.floor(now() / 1000)).out()).out()).f32(6, X.newId()).v(10, 1).out()).out()); at[X.my()] = now(); return true; };
  /** Пояс плата читає лише під час запуску, тому записуємо його один раз, коли він справді інший. */
  X.syncTz = () => {
    if (!ok() || !X.cfg[1]) return; const n = X.my(), z = X.posixTz(), T = J(); if (str(g1(rd(X.cfg[1]), 11)) === z) return;
    if (window.__sw && __sw.get()) return; // іде пошук частот: зайвий перезапуск його зіб'є
    if (X.autoPlan && X.autoPlan().length) return; // спершу приватність: після неї плата перезапуститься й ми повернемося сюди
    const t = T[n] || {}; if (t.z === z && t.n >= 2 && now() - t.t < 864e5) return; T[n] = {z, n: t.z === z && now() - t.t < 864e5 ? t.n + 1 : 1, t: now()}; L.meshTz = JSON.stringify(T);
    X.tell('🕐 Записую на плату ваш часовий пояс. Вона один раз перезапуститься.'); X.apply([[34, W().b(1, patch(X.cfg[1], {11: z})).out()]], false);
  };
  /** Якщо плата однаково перезапуститься, пояс їде тим самим записом: зайвого перезапуску не буде. */
  const ap = X.apply; X.apply = (l, note) => {
    if (ok() && X.cfg[1]) { const z = X.posixTz(), i = l.findIndex(([n, v]) => n === 34 && rd(v)[1]); if (str(g1(rd(X.cfg[1]), 11)) !== z) { const c = W().b(1, patch(i < 0 ? X.cfg[1] : g1(rd(l[i][1]), 1), {11: z})).out(); l = i < 0 ? [...l, [34, c]] : l.map((x, k) => k === i ? [34, c] : x); const T = J(); T[X.my()] = {z, n: 1, t: now()}; L.meshTz = JSON.stringify(T); } }
    return ap(l, note); };
  let tz; const oc = X.onCfg; X.onCfg = () => { if (oc) oc(); X.syncTime(); clearTimeout(tz); const n = X.my(); tz = setTimeout(() => X.my() === n && X.syncTz(), 3000); };
  setInterval(() => { if (ok() && now() - (at[X.my()] || 0) > 31 * 6e4) X.syncTime(); }, 6e4); // прошивка бере новий час не частіше ніж раз на пів години
  const card = X.ownCard; X.ownCard = () => { const h = card(), t = ok() && at[X.my()]; return h && t ? h.replace(/<div style="display:flex;gap:6px/, `<div class="muted" id="owt" style="margin-top:4px">🕐 Час на платі звірено о ${new Date(t).toLocaleTimeString('uk-UA', {hour: '2-digit', minute: '2-digit'})}</div><button class="chip"`) : h; };
  if (typeof CHANGES === 'object') CHANGES['10.9.3'].unshift('Плата Meshtastic під\'єднується сама і на телефоні, і на ПК: через Bluetooth після першого вибору, через кабель щойно його вставили', 'Плата Meshtastic сама отримує точний час і часовий пояс, щойно підключиться до телефону чи ПК. Літній і зимовий час вона переводитиме сама');
})();
