// ── Meshtastic: мої дві плати знаходять одна одну через телефон; прихований вузол
(function () {
  const X = window.meshX, {rd, W, g1, str, nodes, patch, hex} = X, L = localStorage, now = () => Date.now(), Z = new Uint8Array(0);
  const J = (k, d) => { try { return JSON.parse(L[k]) || d; } catch (e) { return d; } }, b64 = u => btoa(String.fromCharCode(...u)), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const live = () => X.on() && X.ready && !!X.cfg[6], mine = () => J('meshMine', {}), closed = () => X.isClosed(0), others = () => Object.entries(mine()).filter(([n]) => +n !== X.my());

  // ---------- мої плати ----------
  // Вузол називає себе раз на 3 години, а на запит відповідає раз на 12. Тому не чекаємо ефіру:
  // телефон пам'ятає ім'я й відкритий ключ кожної своєї плати та заносить їх в інші (add_contact).
  const sent = {}, air = {};
  function keep() { if (!X.own || !g1(rd(X.own), 8)) return; const m = mine(), u = b64(X.own), id = X.my(); if (!m[id] || m[id].u !== u) { m[id] = {u, n: str(g1(rd(X.own), 2)) || hex(id), t: now()}; const k = Object.keys(m); if (k.length > 12) delete m[k.sort((a, b) => m[a].t - m[b].t)[0]]; L.meshMine = JSON.stringify(m); } }
  /** Знайомить плату, що на зв'язку, з рештою моїх. */
  function meet() {
    const id = X.my(), fresh = []; for (const [n, o] of others()) {
      const u = un(o.u), key = id + '>' + n; if (sent[key] !== o.u) { sent[key] = o.u; X.send(admin(66, W().v(1, +n).b(2, u).out())); X.setUser(+n, u); fresh.push(o.n); }
      // навпаки: та плата дізнається про цю по радіо, лише закритим каналом і лише адресно
      if (closed() && X.val(6, 7) && now() - (air[key] || 0) > 6e5) { air[key] = now(); setTimeout(() => { if (X.on() && X.my() === id && X.own) X.send(W().b(1, W().f32(2, +n).b(4, W().v(1, 4).b(2, X.own).out()).f32(6, X.newId()).v(10, 1).out()).out()); }, 1500); }
    }
    return fresh;
  }
  const admin = (n, v) => W().b(1, W().f32(2, X.my()).b(4, W().v(1, 6).b(2, W().b(n, v).out()).out()).f32(6, X.newId()).v(10, 1).out()).out();

  // ---------- картка «з'єднати дві плати» ----------
  X.pairCard = () => {
    if (!live()) return ''; const o = others(), G = J('meshGrp', null), box = (t, d, b, f) => `<div class="box" style="margin:10px 0;border:1px solid #5FD3B4"><b>${t}</b><div class="muted" style="margin:4px 0 8px">${d}</div><button class="btn pri" onclick="meshX.${f}()">${b}</button></div>`;
    if (X.foreign && X.foreign()) return '';
    if (!closed()) return box('🔗 З\'єднати дві плати · крок 1 з 2', (X.val(6, 7) ? '' : '📡 Частоту не вибрано: плата мовчить.<br>') + 'Плати чують одна одну, коли в них однакові частота й закритий канал. Застосунок створить їх сам. Чужі не бачитимуть ані імені, ані повідомлень.', '🚀 Налаштувати цю плату', 'pairNew');
    if (!o.length && G) return box('🔗 З\'єднати дві плати · крок 2 з 2', `Ця плата готова: ${X.rfNow()}. Тепер увімкніть другу й підключіть до неї телефон, решту застосунок зробить сам.`, '📶 Підключити другу плату', 'pairNext'); return '';
  };
  X.pairNew = () => { const v = X.val(6, 7), r = v || 14; if (!confirm(`Плата отримає закриту групу «Group» з новим ключем на ${v ? 'своєму діапазоні' : '433 МГц (Україна)'}.\n\nАнтену прикручено, і вона на ${[14, 2, 22, 23].includes(r) ? '433' : [15, 3].includes(r) ? '868' : 'цей'} ${[14, 2, 22, 23, 15, 3].includes(r) ? 'МГц' : 'діапазон'}? Без антени можна спалити передавач.`)) return; X.grpNew(r); };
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
  X.devs = box => {
    if (!box) return; const k = X.known(), used = new Set(k.flatMap(x => recs(x[1]))), rest = Object.entries(mine()).filter(([id]) => !used.has(id));
    const row = (key, n, d) => `<div class="freq"><div><b>${esc4(n)}</b><div class="muted" style="font-size:12px">${d}</div></div><button class="chip" data-dvx="${esc4(key)}" data-dvn="${esc4(n)}">${busy === key ? '⏳' : '🗑 Видалити'}</button></div>`;
    const h = k.length + rest.length ? '<h3 style="margin:14px 0 4px">Мої пристрої</h3>' + k.map(x => row(x[0], x[1], X.isUp(x[0]) ? '🟢 підключено' : 'спарована з телефоном')).join('') + rest.map(([id, o]) => row('#' + id, o.n, X.on() && +id === X.my() ? '🟢 підключено' : 'збережена, без спарювання')).join('') + '<div class="muted" style="font-size:13px">Плата не підключається або питає PIN? Видаліть її й додайте заново. Листування й налаштування на платі залишаться.</div>' : '';
    if (box.dvh === h && box.innerHTML) return; box.dvh = h; box.innerHTML = h; box.querySelectorAll('[data-dvx]').forEach(b => b.onclick = () => X.rmDev(b.dataset.dvx, b.dataset.dvn));
  };
  const wipe = ids => { const m = mine(); for (const id of ids) { delete m[id]; for (const q of [sent, air]) for (const k in q) if (k.split('>').includes(String(id))) delete q[k]; } L.meshMine = JSON.stringify(m); };
  X.rmDev = (key, n) => {
    if (busy || !confirm(`Видалити «${n}» з телефона?\n\nСпарювання буде стерто. Листування й налаштування на самій платі залишаться.`)) return;
    if (key[0] === '#') { wipe([key.slice(1)]); return X.redraw(); }
    if (!window.Android || !Android.meshRemove) return alert('Видаліть плату в налаштуваннях Bluetooth.'); busy = key; X.undial(key); X.rmName = n; X.redraw(); Android.meshRemove(key);
  };
  window.meshGone = (a, good) => {
    busy = ''; if (!good) { X.redraw(); return alert('Телефон не дав видалити плату. Відкрийте налаштування Bluetooth телефона, натисніть «Забути» біля неї й поверніться сюди.'); }
    wipe(recs(X.rmName)); if (L.meshLast === a) delete L.meshLast; L.meshNot = (L.meshNot || '').replace(a + ' ', ''); X.redraw();
    if (confirm('✅ Плату видалено.\n\nПідключити заново? Увімкніть її поруч: я пошукаю, виберіть її в списку й введіть 6 цифр з екрана.')) { X.go('con'); if (window.Android && Android.meshScan) Android.meshScan(); }
  };
  /** Вузол зникає і з телефона, і з пам'яті плати; коли він знову озветься, з'явиться сам. */
  X.rmNode = n => { if (!confirm(`Видалити вузол «${X.nm(n)}» зі списку?\n\nЛистування залишиться. Якщо вузол знову озветься, він з'явиться сам.`)) return; if (live()) X.send(W().b(1, W().f32(2, X.my()).b(4, W().v(1, 6).b(2, W().v(38, n).out()).out()).f32(6, X.newId()).v(10, 1).out()).out()); wipe([n]); X.dropNode(n); };

  const oc = X.onCfg, asked = {}; X.onCfg = () => {
    if (oc) oc(); if (!live()) return; keep(); if (X.autoPlan().length) return; const id = X.my(), G = X.foreign && X.foreign();
    if (G) { if (!asked[id]) { asked[id] = 1; setTimeout(() => { if (X.on() && X.my() === id && X.foreign()) X.grpJoin(); }, 700); } return; }
    const f = meet(); if (f.length && closed()) X.tell(`✅ Плати знайомі: «${str(g1(rd(X.own), 2)) || hex(id)}» і ${f.map(n => '«' + n + '»').join(', ')}. Відкрийте «Чати» й пишіть.`);
  };
})();
