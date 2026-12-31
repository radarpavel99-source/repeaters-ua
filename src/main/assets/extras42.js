// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Проєкт «Поворотка на ESP32»: схема, механіка, скетч (той самий, що tools/rot32/rot32.ino, його збирає GitHub)
(function () {
  const T = (x, y, s, o = '') => `<text x="${x}" y="${y}" font-size="14" ${o}>${s}</text>`, box = (x, y, w, h, c, t) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${c}" stroke="#333"/>` + T(x + w / 2, y + 22, t, 'text-anchor="middle" font-weight="700" font-size="16"'), wr = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.6"/>`, svg = (w, h, s) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="sans-serif" fill="#111"><rect width="${w}" height="${h}" fill="#fff"/>${s}</svg>`;
  function wires() {
    let s = box(40, 150, 170, 290, '#DCEBFA', 'ESP32 DevKit') + box(400, 150, 190, 290, '#F9E3DC', 'A4988') + box(690, 190, 130, 130, '#E6E8EA', 'NEMA17') + box(40, 20, 170, 70, '#FFF3BF', '12 В, 2 А') + box(400, 20, 190, 70, '#E3F5E1', 'Понижувач 12→5 В') + box(40, 480, 170, 60, '#EDE7F6', 'Кінцевий вимикач');
    const L = [['IO26', 'STEP', 200, '#1F6FD1'], ['IO27', 'DIR', 230, '#2B8A3E'], ['IO25', 'ENABLE', 260, '#E67700'], ['3V3', 'VDD, MS1, MS2, MS3', 300, '#C92A2A'], ['GND', 'GND (обидва)', 340, '#111']]; for (const [a, b, y, c] of L) s += T(200, y + 5, a, 'text-anchor="end"') + T(410, y + 5, b) + wr(`M210 ${y}H400`, c); s += T(410, 375, 'RESET + SLEEP') + T(410, 393, 'з\'єднати між собою', 'font-size="12"') + T(410, 425, 'VMOT') + T(200, 405, 'VIN (5V)', 'text-anchor="end"') + T(200, 430, 'IO33', 'text-anchor="end"');
    ['1A', '1B', '2A', '2B'].forEach((n, i) => s += T(580, 215 + i * 26, n, 'text-anchor="end"') + wr(`M590 ${210 + i * 26}H690`, ['#C92A2A', '#1F6FD1', '#2B8A3E', '#111'][i])); s += T(700, 240, 'котушка A', 'font-size="12"') + T(700, 292, 'котушка B', 'font-size="12"');
    s += wr('M210 45H400', '#C92A2A') + wr('M210 70H400', '#111') + T(300, 38, '+12 В', 'text-anchor="middle"') + T(300, 88, 'GND', 'text-anchor="middle"') + wr('M300 45V120H640V420H590', '#C92A2A') + wr('M400 82H380V128H20V400H40', '#D6336C') + T(150, 122, '+5 В на VIN', 'fill="#D6336C"') + wr('M340 70V340', '#111') + wr('M210 425H240V500H210', '#7048E8') + wr('M210 520H340V340', '#111') + `<g stroke="#111" stroke-width="2.6"><path d="M640 445V420M640 455V480M625 445H655M625 455H655M628 480H652"/></g>` + T(662, 455, '100 мкФ 35 В') + T(662, 473, 'біля VMOT і GND', 'font-size="12"') + T(400, 505, 'Вимикач замикає IO33 на GND, коли антена в нулі') + T(400, 527, 'Мотор від драйвера не від\'єднуйте під напругою: він згорить', 'fill="#C92A2A"') + '<circle cx="340" cy="70" r="4"/><circle cx="340" cy="340" r="4"/><circle cx="300" cy="45" r="4"/>'; return svg(860, 560, s);
  }
  function mech() {
    const st = 'stroke="#333" stroke-width="2"'; let s = T(24, 34, 'Поворотка: вигляд збоку', 'font-size="20" font-weight="700"') + T(24, 56, 'Розміри в міліметрах, орієнтовні', 'fill="#555"');
    s += `<rect x="238" y="90" width="24" height="430" fill="#D9E2E7" ${st}/><rect x="60" y="96" width="440" height="18" fill="#E8D3A8" ${st}/>` + [90, 190, 250, 385, 480].map(x => `<circle cx="${x}" cy="105" r="5" fill="#222"/>`).join('') + T(510, 100, 'антена на пластиковій') + T(510, 118, 'або дерев\'яній траверсі') + `<rect x="130" y="250" width="290" height="14" fill="#C9D3D9" ${st}/><rect x="130" y="440" width="290" height="14" fill="#C9D3D9" ${st}/><path d="M138 264V440M412 264V440" stroke="#333" stroke-width="7"/><rect x="222" y="240" width="56" height="34" rx="4" fill="#F2C94C" ${st}/><rect x="222" y="430" width="56" height="34" rx="4" fill="#F2C94C" ${st}/>`;
    s += `<rect x="170" y="330" width="160" height="22" fill="#5FD3B4" ${st}/><rect x="330" y="327" width="34" height="28" fill="#4DA3FF" ${st}/><rect x="318" y="372" width="58" height="60" fill="#8A969C" ${st}/><rect x="343" y="355" width="8" height="18" fill="#444"/>` + `<rect x="176" y="352" width="8" height="26" fill="#C92A2A"/><rect x="150" y="380" width="40" height="22" fill="#7048E8" ${st}/><rect x="215" y="520" width="70" height="60" fill="#B0BCC2" ${st}/>`;
    const n = (x, y, X, Y, t, t2) => `<path d="M${x} ${y}L${X} ${Y}" stroke="#777"/>` + T(X + 5, Y + 5, t) + (t2 ? T(X + 5, Y + 22, t2, 'font-size="12" fill="#555"') : ''); s += n(278, 250, 510, 200, 'підшипник 6204 ×2', 'труба 20, відстань між ними від 150') + n(250, 340, 510, 260, 'велика шестерня, 80 зубів', 'затиснута на трубі') + n(364, 340, 510, 310, 'мала шестерня, 20 зубів') + n(376, 400, 510, 360, 'мотор NEMA17', 'пази під гвинти: притиснути шестерню') + n(180, 365, 510, 480, 'прапорець на шестерні й кінцевик', 'спрацьовує в нульовому положенні') + n(262, 505, 510, 430, 'поворотна труба Ø 20, 500') + n(285, 550, 510, 550, 'стіл, штатив або щогла', 'корпус кріпиться нерухомо') + T(24, 185, 'кабель петлею,') + T(24, 203, 'запас 1 м') + '<path d="M130 188H236" stroke="#777"/>' ; return svg(800, 610, s);
  }
  window.rotSvg = {wires, mech};
  const im = f => `<div data-zoomsvg style="background:#fff;border-radius:12px;overflow:hidden;margin:8px 0">${f().replace(/ width="\d+" height="\d+" font/, ' style="width:100%;height:auto;display:block" font')}</div>`;
  if (window.__pj) window.__pj.push({k: 'rot32', n: '🧭 Поворотка для пеленгу', b: 'ESP32', t: 'Кроковий мотор крутить легку Yagi до 0,5 кг. Застосунок по Wi-Fi робить повний оберт і малює, звідки сигнал, наводить на репітер і веде за супутником за азимутом. Нахилу немає.' + im(wires) + im(mech), p: ['ESP32 DevKit', 'драйвер A4988 з радіатором', 'мотор NEMA17, від 40 Н·см', 'блок 12 В 2 А і понижувач 12→5 В', 'конденсатор 100 мкФ 35 В', 'кінцевий вимикач', 'шестерні 80 і 20 зубів або шківи GT2 з ременем', 'труба Ø 20 мм і два підшипники 6204'],
    c: [['A4988 STEP / DIR / ENABLE', 'IO26 / IO27 / IO25'], ['A4988 VDD, MS1, MS2, MS3', '3V3'], ['A4988 RESET і SLEEP', 'з\'єднати між собою'], ['A4988 VMOT / GND', '+12 В / GND, поруч конденсатор 100 мкФ'], ['A4988 1A 1B / 2A 2B', 'котушка A / котушка B мотора'], ['Понижувач +5 В', 'VIN плати ESP32'], ['Кінцевий вимикач', 'IO33 і GND'], ['Усі GND', 'разом']],
    h: '<b>Перший запуск.</b> Без антени виставте струм мотора: на підстроювачі A4988 відносно GND має бути 0,6 В (для модуля з резисторами 0,1 Ом це 0,75 А). Впишіть у скетч свій Wi-Fi й кількість зубів. Після ввімкнення мотор сам шукає нуль, поверталка йде проти годинникової стрілки: тримайте палець на живленні. Якщо крутить в інший бік, поставте REVERSE = true. Далі в застосунку: SDR → «Пеленг» → «Поворотка» → «Знайти в мережі», наведіть антену на відомий репітер і впишіть його азимут.<br><b>Обережно:</b> антена на щоглі має бути заземлена, у вітер і грозу поворотку не вмикайте.', s: `// Поворотка направленої антени: ESP32 + A4988 + NEMA17. Застосунок «Репітери», SDR -> «Пеленг».
// Бібліотеки не потрібні, досить пакета плат esp32 від Espressif (версія 2 або 3).
#include <WiFi.h>
#include <WiFiUdp.h>
#include <WebServer.h>
#include <Preferences.h>

const char SSID[] = "";               // <- назва вашого Wi-Fi або точки доступу телефона
const char PASS[] = "";               // <- пароль. Порожня назва: плата створить свою мережу
const char AP_SSID[] = "Antenna-UR";
const char AP_PASS[] = "change-me-123"; // <- змініть, від 8 знаків

const int STEP_PIN = 26, DIR_PIN = 27, EN_PIN = 25, SW_PIN = 33;
const bool HAS_SWITCH = true;         // false, якщо кінцевого вимикача немає
const bool REVERSE = false;           // true, якщо антена крутиться не в той бік
const float GEAR = 4.0;               // зубів на великій шестерні / на малій (80 / 20)
const float STEPS = 200 * 16 * GEAR;  // мікрокроків на повний оберт антени
const float MAX_DPS = 15;             // найбільша швидкість, градусів за секунду
const int TURN = 365;                 // хід від нуля, градусів: кабель не намотується

WebServer web(80);
WiFiUDP udp;
Preferences mem;
volatile long pos = 0, target = 0;    // мікрокроки від нуля
volatile float vmax = MAX_DPS;
volatile bool homing = false, homed = !HAS_SWITCH, fault = false;
float north = 0;                      // азимут, на який антена дивиться в нулі

float wrap(float a) { a = fmodf(a, 360); return a < 0 ? a + 360 : a; }
float mech() { return pos * 360.0f / STEPS; }
long toSteps(float d) { return lroundf(d * STEPS / 360); }

// Кожні 100 мкс вирішуємо, чи час робити крок. Розгін плавний, щоб антена не смикалась.
void tick(void*) {
  static float v = 0, acc = 0;
  static bool high = false;
  if (high) { digitalWrite(STEP_PIN, LOW); high = false; }
  const float dt = 0.0001f, a = 20;   // прискорення, градусів за секунду в квадраті
  if (homing && digitalRead(SW_PIN) == LOW) {
    homing = false; homed = true; pos = 0; target = 0; v = 0; return;
  }
  float d = (target - pos) * 360.0f / STEPS;
  if (target == pos && fabsf(v) < 1) { v = 0; acc = 0; if (homing) { homing = false; fault = true; } return; }
  float lim = homing ? 6 : vmax, stopV = sqrtf(2 * a * fabsf(d));
  float want = (d > 0 ? 1 : -1) * (stopV < lim ? stopV : lim);
  if (v < want) { v += a * dt; if (v > want) v = want; } else if (v > want) { v -= a * dt; if (v < want) v = want; }
  acc += v * dt * STEPS / 360;
  if (fabsf(acc) >= 1) {
    int s = acc > 0 ? 1 : -1;
    acc -= s;
    digitalWrite(DIR_PIN, (s > 0) != REVERSE);
    delayMicroseconds(2);
    digitalWrite(STEP_PIN, HIGH); high = true;
    pos = pos + s;
  }
}

void status() {
  String s = "{\\"az\\":" + String(wrap(mech() + north), 1) + ",\\"m\\":" + String(mech(), 1) + ",\\"mv\\":" + String(pos != target ? 1 : 0) + ",\\"ok\\":" + String(homed && !fault ? 1 : 0) + "}";
  web.sendHeader("Cache-Control", "no-store");
  web.send(200, "application/json", s);
}

void go() {
  if (web.hasArg("az") && homed) {
    float m = wrap(web.arg("az").toFloat() - north);
    // Два положення можуть дивитися в один бік: беремо ближче
    if (m + 360 <= TURN && fabsf(m + 360 - mech()) < fabsf(m - mech())) m += 360;
    vmax = MAX_DPS; target = toSteps(m);
  }
  status();
}

void turn() {                         // повний оберт у вільний бік
  if (homed) {
    float sp = web.hasArg("sp") ? web.arg("sp").toFloat() : 12;
    vmax = sp < 1 ? 1 : sp > MAX_DPS ? MAX_DPS : sp;
    target = mech() < TURN / 2 ? toSteps(TURN) : 0;
  }
  status();
}

void halt() {                         // зупинка з місцем на гальмування
  if (homing) { homing = false; target = pos; }
  else {
    float d = vmax * vmax / 40 + 0.5f, m = mech();
    long p = pos, t = target;
    if (t > p && (t - p) > toSteps(d)) target = toSteps(m + d);
    if (t < p && (p - t) > toSteps(d)) target = toSteps(m - d);
  }
  status();
}

void home() {
  fault = false;
  if (HAS_SWITCH) { homed = false; target = pos - toSteps(TURN + 20); homing = true; }
  else { vmax = MAX_DPS; target = 0; }
  status();
}

void setNorth() {
  if (web.hasArg("az")) { north = wrap(web.arg("az").toFloat() - mech()); mem.putFloat("north", north); }
  status();
}

const char PAGE[] PROGMEM = R"HTML(<!doctype html><html lang="uk"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Поворотка</title>
<style>body{font:20px sans-serif;background:#10181c;color:#e6eef0;margin:20px}button{font:inherit;padding:12px 18px;margin:4px}b{font-size:40px}</style>
<h3>Поворотка антени</h3><p><b id="a">…</b></p><button onclick="g(-10)">↺ 10°</button><button onclick="f('/stop')">Стоп</button><button onclick="g(10)">10° ↻</button><button onclick="f('/home')">Нуль</button>
<script>let z=0;async function f(u){try{const d=await(await fetch(u)).json();z=d.az;a.textContent=z.toFixed(0)+'°'+(d.ok?'':' — шукаю нуль')}catch(e){a.textContent='немає зв’язку'}}
function g(x){f('/go?az='+((z+x+360)%360))}setInterval(()=>f('/s'),700)</script></html>)HTML";

void setup() {
  Serial.begin(115200);
  pinMode(STEP_PIN, OUTPUT); pinMode(DIR_PIN, OUTPUT); pinMode(EN_PIN, OUTPUT); pinMode(SW_PIN, INPUT_PULLUP);
  digitalWrite(EN_PIN, LOW);          // драйвер увімкнено: мотор тримає антену
  mem.begin("rot", false);
  north = mem.getFloat("north", 0);

  if (SSID[0]) {
    WiFi.mode(WIFI_STA); WiFi.setSleep(false); WiFi.begin(SSID, PASS);
    for (int i = 0; i < 60 && WiFi.status() != WL_CONNECTED; i++) delay(250);
  }
  if (WiFi.status() != WL_CONNECTED) { WiFi.mode(WIFI_AP); WiFi.softAP(AP_SSID, AP_PASS); }
  Serial.print("Адреса: "); Serial.println(SSID[0] && WiFi.status() == WL_CONNECTED ? WiFi.localIP() : WiFi.softAPIP());

  web.on("/", []() { web.send_P(200, "text/html; charset=utf-8", PAGE); });
  web.on("/s", status); web.on("/go", go); web.on("/turn", turn); web.on("/stop", halt); web.on("/home", home); web.on("/set", setNorth);
  web.begin();
  udp.begin(47311);

  esp_timer_create_args_t c = {};
  c.callback = tick; c.name = "step";
  esp_timer_handle_t t;
  esp_timer_create(&c, &t);
  esp_timer_start_periodic(t, 100);
  if (HAS_SWITCH) { target = pos - toSteps(TURN + 20); homing = true; }
}

void loop() {
  web.handleClient();
  if (udp.parsePacket() > 0) {        // застосунок шукає поворотку в мережі
    char b[8] = {0};
    udp.read(b, 7);
    if (!strncmp(b, "RPT?", 4)) { udp.beginPacket(udp.remoteIP(), udp.remotePort()); udp.print("RPT!|rot|80|Поворотка"); udp.endPacket(); }
  }
  delay(1);
}
`});
})();
