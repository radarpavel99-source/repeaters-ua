// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Датчики, бузери, кнопки до плат Meshtastic: мальовані схеми під кожну плату й налаштування одним дотиком
(function () {
  const X = window.meshX, {W, rd, g1, patch} = X, L = localStorage, Z = new Uint8Array(0), $$ = id => document.getElementById(id), e9 = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), bytes = t => new TextEncoder().encode(t).length;
  const live = () => X.on() && X.ready && !!X.cfg[1];

  // ---------- плати. Виводи — за variant.h прошивки 2.7.26 і розпіновками виробників ----------
  // l, r — гребінки зверху вниз; sda, scl, out, in, led — напис на платі; g — номер GPIO для прошивки, якщо він не збігається з написом
  const HV = {l: '7 6 5 4 3 2 1 38 39 40 41 42 45 46 37 3V3 3V3 GND', r: '19 20 21 26 48 47 33 34 35 36 0 RST TX RX Ve Ve 5V GND', usb: 'b'};
  const V4 = {...HV, sda: '4', scl: '3', out: '6', in: '47', led: '48', w: ['На V4 датчики підключають до <b>4 і 3</b>, а не до 41 і 42, як на V3: там роз\'єм GPS.', 'Виводи <b>2, 5, 7, 46</b> керують підсилювачем передавача. Нічого до них не підключайте.']};
  const P = {
    'heltec-v3': {...HV, sda: '41', scl: '42', out: '5', in: '6', led: '7', w: ['Беріть живлення саме з <b>3V3</b>. Вивід Ve прошивка вимикає разом з екраном.', 'Вивід <b>1</b> міряє батарею, <b>36</b> і <b>37</b> теж зайняті.']},
    'heltec-v4': V4, 'heltec-v4-tft': V4,
    'heltec-wsl-v3': {l: 'Ve GND 12 RX TX 33 34 35 36 37 38 39 40 41 42 45 46 1 2 3', r: '5V 3V3 GND 47 48 0 26 20 18 21 19 17 14 RST 16 15 7 6 5 4', usb: 't', sda: '41', scl: '42', out: '5', in: '6', led: '7', w: ['Беріть живлення з <b>3V3</b>, а не з Ve: Ve прошивка вмикає й вимикає сама.']},
    'heltec-wireless-tracker': {l: '5V GND 3V3 GND 3V3 GND Ve GND RST 0 1 2 3 19 20 21 26 48 47 33 34 35 36 37', r: '18 17 16 15 7 6 5 4 46 45 44 43 14 13 12 11 10 9 8 42 41 40 39 38', usb: 't', sda: '45', scl: '46', out: '5', in: '6', led: '7', w: ['Виводи <b>45 і 46</b> плата перевіряє під час увімкнення. Якщо з датчиком вона не стартує або не прошивається, від\'єднайте SDA і SCL, а після запуску підключіть знову.', 'На старій версії V1.0 ці виводи керують екраном: датчики туди не підключайте. Потрібна V1.1.']},
    tbeam: {l: 'VP VN RST 15 35 32 33 25 14 13 2 GND 5V', r: 'TX RX 23 4 0 GND 3V3 GND 22 21 3.3V LoRa2 LoRa1', usb: '', sda: '21', scl: '22', out: '13', in: '14', led: '25', w: ['До 21 і 22 вже під\'єднано екран і мікросхему живлення. Це нормально: датчики додають паралельно.']},
    'tbeam-s3-core': {l: 'VBAT VBUS GND VSYS GND BLDO2 DC4 GND DC5 DC1 RST RXD TXD', r: 'SDA SCL GND ALDO2 46 45 39 38 2 3 6 21 48', usb: '', v: 'DC1', sda: 'SDA', scl: 'SCL', out: '38', in: '39', led: '21', w: ['Датчик <b>BME280 на цій платі вже є</b>: достатньо ввімкнути його кнопкою нижче.', '<b>DC1</b> — це 3.3 В. Не переплутайте з VBAT, VBUS і VSYS: там більша напруга.']},
    'tlora-v2-1-1_6': {l: 'VP VN RST 34 35 14 12 13 15 2 0 4 25', r: '21 TX RX 22 23 19 LoRa2 LoRa1 26 GND 3.3V GND 5V', usb: 'b', v: '3.3V', sda: '21', scl: '22', out: '4', in: '14', led: '13', w: ['Виводи <b>13 і 14</b> з\'єднані з гніздом картки пам\'яті: картку вийміть.', 'Вивід <b>12</b> не чіпайте: з ним плата може не запуститися.']},
    'seeed-xiao-s3': {l: 'D0 D1 D2 D3 D4 D5 D6', r: '5V GND 3V3 D10 D9 D8 D7', usb: 't', sda: 'D4', scl: 'D5', out: 'D1', in: 'D3', led: 'D2', g: {D1: 2, D2: 3, D3: 4, D4: 5, D5: 6}, w: ['Схема для набору, де радіо Wio-SX1262 пристебнуте знизу широким роз\'ємом. Якщо радіо надіте на гребінки, ці виводи зайняті ним.']},
    'heltec-mesh-node-t114': {l: 'Ve GND 0.08 0.07 1.12 1.14 0.05 1.15 1.13 0.31 0.29 0.30 0.28', r: '5V GND 3V3 GND 0.13 0.16 RST 1.01 SWD SWC SWO 0.09 0.10', usb: 't', back: 1, sda: '0.16', scl: '0.13', out: '0.29', in: '0.31', led: '0.30', g: {'0.29': 29, '0.31': 31, '0.30': 30, '0.16': 16, '0.13': 13}, nrf: 1, w: ['Плату показано <b>ззаду</b>, де підписано контакти.']},
    rak4631: {l: '3V3 GND SDA SCL', r: 'RX1 TX1 AIN1 GND', usb: '', sch: 1, sda: 'SDA', scl: 'SCL', out: 'RX1', in: 'AIN1', led: 'TX1', g: {RX1: 15, TX1: 16, AIN1: 31, SDA: 13, SCL: 14}, nrf: 1, w: ['На малюнку <b>лише назви</b>: на базових платах контакти розташовано по-різному, шукайте напис.', 'Без паяння: модулі RAK вставляють у гнізда. Датчик RAK1901 чи RAK1906 — у гніздо для датчиків, бузер RAK18001 — у будь-яке, крім D.']},
    'tlora-t3s3-v1': {l: 'GND 3V3 SDA SCL', r: '', usb: '', sch: 1, qw: 1, sda: 'SDA', scl: 'SCL', g: {SDA: 43, SCL: 44}, w: ['Малюнок роз\'єму <b>QWIIC</b>: у нього вставляють готовий чотирижильний кабель, паяти не треба. Порядок жил звірте з написами. SDA — це контакт 43, SCL — 44.', 'Внутрішні виводи датчиків (18 і 17) на плату не виведено.']}
  };
  const NO = {
    'tlora-t3s3-epaper': 'Для версії з паперовим екраном виводи датчиків я не зміг підтвердити за кодом і документацією. Щоб нічого не спалити, схеми не показую.',
    't-deck': 'У T-Deck є власний динамік, тож бузер не потрібен. Бічний роз\'єм Grove (43 і 44) прошивка віддає GPS, а не датчикам, тому просто під\'єднати туди датчик не вийде.',
    't-echo': 'T-Echo має закритий корпус. Датчик температури й тиску BME280 у частини моделей уже всередині: його досить увімкнути кнопкою нижче.',
    'heltec-mesh-node-t096': 'Розпіновку T096 я не зміг підтвердити. Щоб нічого не спалити, схеми не показую.',
    'heltec-mesh-pocket-5000': 'Mesh Pocket — готовий павербанк у корпусі, контактів для датчиків назовні в нього немає.',
    other: 'Для невідомої плати шукайте на ній написи SDA, SCL, 3V3 і GND. Датчики підключають однаково: 3V3 до 3V3, GND до GND, SDA до SDA, SCL до SCL.'
  };

  // ---------- що підключаємо ----------
  const I2 = [['BME280', 'температура, вологість, тиск', '0x76', 'Найкращий вибір для початку. Дешевший BMP280 — без вологості.'], ['SHT31', 'температура, вологість', '0x44', 'Точніший за BME280 щодо вологості.'], ['AHT20', 'температура, вологість', '0x38', 'Дешевий.'], ['BH1750', 'освітленість', '0x23', 'Показує люкси.'], ['VEML7700', 'освітленість', '0x10', 'Краще бачить дуже слабке світло.'], ['INA219', 'напруга і струм', '0x40', 'Для сонячної панелі чи акумулятора до 26 В. Вмикають у розрив плюса: джерело → VIN+, навантаження ← VIN−.'], ['SCD41', 'вуглекислий газ CO₂', '0x62', 'Показує, коли час провітрити. Під час вимірювання бере до 200 мА.'], ['RadSens', 'радіаційний фон', '0x66', 'Дозиметр із трубкою. На платі є висока напруга: не торкайтеся під час роботи.'], ['MLX90614', 'температура на відстані', '0x5A', 'Безконтактний термометр.']];
  const K = {
    i2c: ['🌡', 'Датчики температури, світла, струму…'], buz: ['🔔', 'Бузер (пищалка)'], led: ['💡', 'Світлодіод'], vib: ['📳', 'Вібромотор'], rel: ['🔀', 'Реле, сирена'],
    door: ['🚪', 'Датчик дверей (геркон)'], pir: ['🚶', 'Датчик руху'], btn: ['🆘', 'Тривожна кнопка'], wat: ['💧', 'Датчик протікання']
  };
  const IN = {door: ['Двері', 3, 1], pir: ['Рух', 3, 0], btn: ['Кнопка', 2, 1], wat: ['Вода', 2, 0]}; // назва, тип: 3 — коли з'явилась напруга, 2 — коли зникла; внутрішня підтяжка
  let kind = K[L.wrK] ? L.wrK : 'i2c', sen = I2.some(s => s[0] === L.wrS) ? L.wrS : 'BME280', act = L.wrB === 'p' ? 'p' : 'a';
  const bd = () => L.mfBoard || '', sig = p => IN[kind] ? p.in : kind === 'led' || kind === 'rel' ? p.led : p.out, gp = (p, n) => p.g && p.g[n] !== undefined ? p.g[n] : +n;

  // ---------- малюнок 1: плата, гребінки, проводи ----------
  const C = {v: '#ff6b5e', g: '#b9c6cc', a: '#5FD3B4', c: '#F2C15A', s: '#7ab8ff'}, T = (x, y, t, o = '') => `<text x="${x}" y="${y}" ${o}>${e9(t)}</text>`;
  /** Кінці: [вивід плати, напис на модулі, колір]. */
  const ends = p => kind === 'i2c' ? [[p.v || '3V3', 'VCC', 'v'], ['GND', 'GND', 'g'], [p.sda, 'SDA', 'a'], [p.scl, 'SCL', 'c']] : ['led', 'door', 'btn'].includes(kind) ? [[sig(p), kind === 'led' ? '+' : '1', 's'], ['GND', kind === 'led' ? '−' : '2', 'g']] : [[p.v || '3V3', 'VCC', 'v'], ['GND', 'GND', 'g'], [sig(p), {pir: 'OUT', wat: 'DO'}[kind] || 'IN', 's']];
  const ART = {
    i2c: (x, y) => `<rect x="${x - 22}" y="${y}" width="44" height="30" rx="4" fill="#7a3fa0"/><rect x="${x - 7}" y="${y + 8}" width="14" height="14" rx="2" fill="#d7dde0"/><circle cx="${x - 3}" cy="${y + 12}" r="1.6" fill="#333"/>`,
    buz: (x, y) => `<circle cx="${x}" cy="${y + 15}" r="16" fill="#1d1d1f" stroke="#555"/><circle cx="${x}" cy="${y + 15}" r="4" fill="#000" stroke="#777"/>`,
    led: (x, y) => `<path d="M${x - 9} ${y + 24}V${y + 10}a9 9 0 0 1 18 0v14z" fill="#ff5a4e"/><rect x="${x - 11}" y="${y + 23}" width="22" height="5" fill="#d8463b"/>`,
    vib: (x, y) => `<rect x="${x - 22}" y="${y + 6}" width="34" height="18" rx="8" fill="#a9b4ba"/><rect x="${x + 12}" y="${y + 13}" width="6" height="4" fill="#777"/><path d="M${x + 18} ${y + 5}a10 10 0 0 1 0 20z" fill="#c9a24a"/>`,
    rel: (x, y) => `<rect x="${x - 24}" y="${y}" width="48" height="30" rx="3" fill="#2667b0"/>${T(x, y + 19, 'РЕЛЕ', 'text-anchor="middle" font-size="11" fill="#fff"')}`,
    door: (x, y) => `<rect x="${x - 30}" y="${y + 6}" width="26" height="16" rx="3" fill="#e9eef0"/><rect x="${x + 6}" y="${y + 6}" width="26" height="16" rx="3" fill="#e9eef0"/>${T(x + 19, y + 18, 'N S', 'text-anchor="middle" font-size="9" fill="#333"')}`,
    pir: (x, y) => `<rect x="${x - 18}" y="${y + 18}" width="36" height="12" rx="2" fill="#2f7d4f"/><path d="M${x - 15} ${y + 18}a15 15 0 0 1 30 0z" fill="#eef3f4"/>`,
    btn: (x, y) => `<rect x="${x - 15}" y="${y}" width="30" height="30" rx="4" fill="#33424a"/><circle cx="${x}" cy="${y + 15}" r="10" fill="#e0453a"/>`,
    wat: (x, y) => `<rect x="${x - 24}" y="${y}" width="48" height="30" rx="3" fill="#2f7d4f"/>${[-18, -10, -2, 6, 14].map(d => `<rect x="${x + d}" y="${y + 4}" width="4" height="22" fill="#e0c070"/>`).join('')}`
  };
  const art = (x, y) => ART[kind](x, y);
  function board(p, name) {
    const l = p.l.split(' '), r = p.r ? p.r.split(' ') : [], n = Math.max(l.length, r.length), S = 17, y0 = p.usb === 't' ? 44 : 34, h = n * S + 20, W0 = 380, LX = 116, RX = r.length ? 264 : 264, py = i => y0 + 18 + i * S, bot = y0 + h, used = {}, w = [];
    for (const [pin, lab, c] of ends(p)) { // найближчий до сигналу однойменний контакт; 3V3 і GND бувають кілька разів
      const q = []; l.forEach((x, i) => x === pin && q.push(['l', i])); r.forEach((x, i) => x === pin && q.push(['r', i])); const f = q.sort((a, b) => b[1] - a[1])[0]; if (!f) throw new Error('немає ' + pin); used[f.join()] = c; w.push({s: f[0], i: f[1], lab, c});
    }
    const A = w.filter(q => q.s === 'l').sort((a, b) => a.i - b.i), D = w.filter(q => q.s === 'r').sort((a, b) => b.i - a.i), all = [...A, ...D], gap = 52, x0 = W0 / 2 - (all.length - 1) * gap / 2, my = bot + 24 + Math.max(A.length, D.length) * 10; let g = '';
    // верхній контакт іде зовнішньою доріжкою, тому проводи не перетинаються
    A.forEach((q, k) => { const y = py(q.i), x = LX - 18 - (A.length - k) * 9, yy = my - 12 - k * 10, tx = x0 + k * gap; g += `<path d="M${LX} ${y}H${x}V${yy}H${tx}V${my + 8}" stroke="${C[q.c]}"/>`; });
    D.forEach((q, k) => { const y = py(q.i), j = D.length - 1 - k, x = RX + 18 + (k + 1) * 9, yy = my - 12 - j * 10, tx = x0 + (A.length + k) * gap; g += `<path d="M${RX} ${y}H${x}V${yy}H${tx}V${my + 8}" stroke="${C[q.c]}"/>`; });
    const pin = (s, t, i) => { const c = used[[s, i].join()], x = s === 'l' ? LX : RX, y = py(i), a = s === 'l' ? 'start' : 'end', tx = s === 'l' ? x + 10 : x - 10; return `<circle cx="${x}" cy="${y}" r="${c ? 5.5 : 3.6}" fill="${c ? C[c] : '#c9a24a'}"${c ? ' stroke="#fff" stroke-width="1.5"' : ''}/>${c ? `<rect x="${s === 'l' ? tx - 3 : tx - t.length * 8 - 5}" y="${y - 7.5}" width="${t.length * 8 + 8}" height="15" rx="4" fill="${C[c]}"/>` : ''}${T(tx + (c ? s === 'l' ? 1 : -1 : 0), y + 4, t, `text-anchor="${a}" font-size="${c ? 12 : 10.5}" fill="${c ? '#0E1417' : '#7d9099'}" font-weight="${c ? 700 : 400}"`)}`; };
    const usb = p.usb === 't' ? `<rect x="172" y="${y0 - 7}" width="36" height="17" rx="3" fill="#aeb9bf"/>${T(190, y0 + 5, 'USB', 'text-anchor="middle" font-size="9" fill="#333"')}` : p.usb === 'b' ? `<rect x="172" y="${bot - 10}" width="36" height="17" rx="3" fill="#aeb9bf"/>${T(190, bot + 2, 'USB', 'text-anchor="middle" font-size="9" fill="#333"')}` : '';
    const H = my + 88, x1 = x0 - 30, x2 = x0 + (all.length - 1) * gap + 30, mid = y0 + h / 2, nm = {i2c: sen, led: 'Світлодіод і резистор 330 Ом', vib: 'Вібромотор через транзистор'}[kind] || K[kind][1];
    return `<svg class="wrs" viewBox="0 0 ${W0} ${H}" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif" style="background:#10181C;border-radius:12px;display:block">${T(W0 / 2, 18, name + (p.back ? ' (вигляд ззаду)' : p.sch ? p.qw ? ' — роз\'єм QWIIC' : ' — контакти базової плати' : ''), 'text-anchor="middle" font-size="13" font-weight="700" fill="#E6EEF0"')}
      <rect x="${LX - 10}" y="${y0}" width="${RX - LX + 20}" height="${h}" rx="9" fill="#1b3a4a" stroke="#2f5b70"/>${usb}${n > 8 ? `<rect x="168" y="${mid - 34}" width="44" height="68" rx="4" fill="#0d2029" stroke="#2f5b70"/>${T(190, mid + 4, 'LoRa', 'text-anchor="middle" font-size="11" fill="#5b7885"')}` : ''}
      <g fill="none" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${g}</g>${l.map((t, i) => pin('l', t, i)).join('')}${r.map((t, i) => pin('r', t, i)).join('')}
      <rect x="${Math.min(x1, 100)}" y="${my + 2}" width="${Math.max(x2, 280) - Math.min(x1, 100)}" height="80" rx="8" fill="#22313A" stroke="#40545f"/>${all.map((q, k) => `<circle cx="${x0 + k * gap}" cy="${my + 9}" r="4.5" fill="${C[q.c]}" stroke="#fff"/>${T(x0 + k * gap, my + 27, q.lab, `text-anchor="middle" font-size="11.5" font-weight="700" fill="${C[q.c]}"`)}`).join('')}
      ${art(Math.min(x1, 100) + 42, my + 40)}${wrap(nm, Math.min(x1, 100) + 80, my + 53, Math.max(x2, 280) - Math.min(x1, 100) - 86)}</svg>`;
  }
  const wrap = (t, x, y, w) => { const o = ['']; for (const q of t.split(' ')) if ((o[o.length - 1] + ' ' + q).length * 6.6 > w && o[o.length - 1]) o.push(q); else o[o.length - 1] = (o[o.length - 1] + ' ' + q).trim(); return o.slice(0, 2).map((s, i) => T(x, y + i * 15, s, 'font-size="12.5" fill="#E6EEF0"')).join(''); };

  // ---------- малюнок 2: як з'єднати деталі ----------
  const line = (d, c) => `<path d="${d}" stroke="${C[c]}" fill="none" stroke-width="2.6"/>`, box = (x, y, w, h, t, f = '#22313A') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${f}" stroke="#8aa0aa"/>${T(x + w / 2, y + h / 2 + 4, t, 'text-anchor="middle" font-size="11" fill="#E6EEF0"')}`, tag = (x, y, t, c, a = 'start') => T(x, y, t, `text-anchor="${a}" font-size="12" font-weight="700" fill="${C[c]}"`), nt = (x, y, t, a = 'start') => T(x, y, t, `text-anchor="${a}" font-size="11" fill="#9fb0b8"`);
  const wrapS = (h, s) => `<svg class="wrs" viewBox="0 0 380 ${h}" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif" style="background:#10181C;border-radius:12px;display:block">${s}</svg>`;
  function parts(p) {
    const s = sig(p), v = p.v || '3V3';
    if (kind === 'i2c') return wrapS(190, [[v, 'v'], ['GND', 'g'], [p.sda + (p.sda === 'SDA' ? '' : ' SDA'), 'a'], [p.scl + (p.scl === 'SCL' ? '' : ' SCL'), 'c']].map(([t, c], i) => { const y = 28 + i * 20; return tag(8, y + 4, t, c) + line(`M76 ${y}H${270 + i * 16}`, c) + [150, 270].map(x => line(`M${x + i * 16} ${y}V118`, c) + `<circle cx="${x + i * 16}" cy="${y}" r="3.5" fill="${C[c]}"/>`).join(''); }).join('') + box(138, 118, 72, 34, 'BME280', '#7a3fa0') + box(258, 118, 72, 34, 'BH1750', '#2667b0') + nt(190, 176, 'Кілька датчиків — на ті самі чотири проводи', 'middle'));
    if (kind === 'led') return wrapS(120, tag(8, 54, s, 's') + line('M44 50H110', 's') + box(110, 38, 70, 24, '330 Ом') + line('M180 50H222', 's') + `<path d="M222 36v28l24-14z" fill="#ff5a4e"/><path d="M246 36v28" stroke="#fff" stroke-width="3"/>` + line('M246 50H330', 'g') + tag(336, 54, 'GND', 'g') + nt(214, 88, 'довга ніжка +', 'middle') + nt(290, 34, 'коротка −', 'middle') + nt(8, 110, 'Без резистора світлодіод або вивід плати згорить.'));
    if (kind === 'door' || kind === 'btn') return wrapS(120, tag(8, 54, s, 's') + line('M50 50H140', 's') + (kind === 'door' ? box(140, 38, 90, 24, 'геркон') + `<rect x="150" y="72" width="70" height="16" rx="3" fill="#e9eef0"/>${T(185, 84, 'магніт', 'text-anchor="middle" font-size="11" fill="#333"')}` : `<circle cx="152" cy="50" r="4" fill="#fff"/><circle cx="218" cy="50" r="4" fill="#fff"/><path d="M152 34H218M185 34V22" stroke="#fff" stroke-width="3"/>`) + line('M230 50H320', 'g') + tag(328, 54, 'GND', 'g') + (kind === 'btn' ? line('M140 50H148M222 50H230', 'g') : '') + nt(8, 110, kind === 'door' ? 'Геркон — на рамі, магніт — на дверях, проміжок до 1 см.' : 'Байдуже, який контакт кнопки куди.'));
    if (kind === 'buz' || kind === 'vib') return wrapS(260, tag(196, 20, v, 'v') + line('M210 26V54', 'v') + (kind === 'buz' ? `<circle cx="210" cy="76" r="22" fill="#1d1d1f" stroke="#8aa0aa"/>${T(210, 80, 'бузер', 'text-anchor="middle" font-size="10" fill="#E6EEF0"')}` : `<circle cx="210" cy="76" r="22" fill="#33424a" stroke="#8aa0aa"/>${T(210, 80, 'мотор', 'text-anchor="middle" font-size="10" fill="#E6EEF0"')}` + line('M210 40H270V64', 'v') + line('M270 88V112H210', 'g') + '<path d="M258 88h24l-12-20z" fill="#d7dde0"/><path d="M258 67h24" stroke="#fff" stroke-width="3"/>' + nt(290, 74, 'діод 1N4148') + nt(290, 90, 'смужка до ' + v)) + T(184, 58, '+', 'text-anchor="end" font-size="15" fill="#ff6b5e"') + T(184, 106, '−', 'text-anchor="end" font-size="15" fill="#b9c6cc"')
      + line('M210 98V138', 'g') + '<circle cx="204" cy="156" r="24" fill="#22313A" stroke="#8aa0aa"/><path d="M194 142v28" stroke="#fff" stroke-width="3.5"/><path d="M194 150L210 138M194 162L210 174" stroke="#fff" stroke-width="2.4"/><path d="M210 174l-9-2 5-6z" fill="#fff"/>' + tag(8, 160, s, 's') + line('M50 156H76', 's') + box(76, 144, 58, 24, '1 кОм') + line('M134 156H194', 's') + line('M210 174V214', 'g') + tag(196, 232, 'GND', 'g') + nt(236, 150, 'транзистор 2N2222') + nt(236, 166, 'або S8050 (NPN)') + nt(150, 146, 'B') + nt(216, 132, 'C') + nt(216, 196, 'E') + nt(8, 252, 'Порядок ніжок B, C, E звірте з описом саме вашого транзистора.'));
    return '';
  }

  // ---------- тексти ----------
  const HOW = {
    i2c: () => { const s = I2.find(x => x[0] === sen); return `<b>${s[0]}</b>: ${s[1]}. ${s[3]} Адреса ${s[2]}, прошивка знаходить датчик сама.`; },
    buz: () => 'Пищить, коли приходить повідомлення. <b>Активний</b> бузер сам пищить від напруги, <b>пасивний</b> грає мелодію. Готовий модуль на три контакти (VCC, GND, IN) підключайте просто, як на першому малюнку. Окрему пищалку на дві ніжки — через транзистор, як на другому. Модуль із написом «low level trigger» не беріть: він пищатиме весь час.',
    led: () => 'Блимає, коли приходить повідомлення.', vib: () => 'Вібрує, коли приходить повідомлення. Мотор бере більше струму, ніж може дати вивід, тому потрібен транзистор.',
    rel: () => 'Реле вмикається на 5 секунд, коли приходить повідомлення: сирена, лампа, замок. Потрібен модуль на <b>3.3 В</b>, що вмикається <b>високим рівнем</b> (high level trigger). Через контакти COM і NO пропускають живлення сирени. <b>220 В небезпечні для життя</b>: краще керуйте лише пристроями на 12 В.',
    door: () => 'Коли двері відчиняться, плата сама надішле повідомлення у вашу закриту групу.', pir: () => 'Беріть <b>AM312</b>: він працює від 3.3 В. Великий HC-SR501 потребує 5 В. Після ввімкнення дайте датчику хвилину «прокинутися».',
    btn: () => 'Натиснули — і всі ваші плати отримали сигнал. Телефон для цього не потрібен.', wat: () => 'Модуль із пластинкою-гребінкою: коли на неї потрапить вода, плата попередить. Синім гвинтиком на модулі налаштуйте чутливість.'
  };

  // ---------- налаштування плати ----------
  const mod = k => X.mod[k] || Z, m1 = (k, n) => g1(rd(mod(k)), n) || 0;
  function plan(p, name) {
    const s = gp(p, sig(p)), M = (k, ch) => [35, W().b(k, patch(mod(k), ch)).out()], dev = v => [34, W().b(1, patch(X.cfg[1], {5: v})).out()];
    if (kind === 'i2c') return [M(6, {3: 1})];
    if (IN[kind]) return [M(12, {1: 1, 2: 45, 3: null, 4: 1, 5: name, 6: s, 7: IN[kind][1], 8: IN[kind][2] || null})];
    if (kind === 'buz') return act === 'p' ? [M(3, {1: 1, 7: 1, 9: s, 11: 1}), dev(s)] : [M(3, {1: 1, 2: 500, 7: null, 9: s, 11: 1, 14: null}), dev(null)];
    if (kind === 'vib') return [M(3, {1: 1, 2: 500, 8: s, 10: 1, 14: null})];
    return [M(3, {1: 1, 2: kind === 'rel' ? 5000 : 1000, 3: s, 4: 1, 5: 1, 14: null})];
  }
  const isOn = p => { if (kind === 'i2c') return !!m1(6, 3); if (!p) return false; const s = gp(p, sig(p)); return IN[kind] ? !!m1(12, 1) && m1(12, 6) === s : !!m1(3, 1) && m1(3, kind === 'buz' ? 9 : kind === 'vib' ? 8 : 3) === s; };
  const off = () => kind === 'i2c' ? [[35, W().b(6, patch(mod(6), {3: null})).out()]] : IN[kind] ? [[35, W().b(12, patch(mod(12), {1: null})).out()]] : kind === 'buz' ? [[35, W().b(3, patch(mod(3), {9: null, 11: null, 7: null})).out()], [34, W().b(1, patch(X.cfg[1], {5: null})).out()]] : [[35, W().b(3, patch(mod(3), kind === 'vib' ? {8: null, 10: null} : {3: null, 5: null})).out()]];

  /** Пам'ятаємо щойно записане одразу: наступний запис не зітре попередній, поки плата перезапускається. */
  const put = (l, note) => { X.apply(l, note); for (const [n, v] of l) { const c = rd(v), o = n === 35 ? X.mod : X.cfg; for (const k in c) o[k] = g1(c, k).slice(); } };

  // ---------- сторінка ----------
  let pics = [];
  X.renderWr = m => {
    const p = P[bd()], inf = {tbeam: 'LILYGO T-Beam'}, sel = $$('lsb'), name = inf[bd()] || (window.__wrName ? __wrName(bd()) : bd()), can = p && (kind === 'i2c' || p.out); pics = [];
    let h = `<div class="form" style="padding-top:0"><h3 style="margin:12px 0 4px">🔧 Датчики, бузери, кнопки</h3>`;
    if (!bd()) h += '<p>Спершу виберіть вище свою плату: у кожної виводи різні.</p>';
    else {
      if (!p) h += `<div class="warn">${NO[bd()] || NO.other}</div>`;
      if (p || bd() === 't-echo') h += p ? `<div class="chips" style="flex-wrap:wrap;gap:8px;padding:0">${Object.entries(K).map(([k, v]) => `<button class="chip${k === kind ? ' on' : ''}" data-wk="${k}">${v[0]} ${v[1]}</button>`).join('')}</div>` : '';
      if (p && kind === 'i2c') h += `<label>Який датчик</label><select id="wrsen">${I2.map(s => `<option value="${s[0]}" ${s[0] === sen ? 'selected' : ''}>${s[0]} — ${s[1]}</option>`).join('')}</select>`;
      if (p && kind === 'buz') h += `<label>Який бузер</label><select id="wract"><option value="a" ${act === 'a' ? 'selected' : ''}>Активний: просто пищить</option><option value="p" ${act === 'p' ? 'selected' : ''}>Пасивний: грає мелодію</option></select>`;
      if (p) h += `<p>${HOW[kind]()}</p>`;
      if (can) {
        pics.push([name + ': ' + (kind === 'i2c' ? sen : K[kind][1]), board(p, name)]); const b = parts(p); if (b) pics.push([kind === 'i2c' ? 'Кілька датчиків разом' : 'Як з\'єднати деталі', b]);
        h += `<div class="warn" style="margin:8px 0"><b>Спершу від'єднайте USB і батарею.</b> Перевірте двічі, що 3.3 В не потрапили на GND.</div>` + pics.map(([t, s], i) => `<b style="display:block;margin:12px 0 6px">${i + 1}. ${i ? t : 'Куди який провід'}</b><div data-wz="${i}" role="button" aria-label="Збільшити">${s}</div>`).join('') + '<div class="muted" style="font-size:13px;margin-top:4px">Натисніть на малюнок, щоб збільшити.</div>';
        h += `<table style="width:100%;border-collapse:collapse;font-size:15px;margin:10px 0">${ends(p).map(([a, b, c]) => `<tr style="border-top:1px solid #2A3A40"><td style="padding:7px 0"><span style="color:${C[c]}">●</span> На платі <b>${a}</b></td><td style="text-align:right">на деталі <b>${b === '1' || b === '2' ? 'контакт ' + b : b}</b></td></tr>`).join('')}</table>`;
        h += `<ul style="padding-left:20px;margin:8px 0">${p.w.map(w => `<li>${w}</li>`).join('')}${p.nrf && IN[kind] === undefined && kind !== 'i2c' ? '<li>Виводи цієї плати слабкі: пищалку й мотор тільки через транзистор.</li>' : ''}<li>На платах різних випусків контакти можуть стояти інакше. Головне — <b>напис біля контакту</b>.</li></ul>`;
        h += '<button class="btn" id="wrp">🖼 Зберегти малюнок</button>';
      } else if (p) h += '<div class="warn">На цій платі вільні виводи для бузерів, кнопок і реле я не зміг підтвердити за документацією. Датчики на QWIIC підключати можна.</div>';
      if (can || bd() === 't-echo') {
        if (!p) kind = 'i2c'; const o = live() && isOn(p); h += `<h3>⚙ Увімкнути в прошивці</h3>`;
        if (!live()) h += '<p class="muted">Підключіть плату, і тут з\'явиться кнопка, яка все налаштує сама.</p>';
        else {
          h += o ? '<p>✅ На підключеній платі це вже ввімкнено.</p>' : '';
          if (IN[kind]) h += `<label>Як назвати датчик у повідомленні</label><input id="wrn" maxlength="19" value="${e9(o && IN[kind] ? X.str(g1(rd(mod(12)), 5)) || IN[kind][0] : L['wrN_' + kind] || IN[kind][0])}">`;
          h += `<button class="btn pri" id="wrg">${o ? '🔁 Записати ще раз' : '⚙ Налаштувати підключену плату'}</button>${o ? '<button class="btn" id="wro" style="margin-top:8px">⏹ Вимкнути</button>' : ''}<div class="muted" style="font-size:13px;margin-top:6px">Плата перезапуститься. ${kind === 'i2c' ? 'Покази підуть у вашу закриту групу й на картку вузла. Місце не передається.' : IN[kind] ? 'Плата стежить лише за одним таким датчиком. Повідомлення прийдуть на інші ваші плати й телефони, а на телефон самої плати з датчиком — ні. Повтори — не частіше ніж раз на 45 секунд.' : 'Щоб перевірити, надішліть цій платі повідомлення з іншої.'}</div>`;
        }
      }
    }
    m.insertAdjacentHTML('beforeend', h + '</div>'); const on1 = (i, f) => { const e = $$(i); if (e) e.onclick = f; }, again = () => { const y = scrollY; render(); scrollTo(0, y); };
    m.querySelectorAll('[data-wk]').forEach(b => b.onclick = () => { kind = L.wrK = b.dataset.wk; again(); }); if ($$('wrsen')) $$('wrsen').onchange = e => { sen = L.wrS = e.target.value; again(); }; if ($$('wract')) $$('wract').onchange = e => { act = L.wrB = e.target.value; again(); };
    m.querySelectorAll('[data-wz]').forEach(d => d.onclick = () => labZoom(pics[+d.dataset.wz][1]));
    on1('wrp', async () => { try { for (const [t, s] of pics.slice(0, 1)) Android.shareFile('pidkliuchennia-' + bd() + '-' + kind + '.png', await labPng(s, t)); } catch (e) { alert('Не вдалося зберегти: ' + e.message); } });
    on1('wrg', () => {
      if (!live()) return alert('Плата відключилася. Підключіть її й спробуйте ще раз.'); let n = ''; if (IN[kind]) { n = $$('wrn').value.trim(); if (!n) return alert('Напишіть назву датчика.'); if (bytes(n) > 19) return alert('Назва задовга: до 9 українських або 19 латинських літер.'); L['wrN_' + kind] = n; if (!X.isClosed(0)) return alert('Спершу зробіть закриту групу: вкладка «🚀 Старт». У відкритий канал плата таких повідомлень не надсилає.'); }
      const pr = P[bd()]; if (!confirm(`Налаштувати підключену плату «${X.nm(X.my())}»?\n\nСхема для: ${name}. ${pr && kind !== 'i2c' ? 'Вивід ' + sig(pr) + '. ' : ''}Якщо під'єднано іншу модель, натисніть «Скасувати».`)) return;
      put(plan(pr, n), '✓ Надіслано на плату: ' + (kind === 'i2c' ? 'датчики ввімкнено, покази з\'являться за кілька хвилин.' : K[kind][1] + '.'));
    });
    on1('wro', () => { if (live() && confirm('Вимкнути це на підключеній платі?')) put(off(), '⏹ Вимкнено.'); });
  };
  /** «Двері detected» з прошивки → зрозумілий текст. */
  X.senMsg = t => { t = t.replace(/\x07/g, '').trim(); let q; return (q = t.match(/^(.*) detected$/)) ? `🚨 ${q[1] || 'Датчик'}: спрацював датчик` : (q = t.match(/^(.*) state: ([01])$/)) ? `ℹ ${q[1] || 'Датчик'}: ${q[2] === '1' ? 'спрацював' : 'спокійно'}` : '🚨 ' + t; };
  window.__wr = {P, NO, K, I2, board, set: (k, s) => { kind = k; if (s) sen = s; }, plan, parts};
  if (typeof CHANGES === 'object') CHANGES['10.9.3'] = ['LoRa → Meshtastic → 🔧 Датчики: малюнки, куди підключити датчик температури, бузер, світлодіод, вібромотор, реле, геркон, датчик руху, кнопку чи датчик води. Для кожної плати свої виводи', 'Там само кнопка, яка вмикає це в прошивці', 'Датчик дверей, руху, води чи тривожна кнопка на одній платі надсилає сигнал на інші: повідомлення видно в чаті й у сповіщенні'];
})();
