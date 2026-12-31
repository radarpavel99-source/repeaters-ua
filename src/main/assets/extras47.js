// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Meshtastic: на яких частотах працюють пристрої поблизу
(function () {
  const X = window.meshX, {W, patch, rd, g1, str, flt, i32, nodes, hex} = X, L = localStorage, now = () => Date.now(), e7 = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), b64 = u => btoa(String.fromCharCode(...u)), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const J = (k, d) => { try { return JSON.parse(L[k]) || d; } catch (e) { return d; } }, live = () => X.on() && X.ready && !!X.cfg[6] && !!X.cfg[1], mhz = f => f.toFixed(3).replace('.', ',') + ' МГц';
  let S = J('meshSw', null); const put = () => { if (S) L.meshSw = JSON.stringify(S); else delete L.meshSw; };
  X.sweeping = () => !!S;

  // Частоту чутого пакета знаємо напевно: плата приймає лише на своїй.
  X.onPkt = p => {
    const n = g1(p, 1) >>> 0; if (!n || n === X.my() || g1(p, 14) || !p[8] && !p[12] || !X.ready) return; const f = X.rfNow(), hop = p[15] ? Math.max(0, g1(p, 15) - (g1(p, 9) || 0)) : 0;
    if (f) { const F = J('meshHz', {}); F[n] = [f, now()]; const k = Object.keys(F); if (k.length > 200) delete F[k.sort((a, b) => F[a][1] - F[b][1])[0]]; L.meshHz = JSON.stringify(F); }
    if (S && S.st === 'on' && S.id === X.my()) { const h = S.hit[S.i] = S.hit[S.i] || {}; h[n] = {t: now(), hop, ...(hop ? {} : {s: p[8] ? flt(g1(p, 8)) : undefined, r: p[12] ? i32(g1(p, 12)) : undefined})}; put(); }
  };
  X.hzOf = n => { const f = J('meshHz', {})[n]; return f ? f[0] : ''; };

  // ---------- пошук: плата мовчки слухає частоти по черзі ----------
  const pubs = reg => { const s = {pre: 1, mode: 0, bw: 0, sf: 0, cr: 0, off: 0, reg, hop: 3, tx: 0, pw: 0, slot: 0, ovr: 0}, c = __rf.calc(s, ''); if (!c) return []; const all = [...Array(c.n).keys()].map(i => i + 1).sort((a, b) => (b === c.i + 1) - (a === c.i + 1)); return all.slice(0, 12).map(i => [i, c.at(i - 1)]); };
  X.swStart = min => {
    if (!live() || S) return; const l = pubs(X.val(6, 7)); if (!l.length) return alert('Спершу виберіть регіон на цій вкладці.');
    if (!confirm(`Плата по черзі послухає ${l.length} частот, по ${min} хв кожну. Це близько ${Math.round(l.length * (min + .5) + 1)} хв.\n\n✅ Передавач на цей час вимкнено, плату ніхто не почує.\n⚠ Чат не працюватиме, плата перезапускатиметься на кожній частоті.\n\nТримайте телефон поруч і не закривайте застосунок. Потім я поверну ваші налаштування. Почати?`)) return;
    S = {id: X.my(), lora: b64(X.cfg[6]), dev: b64(X.cfg[1]), l, i: 0, min, st: 'go', t: 0, try: 0, hit: {}}; put(); step(); render();
  };
  const cur = () => S && S.l[S.i], onIt = () => { const s = __rf.of(X.cfg[6]), c = __rf.calc(s, ''); return s.slot === cur()[0] && !s.ovr && !s.tx && c && Math.abs(c.f - cur()[1]) < .001; }, home = () => { const a = __rf.of(X.cfg[6]), b = __rf.of(un(S.lora)); return a.tx === b.tx && a.slot === b.slot && a.pre === b.pre && a.mode === b.mode && Math.abs(a.ovr - b.ovr) < 1e-4 && X.val(1, 6) === (g1(rd(un(S.dev)), 6) || 0); };
  // Плата зберігає зміни й секунд за 7 перезапускається. Тому віримо лише налаштуванням, прочитаним після запису, і не раніше, ніж мине цей час.
  let SET = 15000, ASK = 25000, askT = 0; const fresh = () => now() - S.t >= SET && X.ready && (X.rdAt || 0) > S.t;
  function step() {
    if (!S || !X.linkUp() || X.my() !== S.id) return;
    if (!live() || S.t && !((X.rdAt || 0) > S.t)) { if (now() - Math.max(askT, S.t) > ASK) { askT = now(); X.reload(); } if (!live()) return; } // обірване читання: просимо ще раз
    if (S.t && S.st !== 'on' && !fresh()) return;
    if (S.st === 'back') {
      if (home()) return fin(); if ((S.bk = (S.bk || 0) + 1) > 4) { S.bk = 0; S.st = 'fail'; put(); return; } S.t = now(); put();
      X.apply([[34, W().b(1, patch(X.cfg[1], {6: g1(rd(un(S.dev)), 6) || 0})).out()], [34, W().b(6, un(S.lora)).out()]], false); return;
    }
    if (S.st === 'go') {
      if (onIt()) { S.st = 'on'; S.t = now(); S.try = 0; put(); draw(); return; }
      if (S.try >= 3) { S.bad = 1; S.st = 'back'; S.t = 0; put(); return step(); } S.try++; S.t = now(); put();
      X.apply([[34, W().b(1, patch(X.cfg[1], {6: 0})).out()], [34, W().b(6, X.fput(patch(un(S.lora), {1: 1, 2: 0, 3: 0, 4: 0, 5: 0, 9: 0, 11: cur()[0]}), 14, 0)).out()]], false); return;
    }
    if (S.st === 'on' && now() - S.t >= S.min * 60000) { if (++S.i >= S.l.length) { S.st = 'back'; S.t = 0; } else { S.st = 'go'; S.t = 0; } put(); step(); }
  }
  X.swStop = () => { if (!S) return; if (S.st === 'on') S.t = 0; S.st = 'back'; S.stop = 1; put(); step(); draw(); };
  /** Застрягло: перепідключитися, прочитати плату й записати ще раз. */
  X.swAgain = () => { if (!S) return; if (S.st === 'fail') S.st = 'back'; S.stop = S.st === 'back' ? 1 : S.stop; S.bk = 0; S.t = 0; askT = 0; put(); X.ready = false; if (window.Android && Android.meshAgain && /^Bluetooth/.test(X.how() || 'Bluetooth')) Android.meshAgain(); else X.reload(); draw(); };
  X.swDrop = () => { if (!S || !confirm('Закрити пошук, не чекаючи плати?\n\n⚠ На ній може лишитися вимкнений передавач або чужа частота. Коли плата підключиться, перевірте вкладку «📡 Частоти»: галочка «Передавач увімкнено» й частота.')) return; S = null; put(); render(); };
  function fin() { const done = S.stop || S.bad ? S.i : S.l.length; L.meshSwR = JSON.stringify({t: now(), l: S.l.slice(0, Math.max(done, ...Object.keys(S.hit).map(k => +k + 1))), hit: S.hit, bad: S.bad}); const mine0 = X.rfNow(), best = !S.stop && !S.bad && Object.entries(S.hit).filter(([k]) => mhz(S.l[k][1]) !== mine0).sort((a, b) => Object.keys(b[1]).length - Object.keys(a[1]).length)[0], sl = best && S.l[best[0]][0], who = best && Object.keys(best[1]).slice(0, 4).map(nmN).join(', '); S = null; put();
    if (best) setTimeout(() => X.goHz(sl, who), 1200); if (X.tell) X.tell('📡 Пошук завершено, ваші налаштування повернуто.'); render(); }
  const nmN = n => { const o = nodes[n], q = (window.__near || {})[n]; return o && o.long ? X.nm(+n) : q && q.n || 'Вузол ' + hex(+n); };
  const list = (l, hit, i, st) => l.map(([, f], k) => { const h = Object.entries(hit[k] || {}); return `<div style="padding:8px 0;border-top:1px solid #22313A"><b>${st && k === i ? '👂 ' : h.length ? '🟢 ' : ''}${mhz(f)}</b> <span class="muted">${h.length ? 'пристроїв: ' + h.length : st && k > i ? 'ще попереду' : st && k === i ? 'слухаю…' : 'тихо'}</span>${h.map(([n, o]) => `<div style="font-size:14px">${e7(nmN(n))}${o.hop ? ' · через інші вузли' : X.level(o.s, o.r) === null ? '' : ' · ' + X.sigW(X.level(o.s, o.r), 1, o.r)}</div>`).join('')}${h.length && !st && live() ? `<button class="chip" style="margin-top:6px" onclick="meshX.goHz(${l[k][0]})">➡ Перейти на цю частоту</button>` : ''}</div>`; }).join('');
  const back = () => S.st === 'back' || S.st === 'fail', say = () => S.st === 'fail' ? 'Плата не прийняла запис. Натисніть на ній RST і спробуйте ще раз.' : !X.on() ? 'Плату не підключено: під\'єднайте її в «Чатах», решту я зроблю сам.' : !X.linkUp() ? 'Плата перезапускається, чекаю зв\'язку…' : !X.ready ? 'Читаю налаштування плати…' : 'Записую на плату, до пів хвилини…';
  X.swCard = () => {
    if (S) { const left = S.st === 'on' ? Math.max(0, Math.ceil((S.min * 60000 - now() + S.t) / 60000)) : 0; return `<div class="box" style="margin:0 0 12px;border:1px solid #F2C15A"><b>🔎 ${S.st === 'fail' ? '⚠ Не вдалося повернути налаштування' : S.st === 'back' ? 'Повертаю ваші налаштування…' : `Слухаю ефір: ${S.i + 1} з ${S.l.length}`}</b><div class="muted">${X.on() && X.my() !== S.id ? '⚠ Підключіть ту саму плату, інакше вона лишиться з вимкненим передавачем.' : S.st === 'on' ? `ще ${left} хв на цій частоті` : say()}</div>${list(S.l, S.hit, back() ? 1e9 : S.i, 1)}${back() ? '<button class="btn pri" style="margin-top:8px" onclick="meshX.swAgain()">🔄 Спробувати ще раз</button><button class="btn" style="margin-top:8px" onclick="meshX.swDrop()">✕ Закрити пошук</button>' : '<button class="btn" style="margin-top:8px" onclick="meshX.swStop()">⏹ Зупинити й повернути мою частоту</button>'}</div>`; }
    const r = J('meshSwR', null), ok = live(), tm = m => Math.round((ok ? pubs(X.val(6, 7)).length : 0) * (m + .5) + 1) + ' хв'; return `<div class="box" style="margin:0 0 12px"><b>🔎 На яких частотах є пристрої поблизу</b><div class="muted" style="font-size:13px;margin:4px 0 8px">Плата мовчки послухає всі частоти свого діапазону в режимі LongFast. Пристрій видно, лише коли він щось передає, тож довше слухання знаходить більше.</div>${r ? `<div class="muted">Останній пошук: ${new Date(r.t).toLocaleString('uk-UA', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})}${r.bad ? ' · ⚠ плата не прийняла частоту' : ''}</div>${list(r.l, r.hit, -1)}` : ''}${ok ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><button class="btn" onclick="meshX.swStart(2)">Швидко · ≈ ${tm(2)}</button><button class="btn" onclick="meshX.swStart(10)">Ретельно · ≈ ${tm(10)}</button></div>' : ''}</div>`;
  };
  let seen = ''; function draw() { const e = document.getElementById('swb'); if (!e) return; const h = X.swCard(); if (h !== seen || !e.innerHTML) { seen = h; e.innerHTML = h; } }
  const rr = X.renderRf; X.renderRf = m => { if (S) { m.insertAdjacentHTML('beforeend', '<div class="form" style="padding-top:0"><div id="swb"></div></div>'); return draw(); } rr(m); const f = m.querySelector('.form'), b = document.createElement('div'); b.id = 'swb'; if (f && live()) { const a = document.getElementById('rfq'); a ? a.closest('.box').after(b) : f.prepend(b); draw(); } };
  X.swNote = () => S ? '<div class="box" style="margin:0 0 4px;border:1px solid #F2C15A"><b>🔎 Триває пошук частот</b><div class="muted" style="margin:4px 0 8px">Передавач вимкнено, тому писати поки не можна.</div><button class="btn" onclick="meshX.go(\'rf\')">Показати</button></div>' : '';
  setInterval(() => { if (S) { step(); draw(); } }, 1000);
  window.__sw = {quick: () => { SET = 300; ASK = 3000; }, get: () => S, step, skew: d => { if (S) { S.t -= d; put(); } }};
})();
