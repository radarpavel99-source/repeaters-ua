// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── 7.8: знімки екранів прошивок. Картинки лишаються в сховищах авторів (версія зафіксована), у телефоні — лише кеш
(function () {
  const RAW = 'https://raw.githubusercontent.com/', DIM = '61a8e1c7db141dd082d976e9bc78b1eca87f11eb';
  // сховище | коміт | шлях~підпис; wiki: — довідка автора, @сховище: — знімки зі збірки Dim0s
  const P = {}; `esp32-si4732/ats-mini|a8c3fda0dded4b0460c343e43f5d277c48db1611|docs/source/_static/screenshot-main.png~Головний екран|docs/source/_static/screenshot-smeter.png~З S-метром
ep3mhb/resonik-ats-mini|50a9e376f5ae89a7dab5db841ff2c722e35f6464|docs/manual-fa/img/screen-main-fm.png~Головний екран|docs/manual-fa/img/screen-menu.png~Меню|docs/manual-fa/img/screen-ft8.png~Декодер FT8|docs/manual-fa/img/screen-bandview.png~Огляд діапазону|docs/radio-resonik.png~Заставка на приймачі|docs/manual-fa/img/web-decodes-map.jpg~Карта станцій у браузері
Danucosukosuko/UnleashedATS|eee9820630a98e49fcfc3d9db94b6bc3742b1150|site/assets/screens/listed-name.png~Назва станції зі списку|site/assets/screens/rds-af.png~Інші частоти станції (RDS AF)|site/assets/screens/stations-spain.png~Список станцій|site/assets/screens/dx-mode.png~Режим слабких сигналів|site/assets/screens/menu.png~Меню|site/assets/remote.png~Керування з браузера
eldontyrellcorp/ats-mini-extended-edition|748ccafd7ba3d02228bd0c9e5b5a7ff08dd05a84|screenshots/01-radio.png~Головний екран|screenshots/05-spectrum.png~Спектр|screenshots/06-decode-page.png~Декодери|screenshots/08-weather.png~Погода|screenshots/02-quick-menu.png~Швидке меню
hoanb1/amberwave|a006a86bd94944818b0605530f1225042c18f597|docs/source/_static/v3s-main.png~Головний екран|docs/source/_static/v3s-ft8.png~Декодер FT8|docs/source/_static/v3s-lists.png~Списки налаштувань|docs/source/_static/web-main.png~Керування з браузера
isod89/nova-firmware|65cd5927813a83e727232cadf3af06ed3a21ed21|docs/images/screens/tune-fm.png~Головний екран|docs/images/screens/scope.png~Спектр|docs/images/screens/stations.png~Список станцій|docs/images/screens/menu.png~Меню|docs/images/screens/visualizers-collage.png~Види індикаторів|docs/images/screens/themes-collage.png~Теми оформлення
fernandofatech/ats-mini-pu2qtf|2e0e5b84c40f3d871f575f5861e6ce64f0f0aebd|pu2qtf/screenshots/fm-rds.png~FM з RDS|pu2qtf/screenshots/beacon-20m.png~Маяки NCDXF|pu2qtf/screenshots/memorias-radioamador.png~Пам'ять|pu2qtf/screenshots/temas.png~Теми оформлення
phys1csgamez/phys1cs-radio|a69c77b8b635027f05dc52ceee420175aeddba55|preview/phys1cs-preview.png~Головний екран|preview/phys1cs-modes.png~Вигляд у різних режимах|preview/phys1cs-rds-preview.png~FM з RDS|preview/phys1cs-learning.png~Навчальні сторінки
lsongdev/tinyradio|21f9b52bfa57de85717beb8728c41059d63e1d4c|docs/images/screen-frequency.png~Головний екран|docs/images/screen-rds.png~Текст RDS
Adam1315138/ats-mini-zh|c169923a72f466445ed1d2bb58a531cd2c7798e3|docs/images/device-zh.jpg~На приймачі
13HN2709/ats-mini|37f1253444e98fa826eb5a2a4833924dce7121cb|Bootscreens/splash.png~Заставка|Bootscreens/splash2.png~Друга заставка
cdburgess75/AirTime|ada4f54ba1f52c1a3eaa7b4d41049ec86901d552|docs/img/screen-clock-yellow.png~Точний час|docs/img/screen-radio.png~Приймач|docs/img/screen-menu.png~Меню|docs/img/clock-green.jpg~На приймачі
GNBD/ats-mini-dualboot|1ffc3a6e9d02b99f557005fa9aeeaaab1eda52e0|docs/assets/dbfm-screen.png~Вибір прошивки
GNBD/miniradio|316bdf34ff1f14e8d3ac0ee0511d6ef51780808c|v2/docs/screenshots/16-main-fm.png~Головний екран|v2/docs/screenshots/03-main-dark.png~Темна тема|v2/docs/screenshots/17-menu-grid.png~Налаштування|v2/docs/screenshots/10-decode-overlay.png~Декодер Морзе
jh78bb/ats-mini-kr-ui|e5de39e40000b1ffbaef4baef2c7052860cd5369|docs/source/_static/kr-ui/korean-menu.png~Меню|docs/source/_static/kr-ui/ats-mini-v4.jpg~На приймачі
justinshoesmith/ats-mini-spiritbox|b28035d6644f8a35abd31426d706da4ebe34eb77|docs/spiritbox/assets/spirit-box.png~Режим Spirit Box|docs/spiritbox/assets/normal-radio.png~Звичайний режим
PV2KSM/ats-mini-pv2ksm|947d71d17a1ba6f6c04d97ae7542dbf59314385f|docs/pv2ksm/screenshots/r30A-layouts.png~Види екрана|docs/pv2ksm/screenshots/radio-flights.jpg~Літаки|docs/pv2ksm/screenshots/radio-weather-now.jpg~Погода|docs/pv2ksm/screenshots/radio-finance.jpg~Курси валют
superogira/ats-mini|6ac87b0371ec871af38de591f838e8a40a6953b4|20250316_021246.jpg~На приймачі|ats-mini_web.png~Керування з браузера
armel/uv-k1-k5v3-firmware-custom|11dae87efcb748a23c468ea14e0f73c09c5c9395|wiki:main-screen.png~Головний екран, канали|wiki:main-vfo.png~Головний екран, частоти|wiki:spectrum-auto.png~Спектр|wiki:spectrum3d.png~Об'ємний спектр|wiki:scan-memory.png~Сканування каналів|wiki:rflog.png~Журнал ефіру|wiki:menu-categories.png~Меню|wiki:broadcastfm.png~FM-радіо|wiki:aprsrx.png~Додаток APRS
autumn1rain/karina-v3-k1|51b321670b65f4402eb480a751c3452104b1a550|docs/assets/docs/manual/p03_1.png~Головний екран (номери — з інструкції автора)|docs/assets/spectrum.png~Спектр|docs/assets/docs/manual/p24_1.png~Прослуховування знайденої частоти
P-E-lab/Falcon-firmware-UV-K1-K5v3|cc6e6e89dffca525cfb33c5d6772c9f036fcfb3a|docs/screenshots/01-single-vfo-rx.png~Головний екран|docs/screenshots/03-dual-vfo-rx.png~Два канали|docs/screenshots/08-spectre-list.png~Спектр|docs/screenshots/06-menu-g.png~Меню|docs/screenshots/14-radio-fm.png~FM-радіо
AislanJefferson/KLEANFW|60be875083911afba9ee1cfde98eaf4a0aa23b91|docs/screenshots/messenger_mainpage.png~Повідомлення|docs/screenshots/inbox_read.png~Читання повідомлення|docs/screenshots/memory_spectrum.png~Спектр каналів|docs/screenshots/fm_radio_vfo.png~FM-радіо|docs/screenshots/rf_log.png~Журнал ефіру
igimalek/FW-KA52M-K1-K5V3|d301e41fcd87c9a8dd969f680f5eee91bba89601|@Dim0s/quansheng-UV-K5v3-K1-firmware-pack:KA52M/screenshot/тройной VFO - показ каналов банк 1.png~Три канали|@Dim0s/quansheng-UV-K5v3-K1-firmware-pack:KA52M/screenshot/MAIN ONLY VFO - показ каналов.png~Один канал|@Dim0s/quansheng-UV-K5v3-K1-firmware-pack:KA52M/screenshot/спектр большой.png~Спектр|@Dim0s/quansheng-UV-K5v3-K1-firmware-pack:KA52M/screenshot/спектр - окно RANGE SCAN.png~Сканування діапазону|@Dim0s/quansheng-UV-K5v3-K1-firmware-pack:KA52M/screenshot/фм скин - крупный.png~FM-радіо
hyggx/bahuang-firmware|6e04054a3f86b6133d07672cf1f56f207ae3f16c|images/main-dual-vfo.png~Головний екран|images/main-rx-s-meter.png~Прийом, S-метр|images/spectrum.png~Спектр|images/scanner.png~Визначення частоти|images/menu-category-1.png~Меню
dosei/uvk1-japanese|58d63b56087e7da944300745e8e97394897080f8|manual/images/main-dual-ja.png~Два канали|manual/images/main-single-ja.png~Один канал|manual/images/spectrum.png~Спектр (підписи з інструкції автора)|manual/images/rxlog.png~Журнал прийому
qshosfw/farad|4bdc2a146f4817bf50d7b2c4b1df10da147be99a|media/screenshots/vfo_dual_watch.png~Головний екран|media/screenshots/app_launcher_grid.png~Додатки|media/screenshots/i18n/settings_uk.png~Налаштування українською
armel/uv-k5-firmware-custom|fbcf26d8e9811b135b7e2d97bdefebaa4b3ed9e0|images/DW_Classic_Classic.png~Два канали|images/MO_Classic_Classic.png~Один канал|images/Spectrum.png~Спектр|images/SCAN_LIST_1.png~Сканування списку|images/Menu.png~Меню
egzumer/uv-k5-firmware-custom|7607f0a4bd6203d1f06b70556fc1ce0d7399d6b3|images/main.jpg~Головний екран|images/spectrum.jpg~Спектр|images/rssibar.jpg~Рівень сигналу
nsnw/uv-k5-aprs|cf03df1fb2ca2f339f145a07b762c23327400ca8|docs/screenshots/02-stations.png~Почуті станції|docs/screenshots/06-detail-position.png~Дані станції|docs/screenshots/11-message.png~Повідомлення|docs/screenshots/18-menu.png~Меню
melihkarakelle/bmks-survival-radio|6e2e38a02c3bee9accd5a6915dc73664c62c8bf2|docs/screens/main_pmr.png~Головний екран|docs/screens/main_scan.png~Сканування|docs/screens/main_air.png~Авіадіапазон|docs/screens/fm.png~FM-радіо|docs/screens/menu_basic.png~Меню
armel/uv-k10pro-firmware-custom|ecca22b96689d2b2aa5e712c4f7e4d07852f325d|wiki:main-screen.png~Головний екран|wiki:spectrum-auto.png~Спектр|wiki:scan-memory.png~Сканування каналів|wiki:gpsmap.png~Карта GPS|wiki:gpsinfo.png~Супутники GPS|wiki:hf.png~Короткі хвилі|wiki:menu-categories.png~Меню
f0c/uv-k10-pro-firmware-custom|79fa44f577e0ef08d0f4924ef8c82c9665469e06|docs/images/screen-main-dw.png~Головний екран|docs/images/screen-apps-menu.png~Додатки|docs/images/screen-sstv.png~SSTV|docs/images/screen-sat.png~Супутники|docs/images/screen-aprs-log.png~APRS
7qbit/QBiT-K10|81059ecf015cedeb6391b179b1bd7f089f80ee0f|.github/assets/screens.jpg~Екрани прошивки
iittu/uvk10pro-Olafi-firmware|6b1c340371ddbfe1d483afe9b440961569a7d975|docs/screenshots/single-idle.png~Головний екран|docs/screenshots/single-rx.png~Прийом|docs/screenshots/olafi-apps.png~Додатки|docs/screenshots/olafi-categories.png~Меню
guanzi008/uv-k10pro-firmware|f9d2cbc70482068548d977eb9c51abfb2cbeb6cc|v7/docs/verification/channel-views.png~Види головного екрана|v7/docs/verification/spectrum-bars.png~Спектр|v7/docs/verification/gnss-fix.png~Супутники, доплер
radarpavel99-source/repeaters-ua|HEAD|src/main/assets/lab/uafont.png~Зразок українського шрифту з прошивки (не знімок плати)
dt267/MeshCore-Low-Power-Firmware|91517ff7fb9a0f0097be8b4296d85b90189fb86d|images/display_guide/home_oled.png~Головний екран|images/display_guide/keyboard_cyrillic_oled.png~Кирилична клавіатура (російська розкладка)|images/display_guide/msg_view_oled.png~Повідомлення|images/display_guide/chats_oled.png~Чати|images/display_guide/radar_oled.png~Радар
cvhviz/CAIRN|5593d604b09bc7dece869ef0479a2bb150600613|docs/Cairn_Firmware_Manual_Dark/img/home-m9.png~Головний екран (ThinkNode M9)|docs/Cairn_Firmware_Manual_Dark/img/band-scan-tdeck.png~Огляд діапазону (T-Deck)|docs/Cairn_Firmware_Manual_Dark/img/lock-screen-tdeck.png~Екран блокування (T-Deck)|docs/Cairn_Firmware_Manual_Dark/img/battery-tdeck.png~Батарея (T-Deck)
2E0LXY/ultimate-meshcore|a3029bf808d507c2d845407a887f55aa936de0e9|docs/images/client-messages.png~Повідомлення у браузері
geekgarage/dualmesh|a662b3104f80ca3c3c4541d5731b31e153d6092e|assets/logo/preview/dualmesh-screens-preview.png~Заставка й головний екран
dabeani/meshcoreterm|dd7ca95e83970c3803b8df3c47e73afc517e993a|images/device-heltec-v4.jpg~На Heltec V4 із сенсорним екраном|images/MsgsView.png~Повідомлення у браузері|images/ContactsView.png~Контакти у браузері|images/MapView.png~Карта у браузері
tkh1000/Meshtastic-Meshcore-Dualboot-Heltec-V4-|b889b895a9ef96a07c217cbc02460cf8e64b0739|images/img1.jpg~Вибір прошивки під час запуску|images/img2.jpg~На платі`.split('\n').forEach(l => { const [r, sha, ...a] = l.split('|'); P[r] = a.map(x => { const [p, c] = x.split('~'), e = s => s.split('/').map(encodeURIComponent).join('/'); return {c, u: p.startsWith('wiki:') ? RAW + 'wiki/' + r + '/images/' + p.slice(5) : p[0] === '@' ? RAW + p.slice(1).split(':')[0] + '/' + DIM + '/' + e(p.split(':')[1]) : RAW + r + '/' + sha + '/' + e(p)}; }); });
  P['ats!radarpavel99-source/repeaters-ua'] = [{c: 'Зразок меню з комп\'ютера (не знімок приймача)', u: RAW + 'radarpavel99-source/repeaters-ua/HEAD/src/main/assets/lab/atsua.png'}];
  // без власних знімків: показуємо основу й прямо про це кажемо
  const F1 = 'armel/uv-k1-k5v3-firmware-custom', F5 = 'armel/uv-k5-firmware-custom', LIKE = {'rajjczu/ats-mini-resonik-pl': ['ep3mhb/resonik-ats-mini', 'RESONIK'], 'Xserv-dev/UVK5-K1V3-FIRMWARE-CUSTOM-CEC-F4HWN': [F1, 'F4HWN'], 'bcanata/uv-k5-firmware-ta1js': [F5, 'F4HWN'], 'Tokeloshe/vuurwerk-firmware': ['egzumer/uv-k5-firmware-custom', 'Egzumer'], ukraine: [F1, 'F4HWN']};
  const mem = {}, busy = {}, dead = new Set(), auto = {}, own = u => u.startsWith(RAW);
  /** Картинка: пам'ять → кеш телефона → мережа. */
  const load = (u, keep) => mem[u] ? Promise.resolve(mem[u]) : busy[u] = busy[u] || (async () => {
    let b = null; const k = 'fwpic:' + u; try { b = keep && await kv.get(k); } catch (e) {}
    if (!b) { const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); b = await r.blob(); if (!/^image\//.test(b.type) || /svg/.test(b.type)) throw new Error('не картинка'); if (keep) try { await kv.set(k, b); } catch (e) {} }
    return mem[u] = URL.createObjectURL(b);
  })().finally(() => delete busy[u]);
  const io = new IntersectionObserver(L => L.forEach(x => { if (x.isIntersecting) { io.unobserve(x.target); fillImg(x.target); } }), {rootMargin: '200px'});
  async function fillImg(i) {
    const u = i.dataset.fp; try { i.src = await load(u, i.dataset.k === '1'); } catch (e) { if (own(u) || !/^https:/.test(u)) gone(i); else { i.onerror = () => gone(i); i.src = u; } }
  }
  const gone = i => { const u = i.dataset.fp, b = i.closest('[data-pv]'); if (!own(u)) dead.add(u); const c = b && b.querySelector('.fpc'); if (c) c.textContent = navigator.onLine ? 'не завантажилось' : 'немає інтернету'; else if (b) b.style.visibility = 'hidden'; };
  const img = (x, keep) => `<img data-fp="${esc(x.u)}" data-k="${keep ? 1 : 0}" ${mem[x.u] ? `src="${mem[x.u]}"` : ''} alt="">`;
  const of = r => LIKE[r] ? {L: P[LIKE[r][0]], n: LIKE[r][1]} : P[r] ? {L: P[r]} : auto[r] && auto[r].length ? {L: auto[r].filter(x => !dead.has(x.u)), a: 1} : null;
  /** Сторінка автора → знімки. Схеми, логотипи, QR і картинки офіційної ATS Mini відкидаємо. */
  const SKIP = /symbols|(top|bot)\.png|\.svg|badge|shields\.io|star-history|contrib|logo|icon|qr|coffee|ko-?fi|paypal|donat|payment|code_?space|sch(em|\.)|wiring|接线|pcb|antenna|encoder-knob|psram|flash(er|-download)|theme-editor|case-|boot-reset|esp32-si4732-(ui-theme|chinese-ui)|radio-resonik/i;
  async function readme(r, k) {
    if (auto[r] || P[r] || LIKE[r]) return; auto[r] = []; auto[r].w = 1; let t = '';
    try { t = await fetchText(RAW + r + '/HEAD/README.md'); } catch (e) { const a = []; a.er = !/404/.test(e.message); auto[r] = a; if (a.er) setTimeout(() => delete auto[r], 5000); return __cat.draw(k); }
    const L = [...t.matchAll(/!\[([^\]]*)\]\(\s*<?([^)\s>]+)|<img[^>]*?src=["']([^"']+)["'][^>]*>/gi)].map(m => m[2] || m[3]), out = [];
    for (let u of L) { u = u.replace(/\?raw=true$/, ''); if (SKIP.test(u)) continue; if (/^https?:/.test(u)) u = u.replace(/^https?:\/\/github\.com\/([^/]+\/[^/]+)\/(?:blob|raw)\//, RAW + '$1/'); else u = RAW + r + '/HEAD/' + u.replace(/^\.?\//, ''); if (/^https:\/\/(raw\.githubusercontent\.com|github\.com|user-images\.githubusercontent\.com)\//.test(u) && !out.some(x => x.u === u)) out.push({u, c: ''}); }
    auto[r] = out.slice(0, 6); __cat.draw(k);
  }
  document.head.insertAdjacentHTML('beforeend', `<style>
.fpt{flex:0 0 92px;width:92px;height:56px;border-radius:8px;background:#0E1417;overflow:hidden;display:flex;align-items:center;justify-content:center;position:relative}.fpt img{max-width:100%;max-height:100%}.fpt img:not([src]),.fps img:not([src]){visibility:hidden}
.fpt i{position:absolute;right:3px;bottom:3px;background:#000b;color:#fff;border-radius:7px;font:600 10px sans-serif;padding:1px 5px}
.fps{display:flex;gap:8px;overflow-x:auto;margin:10px -4px 0;padding:0 4px 4px;scroll-snap-type:x proximity}.fps button{flex:0 0 200px;scroll-snap-align:start;background:#0E1417;border:1px solid #2A3A40;border-radius:10px;padding:6px;color:#C5D2D6;font-size:12px;text-align:center}.fps .b{height:112px;display:flex;align-items:center;justify-content:center;margin-bottom:5px}.fps img{max-width:100%;max-height:112px;border-radius:4px}
#fpv{position:fixed;inset:0;background:#000;z-index:70;display:flex;flex-direction:column;color:#fff}#fpv .t{display:flex;align-items:center;gap:8px;padding:8px 8px 8px 16px}#fpv .t b{flex:1}#fpv button{background:none;border:0;color:#fff;font-size:30px;width:56px;height:52px}#fpv .p{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:0 6px}#fpv .p img{width:100%;height:100%;object-fit:contain}#fpv .n{display:flex;align-items:center;justify-content:space-between;padding:6px}#fpv .n span{text-align:center;font-size:15px}
</style>`);
  /** Мініатюра на картці. */
  const thumb = r => { const o = of(r); return o && !o.a && o.L.length ? `<span class="fpt" data-pv="${esc(r)}" data-pi="0">${img(o.L[0], 1)}<i>${o.n ? '≈' : '🖼 ' + o.L.length}</i></span>` : ''; };
  /** Стрічка знімків у відкритій картці. */
  const strip = (r, k) => {
    const o = of(r), a = auto[r]; if (!o || !o.L.length) { if (!P[r] && !LIKE[r] && !a) setTimeout(() => readme(r, k), 0); return `<p class="muted" style="margin:10px 0 0">🖼 ${!a || a.w ? 'Шукаю знімки екрана…' : a.er ? 'Знімки не завантажились: немає зв\'язку.' : 'Готових знімків екрана не знайдено.'}</p>`; }
    return `${o.n ? `<p class="muted" style="margin:10px 0 0">≈ Власних знімків немає. Це екрани основи, ${o.n}: тут вигляд може відрізнятися.</p>` : ''}<div class="fps">${o.L.map((x, i) => `<button data-pv="${esc(r)}" data-pi="${i}"><div class="b">${img(x, !o.a)}</div><span class="fpc">${esc(x.c || 'Зі сторінки автора')}</span></button>`).join('')}</div>`;
  };
  const bind = (e, nm) => { e.querySelectorAll('img[data-fp]:not([src])').forEach(i => io.observe(i)); e.querySelectorAll('[data-pv]').forEach(b => b.onclick = v => { v.stopPropagation(); v.preventDefault(); view(b.dataset.pv, +b.dataset.pi, nm && nm(b.dataset.pv)); }); };
  let cur = null; const close = () => { const e = document.getElementById('fpv'); if (e) e.remove(); cur = null; return !!e; };
  function view(r, i, name) {
    const o = of(r); if (!o || !o.L.length) return; close(); const e = document.createElement('div'); e.id = 'fpv'; const n = o.L.length;
    e.innerHTML = `<div class="t"><b>${esc(name || '')}${o.n ? `<span class="muted" style="display:block">екрани основи, ${o.n}</span>` : ''}</b><button data-x aria-label="Закрити">✕</button></div><div class="p"></div><div class="n"><button data-d="-1" aria-label="Назад">‹</button><span></span><button data-d="1" aria-label="Далі">›</button></div>`; document.body.appendChild(e);
    const show = async j => { i = (j + n) % n; cur = i; const x = o.L[i], p = e.querySelector('.p'); e.querySelector('.n span').innerHTML = `${esc(x.c || 'Зі сторінки автора')}<br><span class="muted">${i + 1} з ${n}</span>`; p.textContent = 'Завантажую…'; let s = ''; try { s = await load(x.u, !o.a); } catch (er) { if (!own(x.u)) s = x.u; } if (cur !== i || !e.isConnected) return; p.textContent = ''; if (!s) return p.textContent = 'Не завантажилось. Перевірте інтернет.'; const m = new Image(); m.src = s; m.onload = () => { if (m.naturalWidth <= 700) m.style.imageRendering = 'pixelated'; }; p.appendChild(m); };
    e.querySelector('[data-x]').onclick = close; e.querySelectorAll('[data-d]').forEach(b => { b.onclick = () => show(i + +b.dataset.d); if (n < 2) b.style.visibility = 'hidden'; });
    let sx = null; e.ontouchstart = v => sx = v.touches.length === 1 ? v.touches[0].clientX : null; e.ontouchend = v => { if (sx === null || n < 2) return; const d = v.changedTouches[0].clientX - sx; sx = null; if (Math.abs(d) > 50) show(i + (d < 0 ? 1 : -1)); }; show(i);
  }
  window.__prev = {thumb, strip, bind, view, close, P, LIKE, SKIP, auto, load};
  window.addEventListener('DOMContentLoaded', () => {
    const gb = goBack; goBack = function () { return close() || gb.apply(this, arguments); };
    const pf = renderFw; renderFw = function (m) { // вбудовані прошивки
      pf(m); m.querySelectorAll('[data-bfw]').forEach(b => { const t = b.textContent, r = /Каріна/.test(t) ? 'autumn1rain/karina-v3-k1' : /^Ukraine/.test(t) ? 'ukraine' : /F4HWN Fusion/.test(t) ? F1 : ''; if (!r) return; b.style.cssText += ';display:flex;gap:10px;align-items:center;height:auto;padding:8px 10px'; b.innerHTML = `<span style="flex:1;min-width:0">${b.innerHTML}</span>${thumb(r)}`; bind(b, () => b.querySelector('b').textContent); });
    };
  });
  if (typeof CHANGES === 'object') CHANGES['7.8'] = ['🖼 Знімки екранів прошивок ATS Mini та рацій: мініатюра на картці, дотик — на весь екран. Видно, як виглядає прошивка, ще до запису'];
})();
