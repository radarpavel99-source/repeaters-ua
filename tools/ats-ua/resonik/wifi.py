"""Надійніше підключення до Wi-Fi. Викликає patch.py."""
def wifi(ed):
    ed('Network.cpp', [
    ('#define WIFI_TOTAL_TIMEOUT  30000\n#define WIFI_ATTEMPT_TIMEOUT  5000\n', '#define WIFI_TOTAL_TIMEOUT  50000\n#define WIFI_PROBE_TIMEOUT  5000\n#define WIFI_ATTEMPT_TIMEOUT  12000  // повільний роутер видає адресу довше за 5 с\n'),
    ('discoveryExpired || now - attemptStarted >= WIFI_ATTEMPT_TIMEOUT)', 'discoveryExpired || now - attemptStarted >= WIFI_PROBE_TIMEOUT)'),
    ('static uint32_t netStarted, attemptStarted;\n', '''static uint32_t netStarted, attemptStarted;
// Українська збірка: чому не вийшло й коли пробувати знову
static std::atomic<uint8_t> staReason{0};
static uint8_t netRound = 0, badPass = 0, netRetries = 0;
static bool noAddress = false, netWaiting = false, netFailed = false, netQuiet = false;
static uint32_t failedAt = 0;
static bool haveSaved();
static bool reasonPassword(uint8_t r) { return r == 2 || r == 14 || r == 15 || r == 202 || r == 204; }
'''),
    ('  String ssid, password;\n', '  String ssid, password, found;   // found: назва так, як її передає роутер\n'),
    ('static WiFiNetwork wifiNetworks[3];\n', '''static WiFiNetwork wifiNetworks[3];

static bool haveSaved() { for(auto &n : wifiNetworks) if(n.ssid.length()) return true; return false; }

// Клавіатура телефона додає пробіл і велику літеру: 2 збіг точний, 1 без них
static int ssidMatch(const String &saved, const String &air)
{
  if(!saved.length() || !air.length()) return 0;
  if(saved == air) return 2;
  String a = saved, b = air;
  a.trim(); b.trim();
  return a.length() && a.equalsIgnoreCase(b) ? 1 : 0;
}
'''),
    ('          for(int i = 0; i < count; ++i)\n            if(network.ssid.length() && WiFi.SSID(i) == network.ssid && WiFi.RSSI(i) > network.rssi)\n            {\n              wifiRememberAP(network, i);\n              savedSeen = true;\n            }\n',
     '''          int best = 0;
          for(int i = 0; i < count; ++i)
          {
            const int m = ssidMatch(network.ssid, WiFi.SSID(i));
            if(m && (m > best || (m == best && WiFi.RSSI(i) > network.rssi)))
            {
              best = m;
              wifiRememberAP(network, i);
              network.found = WiFi.SSID(i);
              savedSeen = true;
            }
          }
'''),
    ('          network.open = false;\n', '          network.open = false;\n          network.found = "";\n'),
    ('    case NetState::Connecting:\n      if(now - attemptStarted >= WIFI_ATTEMPT_TIMEOUT)\n      {\n        WiFi.disconnect();\n', '''    case NetState::Connecting:
    {
      // Хибний пароль видно відразу, чекати до кінця нема чого
      const bool bad = reasonPassword(staReason.load());
      if(bad || now - attemptStarted >= WIFI_ATTEMPT_TIMEOUT)
      {
        if(bad) ++badPass;
        else if(WiFi.STA.connected()) noAddress = true;
        WiFi.disconnect();
        if(badPass >= 4) { wifiConnectionFailed(); break; }
'''),
    ('        wifiTryNext();\n      }\n      break;\n\n    case NetState::Retry:\n      if(now - attemptStarted >= 1000) wifiStartScan();\n', '        wifiTryNext();\n      }\n      break;\n    }\n\n    case NetState::Retry:\n      if(now - attemptStarted >= 1000) { ++netRound; wifiStartScan(); }\n'),
    ('    case NetState::Idle:\n      break;\n', '''    case NetState::Idle:
      // Роутер міг увімкнутися пізніше. Паузи ростуть, бо пошук додає шуму прийому
      if(netWaiting && (activeNetMode == NET_CONNECT || activeNetMode == NET_AP_CONNECT) &&
         currentCmd == CMD_NONE && !audioSampling() && now - failedAt >= (netRetries < 2 ? 30000u : netRetries < 5 ? 120000u : 600000u))
      {
        failedAt = now;
        if(activeNetMode == NET_AP_CONNECT && WiFi.softAPgetStationNum()) break;   // не рвемо тих, хто вже зайшов
        if(netRetries < 250) ++netRetries;
        netWaiting = netFailed = false;
        netQuiet = true;
        wifiNewAttempt();
        wifiStartScan();
      }
      break;
'''),
    ('static void wifiStartScan();\n', 'static void wifiStartScan();\nstatic void wifiNewAttempt();\n'),
    ('  netState = NetState::Idle;\n  itIsTimeToWiFi = false;\n', '  netState = NetState::Idle;\n  netWaiting = netFailed = netQuiet = false;\n  netRetries = 0;\n  itIsTimeToWiFi = false;\n'),
    ('  if(netMode == NET_AP_ONLY || netMode == NET_AP_CONNECT) wifiInitAP();\n\n', '  if(netMode == NET_AP_ONLY || netMode == NET_AP_CONNECT) wifiInitAP();\n  WiFi.setMinSecurity(WIFI_AUTH_WPA_PSK);   // бібліотека відкидає старі роутери з WPA\n\n'),
    ('    netStarted = millis();\n    statusShow("Connecting to WiFi', '    wifiNewAttempt();\n    statusShow("Connecting to WiFi'),
    ('  WiFi.onEvent(wifiPowerLevelOnEvent, ARDUINO_EVENT_WIFI_STA_START);\n', '''  WiFi.onEvent(wifiPowerLevelOnEvent, ARDUINO_EVENT_WIFI_STA_START);
  WiFi.onEvent([](WiFiEvent_t, WiFiEventInfo_t info) {
    const uint8_t r = info.wifi_sta_disconnected.reason;
    if(r != 8) staReason = r;                 // 8: відключились самі
  }, ARDUINO_EVENT_WIFI_STA_DISCONNECTED);
'''),
    ('static void wifiStartScan()\n{\n', '''static void wifiNewAttempt()
{
  netStarted = millis();
  netRound = badPass = scanFails = 0;
  scanOk = savedSeen = noAddress = false;
  staReason = 0;
}

// Меню шукає мережі саме: фонове підключення не повинне забирати його пошук
void netPauseConnect()
{
  if(WiFi.status() == WL_CONNECTED || WiFi.getMode() == WIFI_MODE_NULL) return;
  if(netState == NetState::Online) esp_sntp_stop();
  if(netState != NetState::Idle)
  {
    netState = NetState::Idle;
    netWaiting = activeNetMode != NET_SYNC;
    failedAt = millis();
  }
  WiFi.setAutoReconnect(false);
  esp_wifi_scan_stop();
  WiFi.disconnect();
  statusShow(nullptr);
}

bool netGaveUp() { return netFailed; }

const char *netFailText()
{
  static char t[40];
  const uint8_t r = staReason.load();
  if(!haveSaved()) return "No network saved";
  if(!scanOk) return "Wi-Fi scan did not work";
  if(badPass) return "Wrong Wi-Fi password";
  if(r == 210 || r == 211) return "Router security not supported";
  if(noAddress) return "The router gave no address";
  if(!savedSeen) return "Saved network not found";
  if(!r) return "Saved network did not answer";
  snprintf(t, sizeof(t), "Router refused, code %u", r);
  return t;
}

static void wifiStartScan()
{
'''),
    ('network.ssid.length() && !network.tried && network.channel &&', 'network.ssid.length() && !network.tried && (network.channel || netRound) &&'),
    ('  const char *password = best->open || !best->password.length() ? nullptr : best->password.c_str();\n  WiFi.begin(best->ssid.c_str(), password, best->channel, best->bssid);\n', '''  staReason = 0;
  String pw = best->password;
  if(netRound & 1) pw.trim();                 // кожна друга спроба без випадкових пробілів
  const char *password = best->open || !pw.length() ? nullptr : pw.c_str();
  const String &name = best->found.length() ? best->found : best->ssid;
  // Далі не тримаємось однієї точки: роутер із кількома точками сам дасть потрібну,
  // а прихована мережа чи та, що не потрапила в пошук, теж знайдеться
  if(netRound & 1 || !best->channel) WiFi.begin(name.c_str(), password);
  else WiFi.begin(name.c_str(), password, best->channel, best->bssid);
'''),
    ('  netState = NetState::Online;\n  if(activeNetMode == NET_SYNC)\n', '  netState = NetState::Online;\n  netWaiting = netFailed = netQuiet = false;\n  netRetries = 0;\n  if(activeNetMode == NET_SYNC)\n'),
    ('static void wifiConnectionFailed()\n{\n', 'static void wifiConnectionFailed()\n{\n  const char *why = netFailText();\n  const bool quiet = netQuiet;\n'),
    ('  // R9: say why, so a report tells what happened\n  const char *why = !scanOk ? "Wi-Fi scan did not work" :\n                    !savedSeen ? "Saved network not found" : "Saved network did not answer";\n', '''  netFailed = true;
  netWaiting = activeNetMode != NET_SYNC && haveSaved();
  failedAt = millis();
  if(quiet) return;                           // повторні спроби мовчки
'''),
    ])
    ed('Common.h', [('bool netTickTime();\n', 'bool netTickTime();\nvoid netPauseConnect();\nbool netGaveUp();\nconst char *netFailText();\n')])
    ed('WifiSetup.cpp', [
    ('static void startScan()\n{\n', 'static void startScan()\n{\n  netPauseConnect();\n'),
    ('    if(now - stateTime > 25000)\n', '    if(netGaveUp() || now - stateTime > 60000)\n'),
    ('  spr.drawString(view, 10, 41, uiFont(true));\n  int cx = 10 + (passLen ? spr.textWidth(view, uiFont(true)) : 0);', '  if(passLen) spr.drawRaw(view, 10, 41, uiFont(true)); else spr.drawString(view, 10, 41, uiFont(true));\n  int cx = 10 + (passLen ? spr.widthRaw(view, uiFont(true)) : 0);'),
    ('    spr.drawString(name, 38, y + rh / 2, uiFont(true));', '    spr.drawRaw(name, 38, y + rh / 2, uiFont(true));'),
    ('spr.drawString(ssid, 160, 96, uiFont(true));', 'spr.drawRaw(ssid, 160, 96, uiFont(true));'),
    ('      spr.drawString(savedTried ? "The saved password did not work," : "Wrong password, or the network is too weak", 160, 96, uiFont(true));\n', '      spr.drawString(netFailText(), 160, 96, uiFont(true));\n'),
    ('      if(savedTried) spr.drawString("or the network is too weak", 160, 114, uiFont(true));\n', '      spr.drawString("The radio sees 2.4 GHz networks only", 160, 114, uiFont(true));\n'),
    ])
