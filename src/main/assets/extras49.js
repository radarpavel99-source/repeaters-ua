// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Meshtastic: батарея, датчики і як часто їх оновлювати
(function () {
  const X = window.meshX, {W, rd, g1, flt, patch, nodes} = X, L = localStorage, now = () => Date.now(), e9 = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), Z = new Uint8Array(0);
  const nf = (v, d) => (+v).toFixed(d).replace(/\.?0+$/, m => d ? '' : m).replace('.', ',').replace('-', '−');

  // ---------- що означають числа: поле, назва, одиниця, знаків після коми, 1 — ціле ----------
  const ENV = [[1, '🌡', '°C', 1], [2, '💧 вологість', '%', 0], [3, '🧭 тиск', 'гПа', 0], [5, '⚡ датчик', 'В', 2], [6, 'струм', 'мА', 0], [7, '🌫 якість повітря IAQ', '', 0, 1], [4, 'опір газу', 'МОм', 2], [8, '📏 відстань', 'мм', 0], [9, '💡 світло', 'лк', 0], [12, '☀ УФ', 'лк', 1], [14, '💨 вітер', 'м/с', 1], [13, 'напрям', '°', 0, 1], [16, 'пориви', 'м/с', 1], [15, '⚖ вага', 'кг', 2], [18, '☢ радіація', 'мкР/год', 1], [19, '🌧 дощ за годину', 'мм', 1], [20, 'за добу', 'мм', 1], [21, '🌱 вологість ґрунту', '%', 0, 1], [22, 'ґрунт', '°C', 1], [40, '🌩 блискавок за годину', '', 0, 1], [41, 'до грози', 'км', 0]];
  const AIR = [[4, 'PM1', 'мкг/м³', 0, 1], [5, 'PM2,5', 'мкг/м³', 0, 1], [6, 'PM10', 'мкг/м³', 0, 1], [13, 'CO₂', 'ppm', 0, 1]], PW = [[1, '⚡ канал 1', 'В', 2], [2, '', 'мА', 0], [3, 'канал 2', 'В', 2], [4, '', 'мА', 0], [5, 'канал 3', 'В', 2], [6, '', 'мА', 0]];
  const take = (u, T) => { const q = rd(u), o = {}; for (const [k, , , , int] of T) if (q[k]) { const v = int ? g1(q, k) : flt(g1(q, k)); if (Number.isFinite(v)) o[k] = Math.round(v * 100) / 100; } return Object.keys(o).length ? o : null; };
  const show = (o, T) => T.filter(([k]) => o[k] !== undefined).map(([k, n, u, d]) => `${n ? n + ' ' : ''}${nf(o[k], d)}${u ? ' ' + u : ''}`);
  const span = s => { const m = Math.floor(s / 60); return m < 60 ? m + ' хв' : m < 1440 ? Math.floor(m / 60) + ' год' : Math.floor(m / 1440) + ' дн.'; };

  const was = X.onTele;
  X.onTele = (n, t) => {
    if (was) was(n, t); const o = nodes[n] = nodes[n] || {};
    if (t[2]) { const d = rd(g1(t, 2)); if (d[1] || d[2]) o.bT = now(); if (d[5]) o.up = g1(d, 5); }
    const put = (k, u, T) => { const v = take(u, T); if (v) { o[k] = v; o[k + 'T'] = now(); } }; if (t[3]) put('env', g1(t, 3), ENV); if (t[4]) put('air', g1(t, 4), AIR); if (t[5]) put('pw', g1(t, 5), PW);
  };
  const old = t => t && now() - t > 9e5 ? ` <span class="muted">(${X.ago(t)})</span>` : '';
  X.batTxt = n => { const o = nodes[n] || {}; if (o.bat === undefined) return ''; const v = o.volt ? ' · ' + nf(o.volt, 2) + ' В' : ''; return (o.bat > 100 ? '🔌 від живлення' + (o.volt > 1 ? v : '') : `<span style="color:${o.bat < 15 ? '#ff7a6b' : o.bat < 35 ? '#F2C15A' : '#3ddc84'}">${o.bat < 15 ? '🪫' : '🔋'} ${o.bat}%</span>${v}`) + old(o.bT); };
  X.senTxt = n => { const o = nodes[n] || {}, r = [['env', ENV], ['air', AIR], ['pw', PW]].filter(([k]) => o[k] && now() - o[k + 'T'] < 864e5).map(([k, T]) => show(o[k], T).join(' · ') + old(o[k + 'T'])); return r.join('<br>'); };
  /** Батарея й датчики одним блоком; порожньо, коли нода нічого не повідомляла. */
  X.telTxt = n => [X.batTxt(n), X.senTxt(n)].filter(Boolean).join('<br>');

  // ---------- як часто ----------
  const EV = [[1, '1 хв'], [2, '2 хв'], [5, '5 хв'], [10, '10 хв'], [30, '30 хв'], [60, '1 год'], [0, 'Не питати: лише коли нода сама озветься']], ev = () => L.meshPol === '0' ? 0 : EV.some(e => e[0] === +L.meshEv && e[0]) ? +L.meshEv : 2;
  X.every = () => (ev() || 2) * 6e4;
  /** Чим перепитати ноду: 2 — батарея, 3 — датчики, 0 — лише «ти тут?». Відповідь щоразу дає й свіжий сигнал. */
  const sen = {};
  X.telReq = n => { const o = nodes[n] || {}, g = Math.max(6e5, X.every()); if (!o.bT || now() - o.bT > g) { const a = sen[n] = sen[n] || {}; if (!a.b || now() - a.b > g) { a.b = now(); return 2; } } const a = sen[n] = sen[n] || {}; if (!a.e || now() - a.e > (o.env ? g : 36e5)) { a.e = now(); return 3; } return 0; };
  X.telLabel = () => ev() ? 'кожні ' + EV.find(e => e[0] === ev())[1] : 'коли нода озветься';

  // ---------- картка своєї плати ----------
  X.ownCard = () => {
    if (!X.on() || !X.ready || !X.my()) return ''; const n = X.my(), o = nodes[n] || {}, s = X.senTxt(n);
    return `<div class="box" id="owc" style="margin:0 0 4px"><b>📟 Моя плата: ${e9(X.nm(n))}</b><div style="margin-top:4px">${X.batTxt(n) || '<span class="muted">Заряд ще не надійшов, плата надсилає його раз на хвилину-дві.</span>'}${o.up ? ` <span class="muted">· працює ${span(o.up)}</span>` : ''}</div>${s ? `<div style="margin-top:4px">${s}</div>` : ''}<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="chip" onclick="meshX.telSet()">⏱ Оновлення: ${X.telLabel()}</button>${X.grHas(n) ? `<button class="chip" onclick="meshX.openGr(${n})">📈 Графіки</button>` : ''}${X.scrOpen ? '<button class="chip" onclick="meshX.scrOpen()">🔆 Екран і батарея</button>' : ''}</div></div>`;
  };

  // ---------- вікно налаштувань ----------
  X.telSet = () => {
    const d = document.createElement('div'), live = X.on() && X.ready && X.cfg[1], on = live && X.mod[6] && !!g1(rd(X.mod[6]), 3); d.id = 'tls'; d.className = 'msh';
    d.innerHTML = `<div style="max-height:85vh;overflow-y:auto"><b style="font-size:18px">⏱ Як часто оновлювати</b><div class="muted" style="margin:4px 0 8px">Сигнал, батарею й датчики інших нод. Працює, поки відкрито чати. Коли нода озветься сама, дані оновляться одразу.</div>
      <div class="chips" style="flex-wrap:wrap;gap:8px">${EV.map(([v, t]) => `<button class="chip${v === ev() ? ' on' : ''}" data-ev="${v}">${t}</button>`).join('')}</div>
      <div class="muted" style="font-size:13px;margin-top:8px">Що частіше, то швидше сідають батареї. Якщо нод багато, застосунок питає рідше, щоб не забивати частоту. Ноду, яку не чути понад 15 хв, показано як «чули … тому».</div>
      <b style="display:block;margin-top:16px">🌡 Датчики моєї плати</b><div class="muted" style="margin:4px 0 8px">Якщо до плати припаяно датчик (BME280, SHT31, INA219 та інші на шині I²C), вона читатиме його й передаватиме дані у вашу закриту групу. Місце не передається.</div>
      ${live ? `<button class="btn" id="tle">${on ? '⏹ Вимкнути датчики' : '▶ Увімкнути датчики'}</button><div class="muted" style="font-size:13px;margin-top:4px">Плата перезапуститься.</div>` : '<div class="muted">Спершу підключіть плату.</div>'}<button class="btn pri" id="tlx" style="margin-top:14px">Готово</button></div>`;
    document.body.appendChild(d); const shut = () => { d.remove(); if (X.refresh) X.refresh(); }; d.onclick = e => { if (e.target === d) shut(); }; d.querySelector('#tlx').onclick = shut;
    d.querySelectorAll('[data-ev]').forEach(b => b.onclick = () => { const v = +b.dataset.ev; L.meshPol = v ? '1' : '0'; if (v) L.meshEv = v; d.querySelectorAll('[data-ev]').forEach(c => c.classList.toggle('on', c === b)); const c = document.getElementById('mpo'); if (c) c.checked = !!v; });
    const t = d.querySelector('#tle'); if (t) t.onclick = () => { shut(); X.apply([[35, W().b(6, patch(X.mod[6] || Z, {3: on ? null : 1})).out()]], on ? '⏹ Датчики вимкнено.' : '🌡 Датчики ввімкнено. Дані з\'являться за кілька хвилин, якщо датчик під\'єднано.'); };
  };
})();
