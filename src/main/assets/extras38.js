// ── 9.4: цифрові рації — вид зв'язку, Color Code, слот, ID, групи й позивні (без голосу)
(function () {
  const X = window.__sdr.x, H = {}, $$ = id => document.getElementById(id), S = localStorage, now = () => Date.now(), J = (k, d) => { try { return JSON.parse(S[k]) || d; } catch (e) { return d; } }, put = (k, v) => { try { S[k] = JSON.stringify(v); } catch (e) {} }, on1 = (i, f) => { const e = $$(i); if (e) e.onclick = f; }, all$ = (m, s, f) => m.querySelectorAll(s).forEach(f);
  const K = 1e6, RG = [['h2', '2 м', [[144 * K, 146 * K, 12500, 'FM']]], ['h70', '70 см', [[430 * K, 440 * K, 12500, 'FM']]], ['pmr', 'PMR 446', [[446.00625 * K, 446.19375 * K, 6250, 'FM']]], ['v', '146–174', [[146 * K, 174 * K, 12500, 'FM']]], ['u', '400–430', [[400 * K, 430 * K, 12500, 'FM']]], ['u2', '440–470', [[440 * K, 470 * K, 12500, 'FM']]]];
  const NM = {DMR: ['DMR', '#5FD3B4'], 'D-STAR': ['D-STAR', '#6EA8FE'], YSF: ['YSF (Yaesu C4FM)', '#F2C94C'], NXDN: ['NXDN', '#F2994A'], P25: ['P25', '#EB5757'], dPMR: ['dPMR', '#BB8AF0'], TETRA: ['TETRA', '#F28CB1']};
  const C = {r: ['h70'], f: '', thr: 10, ...J('digC', {})}, saveC = () => put('digC', C); let L = J('digL', []), hit = null, un = 0, sT = 0, dT = 0;
  const is = () => { const j = X.on() && X.job(); return j && j.k === 'dig' ? j : null; }, fF = f => (f / 1e6).toFixed(4).replace(/0$/, '').replace('.', ','), save = () => { clearTimeout(sT); sT = setTimeout(() => put('digL', L), 800); }, ago = t => { const s = Math.round((now() - t) / 1000); return s < 60 ? s + ' с тому' : s < 3600 ? Math.round(s / 60) + ' хв тому' : new Date(t).toLocaleString('uk-UA', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'}); };
  const draw = () => { if (!dT && X.at('dig')) dT = setTimeout(() => { dT = 0; list(); }, 200); };

  // ---------- дані від приймача ----------
  /** Частота трохи пливе: до 4 кГц — той самий канал. */
  const ent = (f, t) => { let e = L.find(x => x.t === t && Math.abs(x.f - f) < 4000); if (!e) { e = {f, t, at: now(), n: 0, c: []}; L.unshift(e); } return e; };
  H.dig = v => {
    const p = v.split('|'), f = +p[0], t = p[1], o = {}; if (!NM[t]) return; p.slice(2).forEach(x => { const i = x.indexOf('='); o[x.slice(0, i)] = x.slice(i + 1); }); const e = ent(f, t); e.at = now(); e.n++; const l = X.lv(); if (l && l.q > 0) e.q = Math.round(l.q);
    for (const k of ['m', 'cc', 'nac', 'ran', 'w', 'dg', 'rpt']) if (o[k] !== undefined) e[k] = o[k];
    const sl = o.sl || '0'; e.sl = e.sl || {}; const z = e.sl[sl] = e.sl[sl] || {}; z.at = now(); if (o.v) z.v = +o.v; else if (o.d) z.v = 0; if (o.e) { z.e = 1; e.e = now(); }
    if (o.src) { let c = e.c.find(x => x.s === o.src && x.d === (o.dst || '') && x.sl === sl); if (!c) { c = {s: o.src, d: o.dst || '', g: o.g, sl}; e.c.push(c); } c.at = now(); c.dt = o.d ? 1 : 0; if (o.e) c.e = 1; if (o.sos) c.sos = 1; e.c.sort((a, b) => b.at - a.at); e.c = e.c.slice(0, 20); z.s = o.src; }
    if (hit && Math.abs(hit.f - f) < 4000) hit.t = t; L.sort((a, b) => b.at - a.at); L = L.slice(0, 100); save(); draw();
  };
  H.dgh = v => { const [f, q, s] = v.split('|'); if (s === '1') hit = {f: +f, q: +q, at: now()}; else { if (s === '?') un++; hit = null; } draw(); };

  // ---------- сторінка ----------
  const idN = s => /^255\d{4}$/.test(s) ? s + ' 🇺🇦' : s, who = (e, c) => { if (e.t !== 'DMR') return `<b>${esc(c.s)}</b>${c.d ? ' → ' + esc(c.d) : ''}`; const d = c.d === '16777215' ? 'усім' : c.g === '1' ? 'група ' + c.d : 'ID ' + idN(c.d); return `<b>ID ${idN(c.s)}</b> → ${d}`; };
  const facts = e => [e.t === 'DMR' && e.cc !== undefined && `Color Code <b>${+e.cc}</b>`, e.t === 'DMR' && e.m && (e.m === 'r' ? 'ретранслятор' : 'напряму, без ретранслятора'), e.nac && `NAC <b>${esc(e.nac)}</b>`, e.ran !== undefined && `RAN <b>${+e.ran}</b>`, e.t === 'NXDN' && (e.w === '96' ? 'канал 12,5 кГц' : 'канал 6,25 кГц'), e.t === 'YSF' && e.w && `режим ${esc(e.w)}`, e.dg && `DG-ID <b>${+e.dg}</b>`, e.t === 'TETRA' && e.m === 'r' && 'базова станція', e.rpt && `через <b>${esc(e.rpt)}</b>`, e.q && `${e.q} дБ`].filter(Boolean).join(' · ');
  const card = e => { const live = is() && now() - e.at < 1500, sl = Object.entries(e.sl || {}).filter(([k, z]) => k !== '0' && now() - z.at < 1500 && z.v && live).map(([k]) => k); return `<div class="box" style="margin-top:8px;border-left:4px solid ${NM[e.t][1]}"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="font-size:19px">${fF(e.f)} <span class="muted">МГц</span></b><b style="color:${NM[e.t][1]}">${NM[e.t][0]}</b></div><div class="muted">${facts(e)}</div>${e.e && e.c.every(c => !c.s || c.e) ? '<div>🔒 Розмова зашифрована</div>' : ''}${e.c.slice(0, 5).map(c => `<div style="margin-top:4px">${c.sos ? '🆘 ' : ''}${live && now() - c.at < 1500 ? '🟢 ' : ''}${who(e, c)}${c.sl !== '0' ? ` <span class="muted">слот ${c.sl}</span>` : ''}${c.dt ? ' <span class="muted">дані</span>' : ''}${c.e ? ' 🔒' : ''} <span class="muted">${ago(c.at)}</span></div>`).join('')}<div class="muted" style="margin-top:4px">${live ? '🟢 зараз в ефірі' + (sl.length ? ', слот ' + sl.join(' і ') : '') : ago(e.at)}</div><div class="chips" style="padding:6px 0 0"><button class="chip" data-dgf="${e.f}">🎯 Стежити</button><button class="chip" data-dgx="${e.f}|${e.t}">Прибрати</button></div></div>`; };
  function list() {
    const s = $$('dgs'), l = $$('dgl'); if (!s || !l) return; const j = is();
    s.innerHTML = !j ? '' : j.scan ? hit ? `<div style="font-size:18px">${hit.t ? '🟢 ' + NM[hit.t][0] : '🟡 Є сигнал, визначаю вид'}</div><div class="muted">${fF(hit.f)} МГц · ${hit.q} дБ</div>` : `<div style="font-size:18px">🔎 Шукаю сигнали</div>${un ? `<div class="muted">Пропущено не цифрових або невідомих: ${un}</div>` : ''}` : `<div style="font-size:18px">🎯 Стежу за ${fF(j.f)} МГц</div><div class="muted">${L.some(e => Math.abs(e.f - j.f) < 4000 && now() - e.at < 1500) ? '🟢 є цифрова передача' : 'чекаю передачі'}</div>`; s.style.display = j ? '' : 'none';
    l.innerHTML = L.length ? L.map(card).join('') + '<button class="btn" id="dgc" style="margin-top:12px">🗑 Очистити список</button>' : '<p class="muted">Знайдені цифрові рації з\'являться тут.</p>';
    all$(l, '[data-dgf]', b => b.onclick = () => one(+b.dataset.dgf)); all$(l, '[data-dgx]', b => b.onclick = () => { const [f, t] = b.dataset.dgx.split('|'); L = L.filter(e => !(e.f === +f && e.t === t)); save(); list(); }); on1('dgc', () => { if (confirm('Прибрати всі знайдені рації?')) { L = []; un = 0; save(); list(); } });
  }
  const can = () => { if (!X.need()) return false; if (!Android.sdrDig) { alert('Оновіть застосунок'); return false; } return true; };
  function one(f) { if (!can()) return; X.noFox(); hit = null; C.f = fF(f); saveC(); X.run({k: 'dig', f, m: 'FM', dec: 'dig', au: false, sq: 99}); render(); }
  function scan() { const r = RG.filter(x => C.r.includes(x[0])).flatMap(x => x[2]); if (!r.length) return alert('Виберіть хоча б один діапазон'); if (!can()) return; X.noFox(); hit = null; un = 0; X.run({k: 'dig', dig: 1, scan: r, listen: true, thr: C.thr}); render(); }
  X.PG.dig = m => {
    $('#title').textContent = 'SDR: цифрові рації'; const j = is();
    m.innerHTML = X.subs() + `<div class="form" style="padding-top:0"><p class="muted" style="margin-top:0">Визначає вид цифрового зв'язку й читає відкриті службові дані: Color Code, слот, ID, групу, позивний. Голосу не відтворює, шифрування не обходить.</p><div class="box" id="dgs" style="text-align:center"></div>
      <h3>Знайти цифрові рації</h3><div class="chips" style="padding:0;flex-wrap:wrap">${RG.map(([k, n]) => `<button class="chip ${C.r.includes(k) ? 'on' : ''}" data-dgr="${k}">${n}</button>`).join('')}</div>
      <div style="display:flex;gap:8px;margin-top:8px"><button class="btn pri" id="dgg">${j && j.scan ? '🔄 Почати спочатку' : '🔎 Сканувати'}</button>${j ? '<button class="btn" id="dgz">⏹ Стоп</button>' : ''}</div>${j && j.scan ? '<button class="btn" id="dgn" style="margin-top:8px">⏭ Пропустити цей сигнал</button>' : ''}
      <h3>Одна частота</h3><div style="display:flex;gap:8px"><input id="dgi" inputmode="decimal" placeholder="438,5000 МГц" value="${esc(C.f)}" aria-label="Частота, МГц"><button class="btn" id="dgo" style="width:auto;white-space:nowrap">🎯 Стежити</button></div>
      <h3>Знайдене</h3><div id="dgl"></div><div id="sdb"></div>
      <details style="margin-top:12px"><summary>Що означають ці дані</summary><p class="muted"><b>Color Code</b> — код ретранслятора DMR від 0 до 15: у рації він має збігатися.<br><b>Слот</b> — DMR ділить канал на два, тож на одній частоті йдуть дві розмови.<br><b>ID</b> — номер рації. Аматорські українські починаються з 255.<br><b>Група</b> — кому адресовано виклик.<br><b>NAC, RAN, DG-ID</b> — такі самі коди доступу в P25, NXDN і YSF.<br>Для D-STAR позивні видно лише тоді, коли початок передачі прийнято цілком. Для dPMR і TETRA — лише сам вид зв'язку.</p></details>
      <p class="muted">⚠️ Не публікуйте частоти й номери рацій військових та служб.</p></div>`;
    X.bindSubs(m); X.box(); list(); all$(m, '[data-dgr]', b => b.onclick = () => { const k = b.dataset.dgr; C.r = C.r.includes(k) ? C.r.filter(x => x !== k) : [...C.r, k]; saveC(); b.classList.toggle('on', C.r.includes(k)); });
    on1('dgg', scan); on1('dgz', () => { X.stopJ(); hit = null; render(); }); on1('dgn', () => Android.sdrNext()); on1('dgo', () => { const f = parseFloat($$('dgi').value.replace(',', '.')); if (!(f >= 24 && f <= 1766)) return alert('Частота від 24 до 1766 МГц'); one(Math.round(f * 1e6)); });
  };
  setInterval(() => { if (is() || L.length) draw(); }, 1000);
  X.SUB.splice(X.SUB.findIndex(x => x[0] === 'radar'), 0, ['dig', '📟 Цифрові рації']); window.__sdr.dig = {L: () => L, C};
  const om = window.sdrMsg; window.sdrMsg = (k, v) => { om(k, v); if (H[k]) H[k](v); };
  if (typeof CHANGES === 'object') CHANGES['9.4'] = ['📟 SDR → «Цифрові рації»: сам шукає й визначає DMR, D-STAR, YSF, NXDN, P25, dPMR і TETRA', '🔢 DMR: Color Code, слот, ID рації та група. YSF і D-STAR: позивні й ретранслятор', '🔒 Видно, коли розмова зашифрована'];
})();
