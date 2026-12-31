// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Meshtastic: «куди передати» і видалення груп, листування, вузлів
(function () {
  const X = window.meshX, {W, patch, rd, nodes} = X, L = localStorage, e6 = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), live = () => X.on() && X.ready && !!X.cfg[6];
  const sheet = h => { X.closeSheet(); const d = document.createElement('div'); d.className = 'msh'; d.innerHTML = `<div style="max-height:85vh;overflow-y:auto">${h}<button class="btn" data-x="1" style="margin-top:8px">Скасувати</button></div>`; d.addEventListener('click', e => { if (e.target === d || e.target.dataset.x) d.remove(); }); document.body.append(d); return d; };

  // ---------- куди передати: група чи особистий чат ----------
  X.ask = (txt, fw) => {
    const gr = X.on() && X.ready ? X.closedCh() : [], pp = Object.keys(nodes).filter(n => +n !== X.my() && (nodes[n].long || nodes[n].heard || nodes[n].pk)).sort((a, b) => X.pres(b) - X.pres(a) || (nodes[b].heard || 0) - (nodes[a].heard || 0)).slice(0, 30);
    const row = (k, i, t, s) => `<button class="btn" data-to="${k}" style="margin-top:8px;text-align:left;padding:0 14px"><b>${i} ${e6(t)}</b> <span class="muted" style="font-size:13px">${s}</span></button>`;
    const d = sheet(`<b style="font-size:18px">${fw ? '↪ Переслати' : '✍️ Нове повідомлення'}</b><div class="form" style="padding:8px 0 0"><textarea id="akt" rows="3" placeholder="Текст повідомлення" style="width:100%;box-sizing:border-box">${e6(txt || '')}</textarea></div>
      <b style="display:block;margin-top:12px">Куди передати?</b><div class="muted" style="font-size:13px">Торкніться, і повідомлення піде туди.</div>
      ${gr.length ? '<div class="muted" style="margin-top:10px">👥 У групу — прочитають усі в ній</div>' + gr.map(k => row('c' + k, '👥', X.title('c' + k), '')).join('') : ''}
      ${pp.length ? '<div class="muted" style="margin-top:12px">👤 В особистий чат — прочитає лише один</div>' + pp.map(n => row('d' + n, '👤', X.nm(+n), X.pres(n) === 2 ? '🟢 в мережі' : '')).join('') : ''}
      ${gr.length + pp.length ? '' : `<p class="muted">${X.on() ? 'Поки нікому: на платі немає закритої групи, а інших вузлів не чути.' : 'Спершу підключіть плату.'}</p>`}`);
    const t = d.querySelector('#akt'); if (!fw) t.focus();
    d.querySelectorAll('[data-to]').forEach(b => b.onclick = () => { const x = t.value.trim(), k = b.dataset.to; if (x && !X.sendTo(k, x)) return; d.remove(); X.openChat(k); });
  };

  // ---------- видалення ----------
  /** Плата обчислює частоту з назви основного каналу. Закріплюємо слот, щоб після видалення вона не змінилася. */
  const pin = name => { const s = __rf.of(X.cfg[6]), a = __rf.calc(s, (X.chanList().find(c => c.i === 0) || {}).name || ''), b = __rf.calc(s, name); return a && b && !s.ovr && Math.abs(a.f - b.f) > .0005 ? [[34, W().b(6, patch(X.cfg[6], {11: a.i + 1})).out()]] : []; };
  const put = raws => { const o = raws.map((r, i) => [33, X.mk(i, i ? 2 : 1, r)]); for (let i = raws.length; i < 8; i++) if (X.chan(i).role) o.push([33, X.mk(i, 0, new Uint8Array(0))]); return o; };
  const blank = () => X.place(W().b(2, crypto.getRandomValues(new Uint8Array(32))).s(3, 'Nova').out(), 0);
  const forget = () => { delete L.meshGrp; delete L.meshGrpNo; delete L.meshOne; };
  const EMPTY = 'Зовсім без каналу плата працювати не може, тож отримає порожню закриту групу «Nova» з новим ключем.';
  const all = () => [...pin('Nova'), ...put([blank()])];
  X.rmGrp = i => {
    if (!live()) return alert('Спершу підключіть плату.'); const l = X.chanList(), c = l.find(x => x.i === i); if (!c) return; const rest = l.filter(x => x.i !== i && x.psk.length > 1), n = c.name || 'Основний';
    if (!confirm(`Видалити групу «${n}» з цієї плати?\n\nЇї ключ зникне, повідомлень звідти більше не буде. На інших платах група залишиться.${rest.length ? '' : '\n\n' + EMPTY}`)) return;
    const ks = l.map(x => x.i); X.wipeMsgs(m => m.to === 0xffffffff && ks.includes(m.ch), i, rest.map(x => x.i)); forget(); X.apply(rest.length ? [...pin(rest[0].name), ...put(rest.map(x => x.raw))] : all(), `🗑 Групу «${n}» видалено.`);
  };
  X.cleanBox = () => {
    const l = live() ? X.chanList() : [];
    return `<h3 style="margin:18px 0 4px">🗑 Групи й очищення</h3>${l.map(c => `<div class="freq"><div><b>👥 ${e6(c.name || 'Основний')}</b><div class="muted" style="font-size:12px">${c.psk.length > 1 ? '🔒 закрита' : '🔓 відкрита'}</div></div><button class="chip" data-rg="${c.i}">🗑 Видалити</button></div>`).join('') || '<div class="muted">Групи видно, коли плату підключено.</div>'}<button class="btn" id="cla" style="margin-top:10px">🗑 Видалити все: групи, чати, вузли…</button>`;
  };
  X.cleanBind = m => { m.querySelectorAll('[data-rg]').forEach(b => b.onclick = () => X.rmGrp(+b.dataset.rg)); const a = m.querySelector('#cla'); if (a) a.onclick = X.cleanAll; };
  X.cleanAll = () => {
    const on = live(), ck = (id, t, h, off) => `<label style="display:flex;gap:10px;align-items:flex-start;margin:12px 0${off ? ';opacity:.5' : ''}"><input type="checkbox" id="${id}" style="width:22px;height:22px;flex:0 0 auto" ${off ? 'disabled' : ''}><span><b>${t}</b><br><span class="muted" style="font-size:13px">${h}</span></span></label>`;
    const d = sheet(`<b style="font-size:18px">🗑 Що видалити?</b>${ck('cg', 'Усі групи', on ? 'З підключеної плати й з телефона. ' + EMPTY : 'Спершу підключіть плату', !on)}${ck('cm', 'Усе листування', 'Лише в цьому телефоні')}${ck('cn', 'Список вузлів', on ? 'З телефона й з плати. Хто озветься, з\'явиться знову' : 'Лише з телефона: плату не підключено')}${ck('cs', 'Збережені копії налаштувань', 'У них є ключі старих груп')}<button class="btn red" id="cgo">🗑 Видалити вибране</button>`);
    d.querySelector('#cgo').onclick = () => {
      const v = id => d.querySelector('#' + id).checked, g = v('cg') && live(), m = v('cm'), n = v('cn'), s = v('cs'), w = [g && 'усі групи', m && 'усе листування', n && 'список вузлів', s && 'копії налаштувань'].filter(Boolean); if (!w.length) return alert('Позначте, що видалити.');
      if (!confirm(`Видалити ${w.join(', ')}?\n\nПовернути це не вийде.${g ? '\n\nІнші ваші плати цю не чутимуть, доки не приєднаєте їх до нової групи.' : ''}`)) return; d.remove();
      if (m) X.wipeMsgs(() => true); else if (g) X.wipeMsgs(x => x.to === 0xffffffff, -1, []);
      if (s) delete L.meshSnaps; if (n) X.dropAll(); if (g) { forget(); X.apply(all(), '🗑 Видалено: ' + w.join(', ') + '.'); } else { render(); if (X.tell) X.tell('🗑 Видалено: ' + w.join(', ') + '.'); }
    };
  };
})();
