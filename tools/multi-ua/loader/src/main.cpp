// Меню вибору прошивки для Heltec V3. Коротке натискання — далі, довге — запустити, без натискань стартує остання.
#include <Arduino.h>
#include <U8g2lib.h>
#include <Wire.h>
#include <esp_ota_ops.h>
#include <esp_partition.h>
#include <esp_system.h>
#include <nvs.h>
#include <nvs_flash.h>

#define BTN 0
#define VEXT 36
#define WAIT_MS 5000

struct App { esp_partition_subtype_t slot; const char *name, *info; };
static const App APPS[] = {
    {ESP_PARTITION_SUBTYPE_APP_OTA_0, "Meshtastic", "чат, українське меню"},
    {ESP_PARTITION_SUBTYPE_APP_OTA_1, "MeshCore", "чат, інша мережа"},
    {ESP_PARTITION_SUBTYPE_APP_OTA_2, "RNode", "радіо для Reticulum"},
    {ESP_PARTITION_SUBTYPE_APP_OTA_3, "Сканер 433 МГц", "лише слухає ефір"},
};
static const int N = sizeof(APPS) / sizeof(APPS[0]);

U8G2_SSD1306_128X64_NONAME_F_HW_I2C oled(U8G2_R0, 21, 18, 17);
static int cur = 0;

static int load()
{
    int32_t v = 0; nvs_handle_t h;
    if (nvs_flash_init_partition("nvs_menu") != ESP_OK) { nvs_flash_erase_partition("nvs_menu"); nvs_flash_init_partition("nvs_menu"); }
    if (nvs_open_from_partition("nvs_menu", "menu", NVS_READONLY, &h) == ESP_OK) { nvs_get_i32(h, "last", &v); nvs_close(h); }
    return v >= 0 && v < N ? v : 0;
}
static void save(int v)
{
    nvs_handle_t h; if (v == load()) return;
    if (nvs_open_from_partition("nvs_menu", "menu", NVS_READWRITE, &h) == ESP_OK) { nvs_set_i32(h, "last", v); nvs_commit(h); nvs_close(h); }
}
static void draw(uint32_t left, const char *msg)
{
    oled.clearBuffer();
    oled.setFont(u8g2_font_6x12_t_cyrillic);
    for (int i = 0; i < N; i++) {
        int y = 10 + i * 11;
        if (i == cur) { oled.drawBox(0, y - 9, 128, 11); oled.setDrawColor(0); }
        oled.drawUTF8(4, y, APPS[i].name); oled.setDrawColor(1);
    }
    oled.setFont(u8g2_font_5x8_t_cyrillic); oled.drawUTF8(0, 52, msg ? msg : APPS[cur].info);
    if (!msg) { oled.drawUTF8(0, 60, "PRG: далі, довго: пуск"); oled.drawBox(0, 62, 128 * left / WAIT_MS, 2); }
    oled.sendBuffer();
}
/** Хто зібрав: показуємо перед меню, кнопка пропускає. */
static void sign()
{
    oled.clearBuffer(); oled.setFont(u8g2_font_6x12_t_cyrillic); oled.drawUTF8(13, 14, "Українська збірка");
    oled.setFont(u8g2_font_10x20_t_cyrillic); oled.drawUTF8(14, 38, "PavelRadar");
    oled.setFont(u8g2_font_5x8_t_cyrillic); oled.drawUTF8(24, 58, "мультипрошивка 3"); oled.sendBuffer();
    for (uint32_t t = millis(); millis() - t < 1500 && digitalRead(BTN);) delay(10);
}
/** true — плата йде на перезапуск у вибрану прошивку. */
static bool start(int i)
{
    const esp_partition_t *p = esp_partition_find_first(ESP_PARTITION_TYPE_APP, APPS[i].slot, NULL);
    if (!p || esp_ota_set_boot_partition(p) != ESP_OK) return false; // образ перевіряється тут
    save(i); esp_restart(); return true;
}
void setup()
{
    pinMode(BTN, INPUT_PULLUP); delay(5);
    cur = load();
    // Прошивка перезапустилася сама (записали налаштування) — вертаємося в неї без меню
    if (esp_reset_reason() == ESP_RST_SW && digitalRead(BTN)) start(cur);
    pinMode(VEXT, OUTPUT); digitalWrite(VEXT, LOW); delay(50);
    oled.setBusClock(400000); oled.begin(); oled.enableUTF8Print();
    if (digitalRead(BTN)) sign();
    uint32_t t0 = millis(), dn = 0; bool was = !digitalRead(BTN), skip = was; // кнопку ще тримають після пробудження
    for (;;) {
        bool b = !digitalRead(BTN); uint32_t t = millis();
        if (b) t0 = t;
        if (b && !was) dn = t;
        if (b && !skip && t - dn > 700) break;
        if (!b && was) { if (!skip && t - dn > 25) cur = (cur + 1) % N; skip = false; }
        was = b; if (t - t0 >= WAIT_MS) break;
        draw(WAIT_MS - (t - t0), NULL); delay(10);
    }
    draw(0, "Запускаю..."); start(cur);
    draw(0, "Не записано на плату"); delay(2500); esp_restart();
}
void loop() {}
