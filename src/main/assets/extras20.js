// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── 7.1: розклад EiBi, журнал SWL, пошук усюди, свій головний екран, повна копія, набори одним натисканням, перенесення з копії
(function () {
  const $$ = id => document.getElementById(id), droid = k => !!(window.Android && Android[k]);
  // невелике сховище для великих даних (розклад, водоспад)
  const db = new Promise((ok, no) => { const r = indexedDB.open('big', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); db.catch(() => {});
  const kv = window.kv = {get: k => db.then(d => new Promise((ok, no) => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); })), set: (k, v) => db.then(d => new Promise((ok, no) => { const t = d.transaction('kv', 'readwrite'); v === undefined ? t.objectStore('kv').delete(k) : t.objectStore('kv').put(v, k); t.oncomplete = () => ok(); t.onerror = () => no(t.error); }))};
  const openPg = (s, d) => { tab = 'more'; msub = localStorage.msub = s; detail = null; render(); };
  const wrapMore = (k, t, fn) => window.addEventListener('DOMContentLoaded', () => { const p = window.renderMore; window.renderMore = m => { if (msub === k) { $('#title').textContent = t; fn(m); bindMoreTabs(m); } else p(m); }; });

  // ---------- Розклад короткохвильових станцій EiBi ----------
  const LG = {E: 'англійська', F: 'французька', D: 'німецька', R: 'російська', UK: 'українська', S: 'іспанська', A: 'арабська', M: 'китайська', J: 'японська', K: 'корейська', P: 'португальська', I: 'італійська', RO: 'румунська', TU: 'турецька', PO: 'польська', FS: 'перська', HI: 'гінді', UR: 'урду', VN: 'в\'єтнамська', TH: 'тайська', IN: 'індонезійська', BY: 'білоруська', BU: 'болгарська', HU: 'угорська', CZ: 'чеська', SK: 'словацька', GR: 'грецька', SC: 'сербохорватська', LT: 'литовська', LV: 'латиська', FI: 'фінська', SWE: 'шведська', NO: 'норвезька', DA: 'данська', HB: 'іврит', TB: 'тибетська', DR: 'дарі', PS: 'пушту', KU: 'курдська', HA: 'гауса', SWA: 'суахілі', SO: 'сомалійська', AM: 'амхарська', '-CW': 'Морзе', '-MX': 'музика', '-TS': 'точний час', '-TY': 'телетайп/факс', '-HF': 'авіаційна', '-EC': 'несуча', '-VO': 'голос'};
  const CT = {UKR: 'Україна', G: 'Британія', USA: 'США', CHN: 'Китай', D: 'Німеччина', F: 'Франція', ROU: 'Румунія', RUS: 'Росія', BLR: 'Білорусь', POL: 'Польща', E: 'Іспанія', I: 'Італія', TUR: 'Туреччина', IRN: 'Іран', IND: 'Індія', J: 'Японія', KOR: 'Півд. Корея', KRE: 'Півн. Корея', TWN: 'Тайвань', THA: 'Таїланд', VTN: 'В\'єтнам', ARS: 'Сауд. Аравія', UAE: 'ОАЕ', KWT: 'Кувейт', EGY: 'Єгипет', CUB: 'Куба', B: 'Бразилія', AUS: 'Австралія', NZL: 'Нова Зеландія', CAN: 'Канада', AUT: 'Австрія', CVA: 'Ватикан', BUL: 'Болгарія', GRC: 'Греція', ALB: 'Албанія', MDA: 'Молдова', NOR: 'Норвегія', S: 'Швеція', FIN: 'Фінляндія', DNK: 'Данія', HOL: 'Нідерланди', BEL: 'Бельгія', ARM: 'Вірменія', UZB: 'Узбекистан', TJK: 'Таджикистан', MDG: 'Мадагаскар', AFS: 'ПАР', PHL: 'Філіппіни', SNG: 'Сінгапур', LTU: 'Литва', LVA: 'Латвія', ISR: 'Ізраїль', ETH: 'Ефіопія', NIG: 'Нігерія', ASC: 'о. Вознесіння', GUM: 'Гуам', CLN: 'Шрі-Ланка', PAK: 'Пакистан', MRA: 'Півн. Маріани', STP: 'Сан-Томе', BOT: 'Ботсвана', CYP: 'Кіпр', OMA: 'Оман', MNG: 'Монголія', KAZ: 'Казахстан'};
  const DY = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'], UD = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'нд'];
  /** Маска днів (біт 0 — понеділок) або −1, якщо дні не визначені. */
  function days(s) {
    s = (s || '').trim(); if (!s) return 127; if (/^[1-7]+$/.test(s)) return [...s].reduce((a, c) => a | 1 << (c - 1), 0);
    let m = 0; const re = /(Mo|Tu|We|Th|Fr|Sa|Su)(?:-(Mo|Tu|We|Th|Fr|Sa|Su))?/g; let q, left = s.replace(re, '').replace(/[,\s]/g, ''); if (left) return -1;
    while ((q = re.exec(s))) { let a = DY.indexOf(q[1]), b = q[2] ? DY.indexOf(q[2]) : a; for (let i = a; ; i = (i + 1) % 7) { m |= 1 << i; if (i === b) break; } } return m || -1;
  }
  function parse(t) {
    const L = t.replace(/\r/g, '').split('\n'), out = []; if (!/^kHz/i.test(L[0] || '')) return null;
    for (let i = 1; i < L.length; i++) { const p = L[i].split(';'), f = parseFloat(p[0]), q = (p[1] || '').match(/^(\d\d)(\d\d)-(\d\d)(\d\d)$/); if (!(f > 0) || !q || p.length < 8 || p[8] === '8') continue; out.push([f, q[1] * 60 + +q[2], q[3] * 60 + +q[4], days(p[2]), p[2], p[3], p[4], p[5], p[6], p[9] || '', p[10] || '', (p[7] || '').trim(), p[8] || '']); }
    return out.length > 50 ? out : null;
  }
  /** Чи мовить станція о хвилині mi (UTC) у день dw (0 — понеділок). Передача через північ належить попередньому дню. */
  function live(r, mi, dw) {
    const [, a, b, m] = r, on = d => m < 0 || m >> ((d + 7) % 7) & 1; if (a === b || (a === 0 && b === 1440)) return on(dw);
    return a < b ? mi >= a && mi < b && on(dw) : (mi >= a && on(dw)) || (mi < b && on(dw - 1));
  }
  const sun = (y, mo) => { const d = new Date(Date.UTC(y, mo + 1, 0)); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return +d; };
  const season = (n = new Date()) => { const y = n.getUTCFullYear(), a = sun(y, 2), b = sun(y, 9), t = +n; return t < a ? 'b' + String(y - 1).slice(2) : t < b ? 'a' + String(y).slice(2) : 'b' + String(y).slice(2); };
  let EB = null, eg = {q: '', b: '', now: 1, l: ''}, eT = '';
  const ebLoad = () => EB ? Promise.resolve(EB) : kv.get('eibi').then(x => EB = x || null).catch(() => null);
  async function ebGet() {
    const s = season(); eT = 'Завантажую розклад сезону ' + s.toUpperCase() + '…'; eUi(); let er = '';
    for (const u of [`https://www.eibispace.de/dx/sked-${s}.csv`, `http://www.eibispace.de/dx/sked-${s}.csv`]) try { const r = parse(await fetchText(u)); if (!r) throw new Error('несподіваний вміст файлу'); EB = {s, t: Date.now(), r}; await kv.set('eibi', EB); eT = ''; return eUi(); } catch (e) { er = e.message; }
    eT = '⚠ Не завантажилося: ' + er + '. Можна відкрити файл sked-' + s + '.csv з сайту eibispace.de вручну.'; eUi();
  }
  const EBB = [['', 'усі'], ['49', '49 м', 5730, 6300], ['41', '41 м', 7200, 7600], ['31', '31 м', 9250, 9950], ['25', '25 м', 11500, 12200], ['22', '22 м', 13550, 13900], ['19', '19 м', 15000, 15850], ['16', '16 м', 17450, 17900], ['13', '13 м', 21450, 21850], ['sv', 'ДХ/СХ', 0, 1720]];
  const tm = m => String(Math.floor(m / 60) % 25).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const dtx = r => r[3] === 127 ? '' : r[3] < 0 ? r[4] : UD.filter((_, i) => r[3] >> i & 1).join(' ');
  function find(f, tol = 1, at = new Date()) { if (!EB) return []; const mi = at.getUTCHours() * 60 + at.getUTCMinutes(), dw = (at.getUTCDay() + 6) % 7; return EB.r.filter(r => Math.abs(r[0] - f) <= tol && live(r, mi, dw)); }
  const eRow = r => `<div class="freq" style="margin-bottom:6px"><div><b>${r[0]} кГц · ${esc(r[6])}</b><div class="muted" style="font-size:13px">${tm(r[1])}–${tm(r[2])} UTC ${esc(dtx(r))}<br>${esc(LG[r[7]] || r[7] || '—')} · ${esc(CT[r[5]] || r[5])}${r[8] ? ' → ' + esc(r[8]) : ''}</div></div><div style="display:flex;gap:6px"><button class="chip" data-al="${EB.r.indexOf(r)}" aria-label="Нагадати">⏰</button><button class="chip" data-at="${r[0]}|">▶</button></div></div>`;
  function eUi() {
    const e = $$('ebl'); if (!e) return; $$('ebs').innerHTML = (EB ? `Сезон ${EB.s.toUpperCase()}, записів: ${EB.r.length}. Завантажено ${new Date(EB.t).toLocaleDateString('uk')}.${EB.s !== season() ? ' <b style="color:#F2A65A">Сезон змінився — оновіть.</b>' : ''}` : 'Розклад ще не завантажено. Файл невеликий, далі працює без інтернету.') + (eT ? '<br>' + esc(eT) : '');
    if (!EB) { e.innerHTML = ''; return; }
    const n = new Date(), mi = n.getUTCHours() * 60 + n.getUTCMinutes(), dw = (n.getUTCDay() + 6) % 7, b = EBB.find(x => x[0] === eg.b), q = eg.q.toLowerCase(), qf = parseFloat(q.replace(',', '.'));
    const l = EB.r.filter(r => (!eg.now || live(r, mi, dw)) && (!b[2] && b[2] !== 0 || r[0] >= b[2] && r[0] <= b[3]) && (!eg.l || r[7].split(',').includes(eg.l)) && (!q || (/^[\d.,]+$/.test(q) ? Math.abs(r[0] - qf) <= 5 : (r[6] + ' ' + (LG[r[7]] || '') + ' ' + (CT[r[5]] || '')).toLowerCase().includes(q))));
    e.innerHTML = `<div class="muted" style="margin:6px 0">${l.length ? 'Знайдено: ' + l.length + (l.length > 150 ? ', показано перші 150' : '') : 'Нічого не знайдено'}</div>` + l.slice(0, 150).map(eRow).join(''); __ats.bindT(e); if (window.__airBind) __airBind(e, EB.r);
  }
  __ats.reg('eb', '🗓 Розклад', () => `<div id="ebs" class="muted" style="margin:10px 0"></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn pri" id="ebg">⬇️ ${EB ? 'Оновити' : 'Завантажити'}</button><button class="btn" id="ebf">📂 З файлу</button></div>
    <input id="ebq" placeholder="Станція, країна, мова або частота" value="${esc(eg.q)}" style="margin-top:10px"><div class="chips" style="padding:8px 0"><button class="chip ${eg.now ? 'on' : ''}" id="ebn">🕒 Зараз в ефірі</button><button class="chip ${eg.l === 'UK' ? 'on' : ''}" data-el="UK">Українською</button><button class="chip ${eg.l === 'E' ? 'on' : ''}" data-el="E">Англійською</button></div><div class="chips" style="padding:0 0 8px">${EBB.map(b => `<button class="chip ${eg.b === b[0] ? 'on' : ''}" data-eb="${b[0]}">${b[1]}</button>`).join('')}</div><div id="ebl"></div><p class="muted">Дані: EiBi (eibispace.de). Розклад показує, хто має мовити; чи чути станцію, залежить від проходження.</p>`,
  (m, re) => { ebLoad().then(eUi); $$('ebg').onclick = ebGet; $$('ebf').onclick = () => pickFile(t => { const r = parse(t); if (!r) return alert('Це не файл розкладу EiBi (sked-….csv)'); EB = {s: season(), t: Date.now(), r}; kv.set('eibi', EB); eT = ''; re(); }); $$('ebq').oninput = e => { eg.q = e.target.value.trim(); eUi(); }; $$('ebn').onclick = () => { eg.now ^= 1; re(); };
    m.querySelectorAll('[data-el]').forEach(b => b.onclick = () => { eg.l = eg.l === b.dataset.el ? '' : b.dataset.el; re(); }); m.querySelectorAll('[data-eb]').forEach(b => b.onclick = () => { eg.b = b.dataset.eb; re(); }); }, 'mem');

  // ---------- Журнал спостережень (SWL) з даними приймача ----------
  let sw = {c: '', n: '', s: [3, 3, 3, 3, 3]};
  __ats.reg('swl', '📒 Журнал', () => { const S = __ats.S(), my = logs.filter(q => q.swl).slice(-30).reverse(), g = S && EB ? find(S.f / 1000) : [];
    return `<div class="box" style="margin:10px 0">${S ? `<b class="mono">${__ats.fkhz(S.f)}</b> · ${S.mode} · ${S.rssi} дБмкВ ${__ats.sUnit(S.rssi)}<div class="muted">Дата, час, частота, режим і рівень підставляться самі.</div>` : 'Підключіть приймач, щоб записувати спостереження.'}</div>
      ${g.length ? `<div class="muted">За розкладом тут зараз:</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">${g.slice(0, 5).map(r => `<button class="chip" data-sg="${esc(r[6])}">${esc(r[6])}</button>`).join('')}</div>` : ''}
      <label>Станція або позивний</label><input id="swc" value="${esc(sw.c)}"><label>Примітка</label><input id="swn" value="${esc(sw.n)}" placeholder="що чули">
      <label>SINPO: сила, завади, шум, завмирання, загалом (5 — найкраще)</label><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px">${sw.s.map((v, i) => `<select data-ss="${i}" aria-label="${'SINPO'[i]}">${[1, 2, 3, 4, 5].map(k => `<option ${k === v ? 'selected' : ''}>${k}</option>`).join('')}</select>`).join('')}</div>
      <button class="btn pri" id="swg" style="margin-top:10px" ${S ? '' : 'disabled'}>Записати в журнал</button><h3>Останні спостереження</h3>${my.map(q => `<div class="freq" style="margin-bottom:6px"><div><b>${esc(q.call)}</b><div class="muted" style="font-size:13px">${esc(q.d)} ${esc(q.t)} UTC · ${(+q.f * 1000).toFixed(+q.f * 1000 % 1 ? 2 : 0)} кГц ${esc(q.m)}${q.n ? '<br>' + esc(q.n) : ''}</div></div></div>`).join('') || '<p class="muted">Ще порожньо.</p>'}<button class="btn" id="swo">Увесь журнал, ADIF і CSV</button>`; },
  (m, re) => { ebLoad(); $$('swc').oninput = e => sw.c = e.target.value; $$('swn').oninput = e => sw.n = e.target.value; m.querySelectorAll('[data-ss]').forEach(s => s.onchange = () => sw.s[+s.dataset.ss] = +s.value); m.querySelectorAll('[data-sg]').forEach(b => b.onclick = () => { $$('swc').value = sw.c = b.dataset.sg; });
    $$('swo').onclick = () => openPg('log'); $$('swg').onclick = () => { const S = __ats.S(); if (!S || !__ats.on()) return alert('Приймач не підключено'); const c = sw.c.trim(); if (!c) return alert('Вкажіть станцію або позивний'); const n = new Date(), i = n.toISOString();
      logs.push({d: i.slice(0, 10), t: i.slice(11, 16), call: c.toUpperCase(), f: (S.f / 1e6).toFixed(S.mode === 'FM' ? 3 : 5), m: /SB/.test(S.mode) ? 'SSB' : S.mode, s: '', r: '', n: [`SINPO ${sw.s.join('')}`, `${S.rssi} дБмкВ`, sw.n.trim()].filter(Boolean).join(' · '), swl: 1}); saveLogs(); sw.c = sw.n = ''; re(); }; }, 'scan');
  window.__ebCT = CT; window.__ebLG = LG;
  window.__eb = {parse, days, live, season, find, ebLoad, get: () => EB, set: r => { EB = r; }};

  // ---------- Пошук усюди ----------
  let fq = '';
  const strip = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' '); }; let gtx = null;
  function search(q) {
    const s = q.toLowerCase().trim(), out = [], hit = t => String(t || '').toLowerCase().includes(s), num = /^\d+([.,]\d*)?$/.test(s) ? parseFloat(s.replace(',', '.')) : 0; if (s.length < 2) return null; const add = (g, l) => l.length && out.push([g, l.slice(0, 8), l.length]);
    add('Розділи', MENU.flatMap(([, l]) => l).filter(([k, , n]) => hit(n + ' ' + (DESC[k] || ''))).map(([k, i, n]) => [i + ' ' + n, DESC[k] || '', () => openPg(k)]));
    add('Репітери', all().filter(r => num ? String(r.rx).startsWith(s.replace(',', '.')) : hit(r.call + ' ' + (r.city || '') + ' ' + (r.name || ''))).sort((a, b) => dist(me, a) - dist(me, b)).map(r => [`📡 ${r.call} · ${r.rx}`, `${r.city || ''} · ${fmtKm(dist(me, r))} км`, () => { tab = 'list'; detail = r.id; render(); }]));
    add('Канали рації', currentChannels().filter(c => num ? String(c.rx).startsWith(s.replace(',', '.')) : hit(c.name)).map(c => [`📻 ${c.n}. ${c.name || '—'}`, fmtF(c.rx) + ' МГц', () => { tab = 'radio'; rmode = 'edit'; redit = c.n; render(); }]));
    add('Частоти', FREQS.flatMap(([g, , l]) => l.map(x => [g, x])).filter(([g, x]) => num ? String(x[0]).startsWith(s.replace(',', '.')) : hit(x[1] + ' ' + g)).map(([g, x]) => [`📶 ${x[0]} · ${x[1]}`, g, () => { tab = 'freq'; detail = null; render(); const f = $$('fqs'); if (f) { f.value = String(x[0]); f.oninput(); } }]));
    add('Журнал', logs.filter(l => hit(l.call + ' ' + l.n + ' ' + l.f)).reverse().map(l => ['📒 ' + l.call, `${l.d} ${l.t} · ${l.f} МГц`, () => openPg('log')]));
    add('Пам\'ять ATS Mini', __ats.mem().filter(x => hit(x.n) || num && String(x.f / 1000).startsWith(s)).map(x => [`⭐ ${x.n || __ats.fkhz(x.f)}`, __ats.fkhz(x.f) + ' ' + x.m, () => { __ats.go('mem'); openPg('ats'); }]));
    if (EB) add('Станції в розкладі', [...new Map(EB.r.filter(r => num ? Math.abs(r[0] - num) <= 1 : hit(r[6])).map(r => [num ? r[0] + r[6] : r[6], r])).values()].map(r => ['🗓 ' + r[6], `${r[0]} кГц · ${CT[r[5]] || r[5]}`, () => { eg = {q: num ? String(r[0]) : r[6], b: '', now: 0, l: ''}; __ats.go('eb'); openPg('ats'); }]));
    gtx = gtx || Object.entries(GUIDES).map(([k, g]) => [k, g[0], strip(typeof g[1] === 'function' ? '' : g[1])]);
    add('Довідник', gtx.filter(g => hit(g[1] + ' ' + g[2])).map(([k, n, t]) => { const i = t.toLowerCase().indexOf(s); return ['📖 ' + n, i < 0 ? '' : '…' + t.slice(Math.max(0, i - 25), i + 50) + '…', () => { localStorage.gsub = k; if (typeof gsub !== 'undefined') gsub = k; openPg('guide'); }]; }));
    add('Терміни', TERMS.filter(t => hit(t[0] + ' ' + t[1])).map(t => ['❓ ' + t[0], t[1].slice(0, 90), () => openPg('help')]));
    return out;
  }
  function renderFind(m) {
    m.innerHTML = moreTabs() + `<div class="form"><input id="fiq" type="search" placeholder="🔍 Репітер, частота, станція, розділ…" value="${esc(fq)}"><div id="fir"></div></div>`;
    const go = () => { fq = $$('fiq').value; const r = search(fq), e = $$('fir'); if (!r) { e.innerHTML = '<p class="muted">Введіть щонайменше 2 знаки. Шукаю в розділах, репітерах, каналах, частотах, журналі, розкладі станцій, довіднику.</p>'; return; } const fn = [];
      e.innerHTML = r.map(([g, l, n]) => `<div class="muted" style="margin:14px 0 6px">${g}${n > l.length ? ` · ще ${n - l.length}` : ''}</div>` + l.map(x => { fn.push(x[2]); return `<button class="mi" data-fi="${fn.length - 1}" style="width:100%;margin-bottom:6px;min-height:52px"><span style="text-align:left"><b style="display:block">${esc(x[0])}</b><span class="muted" style="font-size:12px">${esc(x[1])}</span></span></button>`; }).join('')).join('') || '<p class="muted">Нічого не знайдено.</p>'; e.querySelectorAll('[data-fi]').forEach(b => b.onclick = () => fn[+b.dataset.fi]()); };
    $$('fiq').oninput = go; go(); ebLoad().then(() => EB && $$('fiq') && go()); if (!fq) $$('fiq').focus();
  }
  MENU[0][1].unshift(['find', '🔍', 'Пошук усюди']); DESC.find = 'репітери, частоти, станції, довідник'; wrapMore('find', 'Пошук', renderFind); window.__find = search;

  // ---------- Свій головний екран ----------
  const DEF = ['freq', 'sos', 'list', 'map', 'radio', 'more:log'], BASE = {freq: ['📶', 'Частоти', '2 м, 70 см, PMR, CB'], sos: ['🆘', 'SOS', 'аварійні частоти, порядок'], list: ['📡', 'Репітери', 'список за відстанню'], map: ['🗺', 'Карта', 'покриття, висоти'], radio: ['📻', 'Рація', 'UV-K1 через OTG'], iss: ['🛰', 'МКС', 'прольоти супутників']};
  const pages = () => ({...BASE, ...Object.fromEntries(MENU.flatMap(([, l]) => l).map(([k, i, n]) => ['more:' + k, [i, n, DESC[k] || '']]))});
  const homeT = () => { try { const l = JSON.parse(localStorage.homeT); if (Array.isArray(l)) return l.filter(k => pages()[k]); } catch (e) {} return DEF; }; let ed = false;
  window.addEventListener('DOMContentLoaded', () => { const p = window.renderHome; window.renderHome = m => { p(m);
    const g = [...m.querySelectorAll('[data-go="freq"]')].map(b => b.parentElement)[0]; if (!g) return; const P = pages(), old = {}; g.querySelectorAll('[data-go]').forEach(b => old[b.dataset.go] = b.querySelector('.muted').innerHTML); const l = homeT();
    g.parentElement.insertAdjacentHTML('afterbegin', '<button class="btn" id="hfi" style="margin-bottom:8px;text-align:left">🔍 Пошук усюди</button>'); $$('hfi').onclick = () => { fq = ''; openPg('find'); };
    g.innerHTML = l.map((k, i) => { const [ic, n, d] = P[k]; return ed ? `<div class="mi" style="gap:6px"><span style="font-size:20px">${ic}</span><b style="flex:1;font-size:13px;text-align:left">${n}</b><button class="chip" data-hu="${i}" aria-label="Вище" style="padding:4px 8px">↑</button><button class="chip" data-hx="${i}" aria-label="Прибрати" style="padding:4px 8px">✕</button></div>` : `<button class="mi" data-go="${k}"><span style="font-size:22px">${ic}</span><span style="text-align:left"><b style="display:block">${n}</b><span class="muted" style="font-size:12px">${old[k] || d}</span></span></button>`; }).join('');
    const sv = x => { localStorage.homeT = JSON.stringify(x); render(); };
    g.insertAdjacentHTML('afterend', ed ? `<select id="hadd" style="margin-top:8px"><option value="">＋ Додати кнопку…</option>${Object.entries(P).filter(([k]) => !l.includes(k)).map(([k, v]) => `<option value="${k}">${v[0]} ${v[1]}</option>`).join('')}</select><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><button class="btn pri" id="hok">Готово</button><button class="btn" id="hrs">Як було спочатку</button></div>` : '<button class="chip" id="hed" style="margin-top:10px">✎ Змінити кнопки</button>');
    g.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const [t, s] = b.dataset.go.split(':'); if (s) return openPg(s); tab = t; detail = null; render(); });
    if (ed) { $$('hok').onclick = () => { ed = false; render(); }; $$('hrs').onclick = () => { delete localStorage.homeT; render(); }; $$('hadd').onchange = e => e.target.value && sv([...l, e.target.value]); g.querySelectorAll('[data-hx]').forEach(b => b.onclick = () => sv(l.filter((_, i) => i !== +b.dataset.hx))); g.querySelectorAll('[data-hu]').forEach(b => b.onclick = () => { const i = +b.dataset.hu; if (!i) return; const x = [...l]; [x[i - 1], x[i]] = [x[i], x[i - 1]]; sv(x); }); } else $$('hed').onclick = () => { ed = true; render(); };
  }; });

  // ---------- Повна копія: дані застосунку + копії рації + розклад ----------
  const SKIP = /^(base|baseM|baseH|cxfTpl|updInfo|specR)$/;
  async function pack() {
    const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!SKIP.test(k)) o[k] = localStorage[k]; }
    const radio = droid('backupB64') ? JSON.parse(Android.listBackups()).sort((a, b) => b.time - a.time).slice(0, 10).map(b => ({n: b.name, t: b.time, b: Android.backupB64(b.name)})).filter(x => x.b) : [];
    return JSON.stringify({type: 'repeaters-full', v: 2, app: droid('appVersion') ? Android.appVersion() : '', t: Date.now(), data: o, radio});
  }
  function unpack(s) {
    let j; try { j = JSON.parse(s); if (j.type !== 'repeaters-full' || !j.data || typeof j.data !== 'object') throw 0; } catch (e) { return alert('Це не файл повної копії'); }
    const have = droid('listBackups') ? JSON.parse(Android.listBackups()).map(b => b.name) : [], rad = (j.radio || []).filter(x => x && x.b && !have.includes(x.n)), cnt = (k, f) => { try { return f(JSON.parse(j.data[k])); } catch (e) { return 0; } };
    if (!confirm(`Копія${j.t ? ' від ' + new Date(j.t).toLocaleString('uk-UA') : ''}:\nжурнал — ${cnt('logs', x => x.length)}, свої репітери — ${cnt('mine', x => x.length)}, набори каналів — ${cnt('sets', x => Object.keys(x).length)}, пам'ять ATS Mini — ${cnt('atsMem', x => x.length)}, нові копії рації — ${rad.length}.\n\nЗамінити цим поточні дані?`)) return;
    let bad = 0; if (droid('importBackup')) for (const x of rad) if (Android.importBackup(String(x.n).replace(/^uvk1_backup_/, ''), x.b)) bad++;
    for (const [k, v] of Object.entries(j.data)) if (!SKIP.test(k)) localStorage[k] = String(v); alert('Відновлено.' + (bad ? ` Копій рації не прийнято: ${bad}.` : '')); if (__bk.hold) __bk.hold().then(() => location.reload()); else location.reload();
  }
  window.__bk = {pack, unpack};
  function bkUi() {
    const e = $$('fbexp'); if (!e || e.dataset.v2) return; e.dataset.v2 = 1; const d = e.closest('.box'), x = d && d.querySelector('.muted'); if (x) x.innerHTML = 'Усе в одному файлі: позивний, свої репітери, журнал, набори, пам\'ять ATS Mini, головний екран, чати й сліди Meshtastic, нічний запис, розклад, калібрування, останні 10 копій рації. <b>У файлі є ключі каналів Meshtastic — нікому його не давайте.</b>';
    const nm = () => 'repeaters-backup-' + new Date().toISOString().slice(0, 10) + '.json'; e.insertAdjacentHTML('beforebegin', '<label style="display:flex;gap:10px;align-items:center;margin:0 0 10px"><input type="checkbox" id="fbp" style="width:22px;height:22px;flex:0 0 auto"> Без Meshtastic і мого місця: такий файл можна комусь дати</label>'); const pv = () => $$('fbp').checked; e.onclick = async () => dl(nm(), await __bk.pack(pv())); $$('fbimp').onclick = () => pickFile(t => __bk.unpack(t)); if ($$('fbsh')) $$('fbsh').onclick = async () => Android.shareFile(nm(), await __bk.pack(pv()));
  }

  // ---------- Набори: готові й одним натисканням у рацію ----------
  const rep = r => ({name: String(r.call).slice(0, 10), rx: +r.rx, off: +r.off || 0, tone: normTone(r.tone), narrow: false, am: false, power: 2, scan1: true, scan2: false, txoff: false}), num = l => l.map((c, i) => ({...c, n: i + 1}));
  const ch = (name, rx, o = {}) => ({name, rx, off: 0, tone: '', narrow: false, am: false, power: 2, scan1: true, scan2: false, txoff: false, ...o});
  const MK = {
    'Дім': () => cleanTemplate(20),
    'Дорога': () => { const l = routeRepeaters().filter(analog); if (!l.length) { alert('Спершу поставте точки маршруту: Меню → Маршрут. Потрібні репітери вздовж нього.'); return null; } return num([ch('CALL 2M', 145.5), ch('CALL 70', 433.5), ...l.slice(0, 60).map(rep)]); },
    'Аварійний': () => num([ch('CALL 2M', 145.5), ch('CALL 70', 433.5), ...all().filter(analog).map(r => ({...r, d: dist(me, r)})).sort((a, b) => a.d - b.d).slice(0, 5).map(rep), ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => ch('PMR ' + i, +(446.00625 + (i - 1) * .0125).toFixed(5), {narrow: true, txoff: true})), ch('LPD 1', 433.075, {narrow: true, txoff: true}), ch('MARINE 16', 156.8, {txoff: true}), ch('AIR 121.5', 121.5, {am: true, txoff: true})])};
  let one = null;
  function setsUi(m) {
    const f = m.querySelector('.form'); if (!f) return; f.insertAdjacentHTML('beforeend', `<h3>Створити готовий набір</h3><div class="chips" style="padding:0">${Object.keys(MK).map(k => `<button class="chip" data-mk="${k}">${({'Дім': '🏠', 'Дорога': '🛣', 'Аварійний': '🆘'})[k]} ${k}</button>`).join('')}</div><p class="muted">⚡ — рація зчитується, створюється її копія, і після вашого підтвердження записуються лише відмінності.</p><div class="box mono" id="rlog" style="font-size:13px;white-space:pre-wrap;margin:8px 0">${esc(rlog.join('\n')) || 'Журнал порожній'}</div>`);
    m.querySelectorAll('[data-mk]').forEach(b => b.onclick = () => { const k = b.dataset.mk, l = MK[k](); if (!l || sets[k] && !confirm(`Набір «${k}» уже є. Замінити?`)) return; sets[k] = l; saveSets(); render(); });
    m.querySelectorAll('[data-sap]').forEach(b => { b.insertAdjacentHTML('beforebegin', `<button class="chip on" data-s1="${esc(b.dataset.sap)}">⚡ У рацію</button>`); b.classList.remove('on'); b.closest('.freq').style.flexWrap = 'wrap'; });
    m.querySelectorAll('[data-s1]').forEach(b => b.onclick = () => { if (!droid('radioRead')) return alert('Працює лише в застосунку на телефоні'); if (Object.keys(rchg).length && !confirm('У редакторі є незаписані зміни. Їх буде втрачено. Продовжити?')) return; one = {k: b.dataset.s1, clr: $('#sclr').checked, t: Date.now()}; rlog = []; Android.radioRead(); });
  }
  function oneGo() {
    const o = one; one = null; if (!o || !sets[o.k] || Date.now() - o.t > 180000) return; const want = {}; sets[o.k].forEach(c => want[c.n] = c); rchg = {};
    for (let n = 1; n <= 200; n++) { const has = (rch || []).find(c => c.n === n), w = want[n]; if (w) { const {n: _, ...c} = w; if (!sameCh(has, c)) rchg[n] = c; } else if (o.clr && has) rchg[n] = {empty: true}; }
    saveR(); const L = Object.entries(rchg).map(([n, c]) => c.empty ? {n: +n, empty: true} : {...c, n: +n}), del = L.filter(c => c.empty).length; if (!L.length) return alert(`Набір «${o.k}» уже в рації, змінювати нічого.`);
    if (typeof preTx === 'function' && !preTx(L.filter(c => !c.empty)) || !confirm(`Набір «${o.k}»: записати каналів — ${L.length - del}, очистити — ${del}. Копію рації створено. Записати?`)) { alert('Не записано. Зміни лишилися в редакторі на вкладці «Рація».'); return; }
    rlog = []; window._pend = L; Android.radioEdit(JSON.stringify(L));
  }

  // ---------- Порівняння копій із перенесенням ----------
  function cmpUi() {
    const g = $$('cmpGo'); if (!g || g.dataset.v2) return; g.dataset.v2 = 1; const old = g.onclick; g.onclick = () => { old();
      const A = JSON.parse(Android.backupChannels($('#cmpA').value)), B = JSON.parse(Android.backupChannels($('#cmpB').value)), d = []; for (let n = 1; n <= 200; n++) { const a = A.find(c => c.n === n), b = B.find(c => c.n === n); if (!a && !b || a && b && sameCh(a, b)) continue; d.push([n, a, b]); } if (!d.length) return;
      const t = c => c ? chLine(c) : 'порожньо'; $('#cmpOut').innerHTML = `<div class="muted" style="margin:8px 0">Відмінностей: ${d.length}. Виберіть, що перенести в редактор каналів.</div>` + d.map(([n, a, b], i) => `<div style="border-top:1px solid #2A3A40;padding:6px 0"><b>${n}</b><label style="display:block;margin:2px 0"><input type="radio" name="cx${i}" value="0" style="width:auto"> стара: ${esc(t(a))}</label><label style="display:block;margin:2px 0;color:#F2A65A"><input type="radio" name="cx${i}" value="1" style="width:auto"> нова: ${esc(t(b))}</label></div>`).join('') + '<button class="btn pri" id="cmpT" style="margin-top:8px">Перенести вибране</button>';
      $$('cmpT').onclick = () => { if (!rch) return alert('Спершу зчитайте рацію на вкладці «Рація».'); let k = 0; d.forEach(([n, a, b], i) => { const r = document.querySelector(`input[name=cx${i}]:checked`); if (!r) return; const c = r.value === '1' ? b : a, cur = (rch || []).find(x => x.n === n); if (!c && !cur || c && cur && sameCh(c, cur)) { delete rchg[n]; return; } if (c) { const {n: _, ...x} = c; rchg[n] = x; } else rchg[n] = {empty: true}; k++; }); if (!k) return alert('Нічого не вибрано або в рації вже так само.'); saveR(); tab = 'radio'; rmode = 'edit'; detail = null; render(); alert(`Перенесено каналів: ${k}. Перевірте й натисніть «Записати зміни».`); }; };
  }
  window.addEventListener('DOMContentLoaded', () => {
    const p = window.renderMore; window.renderMore = m => { p(m); if (msub === 'sets') setsUi(m); if (msub === 'bk') cmpUi(); if (msub === 'set') setTimeout(bkUi, 0); };
    const rc = window.radioChannels; window.radioChannels = c => { const w = one; rc(c); if (w) setTimeout(oneGo, 900); }; const rm = window.radioMsg; window.radioMsg = (t, d) => { if (d && one && !/^(Готово|✅|Зчитано|Прочитано)/.test(t)) one = null; rm(t, d); };
  });
  document.head.insertAdjacentHTML('beforeend', '<style>.freq .chip{white-space:nowrap}#main .freq>div:last-child:not(:first-child){flex-wrap:wrap}</style>');
  if (typeof CHANGES === 'object') CHANGES['7.1'] = ['ATS Mini → 🗓 Розклад: які короткохвильові станції зараз в ефірі, одне торкання — і приймач налаштовано', 'ATS Mini → 📒 Журнал: спостереження з частотою, часом і рівнем із приймача', '🔍 Пошук усюди: репітери, канали, частоти, журнал, розклад, довідник', 'Головна: «✎ Змінити кнопки» — свій набір і порядок', 'Набори каналів: готові «Дім», «Дорога», «Аварійний» і ⚡ запис одним натисканням', 'Копії рації: порівняння з перенесенням вибраних каналів', 'Повна копія містить і копії рації, і пам\'ять ATS Mini'];
})();
