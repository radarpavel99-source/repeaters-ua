// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── 10.18: довідник Каріни, вибіркове повернення налаштувань, перевірка після прошивки, картка каналів у кишеню, українські назви
(function () {
  const $$ = id => document.getElementById(id), droid = k => !!(window.Android && Android[k]), on = (id, f) => { const e = $$(id); if (e) e.onclick = f; };
  const page = (k, t, fn) => window.addEventListener('DOMContentLoaded', () => { const p = window.renderMore; window.renderMore = m => { if (msub === k) { $('#title').textContent = t; fn(m); bindMoreTabs(m); } else p(m); }; });
  const add = (g, k, i, n, d) => { const x = MENU.find(q => q[0] === g); if (x) x[1].push([k, i, n]); if (typeof DESC === 'object') DESC[k] = d; };
  const k5 = () => /^k(5|58|6)$/.test(localStorage.myRadio || '');

  // ---------- 1. Українські назви каналів ----------
  const names = () => { if (droid('radioNames')) Android.radioNames(nmUa() ? k5() ? 2 : 1 : 0); };
  const setUa = v => { localStorage.uaName = v ? '1' : '0'; names(); };
  window.__uaNames = {set: setUa, sync: names};
  window.addEventListener('DOMContentLoaded', () => {
    names();
    const p = window.renderChEdit; window.renderChEdit = m => {
      p(m); const e = $$('en'), h = $$('enh'); if (!e || !h) return;
      const show = () => { const v = e.value.trim(), f = nmFit(v), ua = [...v].some(c => UA_ALL.includes(c)); h.innerHTML = !nmOk(v) ? '<span style="color:#F2A65A">Такого знака в рації немає</span>' : (ua && !nmUa() ? `На рації буде: <b>${esc(f)}</b>. ` : nmUa() ? 'Можна українською. ' : 'Українські літери запишуться латиницею. ') + `<button class="chip" id="enu" style="margin:4px 0">${nmUa() ? '✅ ' : ''}На рації українська прошивка</button>`; on('enu', () => { setUa(!nmUa()); show(); }); };
      e.addEventListener('input', show); const b = $$('eb'); if (b) b.addEventListener('change', show); show();
    };
  });

  // ---------- 2. Повернути лише вибрані налаштування з копії ----------
  let want = null;
  window.__setPick = {
    html: l => l.map(([s, n, x, y, o], i) => `<div style="border-top:1px solid #2A3A40;padding:6px 0"><b>${esc(n)}</b> <span class="muted" style="font-size:12px">${esc(s)}</span>${o === undefined ? `<div>${esc(x)} → <span style="color:#F2A65A">${esc(y)}</span></div>` : `<label style="display:block;margin:2px 0"><input type="radio" name="sx${i}" value="0" style="width:auto"> стара: ${esc(x)}</label><label style="display:block;margin:2px 0;color:#F2A65A"><input type="radio" name="sx${i}" value="1" style="width:auto"> нова: ${esc(y)}</label>`}</div>`).join('') + (l.some(r => r[4] !== undefined) ? '<button class="btn pri" id="spGo" style="margin-top:8px">Записати вибрані налаштування в рацію</button><p class="muted">Решта налаштувань у рації лишиться, як є.</p>' : ''),
    bind: (l, a, b) => on('spGo', () => {
      const pick = l.map((r, i) => { const e = document.querySelector(`input[name=sx${i}]:checked`); return e && r[4] !== undefined && {n: r[1], v: r[e.value === '1' ? 3 : 2], o: r[4], d: [...(e.value === '1' ? b : a).slice(0xE70 + r[4], 0xE70 + r[4] + r[5])]}; }).filter(Boolean);
      if (!pick.length) return alert('Виберіть, яке значення повернути: старе чи нове.'); if (!droid('settingsRead')) return alert('Працює лише в програмі з рацією');
      if (!confirm(`Записати в рацію налаштувань: ${pick.length}?\n${pick.map(x => `${x.n}: ${x.v}`).join('\n')}`)) return;
      want = pick; rlog = []; Android.settingsRead();
    })};
  /** Налаштування рації зчитано: міняємо лише вибрані байти й записуємо. */
  function patchSet(b64) {
    const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), w = want; want = null; if (u.length !== 0x90) return alert('Рація віддала незвичні дані. Нічого не записано.');
    const big = window.__big, OK = [0x00, 0x01, 0x05, 0x06, 0x09, 0x0A, 0x0B, 0x0C, 0x39, 0x3A, 0x40, 0x50], use = w.filter(x => !big || OK.includes(x.o)), skip = w.length - use.length; let k = 0;
    for (const x of use) x.d.forEach((v, i) => { if (u[x.o + i] !== v) { u[x.o + i] = v; k++; } });
    if (!k) return alert(skip ? 'Прошивка в рації зберігає ці налаштування по-своєму. Змініть їх у меню рації.' : 'У рації вже так само. Записувати нічого.');
    setTimeout(() => { Android.settingsWrite(btoa(String.fromCharCode(...u))); if (skip) alert(`Пропущено: ${skip}. Ця прошивка зберігає їх по-своєму, змініть у меню рації.`); }, 1200);
  }

  // ---------- 3. Перевірка рації після прошивки ----------
  let af = null; const FW_OK = /^Готово: прошивку записано\. Рація/;
  const note = (h, w) => { let d = $$('afc'); if (!d) { d = document.createElement('div'); d.id = 'afc'; d.style.cssText = 'position:fixed;inset:0;z-index:9998;background:rgba(5,9,11,.85);display:flex;align-items:center;justify-content:center;padding:18px'; document.body.appendChild(d); } d.innerHTML = `<div class="box" style="max-width:440px;margin:0;border:1px solid ${w ? '#F2A65A' : '#5FD3B4'}">${h}</div>`; };
  const shut = () => { af = null; const d = $$('afc'); if (d) d.remove(); };
  function tryCheck(ms) { af.at = Date.now(); af.tm = setTimeout(() => { if (!af) return; af.run = 1; Android.radioCheck(); }, ms); }
  function startCheck(name) {
    if (!droid('radioCheck') || !droid('calList')) return; af = {n: 0, name}; if (window.__afMs === undefined) window.__afMs = 9000;
    note(`<b>⚡ Прошивку записано</b><p>Рація перезапускається. Увімкніть її звичайно, без PTT, і не відключайте кабель: програма сама перевірить калібрування.</p><button class="btn" id="afx">Не перевіряти</button>`); on('afx', () => { clearTimeout(af && af.tm); shut(); }); tryCheck(window.__afMs);
  }
  function showCheck(r) {
    const good = r.cal === '' && r.calSame, bk = r.calCopies > 0; clearTimeout(af.tm); af = null;
    note(`<b>${good ? '✅ Рація в порядку' : r.cal !== '' ? '⛔ Калібрування пошкоджене' : '⚠ Калібрування не звірено'}</b>
      <p>${good ? 'Калібрування збіглося з вашою копією.' : r.cal !== '' ? `Причина: ${esc(r.cal)}. Не передавайте, поки не відновите його${bk ? '.' : '. Копії в програмі немає: пошукайте файл калібрування цієї рації.'}` : bk ? 'Воно схоже на справжнє, але відрізняється від збережених копій. Якщо копія саме з цієї рації, поверніть її.' : 'Воно схоже на справжнє, але копії для порівняння немає. Збережіть її зараз.'}</p>
      <p class="muted">Прошивка: ${esc(r.fw)}<br>Каналів: ${r.ch}</p>${good ? '' : `<button class="btn pri" id="afb">${bk ? 'До копій калібрування' : '🎯 До калібрування'}</button>`}<button class="btn ${good ? 'pri' : ''}" id="afx" style="margin-top:8px">Закрити</button>`, !good);
    on('afx', shut); on('afb', () => { shut(); tab = 'more'; msub = 'bk'; detail = null; render(); });
  }
  window.addEventListener('DOMContentLoaded', () => {
    const rs = window.radioSettings; window.radioSettings = b => { rs && rs(b); if (want) patchSet(b); };
    const rc = window.radioCheck; window.radioCheck = s => { rc && rc(s); if (af && af.run) showCheck(JSON.parse(s)); };
    const rm = window.radioMsg; window.radioMsg = (t, d, ...x) => {
      const r = rm && rm(t, d, ...x);
      if (d && FW_OK.test(t)) { const n = (typeof _fw === 'object' && _fw && _fw.name) || ''; if (n) setUa(/українськ/i.test(n)); startCheck(n); }
      else if (d && /^(Помилка|USB|Не)/.test(t)) {
        want = null;
        if (af && af.run) { af.run = 0; if (++af.n < 4) tryCheck(window.__afMs); else { note(`<b>⚠ Рація не відповіла</b><p>Прошивку записано, але перевірити калібрування не вийшло. Вимкніть і ввімкніть рацію без PTT, перевірте кабель.</p><button class="btn pri" id="afr">Перевірити ще раз</button><button class="btn" id="afx" style="margin-top:8px">Закрити</button>`, 1); on('afx', shut); on('afr', () => { af = {n: 3}; tryCheck(0); }); } }
      }
      return r;
    };
  });

  // ---------- 4. Картка каналів у кишеню ----------
  const hz = v => (+v).toFixed(5).replace(/(\.\d{3}\d*?)0+$/, '$1');
  /** Аркуш A4, що складається вшестеро до розміру банківської картки або вдвічі до A5. */
  function cardHtml(l, sz) {
    const [w, h, cols, rows] = sz === 'big' ? [95, 138, 2, 2] : [63, 92, 3, 3], per = Math.floor((h - 9) / (sz === 'big' ? 4.1 : 3.4)), call = typeof myCall === 'function' && myCall() || '', pg = []; for (let i = 0; i < l.length; i += per) pg.push(l.slice(i, i + per));
    const row = c => `<tr><td class="n">${c.n}</td><td class="t">${esc(c.name || '')}</td><td>${hz(c.rx)}</td><td>${c.txoff ? 'прм' : c.off ? (c.off > 0 ? '+' : '−') + Math.abs(+(+c.off).toFixed(4)) : ''}</td><td>${esc(typeof toneShort === 'function' ? toneShort(c.tone) || '' : c.tone || '')}</td></tr>`;
    const card = (q, i) => `<div class="c"><div class="h"><b>${esc(call || 'Канали')}</b><span>${i + 1}/${pg.length}</span></div><table>${q.map(row).join('')}</table></div>`, sh = []; for (let i = 0; i < pg.length; i += cols * rows) sh.push(pg.slice(i, i + cols * rows).map((q, j) => card(q, i + j)).join(''));
    return `<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8"><title>Картка каналів</title><style>@page{size:A4;margin:8mm}*{box-sizing:border-box}body{margin:0;color:#000;background:#fff;font:${sz === 'big' ? 9 : 7.2}pt sans-serif}.s{display:grid;grid-template-columns:repeat(${cols},${w}mm);page-break-after:always}.s:last-child{page-break-after:auto}.c{width:${w}mm;height:${h}mm;border:.2mm dashed #888;padding:1.5mm 2mm;overflow:hidden}.h{display:flex;justify-content:space-between;border-bottom:.3mm solid #000;margin-bottom:.6mm;line-height:4mm}table{border-collapse:collapse;width:100%;font:inherit}td{padding:0 .8mm 0 0;height:${sz === 'big' ? 4.1 : 3.4}mm;line-height:1;white-space:nowrap}.n{color:#555;width:1%}.t{font-weight:700;max-width:${sz === 'big' ? 30 : 19}mm;overflow:hidden}tr:nth-child(even){background:#eee}</style></head><body>${sh.map(x => `<div class="s">${x}</div>`).join('')}</body></html>`;
  }
  window.__cards = cardHtml;
  const src = () => { const s = $$('prs').value; return s === 'cur' ? allChans() : (sets[s.slice(2)] || []).map((c, i) => ({...c, n: c.n || i + 1})); };
  window.addEventListener('DOMContentLoaded', () => { const p = window.renderMore; window.renderMore = m => { p(m); const g = $$('prg'); if (msub !== 'prt' || !g || $$('prk')) return; const l = src();
    g.insertAdjacentHTML('beforebegin', `<div class="box"><b>🪪 Картка в кишеню</b><p class="muted">Надрукуйте, розріжте по пунктиру. На картці номер, назва, частота, зсув і тон.</p><label>Розмір</label><select id="prz"><option value="">Як банківська картка</option><option value="big">Удвічі більша, крупніші літери</option></select><button class="btn" id="prk" style="margin-top:8px" ${l.length ? '' : 'disabled'}>🖨 Друк карток</button></div>`);
    const s = $$('prz'), show = () => { if ($$('prv')) $$('prv').srcdoc = cardHtml(l, s.value); }; s.onchange = show; on('prk', () => { const h = cardHtml(l, s.value); if (droid('printHtml')) Android.printHtml('Картка каналів', h); else { const w = window.open(''); w.document.write(h); w.print(); } }); }; });

  // ---------- 5. Довідник Каріни ----------
  // [номер у K1/K5 V3, номер у K5 (0 — немає), українська назва, англійська назва, опис]
  const MN = [
    [1, 1, 'Шумопод', 'Sql', 'Рівень шумоподавлювача для обох частот одразу. 0 — завжди відкрито, що більше число, то сильніший потрібен сигнал. Окремо для нижньої частоти є «Шумод B».'],
    [2, 2, 'Крок', 'Step', 'На скільки міняється частота стрілками й під час сканування. Аматорські репітери — 12,5 або 25 кГц, авіація — 25, CB — 10.'],
    [3, 3, 'Потужн.', 'Power', 'Потужність передачі: мала, середня, велика. Швидше — довго натиснути 6.'],
    [4, 4, 'DCS ПРМ', 'R_DCS', 'Цифровий субтон на прийом. Рація відкриється, лише коли почує саме його. Працює у FM.'],
    [5, 5, 'CTC ПРМ', 'R_CTCS', 'Аналоговий субтон на прийом, наприклад 88,5 Гц. Якщо увімкнути й нікого не чути — перевірте, чи його передають.'],
    [6, 6, 'DCS ПРД', 'T_DCS', 'Цифровий субтон, який рація додає до вашої передачі.'],
    [7, 7, 'CTC ПРД', 'T_CTCS', 'Аналоговий субтон на передачу. Потрібен, щоб відкрити більшість репітерів.'],
    [8, 8, 'Напрям', 'Shift', 'Куди зсунути частоту передачі: вниз (−), вгору (+) або не зсувати. Для репітерів. Є ще режим для приставки-перетворювача частоти.'],
    [9, 9, 'Зсув', 'Offs', 'На скільки зсунути передачу. Для репітерів 2 м — 0,6 МГц, 70 см — 7,6 МГц.'],
    [10, 10, 'Смуга', 'W/N', 'Ширина каналу: 25 кГц широка, 12,5 кГц вузька. Швидко: F, потім 7.'],
    [11, 11, 'Скремб.', 'Scrambl', 'Аналоговий скремблер: змінює голос, щоб його не розібрали на слух. 1–10 ховають мову, 11–20 міняють висоту голосу. Аматорам передавати закритий зв\'язок заборонено.'],
    [12, 12, 'Зайнято', 'BusyCL', 'Не дає передавати, поки канал зайнято.'],
    [13, 13, 'Зап.кан', 'Mem_ch', 'Записати частоту з усіма налаштуваннями в канал. Зміни в каналі зберігаються лише через цей пункт, інакше після перемикання повернеться старе.'],
    [14, 14, 'Економ.', 'Save', 'Економія акумулятора: рація засинає й коротко прокидається послухати. Звичайний вибір — 1:3. На найбільшій економії перше слово може загубитися.'],
    [15, 15, 'VOX', 'VOX', 'Передача голосом, без PTT. Число — чутливість мікрофона.'],
    [16, 16, 'Підсвіт', 'Light', 'Час підсвітки. Щоб змінити яскравість, спершу виберіть час, потім ще раз зайдіть у цей пункт. ВИМК гасить усе, навіть світлодіоди.'],
    [17, 17, '2 прийм', 'DW', 'Слухати дві частоти по черзі. Є режим, коли друга половина екрана сканує канали. Економія акумулятора найкраща, коли це вимкнено.'],
    [18, 18, 'Звуки', 'Beep', 'Сигнал увімкнення, розрядженого акумулятора й знайденої частоти. Натискання кнопок звуку не дають ніколи.'],
    [19, 19, 'Час ПРД', 'TxTime', 'Найдовша безперервна передача. Рятує рацію, якщо PTT затиснуло. Від цього часу залежить і тривалість маяка.'],
    [20, 20, 'Скан', 'Scan', 'Що робити, коли сканування знайшло сигнал: ЗНИК — стояти, поки сигнал є (найзручніше), 5 с — постояти п\'ять секунд і далі, СТОП — зупинитися зовсім.'],
    [21, 21, 'Вигляд', 'Name', 'Як показувати канал: назва, номер, частота або назва разом із частотою.'],
    [22, 22, 'Хвіст', 'STE', 'Прибирає шипіння наприкінці передачі. Працює, якщо друга рація теж це вміє.'],
    [23, 23, 'Мікроф.', 'Mic', 'Чутливість мікрофона. 4 — для тихого місця, 2 — звичайна, 1 — коли поруч шумно або вас перевантажує.'],
    [24, 24, 'Список', 'SList', 'Який список каналів сканувати: 1, 2 або 3. Третій — це всі канали. Додати канал у список: F, потім 1.'],
    [25, 25, 'Роджер', 'Roger', 'Сигнал наприкінці передачі: 1 або 2. Числа від 3 вмикають випробувальні можливості, без потреби їх не чіпайте. 5 — краща економія акумулятора.'],
    [26, 26, 'Модул.', 'Modulat', 'FM, AM або SSB. AM і SSB — для прийому. Авіація — AM. Швидко: довго натиснути 7.'],
    [27, 27, 'АРП AM', 'AM_fix', 'Вирівнює гучність AM, щоб сильний літак не хрипів. Для авіації лишайте увімкненим.'],
    [28, 28, 'Рів. AM', 'AMf_lvl', 'Наскільки сильно вирівнювати AM. Якщо багато шуму, спробуйте інше число.'],
    [29, 29, 'МШП LNA', 'LNA_hi', 'Підсилювач прийому. Поруч із сильними передавачами краще вимкнути, у полі — увімкнути.'],
    [30, 30, 'Тон ПРМ', 'rx_filt', 'Тембр прийому: 1 — більше низьких, 2 і 3 — менше низьких і більше високих. 3 зазвичай найрозбірливіше.'],
    [31, 31, 'Тон ПРД', 'tx_filt', 'Гучність вашої модуляції: 0 — заводська, 1 — спокійніша, 2 і 3 — гучніша, але співрозмовник може чути хрип.'],
    [32, 32, 'Вид.кан', 'Del_ch', 'Видалити канал із пам\'яті.'],
    [33, 33, 'Скинути', 'Reset', 'VFO — скинути налаштування, канали лишаться. УСЕ — скинути й видалити канали. Калібрування не чіпає.'],
    [34, 34, 'Назвати', 'Rename', 'Назва каналу. ✱ — наступний знак, ▲ і ▼ — змінити літеру, цифра ставиться одразу. Коли пройдете до кінця, рація запитає, чи зберегти. В українській збірці є всі українські літери.'],
    [35, 0, 'Профіль', 'Preset', 'Три незалежні набори налаштувань: 0, 1, 2. У кожного своє калібрування й канали. Новий профіль спершу порожній: калібрування треба записати й туди. Вибрати під час увімкнення: тримати 0, 1 або 2.'],
    [36, 35, 'Шумод B', 'Sql2', 'Окремий шумоподавлювач для нижньої частоти. Якщо потім змінити «Шумопод», цей скинеться.'],
    [37, 36, 'Улов', 'Loot', 'Частоти, які рація зловила скануванням і спектром: до 128, нові вгорі, з тоном і часом. M — перейти на частоту. Після вимкнення рації список зникає.'],
    [38, 37, 'Межі F', 'F Lock', 'Прихований пункт. Де дозволено передавати. LPDPMR ще й блокує передні кнопки, крім стрілок. Прийом не обмежує.', 1],
    [39, 38, 'ПРД все', 'Tx All', 'Прихований пункт. Дозволити передачу скрізь, заборонити скрізь або як у «Межі F». Поза дозволеними смугами передавати не можна за законом, і вихідний каскад там легко спалити.', 1],
    [40, 39, 'Супутн.', 'Sat', 'Прихований пункт. Перемикає вхідні фільтри для супутників 240–270 МГц.', 1],
    [41, 0, 'Кор. F', 'F_Corr', 'Прихований пункт. Поправка опорного генератора. Міняє калібрування: без приладу не чіпайте.', 1],
    ['42–47', 0, 'r. / n. / g.', 'Open, Close', 'Приховані пункти. Пороги відкриття й закриття шумоподавлювача за рівнем, шумом і тріском. Міняють калібрування.', 1],
    ['48', 40, 'Кал.PWR', 'PWR', 'Прихований пункт. Потужність для вибраної смуги й рівня. Міняє калібрування: без ватметра не чіпайте.', 1]];
  const KB = [
    ['M', 'Меню', 'Коротко — відкрити меню, у пункті — підтвердити. Довго — випробувальний режим модему.'],
    ['▲ ▼', 'Частота, канал', 'Коротко — на крок. Після F — на 1 МГц.'],
    ['EXIT', 'Назад', 'Скасувати, вийти, зупинити сканування чи маяк.'],
    ['F #', 'Друга дія кнопок', 'Коротко — вгорі з\'явиться F, наступна кнопка зробить додаткову дію. Довго — заблокувати передні кнопки (вгорі L). Так само й розблокувати.', 'lock'],
    ['1', 'Захоплення у фоні', 'Довго — ловити близькі передавачі у фоні, вгорі з\'явиться x. F, потім 1 — додати канал у список сканування або прибрати. F і дуже довго 1 — маяк, що відповідає сигналом.'],
    ['2', 'Верхня або нижня частота', 'Довго — перемкнути верхню й нижню. F і дуже довго 2 — маяк; друге натискання — маяк, що повідомляє тоном DCS, як добре вас чує: зручно порівнювати антени.'],
    ['3', 'Частота або канал', 'Довго — перемкнути частоту й канали. F, потім 3 — перенести частоту каналу в режим частоти.', 'vfo'],
    ['4', 'Улов і частотомір', 'Довго — список зловлених частот (у ньому 4 — ігнорувати частоту). F і довго 4 — упіймати частоту й тон рації поруч; там 1 — фільтр 2 м, 2 — фільтр 70 см, M — зберегти.'],
    ['5', 'Спектр', 'Довго — аналізатор спектра. F, потім 5 — спектр навколо поточної частоти.', 'spec'],
    ['6', 'Потужність', 'Довго — мала, середня, велика.'],
    ['7', 'Модуляція і смуга', 'Довго — FM, AM, USB. F, потім 7 — 12,5 або 25 кГц.'],
    ['8', 'Реверс', 'Довго — поміняти місцями прийом і передачу: чути, чи дістає співрозмовник без репітера. Вгорі з\'явиться R.'],
    ['9', 'Гучність', 'Довго — рухома гучність, згладжує шипіння. F, потім 9 — зробити канал першочерговим під час сканування.'],
    ['0', 'FM-радіо', 'Довго — радіо, EXIT — вийти. У радіо: F і 3 — пошук станцій, M — зберегти. F і дуже довго 0 — поставити тон останнього прийому.', 'fm'],
    ['✱', 'Послаблення і сканування', 'Коротко — послабити прийом (ATT1…3), четвертий раз вимикає. Довго — сканування. F, потім ✱ — шукати субтон CTCSS; M — поставити знайдений на передачу.'],
    ['PTT', 'Передача', 'Разом із цифрою передає DTMF. PTT і верхня бічна разом — передавати, поки не натиснете PTT ще раз (спершу F і дуже довго 4).'],
    ['Бічна верхня', 'Монітор і ліхтарик', 'Коротко — відкрити шумоподавлювач, довго — ліхтарик. Інші дії можна вибрати в програмі: Рація → Налаштування.'],
    ['Бічна нижня', 'Потужність', 'Коротко — потужність. Під час передачі — виклик репітера 1750 Гц.']];
  const PW = [
    ['PTT + верхня бічна', 'Приховане меню', 'Увімкніть рацію, тримаючи обидві. Відпустіть, коли зникне заставка. З\'являться пункти від «Межі F».'],
    ['PTT + EXIT', 'Повне очищення', '⚠ Стирає все, разом із калібруванням. Спершу збережіть його в програмі. Робити з відключеним кабелем, тримати ще 2 секунди.'],
    ['0, 1 або 2', 'Профіль', 'Увімкнути рацію з вибраним профілем. Лише K1 і K5 V3.'],
    ['PTT', 'Режим прошивки', 'Екран темний, світить ліхтарик. Звідси прошивають.']];
  const SP = [
    ['1 / 7', 'Крок', 'Відстань між сусідніми точками спектра.'], ['2 / 8', 'Кількість точок', '16, 32, 64 або 128. Більше точок — ширше, але повільніше.'], ['3 / 9', 'Готові діапазони', 'CB, 10 м, авіація, 2 м, залізниця, море, LPD, 70 см, PMR, LoRa та інші.'], ['4', 'Крок стрілок', 'На скільки ▲ і ▼ зсувають увесь діапазон. Довго — «Улов».'], ['5', 'Ввести частоту', 'МГц, ✱ замість крапки, кГц, M. F — вибрати початок чи кінець діапазону.'],
    ['6', 'Смуга прийому', 'Ширина фільтра.'], ['0', 'Модуляція', 'FM, AM або USB.'], ['✱ / F', 'Шумоподавлювач', 'Рівень, вище якого спектр зупиняється послухати.'], ['Бічна верхня', 'Чорний список', 'Не зупинятися на цій частоті. Тримати до першого блимання — додати, до другого — очистити список.'], ['Бічна нижня', 'Пропустити', 'Пропустити сигнал один раз. Коли тихо — підсвітка.'],
    ['PTT', 'Одна частота', 'Детальний екран знайденої частоти: ✱ і F — шумоподавлювач, M — тонкі параметри прийому. Ще раз PTT — вже передача. Не чіпайте DEV і Tx3k: вони пишуться в калібрування.'],
    ['M', 'Додаткові параметри', 'МУЛЬТ — кілька діапазонів по черзі, АТТ — послаблення, турбо — швидше, але глухіше, затримка — чутливіше, але повільніше, ЗАП. — зберегти. ▲ увімкнути, ▼ вимкнути.', 'specm']];
  const TOP = [['S', 'рація економить акумулятор'], ['L', 'кнопки заблоковано'], ['F', 'натиснуто F, чекаю другу кнопку'], ['x', 'захоплення частот у фоні'], ['D', 'рухома гучність'], ['A', 'тон останнього прийому ставиться сам'], ['r', 'частота й потужність міняються випадково'], ['RXTX', 'працює маяк'], ['R', 'реверс частот'], ['ATT', 'прийом послаблено'], ['Число або D125', 'тон, який зараз приймається']];
  const FAQ = [
    ['На екрані «сніг» після прошивки', 'Потрібне повне очищення (PTT + EXIT під час увімкнення, без кабелю), а потім повернути калібрування з копії.'],
    ['Частота не вводиться точно', 'Не підходить крок. Виставте в «Крок» такий, на який частота ділиться без залишку.'],
    ['Рація просить код', 'Бічним кнопкам призначено «нічого». Призначте їм дію в програмі: Рація → Налаштування.'],
    ['Сканування каналів не йде', 'У вибраному списку немає каналів. Виберіть «Список» 3 або додайте канали: F, потім 1.'],
    ['Після зміни каналу все повернулося', 'Збережіть зміни через «Зап.кан».'],
    ['Мене не чують на CB', 'На 27 МГц рація віддає тисячні частки вата. Без переробки передавати там немає сенсу, і це гріє вихідний каскад.'],
    ['Чи можна передавати без антени', 'Ні. Вихідний каскад згорить. Те саме з антеною на іншу частоту.']];
  let kq = '', ks = 'menu'; const img = k => KSCR[k] ? `<img src="data:image/png;base64,${KSCR[k]}" alt="Екран рації" style="width:192px;max-width:100%;image-rendering:pixelated;display:block;border:6px solid #10171A;border-radius:8px;background:#10171A;margin:8px 0;filter:sepia(1) saturate(4) hue-rotate(-8deg)">` : '';
  const row = (l, t, s, d, i, w) => `<details class="fdt" data-kr><summary><b>${esc(l)}</b> · ${esc(t)}${s ? ` <span class="muted" style="font-weight:400">${esc(s)}</span>` : ''}${w ? ' 🔒' : ''}</summary>${i ? img(i) : ''}<p style="margin:6px 0 10px">${esc(d)}</p></details>`;
  const SEC = {
    menu: ['Меню', () => MN.map(([a, b, u, e, d, h]) => { const n = k5() ? b : a; return n ? row(String(n), u, e, d, 'm' + a, h) : ''; })],
    keys: ['Кнопки', () => KB.map(([k, t, d, i]) => row(k, t, '', d, i))], spec: ['Спектр', () => SP.map(([k, t, d, i]) => row(k, t, '', d, i))], on: ['Увімкнення', () => PW.map(([k, t, d]) => row(k, t, '', d))],
    top: ['Позначки', () => TOP.map(([k, d]) => `<div data-kr style="border-top:1px solid #2A3A40;padding:8px 0"><b class="mono">${esc(k)}</b> — ${esc(d)}</div>`)], faq: ['Якщо щось не так', () => FAQ.map(([q, a]) => `<div data-kr class="box" style="margin:8px 0"><b>${esc(q)}</b><p style="margin:4px 0 0">${esc(a)}</p></div>`)]};
  const HEAD = {menu: () => 'У меню: ▲ і ▼ або номер пункту цифрами, M — змінити, ще раз M — зберегти. 🔒 — прихований пункт.', keys: () => img('main'), spec: () => img('spec'), top: () => img('fkey')};
  const strip = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.toLowerCase(); };
  function list() {
    const q = kq.trim().toLowerCase(), box = $$('krl'); if (!box) return;
    if (!q) { box.innerHTML = `<div class="chips" style="padding:4px 0;flex-wrap:wrap">${Object.entries(SEC).map(([k, [n]]) => `<button class="chip ${k === ks ? 'on' : ''}" data-ks="${k}">${n}</button>`).join('')}</div>${HEAD[ks] ? `<div class="muted">${HEAD[ks]()}</div>` : ''}${SEC[ks][1]().join('')}`; box.querySelectorAll('[data-ks]').forEach(b => b.onclick = () => { ks = b.dataset.ks; list(); }); return; }
    const w = q.split(/\s+/), out = Object.values(SEC).map(([n, f]) => [n, f().filter(h => { const t = strip(h); return w.every(x => t.includes(x)); })]).filter(x => x[1].length);
    box.innerHTML = out.length ? out.map(([n, l]) => `<h3>${n}</h3>${l.join('')}`).join('') : '<p class="muted">Нічого не знайдено. Спробуйте інше слово, наприклад «шум» або «спектр».</p>'; const d = box.querySelectorAll('details'); if (d.length && d.length < 4) d.forEach(e => e.open = true);
  }
  function kar(m) {
    m.innerHTML = moreTabs() + `<div class="form"><p class="muted">Каріна для ${k5() ? 'UV-K5, K5(8), K6' : 'UV-K1 і K5 V3'}. Назви пунктів — з української збірки, поруч англійські. Малюнки зроблено в емуляторі на ПК.</p><input id="krq" type="search" placeholder="🔎 Пошук: субтон, маяк, Sql…" value="${esc(kq)}" autocapitalize="off"><div id="krl"></div><p class="muted">За описом автора прошивки Каріна, своїми словами. Прошивка: autumn1rain, Apache 2.0.</p></div>`;
    setTimeout(() => { const b = m.querySelector('[data-ms="menu"]'); if (b) { b.textContent = '‹ Рація'; b.onclick = () => { tab = 'radio'; rmode = 'hub'; detail = null; render(); }; } }, 0); $$('krq').oninput = e => { kq = e.target.value; list(); }; list();
  }
  add('Рація', 'krn', '📖', 'Довідник Каріни', 'кожна кнопка й пункт меню, з пошуком'); page('krn', 'Довідник Каріни', kar);
  window.addEventListener('DOMContentLoaded', () => { const p = window.renderRadio; if (!p) return; window.renderRadio = m => { names(); p(m); const e = m.querySelector('[data-hb="chk"]'); if (!e || m.querySelector('[data-kr1]')) return; e.insertAdjacentHTML('afterend', '<button class="mi" data-kr1="1"><span style="font-size:24px">📖</span><span style="text-align:left;min-width:0"><b style="display:block">Довідник Каріни</b><span class="muted" style="font-size:12px">кнопки й меню, з пошуком</span></span></button><button class="mi" data-kr2="1"><span style="font-size:24px">🖨</span><span style="text-align:left;min-width:0"><b style="display:block">Друк каналів</b><span class="muted" style="font-size:12px">аркуш або картка в кишеню</span></span></button>'); const go = k => { tab = 'more'; msub = localStorage.msub = k; detail = null; render(); }; m.querySelector('[data-kr1]').onclick = () => go('krn'); m.querySelector('[data-kr2]').onclick = () => go('prt'); }; });
})();
