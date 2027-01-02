// © 2026 PavelRadar. MIT
#include "Common.h"
#include "Themes.h"
#include "UaSensors.h"
#include <Wire.h>
#include <esp_log.h>
#include <math.h>

UaSensors uaSens = { NAN, NAN, NAN, NAN, NAN, 0 };

#ifndef UA_SIM
#if !defined(LILYGO_SI473X)
#define UA_SDA 12
#define UA_SCL 13
#define UA_1W  14
#define UA_PERIOD 10000     // рідко, щоб не додавати завад прийому

static TwoWire &bus = Wire1;

static bool put(uint8_t a, const uint8_t *d, uint8_t n) { bus.beginTransmission(a); bus.write(d, n); return bus.endTransmission() == 0; }
static bool put1(uint8_t a, uint8_t x) { return put(a, &x, 1); }
static bool put2(uint8_t a, uint8_t x, uint8_t y) { uint8_t d[2] = { x, y }; return put(a, d, 2); }
static bool get(uint8_t a, uint8_t *d, uint8_t n) { if(bus.requestFrom(a, n) != n) return false; for(int i = 0 ; i < n ; i++) d[i] = bus.read(); return true; }
static bool regs(uint8_t a, uint8_t r, uint8_t *d, uint8_t n) { return put1(a, r) && get(a, d, n); }

static uint8_t crc8(const uint8_t *d, int n, uint8_t c)
{
  while(n--) { c ^= *d++; for(int i = 0 ; i < 8 ; i++) c = c & 0x80 ? (c << 1) ^ 0x31 : c << 1; }
  return c;
}

// BME280 і BMP280: формули Bosch
static bool readBosch(uint8_t a, float &t, float &h, float &p)
{
  uint8_t id, c[26], e[7], d[8];
  if(!regs(a, 0xD0, &id, 1) || (id != 0x60 && id != 0x58) || !regs(a, 0x88, c, 26)) return false;
  const bool hum = id == 0x60;
  if(hum && (!regs(a, 0xE1, e, 7) || !put2(a, 0xF2, 1))) return false;
  if(!put2(a, 0xF4, 0x25)) return false;            // один замір і знову сон: не гріється
  delay(15);
  if(!regs(a, 0xF7, d, hum ? 8 : 6)) return false;
  auto U = [&](int i) { return (float)(uint16_t)(c[i] | c[i + 1] << 8); };
  auto S = [&](int i) { return (float)(int16_t)(c[i] | c[i + 1] << 8); };
  const int32_t ap = d[0] << 12 | d[1] << 4 | d[2] >> 4, at = d[3] << 12 | d[4] << 4 | d[5] >> 4;
  if(at == 0x80000 || at == 0) return false;
  double v1 = (at / 16384.0 - U(0) / 1024.0) * S(2), v2 = at / 131072.0 - U(0) / 8192.0, tf = v1 + v2 * v2 * S(4);
  t = tf / 5120.0;
  v1 = tf / 2.0 - 64000.0; v2 = v1 * v1 * S(16) / 32768.0; v2 += v1 * S(14) * 2.0; v2 = v2 / 4.0 + S(12) * 65536.0;
  v1 = (S(10) * v1 * v1 / 524288.0 + S(8) * v1) / 524288.0; v1 = (1.0 + v1 / 32768.0) * U(6);
  if(v1 == 0) return false;
  double q = (1048576.0 - ap - v2 / 4096.0) * 6250.0 / v1;
  q += (S(22) * q * q / 2147483648.0 + q * S(20) / 32768.0 + S(18)) / 16.0;
  p = q / 100.0;
  if(hum)
  {
    const double h1 = c[25], h2 = (int16_t)(e[0] | e[1] << 8), h3 = e[2], h4 = (int16_t)((int8_t)e[3] * 16 | (e[4] & 15)), h5 = (int16_t)((int8_t)e[5] * 16 | e[4] >> 4), h6 = (int8_t)e[6];
    double x = tf - 76800.0;
    x = ((d[6] << 8 | d[7]) - (h4 * 64.0 + h5 / 16384.0 * x)) * (h2 / 65536.0 * (1.0 + h6 / 67108864.0 * x * (1.0 + h3 / 67108864.0 * x)));
    x *= 1.0 - h1 * x / 524288.0;
    h = x < 0 ? 0 : x > 100 ? 100 : x;
  }
  return true;
}

static bool crcTH(const uint8_t *d) { return crc8(d, 2, 0xFF) == d[2] && crc8(d + 3, 2, 0xFF) == d[5]; }

// SHT30/31/35, а якщо не відповів, то SHT40/41/45
static bool readSht(uint8_t a, float &t, float &h)
{
  uint8_t d[6];
  if(put2(a, 0x24, 0x00)) { delay(20); if(get(a, d, 6) && crcTH(d)) { t = -45 + 175.0f * (d[0] << 8 | d[1]) / 65535; h = 100.0f * (d[3] << 8 | d[4]) / 65535; return true; } }
  if(put1(a, 0xFD)) { delay(12); if(get(a, d, 6) && crcTH(d)) { t = -45 + 175.0f * (d[0] << 8 | d[1]) / 65535; h = constrain(-6 + 125.0f * (d[3] << 8 | d[4]) / 65535, 0.0f, 100.0f); return true; } }
  return false;
}

static bool readAht(float &t, float &h)
{
  uint8_t d[6];
  if(!get(0x38, d, 1)) return false;
  if(!(d[0] & 8)) { const uint8_t n[3] = { 0xBE, 8, 0 }, o[3] = { 0xE1, 8, 0 }; if(!put(0x38, n, 3)) put(0x38, o, 3); delay(15); }
  const uint8_t m[3] = { 0xAC, 0x33, 0 };
  if(!put(0x38, m, 3)) return false;
  delay(85);
  if(!get(0x38, d, 6) || (d[0] & 0x80)) return false;
  const uint32_t x = (uint32_t)d[1] << 12 | d[2] << 4 | d[3] >> 4, y = (uint32_t)(d[3] & 15) << 16 | d[4] << 8 | d[5];
  if(!x && !y) return false;
  h = x * 100.0f / 1048576; t = y * 200.0f / 1048576 - 50;
  return true;
}

// HTU21D, SI7021, SHT20/21
static bool readHtu(float &t, float &h)
{
  uint8_t d[3];
  if(!put1(0x40, 0xF3)) return false;
  delay(90); if(!get(0x40, d, 3) || crc8(d, 2, 0) != d[2]) return false;
  const float x = -46.85f + 175.72f * ((d[0] << 8 | d[1]) & ~3) / 65536;
  if(!put1(0x40, 0xF5)) return false;
  delay(35); if(!get(0x40, d, 3) || crc8(d, 2, 0) != d[2]) return false;
  t = x; h = constrain(-6 + 125.0f * ((d[0] << 8 | d[1]) & ~3) / 65536, 0.0f, 100.0f);
  return true;
}

static bool readLux(uint8_t a, float &l)
{
  uint8_t d[2];
  if(!put1(a, 0x20)) return false;
  delay(185); if(!get(a, d, 2)) return false;
  l = (d[0] << 8 | d[1]) / 1.2f; return true;
}

// DS18B20: переривання закриті щонайдовше на один біт, близько 70 мкс
static portMUX_TYPE owMux = portMUX_INITIALIZER_UNLOCKED;
static bool owReset()
{
  digitalWrite(UA_1W, LOW); delayMicroseconds(500);
  portENTER_CRITICAL(&owMux); digitalWrite(UA_1W, HIGH); delayMicroseconds(70); const bool r = !digitalRead(UA_1W); portEXIT_CRITICAL(&owMux);
  delayMicroseconds(430);
  return r && digitalRead(UA_1W);                   // датчик озвався, а лінія потім вільна
}
static bool owBit(bool b)
{
  portENTER_CRITICAL(&owMux);
  digitalWrite(UA_1W, LOW); delayMicroseconds(b ? 3 : 62); digitalWrite(UA_1W, HIGH); delayMicroseconds(b ? 9 : 2);
  const bool r = digitalRead(UA_1W);
  portEXIT_CRITICAL(&owMux);
  delayMicroseconds(b ? 55 : 5);
  return r;
}
static uint8_t owByte(uint8_t v) { uint8_t r = 0; for(int i = 0 ; i < 8 ; i++) if(owBit(v >> i & 1)) r |= 1 << i; return r; }
static bool readDs(float &t)
{
  if(!owReset()) return false;
  owByte(0xCC); owByte(0x44); delay(800);
  if(!owReset()) return false;
  owByte(0xCC); owByte(0xBE);
  uint8_t d[9], c = 0; for(auto &x : d) x = owByte(0xFF);
  for(int i = 0 ; i < 8 ; i++) { uint8_t b = d[i]; for(int k = 0 ; k < 8 ; k++) { const uint8_t m = (c ^ b) & 1; c >>= 1; if(m) c ^= 0x8C; b >>= 1; } }
  if(c != d[8] || (d[4] & 0x1F) != 0x1F) return false;
  const int16_t r = d[0] | d[1] << 8;
  if(r == 0x0550) return false;                     // 85,0 = замір не відбувся
  t = r / 16.0f; return true;
}

// Одна невдача ще не привід гасити число: чекаємо три підряд
static void keep(volatile float &d, float v, uint8_t &miss)
{
  if(!isnan(v)) { d = v; miss = 0; } else if(miss < 3 && ++miss == 3) d = NAN;
}

static void work(void *)
{
  uint8_t m[5] = { 2, 2, 2, 2, 2 };
  esp_log_level_set("i2c.master", ESP_LOG_NONE);      // відсутній датчик не помилка
  bus.begin(UA_SDA, UA_SCL, 100000); bus.setTimeOut(30);
  digitalWrite(UA_1W, HIGH); pinMode(UA_1W, OUTPUT_OPEN_DRAIN | PULLUP);
  vTaskDelay(pdMS_TO_TICKS(1500));
  for(;;)
  {
    float t = NAN, h = NAN, p = NAN, l = NAN, o = NAN, a, b;
    if(!readBosch(0x76, t, h, p)) readBosch(0x77, t, h, p);
    if(readAht(a, b) || readSht(0x44, a, b) || readSht(0x45, a, b) || readHtu(a, b)) { t = a; h = b; }
    if(!readLux(0x23, l)) readLux(0x5C, l);
    readDs(o);
    keep(uaSens.t, t, m[0]); keep(uaSens.h, h, m[1]); keep(uaSens.p, p, m[2]); keep(uaSens.lx, l, m[3]); keep(uaSens.out, o, m[4]);
    uaSens.n = !isnan(uaSens.t) + !isnan(uaSens.h) + !isnan(uaSens.p) + !isnan(uaSens.lx) + !isnan(uaSens.out);
    vTaskDelay(pdMS_TO_TICKS(UA_PERIOD));
  }
}
void uaSensorsStart() { xTaskCreatePinnedToCore(work, "uasens", 4096, nullptr, 1, nullptr, 0); }
#else
void uaSensorsStart() {}
#endif
#endif

static int parts(char o[5][20], bool web)
{
  const float t = uaSens.t, h = uaSens.h, p = uaSens.p, l = uaSens.lx, x = uaSens.out; int n = 0;
  if(!isnan(t)) snprintf(o[n++], 20, web ? "%.1f °C" : "%.1f°", t);
  if(!isnan(h)) snprintf(o[n++], 20, web ? "%.0f %%" : "%.0f%%", h);
  if(!isnan(p)) snprintf(o[n++], 20, web ? "%.0f мм рт.ст." : "%.0fмм", p * 0.750062f);
  if(!isnan(x)) snprintf(o[n++], 20, web ? "щуп %.1f °C" : isnan(t) ? "%.1f°" : "щуп %.1f°", x);
  if(!isnan(l)) snprintf(o[n++], 20, web ? "%.0f лк" : "%.0fлк", l);
  return n;
}

int uaSensorsText(char *b, int n, bool web)
{
  char o[5][20]; const int k = parts(o, web); int l = 0; b[0] = 0;
  for(int i = 0 ; i < k && l < n ; i++) l += snprintf(b + l, n - l, "%s%s", i ? web ? ", " : " " : "", o[i]);
  return k;
}

// Місце між індикаторами зліва й Wi-Fi чи батареєю справа. Не влазить усе: сторінки по 4 секунди.
void uaSensorsDraw(bool volts)
{
  char o[5][20]; const int k = parts(o, false); if(!k) return;
  const int x0 = 115, x1 = volts ? 221 : 259;
  spr.setTextColor(TH.batt_voltage); spr.setTextDatum(TC_DATUM);
  char pg[5][48]; int n = 0;
  for(int i = 0 ; i < k ; i++)
  {
    char s[48];
    if(n) { snprintf(s, sizeof(s), "%s %s", pg[n - 1], o[i]); if(spr.textWidth(s, FONT_SMALL) <= x1 - x0) { strcpy(pg[n - 1], s); continue; } }
    strcpy(pg[n++], o[i]);
  }
  spr.drawString(pg[n > 1 ? millis() / 5000 % n : 0], (x0 + x1) / 2, -1, FONT_SMALL);
}
