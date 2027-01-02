// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── 7.3: каталог прошивок із GitHub з українськими описами — для ATS Mini та рацій Quansheng
(function () {
  const $$ = id => document.getElementById(id), droid = k => !!(window.Android && Android[k]), API = 'https://api.github.com/', RAW = 'https://raw.githubusercontent.com/';
  // репозиторій | назва | опис
  const T = s => s.trim().split('\n').map(l => { const [r, n, d] = l.split('|'); return {r, n, d}; });
  const ATS = T(`esp32-si4732/ats-mini|Офіційна ATS Mini|Основна прошивка спільноти, найстабільніша. FM, AM, SSB, RDS, розклад EiBi, огляд діапазону, пам'ять, Wi-Fi та Bluetooth. Під неї зроблено цей застосунок
radarpavel99-source/repeaters-ua|ATS Mini українською|Офіційна прошивка, зібрана для цього застосунку з українським меню на екрані. Решта така сама: керування з телефона, пам'ять, веб-сторінка
ep3mhb/resonik-ats-mini|RESONIK|На основі офіційної. Декодери FT8/FT4, Морзе, RTTY, NAVTEX, PSK31 і метеофакс, карта станцій у браузері, маяки
vladyo5bdl/RadioPulse-Mini|RadioPulse Mini|Гілка RESONIK: новий вигляд, осцилограма й водоспад, FT8/FT4/FT2 з картою, WSPR, Морзе, RTTY
Danucosukosuko/UnleashedATS|UnleashedATS|Для далекого прийому FM: інші частоти станції та мережі з RDS, списки станцій за країнами, режим слабких сигналів. Змінює розмітку пам'яті
eldontyrellcorp/ats-mini-extended-edition|Extended Edition|Цифрові декодери, SSTV, метеофакс, інтернет-радіо, KiwiSDR, карти DX, погода, кілька мов меню
hoanb1/amberwave|Amberwave|Бета. FT8/FT4, SSTV, Морзе, RTTY, NAVTEX, звук у браузері. Потрібні 16 МБ флешу, 8 МБ PSRAM і припаяний провід звуку на IO11
isod89/nova-firmware|NOVA|Новий вигляд, список станцій, пошук станцій у фоні, розклад EiBi, редактор через USB, пошук джерел завад
khanfar/diamond-radio-ats-mini|Diamond Radio|Цифрові декодери, SSTV, метеофакс, VFO A/B, керування через USB. Безкоштовна, але код закритий
fernandofatech/ats-mini-pu2qtf|PU2QTF|Офіційна 2.45 з заставкою Морзе, маяками NCDXF і пам'яттю для Бразилії
phys1csgamez/phys1cs-radio|phys1cs RADIO|Пробна. Інший вигляд екрана, пам'ять станцій, огляд ефіру, навчальні сторінки
satan666000/ATS-MINI-FIRMWARE|KALIMAN|Меню кількома мовами, канали CB США, автоматичний шумодав, теми оформлення
rajjczu/ats-mini-resonik-pl|RESONIK PL+|RESONIK з польським меню, рухомим водоспадом і польськими каналами CB. Потрібні 16 МБ флешу
sirruf/ats-mini-pro|ATS-Mini Pro|Перероблений екран із темами, спектр і водоспад, керування з браузера
lsongdev/tinyradio|tinyradio|Проста прошивка: плавне налаштування, пошук станцій, світла й темна теми, RDS
esp32-si4732/ats-nano|ATS Nano|Найменший приклад для тих, хто хоче писати власну прошивку
Adam1315138/ats-mini-zh|Китайська (Adam1315138)|Меню китайською, інші жести кнопки
openwrt-1983/ats-mini-cn|Китайська CN|Меню китайською, режим очікування через Bluetooth, економія батареї
openwrt-1983/ats-mini-cn-net|Китайська CN Net|Китайська версія з інтернет-радіо та подкастами, експериментальна
13HN2709/ats-mini|ATS Mini V4 (13HN2709)|Пряме введення частоти, VFO A/B, почергове слухання двох частот
AnTruongTV/ats-mini-airband|Airband|Авіадіапазон, але потрібен окремий перетворювач частоти
B5-Software/ats-mini-with-galgame|GalGame|Радіо з грою-оповіданням, потрібні 16 МБ флешу й інтернет
barchiesi/ats-mini|ATS Mini (barchiesi)|Ширше керування з браузера, редагування пам'яті, збереження налаштувань
cdburgess75/AirTime|AirTime|Точний час з RDS і WWV, сервер часу для FT8 без інтернету. Потрібен провід звуку на GPIO11
F4DHY/ats-mini|ATS Mini (F4DHY)|Точніший показник батареї, відомості про діапазони, шкала «риб'яче око»
G8PTN/ATS_MINI|ATS Mini (G8PTN)|Перероблені керування та S-метр, плавніше налаштування SSB. Розробка давніша
GNBD/ats-mini-dualboot|DualBoot (GNBD)|Дві прошивки в одному приймачі з окремими налаштуваннями
GNBD/miniradio|miniradio (GNBD)|FM/AM/SSB, RDS, EiBi, погода, скрипти Lua
Ho52198/ats-mini-monster|Monster|Нова сторінка керування в браузері, огляд спектра з піками, більше пам'яті
ivanessb/ATS-MINI-websdr|WebSDR|Слухає віддалений WebSDR через Wi-Fi. Потрібен провід для звуку
jh78bb/ats-mini-kr-ui|Корейська|Меню корейською, назви місцевих станцій
justinshoesmith/ats-mini-spiritbox|Spirit Box|Швидке перебирання частот FM/СХ
kizomanizo/ats-mini-kizito|Kizito|Інші шрифти, шкала-барабан, стрілковий S-метр, міні-ігри
lathsharma1999-arch/LzanATS_1.0.0|LzanATS|Інша основа (ESPHome): водоспад FT8, Home Assistant. Лише плата V4B з 16 МБ
PV2KSM/ats-mini-pv2ksm|PV2KSM|Стрілкові та авіаційні шкали, літаки, погода, курси валют
superogira/ats-mini|ATS Mini (superogira)|Керування і графік сигналу в браузері, звук через Icecast
sureshmagnolia/ESP32-SI4732-Radio|ESP32-SI4732 Radio|Звичайний прийом разом з інтернет-радіо, вибране через браузер`);
  const RAD = {
    k1: {n: 'UV-K1 / K5 V3', q: ['uv-k1 firmware', 'k5v3 firmware'], L: T(`armel/uv-k1-k5v3-firmware-custom|F4HWN|Найпопулярніша: спектр, списки сканування, екран рації на телефоні, мультизавантаження. Під неї зроблено цей застосунок
autumn1rain/karina-v3-k1|Каріна|Діапазони, спектр і швидке сканування на основі прошивки fagci
P-E-lab/Falcon-firmware-UV-K1-K5v3|Falcon|Швидкий сканер і приймач, канали та діапазони редагуються з клавіш, застосунки F4HWN
Gogu-Qs/GOGUFW-UV-K1-Messenger|GOGUFW|Повідомлення між раціями, список почутих, мелодії виклику, на основі F4HWN 7. Українська збірка вже є в застосунку
AislanJefferson/KLEANFW|KLEANFW|Короткі повідомлення між раціями, спектр. Скремблер і шифрування аматорам заборонені
igimalek/FW-KA52M-K1-K5V3|KA-52M|Сканування за списками, спектр, пошук з історією. Меню російською
hyggx/bahuang-firmware|Bahuang|Китайська прошивка для K1, K1(8), K6 V3
dosei/uvk1-japanese|Японська|Лише прийом, меню японською, на основі F4HWN
Xserv-dev/UVK5-K1V3-FIRMWARE-CUSTOM-CEC-F4HWN|CEC + F4HWN|Поєднання CEC і F4HWN
qshosfw/farad|Farad|Нова відкрита платформа з власним ядром, ще в розробці
Dim0s/quansheng-UV-K5v3-K1-firmware-pack|Збірка Dim0s|Добірка багатьох прошивок для K1 і K5 V3 в одному місці. Опис російською`)},
    k5: {n: 'UV-K5 / K5(8) / K6', q: ['uv-k5 firmware'], L: T(`armel/uv-k5-firmware-custom|F4HWN|Найпопулярніша для старих K5 і K6: спектр, списки сканування, багато налаштувань
egzumer/uv-k5-firmware-custom|Egzumer|Класична, стабільна: спектр, зручні меню. Давно не оновлюється
autumn1rain/karina-v1|Каріна V1|Спектр і швидке сканування на основі прошивки fagci
losehu/uv-k5-firmware-custom|Losehu|Китайська: супутники з доплером, SSTV, меню китайською та англійською. Деяким версіям потрібна більша пам'ять
Tokeloshe/vuurwerk-firmware|VUURWERK|На основі Egzumer: спектр з пошуком голосу, розумний шумодав, компресор мікрофона
bcanata/uv-k5-firmware-ta1js|TA1JS APRS|APRS у самій рації: маяк, прийом, повідомлення. Тони передачі не зовсім стандартні
nsnw/uv-k5-aprs|K5-APRS|Станція APRS: прийом, маяк, ретрансляція, KISS TNC
melihkarakelle/bmks-survival-radio|Survival Radio|Готові групи каналів, швидке сканування, FM у фоні, ліхтарик SOS
igimalek/FW-SU75-K5V1|SU-75|Сканування за списками, спектр, пошук з історією. Меню російською
IvanMaestroGTR/TrueMDC-9M2RTX-UVK5-Firmware|TrueMDC|На основі Losehu, з MDC1200 і Fleetsync
fagci/uv-k5-firmware-fagci-mod|fagci|Одна з перших зі спектром, стала основою багатьох інших. Не оновлюється
OneOfEleven/uv-k5-firmware-custom|OneOfEleven|Одна з перших покращених. Не оновлюється
amnemonic/Quansheng_UV-K5_Firmware|Добірка amnemonic|Заводські та перші змінені прошивки, корисні для повернення`)},
    k10: {n: 'UV-K10 / K10 Pro', q: ['uv-k10 firmware', 'uvk10pro'], L: T(`armel/uv-k10pro-firmware-custom|F4HWN для K10 Pro|Перенесена на K10 Pro прошивка F4HWN: спектр, списки, екран на телефоні
f0c/uv-k10-pro-firmware-custom|f0c K10 Pro|Перше перенесення F4HWN на K10 Pro
7qbit/QBiT-K10|QBiT-K10|Гілка F4HWN для K10 Pro, автор називає її стабільною
iittu/uvk10pro-Olafi-firmware|Olafi|Китайська: APRS, KISS TNC, прийомні застосунки. Опис китайською
guanzi008/uv-k10pro-firmware|K10 Pro (guanzi008)|Експериментальна`)}};
  // Коротко українською про випуски офіційної ATS Mini
  const UA = {'2.51': 'Надійніше під\'єднання до Wi-Fi: повторні спроби, більше часу на отримання адреси.', '2.50': 'Швидше завантажуються власні AM-патчі, видно помилку передавання.', '2.49': '• Утримання пункту «Гучність» перемикає ручку між частотою і гучністю\n• SSB вмикається швидше, розклад EiBi й оновлення завантажуються швидше\n• Виправлено помилки пароля з XDR-GTK', '2.48': '• Вибір класу підсилювача AB або D: клас D ощадніший, але може шуміти\n• Краща сумісність із flrig і fldigi', '2.47': '• Керування за протоколами TS-480 і FM-DX через USB, Wi-Fi та Bluetooth\n• Потужність Wi-Fi і Bluetooth, калібрування батареї, своє ім\'я в мережі\n• Прискорення ручки\n• Виправлено збої вебсторінки', '2.46': '• Автоматичний антенний конденсатор\n• Час типово UTC+0\n• Точніше перелаштування й огляд, надійніша синхронізація часу', '2.45': '• RDS можна вимкнути\n• Виправлено пропуски й плутанину в тексті RDS', '2.44': '• Більше налаштувань на вебсторінці, окрема сторінка Wi-Fi\n• Вимкнення приймача з меню таймера\n• Менше клацань під час перемикання', '2.43': '• VFO A/B\n• Таймер вимкнення на 5–240 хвилин\n• Знімок екрана через вебсторінку'};

  const wait = {}; window.fwGot = (id, j, e) => { const w = wait[id]; delete wait[id]; if (w) j ? w[0](j) : w[1](new Error(e || 'помилка')); };
  const get = (mode, files) => new Promise((ok, no) => { if (!droid('fwGet')) return no(new Error('працює лише в застосунку на телефоні')); const id = 'f' + Date.now() + Math.random(); wait[id] = [ok, no]; Android.fwGet(JSON.stringify({id, mode, files})); });
  const gj = async u => { try { return JSON.parse(await fetchText(API + u)); } catch (e) { throw new Error(/403|429/.test(e.message) ? 'GitHub обмежує кількість запитів. Спробуйте за годину' : /404/.test(e.message) ? 'сторінку автора не знайдено' : 'немає зв\'язку з GitHub'); } };
  const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' МБ' : Math.round(n / 1024) + ' КБ', day = s => s ? new Date(s).toLocaleDateString('uk') : '', plain = s => String(s || '').replace(/\r/g, '').replace(/<[^>]*>/g, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^#+\s*/gm, '').replace(/[*_`]{1,3}/g, '').replace(/\n[^\n]*radarpavel99-source[^\n]*/g, '').replace(/\n{3,}/g, '\n\n').trim();
  const S = {}; const st = k => S[k] = S[k] || {q: '', open: '', R: {}, more: [], msg: '', busy: 0, pick: null};
  const cur = k => k === 'mesh' ? __mfw.list() : k === 'ats' ? ATS : RAD[k].L, urlOf = r => 'https://github.com/' + r;
  /** Свіжий перелік: для ATS Mini — awesome-ats-mini, далі пошук GitHub. Уже відомі не дублюються. */
  async function find(k) {
    const s = st(k); s.busy = 1; s.msg = 'Шукаю…'; draw(k); const have = new Set((k === 'mesh' ? __mfw.all() : cur(k)).map(x => x.r.toLowerCase())), out = [], add = (r, n, d, x) => { if (!have.has(r.toLowerCase())) { have.add(r.toLowerCase()); out.push({r, n, d, ...x}); } }; let er = '';
    if (k === 'ats') try { const t = await fetchText(RAW + 'esp32-si4732/awesome-ats-mini/HEAD/README.md'), a = t.split(/^## /m).find(x => /^Firmware/i.test(x)) || ''; for (const m of a.matchAll(/^- \[([^\]]+)\]\((https?:[^)]+)\)\s*-?\s*(.*)$/gm)) { const g = m[2].match(/github\.com\/([\w.-]+\/[\w.-]+)/); if (g) add(g[1], m[1], plain(m[3]), {en: 1}); else add(m[2], m[1], plain(m[3]), {en: 1, link: m[2]}); } } catch (e) { er = 'перелік спільноти не завантажився'; }
    for (const q of k === 'mesh' ? __mfw.q() : k === 'ats' ? ['ats-mini si4732', 'ats-mini firmware'] : RAD[k].q) try { const j = await gj('search/repositories?per_page=60&sort=updated&q=' + encodeURIComponent(q)); for (const r of j.items || []) { const t = (r.name + ' ' + (r.description || '')).toLowerCase(); if (k === 'mesh') { if (!r.archived && !r.fork && __mfw.good(t, r.language)) add(r.full_name, r.name, r.description || '', {en: 1, t: r.pushed_at, s: r.stargazers_count}); continue; } if (r.archived || r.language && !/^(C|C\+\+|Rust|Assembly|HTML|Shell|Makefile|CMake|Batchfile)$/.test(r.language) || !/firmware|прошив|固件|fw\b/.test(t) || /resume|flasher|remote control|chirp|driver|emulator|overlay app|companion|client/.test(t)) continue; if (k === 'k10' ? !/k10/.test(t) : k === 'k1' ? !/k1\b|k1[^0]|v3/.test(t) || /k10/.test(t) : k === 'k5' ? !/k5|k6/.test(t) || /k10|k1\b|k5-?v3|k5 v3/.test(t) : !/ats|si4732/.test(t)) continue; add(r.full_name, r.name, r.description || '', {en: 1, t: r.pushed_at, s: r.stargazers_count}); } } catch (e) { er = e.message; }
    s.more = out; s.busy = 0; s.msg = er ? '⚠ ' + er : `Знайдено ще ${out.length}, вони нижче з описом автора.`; draw(k);
  }
  async function open(k, r) {
    const s = st(k); if (s.open === r) { s.open = ''; return draw(k); } s.open = r; s.pick = null; if (s.R[r] && !s.R[r].er) return draw(k); s.R[r] = {w: 1}; draw(k); const mh = k === 'mesh', ex = mh ? /\.(bin|zip|uf2)$/i : /\.(bin|zip)$/i;
    try {
      const fx = mh && cur(k).find(x => x.r === r && x.set); if (fx) { s.R[r] = {V: [{t: '', n: 'Готовий набір файлів', d: '', b: '', f: []}], v: 0}; return draw(k); }
      const L = (await gj('repos/' + r + '/releases?per_page=' + (mh ? __mfw.pages(r) : r === 'radarpavel99-source/repeaters-ua' ? 100 : 8))).filter(x => !x.draft && (mh ? __mfw.rel(r, x) : r !== 'radarpavel99-source/repeaters-ua' || /^ats-ua/.test(x.tag_name))).map(x => ({t: x.tag_name, n: x.name || x.tag_name, d: x.published_at, pre: x.prerelease, b: plain(x.body), f: (x.assets || []).filter(a => ex.test(a.name) && a.size < 40 << 20 && !/littlefs|spiffs/i.test(a.name) && (mh ? !/bootloader|partitions|boot_app0|[-_]ota\.|licen/i.test(a.name) && a.size > (r === 'donglora/firmware' ? 2e4 : 3e5) : k === 'ats' || a.size < 8 << 20)).map(a => ({n: a.name, s: a.size, u: a.browser_download_url, h: /^sha256:/.test(a.digest || '') ? a.digest.slice(7) : ''}))}));
      let V = L.filter(x => x.f.length);
      if (!V.length) { const j = await gj('repos/' + r + '/git/trees/HEAD?recursive=1'), f = (j.tree || []).filter(x => x.type === 'blob' && ex.test(x.path) && x.size > 20000 && x.size < (mh || k === 'ats' ? 40 << 20 : 3 << 20) && !/littlefs|spiffs|bootloader|partitions|font|logo|eeprom|calib/i.test(x.path)).map(x => ({n: x.path, s: x.size, u: RAW + r + '/HEAD/' + x.path.split('/').map(encodeURIComponent).join('/'), h: ''})).reverse(); if (f.length) V = [{t: '', n: 'Файли зі сховища автора', d: '', b: '', f: f.slice(0, 150)}]; }
      s.R[r] = {V, v: 0};
    } catch (e) { s.R[r] = {er: e.message}; } draw(k);
  }
  const pkey = (k, r) => k === 'ats' && r === 'radarpavel99-source/repeaters-ua' ? 'ats!' + r : r; // той самий репозиторій має й збірки для плат
  const psr = () => localStorage.atsPsram || '', tagOf = (k, f) => { const l = f.n.toLowerCase(), t = []; if (k === 'mesh') return __mfw.tag(l); if (k === 'ats') { if (/ospi|opi/.test(l)) t.push('OSPI'); if (/qspi/.test(l)) t.push('QSPI'); if (/ota|[-_]app\b/.test(l)) t.push('лише оновлення'); if (/merged|full|factory/.test(l)) t.push('повна, начисто'); if (/t-?embed/.test(l)) t.push('не для ATS Mini'); } else { if (/packed/.test(l)) t.push('шифрована'); if (/k10/.test(l) && k !== 'k10') t.push('для K10'); } return t; };
  const badF = (k, f) => { const l = f.n.toLowerCase(), p = psr(); return k === 'mesh' ? __mfw.bad(l) : k === 'ats' ? /t-?embed|classic/.test(l) || p === 'ospi' && /qspi/.test(l) || p === 'qspi' && /ospi/.test(l) : k !== 'k10' ? /k10/.test(l) : /k1[^0]|k5/.test(l) && !/k10/.test(l); };
  function card(k, x) {
    const s = st(k), o = s.open === x.r, d = s.R[x.r]; let h = `<div class="box" style="margin:8px 0;padding:12px;border:1px solid #2A3A40"><div data-co="${esc(x.r)}" style="cursor:pointer;display:flex;gap:10px;align-items:flex-start">${window.__prev && !x.link ? __prev.thumb(pkey(k, x.r)) : ''}<div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(x.n)}</b><span class="muted">${x.link ? '↗' : o ? '▲' : '▼'}</span></div><div class="muted" style="font-size:13px;margin-top:3px">${esc(x.d || 'Без опису')}${x.t ? `<br>оновлено ${day(x.t)}${x.s ? ' · ★ ' + x.s : ''}` : ''}</div></div></div>`;
    if (!o || x.link) return h + '</div>'; if (window.__prev) h += __prev.strip(pkey(k, x.r), k); h += x.en && x.d ? `<button class="chip" data-ct="${esc(x.d)}" style="margin-top:8px">🌐 Перекласти опис</button>` : '';
    if (d && d.w) h += '<p class="muted">Завантажую список версій…</p>'; else if (d && d.er) h += `<p>⚠ ${esc(d.er)}</p>`; else if (d && !d.V.length) h += '<p class="muted">Автор не виклав готових файлів. Погляньте на його сторінці.</p>';
    else if (d) {
      const v = d.V[d.v], ua = x.r === 'esp32-si4732/ats-mini' && UA[v.t.replace(/^v/, '')], F = k === 'mesh' ? __mfw.files(v.f) : [...v.f].sort((a, b) => badF(k, a) - badF(k, b)), sep = k === 'ats' && v.f.some(f => /bootloader.*\.bin$/i.test(f.n)) && v.f.some(f => /partitions.*\.bin$/i.test(f.n));
      h += d.V.length > 1 ? `<label style="margin-top:10px">Версія</label><select data-cv="${esc(x.r)}">${d.V.map((y, i) => `<option value="${i}" ${i === d.v ? 'selected' : ''}>${esc(y.n.slice(0, 50))} · ${day(y.d)}${y.pre ? ' · пробна' : ''}</option>`).join('')}</select>` : `<p><b>${esc(v.n)}</b> ${day(v.d)}</p>`;
      if (ua || v.b) h += `<div style="margin-top:10px"><b>Що нового</b>${ua ? '' : ` <button class="chip" data-ct="${esc(v.b.slice(0, 1800))}">🌐 Перекласти</button>`}</div><div style="white-space:pre-wrap;font-size:13px;max-height:180px;overflow:auto;margin:6px 0">${esc(ua || v.b.slice(0, 4000))}</div>`;
      if (x.set) h += `<button class="btn pri" data-fx="${esc(x.r)}" style="margin-top:10px">${__mfw.setName(x.r)}</button>`; else if (k === 'mesh' && !F.length) h += '<p>У цій версії немає файлу для вашої плати. Перегляньте іншу версію або іншу прошивку.</p>'; else h += `<div style="margin:10px 0 4px"><b>Файли${k === 'mesh' && F.length < v.f.length ? ' для вашої плати' : ''}</b></div>` + (sep ? `<button class="btn" data-cs="1" style="margin:3px 0;text-align:left">📦 Усі файли .bin разом<br><span class="muted" style="font-size:12px">повний набір</span></button>` : '') + F.map(f => `<button class="btn" data-cf="${v.f.indexOf(f)}" style="margin:3px 0;text-align:left;overflow-wrap:anywhere;${badF(k, f) ? 'opacity:.5' : ''}">${esc(f.n)}<br><span class="muted" style="font-size:12px">${kb(f.s)}${tagOf(k, f).map(t => ' · ' + t).join('')}${badF(k, f) ? ' · не для вас' : ''}</span></button>`).join('');
    }
    return h + `<button class="chip" data-cu="${urlOf(x.r)}" style="margin-top:8px">↗ Сторінка автора</button></div>`;
  }
  function draw(k) {
    const e = $$('cat-' + k); if (!e) return; const s = st(k), f = s.q.trim().toLowerCase(), m = x => !f || (x.n + ' ' + x.r + ' ' + x.d).toLowerCase().includes(f), A = cur(k).filter(m), B = s.more.filter(m);
    e.innerHTML = `<button class="btn" data-cg="1" ${s.busy ? 'disabled' : ''}>🔎 Шукати нові в мережі</button>${s.msg ? `<p class="muted">${esc(s.msg)}</p>` : ''}${s.pick ? `<div class="box" style="margin:8px 0;border:1px solid #5FD3B4">${s.pick}</div>` : ''}${A.map((x, i) => (x.g && (!i || A[i - 1].g !== x.g) ? `<h3>${x.g}</h3>${__mfw.about(x.g)}` : '') + card(k, x)).join('')}${B.length ? '<h3>Ще знайдено</h3>' + B.map(x => card(k, x)).join('') : ''}${A.length + B.length ? '' : '<p class="muted">Нічого не знайдено.</p>'}`;
    if (window.__prev) __prev.bind(e, r => (A.concat(B).find(x => x.r === r) || {n: ''}).n);
    const all = (q, fn) => e.querySelectorAll(q).forEach(fn), ext = u => droid('openUrl') ? Android.openUrl(u) : window.open(u), R = () => s.R[s.open].V[s.R[s.open].v];
    all('[data-fx]', b => b.onclick = () => __mfw.flashSet(b.dataset.fx)); all('[data-cg]', b => b.onclick = () => find(k)); all('[data-co]', b => b.onclick = () => { const r = b.dataset.co, x = A.concat(B).find(y => y.r === r && y.link); x ? ext(x.link.replace(/^http:/, 'https:')) : open(k, r); }); all('[data-cu]', b => b.onclick = () => ext(b.dataset.cu)); all('[data-ct]', b => b.onclick = () => ext('https://translate.google.com/?sl=auto&tl=uk&op=translate&text=' + encodeURIComponent(b.dataset.ct)));
    all('[data-cv]', b => b.onchange = () => { s.R[b.dataset.cv].v = +b.value; draw(k); }); all('[data-cf]', b => b.onclick = () => { const f = R().f[+b.dataset.cf]; if (badF(k, f) && !confirm('Схоже, цей файл не для вашого пристрою. Усе одно завантажити?')) return; take(k, [f]); }); all('[data-cs]', b => b.onclick = () => take(k, R().f.filter(f => /\.bin$/i.test(f.n) && !/ota|merged/i.test(f.n))));
  }
  async function take(k, F) {
    if (/\.uf2$/i.test(F[0].n)) return __mfw.uf2(F[0]);
    const s = st(k); s.pick = 'Завантажую й перевіряю…'; draw(k); const e = $$('cat-' + k); if (e) e.scrollIntoView();
    try { const j = await get(k === 'ats' || k === 'mesh' ? 'esp' : 'bin', F.map(f => ({u: f.u, n: f.n.split('/').pop(), sha: f.h}))), nm = F.length > 1 ? 'набір файлів' : F[0].n.split('/').pop(); s.pick = null; draw(k); k === 'mesh' ? __mfw.chosen(nm, j) : k === 'ats' ? window.fwChosen(nm, j) : radPick(k, nm, j); } catch (er) { s.pick = '⚠ ' + esc(er.message); draw(k); }
  }
  // ---------- Рації ----------
  const kindOf = u => { const w = (u[4] | u[5] << 8 | u[6] << 16 | u[7] << 24) >>> 0; return w >= 0x08002000 && w < 0x08020000 ? 'new' : w < 0x10000 ? 'old' : '?'; }, bytes = b => { const a = atob(b), u = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) u[i] = a.charCodeAt(i); return u; };
  function radPick(k, nm, L) {
    const s = st(k || 'k1'), ok = []; for (const x of L) { let u = bytes(x.b64); const was = fwCheck(u), p = was ? k10Unpack(u) : null; if (p) u = p.img; if (was && !p) continue; const t = kindOf((window.fwSplit && fwSplit(u) || {img: u}).img); if (k && (t === 'new') !== (k !== 'k5')) continue; if (k && k !== 'k10' && /k10/i.test(x.n)) continue; ok.push(x); }
    const use = x => { s.pick = null; window.__fwM = k || (/k10/i.test(x.n) ? 'k10' : ''); window.__setFw(x.n, bytes(x.b64), {sn: x.n.replace(/\.bin$/i, '').slice(0, 15), ver: ''}); setTimeout(() => { const g = $$('fwgo'); if (g) g.scrollIntoView({block: 'center'}); }, 100); };
    if (!ok.length) { s.pick = `⚠ У «${esc(nm)}» немає прошивки${k ? ' для ' + RAD[k].n : ''}, яку можна записати. Можливо, вона для іншої моделі або зашифрована — тоді візьміть файл без слова «packed».`; if (k) return draw(k); return alert('У файлі немає придатної прошивки рації'); }
    if (ok.length === 1) return use(ok[0]); const e = document.createElement('div'); e.className = 'box'; e.innerHTML = '<b>У файлі кілька прошивок. Яку взяти?</b>' + ok.map((x, i) => `<button class="btn" data-ri="${i}" style="margin:4px 0;text-align:left;overflow-wrap:anywhere">${esc(x.n)}</button>`).join(''); const at = $$('fwi'); at.parentNode.insertBefore(e, at); e.querySelectorAll('[data-ri]').forEach(b => b.onclick = () => use(ok[+b.dataset.ri])); e.scrollIntoView({block: 'center'});
  }
  /** Файли з телефона → {імена}, далі розбирає Java. */
  const local = (mode, cb) => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = '.bin,.zip,application/octet-stream,application/zip,*/*'; i.onchange = async () => { if (!i.files.length) return; if (!droid('fwPut')) return alert('Працює лише в застосунку на телефоні'); Android.fwClear(); for (const f of i.files) { if (f.size > 40 << 20) return alert(f.name + ': завеликий файл'); const u = new Uint8Array(await f.arrayBuffer()), p = []; for (let j = 0; j < u.length; j += 24576) p.push(btoa(String.fromCharCode.apply(null, u.subarray(j, j + 24576)))); const e = Android.fwPut(f.name, p.join('')); if (e) return alert(e); } const j = JSON.parse(Android.fwLocal(mode)); if (!j) return alert('Не вдалося розібрати файл'); cb(i.files.length > 1 ? 'набір файлів' : i.files[0].name, j); }; i.click(); };
  window.__cat = {get, draw, local, ATS, RAD, st, find, open, take, radPick, plain, badF};
  const search = (k, m) => { const i = $$('catq-' + k); if (i) i.oninput = () => { st(k).q = i.value; draw(k); }; draw(k); };
  window.__catBox = k => `<input id="catq-${k}" placeholder="Пошук: назва або можливість" value="${esc(st(k).q)}"><div id="cat-${k}" style="margin-top:8px"></div>`; window.__catBind = search;
  const TG = 'https://t.me/westhamradio', tg = '<button class="btn" data-tg="1" style="margin:10px 0">📣 Telegram-канал West Ham Radio</button>', bindTg = m => m.querySelectorAll('[data-tg]').forEach(b => b.onclick = () => droid('openUrl') ? Android.openUrl(TG) : window.open(TG)); window.__tg = {tg, bindTg};
  let rk = localStorage.fwRad || 'k1', rop = false;
  window.addEventListener('DOMContentLoaded', () => {
    const pf = renderFw; renderFw = function (m) {
      if (window.__fwRk) { rk = window.__fwRk; rop = true; } pf(m); const f = $$('fwf'); if (!f) return; const d = document.createElement('div'); d.className = 'box';
      d.innerHTML = `<b>🔎 Каталог прошивок із GitHub</b><div class="muted" style="margin:4px 0">Виберіть <b>свою</b> модель. Прошивка від іншої моделі може вивести рацію з ладу. Спершу збережіть копію рації з калібруванням: у кожної рації воно своє.</div><div class="chips" style="padding:4px 0">${Object.entries(RAD).map(([k, v]) => `<button class="chip ${rk === k && rop ? 'on' : ''}" data-rk="${k}">${v.n}</button>`).join('')}</div>${rop ? __catBox(rk) : ''}`;
      f.parentNode.insertBefore(d, f.parentNode.querySelector('.box') ? f.parentNode.querySelectorAll('.box')[2] || f : f); d.querySelectorAll('[data-rk]').forEach(b => b.onclick = () => { const k = b.dataset.rk; if (rop && k === rk) rop = false; else { rk = localStorage.fwRad = k; rop = true; } render(); }); if (rop) search(rk);
      f.textContent = '📂 Вибрати файл прошивки (.bin або .zip)'; f.onclick = () => local('bin', (n, j) => radPick('', n, j)); const go = $$('fwgo'), g0 = go.onclick; go.onclick = () => { if (droid('fwExpect')) Android.fwExpect(window.__fwM || ''); g0(); };
      f.parentNode.querySelectorAll('[data-bfw],#fwfu').forEach(b => b.addEventListener('click', () => { window.__fwM = /для UV-K5,/.test(b.textContent) ? 'k5' : 'k1'; }, true)); f.parentNode.insertAdjacentHTML('beforeend', tg); bindTg(m);
    };
    const pm = window.renderMore; window.renderMore = m => { pm(m); if (!msub || msub === 'menu') { m.insertAdjacentHTML('beforeend', `<div class="form">${tg}</div>`); bindTg(m); } };
  });
})();
