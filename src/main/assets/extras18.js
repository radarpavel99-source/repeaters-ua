// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Майстерня → Проєкти: завершені пристрої з деталями, з'єднаннями та скетчем
(function () {
  const Q = [
    {k: 'swr', n: '📏 КСХ-метр', b: 'Arduino Uno або Nano', t: 'Показує КСХ, пряму й відбиту потужність. Потрібен спрямований відгалужувач на ваш діапазон (готовий або з двох тороїдів) з двома діодними детекторами.', p: ['Arduino Uno / Nano', 'LCD 1602 з I²C', 'спрямований відгалужувач із детекторами', '2 резистори 10 кΩ і 2 по 10 кΩ на дільники', '2 конденсатори 10 нФ', '2 стабілітрони 5.1 В'],
      c: [['Детектор прямої → дільник 10 кΩ / 10 кΩ', 'A0'], ['Детектор відбитої → дільник 10 кΩ / 10 кΩ', 'A1'], ['Паралельно A0 і A1 до GND', '10 нФ і стабілітрон 5.1 В'], ['LCD SDA / SCL', 'A4 / A5'], ['LCD VCC / GND', '5V / GND'], ['Корпус відгалужувача', 'GND']],
      h: 'Налаштування: підключіть еквівалент 50 Ω, передайте відому потужність і підберіть K_FWD так, щоб покази збіглися. На еквіваленті КСХ має бути близько 1. Без стабілітронів вхід легко спалити.',
      s: `#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
const float DIV = 2.0;      // дільник 10k/10k
const float VD = 0.25;      // падіння на діоді, В
const float K_FWD = 1.00;   // Вт на В^2 — підберіть за еквівалентом
const float K_REF = 1.00;

float peakV(int pin) {      // пік за 60 мс: читається і SSB
  int m = 0;
  unsigned long t = millis();
  while (millis() - t < 60) m = max(m, analogRead(pin));
  float v = m * 5.0 / 1023.0 * DIV;
  return m < 3 ? 0 : v + VD;
}

void setup() {
  Serial.begin(115200);
  lcd.init();
  lcd.backlight();
}

void loop() {
  float f = peakV(A0), r = peakV(A1);
  float pf = f * f * K_FWD, pr = r * r * K_REF;
  char a[17], n1[8], n2[8];
  if (pf < 0.05) {
    lcd.setCursor(0, 0); lcd.print("No signal       ");
    lcd.setCursor(0, 1); lcd.print("                ");
  } else {
    float g = sqrt(pr / pf);
    float swr = g >= 0.98 ? 99 : (1 + g) / (1 - g);
    dtostrf(min(swr, 99.0f), 4, swr < 10 ? 2 : 0, n1);
    snprintf(a, sizeof a, "SWR %-12s", n1);
    lcd.setCursor(0, 0); lcd.print(a);
    dtostrf(pf, 4, 1, n1);
    dtostrf(pr, 4, 1, n2);
    snprintf(a, sizeof a, "F%5sW R%5sW ", n1, n2);
    lcd.setCursor(0, 1); lcd.print(a);
    Serial.print(swr); Serial.print(' '); Serial.print(pf); Serial.print(' '); Serial.println(pr);
  }
  delay(150);
}
`},
    {k: 'rot', n: '🔭 Поворотка антени', b: 'Arduino Uno або Nano', t: 'Два реле крутять двигун, потенціометр на осі показує азимут. Керується кнопками або з комп\'ютера: протокол GS-232 розуміють Gpredict, Hamlib та інші.', p: ['Arduino Uno / Nano', 'LCD 1602 з I²C', 'модуль на 2 реле 5 В', 'двигун з редуктором і своє живлення', 'потенціометр 10 кΩ на осі', '2 кнопки', '2 кінцеві вимикачі, запобіжник'],
      c: [['Потенціометр: краї / середина', '5V і GND / A0'], ['Кнопка «ліворуч» → GND', 'D2'], ['Кнопка «праворуч» → GND', 'D3'], ['Реле «ліворуч» IN', 'D7'], ['Реле «праворуч» IN', 'D8'], ['LCD SDA / SCL', 'A4 / A5'], ['Кінцеві вимикачі', 'у розрив живлення двигуна, для кожного напрямку']],
      h: 'Налаштування: поставте антену в крайні положення, прочитайте в моніторі порту (9600) команду «R» і впишіть числа в ADC_0 та ADC_360. Кінцеві вимикачі обов\'язкові: програма може зависнути.',
      s: `#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
const int BTN_L = 2, BTN_R = 3, REL_L = 7, REL_R = 8, POT = A0;
const int ADC_0 = 100, ADC_360 = 920;   // покази в крайніх положеннях
const int DEAD = 3;                     // точність, градусів
int target = -1, dir = 0;               // dir: -1 ліворуч, 1 праворуч
unsigned long lastStop = 0, moveT = 0;
int moveAz = 0;
String cmd;

int az() {
  long s = 0;
  for (int i = 0; i < 16; i++) s += analogRead(POT);
  return constrain(map(s / 16, ADC_0, ADC_360, 0, 360), 0, 360);
}

void drive(int d) {
  if (d == dir) return;
  digitalWrite(REL_L, HIGH);            // спершу вимкнути обидва
  digitalWrite(REL_R, HIGH);
  if (dir != 0) lastStop = millis();
  dir = 0;
  if (d != 0 && millis() - lastStop > 700) {  // пауза перед зміною напрямку
    digitalWrite(d < 0 ? REL_L : REL_R, LOW);
    dir = d;
    moveT = millis();
    moveAz = az();
  }
}

void run(String c) {
  c.toUpperCase();
  char b[16];
  if (c[0] == 'C') { snprintf(b, sizeof b, "+0%03d%s", az(), c.startsWith("C2") ? "+0000" : ""); Serial.println(b); }
  else if (c[0] == 'M' || c[0] == 'W') target = constrain(c.substring(1, 4).toInt(), 0, 360);
  else if (c[0] == 'S' || c[0] == 'A') { target = -1; drive(0); }
  else if (c[0] == 'R') Serial.println(analogRead(POT));
}

void setup() {
  digitalWrite(REL_L, HIGH); pinMode(REL_L, OUTPUT);
  digitalWrite(REL_R, HIGH); pinMode(REL_R, OUTPUT);
  pinMode(BTN_L, INPUT_PULLUP);
  pinMode(BTN_R, INPUT_PULLUP);
  Serial.begin(9600);
  lcd.init();
  lcd.backlight();
}

void loop() {
  while (Serial.available()) {
    char ch = Serial.read();
    if (ch == '\\r' || ch == '\\n') { if (cmd.length()) run(cmd); cmd = ""; }
    else if (cmd.length() < 12) cmd += ch;
  }
  int a = az();
  bool l = digitalRead(BTN_L) == LOW, r = digitalRead(BTN_R) == LOW;
  static bool hand = false;
  if (l != r) { target = -1; hand = true; drive(l ? -1 : 1); }
  else if (hand) { hand = false; drive(0); }
  else if (target >= 0) {
    if (abs(target - a) <= DEAD) { target = -1; drive(0); }
    else drive(target < a ? -1 : 1);
  }
  // двигун увімкнено, а антена не рухається 4 с — зупинка
  if (dir != 0 && millis() - moveT > 4000) {
    if (abs(a - moveAz) < 2) { target = -1; drive(0); Serial.println("STALL"); }
    moveT = millis();
    moveAz = a;
  }
  static unsigned long t = 0;
  if (millis() - t > 250) {
    t = millis();
    char b[17];
    snprintf(b, sizeof b, "AZ %3d %-9s", a, dir < 0 ? "<<<" : dir > 0 ? ">>>" : "");
    lcd.setCursor(0, 0); lcd.print(b);
    if (target >= 0) snprintf(b, sizeof b, "-> %3d          ", target); else snprintf(b, sizeof b, "%-16s", "Ready");
    lcd.setCursor(0, 1); lcd.print(b);
  }
}
`},
    {k: 'bcn', n: '•− Маяк Морзе', b: 'Arduino Nano або Uno', t: 'Сам натискає PTT, передає позивний Морзе й відпускає. Працює без телефона.', p: ['Arduino Nano', 'оптопара PC817 і резистор 330 Ω', 'резистори 10 кΩ і 1 кΩ, конденсатор 100 нФ', 'гарнітурний роз\'єм для вашої рації'],
      c: [['PC817, анод через 330 Ω', 'D7'], ['PC817, катод', 'GND'], ['PC817, колектор / емітер', 'PTT рації / спільний рації'], ['D6 → 10 кΩ → точка А; А → 1 кΩ → GND', 'дільник рівня'], ['Точка А → 100 нФ', 'мікрофонний вхід рації'], ['Спільний рації', 'GND']],
      h: 'Впишіть свій позивний у TEXT. Гучність підберіть резистором 10 кΩ: якщо сигнал хрипить, візьміть більший. Маяк передає без нагляду, тож переконайтеся, що ваш дозвіл це допускає.',
      s: `const char TEXT[] = "VVV DE UR0ABC";   // <- ваш позивний
const int PTT = 7, TONE = 6;
const int WPM = 15, HZ = 700;
const unsigned long EVERY = 10UL * 60 * 1000; // раз на 10 хвилин
const unsigned long MAX_TX = 60000;           // запобіжник: не довше хвилини

const char* const L[] = {".-","-...","-.-.","-..",".","..-.","--.","....","..",".---","-.-",".-..","--","-.","---",".--.","--.-",".-.","...","-","..-","...-",".--","-..-","-.--","--.."};
const char* const D[] = {"-----",".----","..---","...--","....-",".....","-....","--...","---..","----."};
const int DOT = 1200 / WPM;
unsigned long txStart;

void sendChar(const char* m) {
  for (; *m && millis() - txStart < MAX_TX; m++) {
    int d = *m == '.' ? DOT : DOT * 3;
    tone(TONE, HZ);
    delay(d);
    noTone(TONE);
    delay(DOT);
  }
  delay(DOT * 2);
}

void beacon() {
  txStart = millis();
  digitalWrite(PTT, HIGH);
  digitalWrite(LED_BUILTIN, HIGH);
  delay(500);
  for (const char* p = TEXT; *p; p++) {
    char c = toupper(*p);
    if (c >= 'A' && c <= 'Z') sendChar(L[c - 'A']);
    else if (c >= '0' && c <= '9') sendChar(D[c - '0']);
    else if (c == '/') sendChar("-..-.");
    else delay(DOT * 4);
  }
  delay(200);
  digitalWrite(PTT, LOW);
  digitalWrite(LED_BUILTIN, LOW);
}

void setup() {
  digitalWrite(PTT, LOW);
  pinMode(PTT, OUTPUT);
  pinMode(LED_BUILTIN, OUTPUT);
  delay(5000);
}

void loop() {
  static unsigned long t = 0;
  static bool first = true;
  if (first || millis() - t >= EVERY) {
    first = false;
    t = millis();
    beacon();
  }
}
`},
    {k: 'frq', n: '🔢 Частотомір до 5 МГц', b: 'Arduino Uno або Nano', t: 'Рахує імпульси на D5 апаратним лічильником рівно одну секунду. Для кварців, генераторів і налаштування контурів.', p: ['Arduino Uno / Nano (саме ATmega328P)', 'LCD 1602 з I²C', '74HC14 для формування сигналу', 'резистор 1 кΩ, конденсатор 100 нФ, 2 резистори 100 кΩ'],
      c: [['Вхід → 100 нФ → 1 кΩ → 74HC14, вхід (1)', 'сигнал'], ['Вхід 74HC14: 100 кΩ до 5V і 100 кΩ до GND', 'зміщення'], ['74HC14, вихід (2)', 'D5'], ['74HC14, живлення 14 / 7', '5V / GND'], ['Решта входів 74HC14', 'GND'], ['LCD SDA / SCL', 'A4 / A5']],
      h: 'Точність залежить від плати: на Nano замість кварцу часто стоїть керамічний резонатор із похибкою до 0.5 %. Щоб відкалібрувати, виміряйте відому частоту й підправте CAL. Виходу передавача не підключайте.',
      s: `#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
const float CAL = 1.00000;        // справжня частота / показана
volatile unsigned int over = 0;
ISR(TIMER1_OVF_vect) { over++; }

unsigned long countHz() {
  TCCR1A = 0;
  TCCR1B = 0;
  TCNT1 = 0;
  over = 0;
  TIFR1 = _BV(TOV1);
  TIMSK1 = _BV(TOIE1);
  unsigned long t = micros();
  TCCR1B = _BV(CS12) | _BV(CS11) | _BV(CS10); // зовнішній такт на D5 (T1)
  while (micros() - t < 1000000UL) {}
  TCCR1B = 0;                                 // стоп
  TIMSK1 = 0;
  unsigned int lo = TCNT1, hi = over;
  if (TIFR1 & _BV(TOV1)) hi++;                // переповнення, яке не встигли обробити
  return ((unsigned long)hi << 16) | lo;
}

void setup() {
  Serial.begin(115200);
  pinMode(5, INPUT);
  lcd.init();
  lcd.backlight();
}

void loop() {
  double f = countHz() * (double)CAL;
  char n[12], b[17];
  if (f >= 1e6) { dtostrf(f / 1e6, 9, 6, n); snprintf(b, sizeof b, "%s MHz  ", n); }
  else if (f >= 1e3) { dtostrf(f / 1e3, 7, 3, n); snprintf(b, sizeof b, "%s kHz    ", n); }
  else snprintf(b, sizeof b, "%-6ld Hz       ", (long)(f + 0.5));
  lcd.setCursor(0, 0);
  lcd.print(b);
  Serial.println((long)(f + 0.5));
}
`},
    {k: 'web', n: '🌤 Метеостанція з вебсторінкою', b: 'ESP32', t: 'Сама створює мережу Wi-Fi. Підключіться з телефона й відкрийте 192.168.4.1. Інтернет не потрібен, дані нікуди не йдуть.', p: ['ESP32 DevKitC', 'BME280 (I²C)'],
      c: [['BME280 VIN / GND', '3V3 / GND'], ['BME280 SDA', 'IO21'], ['BME280 SCL', 'IO22']], h: 'Змініть пароль PASS (щонайменше 8 знаків). Сторінка показує останню добу, точка — раз на 5 хвилин; після вимкнення історія зникає.', esp: 1,
      s: `#include <WiFi.h>
#include <WebServer.h>
#include <Wire.h>
#include <Adafruit_BME280.h>

const char SSID[] = "Meteo";
const char PASS[] = "change-me-123";    // <- свій пароль, від 8 знаків
Adafruit_BME280 bme;
WebServer web(80);
const int N = 288;                       // доба по 5 хвилин
float ht[N], hh[N], hp[N];
int cnt = 0, pos = 0;
bool ok = false;

const char PAGE[] PROGMEM = R"HTML(<!doctype html><html lang="uk"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Метео</title><style>body{font:18px sans-serif;background:#10181c;color:#e6eef0;margin:16px}b{font-size:32px}svg{width:100%;height:110px;background:#1b282f;border-radius:10px}</style>
<h2>Метеостанція</h2><div id="a">…</div><script>
const T=[['Температура','°C',1],['Вологість','%',0],['Тиск','гПа',0]];
async function go(){try{const d=await(await fetch('/data')).json();a.innerHTML=d.ok?T.map(([n,u,k],i)=>{const v=d.h[i],lo=Math.min(...v),hi=Math.max(...v);
const p=v.map((y,x)=>(x/(v.length-1||1)*300).toFixed(1)+','+(95-(y-lo)/((hi-lo)||1)*85).toFixed(1)).join(' ');
return '<p>'+n+'<br><b>'+d.now[i].toFixed(k)+' '+u+'</b></p><svg viewBox="0 0 300 100" preserveAspectRatio="none"><polyline points="'+p+'" fill="none" stroke="#5fd3b4" stroke-width="2"/></svg>'}).join(''):'Датчик не знайдено'}catch(e){}}
go();setInterval(go,10000)</script></html>)HTML";

void series(String& s, const float* a) {
  s += '[';
  for (int i = 0; i < cnt; i++) {
    if (i) s += ',';
    s += String(a[(pos - cnt + i + N) % N], 1);
  }
  s += ']';
}

void data() {
  String s = "{\\"ok\\":";
  s += ok ? "true" : "false";
  if (ok) {
    s += ",\\"now\\":[" + String(bme.readTemperature(), 2) + "," + String(bme.readHumidity(), 1) + "," + String(bme.readPressure() / 100, 1) + "],\\"h\\":[";
    series(s, ht); s += ',';
    series(s, hh); s += ',';
    series(s, hp);
    s += ']';
  }
  web.send(200, "application/json", s + "}");
}

void sample() {
  if (!ok) return;
  ht[pos] = bme.readTemperature();
  hh[pos] = bme.readHumidity();
  hp[pos] = bme.readPressure() / 100;
  pos = (pos + 1) % N;
  if (cnt < N) cnt++;
}

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
  ok = bme.begin(0x76) || bme.begin(0x77);
  sample();
  WiFi.softAP(SSID, PASS);
  Serial.println(WiFi.softAPIP());
  web.on("/", []() { web.send_P(200, "text/html; charset=utf-8", PAGE); });
  web.on("/data", data);
  web.begin();
}

void loop() {
  static unsigned long t = 0;
  if (millis() - t >= 300000) { t = millis(); sample(); }
  web.handleClient();
  delay(2);
}
`}
  ];
  window.__pj = Q;
  const T = l => `<table style="width:100%;border-collapse:collapse;font-size:14px">${l.map(([a, b]) => `<tr><td style="padding:6px 8px 6px 0;border-bottom:1px solid #2A3A40">${esc(a)}</td><td style="padding:6px 0;border-bottom:1px solid #2A3A40"><b>${esc(b)}</b></td></tr>`).join('')}</table>`;
  labX.pj = () => '<p>Завершені пристрої: деталі, з\'єднання й повний скетч. Скетчі перевірено компілятором, але на справжніх платах не збирались — перше ввімкнення робіть уважно.</p>' + Q.map((q, i) => `<details style="background:#162026;border-radius:12px;padding:12px;margin:8px 0"><summary><b>${q.n}</b><div class="muted" style="font-size:13px">${q.b}</div></summary><p>${q.t}</p><b>Деталі</b><ul>${q.p.map(x => `<li>${x}</li>`).join('')}</ul><b>З'єднання</b>${T(q.c)}<p>${q.h}</p><p class="muted">Бібліотеки: ${q.esp ? 'Adafruit BME280 Library' : /Liquid/.test(q.s) ? 'LiquidCrystal I2C' : 'не потрібні'}</p><pre class="mono" style="background:#10181C;border-radius:12px;padding:12px;font-size:12px;overflow:auto;max-height:300px;white-space:pre">${esc(q.s)}</pre><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn pri" data-pjc="${i}">📋 Копіювати</button><button class="btn" data-pjs="${i}">💾 Файл .ino</button></div></details>`).join('');
  labX.bindPj = m => {
    m.querySelectorAll('[data-pjc]').forEach(b => b.onclick = () => { const t = document.createElement('textarea'); t.value = Q[b.dataset.pjc].s; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); b.textContent = ok ? '✓ Скопійовано' : 'Не вдалося'; });
    m.querySelectorAll('[data-pjs]').forEach(b => b.onclick = () => { const q = Q[b.dataset.pjs], n = 'ur_' + q.k + '.ino'; if (window.Android && Android.saveText) { const r = Android.saveText(n, q.s); if (r) return alert(r); } if (window.Android && Android.shareFile) Android.shareFile(n, q.s); else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([q.s])); a.download = n; a.click(); } });
  };
})();
