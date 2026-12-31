// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Meshtastic: мої дві плати знаходять одна одну через телефон; прихований вузол
(function () {
  const X = window.meshX, {rd, W, g1, str, nodes, patch, hex} = X, L = localStorage, now = () => Date.now(), Z = new Uint8Array(0);
  const J = (k, d) => { try { return JSON.parse(L[k]) || d; } catch (e) { return d; } }, b64 = u => btoa(String.fromCharCode(...u)), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const live = () => X.on() && X.ready && !!X.cfg[6], mine = () => J('meshMine', {}), closed = () => X.isClosed(0), others = () => Object.entries(mine()).filter(([n]) => +n !== X.my());

  // ---------- мої плати ----------
  // Вузол називає себе раз на 3 години, а на запит відповідає раз на 12. Тому не чекаємо ефіру:
  // телефон пам'ятає ім'я й відкритий ключ кожної своєї плати та заносить їх в інші (add_contact).
  const sent = {}, air = {};
  function keep() { if (!X.own || !g1(rd(X.own), 8)) return; const m = mine(), u = b64(X.own), id = X.my(); if (!m[id] || m[id].u !== u) { m[id] = {u, n: str(g1(rd(X.own), 2)) || hex(id), t: now(), f: (m[id] || {}).f}; const k = Object.keys(m); if (k.length > 12) delete m[k.sort((a, b) => m[a].t - m[b].t)[0]]; L.meshMine = JSON.stringify(m); } }
  /** Знайомить плату, що на зв'язку, з рештою моїх. */
  function meet() {
    const id = X.my(), fresh = []; for (const [n, o] of others()) {
      const u = un(o.u), key = id + '>' + n; if (sent[key] !== o.u) { sent[key] = o.u; X.send(admin(66, W().v(1, +n).b(2, u).out())); X.setUser(+n, u); fresh.push(o.n); }
      // навпаки: та плата дізнається про цю по радіо, лише закритим каналом і лише адресно
      if (closed() && X.val(6, 7) && now() - (air[key] || 0) > 6e5) { air[key] = now(); setTimeout(() => { if (X.on() && X.my() === id && X.own) X.send(W().b(1, W().f32(2, +n).b(4, W().v(1, 4).b(2, X.own).out()).f32(6, X.newId()).v(10, 1).out()).out()); }, 1500); }
    }
    return fresh;
  }
  const admin = (n, v) => W().b(1, W().f32(2, X.my()).b(4, W().v(1, 6).b(2, (v instanceof Uint8Array ? W().b(n, v) : W().v(n, v)).out()).out()).f32(6, X.newId()).v(10, 1).out()).out();

  // ---------- картка «з'єднати дві плати» ----------
  X.pairCard = () => {
    if (!live()) return ''; const o = others(), G = J('meshGrp', null), box = (t, d, b, f) => `<div class="box" style="margin:10px 0;border:1px solid #5FD3B4"><b>${t}</b><div class="muted" style="margin:4px 0 8px">${d}</div><button class="btn pri" onclick="meshX.${f}()">${b}</button></div>`;
    if (X.foreign && X.foreign()) return '';
    if (!closed()) return box('🔗 З\'єднати дві плати · крок 1 з 2', (X.val(6, 7) ? '' : '📡 Частоту не вибрано: плата мовчить.<br>') + 'Плати чують одна одну, коли в них однакові частота й закритий канал. Застосунок створить їх сам. Чужі не бачитимуть ані імені, ані повідомлень.', '🚀 Налаштувати цю плату', 'pairNew');
    if (!o.length && G && !X.linked() && L.meshOne !== '1') return box('🔗 З\'єднати дві плати · крок 2 з 2', `Ця плата готова: ${X.rfNow()}. Тепер увімкніть другу й підключіть до неї телефон, решту застосунок зробить сам.`, '📶 Підключити другу плату', 'pairNext').replace(/<\/div>$/, '<button class="btn" style="margin-top:8px" onclick="meshX.pairOne()">Мені досить однієї плати</button></div>'); return '';
  };
  X.pairNew = () => { const v = X.val(6, 7), r = v || 14; if (!confirm(`Плата отримає закриту групу «Group» з новим ключем на ${v ? 'своєму діапазоні' : '433 МГц (Україна)'}.\n\nАнтену прикручено, і вона на ${[14, 2, 22, 23].includes(r) ? '433' : [15, 3].includes(r) ? '868' : 'цей'} ${[14, 2, 22, 23, 15, 3].includes(r) ? 'МГц' : 'діапазон'}? Без антени можна спалити передавач.`)) return; X.grpNew(r); };
  X.pairOne = () => { L.meshOne = '1'; render(); };
  X.pairNext = () => { X.drop(); X.go('con'); setTimeout(() => { if (window.Android && Android.meshScan) Android.meshScan(); }, 600); };

  // ---------- прихований вузол ----------
  X.hideOn = () => L.meshHide !== '0';
  X.hidePlan = () => X.hideOn() && X.cfg[1] && !X.val(1, 1) ? [[34, W().b(1, patch(X.cfg[1], {1: 8})).out()]] : [];
  X.hideBox = () => { const r = X.val(1, 1); return `<label style="display:flex;gap:10px;align-items:center;margin:10px 0"><input type="checkbox" id="phk" style="width:22px;height:22px;flex:0 0 auto" ${X.hideOn() ? 'checked' : ''}> <b>🥷 Прихований вузол</b></label><p class="muted">Плата бачить інших, але сама себе не оголошує: ні імені, ні заряду, ні місця. ${r === 8 ? '✅ Зараз прихована. ' : r ? 'Зараз вибрано іншу роль, тому не діє. ' : ''}${closed() ? 'Ім\'я знають лише ваші плати.' : '⚠ Канал на платі відкритий: на прямий запит вона ще може назвати себе. Створіть закриту групу.'} Коли ви пишете, в ефірі видно сам сигнал і номер вузла, але не текст.</p>`; };
  X.bindHide = () => { const e = document.getElementById('phk'); if (e) e.onchange = () => { L.meshHide = e.checked ? '1' : '0'; const r = X.val(1, 1); if (e.checked ? !r : r === 8) X.apply([[34, W().b(1, patch(X.cfg[1], {1: e.checked ? 8 : 0})).out()]], e.checked ? '🥷 Вузол приховано.' : 'Вузол знову оголошує себе.'); else render(); }; };

  // ---------- мої пристрої: видалити й підключити заново ----------
  const tail = n => (/_([0-9a-f]{4})$/i.exec(n || '') || [])[1], esc4 = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  const recs = name => { const t = tail(name); return t ? Object.keys(mine()).filter(id => hex(+id).toLowerCase().endsWith(t.toLowerCase())) : []; };
  let busy = '';
  X.devName = x => { const id = recs(x[1])[0]; return id && X.on() && +id === X.my() ? mine()[id].n : X.alias(id || x[0]) || (id ? mine()[id].n : x[1]); };
  /** Частота, на якій плата працювала, коли телефон бачив її востаннє. */
  const keepHz = () => { const m = mine(), id = X.my(), f = X.rfNow(); if (m[id] && f && m[id].f !== f && !(X.sweeping && X.sweeping())) { m[id].f = f; L.meshMine = JSON.stringify(m); } };
  X.devHz = n => { const id = recs(n)[0]; return id ? mine()[id].f || '' : ''; };
  X.devs = box => {
    if (!box) return; const k = X.known(), used = new Set(k.flatMap(x => recs(x[1]))), rest = Object.entries(mine()).filter(([id]) => !used.has(id));
    const name = X.devName;
    const row = (key, n, d) => `<div class="freq"><div><b>${esc4(n)}</b><div class="muted" style="font-size:12px">${d}</div></div><div style="display:flex;gap:6px"><button class="chip" data-dvw="${esc4(key)}" aria-label="Перейменувати">✏️</button><button class="chip" data-dvx="${esc4(key)}" data-dvn="${esc4(n)}">${busy === key ? '⏳' : '🗑 Видалити'}</button></div></div>`;
    const h = k.length + rest.length ? '<h3 style="margin:14px 0 4px">Мої пристрої</h3>' + k.map(x => row(x[0], name(x), (X.isUp(x[0]) ? '🟢 підключено' : 'спарована з телефоном') + (X.devHz(x[1]) ? ' · 📡 ' + X.devHz(x[1]) : '') + (name(x) !== x[1] ? ' · ' + esc4(x[1]) : ''))).join('') + rest.map(([id, o]) => row('#' + id, X.on() && +id === X.my() ? o.n : X.alias(id) || o.n, X.on() && +id === X.my() ? '🟢 підключено' : 'збережена, без спарювання')).join('') + '<div class="muted" style="font-size:13px">Плата не підключається або питає PIN? Видаліть її й додайте заново. Листування й налаштування на платі залишаться.</div>' : '';
    if (box.dvh === h && box.innerHTML) return; box.dvh = h; box.innerHTML = h; box.querySelectorAll('[data-dvw]').forEach(b => b.onclick = () => { const q = b.dataset.dvw, x = k.find(y => y[0] === q); X.rename(q[0] === '#' ? q.slice(1) : X.isUp(q) ? X.my() : recs(x[1])[0] || q, x ? name(x) : ''); }); box.querySelectorAll('[data-dvx]').forEach(b => b.onclick = () => X.rmDev(b.dataset.dvx, b.dataset.dvn));
  };
  const wipe = ids => { const m = mine(); for (const id of ids) { delete m[id]; for (const q of [sent, air]) for (const k in q) if (k.split('>').includes(String(id))) delete q[k]; } L.meshMine = JSON.stringify(m); };
  X.rmDev = (key, n) => {
    if (busy || !confirm(`Видалити «${n}» з телефона?\n\nСпарювання буде стерто. Листування й налаштування на самій платі залишаться.`)) return;
    if (key[0] === '#') { wipe([key.slice(1)]); return X.upd(); }
    if (!window.Android || !Android.meshRemove) return alert('Видаліть плату в налаштуваннях Bluetooth.'); busy = key; X.undial(key); X.rmName = (X.known().find(x => x[0] === key) || [])[1] || n; X.upd(); Android.meshRemove(key);
  };
  window.meshGone = (a, good) => {
    busy = ''; if (!good) { X.upd(); return alert('Телефон не дав видалити плату. Відкрийте налаштування Bluetooth телефона, натисніть «Забути» біля неї й поверніться сюди.'); }
    wipe(recs(X.rmName)); if (L.meshLast === a) L.meshLast = '-'; L.meshNot = (L.meshNot || '').replace(a + ' ', ''); X.upd();
if (X.on() || !(window.Android && Android.meshScan)) return X.tell('✅ Плату видалено з телефона.');
    if (confirm('✅ Плату видалено з телефона.\n\nШукати її, щоб підключити знову?\n\nПлата має бути ввімкнена й поруч. Пошук ви побачите на екрані.')) X.hunt(); else X.tell('Добре. Підключити плату можна будь-коли: «Чати» → «➕ Знайти нову плату».');
  };
  // ---------- перейменування ----------
  const len = t => new TextEncoder().encode(t).length, cut = (t, n) => { let o = ''; for (const c of t) { if (len(o + c) > n) break; o += c; } return o; };
  /** Підключена плата: ім'я пишемо на неї, його побачать інші. Решта: ім'я лише в цьому телефоні. */
  X.rename = (key, was) => {
    X.closeSheet(); const own = X.on() && +key === X.my(); if (own && (!X.ready || !X.own)) return alert('Плата ще читається. Спробуйте за кілька секунд.');
    const u = own ? rd(X.own) : {}, l0 = own ? str(g1(u, 2)) : X.alias(key) || was || (isNaN(+key) ? '' : X.nm(+key)), s0 = own ? str(g1(u, 3)) : '', real = !own && nodes[key] && nodes[key].long, my2 = !own && (isNaN(+key) || mine()[key]);
    const d = document.createElement('div'); d.className = 'msh'; d.innerHTML = `<div style="max-height:85vh;overflow-y:auto"><b>✏️ ${own ? 'Назва моєї плати' : 'Назва пристрою'}</b><div class="form" style="padding:8px 0 0"><label>Назва</label><input id="rnl" value="${esc4(l0)}" placeholder="напр. Дім">${own ? `<label>Коротко, на значок і екран плати</label><input id="rns" value="${esc4(s0)}" placeholder="до 2 українських літер"><div class="muted" id="rnh" style="font-size:13px"></div>` : ''}</div>
      <p class="muted" style="font-size:14px">${own ? `Назва запишеться на плату${closed() ? ', і її побачить ваша закрита група' : ''}. Плата перезапуститься.` : `Ця назва буде лише у вашому телефоні.${real && real !== l0 ? ` На самому пристрої: «${esc4(real)}».` : ''}${my2 ? ' Щоб змінити її на самій платі, спершу підключіть цю плату.' : ''}`}</p>
      <button class="btn pri" id="rno">💾 Зберегти</button>${!own && X.alias(key) ? '<button class="btn" id="rnz" style="margin-top:8px">↩ Повернути початкову назву</button>' : ''}<button class="btn" id="rnc" style="margin-top:8px">Скасувати</button></div>`;
    document.body.append(d); const q = s => d.querySelector(s), end = () => { d.remove(); render(); }; d.onclick = e => { if (e.target === d) d.remove(); }; q('#rnc').onclick = () => d.remove(); if (q('#rnz')) q('#rnz').onclick = () => { X.alias(key, ''); end(); };
    q('#rnl').oninput = e => { const c = cut(e.target.value, 36); if (c !== e.target.value) e.target.value = c; };
    if (own) { const h = () => { const c = cut(q('#rns').value, 4); if (c !== q('#rns').value) q('#rns').value = c; q('#rnh').textContent = 'До 4 латинських літер чи цифр, або до 2 українських, або один смайлик.'; }; q('#rns').oninput = h; h(); }
    q('#rno').onclick = () => {
      const l = q('#rnl').value.trim(); if (!l) return alert('Введіть назву.'); if (!own) { X.alias(key, l === real ? '' : l); return end(); }
      const s = q('#rns').value.trim() || cut(l.replace(/\s/g, ''), 4); if (l === l0 && s === s0) return d.remove();
      L.meshAnn = X.my(); X.alias(key, ''); d.remove(); X.apply([[32, patch(X.own, {2: l, 3: s})]], `✏️ Плата тепер «${l}».`); X.upd();
    };
  };
  /** Прихована плата сама не скаже про нову назву, тож раз повідомляємо закритій групі. */
  function announce() { const id = X.my(); if (+L.meshAnn !== id || !closed() || !X.val(6, 7)) return; delete L.meshAnn; setTimeout(() => { if (X.on() && X.my() === id && X.own && closed()) X.send(W().b(1, W().f32(2, 0xffffffff).b(4, W().v(1, 4).b(2, X.own).out()).f32(6, X.newId()).out()).out()); }, 2500); }

  /** Вузол зникає і з телефона, і з пам'яті плати; коли він знову озветься, з'явиться сам. */
  /** Весь список вузлів: із плати по одному, бо повне скидання бази обірвало б зв'язок. */
  X.dropAll = () => { const l = Object.keys(nodes).map(Number).filter(n => n !== X.my()); if (live()) for (const n of l.slice(0, 100)) X.send(admin(38, n)); wipe(Object.keys(mine()).filter(n => +n !== X.my())); for (const n of l) delete nodes[n]; if (window.__near) for (const n in __near) delete __near[n]; L.meshLinks = '{}'; X.upd(); };
  X.rmNode = n => { if (!confirm(`Видалити вузол «${X.nm(n)}» зі списку?\n\nЛистування залишиться. Якщо вузол знову озветься, він з'явиться сам.`)) return; if (live()) X.send(W().b(1, W().f32(2, X.my()).b(4, W().v(1, 6).b(2, W().v(38, n).out()).out()).f32(6, X.newId()).v(10, 1).out()).out()); wipe([n]); X.dropNode(n); };

  const oc = X.onCfg, asked = {}; X.onCfg = () => {
    if (oc) oc(); if (!live()) return; keep(); keepHz(); if (X.autoPlan().length) return; const id = X.my(), G = X.foreign && X.foreign();
    if (G) { if (asked[id] !== G.u) { asked[id] = G.u; setTimeout(() => { if (X.on() && X.my() === id && X.foreign()) X.grpJoin(); }, 700); } return; }
    announce(); const f = meet(); if (f.length && closed()) X.tell(`✅ Плати знайомі: «${str(g1(rd(X.own), 2)) || hex(id)}» і ${f.map(n => '«' + n + '»').join(', ')}. Відкрийте «Чати» й пишіть.`);
  };
})();
