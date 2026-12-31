// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Meshtastic: на якій частоті працює плата і всі налаштування радіо
(function () {
  const X = window.meshX, {rd, W, g1, str, flt, patch} = X, $$ = id => document.getElementById(id), Z = new Uint8Array(0);
  // код: [назва, від, до, цикл передачі %, межа дБм] — таблиця з прошивки Meshtastic
  const RG = {14: ['Україна 433', 433, 434.7, 10, 10], 15: ['Україна 868', 868, 868.6, 1, 14], 2: ['Європа 433', 433, 434, 10, 10], 3: ['Європа 868', 869.4, 869.65, 10, 27], 1: ['США 915', 902, 928, 100, 30], 4: ['Китай', 470, 510, 100, 19], 5: ['Японія', 920.5, 923.5, 100, 13], 6: ['Австралія 915', 915, 928, 100, 30], 7: ['Корея', 920, 923, 100, 23], 8: ['Тайвань', 920, 925, 100, 27], 10: ['Індія', 865, 867, 100, 30], 11: ['Нова Зеландія 865', 864, 868, 100, 36], 12: ['Таїланд', 920, 925, 100, 16], 22: ['Австралія 433', 433.05, 434.79, 100, 14], 23: ['Казахстан 433', 433.075, 434.775, 100, 10], 24: ['Казахстан 863', 863, 868, 100, 30]};
  // код: [ім'я в прошивці, смуга, SF, CR, пояснення]
  const PR = {0: ['LongFast', 250, 11, 5, 'стандартний'], 7: ['LongMod', 125, 11, 8, 'далі, повільніше'], 1: ['LongSlow', 125, 12, 8, 'найдалі, дуже повільно'], 9: ['LongTurbo', 500, 11, 8, 'далеко, широка смуга'], 3: ['MediumSlow', 250, 10, 5, 'середня дальність'], 4: ['MediumFast', 250, 9, 5, 'середня, швидше'], 5: ['ShortSlow', 250, 8, 5, 'близько'], 6: ['ShortFast', 250, 7, 5, 'близько, швидко'], 8: ['ShortTurbo', 500, 7, 5, 'найшвидше, найближче']};
  const BW = {31: 31.25, 62: 62.5}, hash = s => { let h = 5381; for (const c of new TextEncoder().encode(s)) h = (Math.imul(h, 33) + c) >>> 0; return h; };
  const f32 = v => { const d = new DataView(new ArrayBuffer(4)); d.setFloat32(0, v); return d.getUint32(0); };
  /** Записує дробове поле: звичайний patch уміє лише цілі. */
  const fput = (u, n, v) => { const b = patch(u, {[n]: null}); return v ? new Uint8Array([...b, ...W().f32(n, f32(v)).out()]) : b; };
  X.fput = fput; X.rfReg = u => of(u).reg;
  const of = u => { const c = rd(u || Z), n = (k, d = 0) => { const v = g1(c, k); return v === undefined ? d : v; }; return {pre: n(1), mode: n(2), bw: n(3), sf: n(4), cr: n(5), off: c[6] ? flt(g1(c, 6)) : 0, reg: n(7), hop: n(8, 3), tx: n(9), pw: n(10) | 0, slot: n(11), duty: n(12), boost: n(13), ovr: c[14] ? flt(g1(c, 14)) : 0}; };
  /** Повторює розрахунок прошивки. name — назва основного каналу. */
  function calc(s, name) {
    const r = RG[s.reg]; if (!r) return null; let p = s.pre ? PR[s.mode] || PR[0] : ['Custom', BW[s.bw] || s.bw, s.sf, s.cr]; let bad = '';
    if (!s.pre && !(p[1] && p[2] && p[3]) || r[2] - r[1] < p[1] / 1000 - 1e-6) { if (r[2] - r[1] < p[1] / 1000) bad = 'Смуга ширша за дозволений діапазон: плата сама повернеться на LongFast.'; p = PR[0]; }
    const [nm, bw, sf, cr] = p, n = Math.max(1, Math.floor((r[2] - r[1]) / (bw / 1000) + 1e-4)), own = name || nm, i = (s.slot ? s.slot - 1 : hash(own)) % n, at = k => r[1] + bw / 2000 + k * bw / 1000;
    const f = (s.ovr || at(i)) + s.off / 1, ts = 2 ** sf / bw, air = len => ts * (20.25 + 8 + Math.max(0, Math.ceil((8 * len - 4 * sf + 44) / (4 * (sf - (ts > 16 ? 2 : 0))))) * cr);
    return {r, nm, bw, sf, cr, n, i, f, at, own, bad, pw: s.pw > 0 && s.pw < r[4] ? s.pw : r[4], bps: sf * bw * 1000 / 2 ** sf * 4 / cr, air: air(66), out: f - bw / 2000 < r[1] - 1e-4 || f + bw / 2000 > r[2] + 1e-4};
  }
  const cname = () => (X.chanList().find(c => c.i === 0) || {}).name || '', live = () => X.on() && X.ready && !!X.cfg[6], mhz = f => f.toFixed(3).replace('.', ',');
  X.rfNow = () => { const c = live() && calc(of(X.cfg[6]), cname()); return c ? mhz(c.f) + ' МГц' : ''; };
  /** Чи почують плати одна одну: частота, смуга й SF мають збігтися. */
  X.rfSame = (a, na, b, nb) => { const x = calc(of(a), na), y = calc(of(b), nb); return !x || !y || Math.abs(x.f - y.f) < .002 && x.bw === y.bw && x.sf === y.sf; };
  window.__rf = {calc, of, hash, PR, RG};

  let st = null, forId = 0, base = '';
  const S = 'width:100%;height:46px;border-radius:12px;background:#162026;color:#E6EEF0;border:1px solid #2A3A40;padding:0 12px;font-size:15px';
  const sel = (id, l, v) => `<select id="${id}" style="${S}">${(l.some(x => x[0] === v) ? l : [[v, 'інше (' + v + ')'], ...l]).map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  const row = (a, b) => `<div style="display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-top:1px solid #22313A"><span class="muted">${a}</span><span style="text-align:right">${b}</span></div>`;
  const chk = (id, v, t) => `<label style="display:flex;gap:10px;align-items:center;margin:10px 0"><input type="checkbox" id="${id}" style="width:22px;height:22px;flex:0 0 auto" ${v ? 'checked' : ''}> ${t}</label>`;
  function card(s, title) {
    const c = calc(s, cname()); if (!c) return `<div class="box" style="margin:0 0 12px"><b>📡 ${s.reg ? 'Діапазон № ' + s.reg + ': розрахунку для нього немає' : 'Регіон не вибрано: плата мовчить'}</b><div class="muted">${s.reg ? '' : 'Виберіть «Україна 433» чи інший, під вашу плату й антену.'}</div></div>`;
    return `<div class="box" style="margin:0 0 12px"><div class="muted">${title}</div><div style="font-size:32px;font-weight:700;margin:2px 0" id="rff">${mhz(c.f)} <span style="font-size:18px">МГц</span></div>
      <div class="muted" style="margin-bottom:8px">займає ${mhz(c.f - c.bw / 2000)} – ${mhz(c.f + c.bw / 2000)}</div>${c.bad ? `<p>⚠ ${c.bad}</p>` : ''}${c.out ? '<p>⚠ Частота виходить за межі вибраного регіону.</p>' : ''}
      ${row('Діапазон регіону', `${c.r[0]}: ${String(c.r[1]).replace('.', ',')}–${String(c.r[2]).replace('.', ',')} МГц`)}${row('Слот', s.ovr ? 'задано власну частоту' : `${c.i + 1} з ${c.n}${s.slot ? '' : ` · сам, за назвою «${esc(c.own)}»`}`)}${row('Режим', `${c.nm === 'Custom' ? 'власний' : c.nm}`)}${row('Смуга · SF · CR', `${String(c.bw).replace('.', ',')} кГц · SF${c.sf} · 4/${c.cr}`)}${row('Швидкість', c.bps >= 1000 ? (c.bps / 1000).toFixed(1).replace('.', ',') + ' кбіт/с' : Math.round(c.bps) + ' біт/с')}${row('Коротке повідомлення в ефірі', c.air >= 1000 ? '≈ ' + (c.air / 1000).toFixed(1).replace('.', ',') + ' с' : '≈ ' + Math.round(c.air) + ' мс')}${row('Потужність', `${c.pw} дБм (${Math.round(10 ** (c.pw / 10))} мВт)`)}${row('Частка часу на передачу', s.duty ? 'обмеження знято' : c.r[3] === 100 ? 'без обмежень' : `до ${c.r[3]} %`)}${row('Стрибків', s.hop)}${row('Передавач', s.tx ? '🟢 увімкнено' : '⛔ вимкнено, лише приймає')}</div>`;
  }
  function build() {
    const s = st, v = (a, b) => ({[a]: b}); let u = patch(X.cfg[6], {1: s.pre ? 1 : 0, 2: s.pre ? s.mode : 0, 3: s.pre ? 0 : s.bw, 4: s.pre ? 0 : s.sf, 5: s.pre ? 0 : s.cr, 7: s.reg, 8: s.hop, 9: s.tx ? 1 : 0, 10: s.pw, 11: s.slot, 12: s.duty ? 1 : 0, 13: s.boost ? 1 : 0});
    return fput(u, 14, s.ovr);
  }
  X.renderRf = m => {
    if (!live()) { m.insertAdjacentHTML('beforeend', `<div class="form"><div class="box"><b>${X.on() ? '🟡 Читаю налаштування плати…' : '⚪ Плату не підключено'}</b><div class="muted">Частоту видно, коли плата на зв'язку.</div></div></div>`); return; }
    const now = of(X.cfg[6]), key = JSON.stringify(now); if (!st || forId !== X.my() || base !== key) { st = {...now}; forId = X.my(); base = key; }
    const c = calc(st, cname()), ch = JSON.stringify(st) !== key, r = RG[st.reg];
    // своя частота: межі з урахуванням смуги, щоб сигнал не виліз за регіон
    const h2 = (c ? c.bw : 125) / 2000, flo = r ? Math.ceil((r[1] + h2) * 1000 - 1e-6) / 1000 : 0, fhi = r ? Math.floor((r[2] - h2) * 1000 + 1e-6) / 1000 : 0, fval = t => { const v = +String(t).trim().replace(',', '.'); return v > 0 ? v : 0; }, fok = v => v >= flo - 1e-6 && v <= fhi + 1e-6;
    const fsay = t => { const v = fval(t); return !String(t).trim() ? 'Зараз частоту вибирає плата сама, за назвою каналу.' : !v || !fok(v) ? `<b style="color:#F2A65A">Можна від ${mhz(flo)} до ${mhz(fhi)} МГц</b>` : `Сигнал займе ${mhz(v - h2)} – ${mhz(v + h2)} МГц`; };
    m.insertAdjacentHTML('beforeend', `<div class="form" style="padding-top:0">${c && r && fhi >= flo ? `<div class="box" style="margin:0 0 12px;border:1px solid #5FD3B4"><b>🎚 Своя частота передачі, МГц</b><div class="muted" style="font-size:13px">Зараз плата на ${mhz(calc(now, cname()) ? calc(now, cname()).f : c.f)}</div><div style="display:grid;grid-template-columns:56px 1fr 56px;gap:8px;margin:10px 0 6px"><button class="btn" id="rf0" aria-label="нижче на 25 кГц">−</button><input id="rfo" inputmode="decimal" style="text-align:center;font-size:22px" placeholder="${mhz(c.f)}" value="${st.ovr ? mhz(st.ovr) : ''}"><button class="btn" id="rf1" aria-label="вище на 25 кГц">+</button></div>
        <div class="muted" style="font-size:13px" id="rfe">${fsay(st.ovr ? mhz(st.ovr) : '')}</div><div class="muted" style="font-size:13px">Дозволено ${mhz(flo)} – ${mhz(fhi)} · крок кнопок 25 кГц · приймає на тій самій частоті</div><button class="btn pri" id="rfq" style="margin-top:10px">💾 Поставити цю частоту</button>${st.ovr ? '<button class="btn" id="rfa" style="margin-top:8px">↩ Автоматично, за назвою каналу</button>' : ''}</div>` : ''}${card(now, 'Плата «' + esc(X.nm(X.my())) + '» зараз працює на')}
      ${ch ? `<div style="border-left:3px solid #F2C15A;padding-left:10px">${card(st, '✏️ Після запису буде')}</div>` : ''}
      
      <h3>⚙️ Інші налаштування радіо</h3><label>Регіон</label>${sel('rfg', [[0, 'не вибрано — плата мовчить'], ...[14, 2, 15, 3, 1, 4, 5, 6, 7, 8, 10, 11, 12, 22, 23, 24].map(k => [k, `${RG[k][0]} · ${RG[k][1]}–${RG[k][2]} МГц`])], st.reg)}
      <label>Режим — однаковий на всіх платах групи</label>${sel('rfm', [...[0, 7, 1, 9, 3, 4, 5, 6, 8].map(k => [k, `${PR[k][0]} — ${PR[k][4]} (${PR[k][1]} кГц, SF${PR[k][2]})`]), [99, 'Власні параметри…']], st.pre ? st.mode : 99)}
      ${st.pre ? '' : `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px"><div><label>Смуга, кГц</label>${sel('rfb', [[31, '31,25'], [62, '62,5'], [125, '125'], [250, '250'], [500, '500']], st.bw)}</div><div><label>SF</label>${sel('rfs', [7, 8, 9, 10, 11, 12].map(k => [k, 'SF' + k]), st.sf)}</div><div><label>CR</label>${sel('rfc', [5, 6, 7, 8].map(k => [k, '4/' + k]), st.cr)}</div></div><p class="muted">Більший SF — далі, але повільніше. Вужча смуга — теж далі, але плати мають точно збігатися за частотою.</p>`}
      ${c && !st.ovr ? `<label>Частотний слот</label>${sel('rfn', [[0, 'Сам, за назвою каналу'], ...Array.from({length: Math.min(c.n, 200)}, (_, k) => [k + 1, `${k + 1} — ${mhz(c.at(k))} МГц`])], st.slot)}` : ''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label>Стрибків</label>${sel('rfh', [1, 2, 3, 4, 5, 6, 7].map(k => [k, k + (k === 3 ? ' — стандарт' : '')]), st.hop)}</div><div><label>Потужність, дБм</label><input id="rfp" type="number" min="0" max="${r ? r[4] : 30}" value="${st.pw}"></div></div><p class="muted">0 — найбільша дозволена${r ? `: ${r[4]} дБм (${Math.round(10 ** (r[4] / 10))} мВт)` : ''}.</p>
      ${chk('rft', st.tx, 'Передавач увімкнено')}${chk('rfx', st.boost, 'Підсилений прийом (плати з SX1262, як Heltec V3)')}${r && r[3] < 100 ? chk('rfd', st.duty, `Зняти обмеження часу передачі ${r[3]} %. Лише якщо дозволяє ваша ліцензія`) : ''}
      <button class="btn pri" id="rfw" style="margin-top:10px" ${ch ? '' : 'disabled'}>💾 Записати у плату</button>${ch ? '<button class="btn" id="rfz" style="margin-top:8px">↩ Скасувати зміни</button>' : ''}
      <p class="muted">Плати чують одна одну, лише коли однакові частота, смуга й SF. Змінили тут — підключіть другу плату: у «Чатах» з'явиться кнопка «Приєднати до групи», вона перенесе все сама.</p></div>`);
    const on = (id, f) => { const e = $$(id); if (e) e.onchange = () => { f(e); render(); }; }, num = (k, lo, hi) => e => { const v = Math.round(+e.value); st[k] = isFinite(v) ? Math.max(lo, Math.min(hi, v)) : now[k]; };
    on('rfg', e => { st.reg = +e.value; st.slot = 0; st.ovr = 0; if (st.reg && !now.reg) st.tx = 1; if (RG[st.reg] && st.pw > RG[st.reg][4]) st.pw = 0; });
    on('rfm', e => { const v = +e.value; st.slot = 0; if (v === 99) { const p = PR[st.mode] || PR[0]; st.pre = 0; st.bw = p[1]; st.sf = p[2]; st.cr = p[3]; } else { st.pre = 1; st.mode = v; st.bw = now.pre ? now.bw : 0; st.sf = now.pre ? now.sf : 0; st.cr = now.pre ? now.cr : 0; } });
    on('rfb', e => { st.bw = +e.value; st.slot = 0; }); on('rfs', e => st.sf = +e.value); on('rfc', e => st.cr = +e.value); on('rfn', e => st.slot = +e.value); on('rfh', e => st.hop = +e.value); on('rfp', num('pw', 0, r ? r[4] : 30));
    on('rft', e => st.tx = e.checked ? 1 : 0); on('rfx', e => st.boost = e.checked ? 1 : 0); on('rfd', e => st.duty = e.checked ? 1 : 0);
const fr = $$('rfo'); if (fr) { // друкуємо без перемальовування, щоб дотик до кнопки не губився
      const see = () => { const v = fval(fr.value), e = $$('rfe'); st.ovr = v && fok(v) ? v : 0; e.innerHTML = fsay(fr.value); $$('rfw').disabled = JSON.stringify(st) === key; };
      fr.oninput = see; fr.onchange = () => { see(); setTimeout(() => { if ($$('rfo') === fr && document.activeElement !== fr) render(); }, 400); };
      const step = d => { const n = Math.round(((fval(fr.value) || c.f) + d) * 1000) / 1000; st.ovr = Math.min(fhi, Math.max(flo, n)); render(); }; $$('rf0').onclick = () => step(-.025); $$('rf1').onclick = () => step(.025);
      if ($$('rfa')) $$('rfa').onclick = () => { st.ovr = 0; render(); };
      $$('rfq').onclick = () => { const v = fval(fr.value); if (!v || !fok(v)) return alert(`Введіть частоту від ${mhz(flo)} до ${mhz(fhi)} МГц.`); st.ovr = v; if (JSON.stringify(st) === key) return X.tell ? X.tell('Плата вже на цій частоті.') : 0; $$('rfw').disabled = false; $$('rfw').onclick(); };
    }
    if ($$('rfz')) $$('rfz').onclick = () => { st = null; render(); };
    $$('rfw').onclick = () => {
      const a = calc(now, cname()), b = calc(st, cname()); if (!st.reg && !confirm('Без регіону плата замовкне. Записати?')) return;
      const mv = b && (!a || Math.abs(a.f - b.f) > .002 || a.bw !== b.bw || a.sf !== b.sf);
      if (mv && !confirm(`Плата перейде на ${mhz(b.f)} МГц (${b.bw} кГц, SF${b.sf}).\n\nІнші плати чутимуть її, лише коли теж перейдуть. Потім я запитаю, чи перевести й другу.\n\nАнтену прикручено, і вона на ${b.r[1] < 500 ? '433' : b.r[1] < 900 ? '868' : '915'} МГц? Без антени можна спалити передавач.`)) return;
      const u = build(); st = null;
      if (mv) X.moveTo(u); else X.apply([[34, W().b(6, u).out()]], b ? '📡 Записано: ' + mhz(b.f) + ' МГц.' : 'Записано.');
    };
  };
  const oc = X.onCfg; X.onCfg = () => { if (oc) oc(); if (X.isOpenPage() && localStorage.meshSub === 'rf') render(); };
})();
