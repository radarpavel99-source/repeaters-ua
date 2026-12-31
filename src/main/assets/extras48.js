// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Meshtastic: телефон питає, чи перевести плату на іншу частоту
(function () {
  const X = window.meshX, {W, patch} = X, L = localStorage, now = () => Date.now(), mhz = f => f.toFixed(3).replace('.', ',') + ' МГц';
  const live = () => X.on() && X.ready && !!X.cfg[6], cname = () => (X.chanList().find(c => c.i === 0) || {}).name || '', calc = u => __rf.calc(__rf.of(u), cname());
  const st = () => { try { const m = JSON.parse(L.meshMv); return m && now() - m.t < 9e5 ? m : null; } catch (e) { return null; } }, put = m => { if (m) L.meshMv = JSON.stringify(m); else delete L.meshMv; };
  const others = () => X.known().filter(k => !X.isUp(k[0]));

  /** Плата й запам'ятована група переходять разом, інакше телефон одразу запропонував би повернутися. */
  X.moveTo = u => {
    const cl = X.chanList().filter(k => k.psk.length > 1), b = calc(u), up = X.known().find(k => X.isUp(k[0])), grp = cl.length && !L.meshGrpNo && !(X.foreign && X.foreign() && !X.foreign().rf);
    if (grp) { L.meshGrp = JSON.stringify({u: __ms.link(cl, u), n: cl[0].name || 'Group', reg: X.rfReg(u), t: now(), node: X.my()}); if (b && up && others().length) put({f: b.f, id: X.my(), from: up[0], n: X.devName(up), s: 1, t: now()}); }
    X.apply([[34, W().b(6, u).out()]], b ? '📡 Записано: ' + mhz(b.f) + '.' : 'Записано.');
  };
  let busy = 0;
  /** Після перезапуску першої плати пропонуємо перевести другу, а потім повернутися. */
  function next() {
    const m = st(); if (!m || busy || !live() || X.sweeping()) return; const c = calc(X.cfg[6]), there = c && Math.abs(c.f - m.f) < .002;
    if (m.s === 1 && X.my() === m.id && there) { const o = others()[0]; if (!o) return put(null); busy = 1; setTimeout(() => { busy = 0; if (!live() || X.my() !== m.id) return;
      if (!confirm(`Плата «${m.n}» вже на ${mhz(m.f)}.\n\nПлата «${X.devName(o)}» лишилася на старій частоті, і вони не чують одна одну. Перевести й її?\n\nЯ підключуся до неї, тож вона має бути ввімкнена й поруч.`)) return put(null); put({...m, s: 2, t: now()}); X.dial(o[0]); X.upd(); }, 900); }
    else if (m.s === 2 && X.my() !== m.id && there && !X.foreign()) { busy = 1; setTimeout(() => { busy = 0; put(null); if (X.known().some(k => k[0] === m.from) && confirm(`✅ Обидві плати на ${mhz(m.f)}.\n\nПовернути телефон до плати «${m.n}»?`)) { X.dial(m.from); X.upd(); } }, 1500); }
  }
  const oc = X.onCfg; X.onCfg = () => { if (oc) oc(); next(); };

  /** Стати на частоту, де чути пристрій. */
  X.goHz = (slot, who) => {
    if (!live()) return alert('Спершу підключіть плату.'); const u = X.fput(patch(X.cfg[6], {1: 1, 2: 0, 3: 0, 4: 0, 5: 0, 11: slot}), 14, 0), c = calc(u), a = calc(X.cfg[6]); if (a && Math.abs(a.f - c.f) < .001 && a.sf === c.sf && a.bw === c.bw) return who ? 0 : alert('Плата вже на цій частоті.');
    if (confirm(`${who ? `📡 На ${mhz(c.f)} чути: ${who}.\n\nВаша плата працює на ${mhz(a.f)}. ` : ''}Перевести вашу плату на ${mhz(c.f)}, режим LongFast?\n\nВи бачитимете пристрої на цій частоті. Чат лишиться закритим: чужі його не прочитають, і їхніх листів ви теж не побачите.`)) X.moveTo(u);
  };
})();
