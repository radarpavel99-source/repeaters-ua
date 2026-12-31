// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Повітряна тривога: вибрані райони, звук, лист у закриту групу. Дані: https://neptun.in.ua/ (відкритий API). Стежить служба AlertService, тут — налаштування й показ.
(function () {
  const $$ = id => document.getElementById(id), L = localStorage, droid = k => !!(window.Android && Android[k]), A = window.UA_AREAS || {}, SITE = 'https://neptun.in.ua/';
  const DEF = {on: false, areas: [], sec: 15, yelLoud: false, voice: true, mesh: false, bell: true};
  const cfg = () => { try { return {...DEF, ...JSON.parse(L.alCfg || '{}')}; } catch (e) { return {...DEF}; } }, put = c => { L.alCfg = JSON.stringify(c); if (droid('alertCfg')) Android.alertCfg(L.alCfg); };
  const st = () => { try { return droid('alertState') ? JSON.parse(Android.alertState()) : {}; } catch (e) { return {}; } };
  const hm = t => new Date(t).toLocaleTimeString('uk-UA', {hour: '2-digit', minute: '2-digit'}), long = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 60 ? m + ' хв' : m < 2880 ? `${Math.floor(m / 60)} год ${m % 60} хв` : Math.floor(m / 1440) + ' дн.'; };
  const SRC = `<p class="muted" style="margin:10px 0 0">Дані: <a href="#" data-alsrc style="color:#5FD3B4">Карта повітряних тривог — NEPTUN</a>. Це не офіційне оповіщення: можливі затримки й помилки. Сирени й офіційний застосунок «Повітряна тривога» важливіші.</p>`;
  const srcBind = m => m.querySelectorAll('[data-alsrc]').forEach(a => a.onclick = e => { e.preventDefault(); droid('openUrl') ? Android.openUrl(SITE) : window.open(SITE); });
  let ob = '', thr = null, thrT = 0, thrE = '';

  /** Стан вибраних районів одним блоком. */
  function now(c, s) {
    if (!c.on || !c.areas.length) return '';
    if (s.lost || s.live === false) return `<div class="box" role="alert" style="margin:10px 0;border:2px solid #F2A65A"><b>⚠ Тривоги зараз не надходять</b><div class="muted">${s.live === false ? 'Служба не працює: вимкніть і ввімкніть стеження.' : 'Немає зв\'язку з Нептуном. Тиша нічого не означає, стежте за сиренами.'}${s.err ? '<br>' + esc(s.err) : ''}</div></div>`;
    if (!s.ok) return '<div class="box" style="margin:10px 0">Перевіряю…</div>'; const act = c.areas.filter(a => s.act && s.act[a.k]);
    return (act.length ? act.map(a => { const v = s.act[a.k]; return `<div class="box" role="alert" style="margin:10px 0;background:${v.red ? '#5a1f22' : '#4d3f14'};border:2px solid ${v.red ? '#F25F5C' : '#F2C15A'}"><b style="font-size:18px">${v.red ? '🔴 Повітряна тривога' : '🟡 Тривога, жовтий рівень'}</b><div>${esc(a.n)}</div><div class="muted">з ${hm(v.since)}, триває ${long(v.since)}</div></div>`; }).join('') : `<div class="box" style="margin:10px 0;border:1px solid #5FD3B4"><b>🟢 Тривоги немає</b><div class="muted">${c.areas.map(a => esc(a.n)).join(', ')} · перевірено ${hm(s.ok)}</div></div>`) + (s.stale ? '<p class="muted">⚠ У Нептуна давно немає змін: дані можуть бути застарілі.</p>' : '');
  }

  // ---------- загрози в області: лише поки сторінку відкрито ----------
  const TH = {uav: '🛵 Ударний дрон', recon: '👁 Розвідник', fpv: '🚁 FPV-дрон', missile: '🚀 Ракета', ballistic: '☄️ Балістика', kab: '💣 КАБ', mig31k: '✈️ МіГ-31К', unknown: '❔ Невідома ціль'};
  async function threats() { if (Date.now() - thrT < 15000) return; thrT = Date.now(); try { thr = JSON.parse(await fetchText(SITE + 'api/v1/threats')).threats; thrE = ''; } catch (e) { thrE = e.message; } thrD(); }
  function thrD() {
    const e = $$('alth'); if (!e) return; const c = cfg(), O = new Set(c.areas.map(a => a.o)); if (!thr) { e.textContent = thrE ? 'Не завантажилося: ' + thrE : 'Завантажую…'; return; }
    const l = thr.filter(t => O.has(t.region) && t.status !== 'resolved').sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 15);
    e.innerHTML = l.map(t => `<div style="padding:7px 0;border-bottom:1px solid #22313A"><b>${TH[t.type] || esc(t.title || '❔')}${t.count > 1 ? ' × ' + (+t.count) : ''}</b> <span class="muted">${hm(t.updatedAt)}${t.advisory ? ' · спостереження, не сигнал тривоги' : ''}</span><div class="muted">${esc(t.areaOnly ? t.region + ', точного місця немає' : [t.locality, t.district].filter(Boolean).join(', ') || t.region)}${t.status === 'stale' ? ' · застаріле' : ''}</div></div>`).join('') || '<span class="muted">У вашій області загроз не позначено.</span>';
  }

  function page(m) {
    $('#title').textContent = 'Повітряна тривога'; const c = cfg(), s = st(), X = window.meshX, S = 'width:100%;height:46px;border-radius:12px;background:#162026;color:#E6EEF0;border:1px solid #2A3A40;padding:0 12px;font-size:15px';
    const chk = (k, t, d) => `<label style="display:flex;gap:10px;align-items:flex-start;margin:12px 0"><input type="checkbox" data-al="${k}" ${c[k] ? 'checked' : ''} style="width:22px;height:22px;flex:0 0 auto"> <span>${t}${d ? `<br><span class="muted" style="font-size:13px">${d}</span>` : ''}</span></label>`;
    if (!droid('alertCfg')) { m.innerHTML = moreTabs() + '<div class="box">Потрібна новіша версія застосунку.</div>'; return; }
    m.innerHTML = moreTabs() + `<div class="form" style="padding-top:0"><div id="alnow">${now(c, s)}</div>
      ${chk('on', '<b>Стежити за тривогами</b>', window.PC ? 'Працює, поки програму запущено, навіть коли вікно закрите.' : 'Працює й при закритому застосунку. Потрібен інтернет.')}
      <h3>Мої райони</h3>${c.areas.map((a, i) => `<div class="freq"><div><b>${esc(a.n)}</b><div class="muted" style="font-size:13px">${esc(!a.all ? a.o : (A[a.o] || [0, []])[1].length ? 'будь-який район області' : 'усе місто')}</div></div><button class="chip" data-alx="${i}" aria-label="Прибрати ${esc(a.n)}">✕</button></div>`).join('') || '<p class="muted">Ще не вибрано. Додайте свій район нижче.</p>'}
      <label>Область</label><select id="alo" style="${S}"><option value="">Виберіть…</option>${Object.keys(A).sort((a, b) => a.localeCompare(b, 'uk')).map(o => `<option ${o === ob ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>
      ${ob ? `<label>Район</label><select id="alr" style="${S}"><option value="*">${A[ob][1].length ? 'уся область: будь-який її район' : esc(ob)}</option>${A[ob][1].map((r, i) => `<option value="${i}">${esc(r[1])}</option>`).join('')}</select><button class="btn pri" id="ala" style="margin-top:10px">➕ Додати</button>` : '<button class="btn" id="alg" style="margin-top:10px">📍 Підказати за моїм місцем</button><p class="muted">Рахує сам застосунок. Нептун вашого місця не дізнається: звідти завжди береться список усієї країни.</p>'}
      <h3>Як сповіщати</h3><p class="muted">🔴 Червоний рівень (ракети, масований удар) звучить гучно, як будильник. 🟡 Жовтий (дрони) — звичайне сповіщення.</p>
      ${chk('yelLoud', 'Жовтий теж гучно')}${chk('voice', 'Казати голосом', window.PC ? 'Поки вікно програми відкрите.' : 'Поки застосунок відкрито або згорнуто.')}
      <label>Перевіряти кожні</label><select id="als" style="${S}">${[[10, '10 секунд'], [15, '15 секунд'], [30, '30 секунд, менше витрачає батарею'], [60, '1 хвилину']].map(([v, n]) => `<option value="${v}" ${v === c.sec ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px"><button class="btn" id="alt1">🔊 Перевірити червоний</button><button class="btn" id="alt2">🔔 Перевірити жовтий</button></div>
      ${!window.PC && droid('alertBat') && !Android.alertBat() ? '<div class="box" style="margin:12px 0;border:1px solid #F2A65A"><b>⚠ Телефон може приспати стеження</b><div class="muted" style="margin:4px 0 8px">Дозвольте «Репітерам» працювати без обмежень батареї. На Xiaomi ще ввімкніть «Автозапуск» у відомостях про застосунок.</div><button class="btn" id="alb">Відкрити налаштування батареї</button></div>' : ''}
      <h3>🕸 На плати Meshtastic</h3>${chk('mesh', 'Надсилати тривогу й відбій у закриту групу', 'Дійде до тих, у кого немає інтернету. Плата при цьому виходить в ефір, і її можна запеленгувати. Увімкніть лише на одному телефоні чи ПК, інакше листи подвояться.')}
      ${c.mesh ? chk('bell', 'Дзвінок на бузер плат', 'Спрацює, якщо на платі ввімкнено зовнішнє сповіщення і дзвінок. Де під\'єднати бузер — «🔧 Датчики».') + `<p class="muted">${X && X.on() ? X.isClosed(X.ch0()) ? '✅ Плату підключено, піде у групу «' + esc(X.chans[X.ch0()] || '') + '».' : '⚠ На платі немає закритої групи: лист не піде.' : '⚠ Плату зараз не підключено.'}</p>` : ''}
      ${c.areas.length ? '<h3>Загрози у вашій області</h3><div class="box" style="margin:0" id="alth"></div>' : ''}${SRC}</div>`;
    srcBind(m); const sv = o => { put({...cfg(), ...o}); render(); };
    m.querySelectorAll('[data-al]').forEach(e => e.onchange = () => { const k = e.dataset.al; if (k === 'on' && e.checked && !cfg().areas.length) { e.checked = false; return alert('Спершу додайте свій район.'); } if (k === 'mesh' && e.checked && !confirm('Під час тривоги ваша плата сама вийде в ефір і надішле лист закритій групі. Увімкнути?')) { e.checked = false; return; } sv({[k]: e.checked}); });
    m.querySelectorAll('[data-alx]').forEach(b => b.onclick = () => { const l = cfg().areas; l.splice(+b.dataset.alx, 1); sv({areas: l, ...(l.length ? {} : {on: false})}); });
    $$('alo').onchange = e => { ob = e.target.value; render(); }; $$('als').onchange = e => sv({sec: +e.target.value});
    const add = (o, r) => { const l = cfg().areas, a = r ? {k: r[0], n: r[1], o} : {k: A[o][0], n: o, o, all: true}; if (l.some(x => x.k === a.k)) return alert('Уже є у списку.'); if (l.length >= 20) return alert('Досить: не більше 20 районів.'); const first = !l.length; l.push(a); ob = ''; sv({areas: l, ...(first ? {on: true} : {})}); };
    if ($$('ala')) $$('ala').onclick = () => { const v = $$('alr').value; add(ob, v === '*' ? null : A[ob][1][+v]); };
    if ($$('alg')) $$('alg').onclick = () => { let b = null; for (const o in A) for (const r of A[o][1]) { const d = dist(me, {lat: r[2], lon: r[3]}); if (!b || d < b.d) b = {d, o, r}; } if (b && confirm(`${me.approx ? '⚠ GPS ще немає, місце приблизне.\n\n' : ''}Схоже, це ${b.r[1]}, ${b.o}. Межі району застосунок не знає, тож перевірте.\n\nДодати?`)) add(b.o, b.r); };
    $$('alt1').onclick = () => Android.alertTest(true); $$('alt2').onclick = () => Android.alertTest(false); if ($$('alb')) $$('alb').onclick = () => Android.alertBatOpen(); if (c.areas.length) { thrD(); threats(); }
  }
  setInterval(() => { if (tab === 'more' && msub === 'al' && $$('alth') && !document.hidden) threats(); }, 20000);

  // ---------- події від служби ----------
  window.alertEv = (kind, loud, text, say) => { if (say && cfg().voice && droid('speak')) setTimeout(() => Android.speak(say), 600); alertSt(); };
  window.alertMesh = t => { const X = window.meshX; if (X && X.on() && X.isClosed(X.ch0())) X.sendText(t, 0xffffffff, true); };
  const bar = () => { const c = cfg(), s = st(); return c.on && s.act && (Object.keys(s.act).length || s.lost || s.live === false) ? now(c, s) : ''; };
  window.alertSt = () => { const e = $$('alnow'), h = $$('alhome'); if (e) { const c = cfg(), t = now(c, st()); if (e.dvh !== t) { e.dvh = t; e.innerHTML = t; } } if (h) { const t = bar(); if (h.dvh !== t) { h.dvh = t; h.innerHTML = t && t + SRC; srcBind(h); } } };

  const g = MENU.find(x => x[0] === 'Ефір'); if (g) g[1].push(['al', '🚨', 'Повітряна тривога']); if (typeof DESC === 'object') DESC.al = 'ваш район, звук, лист на плати';
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    const p = window.renderMore; window.renderMore = m => { if (msub === 'al') { page(m); bindMoreTabs(m); return; } p(m); };
    const h = window.renderHome; window.renderHome = m => { h(m); m.insertAdjacentHTML('afterbegin', '<div id="alhome" style="padding:0 16px"></div>'); alertSt(); };
    if (/^#al$/.test(location.hash)) openAl(); else if (tab === 'home') render();
  }, 0));
  window.openAl = () => { tab = 'more'; msub = 'al'; detail = null; render(); };
  window.__al = {cfg, now, put};
})();
