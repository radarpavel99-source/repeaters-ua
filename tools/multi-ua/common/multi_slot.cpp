// Спільне для всіх прошивок набору: після наступного перезапуску плата повертається в меню, сховище й адреса Bluetooth у кожної свої.
#include <Arduino.h>
#include <esp_mac.h>
#include <esp_ota_ops.h>
#include <esp_partition.h>
#include <esp_system.h>
#include <nvs.h>
#include <nvs_flash.h>

#ifndef MULTI_MENU
// Викликається з initArduino(), раніше за Bluetooth, NVS і setup().
extern "C" bool verifyRollbackLater()
{
    const esp_partition_t *menu = esp_partition_find_first(ESP_PARTITION_TYPE_APP, ESP_PARTITION_SUBTYPE_APP_FACTORY, NULL);
    if (menu) esp_ota_set_boot_partition(menu);
#if MULTI_MAC
    uint8_t mac[6];
    if (esp_efuse_mac_get_default(mac) == ESP_OK) {
        mac[5] += MULTI_MAC; // телефон бачить іншу плату й не плутає ключі спарювання
        esp_base_mac_addr_set(mac);
    }
#endif
    return true;
}
#endif

#ifdef MULTI_NVS
// Без цього прошивки затирали б одна одній ключі Bluetooth і налаштування.
extern "C" {
// Непридатне сховище чистимо самі: інакше Arduino стер би перший розділ nvs, тобто ключі Meshtastic
esp_err_t __wrap_nvs_flash_init(void)
{
    esp_err_t e = nvs_flash_init_partition(MULTI_NVS);
    if (e != ESP_OK && nvs_flash_erase_partition(MULTI_NVS) == ESP_OK) e = nvs_flash_init_partition(MULTI_NVS);
    return e;
}
esp_err_t __wrap_nvs_flash_erase(void) { return nvs_flash_erase_partition(MULTI_NVS); }
esp_err_t __wrap_nvs_flash_deinit(void) { return nvs_flash_deinit_partition(MULTI_NVS); }
esp_err_t __wrap_nvs_open(const char *ns, nvs_open_mode_t m, nvs_handle_t *h) { return nvs_open_from_partition(MULTI_NVS, ns, m, h); }
}
#endif

#ifdef MULTI_PRIV
// Приватність MeshCore. Не записано нічого — отже, увімкнена.
static int8_t priv_ = -1;
bool multiPriv()
{
    if (priv_ < 0) {
        uint8_t open = 0; nvs_handle_t h;
        if (nvs_open("multi", NVS_READONLY, &h) == ESP_OK) { nvs_get_u8(h, "open", &open); nvs_close(h); priv_ = open != 1; }
        else return true; // сховище ще не відкрите або порожнє
    }
    return priv_;
}
void multiPrivSet(bool on)
{
    nvs_handle_t h;
    if (nvs_open("multi", NVS_READWRITE, &h) != ESP_OK) return;
    if (nvs_set_u8(h, "open", on ? 0 : 1) == ESP_OK && nvs_commit(h) == ESP_OK) priv_ = on;
    nvs_close(h);
}
#endif
