// Сканер ефіру для Heltec V3 (433 МГц): рівень сигналу по частотах на екрані. Нічого не передає.
#include <Arduino.h>
#include <RadioLib.h>
#include <SPI.h>
#include <U8g2lib.h>
#include <Wire.h>

#define BTN 0
#define VEXT 36
static const int W = 128;
struct Band { float a, b, rxbw; const char *name; };
static const Band BANDS[] = {
    {430.0, 440.0, 78.2, "430-440"},      // увесь аматорський діапазон
    {433.05, 434.79, 19.5, "433,05-434,79"}, // брелоки, датчики, LoRa
    {433.0, 433.25, 9.7, "433,0-433,25"},  // навколо 433,125
};
static const int NB = sizeof(BANDS) / sizeof(BANDS[0]);

SPIClass spi(FSPI);
SX1262 radio = new Module(8, 14, 12, 13, spi);
U8G2_SSD1306_128X64_NONAME_F_HW_I2C oled(U8G2_R0, 21, 18, 17);
static int band = 0; static int16_t now_[W], peak[W];

static void text(int y, const char *s) { oled.setFont(u8g2_font_5x8_t_cyrillic); oled.drawUTF8(0, y, s); }
static void clearAll() { for (int i = 0; i < W; i++) now_[i] = peak[i] = -130; }
static float freq(int i) { return BANDS[band].a + (BANDS[band].b - BANDS[band].a) * i / (W - 1); }
static void setBand() { radio.standby(); radio.setRxBandwidth(BANDS[band].rxbw); clearAll(); }
static int bar(int v) { return constrain((v + 125) * 40 / 75, 0, 40); } // −125…−50 дБм на 40 точок

static void draw(int at)
{
    char t[64]; int m = 0; for (int i = 1; i < W; i++) if (peak[i] > peak[m]) m = i;
    oled.clearBuffer(); snprintf(t, sizeof t, "%s МГц", BANDS[band].name); text(7, t);
    snprintf(t, sizeof t, "Пік %.3f  %d дБм", freq(m), peak[m]); for (char *c = t; *c; c++) if (*c == '.') *c = ',';
    if (peak[m] > -130) text(16, t);
    for (int i = 0; i < W; i++) { int h = bar(now_[i]); if (h) oled.drawVLine(i, 62 - h, h); oled.drawPixel(i, 62 - bar(peak[i])); }
    oled.drawPixel(at, 63); oled.sendBuffer();
}
/** Коротко — інший діапазон, довго — стерти піки. */
static bool button()
{
    static bool was = false, done = false; static uint32_t t0 = 0; bool b = !digitalRead(BTN); uint32_t t = millis(); bool r = false;
    if (b && !was) { t0 = t; done = false; }
    if (b && !done && t - t0 > 700) { done = true; clearAll(); r = true; }
    if (!b && was && !done && t - t0 > 25) { band = (band + 1) % NB; setBand(); r = true; }
    was = b; return r;
}
void setup()
{
    pinMode(BTN, INPUT_PULLUP); pinMode(VEXT, OUTPUT); digitalWrite(VEXT, LOW); delay(50);
    oled.setBusClock(400000); oled.begin(); oled.clearBuffer(); text(12, "Сканер 433 МГц"); text(28, "Кнопка: діапазон"); text(38, "Довго: стерти піки"); text(48, "RST: до меню"); text(62, "Збірка: PavelRadar"); oled.sendBuffer();
    spi.begin(9, 11, 10, 8);
    int e = radio.beginFSK(433.5, 4.8, 5.0, 78.2, 0, 16, 1.8, false);
    if (e != RADIOLIB_ERR_NONE) { char t[40]; snprintf(t, sizeof t, "Радіо не відповідає: %d", e); oled.clearBuffer(); text(30, t); oled.sendBuffer(); for (;;) delay(1000); }
    radio.setDio2AsRfSwitch(true); delay(2000); setBand();
}
void loop()
{
    for (int i = 0; i < W; i++) {
        radio.setFrequency(freq(i)); radio.startReceive(); delay(BANDS[band].rxbw < 15 ? 3 : 2);
        int v = lroundf(radio.getRSSI(false)); radio.standby();
        now_[i] = v; if (v > peak[i]) peak[i] = v;
        if (button()) return;
        if (i % 32 == 31) draw(i);
    }
}
