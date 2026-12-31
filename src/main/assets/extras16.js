// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Meshtastic: приватність (без MQTT, лише закриті канали), SOS, тест дальності, графіки, рельєф без інтернету
(function () {
  const X = window.meshX, {rd, W, g1, str, flt, nm, hex, nodes, patch, kind} = X, Z = new Uint8Array(0);
  const now = () => Date.now(), J = (k, d) => { try { return JSON.parse(localStorage[k]) || d; } catch (e) { return d; } };

  // ---------- приватність ----------
  X.isClosed = i => { const c = X.chan(i); return !!c.role && c.psk.length > 1; }; // один байт — загальновідомий ключ
  X.mask = () => { let m = 0; for (let i = 0; i < 8; i++) if (X.isClosed(i)) m |= 1 << i; if (window.Android && Android.meshClosed) Android.meshClosed(m); };
  /** Замок місця: увімкнено, доки користувач сам не зніме. */
  const locked = X.locLock = () => localStorage.meshLoc !== 'open';
  /** Що на вузлі порушує приватність. null — налаштування ще не прочитано. */
  function audit() {
    if (!X.on() || !X.ready || !X.cfg[6]) return null;
    const q = X.mod[1] ? rd(X.mod[1]) : {}, b = n => !!g1(q, n), out = [], L = X.chanList();
    if (b(1)) out.push('увімкнено MQTT — вузол може віддавати дані в інтернет');
    if (b(9)) out.push('MQTT через телефон увімкнено');
    if (b(10)) out.push('вузол надсилає своє місце на публічну карту');
    if (!X.val(6, 104)) out.push('приймає пакети, що прийшли з MQTT');
    if (X.val(6, 105)) out.push('дозволяє чужим шлюзам віддавати ваші пакети в MQTT');
    if (L.some(c => { const s = rd(c.raw); return g1(s, 5) || g1(s, 6); })) out.push('канал пов\'язано з MQTT');
    if (netOn() && !viaWifi()) out.push('Wi-Fi або мережу плати увімкнено — вона може виходити в інтернет');
    if (locked() && locMode()) out.push('вузол передає своє місце іншим вузлам');
    if (locked() && X.val(2, 3)) out.push('у вузлі збережено постійне місце для передачі');
    const op = L.filter(c => c.psk.length < 2); if (op.length) out.push('відкриті канали: ' + op.map(c => c.name || (c.i ? 'канал ' + c.i : 'основний')).join(', ') + ' — їх може читати будь-хто');
    return out;
  }
  X.audit = audit;
  X.guard = force => {
    const a = audit(); if (a === null) { alert('Зачекайте: ще читаю налаштування вузла, щоб перевірити приватність.'); return false; }
    if (!X.isClosed(X.ch0())) { alert('Чат працює лише в закритих каналах, а такого каналу немає. Натисніть «🔒 Увімкнути приватність».'); return false; }
    if (a.length && !force) { alert('Вузол ще не приватний:\n• ' + a.join('\n• ') + '\n\nНатисніть «🔒 Увімкнути приватність».'); return false; }
    return true;
  };
  /** Для особистих: канали не важать, але MQTT і місце мають бути закриті. */
  X.guardDm = force => {
    if (audit() === null) { alert('Зачекайте кілька секунд: ще читаю налаштування плати.'); return false; }
    if (!X.val(6, 7)) { alert('📡 На платі не вибрано частоту, тому вона мовчить.\n\nВідкрийте «🚀 Старт» і налаштуйте плату.'); return false; }
    if (!force && autoPlan(true).length) { X.onCfg(); alert('🔒 Спершу закриваю на платі місце й MQTT. Спробуйте ще раз за пів хвилини.'); return false; } return true;
  };
  const noReg = () => X.val(6, 7) ? '' : `<div class="box" style="margin:10px 0;border:1px solid #F2A65A"><b>📡 Частоту не вибрано: плата мовчить</b><button class="btn pri" style="margin-top:8px" onclick="meshX.go('qs')">🚀 Налаштувати плату</button></div>`;
  X.banner = () => { const a = audit(); if (a === null) return X.on() ? '<div class="box" style="margin:10px 0">🟡 Читаю налаштування плати…</div>' : ''; const g = X.netCard() + (X.pairCard && X.pairCard() || X.grpCard && X.grpCard() || noReg()), op = a.length === 1 && /^відкриті канали/.test(a[0]); if (op) return g + (!X.val(6, 7) || X.grpCard && X.grpCard() ? '' : `<div class="box" style="margin:10px 0"><b>✉ Особисті повідомлення працюють</b><div class="muted" style="margin:4px 0 8px">Виберіть вузол нижче й пишіть: текст зашифровано ключем отримувача.</div></div>`); return g + (a.length ? `<div class="box" style="margin:10px 0;border:1px solid #F2A65A"><b>⚠ Вузол не приватний</b><ul style="margin:6px 0;padding-left:20px">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul><button class="btn pri" data-pvf>🔒 Увімкнути приватність</button></div>` : '<div class="muted" style="margin:8px 0">🔒 Приватно: MQTT вимкнено, канали закриті' + (locked() ? ', місце нікуди не передається' : '') + '</div>'); };
  const locMode = () => { const p = X.chanList().map(c => { const s = rd(c.raw), m = s[7] ? rd(g1(s, 7)) : c.i ? {} : {1: [32]}; return g1(m, 1) || 0; }); const v = Math.max(0, ...p); return v === 0 ? 0 : v >= 32 ? 32 : 13; };
  const pin = () => X.cfg[7] && X.val(7, 2) === 1 && X.val(7, 3) === 123456;
  X.privBox = () => { return `<h3>🔒 Приватність</h3>${X.banner()}${X.hideBox ? X.hideBox() : ''}<label style="display:flex;gap:10px;align-items:center;margin:10px 0"><input type="checkbox" id="pvk" style="width:22px;height:22px;flex:0 0 auto" ${locked() ? 'checked' : ''}> <b>Місце нікуди не передавати</b></label>${locked() ? `<p class="muted">Вузол не надсилає координат навіть своїй групі, його GPS вимкнено. Застосунок не дає надіслати «Моє місце», а SOS іде без координат, якщо ви їх окремо не дозволите. Своє місце на карті бачите лише ви, у цьому телефоні.</p>` : ''}<div style="display:${locked() ? 'none' : 'block'}"><label>Хто бачить місце вузла</label><select id="pvl" style="width:100%;height:46px;border-radius:12px;background:#162026;color:#E6EEF0;border:1px solid #2A3A40;padding:0 12px;font-size:15px">${[[0, 'ніхто — не передавати'], [13, 'моя група, приблизно (близько 3 км)'], [32, 'моя група, точно']].map(([v, n]) => `<option value="${v}" ${v === locMode() ? 'selected' : ''}>${n}</option>`).join('')}</select><button class="btn" id="pvs" style="margin-top:8px">💾 Записати</button></div>
    <p class="muted">В інтернет місце не передається за жодного вибору: MQTT і публічну карту вимкнено.</p>${pin() ? '<p class="muted">⚠ Bluetooth вузла має заводський PIN 123456 — сторонній поруч може підключитися. Змініть його в офіційному застосунку Meshtastic: Bluetooth → Fixed PIN.</p>' : ''}`; };
  // нуль пишемо явно: без цього поля старіші прошивки вважають основний канал дозволом на точне місце
  const place = X.place = (raw, p) => { const s = rd(raw), m = patch(s[7] ? g1(s, 7) : Z, {1: p}); return patch(raw, {7: p ? m : new Uint8Array([...m, 8, 0])}); };
  // ---------- плата не виходить в інтернет: ні Wi-Fi, ні кабель, ні розсилка мережею ----------
  const viaWifi = () => /^Wi-?Fi/i.test(X.how()), netOn = () => !!(X.val(4, 1) || X.val(4, 6)), netOff = () => [34, W().b(4, X.noNet(X.cfg[4] || Z)).out()];
  X.noNet = u => patch(u, {1: null, 6: null, 9: null, 10: null});
  X.netCard = () => netOn() && viaWifi() ? `<div class="box" style="margin:10px 0;border:1px solid #F2A65A"><b>🌐 Ви підключені до плати через Wi-Fi</b><div class="muted" style="margin:4px 0 8px">MQTT вимкнено, тож повідомлення в інтернет не йдуть. Але сама плата у вашій мережі й може, наприклад, запитувати точний час. Щоб закрити й це, вимкніть її Wi-Fi і далі підключайтеся через Bluetooth або кабель.</div><button class="btn pri" onclick="meshX.wifiOff()">🔒 Вимкнути Wi-Fi плати</button></div>` : '';
  X.wifiOff = () => { if (confirm('Wi-Fi плати вимкнеться, і цей зв\'язок обірветься. Далі підключайтеся через Bluetooth або кабель. Продовжити?')) X.apply([netOff()], '🔒 Wi-Fi плати вимкнено.'); };
  X.netBox = () => { const q = X.mod[1] ? rd(X.mod[1]) : {}, y = (ok, t) => `<div style="padding:5px 0">${ok ? '✅' : '⚠️'} ${t}</div>`; return `<h3>🌐 Вихід в інтернет: заборонено</h3><div class="box">${y(!g1(q, 1), 'MQTT вимкнено')}${y(!g1(q, 9), 'через телефон в інтернет не виходить')}${y(!g1(q, 10), 'на публічну карту не передає')}${y(X.val(6, 104) && !X.val(6, 105), 'пакети з інтернету відкидає, чужі шлюзи просить ваші не передавати')}${y(!netOn(), netOn() ? 'Wi-Fi або мережевий кабель плати увімкнено' : 'Wi-Fi і мережевий кабель плати вимкнено')}</div>${X.netCard()}<p class="muted">Плата спілкується лише з іншими вузлами по радіо й із цим телефоном. Застосунок перевіряє це при кожному підключенні та сам вимикає зайве.</p>`; };
  const mqttOff = () => [35, W().b(1, patch(X.mod[1] || Z, {1: null, 5: 1, 6: null, 9: null, 10: null, 11: null})).out()];
  /** Усі зміни приватності одним пакетом; prec — точність місця, undefined — лишити. */
  function plan(prec) {
    const L = X.chanList(), first = L[0], keep = [], out = [mqttOff(), [34, W().b(6, X.cfg[6]).out()], ...(netOn() && !viaWifi() ? [netOff()] : [])]; if (locked()) prec = 0;
    if (locked() && X.cfg[2]) out.push([42, 1], [34, W().b(2, patch(X.cfg[2], {2: null, 3: null, 4: null, 13: null})).out()]);
    L.forEach((c, k) => { let raw = c.raw; if (c.psk.length < 2) { if (k) return; raw = patch(raw, {2: crypto.getRandomValues(new Uint8Array(32)), 3: c.name || 'Group'}); } if (prec !== undefined) raw = place(raw, prec); keep.push(raw); });
    keep.forEach((raw, i) => out.push([33, X.mk(i, i ? 2 : 1, raw)])); for (let i = keep.length; i < 8; i++) if (X.chan(i).role) out.push([33, X.mk(i, 0, Z)]);
    return {out, newKey: first && first.psk.length < 2, drop: L.slice(1).filter(c => c.psk.length < 2)};
  }
  X.privPlan = plan;
  X.fixPriv = () => {
    if (!audit()) return; if (X.grpCard && X.grpCard() && confirm('У вас уже є своя група з іншої плати.\n\nПриєднати цю плату до неї? Інакше плати не чутимуть одна одну.')) return X.grpJoin(); const p = plan();
    if (!confirm('Буде записано у вузол:\n• MQTT і публічну карту вимкнено\n• пакети з MQTT відкидаються' + (locked() ? '\n• вузол не передає свого місця нікому, його GPS вимкнено' : '') + (p.newKey ? '\n• основний канал отримає новий секретний ключ' : '') + (p.drop.length ? '\n• відкриті канали видалено: ' + p.drop.map(c => c.name || 'канал ' + c.i).join(', ') : '') + (p.newKey ? '\n\nВи перестанете чути загальну відкриту мережу. Щоб група вас чула, покажіть їй новий QR.' : '') + '\n\nПродовжити?')) return;
    X.apply(p.out, '🔒 Приватність записано.' + (p.newKey ? ' Тепер покажіть групі QR: вкладка «Вузол» → «QR і посилання».' : ''));
  };
  X.bindPriv = m => { if (X.bindHide) X.bindHide(); m.querySelectorAll('[data-pvf]').forEach(b => b.onclick = X.fixPriv);
    $('#pvk').onchange = e => { if (!e.target.checked && !confirm('Дозволити передавати місце?\n\nКоординати зможе бачити ваша група в закритому каналі. В інтернет вони однаково не йдуть.\n\nДозвіл діє до наступного підключення: тоді застосунок знову закриє місце сам.')) { e.target.checked = true; return; } localStorage.meshLocT = Date.now(); localStorage.meshLoc = e.target.checked ? 'lock' : 'open'; render(); if (e.target.checked && X.on() && (audit() || []).length) X.fixPriv(); };
    $('#pvs').onclick = () => { const v = +$('#pvl').value, L = X.chanList(); if (audit().length) return alert('Спершу натисніть «🔒 Увімкнути приватність».'); localStorage.meshLocT = Date.now(); X.apply(L.map(c => [33, X.mk(c.i, c.i ? 2 : 1, place(c.raw, v))])); }; };

  // ---------- сам закриває місце й MQTT при кожному підключенні ----------
  const seen = {}, WAIT = 3e5;
  /** Лише те, що видає місце або веде в MQTT. Канали, ключі, назви й частоту не чіпає. */
  function autoPlan(must) {
    const q = X.mod[1] ? rd(X.mod[1]) : {}, out = [], pos = [2, 3, 4].some(n => X.val(2, n)) || X.val(2, 13) === 1;
    if ([1, 9, 10].some(n => g1(q, n))) out.push(mqttOff()); if (!X.val(6, 104) || X.val(6, 105)) out.push([34, W().b(6, X.cfg[6]).out()]);
    if (netOn() && !viaWifi()) out.push(netOff());
    if (X.hidePlan && !must) out.push(...X.hidePlan());
    if (locked() && X.cfg[2] && pos) { if (X.val(2, 3)) out.push([42, 1]); out.push([34, W().b(2, patch(X.cfg[2], {2: null, 3: null, 4: null, 13: null})).out()]); }
    for (const c of X.chanList()) { const s = rd(c.raw), m = s[7] ? rd(g1(s, 7)) : c.i ? {} : {1: [32]}; if (g1(s, 5) || g1(s, 6) || locked() && g1(m, 1)) out.push([33, X.mk(c.i, c.i ? 2 : 1, locked() ? place(c.raw, 0) : c.raw)]); }
    return out;
  }
  X.autoPlan = autoPlan; const hexs = u => u instanceof Uint8Array ? btoa(String.fromCharCode(...u)) : String(u);
  const oc = X.onCfg; X.onCfg = () => {
    if (oc) oc(); if (!X.on() || !X.ready || !X.cfg[6]) return; const id = X.my(), s = seen[id] = seen[id] || {n: 0, t: 0};
    // щойно виданий дозвіл переживає перезапуск вузла після запису, але не наступне підключення
    if (!locked() && now() - (+localStorage.meshLocT || 0) > WAIT) { localStorage.meshLoc = 'lock'; render(); }
    if (now() - s.t > WAIT) s.n = 0; const p = autoPlan();
    if (!p.length) { if (s.n && s.say !== 1) { s.say = 1; X.tell('🔒 Готово: місце не передається, вихід в інтернет закрито.'); } return; }
    // Кожен запис перезапускає плату й рве зв'язок: те, чого вона вже тричі не прийняла, сьогодні більше не пишемо
    const sig = p.map(x => x[0] + ':' + hexs(x[1])).join(), T = J('meshTry', {}), z = T[id] && T[id].k === sig && now() - T[id].t < 864e5 ? T[id] : {k: sig, n: 0};
    if (z.n >= 3) s.n = 3;
    if (s.n >= 3) { if (s.say !== 2) { s.say = 2; X.tell('⚠ Вузол не прийняв заборону місця чи MQTT. Натисніть «🔒 Увімкнути приватність» на вкладці «Вузол».'); } return; }
    if (now() - s.t < 5000) { clearTimeout(s.w); s.w = setTimeout(() => X.my() === id && X.onCfg(), 5100); return; } s.n++; s.t = now(); s.say = 0; z.n++; z.t = now(); T[id] = z; localStorage.meshTry = JSON.stringify(T); X.tell('🔒 Закриваю на платі місце, MQTT та інтернет. Вона може перезапуститися.'); X.apply(p, false);
  };
  X.tell = t => { let e = document.getElementById('xtell'); if (!e) { e = document.createElement('div'); e.id = 'xtell'; e.setAttribute('role', 'status'); e.style.cssText = 'position:fixed;left:14px;right:14px;bottom:24px;z-index:9999;background:#22313A;color:#E6EEF0;border:1px solid #5FD3B4;border-radius:14px;padding:12px 14px;font-size:15px;box-shadow:0 4px 16px #000'; e.onclick = () => e.remove(); document.body.append(e); } e.textContent = t; clearTimeout(X.tellT); X.tellT = setTimeout(() => e.remove(), 9000); };

  // ---------- SOS ----------
  let sosT = null, sosN = 0;
  const RX = /(-?\d{1,2}\.\d{3,})[,; ]+(-?\d{1,3}\.\d{3,})/;
  let sosLoc = false; const sosText = () => { const c = typeof myCall === 'function' ? myCall() : ''; return `🆘 SOS ${c ? c + ' ' : ''}${!sosLoc ? '(без координат)' : `${me.lat.toFixed(5)}, ${me.lon.toFixed(5)}${me.approx ? ' (приблизно, без GPS)' : ''}`} ${new Date().toTimeString().slice(0, 5)}`; };
  function sosBtn() { const b = document.getElementById('msos'); if (b) b.textContent = sosT ? `⏹ Зупинити SOS (надіслано ${sosN})` : locked() ? '🆘 SOS у закритий канал' : '🆘 SOS з координатами у закритий канал'; }
  X.sosBtn = sosBtn; X.sosOff = () => { clearInterval(sosT); sosT = null; if (window.Android && Android.keepOn) Android.keepOn(false); sosBtn(); };
  X.sos = () => {
    if (sosT) { X.sosOff(); return; }
    if (!X.on()) return alert('Спершу підключіть вузол Meshtastic');
    sosLoc = !locked() || confirm('🔒 Місце закрито. Додати координати лише до цього SOS, щоб вас знайшли?\n\nОК — додати. Скасувати — SOS піде без координат.');
    const a = audit(); if (!confirm(`Надіслати у канал «${X.chans[X.ch0()] || ''}»:\n${sosText()}\n\nПовтор кожні 2 хвилини, доки не зупините.${a && a.length ? '\n\n⚠ Вузол ще не приватний: ' + a[0] : ''}${sosLoc ? '\nКоординати побачать усі учасники каналу.' : ''}`)) return;
    if (!X.sendText(sosText(), 0xffffffff, true)) return;
    sosN = 1; if (window.Android && Android.keepOn) Android.keepOn(true);
    sosT = setInterval(() => { if (sosN >= 30) return X.sosOff(); if (X.on() && X.isClosed(X.ch0())) { X.sendText(sosText(), 0xffffffff, true); sosN++; sosBtn(); } }, 120000); sosBtn();
  };
  X.onText = (from, t) => {
    if (from === X.my() || !/🆘|\bSOS\b/i.test(t)) return;
    const m = t.match(RX), S = J('meshSos', []); if (m) { S.unshift({n: from, t: now(), lat: +m[1], lon: +m[2]}); localStorage.meshSos = JSON.stringify(S.slice(0, 20)); }
    if (navigator.vibrate) navigator.vibrate([600, 200, 600, 200, 600]); if (window.Android && Android.speak) Android.speak('Увага. Сигнал біди в мережі Мештастік.');
    setTimeout(() => { if (m && confirm(`🆘 ${nm(from)}:\n${t}\n\nПоказати на карті?`)) { openMesh(); X.go('map'); if (X.map) X.map.setView([+m[1], +m[2]], 14); } }, 100);
  };

  // ---------- тест дальності ----------
  let R = J('meshRange', []), rt = null, wait = null, tgt = +localStorage.meshRt || 0, step = +localStorage.meshRs || 60;
  const sr = () => localStorage.meshRange = JSON.stringify(R.slice(-2000)), rc = p => !p.ok ? '#F25F5C' : p.snr === null || p.snr > 0 ? '#5FD3B4' : p.snr > -10 ? '#F2C15A' : '#F2A65A';
  function ping() {
    if (!rt) return; if (wait) { R.push({...wait.p, ok: 0, snr: null}); wait = null; sr(); }
    if (!X.on() || !X.isClosed(X.ch0())) return rngUi('Немає зв\'язку з вузлом');
    if (me.approx) return rngUi('Чекаю GPS телефона…');
    const id = X.rnd(); wait = {id, p: {t: now(), lat: +me.lat.toFixed(5), lon: +me.lon.toFixed(5), n: tgt, ...(localStorage.meshRl ? {a: localStorage.meshRl} : {})}};
    X.send(W().b(1, W().f32(2, tgt).v(3, X.ch0()).b(4, W().v(1, 256).s(2, 'range').out()).f32(6, id).v(10, 1).out()).out()); rngUi('Чекаю відповідь…');
  }
  X.onAck = (id, er, from, p) => {
    if (!wait || wait.id !== id) return; const yes = !er && from === wait.p.n; if (!yes && !er) return; // «почув сусід» — ще не доставка
    const hs = g1(p, 15), hl = g1(p, 9) || 0; R.push({...wait.p, ok: yes ? 1 : 0, snr: yes && p[8] ? flt(g1(p, 8)) : null, hop: yes && hs ? hs - hl : null}); wait = null; sr(); rngUi(yes ? 'Є зв\'язок' : 'Не доставлено'); if (navigator.vibrate) navigator.vibrate(yes ? 60 : [60, 80, 60]);
  };
  const stop = () => { clearInterval(rt); rt = null; wait = null; if (window.Android && Android.keepOn) Android.keepOn(false); };
  let rmap = null, rlay = null;
  function rngUi(s) {
    const e = document.getElementById('rgs'); if (!e) return; const L = R.filter(p => !tgt || p.n === tgt), ok = L.filter(p => p.ok), T = nodes[tgt] && nodes[tgt].lat ? nodes[tgt] : null, far = T && ok.length ? Math.max(...ok.map(p => dist(p, T))) : null;
    e.innerHTML = `${rt ? '🔴 ' + esc(s || 'Триває') : 'Зупинено'}<br>Точок: ${L.length}, зі зв'язком: ${ok.length}${L.length ? ' (' + Math.round(ok.length / L.length * 100) + ' %)' : ''}${far !== null ? `<br>Найдалі зі зв'язком: <b>${far.toFixed(2)} км</b>` : ''}`;
    const G = {}; L.forEach(p => (G[p.a || 'без назви'] = G[p.a || 'без назви'] || []).push(p)); const gb = document.getElementById('rgb');
    if (gb) gb.innerHTML = Object.keys(G).length < 2 ? '' : `<div class="box" style="margin:10px 0"><b>Порівняння</b><table style="width:100%;border-collapse:collapse;margin-top:6px;font-size:14px"><tr class="muted"><td>Антена</td><td>зв'язок</td><td>сигнал</td><td>найдалі</td></tr>${Object.entries(G).map(([k, l]) => { const o = l.filter(p => p.ok), s = o.map(p => p.snr).filter(x => x !== null && x !== undefined).sort((a, b) => a - b), md = s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : null; return `<tr><td>${esc(k)}</td><td>${Math.round(o.length / l.length * 100)} % з ${l.length}</td><td>${md === null ? '—' : md.toFixed(1).replace('.', ',').replace('-', '−') + ' дБ'}</td><td>${T && o.length ? Math.max(...o.map(p => dist(p, T))).toFixed(2).replace('.', ',') + ' км' : '—'}</td></tr>`; }).join('')}</table><p class="muted" style="margin:6px 0 0">Щоб порівняння було чесним, пройдіть з кожною антеною той самий шлях. Сигнал — посередині, більше число краще.</p></div>`;
    if (!rmap) return; if (rlay) rlay.remove(); rlay = L_(L, T).addTo(rmap);
  }
  const L_ = (l, T) => { const g = window.L.layerGroup(l.map(p => window.L.circleMarker([p.lat, p.lon], {radius: 7, color: '#0E1417', weight: 1, fillColor: rc(p), fillOpacity: .9}).bindPopup(`${new Date(p.t).toLocaleString('uk')}<br>${p.ok ? 'є зв\'язок' + (p.snr !== null ? ', SNR ' + p.snr.toFixed(1) : '') + (p.hop ? ', стрибків: ' + p.hop : p.hop === 0 ? ', напряму' : '') : 'немає зв\'язку'}${T ? '<br>' + dist(p, T).toFixed(2) + ' км' : ''}`))); if (T) window.L.marker([T.lat, T.lon]).bindTooltip(nm(tgt)).addTo(g); window.L.circleMarker([me.lat, me.lon], {radius: 7, color: '#fff', fillColor: '#4DA3FF', fillOpacity: 1}).addTo(g); return g; };
  X.renderRng = m => {
    const ns = Object.keys(nodes).filter(n => +n !== X.my()).sort((a, b) => (nodes[b].heard || 0) - (nodes[a].heard || 0)); if (!ns.includes(String(tgt))) tgt = +ns[0] || 0;
    m.insertAdjacentHTML('beforeend', `<div class="form"><p class="muted">Залиште один вузол удома, з другим ідіть або їдьте. Застосунок щоразу питає домашній вузол і позначає на карті, де він відповів. Екран має бути ввімкнений.</p>
      <label>Вузол, який відповідає</label><select id="rgn">${ns.map(n => `<option value="${n}" ${+n === tgt ? 'selected' : ''}>${esc(nm(+n))}</option>`).join('') || '<option value="0">вузлів ще не чути</option>'}</select>
      <label>Питати кожні</label><select id="rgi">${[[30, '30 секунд'], [60, '1 хвилину'], [120, '2 хвилини'], [300, '5 хвилин']].map(([v, n]) => `<option value="${v}" ${v === step ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <label>Антена або місце, щоб потім порівняти</label><input id="rgl" maxlength="24" placeholder="наприклад: нова на 433" value="${esc(localStorage.meshRl || '')}">
      <button class="btn pri" id="rgo" style="margin-top:12px">${rt ? '⏹ Зупинити' : '▶ Почати'}</button><div class="box" id="rgs" style="margin:10px 0"></div><div id="rgb"></div></div>
      <div id="rgm" style="height:46vh;margin:0 16px;border-radius:14px;overflow:hidden"></div>
      <div class="form"><p class="muted"><span style="color:#5FD3B4">●</span> добре <span style="color:#F2C15A">●</span> слабше <span style="color:#F2A65A">●</span> на межі <span style="color:#F25F5C">●</span> немає. SNR показує, як ваш вузол чує відповідь (або останній ретранслятор).</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn" id="rgx">📤 Таблиця CSV</button><button class="btn" id="rgc">🗑 Очистити</button></div></div>`);
    if (rmap) try { rmap.remove(); } catch (e) {} rlay = null; rmap = window.L.map('rgm', {zoomControl: false}).setView([me.lat, me.lon], 14); X.base(rmap); rngUi();
    $('#rgl').onchange = e => { localStorage.meshRl = e.target.value.trim(); }; $('#rgn').onchange = e => { tgt = +e.target.value; localStorage.meshRt = tgt; rngUi(); }; $('#rgi').onchange = e => { step = +e.target.value; localStorage.meshRs = step; if (rt) { clearInterval(rt); rt = setInterval(ping, step * 1000); } };
    $('#rgo').onclick = () => { if (rt) stop(); else { if (!X.on()) return alert('Спершу підключіть вузол'); if (!tgt) return alert('Немає вузла, який відповідав би'); if (!X.guard()) return; if (window.Android && Android.keepOn) Android.keepOn(true); rt = setInterval(ping, step * 1000); ping(); } $('#rgo').textContent = rt ? '⏹ Зупинити' : '▶ Почати'; rngUi(); };
    $('#rgx').onclick = () => { if (!R.length) return alert('Точок ще немає'); const t = 'time,lat,lon,node,ok,snr,hops\n' + R.map(p => [new Date(p.t).toISOString(), p.lat, p.lon, hex(p.n), p.ok, p.snr ?? '', p.hop ?? ''].join(',')).join('\n'); if (window.Android && Android.shareFile) Android.shareFile('mesh_range.csv', t); else shareTxt('CSV', t); };
    $('#rgc').onclick = () => { if (confirm('Видалити всі точки тесту?')) { R = []; sr(); rngUi(); } };
  };

  // ---------- графіки ----------
  const H = J('meshHist', {}); let gn = 0, hs = 0; const thin = {};
  X.onTele = (n, t) => {
    const f = (o, k) => o[k] ? Math.round(flt(g1(o, k)) * 100) / 100 : null, a = H[n] = H[n] || []; let r = a[a.length - 1]; if (!r || now() - r[0] > 60000) a.push(r = [now(), null, null, null, null, null, null]);
    if (t[2]) { const d = rd(g1(t, 2)); if (d[1]) r[1] = Math.min(100, g1(d, 1)); r[2] = f(d, 2) ?? r[2]; r[3] = f(d, 3) ?? r[3]; r[4] = f(d, 4) ?? r[4]; }
    if (t[3]) { const d = rd(g1(t, 3)); r[5] = f(d, 1) ?? r[5]; r[6] = f(d, 2) ?? r[6]; [[7, 3], [8, 5], [9, 6], [10, 9]].forEach(([i, k]) => { const v = f(d, k); if (v !== null) r[i] = v; }); if (d[7]) r[11] = g1(d, 7); }
    if (t[4]) { const d = rd(g1(t, 4)); if (d[13]) r[12] = g1(d, 13); if (d[5]) r[13] = g1(d, 5); }
    if (t[5]) { const d = rd(g1(t, 5)), v = f(d, 1), c = f(d, 2); if (v !== null) r[8] = v; if (c !== null) r[9] = c; }
    // свіже — докладно, давніше 6 годин — точка на 10 хвилин, щоб вистачило на тиждень
    if (a.length > 400 && now() - (thin[n] || 0) > 6e5) { thin[n] = now(); let q = 0; H[n] = a.filter(x => { if (now() - x[0] > 7 * 864e5) return false; if (now() - x[0] < 6 * 36e5) return true; const k = Math.floor(x[0] / 6e5), y = k !== q; q = k; return y; }); }
    while (H[n].length && (H[n].length > 1600 || now() - H[n][0][0] > 7 * 864e5)) H[n].shift();
    const ks = Object.keys(H); if (ks.length > 20) delete H[ks.sort((x, y) => (H[x].at(-1) || [0])[0] - (H[y].at(-1) || [0])[0])[0]];
    clearTimeout(hs); hs = setTimeout(() => { try { localStorage.meshHist = JSON.stringify(H); } catch (e) {} if (document.getElementById('grb') && !document.querySelector('#grn:focus') && !held) grUi(); }, 1500);
  };
  const G = [[5, '🌡 Температура', '°C'], [6, '💧 Вологість', '%', 0, 100], [7, '🧭 Тиск', 'гПа'], [1, '🔋 Заряд', '%', 0, 100], [2, '⚡ Напруга батареї', 'В'], [8, 'Напруга з датчика', 'В'], [9, 'Струм із датчика', 'мА'], [10, '💡 Світло', 'лк', 0], [11, '🌫 Якість повітря IAQ', '', 0], [12, 'CO₂', 'ppm'], [13, 'Пил PM2,5', 'мкг/м³', 0], [3, 'Зайнятість ефіру', '%', 0], [4, 'Передача вузла', '%', 0]];
  const uk = v => String(v).replace('.', ',').replace('-', '−'), PT = {}; let held = 0;
  function line(a, [k, n, u, lo, hi], span) {
    const t1 = now(), t0 = t1 - span, p = a.filter(r => r[k] != null && r[0] >= t0); if (!p.length) return '';
    const v = p.map(r => r[k]), mn = Math.min(...v), mx = Math.max(...v), pad = Math.max((mx - mn) * .1, .05), A = lo ?? mn - pad, B = hi ?? mx + pad, x = t => 4 + (t - t0) / span * 332, y = q => 74 - (q - A) / (B - A || 1) * 66;
    let d = ''; p.forEach((r, i) => { d += (i && r[0] - p[i - 1][0] < 3 * 36e5 ? 'L' : 'M') + x(r[0]).toFixed(1) + ' ' + y(r[k]).toFixed(1); });
    const q = t => span > 864e5 ? new Date(t).toLocaleDateString('uk', {day: 'numeric', month: 'short'}) : new Date(t).toTimeString().slice(0, 5), z = p.at(-1), lab = w => uk(+w.toFixed(B - A < 1 ? 2 : B - A < 20 ? 1 : 0));
    PT[k] = p.map(r => [x(r[0]), y(r[k]), r[0], r[k], u]);
    return `<div class="box" style="margin:8px 0"><div style="display:flex;justify-content:space-between;gap:8px"><b>${n}</b><b data-gv="${k}" data-now="${uk(z[k])} ${u}">${uk(z[k])} ${u}</b></div><svg viewBox="0 0 340 92" width="100%" data-gk="${k}" style="touch-action:pan-y;display:block"><path d="M4 8H336M4 41H336M4 74H336" stroke="#2A3A40"/><path d="${d}" fill="none" stroke="#5FD3B4" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${p.length < 60 ? p.map(r => `<circle cx="${x(r[0]).toFixed(1)}" cy="${y(r[k]).toFixed(1)}" r="2.5" fill="#5FD3B4"/>`).join('') : ''}<circle cx="${x(z[0]).toFixed(1)}" cy="${y(z[k]).toFixed(1)}" r="4" fill="#5FD3B4" stroke="#1A2328" stroke-width="2"/><g class="gx" style="display:none"><path d="M0 4V74" stroke="#8FA3AB"/><circle r="4.5" fill="#E6EEF0" stroke="#1A2328" stroke-width="2"/></g><g fill="#8FA3AB" font-size="10"><text x="4" y="18">${lab(B)}</text><text x="4" y="71">${lab(A)}</text><text x="4" y="88">${q(t0)}</text><text x="170" y="88" text-anchor="middle">${q(t0 + span / 2)}</text><text x="336" y="88" text-anchor="end">зараз</text></g></svg><div class="muted" style="font-size:13px">найменше ${uk(mn)}, найбільше ${uk(mx)} ${u}${now() - z[0] > 36e5 ? ' · останні дані ' + X.ago(z[0]) : ''}</div></div>`;
  }
  /** Торкнулися графіка або навели мишу — показуємо значення й час у цій точці. */
  function touch(e) {
    e.querySelectorAll('[data-gk]').forEach(s => { const l = PT[s.dataset.gk], g = s.querySelector('.gx'), v = e.querySelector(`[data-gv="${s.dataset.gk}"]`);
      s.onpointerdown = s.onpointermove = w => { held = 1; const r = s.getBoundingClientRect(), m = (w.clientX - r.left) / r.width * 340, b = l.reduce((a, c) => Math.abs(c[0] - m) < Math.abs(a[0] - m) ? c : a); g.style.display = ''; g.firstChild.setAttribute('transform', `translate(${b[0]},0)`); g.lastChild.setAttribute('cx', b[0]); g.lastChild.setAttribute('cy', b[1]); v.textContent = new Date(b[2]).toLocaleString('uk', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) + ' · ' + uk(b[3]) + ' ' + b[4]; };
      s.onpointerleave = s.onpointercancel = () => { held = 0; g.style.display = 'none'; v.textContent = v.dataset.now; }; });
  }
  X.openGr = n => { gn = +n; X.go('gr'); };
  X.grHas = n => !!(H[n] && H[n].length);
  let span = 864e5;
  function grUi() { const e = document.getElementById('grb'); held = 0; if (e) e.innerHTML = (gn === X.my() && !(H[gn] || []).some(r => r[5] != null) ? '<p class="muted">Температури ще немає: під\'єднайте датчик за схемою у вкладці «🔧 Датчики» й увімкніть його там.</p>' : '') + G.map(g => line(H[gn] || [], g, span)).join('') || '<p class="muted">За цей час даних немає. Вузли надсилають телеметрію зазвичай раз на пів години й рідше.</p>'; if (e) touch(e); }
  X.renderGr = m => {
    const ks = Object.keys(H).filter(n => H[n].length).sort((a, b) => (+b === X.my()) - (+a === X.my()) || H[b].at(-1)[0] - H[a].at(-1)[0]); if (!ks.includes(String(gn))) gn = +ks[0] || 0;
    m.insertAdjacentHTML('beforeend', `<div class="form"><select id="grn">${ks.map(n => `<option value="${n}" ${+n === gn ? 'selected' : ''}>${esc(nm(+n))}</option>`).join('') || '<option>даних ще немає</option>'}</select><div class="chips" style="padding:10px 0">${[[36e5, 'Година'], [6 * 36e5, '6 годин'], [864e5, 'Доба'], [7 * 864e5, 'Тиждень']].map(([v, n]) => `<button class="chip ${v === span ? 'on' : ''}" data-grs="${v}">${n}</button>`).join('')}</div><div id="grb"></div><button class="btn" id="grc">📤 Таблиця CSV</button><p class="muted">Торкніться графіка, щоб побачити значення й час. Записується, поки програму підключено до плати. Зберігається тиждень, лише на цьому пристрої.</p></div>`);
    $('#grc').onclick = () => { const a = H[gn] || []; if (!a.length) return alert('Даних ще немає'); const c = G.filter(g => a.some(r => r[g[0]] != null)), t = ['Час', ...c.map(g => g[1].replace(/^[^А-ЯҐЄІЇA-Z]+/, '') + (g[2] ? ', ' + g[2] : ''))].map(q => '"' + q + '"').join(';') + '\n' + a.map(r => [new Date(r[0]).toLocaleString('uk').replace(',', ''), ...c.map(g => r[g[0]] == null ? '' : String(r[g[0]]).replace('.', ','))].join(';')).join('\n'); if (window.Android && Android.shareFile) Android.shareFile('mesh_grafiky.csv', '\uFEFF' + t); else shareTxt('CSV', t); };
    $('#grn').onchange = e => { gn = +e.target.value; grUi(); }; m.querySelectorAll('[data-grs]').forEach(b => b.onclick = () => { span = +b.dataset.grs; render(); }); grUi();
  };

  // ---------- карта без інтернету, профіль ----------
  let net = false; // дозвіл тягнути карту діє лише до закриття застосунку
  X.base = mp => {
    window.L.tileLayer('https://relief.local/{z}/{x}/{y}.png', {maxZoom: 18, maxNativeZoom: 12, minNativeZoom: 6, attribution: 'Рельєф: AWS Terrain Tiles'}).addTo(mp);
    window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png' + (net ? '' : '?c'), {maxZoom: 18, attribution: '© OpenStreetMap', errorTileUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'}).addTo(mp);
  };
  X.overlay = lay => J('meshSos', []).filter(s => now() - s.t < 2 * 864e5).forEach(s => window.L.marker([s.lat, s.lon], {icon: window.L.divIcon({className: '', iconSize: [32, 32], html: '<div style="font-size:28px">🆘</div>'})}).bindPopup(`<b>${esc(nm(s.n))}</b><br>${new Date(s.t).toLocaleString('uk')}`).addTo(lay));
  X.offBox = () => {
    const b = $('#mbox2'); b.innerHTML = `<div class="box"><b>Карта без інтернету</b><p class="muted">Щоб не видавати, який район ви дивитесь, ця карта бере лише те, що вже є в телефоні: переглянуті раніше ділянки й завантажений рельєф.</p><label>Рельєф навколо мого місця</label><select id="ofk"><option value="15">15 км</option><option value="30" selected>30 км</option><option value="60">60 км</option></select><button class="btn pri" id="ofg" style="margin-top:8px">📥 Завантажити рельєф</button><div id="ofs" class="muted" style="margin:8px 0"></div><p class="muted">Потім працюють без мережі і карта висот, і профіль траси. Сервер побачить лише завантажений район.</p>
      <label style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="ofn" style="width:22px;height:22px;flex:0 0 auto" ${net ? 'checked' : ''}> Поки що дозволити завантажувати дороги й назви з OpenStreetMap</label><p class="muted">Сервер карти бачитиме, який район ви дивитесь, але не вузли й не їхні назви. Переглянуте залишиться в телефоні.</p></div>`; b.scrollIntoView();
    $('#ofg').onclick = () => { if (!(window.Android && Android.areaGet)) return alert('Працює лише в застосунку на телефоні'); if ($('#ofg').dataset.on) { Android.areaStop(); return; } $('#ofg').dataset.on = 1; $('#ofg').textContent = '⏹ Зупинити'; $('#ofs').textContent = 'Починаю…'; Android.areaGet(me.lat, me.lon, +$('#ofk').value); };
    $('#ofn').onchange = e => { net = e.target.checked; render(); };
  };
  window.areaState = (d, all, bad, end) => { const s = $('#ofs'), b = $('#ofg'); if (!s) return; s.textContent = end === 1 ? (bad ? `Готово частково: не завантажилось ${bad}. Натисніть ще раз.` : all ? `✓ Завантажено: ${d}` : '✓ Цей район уже є в телефоні') : end === 2 ? 'Зупинено' : `${d} з ${all}`; if (end) { delete b.dataset.on; b.textContent = '📥 Завантажити рельєф'; } };
  X.profile = async (p, name) => {
    const N = 120, pts = []; for (let i = 0; i <= N; i++) pts.push([me.lat + (p.lat - me.lat) * i / N, me.lon + (p.lon - me.lon) * i / N]);
    if (window.Android && Android.elevHave && !Android.elevHave(JSON.stringify(pts)) && !confirm('Рельєфу цієї траси немає в телефоні. Завантажити з інтернету? Сервер побачить квадрати карти приблизно 6 км, але не точні координати й не назви вузлів.')) return;
    const b = $('#mbox2'); if (X.map) X.map.closePopup(); const f = [1, 3].includes(X.val(6, 7)) || X.val(6, 7) === 15 ? 868 : 433;
    b.innerHTML = `<div class="box"><b>⛰ ${esc(name)}</b><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label>Моя антена, м</label><input id="pfa" inputmode="decimal" value="${localStorage.myH || 1.5}"></div><div><label>Антена вузла, м</label><input id="pfb" inputmode="decimal" value="5"></div></div><div id="pfo"><p class="muted">Завантажую рельєф…</p></div></div>`; b.scrollIntoView();
    let el; try { el = await getElev(pts); } catch (e) { $('#pfo').innerHTML = '<p>Не вдалося: ' + esc(e.message) + '</p>'; return; }
    const d = dist(me, p), go = () => { const q = i => Math.max(0, parseFloat($(i).value.replace(',', '.')) || 0), a = q('#pfa'), c = q('#pfb'), clear = h => { const r = profileAnalysis(el, d, h, c, f); return !r.blocked && !r.fres; };
      let h = null; if (!clear(a)) for (let k = Math.ceil(a); k <= 100; k++) if (clear(k)) { h = k; break; }
      $('#pfo').innerHTML = profileSvg(el, d, a, c, f) + (clear(a) ? '' : `<p>${h ? `Щоб траса стала чистою, підніміть свою антену до <b>${h} м</b>.` : 'Навіть 100 м моєї антени не вистачить — потрібен ретранслятор на висоті.'}</p>`); };
    $('#pfa').oninput = $('#pfb').oninput = go; go();
  };
  if (typeof CHANGES === 'object') CHANGES['6.7'] = ['🔒 Meshtastic — лише приватно: MQTT і публічна карта вимикаються, чат тільки в закритих каналах, місце не йде в інтернет', 'Meshtastic: 🆘 SOS із координатами, 📶 тест дальності на карті, 📈 графіки вузлів', 'Карта вузлів без інтернету: рельєф завантажується заздалегідь; профіль траси до вузла з потрібною висотою антени'];
})();
