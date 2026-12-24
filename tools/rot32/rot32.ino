// Поворотка направленої антени: ESP32 + A4988 + NEMA17. Застосунок «Репітери», SDR -> «Пеленг».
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
  String s = "{\"az\":" + String(wrap(mech() + north), 1) + ",\"m\":" + String(mech(), 1) + ",\"mv\":" + String(pos != target ? 1 : 0) + ",\"ok\":" + String(homed && !fault ? 1 : 0) + "}";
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
