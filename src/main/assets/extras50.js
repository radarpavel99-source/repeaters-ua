// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Meshtastic: шаблони повідомлень — у застосунку й на самій платі
(function () {
  const X = window.meshX, {W, rd, g1, str, nodes} = X, L = localStorage, e5 = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), len = t => new TextEncoder().encode(t).length, MAX = 200;
  const DEF = ['Прийняв', 'Так', 'Ні', 'Як чути?', 'Чую добре', 'Уже їду', 'На місці', 'Зв\'яжусь пізніше'];
  const list = X.tpl = () => { try { const l = JSON.parse(L.meshTpl); if (Array.isArray(l)) return l.filter(t => typeof t === 'string' && t); } catch (e) {} return DEF.slice(); }, save = l => { L.meshTpl = JSON.stringify(l); if (X.refresh) X.refresh(); };

  // ---------- що підставляється під час надсилання ----------
  const two = n => String(n).padStart(2, '0'), VAR = {'час': () => { const d = new Date(); return two(d.getHours()) + ':' + two(d.getMinutes()); }, 'дата': () => { const d = new Date(); return two(d.getDate()) + '.' + two(d.getMonth() + 1); }, 'позивний': () => myCall() || (X.my() ? X.nm(X.my()) : ''), 'батарея': () => { const b = (nodes[X.my()] || {}).bat; return b === undefined ? 'невідомо' : b > 100 ? 'від живлення' : b + '%'; }}, RV = /\{(час|дата|позивний|батарея)\}/g;
  const fill = X.tplFill = t => t.replace(RV, (_, k) => VAR[k]()), vars = t => t.search(RV) >= 0;

  const sheet = h => { X.closeSheet(); const d = document.createElement('div'); d.className = 'msh'; d.innerHTML = `<div style="max-height:85vh;overflow-y:auto">${h}</div>`; d.addEventListener('click', e => { if (e.target === d || e.target.dataset.x) d.remove(); }); document.body.append(d); return d; };

  /** Список шаблонів. k — відкрита розмова: текст стане в її поле; без неї питаємо, куди передати. */
  X.tplSheet = k => {
    const l = list(), d = sheet(`<b style="font-size:18px">📝 Шаблони повідомлень</b><div class="muted" style="margin:4px 0 8px">${k ? 'Торкніться шаблону, і текст стане в поле повідомлення.' : 'Торкніться шаблону, далі виберіть, кому його надіслати.'}</div>
      ${l.map((t, i) => `<div style="display:flex;gap:6px;margin-top:8px"><button class="btn" data-tu="${i}" style="flex:1;min-width:0;text-align:left;padding:10px 14px;height:auto;white-space:normal;overflow-wrap:anywhere">${e5(t)}</button><button class="chip" data-te="${i}" aria-label="Змінити">✏️</button></div>`).join('') || '<div class="muted">Шаблонів ще немає.</div>'}
      <button class="btn pri" id="tpa" style="margin-top:14px">➕ Новий шаблон</button><button class="btn" id="tpb" style="margin-top:8px">📟 Записати шаблони в плату</button><button class="btn" data-x="1" style="margin-top:8px">Закрити</button>`);
    d.querySelectorAll('[data-tu]').forEach(b => b.onclick = () => { const t = fill(l[+b.dataset.tu]); if (!k) return X.ask(t); d.remove(); const m = document.getElementById('mtx'); if (m) { m.value = m.value.trim() ? m.value.trim() + ' ' + t : t; m.oninput(); m.focus(); } });
    d.querySelectorAll('[data-te]').forEach(b => b.onclick = () => edit(+b.dataset.te, k)); d.querySelector('#tpa').onclick = () => edit(-1, k); d.querySelector('#tpb').onclick = () => board(k);
  };

  function edit(i, k) {
    const l = list(), d = sheet(`<b style="font-size:18px">${i < 0 ? '➕ Новий шаблон' : '✏️ Змінити шаблон'}</b><div class="form" style="padding:8px 0 0"><textarea id="tpt" rows="3" maxlength="400" placeholder="Наприклад: Виїхав о {час}, буду за годину" style="width:100%;box-sizing:border-box">${e5(i < 0 ? '' : l[i])}</textarea></div>
      <div class="muted" style="font-size:13px;margin-top:6px">Можна вставити те, що підставиться під час надсилання:</div><div class="chips" style="padding:0;flex-wrap:wrap;gap:6px;margin-top:6px">${Object.keys(VAR).map(v => `<button class="chip" data-tv="{${v}}">${v}</button>`).join('')}</div>
      <button class="btn pri" id="tps" style="margin-top:14px">💾 Зберегти</button>${i > 0 ? '<button class="btn" id="tpu" style="margin-top:8px">↑ Поставити першим</button>' : ''}${i < 0 ? '' : '<button class="btn red" id="tpd" style="margin-top:8px">🗑 Видалити</button>'}<button class="btn" id="tpx" style="margin-top:8px">Скасувати</button>`), t = d.querySelector('#tpt'), back = () => X.tplSheet(k); t.focus();
    d.querySelectorAll('[data-tv]').forEach(b => b.onclick = () => { const s = t.selectionStart; t.setRangeText(b.dataset.tv, s, t.selectionEnd, 'end'); t.focus(); });
    d.querySelector('#tps').onclick = () => { const x = t.value.trim(); if (!x) return alert('Напишіть текст шаблону.'); if (l.some((y, j) => y === x && j !== i)) return alert('Такий шаблон уже є.'); if (i < 0) l.push(x); else l[i] = x; save(l); back(); };
    const u = d.querySelector('#tpu'), r = d.querySelector('#tpd'); if (u) u.onclick = () => { l.unshift(...l.splice(i, 1)); save(l); back(); }; if (r) r.onclick = () => { if (!confirm(`Видалити шаблон «${l[i]}»?`)) return; l.splice(i, 1); save(l); back(); }; d.querySelector('#tpx').onclick = back;
  }

  // ---------- на саму плату: вона вміє надсилати їх без телефона ----------
  const admin = (n, v) => X.send(W().b(1, W().f32(2, X.my()).b(4, W().v(1, 6).b(2, (typeof v === 'string' ? W().s(n, v) : W().v(n, v)).out()).v(3, 1).out()).f32(6, X.newId()).v(10, 1).out()).out());
  let want = null;
  X.onAdmin = a => { if (a[11] && want) { const f = want; want = null; f(str(g1(a, 11))); } };
  /** Читає список із плати. Плата, що щойно писала у пам'ять, може відповісти не одразу, тому питаємо тричі. */
  const read = cb => { let n = 0; const f = want = s => { clearInterval(t); cb(s); }, ask = () => { if (want !== f) return clearInterval(t); if (++n > 3 || !X.on()) { clearInterval(t); want = null; return cb(null); } admin(10, 1); }, t = setInterval(ask, 3000); ask(); };
  function board(k) {
    if (!X.on() || !X.ready) return alert('Спершу підключіть плату.');
    const l = list().filter(t => !vars(t) && !/[|\n]/.test(t)), skip = list().length - l.length, pick = new Set(); let sum = -1; for (const t of l) if (sum + 1 + len(t) <= MAX) { sum += 1 + len(t); pick.add(t); }
    const d = sheet(`<b style="font-size:18px">📟 Шаблони на платі</b><div class="muted" style="margin:4px 0 8px">Плата «${e5(X.nm(X.my()))}» зможе надсилати їх сама, без телефона. Пам'яті в неї на ${MAX} байт, це приблизно 100 українських літер на всі шаблони разом.</div><div id="tpn" class="muted">Читаю, що на платі зараз…</div>
      ${l.map((t, i) => `<label style="display:flex;gap:10px;align-items:center;margin:10px 0"><input type="checkbox" data-tc="${i}" style="width:22px;height:22px;flex:0 0 auto" ${pick.has(t) ? 'checked' : ''}><span style="overflow-wrap:anywhere">${e5(t)}</span></label>`).join('')}
      ${skip ? `<div class="muted" style="font-size:13px">Не підходять для плати: ${skip}. Вона не вміє підставляти {час}, {батарея} тощо, і не приймає знак «|» та кілька рядків.</div>` : ''}<b id="tpc" style="display:block;margin-top:8px"></b><button class="btn pri" id="tpw" style="margin-top:8px">💾 Записати в плату</button>
      <div class="muted" style="font-size:13px;margin-top:10px"><b>Як надіслати з плати:</b> на екрані повідомлень довго тримайте кнопку, виберіть «Відповісти» → «Шаблоном» (в англійській прошивці Reply → With Preset), а якщо листів ще немає — «Лист із шаблону» (в англійській прошивці New Preset Msg). Далі коротке натискання гортає, довге вибирає. Перший рядок «[Кому передати]» (або [Select Destination]) — кому надіслати. Українське меню й літери на екрані дає прошивка «Meshtastic українською»: LoRa → Прошивки.</div><button class="btn" id="tpx" style="margin-top:12px">Назад</button>`);
    const $ = s => d.querySelector(s), sel = () => l.filter((_, i) => $(`[data-tc="${i}"]`).checked), cnt = () => { const n = len(sel().join('|')), c = $('#tpc'); c.textContent = `Вибрано ${sel().length}: ${n} з ${MAX} байт` + (n > MAX ? ' — забагато, зніміть зайві' : ''); c.style.color = n > MAX ? '#ff7a6b' : ''; $('#tpw').disabled = n > MAX || !n; };
    d.querySelectorAll('[data-tc]').forEach(c => c.onchange = cnt); cnt(); $('#tpx').onclick = () => X.tplSheet(k);
    const now = s => { if (d.isConnected) $('#tpn').innerHTML = s === null ? '⚠ Плата не сказала, що в ній записано.' : s ? 'Зараз на платі: ' + s.split('|').map(e5).join(' · ') : 'Зараз на платі шаблонів немає.'; }; read(now);
    $('#tpw').onclick = () => {
      if (!X.on() || !X.ready) return alert('Плата відключилася. Підключіть її й спробуйте ще раз.'); const v = sel().join('|'), b = $('#tpw'); b.disabled = true; b.textContent = 'Записую…'; want = null; admin(36, v);
      setTimeout(() => read(s => { if (d.isConnected) { b.textContent = '💾 Записати в плату'; cnt(); now(s); } alert(s === v ? '✓ Записано. Плата підтвердила шаблони.' : s === null ? 'Плата не відповіла. Можливо, шаблони не записалися: спробуйте ще раз.' : 'Плата залишила старі шаблони. Можливо, її прошивка їх не підтримує.'); }), 1200);
    };
  }
})();
