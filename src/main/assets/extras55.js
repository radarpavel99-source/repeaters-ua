// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Передати програму іншій людині: чистий APK, посилання на версію для ПК, налаштування плати без ключів
(function () {
  const $$ = id => document.getElementById(id), L = localStorage, droid = k => !!(window.Android && Android[k]), X = window.meshX, {W, rd, g1, patch} = X;
  const R = () => 'https://github.com/' + UPDATE_REPO + '/releases/latest/download/', U = {apk: 'Repeaters.apk', exe: 'Repeaters-PC-Setup.exe', msi: 'Repeaters-PC-Setup.msi'};
  const BOX = 'width:100%;border-radius:12px;background:#162026;color:#E6EEF0;border:1px solid #2A3A40;padding:12px;font-size:13px;font-family:monospace';
  // Лише перелічені числові поля. Тексти, ключі, канали, імена, місце, Wi-Fi і код Bluetooth сюди не потрапляють за побудовою.
  const F = {1: [1, 6, 7, 8, 10, 12], 3: [1, 2, 4, 6, 7, 8], 5: [1, 3, 5, 6, 8, 12], 6: [1, 2, 3, 4, 5, 7, 8, 10, 11, 13]}, TAG = 'REPSET1:', OK = v => Number.isInteger(v) && v >= 0 && v <= 4294967295;
  const pack = () => { const o = {v: 1, c: {}}; for (const k in F) { const r = rd(X.cfg[k] || new Uint8Array(0)), c = {}; for (const n of F[k]) { const v = g1(r, n); c[n] = OK(v) ? v : 0; } o.c[k] = c; } const f = g1(rd(X.cfg[6]), 14); o.f = f ? +flt(f).toFixed(4) : 0; return TAG + btoa(JSON.stringify(o)); };
  const flt = v => { const d = new DataView(new ArrayBuffer(4)); d.setUint32(0, v >>> 0, true); return d.getFloat32(0, true); };
  /** Чужий код: беремо лише дозволені поля й лише числа. */
  const parse = t => { const m = /REPSET1:([A-Za-z0-9+/=]+)/.exec(t.replace(/\s+/g, '')); if (!m) return null; try { const j = JSON.parse(atob(m[1])), o = {c: {}, f: 0}; if (j.v !== 1) return null; for (const k in F) { o.c[k] = {}; for (const n of F[k]) { const v = j.c && j.c[k] && j.c[k][n]; if (OK(v)) o.c[k][n] = v; } } if (typeof j.f === 'number' && j.f >= 0 && j.f < 3000) o.f = j.f; return o.c[6][7] ? o : null; } catch (e) { return null; } };
  const plan = o => Object.entries(o.c).map(([k, c]) => { let u = patch(X.cfg[k] || new Uint8Array(0), +k === 6 ? {...c, 104: 1, 105: 0} : c); if (+k === 6) u = X.fput(u, 14, o.f); return [34, W().b(+k, u).out()]; });
  const live = () => X.on() && X.ready && X.cfg[6];

  const send = (n, u) => droid('share') && !window.PC ? Android.share(n, u) : navigator.clipboard ? navigator.clipboard.writeText(u).then(() => alert('Посилання скопійовано:\n' + u), () => prompt('Посилання:', u)) : prompt('Посилання:', u);
  const qr = u => { try { const q = qrcode(0, 'M'); q.addData(u); q.make(); return `<div style="background:#fff;border-radius:12px;padding:8px;max-width:260px;margin:10px auto">${q.createSvgTag({cellSize: 4, margin: 8, scalable: true})}</div>`; } catch (e) { return ''; } };
  function page(m) {
    $('#title').textContent = 'Передати програму'; const li = t => `<div style="padding:5px 0">${t}</div>`;
    m.innerHTML = moreTabs() + `<div class="form" style="padding-top:0"><p>Інша людина отримає чисту програму, як після першого встановлення. Ваші дані лишаються лише на вашому пристрої.</p>
      <h3>📱 На телефон Android</h3>${droid('shareApp') && !window.PC ? '<button class="btn pri" data-gv="file">📦 Надіслати файл програми</button><p class="muted">Через Bluetooth, Quick Share, Telegram чи на флешку. Інтернет не потрібен. Отримувач відкриває файл і дозволяє встановлення з цього джерела.</p>' : ''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn" data-gv="apk">🔗 Посилання</button><button class="btn" data-gq="apk">▦ QR-код</button></div>
      <h3>💻 На комп'ютер з Windows</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn" data-gv="exe">🔗 Посилання</button><button class="btn" data-gq="exe">▦ QR-код</button></div>${window.PC ? '<button class="btn" data-gd="exe" style="margin-top:8px">⬇ Завантажити інсталятор, щоб записати на флешку</button><button class="btn" data-gd="apk" style="margin-top:8px">⬇ Завантажити файл для телефона</button>' : ''}<div id="gvq"></div>
      <h3>🔒 Що не передається</h3><div class="box" style="margin:0">${['позивний, місце, журнали, репітери, які ви додали', 'листи, групи й ключі Meshtastic, пароль Bluetooth', 'копії рацій і плат, калібрування', 'пароль Wi-Fi і налаштування'].map(t => li('✅ ' + t)).join('')}</div>
      <div class="box" style="margin:10px 0;border:1px solid #F2A65A"><b>Не передавайте разом із програмою</b>${['файл «Повна копія»', 'копію пам\'яті, зчитану з вашої плати (.bin): у ній ключі груп і самої плати', 'QR-код групи, якщо не хочете пускати людину у свій чат'].map(t => li('⛔ ' + t)).join('')}</div>
      <h3>🕸 Прошивка для чужої плати</h3><p class="muted">Готові українські прошивки чисті: ключів, груп, імен і частоти в них немає. Після запису «🧹 начисто» плата сама створить власні ключі.</p><button class="btn" id="gfw">⚡ Відкрити прошивки</button>
      <p class="muted" style="margin-top:10px">Віддаєте свою плату? Спершу запишіть прошивку саме «начисто»: звичайне оновлення лишає ваші канали й ключі.</p>
      <h3>⚙️ Налаштування за моїм зразком</h3><p class="muted">Код передає лише частоту, режим зв'язку, роль, екран і батарею. Ключів, груп, імен, паролів і місця в ньому немає, тож свою групу людина створить сама.</p>
      <button class="btn" id="gmk">📋 Створити код з моєї плати</button><div id="gvo"></div>
      <label style="margin-top:14px">Отримали код? Вставте його сюди</label><textarea id="gin" rows="3" style="${BOX}" placeholder="REPSET1:…"></textarea><button class="btn" id="gap" style="margin-top:8px">⬆ Записати у підключену плату</button></div>`;
    m.querySelectorAll('[data-gv]').forEach(b => b.onclick = () => b.dataset.gv === 'file' ? Android.shareApp() : send(b.dataset.gv === 'apk' ? 'Репітери для Android' : 'Репітери для ПК', R() + U[b.dataset.gv]));
    m.querySelectorAll('[data-gq]').forEach(b => b.onclick = () => { const k = b.dataset.gq; $$('gvq').innerHTML = `<p style="text-align:center;margin:12px 0 0"><b>${k === 'apk' ? '📱 Для телефона' : '💻 Для комп\'ютера'}</b></p>` + qr(R() + U[k]); $$('gvq').scrollIntoView({block: 'center'}); });
    m.querySelectorAll('[data-gd]').forEach(b => b.onclick = () => { const u = R() + U[b.dataset.gd]; droid('openUrl') ? Android.openUrl(u) : window.open(u); });
    $$('gfw').onclick = () => { tab = 'more'; msub = 'mesh'; X.go('fw'); };
    $$('gmk').onclick = () => { if (!live()) return alert('Спершу підключіть свою плату Meshtastic: LoRa → Зв\'язок і вузли.'); const t = pack(); $$('gvo').innerHTML = `<textarea readonly rows="4" id="gvt" style="${BOX};margin-top:8px"></textarea><button class="btn" id="gvs" style="margin-top:8px">🔗 Надіслати код</button>`; $$('gvt').value = t; $$('gvs').onclick = () => droid('share') && !window.PC ? Android.share('Налаштування плати', t) : navigator.clipboard.writeText(t).then(() => alert('Код скопійовано')); };
    $$('gap').onclick = () => {
      const o = parse($$('gin').value); if (!o) return alert('Це не код налаштувань або він пошкоджений.'); if (!live()) return alert('Спершу підключіть плату: LoRa → Зв\'язок і вузли.');
      let f = o.f; if (!f) try { const c = __rf.calc(__rf.of(patchLora(o)), ''); f = c ? c.f : 0; } catch (e) {}
      if (confirm(`Записати в плату ці налаштування?\n\n• частота: ${f ? f.toFixed(3).replace('.', ',') + ' МГц' : 'за каналом'}\n• режим зв\'язку, роль, екран, батарея\n\nКанали, ключі й ім\'я плати не зміняться. Антена й плата мають бути на цей діапазон. Плата перезапуститься.`)) X.apply(plan(o), '✅ Налаштування записано. Плата перезапускається.');
    };
  }
  const patchLora = o => X.fput(patch(X.cfg[6], o.c[6]), 14, o.f);
  const g = MENU.find(x => x[1].some(y => y[0] === 'set')); if (g) g[1].push(['give', '🎁', 'Передати програму']); if (typeof DESC === 'object') DESC.give = 'чиста, без ваших даних і ключів';
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => { const p = window.renderMore; window.renderMore = m => { if (msub === 'give') { page(m); bindMoreTabs(m); return; } p(m); }; }, 0));
  window.__give = {pack, parse, plan};
})();
