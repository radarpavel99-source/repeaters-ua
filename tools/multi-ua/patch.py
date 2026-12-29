"""Готує вихідні коди MeshCore й RNode до мультипрошивки: python3 patch.py mc|rn|mt ТЕКА. Кожна заміна обов'язкова: якщо код змінився, збірка зупиняється."""
import sys, pathlib, shutil, re
H = pathlib.Path(__file__).resolve().parent; K, D = sys.argv[1], pathlib.Path(sys.argv[2])
def sub(f, *L):
    p = D / f; s = p.read_text(encoding='utf-8')
    for a, b, *n in L:
        n = n[0] if n else 1; assert s.count(a) == n, (f, a, s.count(a)); s = s.replace(a, b)
    p.write_text(s, encoding='utf-8')
WRAP = '-Wl,--wrap=nvs_flash_init -Wl,--wrap=nvs_flash_erase -Wl,--wrap=nvs_flash_deinit -Wl,--wrap=nvs_open'
CSV = H / 'partitions.csv'

if K == 'mt':  # Meshtastic: сховище лишається на старому місці, потрібне тільки повернення в меню
    shutil.copy(H / 'common/multi_slot.cpp', D / 'src/platform/esp32/multi_slot.cpp')
    p = D / 'variants/esp32s3/heltec_v3/platformio.ini'; s = p.read_text(); a = 'board_build.partitions = default_8MB.csv'; assert s.count(a) == 1
    p.write_text(s.replace(a, f'board_build.partitions = {CSV}\nboard_build.app_partition_name = meshtas'))
elif K == 'mc':
    shutil.copy(H / 'common/multi_slot.cpp', D / 'examples/companion_radio/multi_slot.cpp'); shutil.copy(H / 'common/ua_font.h', D / 'src/helpers/ui/ua_font.h')
    sub('examples/companion_radio/main.cpp', ('SPIFFS.begin(true);', 'SPIFFS.begin(true, "/spiffs", 10, "fs_mc");'))
    sub('src/helpers/ui/SSD1306Display.h',
        ('  void print(const char* str) override;', '  void print(const char* str) override;\n  void translateUTF8ToBlocks(char* dest, const char* src, size_t dest_size) override;\n  void drawTextEllipsized(int x, int y, int max_width, const char* str) override;'),
        ('  uint8_t _color;', '  uint8_t _color;\n  uint8_t _sz = 1;'))
    sub('src/helpers/ui/SSD1306Display.cpp',
        ('#include "SSD1306Display.h"\n', '#include "SSD1306Display.h"\n#include "ua_font.h"\n\n// Один знак UTF-8; 0xDB — знак, якого в шрифті немає\nstatic uint16_t uaNext(const char*& s) {\n  uint8_t c = *s++;\n  int n = c < 0xC0 ? 0 : c < 0xE0 ? 1 : c < 0xF0 ? 2 : 3;\n  if (!n) return c;\n  uint32_t u = c & (0x3F >> n);\n  while (n && (*s & 0xC0) == 0x80) { u = u << 6 | (*s++ & 0x3F); n--; }\n  return n || u > 0xFFFF ? 0xDB : u;\n}\nstatic const uint8_t* uaGlyph(uint16_t c) {\n  int a = 0, b = UA_FONT_N - 1;\n  while (a <= b) { int m = (a + b) / 2; if (UA_FONT[m].c == c) return UA_FONT[m].col; if (UA_FONT[m].c < c) a = m + 1; else b = m - 1; }\n  return nullptr;\n}\n'),
        ('  display.setTextSize(1);\n', '  setTextSize(1);\n'), ('  display.setTextSize(sz);', '  _sz = sz;\n  display.setTextSize(sz);'),
        ('  display.print(str);', '''  while (*str) {
    uint16_t c = uaNext(str);
    const uint8_t* g = c >= 0x100 || c == 0xAB || c == 0xBB || c == 0xB0 ? uaGlyph(c) : nullptr;
    if (!g) { display.write(c < 0x100 ? (uint8_t)c : 0xDB); continue; }
    int x = display.getCursorX(), y = display.getCursorY();
    if (x + 6 * _sz > width()) { x = 0; y += 8 * _sz; }
    for (int i = 0; i < 5; i++) for (int j = 0; j < 8; j++) if (g[i] >> j & 1) display.fillRect(x + i * _sz, y + j * _sz, _sz, _sz, _color);
    display.setCursor(x + 6 * _sz, y);
  }'''),
        ('''  int16_t x1, y1;
  uint16_t w, h;
  display.getTextBounds(str, 0, 0, &x1, &y1, &w, &h);
  return w;
}''', '''  int n = 0;
  while (*str) { uaNext(str); n++; }
  return n * 6 * _sz;
}

void SSD1306Display::translateUTF8ToBlocks(char* dest, const char* src, size_t dest_size) {
  size_t j = 0;
  while (*src) {
    const char* p = src;
    uint16_t c = uaNext(src);
    size_t n = src - p;
    if (c < 0x80) { if (c < 32 || j + 1 >= dest_size) { if (c < 32) continue; break; } dest[j++] = c; }
    else if (uaGlyph(c)) { if (j + n >= dest_size) break; memcpy(dest + j, p, n); j += n; }
    else { if (j + 1 >= dest_size) break; dest[j++] = '\\xDB'; }
  }
  dest[j] = 0;
}

void SSD1306Display::drawTextEllipsized(int x, int y, int max_width, const char* str) {
  setCursor(x, y);
  if (getTextWidth(str) <= max_width) { print(str); return; }
  int n = max_width / (6 * _sz) - 3;   // стільки знаків влізе разом із трикрапкою
  char t[256];
  size_t j = 0;
  while (*str && n-- > 0) { const char* p = str; uaNext(str); size_t k = str - p; if (j + k + 4 > sizeof(t)) break; memcpy(t + j, p, k); j += k; }
  strcpy(t + j, "...");
  print(t);
}'''))
    sub('platformio.ini', ('LORA_FREQ=869.618', 'LORA_FREQ=433.650'), ('LORA_BW=62.5', 'LORA_BW=250'), ('LORA_SF=8', 'LORA_SF=11'))  # плата на 433 МГц: перша передача має бути у своєму діапазоні
    U = 'src/helpers/ui/companion-new/UITask.cpp'
    # Приватність: увімкнена з першого запуску, знімається на екрані плати або командою 0x70 із застосунку «Репітери»
    shutil.copy(H / 'common/multi_priv.h', D / 'src/helpers/ui/multi_priv.h')
    M = 'examples/companion_radio/MyMesh.cpp'
    sub(M, ('  } else if (cmd_frame[0] == CMD_SEND_SELF_ADVERT) {\n    mesh::Packet* pkt;\n', """  } else if (cmd_frame[0] == 0x70) { // 0x70 — стан, 0x70 0/1 — зняти чи ввімкнути приватність
    if (len >= 2) multiPrivSet(cmd_frame[1] != 0);
    out_frame[0] = 0x70; out_frame[1] = multiPriv();
    _serial->writeFrame(out_frame, 2);
  } else if (cmd_frame[0] == CMD_SEND_SELF_ADVERT && multiPriv()) {
    writeErrFrame(ERR_CODE_BAD_STATE); // плата себе не оголошує
  } else if (cmd_frame[0] == CMD_SEND_SELF_ADVERT) {
    mesh::Packet* pkt;
"""),
        ('if (_prefs.advert_loc_policy == ADVERT_LOC_NONE) {', 'if (multiPriv() || _prefs.advert_loc_policy == ADVERT_LOC_NONE) {', 2),
        ('  if (data[0] == REQ_TYPE_GET_TELEMETRY_DATA) {', '  if (multiPriv()) return 0; // на запити про заряд, датчики й місце не відповідає\n  if (data[0] == REQ_TYPE_GET_TELEMETRY_DATA) {'),
        ('  return _prefs.isRepeatEn();\n', '  return _prefs.isRepeatEn() && !multiPriv();\n'),
        ('  addChannel("Public", PUBLIC_GROUP_PSK);', '  if (!multiPriv()) addChannel("Public", PUBLIC_GROUP_PSK);'))
    s = (D / M).read_text(); i = s.index('#include'); (D / M).write_text(s[:i] + '#include "helpers/ui/multi_priv.h"\n' + s[i:])
    sub('examples/companion_radio/main.cpp', ('  bluetooth_interface.begin(', '  static char anon[8]; // назва плати в ефір Bluetooth не йде\n  if (multiPriv()) { prefix = BLE_NAME_PREFIX; mesh::Utils::toHex(anon, the_mesh.self_id.pub_key, 2); ble_name = anon; }\n  bluetooth_interface.begin('))
    s = (D / 'examples/companion_radio/main.cpp').read_text(); (D / 'examples/companion_radio/main.cpp').write_text('#include "helpers/ui/multi_priv.h"\n' + s)
    s = (D / U).read_text(); (D / U).write_text('#include "../multi_priv.h"\n' + s)
    sub(U, ('    ADVERT,\n', '    ADVERT,\n    PRIV,\n'),
        ('    } else if (_page == HomePage::ADVERT) {\n', """    } else if (_page == HomePage::PRIV) {
      display.setColor(UIColor::secondary_txt);
      display.drawTextCentered(display.width() / 2, 20, multiPriv() ? "Приватність: так" : "Приватність: НІ");
      display.drawTextCentered(display.width() / 2, 32, multiPriv() ? "Плата не називається" : "Можна назватися");
      display.drawTextCentered(display.width() / 2, 64 - 11, multiPriv() ? "Зняти: " PRESS_LABEL : "Увімкн.: " PRESS_LABEL);
    } else if (_page == HomePage::ADVERT) {
"""),
        ('    if (c == KEY_ENTER && _page == HomePage::ADVERT) {\n', """    if (c == KEY_ENTER && _page == HomePage::PRIV) {
      multiPrivSet(!multiPriv());
      _task->showAlert(multiPriv() ? "Приватно" : "Приватність знято", 1500);
      return true;
    }
    if (c == KEY_ENTER && _page == HomePage::ADVERT && multiPriv()) {
      _task->showAlert("Приватність: ні", 1500);
      return true;
    }
    if (c == KEY_ENTER && _page == HomePage::ADVERT) {
"""),
        ('if (_node_prefs->advert_loc_policy == ADVERT_LOC_NONE) {', 'if (multiPriv() || _node_prefs->advert_loc_policy == ADVERT_LOC_NONE) {'))
    sub(U, ('PRESS_LABEL "long press"', 'PRESS_LABEL "тримайте"'), ('"%luh"', '"%luг"', 2), ('"%lum"', '"%luхв"', 2), ('"%lus"', '"%luс"', 2), ('"%ds"', '"%dс"', 2), ('"%dm"', '"%dхв"', 2), ('"%dh"', '"%dг"', 2),
        ('"%02d/%02d/%02d"', '"%02d.%02d.%02d"'), ('"%02d/%02d/%d"', '"%02d.%02d.%d"'), ('"--/--/--"', '"--.--.--"'), ('"--/--/----"', '"--.--.----"'),
        ('"MSG:%d"', '"Листів:%d"'), ('"< Connected >"', '"< Під\'єднано >"', 3), ('"Pin:%lu"', '"PIN:%lu"', 2), ('"Unread Msg: %d"', '"Нових: %d"'), ('"MSG: %d"', '"Нові:%d"'),
        ('"No recent adverts"', '"Нікого не чути"'), ('"FQ: %06.3f   SF: %d"', '"Част:%07.3f  SF:%d"'), ('"BW: %03.2f     CR: %d"', '"Смуга:%.2f  CR:%d"'), ('"TX: %ddBm"', '"Потужність: %d дБм"'), ('"Noise floor: %d"', '"Шум: %d дБм"'),
        ('"toggle: " PRESS_LABEL', '"Увімк/вимк: " PRESS_LABEL'), ('"advert: " PRESS_LABEL', '"Назватися: " PRESS_LABEL'), ('"no fix"', '"немає"'), ('"gps off(hw)"', '"GPS вимк(плата)"'), ('"gps off(sw)"', '"GPS вимк(меню)"'), ('"gps off"', '"GPS вимкнено"'), ('"gps on"', '"GPS увімкнено"'),
        ('"active" : "sleep"', '"працює" : "спить"'), ('"Can\'t access GPS"', '"GPS не знайдено"'), ('"sat"', '"супутники"'), ('"pos"', '"місце"'), ('"alt"', '"висота"'), ('"No sensor readings"', '"Датчиків немає"'),
        ('"voltage"', '"напруга"'), ('"current"', '"струм"'), ('"temperature"', '"температура"'), ('"humidity"', '"вологість"'), ('"pressure"', '"тиск"'), ('"altitude"', '"висота"'), ('"power"', '"потужність"'), ('"unk"', '"інше"'),
        ('"discover: " PRESS_LABEL', '"Шукати: " PRESS_LABEL'), ('"hibernating..."', '"Вимикаюсь..."'), ('"hibernate:" PRESS_LABEL', '"Вимкнути: " PRESS_LABEL'), ('"Recent adverts"', '"Кого чути"'), ('"Repeater disc"', '"Ретранслятори"'),
        ('"Advert sent!"', '"Надіслано"'), ('"Advert failed.."', '"Не вийшло"'), ('"(D) %s:"', '"(прямо) %s:"'), ('"Unread: %d"', '"Нові: %d"'), ('"Low Battery."', '"Батарея сіла"'), ('"Shutting Down!"', '"Вимикаюсь"'),
        ('"GPS: Enabled" : "GPS: Disabled"', '"GPS увімкнено" : "GPS вимкнено"'), ('"Buzzer: OFF" : "Buzzer: ON"', '"Звук вимкнено" : "Звук увімкнено"'))
    p = D / 'variants/heltec_v3/platformio.ini'; s = p.read_text(); i = s.index('[env:Heltec_v3_companion_radio_ble]'); j = s.index('[env:', i + 5); b = s[i:j]
    for a, c in (('  -D ENABLE_WIFI_INTERFACE\n', f'  -D UI_MSG_PREVIEW_SIZE=168\n  -D MULTI_NVS=\'"nvs_mc"\'\n  -D MULTI_MAC=4\n  -D MULTI_PRIV\n  {WRAP}\n'), ('  +<helpers/wifi/*.cpp>\n', ''), ('build_flags =', f'board_build.partitions = {CSV}\nboard_build.app_partition_name = meshcore\nbuild_flags =')):
        assert b.count(a) == 1, a; b = b.replace(a, c)
    p.write_text(s[:i] + b + s[j:])
elif K == 'rn':
    shutil.copy(H / 'common/multi_slot.cpp', D / 'multi_slot.cpp')
    s = (D / 'Boards.h').read_text(); i = s.index('#elif BOARD_MODEL == BOARD_HELTEC32_V3'); j = s.index('#elif', i + 5); b = s[i:j]
    for a, c in (('#define HAS_WIFI true', '#define HAS_WIFI false'), ('#define HAS_CONSOLE true', '#define HAS_CONSOLE false')): assert b.count(a) == 1; b = b.replace(a, c)
    (D / 'Boards.h').write_text(s[:i] + b + s[j:])
    # Плата записує свій паспорт сама: інакше потрібен комп'ютер із rnodeconf. Перевірку хешу вимкнено, бо збірка власна.
    sub('Device.h', ('  #if VALIDATE_FIRMWARE\n', '  #if VALIDATE_FIRMWARE && !defined(MULTI_NVS)\n'))
    sub('RNode_Firmware.ino', ('void setup() {\n  #if MCU_VARIANT == MCU_ESP32\n    boot_seq();\n    EEPROM.begin(EEPROM_SIZE);\n', '''static void multi_provision() {
  if (EEPROM.read(eeprom_addr(ADDR_INFO_LOCK)) == INFO_LOCK_BYTE) return;
  uint8_t m[6]; esp_efuse_mac_get_default(m);
  char d[CHECKSUMMED_SIZE] = {(char)PRODUCT_H32_V3, (char)MODEL_C5, 1, (char)m[2], (char)m[3], (char)m[4], (char)m[5], 0x68, 0x00, 0x00, 0x00};
  for (int i = 0; i < CHECKSUMMED_SIZE; i++) EEPROM.write(eeprom_addr(ADDR_PRODUCT + i), d[i]);
  unsigned char *h = MD5::make_hash(d, CHECKSUMMED_SIZE);
  for (int i = 0; i < 16; i++) EEPROM.write(eeprom_addr(ADDR_CHKSUM + i), h[i]);
  free(h);
  EEPROM.write(eeprom_addr(ADDR_CONF_BT), BT_ENABLE_BYTE); // без кабелю інакше не під'єднатися
  EEPROM.write(eeprom_addr(ADDR_INFO_LOCK), INFO_LOCK_BYTE);
  EEPROM.commit();
}

void setup() {
  #if MCU_VARIANT == MCU_ESP32
    boot_seq();
    EEPROM.begin(EEPROM_SIZE);
    multi_provision();
'''))
    shutil.copy(H / 'common/ua_font.h', D / 'ua_font.h'); shutil.copy(H / 'common/ua_box.h', D / 'ua_box.h')
    p = D / 'Display.h'; s = p.read_text()
    for n, t in {'boot': '"Запускаюсь"', 'fw_update': '"Прошиваюсь"', 'fw_corrupt': '"Прошивка", "пошкоджена"', 'no_radio': '"Радіо", "не знайдено"', 'conf_missing': '"Немає", "налаштувань"', 'pairing': '"Код PIN"', 'online': '"Радіо", "працює"', 'checks': '"Перевірку", "пройдено"', 'nfr': '"Готово", "до роботи"', 'hwok': '"Чекаю", "програму"', 'console_active': '"Консоль"', 'version': '"Версія"'}.items():
        s, k = re.subn(r'disp_area\.drawBitmap\(0, (\w+), bm_%s, disp_area\.width\(\), 27, SSD1306_WHITE, SSD1306_BLACK\)' % n, lambda m: f'uaBox({m[1]}, {t})', s); assert k, n
    for q, r in (('disp_area.print("On");', 'uaDraw(1, 8, "Є", SSD1306_WHITE);'), ('disp_area.print("Airtime:");', 'uaDraw(2, 16, "Передача:", SSD1306_WHITE);'), ('disp_area.print("Channel");', 'uaDraw(2, 40, "Канал зайн.:", SSD1306_BLACK);'), ('disp_area.print("Load:");', ''), ('GFXcanvas1 disp_area(64, 64);', 'GFXcanvas1 disp_area(64, 64);\n#include "ua_box.h"')):
        assert s.count(q) >= 1, q; s = s.replace(q, r)
    p.write_text(s)
    sub('RNode_Firmware.ino', ('static void multi_provision() {', 'void update_csma_parameters();\nstatic void multi_provision() {'))
    (D / 'platformio.ini').write_text(f'''[platformio]
src_dir = .
[env:rnode]
platform = espressif32@6.11.0
framework = arduino
board = heltec_wifi_lora_32_V3
board_build.partitions = {CSV}
board_build.app_partition_name = rnode
build_src_filter = +<*.ino> +<*.cpp> -<.pio/>
build_flags = -DBOARD_MODEL=0x3A -DMULTI_NVS='"nvs_rn"' -DMULTI_MAC=8 {WRAP}
lib_deps =
  adafruit/Adafruit SSD1306@^2.5.0
  adafruit/Adafruit GFX Library@^1.11.0
  rweather/Crypto@^0.4.0
''')
