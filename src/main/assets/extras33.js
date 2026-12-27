// ── 8.5: швидкий старт плати, копія налаштувань, порівняння антен, автовідповідь, стеження за прошивками, друк каналів, копія з паролем, перевірка крок за кроком
(function () {
  const X = window.meshX, {rd, W, g1, str, flt, i32, nm, hex, nodes, patch} = X, $$ = id => document.getElementById(id), droid = k => !!(window.Android && Android[k]), L = localStorage, Z = new Uint8Array(0);
  const J = (k, d) => { try { return JSON.parse(L[k]) || d; } catch (e) { return d; } }, bytes = t => new TextEncoder().encode(t).length, on1 = (i, f) => { const e = $$(i); if (e) e.onclick = f; };
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const when = t => new Date(t).toLocaleString('uk-UA', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}), live = () => X.on() && X.ready && !!X.cfg[6], meshAt = k => X.isOpenPage() && L.meshSub === k;
  const all = (m, s, f) => m.querySelectorAll(s).forEach(f), chk = (id, v, t) => `<label style="display:flex;gap:10px;align-items:center;margin:10px 0"><input type="checkbox" id="${id}" style="width:22px;height:22px;flex:0 0 auto" ${v ? 'checked' : ''}> ${t}</label>`;

  // ---------- 1. Швидкий старт ----------
  const RG = {14: 'Україна 433 МГц', 15: 'Україна 868 МГц'}, own = () => rd(X.own || Z);
  let qt = 'new';
  /** Зміни приватності без радіо й каналів: MQTT, місце. */
  const quiet = () => X.privPlan(0).out.filter(([n, v]) => n === 35 || n === 42 || n === 34 && rd(v)[2]);
  const chOut = raws => { const o = raws.map((r, i) => [33, X.mk(i, i ? 2 : 1, r)]); for (let i = raws.length; i < 8; i++) if (X.chan(i).role) o.push([33, X.mk(i, 0, Z)]); return o; };
  const names = () => { const l = $$('qsl').value.trim(), s = $$('qss').value.trim(); if (!l || !s) return alert('Вкажіть повну й коротку назву'), null; if (bytes(l) > 39) return alert('Повна назва задовга: до 39 латинських або 19 українських літер'), null; if (bytes(s) > 4) return alert('Коротка назва: до 4 латинських або 2 українських літер'), null; return patch(X.own || Z, {2: l, 3: s}); };
  const DIFF = 'Антену до плати прикручено, і вона на цю саму частоту?\n\nПісля запису плата почне передавати. Без антени можна спалити передавач.';
  function start() {
    if (!live()) return alert('Спершу підключіть плату'); const u = names(); if (!u) return; const reg = +$$('qsr').value, g = $$('qsg').value.trim();
    if (!g || bytes(g) > 11) return alert('Назва групи: від 1 до 11 латинських літер (або 5 українських)');
    const has = X.chanList().some(c => c.psk.length > 1); if (has && !confirm('На платі вже є закриті канали. Швидкий старт замінить їх новим.\n\nКопію теперішніх налаштувань я збережу. Продовжити?')) return; if (!confirm(DIFF)) return;
    snapSave('перед швидким стартом'); L.meshLoc = 'lock';
    const lora = patch(X.cfg[6], {1: 1, 2: 0, 7: reg, 8: 3, 9: 1, 10: 0, 104: 1, 105: null}), raw = X.place(W().b(2, crypto.getRandomValues(new Uint8Array(32))).s(3, g).out(), 0);
    delete L.meshGrpNo; L.meshGrp = JSON.stringify({u: __ms.link([{raw}], lora), n: g, reg, t: Date.now(), node: X.my()});
    X.apply([...quiet(), [32, u], ...chOut([raw]), [34, W().b(6, lora).out()]], '🚀 Плату налаштовано: ' + RG[reg] + ', закрита група «' + g + '», місце й MQTT вимкнено.'); qt = 'join'; render();
  }
  /** Друга плата: ті самі канали й радіо з посилання групи. */
  function join(u0, own) {
    if (!live()) return alert('Спершу підключіть плату'); let p; try { p = __ms.parse(u0); } catch (e) { return alert('❌ ' + (/atob/.test(e.message) ? 'Посилання пошкоджене' : e.message)); }
    const l = p.ch.filter(c => c.psk.length > 1), lo = p.lora ? rd(p.lora) : {}, reg = g1(lo, 7); if (!l.length) return alert('У посиланні лише відкриті канали, а чат тільки закритий'); if (!reg) return alert('У посиланні немає частотного діапазону');
    const u = own ? null : names(); if (!own && !u) return; if (!confirm(`${own ? '👥 Ця плата ще не з\'єднана з вашою першою.\n\n' : ''}Канали цієї плати буде замінено на групу «${l.map(c => c.name || 'Основний').join(', ')}».\n\n${DIFF}`)) return; snapSave('перед приєднанням до групи'); L.meshLoc = 'lock';
    const ch = {9: 1, 10: 0}; [1, 2, 3, 4, 5, 7, 8, 11].forEach(n => ch[n] = g1(lo, n) ?? null); const fq = lo[14] ? flt(g1(lo, 14)) : 0;
    X.apply([...quiet(), ...(u ? [[32, u]] : []), ...chOut(l.map(c => c.raw)), [34, W().b(6, X.fput(patch(X.cfg[6], ch), 14, fq)).out()]], own ? '🚀 Плату додано до групи. Після перезапуску телефон познайомить плати.' : '🚀 Плату додано до групи.'); render();
  }
  const qr = (el, u) => { try { const q = qrcode(0, 'L'); q.addData(u); q.make(); el.innerHTML = q.createSvgTag({cellSize: 4, margin: 8, scalable: true}); } catch (e) { el.textContent = 'Задовге посилання для QR'; } };
  const li = (ok, t, h) => `<div style="padding:7px 0;border-bottom:1px solid #22313A">${ok ? '✅' : '⚪'} ${t}${h ? `<div class="muted" style="font-size:13px">${h}</div>` : ''}</div>`;
  X.renderQs = m => {
    const ok = live(), o = ok ? own() : {}, G = J('meshGrp', null), reg = ok ? X.val(6, 7) : 0, au = ok ? X.audit() || [] : [], cl = ok ? X.chanList().filter(c => c.psk.length > 1) : [], call = typeof myCall === 'function' ? myCall() : '', cur = ok ? str(g1(o, 2)) : '', fresh = /^Meshtastic /.test(cur), second = qt === 'join' && G, nl = fresh || !cur ? (call || 'Vuzol') + (second && G.node !== X.my() ? '-2' : '') : cur, ns = fresh || !cur ? (second && G.node !== X.my() ? 'V2' : call ? call.replace(/[^A-Z0-9]/gi, '').slice(-3) : 'V1') : str(g1(o, 3));
    m.insertAdjacentHTML('beforeend', `<div class="form" style="padding-top:0">
    ${ok ? `<div class="box" style="margin:10px 0"><b>${esc(cur || hex(X.my()))}</b>${li(!!reg, reg ? 'Частоту вибрано: ' + (RG[reg] || 'діапазон № ' + reg) : 'Частоту не вибрано: плата мовчить')}${li(!!cl.length, cl.length ? 'Закрита група: ' + cl.map(c => esc(c.name || 'Основний')).join(', ') : 'Закритої групи немає')}${li(!au.length, au.length ? 'Приватність: є що виправити' : 'Приватно: MQTT і місце вимкнено', au.map(esc).join('<br>'))}</div>` : `<div class="box" style="margin:10px 0"><b>${X.on() ? '🟡 Плату підключено, читаю її налаштування…' : 'Спершу підключіть плату'}</b><p class="muted">Bluetooth, кабель або Wi-Fi. Після прошивки «начисто» Bluetooth спитає PIN: він на екрані плати.</p><button class="btn pri" id="qsc">🔌 Підключити</button></div>`}
    <h3>🚀 Налаштувати однією кнопкою</h3><div class="chips" style="padding:0 0 8px"><button class="chip ${qt === 'new' ? 'on' : ''}" data-qt="new">Перша плата, нова група</button><button class="chip ${qt === 'join' ? 'on' : ''}" data-qt="join">Друга плата, та сама група</button></div>
    ${ok ? `<label>Назва плати: ім'я або позивний</label><input id="qsl" value="${esc(nl)}"><label>Коротка: до 4 латинських або 2 українських літер</label><input id="qss" maxlength="4" value="${esc(ns)}">` : ''}
    ${qt === 'new' ? `${ok ? `<label>Частота вашої плати й антени</label><select id="qsr">${[14, 15].map(k => `<option value="${k}" ${(reg || +L.qsReg || 14) === k ? 'selected' : ''}>${RG[k]}</option>`).join('')}</select><label>Назва групи латиницею</label><input id="qsg" maxlength="11" autocapitalize="off" value="${esc((cl[0] && cl[0].name) || 'Group')}"><button class="btn pri" id="qsgo" style="margin-top:12px">🚀 Налаштувати плату</button>` : ''}<p class="muted">Запишеться все разом: діапазон, режим LongFast, 3 стрибки, нова закрита група зі своїм ключем, MQTT вимкнено, місце не передається.</p>`
      : `${G ? `<div class="box" style="margin:8px 0"><b>Група «${esc(G.n)}»</b><div class="muted" style="font-size:13px">${esc(RG[G.reg] || '')} · створено ${when(G.t)}</div>${ok ? '<button class="btn pri" id="qsj" style="margin-top:8px">🚀 Налаштувати цю плату так само</button>' : ''}<button class="btn" id="qsq" style="margin-top:8px">📱 QR для іншого телефона</button><div id="qsi" style="background:#fff;border-radius:12px;margin-top:8px"></div><button class="chip" id="qsx" style="margin-top:8px">🗑 Забути групу на цьому телефоні</button></div><p class="muted">Відключіть першу плату, підключіть другу й натисніть кнопку. QR показуйте лише своїм: хто його має, той читає ваш чат.</p>` : '<p class="muted">Спершу налаштуйте першу плату або вставте посилання групи.</p>'}${ok ? '<label>Або посилання з QR іншої людини</label><input id="qsu" placeholder="https://meshtastic.org/e/#…"><button class="btn" id="qsk" style="margin-top:8px">📥 Приєднати за посиланням</button>' : ''}`}
    ${snapBox(ok)}</div>`);
    on1('qsc', () => X.go('con')); all(m, '[data-qt]', b => b.onclick = () => { qt = b.dataset.qt; render(); }); on1('qsgo', start); on1('qsj', () => { if (G.node === X.my() && !confirm('Схоже, це та сама перша плата. Продовжити?')) return; join(G.u); }); on1('qsk', () => join($$('qsu').value)); on1('qsq', () => { const e = $$('qsi'); if (e.innerHTML) e.innerHTML = ''; else { e.style.padding = '10px'; qr(e, G.u); } }); on1('qsx', () => { if (confirm('Прибрати ключ групи з цього телефона? На самих платах він лишиться.')) { delete L.meshGrp; L.meshGrpNo = 1; render(); } });
    if ($$('qsr')) $$('qsr').onchange = e => L.qsReg = e.target.value; snapBind(m);
  };
  /** Пам'ятаємо групу першої плати, щоб другу приєднати одним дотиком. */
  const keys = () => X.chanList().filter(c => c.psk.length > 1).map(c => c.psk.join()), gKeys = G => { try { return __ms.parse(G.u).ch.filter(c => c.psk.length > 1).map(c => c.psk.join()); } catch (e) { return []; } };
  const foreign = () => { const G = J('meshGrp', null); if (!live() || !G || G.node === X.my()) return null; const g = gKeys(G), k = keys(); if (!g.length) return null; if (!g.some(x => k.includes(x))) return G; try { const p = __ms.parse(G.u), c0 = X.chanList().find(c => c.i === 0) || {}; return p.lora && !X.rfSame(p.lora, p.ch[0].name, X.cfg[6], c0.name) ? {...G, rf: 1} : null; } catch (e) { return null; } };
  X.foreign = foreign; X.grpJoin = () => { const G = J('meshGrp', null); if (G) join(G.u, 1); };
  X.grpNew = reg => { snapSave('перед створенням групи'); L.meshLoc = 'lock'; delete L.meshGrpNo; const lora = patch(X.cfg[6], {1: 1, 2: 0, 7: reg, 8: 3, 9: 1, 104: 1, 105: null}), raw = X.place(W().b(2, crypto.getRandomValues(new Uint8Array(32))).s(3, 'Group').out(), 0);
    L.meshGrp = JSON.stringify({u: __ms.link([{raw}], lora), n: 'Group', reg, t: Date.now(), node: X.my()}); X.apply([...quiet(), ...chOut([raw]), [34, W().b(6, lora).out()]], '🚀 Перша плата готова. Коли зв\'язок відновиться, підключіть другу.'); };
  X.grpCard = () => { const G = foreign(); return G ? `<div class="box" style="margin:10px 0;border:1px solid #5FD3B4"><b>${G.rf ? '📡 Ця плата на іншій частоті, ніж група' : '👥 Ця плата ще не у вашій групі'} «${esc(G.n)}»</b><div class="muted" style="margin:4px 0 8px">Щоб плати чули одна одну, у них мають бути однакові канал і частота.</div><button class="btn pri" onclick="meshX.grpJoin()">🚀 Приєднати до групи</button></div>` : ''; };
  function keepGrp() { const G = J('meshGrp', null), l = live() ? X.chanList().filter(c => c.psk.length > 1) : []; if (!l.length || !X.val(6, 7) || L.meshGrpNo || G && G.node !== X.my()) return; const u = __ms.link(l, X.cfg[6]); if (!G || G.u !== u) L.meshGrp = JSON.stringify({u, n: l[0].name || 'Group', reg: X.val(6, 7), t: Date.now(), node: X.my()}); }
  // сторінка чекає на читання вузла
  const oc = X.onCfg; X.onCfg = () => { if (oc) oc(); keepGrp(); if (meshAt('qs') || meshAt('ant')) render(); };

  // ---------- 2. Копія налаштувань вузла ----------
  const snaps = () => J('meshSnaps', []), CF = [1, 2, 3, 4, 5, 6, 7, 8], MN = k => k !== '1';
  function snapSave(why) {
    if (!live()) return null; const s = {t: Date.now(), n: str(g1(own(), 2)) || hex(X.my()), id: X.my(), why: why || '', own: X.own ? b64(X.own) : '', cfg: {}, mod: {}, ch: []};
    CF.forEach(k => { if (X.cfg[k]) s.cfg[k] = b64(X.cfg[k]); }); for (const k in X.mod) if (MN(k)) s.mod[k] = b64(X.mod[k]); X.chanList().forEach(c => { if (c.psk.length > 1) s.ch.push(b64(c.raw)); });
    const l = snaps(), same = l[0] && l[0].id === s.id && JSON.stringify([l[0].own, l[0].cfg, l[0].mod, l[0].ch]) === JSON.stringify([s.own, s.cfg, s.mod, s.ch]); if (same) { l[0].t = s.t; l[0].why = s.why; } else l.unshift(s); L.meshSnaps = JSON.stringify(l.slice(0, 8)); return s;
  }
  X.snapAuto = () => { try { return snapSave('перед прошивкою'); } catch (e) { return null; } };
  function snapBack(s) {
    if (!live()) return alert('Спершу підключіть плату'); if (s.id !== X.my() && !confirm('Це копія з іншої плати. Дві плати з однаковими ключами заважатимуть одна одній, тому особисті ключі не переноситиму: лише канали, радіо й налаштування. Продовжити?')) return;
    const reg = s.cfg[6] ? g1(rd(un(s.cfg[6])), 7) || 0 : 0; if (!confirm(`Записати на плату налаштування від ${when(s.t)}?\n\nКанали: ${s.ch.length}. ${RG[reg] || ''}\nMQTT і передавання місця лишаться вимкненими.\n\nАнтену прикручено?`)) return;
    const out = quiet().filter(([n, v]) => n !== 34 || !s.cfg[2]), other = s.id !== X.my(); if (s.own && !other) { const o = rd(un(s.own)); out.push([32, patch(X.own || Z, {2: str(g1(o, 2)), 3: str(g1(o, 3))})]); }
    for (const [k, v] of Object.entries(s.cfg)) { if (k === '8' && other) continue; let u = un(v); if (k === '2') u = patch(u, {2: null, 3: null, 4: null, 13: null}); out.push([34, W().b(+k, u).out()]); }
    for (const [k, v] of Object.entries(s.mod)) if (MN(k)) out.push([35, W().b(+k, un(v)).out()]); if (s.ch.length) out.push(...chOut(s.ch.map(un))); L.meshLoc = 'lock';
    X.apply(out, '↩ Налаштування повернуто.' + (s.ch.length ? '' : ' Закритих каналів у копії не було, тож натисніть «🚀 Налаштувати плату».'));
  }
  function snapBox(ok) {
    const l = snaps(); return `<h3>💾 Копія налаштувань</h3><p class="muted">Назва, канали з ключами, радіо та решта налаштувань плати. Перед прошивкою з цього застосунку копія робиться сама, якщо плату підключено.</p>${ok ? '<button class="btn" id="snm">💾 Зберегти теперішні</button>' : ''}${l.map((s, i) => `<div class="freq" style="margin-top:6px;flex-wrap:wrap;gap:6px"><div><b>${esc(s.n)}</b><div class="muted" style="font-size:13px">${when(s.t)}${s.why ? ' · ' + esc(s.why) : ''} · каналів: ${s.ch.length}</div></div><div style="display:flex;gap:6px"><button class="chip" data-sb="${i}" ${ok ? '' : 'disabled'}>↩ Повернути</button><button class="chip" data-se="${i}" aria-label="Зберегти у файл">📤</button><button class="chip" data-sd="${i}" aria-label="Видалити">✕</button></div></div>`).join('')}<button class="chip" id="sni" style="margin-top:8px">📂 Відкрити файл налаштувань</button>`;
  }
  function snapBind(m) {
    on1('snm', () => { snapSave('вручну'); render(); }); all(m, '[data-sb]', b => b.onclick = () => snapBack(snaps()[+b.dataset.sb])); all(m, '[data-sd]', b => b.onclick = () => { if (!confirm('Видалити копію? Ключі каналів із неї не відновити.')) return; const l = snaps(); l.splice(+b.dataset.sd, 1); L.meshSnaps = JSON.stringify(l); render(); });
    all(m, '[data-se]', b => b.onclick = async () => { const s = snaps()[+b.dataset.se], p = await pass('Пароль для файлу', 'У файлі ключі вашого чату, тому він зберігається лише з паролем.', true); if (p) save(`mesh-${new Date(s.t).toISOString().slice(0, 10)}.repx`, await enc(JSON.stringify({type: 'mesh-node', v: 1, s}), p)); });
    on1('sni', () => pickFile(async t => { const j = await opened(t); if (!j) return; if (j.type !== 'mesh-node' || !j.s || !j.s.cfg || !Array.isArray(j.s.ch)) return alert('Це не файл налаштувань плати'); L.meshSnaps = JSON.stringify([j.s, ...snaps()].slice(0, 8)); render(); }));
  }

  // ---------- 9. Файл із паролем ----------
  const IT = 310000; const key = async (p, salt, it, use) => crypto.subtle.deriveKey({name: 'PBKDF2', hash: 'SHA-256', salt, iterations: it}, await crypto.subtle.importKey('raw', new TextEncoder().encode(p.normalize('NFC')), 'PBKDF2', false, ['deriveKey']), {name: 'AES-GCM', length: 256}, false, [use]);
  async function enc(text, p) { const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), c = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, await key(p, salt, IT, 'encrypt'), new TextEncoder().encode(text)); return JSON.stringify({type: 'repeaters-enc', v: 1, it: IT, salt: b64(salt), iv: b64(iv), ct: b64(new Uint8Array(c))}); }
  async function dec(j, p) { if (!(j.it >= 1e4 && j.it <= 5e6)) throw new Error('bad'); return new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: un(j.iv)}, await key(p, un(j.salt), j.it, 'decrypt'), un(j.ct))); }
  const isEnc = t => { try { const j = JSON.parse(t); return j && j.type === 'repeaters-enc' ? j : null; } catch (e) { return null; } };
  const save = (n, t) => droid('shareFile') ? Android.shareFile(n, t) : dl(n, t);
  /** Вікно пароля; twice — з повтором. */
  const pass = (t, note, twice) => new Promise(done => {
    if (!(window.crypto && crypto.subtle)) { alert('Цей телефон не підтримує шифрування файлів. Оновіть Android System WebView.'); return done(null); }
    const d = document.createElement('div'); d.id = 'pwd'; d.style.cssText = 'position:fixed;inset:0;background:#000b;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
    d.innerHTML = `<div class="box" style="max-width:420px;width:100%;margin:0"><b>🔐 ${esc(t)}</b><p class="muted">${note}</p><input id="pw1" type="password" placeholder="Пароль" autocomplete="off">${twice ? '<input id="pw2" type="password" placeholder="Ще раз" autocomplete="off" style="margin-top:8px"><p class="muted" style="font-size:13px">Від 8 знаків. Забутий пароль відновити неможливо.</p>' : ''}<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px"><button class="btn" id="pwx">Скасувати</button><button class="btn pri" id="pwo">Далі</button></div></div>`;
    document.body.appendChild(d); $$('pw1').focus(); const end = v => { d.remove(); done(v); }; $$('pwx').onclick = () => end(null);
    $$('pwo').onclick = () => { const p = $$('pw1').value; if (!p) return; if (twice && p.length < 8) return alert('Закоротко: треба від 8 знаків'); if (twice && p !== $$('pw2').value) return alert('Паролі не збігаються'); end(p); };
  });
  async function decAsk(j) { for (;;) { const p = await pass('Файл захищено паролем', 'Введіть пароль, з яким його зберігали.'); if (p === null) return null; try { return await dec(j, p); } catch (e) { alert('Пароль не підходить або файл пошкоджено'); } } }
  async function opened(t) { const j = isEnc(t); if (j) { t = await decAsk(j); if (t === null) return null; } try { return JSON.parse(t); } catch (e) { alert('Файл пошкоджено'); return null; } }
  window.__enc = {enc, dec, isEnc};
  const up0 = __bk.unpack; __bk.unpack = t => { const j = isEnc(t); return j ? decAsk(j).then(x => x === null ? undefined : up0(x)) : up0(t); };
  function encUi() {
    const e = $$('fbexp'); if (!e || $$('fben')) return; const row = e.parentElement; row.insertAdjacentHTML('beforebegin', '<button class="btn pri" id="fben" style="margin-bottom:8px">🔐 Копія всього з паролем</button><p class="muted" style="font-size:13px;margin:0 0 10px">Канали рації, пам\'ять ATS Mini, налаштування й ключі плат, чати, журнал. Без пароля файл не відкрити, тож його можна тримати в хмарі. Прошивок і записів звуку в ньому немає. Відновлення — та сама кнопка «Відновити з файлу».</p>');
    $$('fben').onclick = async () => { const p = await pass('Пароль для копії', 'Ним буде зашифровано весь файл.', true); if (!p) return; const b = $$('fben'); b.textContent = 'Шифрую…'; try { save('repeaters-' + new Date().toISOString().slice(0, 10) + '.repx', await enc(await __bk.pack(false), p)); L.encAt = Date.now(); } catch (x) { alert('Не вдалося: ' + x.message); } b.textContent = '🔐 Копія всього з паролем'; };
  }

  // ---------- 3. Порівняння антен ----------
  const AN = () => J('meshAnt', []); let run = null, aT = 0, aa = 0, ab = 1; const PER = 10;
  const med = a => { const s = a.filter(x => x != null).sort((x, y) => x - y); return s.length ? s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2 : null; };
  const f1 = v => v == null ? '—' : (Math.round(v * 10) / 10).toString().replace('.', ',');
  function aPing() {
    const r = run; if (!r) return; if (r.w) { r.w = null; } if (r.k >= r.N || !X.on()) return aEnd(!X.on()); const id = X.rnd(); r.k++; r.w = id;
    X.send(W().b(1, W().f32(2, r.n).v(3, X.ch0()).b(4, W().v(1, 256).s(2, 'ant').out()).f32(6, id).v(10, 1).out()).out()); aUi(); r.t = setTimeout(aPing, PER * 1000);
  }
  function aEnd(lost) {
    const r = run; if (!r) return; clearTimeout(r.t); run = null; if (droid('keepOn')) Android.keepOn(false);
    if (r.k >= 5) { const l = AN(); l.push({n: r.n, a: r.a, t: Date.now(), k: r.k, ok: r.s.length, rel: r.rel, snr: med(r.s), rssi: med(r.r)}); L.meshAnt = JSON.stringify(l.slice(-20)); const q = l.slice(-20); ab = q.length - 1; for (let i = ab - 1; i >= 0; i--) if (q[i].n === r.n && q[i].a !== r.a) { aa = i; break; } if (navigator.vibrate) navigator.vibrate([80, 60, 80]); } if (lost) alert('Зв\'язок із платою зник, вимір зупинено.'); if (meshAt('ant')) render();
  }
  const oa = X.onAck; X.onAck = (id, er, from, p) => { if (oa) oa(id, er, from, p); const r = run; if (!r || r.w !== id || er || from !== r.n) return; r.w = null; const hop = p[15] ? g1(p, 15) - (g1(p, 9) || 0) : 0; if (hop) r.rel++; else { r.s.push(p[8] ? flt(g1(p, 8)) : null); r.r.push(p[12] ? i32(g1(p, 12)) : null); } aUi(); };
  const aUi = () => { const e = $$('aas'), r = run; if (e && r) e.innerHTML = `📡 Запит ${r.k} з ${r.N}, відповідей ${r.s.length}${r.rel ? `, через ретранслятор ${r.rel}` : ''}<br>Сигнал/шум: <b>${f1(med(r.s))} дБ</b>, рівень: <b>${f1(med(r.r))} дБм</b>`; };
  function verdict(a, b) {
    const pa = a.ok / a.k * 100, pb = b.ok / b.k * 100, d = a.snr != null && b.snr != null ? b.snr - a.snr : null, dr = a.rssi != null && b.rssi != null ? b.rssi - a.rssi : null; let t;
    if (Math.abs(pb - pa) >= 25) t = `Краща «${pb > pa ? b.a : a.a}»: відповідей ${Math.round(Math.max(pa, pb))} % проти ${Math.round(Math.min(pa, pb))} %`; else if (d == null) t = 'Замало відповідей для висновку'; else { const x = Math.abs(d) >= 2 ? d : dr != null && Math.abs(dr) >= 3 ? dr : 0; t = x ? `Краща «${x > 0 ? b.a : a.a}» приблизно на ${Math.round(Math.abs(x))} дБ` : 'Різниці майже немає'; }
    return `<b>${esc(t)}</b><table style="width:100%;margin-top:8px;border-collapse:collapse;font-size:14px"><tr class="muted"><td></td><td>А: ${esc(a.a)}</td><td>Б: ${esc(b.a)}</td></tr><tr><td>Відповідей</td><td>${a.ok} з ${a.k}</td><td>${b.ok} з ${b.k}</td></tr><tr><td>Сигнал/шум</td><td>${f1(a.snr)} дБ</td><td>${f1(b.snr)} дБ</td></tr><tr><td>Рівень</td><td>${f1(a.rssi)} дБм</td><td>${f1(b.rssi)} дБм</td></tr></table>`;
  }
  X.renderAnt = m => {
    const ns = Object.keys(nodes).filter(n => +n !== X.my()).sort((a, b) => (nodes[b].heard || 0) - (nodes[a].heard || 0)), l = AN(); if (!ns.includes(String(aT))) aT = +ns[0] || 0; const a = l[aa], b = l[ab], cmp = a && b && aa !== ab;
    m.insertAdjacentHTML('beforeend', `<div class="form" style="padding-top:0"><p class="muted">Другу плату залиште на місці, краще далі: в іншій кімнаті чи надворі. Виміряйте з однією антеною, змініть її або висоту, виміряйте знову. Стійте на тому самому місці. Антену міняйте лише на вимкненій платі.</p>
    <label>Плата, яка відповідає</label><select id="aan" ${run ? 'disabled' : ''}>${ns.map(n => `<option value="${n}" ${+n === aT ? 'selected' : ''}>${esc(nm(+n))}</option>`).join('') || '<option value="0">інших плат ще не чути</option>'}</select>
    <label>Що міряємо</label><input id="aai" list="aal" value="${esc(L.meshAnm || '')}" placeholder="напр. штатна, спіраль, на щоглі" ${run ? 'disabled' : ''}><datalist id="aal">${[...new Set(l.map(x => x.a))].map(x => `<option>${esc(x)}</option>`).join('')}</datalist>
    <label>Скільки запитів</label><select id="aak" ${run ? 'disabled' : ''}><option value="10">10 — близько двох хвилин</option><option value="20" ${L.meshAk === '20' ? 'selected' : ''}>20 — точніше, понад три хвилини</option></select>
    <button class="btn ${run ? 'red' : 'pri'}" id="aag" style="margin-top:12px">${run ? '⏹ Зупинити' : '📐 Виміряти'}</button><div class="box" id="aas" style="margin:10px 0">${X.on() ? 'Готово до виміру' : 'Спершу підключіть плату на вкладці «Зв\'язок і вузли»'}</div>
    ${l.length ? `<h3>Виміри</h3>${l.map((x, i) => `<div class="freq" style="margin-top:6px;flex-wrap:wrap;gap:6px"><div><b>${esc(x.a)}</b><div class="muted" style="font-size:13px">${when(x.t)} · ${esc(nm(x.n))} · ${x.ok} з ${x.k} · ${f1(x.snr)} дБ${x.rel ? ' · частина йшла через ретранслятор' : ''}</div></div><div style="display:flex;gap:6px"><button class="chip ${aa === i ? 'on' : ''}" data-aa="${i}">А</button><button class="chip ${ab === i ? 'on' : ''}" data-ab="${i}">Б</button><button class="chip" data-ax="${i}" aria-label="Видалити">✕</button></div></div>`).join('')}` : ''}
    ${cmp ? `<h3>Порівняння</h3><div class="box">${verdict(a, b)}${a.n !== b.n ? '<p class="muted">⚠ Відповідали різні плати, порівняння неточне.</p>' : ''}</div><p class="muted">Різниця до 2 дБ може бути випадковою. Для певності поміряйте кожну антену двічі.</p>` : ''}</div>`);
    aUi(); $$('aan').onchange = e => aT = +e.target.value; $$('aai').onchange = e => L.meshAnm = e.target.value.trim();
    $$('aag').onclick = () => { if (run) return aEnd(); if (!X.on()) return alert('Спершу підключіть плату'); if (!aT) return alert('Немає плати, яка відповідала б'); const n = $$('aai').value.trim(); if (!n) return alert('Назвіть антену, щоб потім порівняти'); if (!X.guard()) return; L.meshAnm = n; L.meshAk = $$('aak').value; run = {n: aT, a: n, N: +$$('aak').value, k: 0, s: [], r: [], rel: 0}; if (droid('keepOn')) Android.keepOn(true); render(); aPing(); };
    all(m, '[data-aa]', b => b.onclick = () => { aa = +b.dataset.aa; render(); }); all(m, '[data-ab]', b => b.onclick = () => { ab = +b.dataset.ab; render(); }); all(m, '[data-ax]', b => b.onclick = () => { if (!confirm('Видалити вимір?')) return; const q = AN(); q.splice(+b.dataset.ax, 1); L.meshAnt = JSON.stringify(q); aa = 0; ab = 1; render(); });
  };

  // ---------- 5. Автовідповідь ----------
  const AU = () => J('meshAuto', {}), TX = ['За кермом, відповім пізніше', 'Зайнятий, відповім згодом', 'Сплю, відповім уранці', 'Телефон не при мені'], auOn = () => { const a = AU(); return !!a.on && (!a.till || a.till > Date.now()); }, said = {}, MARK = '🤖 ';
  const ot = X.onText; X.onText = (from, txt, o, p) => {
    if (ot) ot(from, txt, o, p); if (!p || !auOn() || from === X.my() || txt.startsWith(MARK) || /🆘|\bSOS\b/i.test(txt) || Date.now() - p.t > 6e5) return; const dm = p.to === X.my(), a = AU(); if (!dm && !a.grp) return;
    if (Date.now() - (said[from] || 0) < 18e5) return; said[from] = Date.now(); setTimeout(() => { if (!auOn() || !X.on() || !X.isClosed(X.ch0()) || (X.audit() || [1]).length) { delete said[from]; return; } X.sendText(MARK + a.txt, from); }, 3000 + Math.random() * 4000);
  };
  function autoUi(m) {
    const f = m.querySelector('.form'); if (!f || $$('mau') || !$$('mcl')) return; const a = AU(), o = auOn();
    f.insertAdjacentHTML('afterend', `<div class="form" style="padding-top:0;padding-bottom:8px"><button class="chip ${o ? 'on' : ''}" id="mau">🤖 Автовідповідь: ${o ? esc(a.txt) + (a.till ? ', до ' + new Date(a.till).toLocaleTimeString('uk-UA', {hour: '2-digit', minute: '2-digit'}) : '') : 'вимкнено'}</button><div id="mab"></div></div>`);
    $$('mau').onclick = () => { const b = $$('mab'); if (b.innerHTML) return void (b.innerHTML = ''); b.innerHTML = `<div class="box" style="margin-top:8px"><div class="chips" style="padding:0">${TX.map(x => `<button class="chip" data-ax1="${x}">${x}</button>`).join('')}</div><label>Текст</label><input id="maa" maxlength="80" value="${esc(a.txt || TX[0])}"><label>Як довго</label><select id="mah"><option value="1">1 година</option><option value="3">3 години</option><option value="8">8 годин</option><option value="0">доки не вимкну</option></select>${chk('mag', a.grp, 'Відповідати й на повідомлення в групі')}<p class="muted">Відповідь іде особисто автору, одному не частіше ніж раз на пів години. На SOS і на чужу автовідповідь не відповідає. Застосунок має працювати, хоча б згорнутий.</p>${o ? '<button class="btn" id="mao" style="margin-bottom:8px">⏹ Вимкнути</button>' : ''}<button class="btn pri" id="mas">🤖 Увімкнути</button></div>`;
      all(b, '[data-ax1]', x => x.onclick = () => $$('maa').value = x.dataset.ax1); on1('mao', () => { L.meshAuto = JSON.stringify({...a, on: 0}); render(); }); $$('mas').onclick = () => { const t = $$('maa').value.trim(), h = +$$('mah').value; if (!t) return alert('Напишіть текст'); for (const k in said) delete said[k]; L.meshAuto = JSON.stringify({on: 1, txt: t, till: h ? Date.now() + h * 36e5 : 0, grp: $$('mag').checked ? 1 : 0}); render(); }; };
  }

  // ---------- 4. Нові прошивки ----------
  const OWN = 'radarpavel99-source/repeaters-ua', FW = () => J('fwW', {}), newer = window.__newer, mine = {mesh: /^mesh-ua/, ats: /^ats-ua/};
  const KIND = {radio: ['📻', 'Рація Quansheng'], mesh: ['🕸', 'Плата LoRa']}, cat = k => k === 'mesh' ? [{r: 'meshtastic/firmware', n: 'Meshtastic офіційний'}, ...__mfw.all().filter(x => !x.set && !x.link)] : [...__cat.RAD.k1.L, ...__cat.RAD.k5.L.filter(x => !__cat.RAD.k1.L.some(y => y.r === x.r))].filter(x => !x.link);
  const relUrl = r => 'https://api.github.com/repos/' + r + '/releases?per_page=' + (r === OWN ? 100 : 10), num = t => (String(t).match(/\d+/g) || []);
  async function news(k, x) { const l = JSON.parse(await fetchText(relUrl(x.r))).filter(y => !y.draft && (x.r !== OWN || mine[k].test(y.tag_name))); return l.find(y => !y.prerelease) || l[0] || null; }
  const isNew = (x, n) => !!n && (x.t ? n.tag_name !== x.t && (num(n.tag_name).length && num(x.t).length ? newer(n.tag_name, x.t) : new Date(n.published_at) > new Date(x.d || 0)) : new Date(n.published_at) > new Date(x.d || 0));
  let wBusy = false; async function fwCheck(manual) {
    const w = FW(), ks = Object.keys(KIND).filter(k => w[k]); if (!ks.length || wBusy || !manual && Date.now() - (+L.fwWT || 0) < 864e5) return; wBusy = true; let bad = '', fresh = 0;
    for (const k of ks) try { const n = await news(k, w[k]), c = FW(); if (!c[k] || c[k].r !== w[k].r) continue; if (isNew(c[k], n)) { const t = __cat.plain(n.body || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 5).join('\n').slice(0, 400); if (!c[k].nw || c[k].nw.t !== n.tag_name) fresh++; c[k].nw = {t: n.tag_name, d: n.published_at, b: t}; } else delete c[k].nw; L.fwW = JSON.stringify(c); } catch (e) { bad = e.message; }
    wBusy = false; if (!bad) L.fwWT = Date.now(); if (fresh && !manual && document.hidden && droid('meshNote')) Android.meshNote('🔔 Є нова прошивка', 'Відкрийте «Нові прошивки»'); if (tab === 'home' || tab === 'more' && msub === 'fwn') render(); if (manual) alert(bad ? 'Не вдалося перевірити: ' + bad : Object.values(FW()).some(x => x.nw) ? 'Є новіша версія.' : 'У вас найновіші версії.');
  }
  window.__fwn = {check: fwCheck, isNew};
  const goFw = (k, r) => { if (k === 'mesh') { tab = 'more'; __lora.go(__mfw.sysOf(r)); if (r !== 'meshtastic/firmware' && L.mfBoard) setTimeout(() => { const s = __cat.st('mesh'); if (s.open !== r) __cat.open('mesh', r); }, 100); } else { tab = 'more'; msub = 'fw'; render(); } };
  const nwBox = (k, x, home) => `<div class="box" style="margin:8px ${home ? '16px' : 0};border:1px solid #5FD3B4"><b>${KIND[k][0]} Нова прошивка: ${esc(x.n)} ${esc(x.nw.t)}</b><div class="muted" style="font-size:13px">${new Date(x.nw.d).toLocaleDateString('uk-UA')}</div>${x.nw.b && !home ? `<div style="font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere;margin-top:6px">${esc(x.nw.b)}</div><button class="chip" data-nt="${k}" style="margin-top:6px">🌐 Перекласти опис</button>` : ''}<div style="display:flex;gap:8px;margin-top:8px"><button class="btn pri" data-ng="${k}">${home ? 'Подивитися' : 'До прошивки'}</button><button class="btn" data-ns="${k}">Уже стоїть</button></div></div>`;
  const nwBind = (m, home) => { all(m, '[data-ng]', b => b.onclick = () => { if (home) { tab = 'more'; msub = 'fwn'; detail = null; render(); } else goFw(b.dataset.ng, FW()[b.dataset.ng].r); }); all(m, '[data-ns]', b => b.onclick = () => { const w = FW(), x = w[b.dataset.ns]; x.t = x.nw.t; x.d = x.nw.d; delete x.nw; L.fwW = JSON.stringify(w); render(); }); all(m, '[data-nt]', b => b.onclick = () => { const u = 'https://translate.google.com/?sl=auto&tl=uk&op=translate&text=' + encodeURIComponent(FW()[b.dataset.nt].nw.b); droid('openUrl') ? Android.openUrl(u) : window.open(u); }); };
  function fwnPage(m) {
    const w = FW(), at = J('atsFw', null), an = J('atsNew', null);
    m.innerHTML = moreTabs() + `<div class="form"><p class="muted">Виберіть, що у вас стоїть. Раз на день, коли застосунок відкрито, він подивиться, чи не вийшла новіша версія. Назовні йде лише запит до GitHub, без ваших даних.</p>
    ${Object.entries(KIND).map(([k, [ic, n]]) => { const x = w[k], c = cat(k); return `<h3>${ic} ${n}</h3><select data-nw="${k}"><option value="">не стежити</option>${c.map(y => `<option value="${esc(y.r)}" ${x && x.r === y.r ? 'selected' : ''}>${esc(y.n)}</option>`).join('')}</select>${x ? `<label>Версія, що стоїть зараз</label><input data-nv="${k}" value="${esc(x.t || '')}" placeholder="не знаю — рахувати від сьогодні">${x.nw ? nwBox(k, x) : `<p class="muted">Новішої не знайдено.</p>`}` : ''}`; }).join('')}
    <h3>📻 ATS Mini</h3><p class="muted">${at ? `Стежу за «${esc(at.n || at.r)}» ${esc(at.t || '')}${an ? `. <b>Вийшла ${esc(an.t)}</b>` : ''}` : 'Поки не стежу.'}</p><button class="btn" id="nwa">Відкрити прошивки ATS Mini</button><button class="btn pri" id="nwc" style="margin-top:12px">🔄 Перевірити зараз</button><p class="muted">Опис змін пишуть автори, здебільшого англійською.</p></div>`;
    all(m, '[data-nw]', s => s.onchange = () => { const k = s.dataset.nw, q = FW(), y = cat(k).find(z => z.r === s.value); if (!y) delete q[k]; else { let t = ''; if (k === 'mesh' && y.r === 'meshtastic/firmware' && X.on() && X.fw && X.fw()) t = 'v' + String(X.fw()).replace(/^v/, ''); if (k === 'radio') { const f = J('radioFw', {}).fw || '', v = f.match(/v?\d+\.\d+(\.\d+)?/); if (v && /f4hwn/i.test(f) && /f4hwn/i.test(y.n)) t = v[0]; } q[k] = {r: y.r, n: y.n, t: t === 'v' ? '' : t, d: new Date().toISOString()}; } L.fwW = JSON.stringify(q); render(); });
    all(m, '[data-nv]', e => e.onchange = () => { const q = FW(); q[e.dataset.nv].t = e.value.trim(); delete q[e.dataset.nv].nw; L.fwW = JSON.stringify(q); }); on1('nwc', () => { delete L.fwWT; fwCheck(true); }); on1('nwa', () => { tab = 'more'; msub = 'ats'; if (window.__ats && __ats.go) __ats.go('fw'); render(); }); nwBind(m);
  }

  // ---------- 8. Друк каналів ----------
  const PR = {src: 'cur', big: 0, all: 0, two: 0, tx: 1, call: 1};
  const srcs = () => [['cur', 'Рація, зчитані канали'], ...Object.keys(sets).map(k => ['s:' + k, 'Набір «' + k + '»'])], list = () => PR.src === 'cur' ? allChans() : (sets[PR.src.slice(2)] || []).map((c, i) => ({...c, n: c.n || i + 1}));
  const hz = v => (+v).toFixed(5).replace(/(\.\d{3}\d*?)0+$/, '$1');
  function prHtml(l) {
    const c = PR.call && typeof myCall === 'function' ? myCall() : '', H = ['№', 'Назва', 'Прийом', ...(PR.tx ? ['Передача'] : ['Зсув']), 'Тон', 'Режим', 'Потужн.'], row = x => `<tr><td class="n">${x.n}</td><td><b>${esc(x.name || '')}</b></td><td>${hz(x.rx)}</td><td>${x.txoff ? 'лише прийом' : PR.tx ? hz(x.rx + (x.off || 0)) : x.off ? (x.off > 0 ? '+' : '') + x.off : ''}</td><td>${esc(toneShort(x.tone) || '')}</td><td>${x.am ? 'AM' : x.narrow ? 'NFM' : 'FM'}</td><td>${x.txoff ? '' : ['мала', 'середня', 'велика'][x.power] || ''}</td></tr>`;
    const tb = q => `<table><thead><tr>${H.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${q.map(row).join('')}</tbody></table>`, h = Math.ceil(l.length / 2);
    return `<html lang="uk"><head><meta charset="utf-8"><title>Канали</title><style>@page{size:A4;margin:12mm}body{font:${PR.big ? 15 : PR.two ? 9 : 11}px sans-serif;color:#000;background:#fff;margin:0}h1{font-size:${PR.big ? 22 : 17}px;margin:0 0 6px}table{border-collapse:collapse;width:100%}thead{display:table-header-group}tr{page-break-inside:avoid}td,th{border:1px solid #888;padding:${PR.big ? '5px 7px' : '2px 4px'};text-align:left}th{background:#e8e8e8}.n{text-align:right;width:1%}tbody tr:nth-child(even){background:#f5f5f5}.two{display:flex;gap:10px;align-items:flex-start}.two table{width:50%}</style></head><body><h1>${esc(PR.src === 'cur' ? 'Канали рації' : PR.src.slice(2))}${c ? ' · ' + esc(c) : ''}</h1><div style="margin-bottom:6px">${new Date().toLocaleDateString('uk-UA')} · каналів: ${l.length} · частоти в МГц</div>${PR.two && l.length > 1 ? `<div class="two">${tb(l.slice(0, h))}${tb(l.slice(h))}</div>` : tb(l)}</body></html>`;
  }
  function prPage(m) {
    if (!srcs().some(x => x[0] === PR.src)) PR.src = 'cur'; const l = list();
    m.innerHTML = moreTabs() + `<div class="form"><label>Що друкувати</label><select id="prs">${srcs().map(([k, n]) => `<option value="${esc(k)}" ${k === PR.src ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>${chk('prb', PR.big, 'Великі літери')}${chk('pr2', PR.two, 'У дві колонки, дрібно (щоб носити з собою)')}${chk('prt', PR.tx, 'Частота передачі замість зсуву')}${chk('prc', PR.call, 'Мій позивний угорі')}
    <button class="btn pri" id="prg" ${l.length ? '' : 'disabled'}>🖨 Друк або PDF (${l.length})</button><p class="muted">${l.length ? 'Відкриється вікно друку Android. Угорі, де вибирають принтер, виберіть «Зберегти як PDF».' : 'Каналів немає. Спершу зчитайте рацію або виберіть набір.'}</p></div>${l.length ? '<iframe id="prv" title="Перегляд" sandbox style="width:calc(100% - 32px);height:60vh;margin:0 16px;border:0;border-radius:12px;background:#fff"></iframe>' : ''}`;
    if ($$('prv')) $$('prv').srcdoc = prHtml(l); $$('prs').onchange = e => { PR.src = e.target.value; render(); }; [['prb', 'big'], ['pr2', 'two'], ['prt', 'tx'], ['prc', 'call']].forEach(([i, k]) => $$(i).onchange = e => { PR[k] = e.target.checked ? 1 : 0; if (k === 'big' && PR.big) PR.two = 0; if (k === 'two' && PR.two) PR.big = 0; render(); });
    $$('prg').onclick = () => { const h = prHtml(l); if (droid('printHtml')) Android.printHtml('Канали', h); else { const w = window.open(''); w.document.write(h); w.print(); } };
  }
  printChannels = () => { PR.src = 'cur'; tab = 'more'; msub = 'prt'; detail = null; render(); };

  // ---------- 10. Перевірка крок за кроком ----------
  const GO = (s, k) => () => { tab = s === 'radio' ? 'radio' : 'more'; detail = null; if (s !== 'radio') msub = s; if (s === 'mesh' && k) return X.go(k); render(); }, rfw = () => J('radioFw', null);
  const ST = [
    ['r1', '📻 Рація: зв\'язок', 'Увімкніть рацію звичайно, під\'єднайте кабель і натисніть кнопку. Нічого не записується.', ['🔌 Перевірити рацію', () => { if (!droid('radioCheck')) return alert('Працює лише в застосунку на телефоні'); rlog = []; Android.radioCheck(); }], () => { const r = rfw(); return r && Date.now() - r.t < 864e5 ? 'Рація відповіла: ' + r.fw : ''; }],
    ['r2', '📻 Рація: зчитати й записати', 'Зчитайте канали, змініть назву одного, запишіть. Вимкніть і ввімкніть рацію. Чи видно на її екрані нову назву, а решта каналів на місці?', ['Відкрити рацію', GO('radio')]],
    ['a1', '📻 ATS Mini: зв\'язок', 'На приймачі: Settings → USB Port або Bluetooth → Ad hoc. Підключіться. Чи показує телефон ту саму частоту, що й приймач?', ['Відкрити ATS Mini', GO('ats')], () => window.__ats && __ats.on && __ats.on() ? 'Приймач на зв\'язку' : ''],
    ['a2', '📻 ATS Mini: керування', 'Змініть частоту й гучність із телефона. Чи змінилося на приймачі?', ['Відкрити ATS Mini', GO('ats')]],
    ['m1', '🕸 Плата: прошивка', 'Якщо шили плату з цього застосунку: чи вмикається екран, чи пише назву й версію? На українській збірці попросіть надіслати «Привіт, їжаче ґ є» і гляньте на екран плати.', ['Прошивки плат', GO('mesh', 'fw')]],
    ['m2', '🕸 Плата: зв\'язок', 'Підключіть плату по Bluetooth. PIN — на її екрані.', ['Підключити', GO('mesh', 'con')], () => live() ? 'Плата на зв\'язку, налаштування прочитано' : ''],
    ['m3', '🔒 Плата: приватність', 'На вкладці «Старт» мають бути три зелені позначки.', ['Відкрити «Старт»', GO('mesh', 'qs')], () => live() && X.audit() && !X.audit().length && X.val(6, 7) ? 'Приватність увімкнено, частоту вибрано' : ''],
    ['m4', '💬 Дві плати: повідомлення', 'Надішліть повідомлення з однієї плати на іншу. Чи дійшло, чи з\'явилося «✓✓ доставлено»?', ['Відкрити чат', GO('mesh', 'chat')]],
    ['m5', '🔔 Сповіщення у фоні', 'Згорніть застосунок, хай надішлють вам повідомлення. Чи прийшло сповіщення?', null],
    ['b1', '🔐 Копія з паролем', 'Налаштування → «Копія всього з паролем». Збережіть файл, тоді відновіть його. Чи все на місці?', ['Налаштування', GO('set')], () => +L.encAt ? 'Файл створено ' + when(+L.encAt) : '']
  ], GC = () => J('gchk', {}), RS = {y: '✅ Працює', n: '⚠ Не працює', s: '⏭ Немає чи пропускаю'};
  let gi = null; const gTxt = () => ['', 'Перевірка крок за кроком:', ...ST.map(([k, n, , , au]) => { const v = GC()[k] || {}, a = au && au(); return `${n.replace(/^\S+ /, '')}: ${v.r ? RS[v.r].replace(/^\S+ /, '') : 'не перевірено'}${a && !v.a ? ' [зараз: ' + a + ']' : ''}${v.a ? ' [' + v.a + ']' : ''}${v.c ? ' — ' + v.c : ''}`; })].join('\n');
  function gPage(m) {
    const g = GC(), n = ST.filter(s => g[s[0]] && g[s[0]].r).length; if (gi === null) gi = Math.max(0, ST.findIndex(s => !(g[s[0]] || {}).r));
    const s = ST[gi], v = s && g[s[0]] || {}, au = s && s[4] ? s[4]() : '';
    m.innerHTML = moreTabs() + `<div class="form"><div class="muted">Пройдено ${n} з ${ST.length}</div><div style="height:8px;border-radius:5px;background:#162026;margin:6px 0 12px"><div style="height:8px;border-radius:5px;background:#5FD3B4;width:${n / ST.length * 100}%"></div></div>
    ${s ? `<div class="box" style="border:1px solid #5FD3B4"><div class="muted" style="font-size:13px">Крок ${gi + 1}</div><b style="font-size:18px">${s[1]}</b><p>${s[2]}</p>${s[3] ? `<button class="btn pri" id="gca">${s[3][0]}</button>` : ''}${au ? `<p style="color:#5FD3B4">✅ ${esc(au)}</p>` : ''}<label>Що сталося (необов'язково)</label><input id="gcc" value="${esc(v.c || '')}" placeholder="напр. пише помилку, екран порожній"><div style="display:grid;gap:8px;margin-top:10px">${Object.entries(RS).map(([k, t]) => `<button class="btn" data-gr="${k}" ${v.r === k ? 'style="border:1px solid #5FD3B4"' : ''}>${t}</button>`).join('')}</div></div>` : `<div class="box" style="border:1px solid #5FD3B4"><b>Готово, дякую!</b><p class="muted">Надішліть звіт, і буде видно, що виправляти.</p></div>`}
    <h3>Усі кроки</h3>${ST.map((x, i) => { const r = (g[x[0]] || {}).r; return `<button class="freq" data-gi="${i}" style="width:100%;text-align:left;margin-top:6px;color:inherit;font:inherit;border:${i === gi ? '1px solid #5FD3B4' : '0'}"><span>${r ? RS[r].split(' ')[0] : '⚪'} ${x[1]}</span></button>`; }).join('')}
    <button class="btn pri" id="gcs" style="margin-top:14px" ${n ? '' : 'disabled'}>📤 Надіслати звіт розробнику</button><p class="muted">У звіті модель телефона, версії, журнал роботи з рацією та ваші відповіді. Позивного, координат, каналів і ключів немає. Не пишіть їх і в примітках.</p>${n ? '<button class="chip" id="gcx">Почати спочатку</button>' : ''}</div>`;
    const put = r => { const q = GC(); q[s[0]] = {...q[s[0]], c: $$('gcc').value.trim().slice(0, 300), ...(r ? {r, a: au, t: Date.now()} : {})}; L.gchk = JSON.stringify(q); };
    on1('gca', () => { put(); s[3][1](); }); if ($$('gcc')) $$('gcc').onchange = () => put(); all(m, '[data-gr]', b => b.onclick = () => { put(b.dataset.gr); const q = GC(), i = ST.findIndex((x, j) => j > gi && !(q[x[0]] || {}).r); gi = i < 0 ? ST.findIndex(x => !(q[x[0]] || {}).r) : i; if (gi < 0) gi = ST.length; render(); window.scrollTo(0, 0); });
    all(m, '[data-gi]', b => b.onclick = () => { gi = +b.dataset.gi; render(); window.scrollTo(0, 0); }); on1('gcx', () => { if (confirm('Стерти відповіді?')) { delete L.gchk; gi = null; render(); } });
    on1('gcs', async () => { const b = $$('gcs'); b.disabled = true; b.textContent = 'Збираю…'; let t; try { t = __rep.report(await __rep.gather()); } catch (e) { t = 'Звіт про пристрої не зібрався: ' + e.message; } t += '\n' + gTxt(); droid('share') ? Android.share('Перевірка пристроїв', t) : shareTxt('Перевірка пристроїв', t); render(); });
  }
  window.__gchk = {txt: gTxt};

  // ---------- меню ----------
  const M = n => MENU.find(x => x[0] === n)[1]; M('Рація').push(['fwn', '🔔', 'Нові прошивки'], ['prt', '🖨', 'Друк каналів'], ['gchk', '✅', 'Перевірка крок за кроком']);
  if (typeof DESC === 'object') Object.assign(DESC, {fwn: 'рація, плата, ATS Mini: чи вийшла новіша', prt: 'таблиця каналів на папір або в PDF', gchk: 'по черзі випробувати рацію, приймач, плату і надіслати звіт'});
  window.addEventListener('DOMContentLoaded', () => {
    const pm = window.renderMore; window.renderMore = m => { const own = {fwn: [fwnPage, 'Нові прошивки'], prt: [prPage, 'Друк каналів'], gchk: [gPage, 'Перевірка крок за кроком']}[msub]; if (own) { $('#title').textContent = own[1]; own[0](m); bindMoreTabs(m); return; } pm(m); if (msub === 'mesh') autoUi(m); if (msub === 'set') setTimeout(encUi, 0); };
    const rh = renderHome; renderHome = m => { rh(m); const w = FW(), h = Object.keys(KIND).filter(k => w[k] && w[k].nw).map(k => nwBox(k, w[k], 1)).join('') + (auOn() ? `<div class="box" style="margin:8px 16px">🤖 Автовідповідь увімкнено: «${esc(AU().txt)}»</div>` : ''); if (h) { m.insertAdjacentHTML('afterbegin', h); nwBind(m, 1); } };
    setTimeout(() => fwCheck(), 9000);
  });
  if (typeof CHANGES === 'object') CHANGES['8.5'] = ['🚀 Meshtastic → Старт: одна кнопка налаштовує плату після прошивки, друга плата — так само або за QR', '💾 Копія налаштувань плати з каналами й ключами; перед прошивкою робиться сама', '📐 Meshtastic → Антена: порівняння антен і висоти за справжнім зв\'язком двох плат', '🤖 Автовідповідь у закритому чаті', '🇺🇦 Прошивка ATS Mini з українським меню на екрані', '🔔 Нові прошивки: стеження за рацією, платою й ATS Mini', '🖨 Друк каналів на папір або в PDF', '🔐 Копія всього одним файлом із паролем', '✅ Перевірка крок за кроком і звіт'];
})();
