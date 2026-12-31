// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Майстерня: прошивання ESP32 з телефона й монітор порту
(function () {
  const RAW = 'https://raw.githubusercontent.com/meshtastic/meshtastic.github.io/HEAD/';
  const CH = {esp32: 0, esp32s2: 2, esp32c3: 5, esp32s3: 9, esp32c6: 13}, CN = {0: 'ESP32', 2: 'ESP32-S2', 5: 'ESP32-C3', 9: 'ESP32-S3', 13: 'ESP32-C6'};
  const NICE = {tbeam: 'LILYGO T-Beam', 'tbeam-s3-core': 'LILYGO T-Beam S3 Supreme', 'heltec-v2_0': 'Heltec V2.0', 'heltec-v2_1': 'Heltec V2.1', 'heltec-v3': 'Heltec V3', 'heltec-v4': 'Heltec V4', 'heltec-wsl-v3': 'Heltec Wireless Stick Lite V3', 'heltec-wireless-tracker': 'Heltec Wireless Tracker', 'heltec-wireless-paper': 'Heltec Wireless Paper', 'tlora-v2-1-1_6': 'LILYGO T-LoRa V2.1-1.6', 'tlora-t3s3-v1': 'LILYGO T3-S3', 't-deck': 'LILYGO T-Deck', 'station-g2': 'Station G2', 'seeed-xiao-s3': 'Seeed XIAO ESP32-S3', rak11200: 'RAK11200'};
  let ver = '', targets = [], boards = [], fs = [], busy = false, up = false;
  const droid = k => (window.Android && Android[k]) || (alert('Працює лише в застосунку на телефоні'), false);
  const S = 'width:100%;height:46px;border-radius:12px;background:#162026;color:#E6EEF0;border:1px solid #2A3A40;padding:0 12px;font-size:15px';
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  const note = (id, t) => { const e = document.getElementById(id); if (e) e.innerHTML = t; };

  /** Що за файл: чип і адреса запису. */
  function look(u) {
    const E = (o) => u[o] === 0xE9, chip = o => u[o + 12] | u[o + 13] << 8;
    const part = u.length > 0x8002 && u[0x8000] === 0xAA && u[0x8001] === 0x50;
    if (u[0] === 0xFF && u.length > 0x1020 && E(0x1000)) return {chip: chip(0x1000), off: 0, t: 'повна прошивка'};
    if (E(0) && part) return {chip: chip(0), off: 0, t: 'повна прошивка'};
    if (E(0) && u[32] === 0x32 && u[33] === 0x54 && u[34] === 0xCD && u[35] === 0xAB) return {chip: chip(0), off: 0x10000, t: 'лише програма (плата вже має бути прошита)'};
    if (E(0)) return {chip: chip(0), off: chip(0) === 0 || chip(0) === 2 ? 0x1000 : 0, t: 'завантажувач'};
    if (u[0] === 0xAA && u[1] === 0x50) return {chip: -1, off: 0x8000, t: 'таблиця розділів'};
    return {chip: -1, off: null, t: 'невідомий вміст — вкажіть адресу самі'};
  }
  window.__fl = {look};
  labX.fl = () => `<p>Прошивка без комп'ютера: плата → кабель → OTG → телефон. Підходять ESP32, S2, S3, C3, C6. Після запису кожен файл перевіряється за контрольною сумою.</p>
    <h3>🕸 Meshtastic</h3><div id="fmst" class="muted">${ver ? 'Версія ' + esc(ver) : 'Потрібен інтернет.'}</div>
    ${boards.length ? `<select id="fbd" style="${S};margin:8px 0">${boards.map(b => `<option value="${esc(b.board)}" ${b.board === localStorage.flBoard ? 'selected' : ''}>${esc(NICE[b.board] || b.board)} · ${CN[CH[b.platform]]}</option>`).join('')}</select>
    <label style="display:block;margin:8px 0"><input type="radio" name="fmd" value="new" checked> <b>Начисто</b> — перша прошивка або плата «зависла». Налаштування й ключі зітруться.</label>
    <label style="display:block;margin:8px 0"><input type="radio" name="fmd" value="upd"> <b>Оновити</b> — налаштування лишаться. Лише якщо Meshtastic уже стоїть.</label>
    <button class="btn pri" id="fgo">⚡ Прошити Meshtastic</button>` : '<button class="btn pri" id="fld" style="margin-top:8px">Завантажити список плат</button>'}
    <h3>📁 Свій файл .bin</h3><p class="muted">Наприклад, з Arduino IDE: Sketch → Export Compiled Binary. Найпростіше брати файл <b>…merged.bin</b>.</p>
    <input type="file" id="ffl" accept=".bin,application/octet-stream" style="width:100%;margin-bottom:8px">
    ${fs.map((f, i) => `<div style="background:#162026;border-radius:12px;padding:10px;margin:6px 0"><b>${esc(f.name)}</b> · ${Math.round(f.u.length / 1024)} КБ<div class="muted" style="font-size:13px">${f.i.chip >= 0 ? (CN[f.i.chip] || 'чип ' + f.i.chip) + ' · ' : ''}${f.i.t}</div><label>Адреса <input data-foff="${i}" value="${f.off === null ? '' : '0x' + f.off.toString(16)}" placeholder="0x…" style="width:130px"></label> <button class="chip" data-fdl="${i}">✕</button></div>`).join('')}
    ${fs.length ? '<button class="btn pri" id="fgf">⚡ Записати файли</button>' : ''}
    <div id="fpr" style="margin:14px 0"></div><button class="btn red" id="fst" style="display:${busy ? 'block' : 'none'}">⏹ Зупинити</button>
    <div class="box mono" id="rlog" style="font-size:13px;white-space:pre-wrap;margin:12px 0">${esc(rlog.join('\n'))}</div>
    <h3>Якщо не виходить</h3><ul><li>Кабель має передавати дані, а в телефоні ввімкнено OTG.</li><li>Затисніть <b>BOOT</b>, коротко натисніть <b>EN/RST</b>, тримайте BOOT до напису «Чип».</li><li>Перед першим увімкненням LoRa-плати прикрутіть <b>антену</b>.</li><li>Обрив запису платі не шкодить: просто прошийте ще раз.</li><li>T-Echo й RAK4631 (nRF52) так не прошиваються: у них файл UF2 копіюють на диск плати.</li></ul>`;
  const redo = () => { if (tab === 'more' && msub === 'lab') render(); };
  async function fetchList() {
      let v = '';
      try { const r = await fetch('https://api.github.com/repos/meshtastic/firmware/releases/latest'); if (r.ok) v = (await r.json()).tag_name.replace(/^v/, ''); } catch (e) {}
      let j = null;
      if (v) { const r = await fetch(`${RAW}firmware-${v}/firmware-${v}.json`); if (r.ok) j = await r.json(); }
      if (!j) { // стабільна ще не викладена поштучно — беремо найновішу з архіву
        const r = await fetch('https://api.github.com/repos/meshtastic/meshtastic.github.io/contents/'); if (!r.ok) throw new Error('GitHub тимчасово обмежив запити, спробуйте за годину');
        const l = (await r.json()).map(x => x.name).filter(x => /^firmware-\d/.test(x)).map(x => x.slice(9)).sort((a, b) => { const A = a.split('.').map(Number), B = b.split('.').map(Number); return B[0] - A[0] || B[1] - A[1] || B[2] - A[2]; });
        for (const x of l) { const q = await fetch(`${RAW}firmware-${x}/firmware-${x}.json`); if (q.ok) { v = x; j = await q.json(); break; } }
      }
      if (!j) throw new Error('список не знайдено');
      ver = v; const top = Object.keys(NICE); targets = j.targets;
      boards = j.targets.filter(t => CH[t.platform] !== undefined).sort((a, b) => { const x = top.indexOf(a.board), y = top.indexOf(b.board); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y) || a.board.localeCompare(b.board); }); return ver;
  }
  async function loadList() {
    note('fmst', 'Шукаю останню стабільну версію…');
    try { await fetchList(); redo();
    } catch (e) { note('fmst', '❌ Не вдалося: ' + esc(e.message || 'немає інтернету')); }
  }
  /** Перелік частин офіційної прошивки для плати. */
  async function official(bd, upd) {
    let j; try { const r = await fetch(`${RAW}firmware-${ver}/firmware-${bd}-${ver}.mt.json`); if (!r.ok) throw 0; j = await r.json(); } catch (e) { throw new Error('Немає опису для цієї плати або інтернету.'); }
    const f = n => j.files.find(x => x.name === n), P = (o, st) => { const x = (j.part || []).find(st); return x ? parseInt(x.offset, 16) : o; };
    const mk = (x, off) => ({name: x.name, url: `${RAW}firmware-${ver}/${x.name}`, md5: x.md5, off});
    const app = f(`firmware-${bd}-${ver}.bin`), fac = f(`firmware-${bd}-${ver}.factory.bin`), ota = j.files.find(x => /^mt-.*-ota\.bin$/.test(x.name)), lfs = f(`littlefs-${bd}-${ver}.bin`), parts = [];
    if (upd) { if (!app) throw new Error('Для цієї плати немає файла оновлення.'); parts.push(mk(app, P(0x10000, x => x.subtype === 'ota_0'))); }
    else { if (!fac) throw new Error('Для цієї плати немає повної прошивки.'); parts.push(mk(fac, 0)); const o1 = P(0, x => x.subtype === 'ota_1'), sp = P(0, x => x.subtype === 'spiffs'); if (ota && o1) parts.push(mk(ota, o1)); if (lfs && sp) parts.push(mk(lfs, sp)); }
    return {parts, chip: CH[j.mcu], ver};
  }
  Object.assign(window.__fl, {fetchList, official, uf2: bd => `${RAW}firmware-${ver}/firmware-${bd}-${ver}.uf2`, ver: () => ver, has: bd => targets.some(t => t.board === bd)});
  async function goMesh() {
    if (!droid('espFlash')) return; const bd = $('#fbd').value, upd = document.querySelector('[name=fmd]:checked').value === 'upd'; localStorage.flBoard = bd;
    note('fpr', 'Читаю опис прошивки…');
    let o; try { o = await official(bd, upd); } catch (e) { return note('fpr', '❌ ' + e.message); }
    if (!confirm(`Прошити «${NICE[bd] || bd}», версія ${ver}?\n\n${upd ? 'Налаштування лишаться.' : 'Усе, що зараз на платі, буде стерто.'}\n\nПеревірте, що модель вибрано точно: прошивка іншої моделі запишеться, але екран чи радіо можуть не працювати.`)) return note('fpr', '');
    run(o.parts, o.chip);
  }
  function goFiles() {
    if (!droid('espFlash')) return; const parts = [];
    for (const [i, f] of fs.entries()) { const t = document.querySelector(`[data-foff="${i}"]`).value.trim(), o = /^0x[0-9a-f]+$/i.test(t) ? parseInt(t, 16) : /^\d+$/.test(t) ? +t : NaN; if (isNaN(o) || o % 4096) return alert(`${f.name}: вкажіть адресу, наприклад 0x10000`); parts.push({name: f.name, off: o, b64: b64(f.u), n: f.u.length}); }
    const s = parts.slice().sort((a, b) => a.off - b.off); for (let i = 1; i < s.length; i++) if (s[i - 1].off + s[i - 1].n > s[i].off) return alert(`Файли накладаються: ${s[i - 1].name} і ${s[i].name}. Якщо є повна прошивка (merged), залиште лише її.`);
    if (!confirm('Записати на плату?\n\n' + s.map(p => `${p.name} → 0x${p.off.toString(16)}`).join('\n'))) return;
    const c = fs.map(f => f.i.chip).filter(x => x >= 0); run(s, c.length ? c[0] : undefined);
  }
  function run(parts, chip) { rlog = []; note('rlog', ''); busy = true; const st = document.getElementById('fst'); if (st) st.style.display = 'block'; Android.espFlash(JSON.stringify({parts, chip})); }
  window.espProg = (p, n) => {
    if (p < 0) { busy = false; note('fpr', ''); const st = document.getElementById('fst'); if (st) st.style.display = 'none'; return; }
    note('fpr', `<div style="font-size:13px">${esc(n)} — ${p}%</div><div style="height:10px;border-radius:5px;background:#22303a;overflow:hidden"><div style="width:${p}%;height:100%;background:#5FD3B4"></div></div>`);
  };
  labX.bindFl = m => {
    const on = (i, f) => { const e = document.getElementById(i); if (e) e.onclick = f; };
    on('fld', loadList); on('fgo', goMesh); on('fgf', goFiles); on('fst', () => Android.espCancel());
    m.querySelectorAll('[data-fdl]').forEach(b => b.onclick = () => { fs.splice(b.dataset.fdl, 1); redo(); });
    $('#ffl').onchange = async e => { for (const f of e.target.files) { if (f.size > 32 << 20) { alert(f.name + ': завеликий файл'); continue; } const u = new Uint8Array(await f.arrayBuffer()), i = look(u); fs.push({name: f.name, u, i, off: i.off}); } redo(); };
  };

  // ---------- монітор порту ----------
  let txt = '', dec = new TextDecoder(), paused = false, baud = +(localStorage.serB || 115200), eol = localStorage.serE ?? '\n', raf = 0;
  const draw = () => { raf = 0; const e = document.getElementById('stx'); if (!e || paused) return; const end = e.scrollHeight - e.scrollTop - e.clientHeight < 60; e.textContent = txt; if (end) e.scrollTop = e.scrollHeight; };
  const put = s => { txt = (txt + s).slice(-60000); if (!raf) raf = requestAnimationFrame(draw); };
  window.termRx = b => { const a = atob(b), u = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) u[i] = a.charCodeAt(i); put(dec.decode(u, {stream: true}).replace(/\x1b\[[0-9;]*m/g, '').replace(/\r\n?/g, m => m === '\r' ? '' : '\n')); };
  window.termState = s => { up = !!s; if (up) dec = new TextDecoder(); put(up ? `— підключено, ${baud} —\n` : '\n— відключено —\n'); const b = document.getElementById('sgo'); if (b) b.textContent = up ? '⏹ Відключити' : '🔌 Підключити'; };
  labX.ser = () => `<p>Показує все, що плата пише через <b>Serial.print</b>, і надсилає їй команди. Швидкість має збігатися з Serial.begin.</p>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><select id="sbd" style="${S}">${[9600, 19200, 38400, 57600, 74880, 115200, 230400, 460800, 921600].map(b => `<option ${b === baud ? 'selected' : ''}>${b}</option>`).join('')}</select><button class="btn pri" id="sgo">${up ? '⏹ Відключити' : '🔌 Підключити'}</button></div>
    <pre id="stx" class="mono" style="background:#05080a;color:#9BE8D2;border-radius:12px;padding:10px;font-size:12px;height:46vh;overflow:auto;white-space:pre-wrap;word-break:break-all;margin:10px 0">${esc(txt)}</pre>
    <div style="display:flex;gap:8px"><input id="sin" placeholder="Команда для плати" autocapitalize="off" autocomplete="off" style="flex:1;min-width:0"><button class="btn pri" id="ssn" style="width:60px">➤</button></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><select id="seo" style="${S}">${[['\n', 'кінець рядка: LF'], ['\r\n', 'кінець рядка: CR+LF'], ['\r', 'кінець рядка: CR'], ['', 'без кінця рядка']].map(([v, n]) => `<option value="${JSON.stringify(v).slice(1, -1)}" ${v === eol ? 'selected' : ''}>${n}</option>`).join('')}</select><button class="btn" id="srs">🔄 Перезапуск плати</button><button class="btn" id="sps">${paused ? '▶ Продовжити' : '⏸ Пауза'}</button><button class="btn" id="scl">🗑 Очистити</button><button class="btn" id="ssv" style="grid-column:1/3">💾 Зберегти журнал</button></div>
    <div class="box mono" id="rlog" style="font-size:13px;white-space:pre-wrap;margin:12px 0">${esc(rlog.join('\n'))}</div>
    <p class="muted">Незрозумілі символи — не та швидкість. На S3 і C3 з рідним USB у Arduino IDE потрібно ввімкнути USB CDC On Boot.</p>`;
  labX.bindSer = () => {
    const sendB = s => { const u = new TextEncoder().encode(s); Android.termSend(b64(u)); };
    $('#sbd').onchange = e => { baud = +e.target.value; localStorage.serB = baud; if (up) { Android.termStop(); setTimeout(() => Android.termStart(baud), 500); } };
    $('#sgo').onclick = () => { if (!droid('termStart')) return; if (up) Android.termStop(); else { rlog = []; note('rlog', ''); Android.termStart(baud); } };
    const go = () => { const t = $('#sin').value; if (!up) return alert('Спершу підключіть плату'); sendB(t + eol); put('> ' + t + '\n'); $('#sin').value = ''; };
    $('#ssn').onclick = go; $('#sin').onkeydown = e => { if (e.key === 'Enter') go(); };
    $('#seo').onchange = e => { eol = JSON.parse('"' + e.target.value + '"'); localStorage.serE = eol; };
    $('#srs').onclick = () => { if (!up) return alert('Спершу підключіть плату'); Android.termReset(); };
    $('#sps').onclick = e => { paused = !paused; e.target.textContent = paused ? '▶ Продовжити' : '⏸ Пауза'; draw(); };
    $('#scl').onclick = () => { txt = ''; paused = false; $('#sps').textContent = '⏸ Пауза'; draw(); };
    $('#ssv').onclick = () => { const n = 'serial_' + new Date().toISOString().slice(0, 16).replace(/[^0-9]/g, '') + '.txt', r = window.Android && Android.saveText ? Android.saveText(n, txt) : ''; if (r) alert(r); else shareTxt(n, txt); };
    const e = $('#stx'); e.scrollTop = e.scrollHeight;
  };
  if (typeof CHANGES === 'object') CHANGES['6.4'] = ['Майстерня → ⚡ Прошити ESP32: Meshtastic або свій .bin просто з телефона через OTG, з перевіркою запису', 'Майстерня → 🖥 Монітор порту: що пише плата, команди, перезапуск, збереження журналу'];
})();
