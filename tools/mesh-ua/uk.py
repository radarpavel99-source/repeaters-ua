#!/usr/bin/env python3
"""Українське меню для Meshtastic: замінює написи на екрані в коді прошивки перед збіркою.
Запуск: python3 uk.py <тека firmware>. Якщо напису вже немає в коді (інша версія), збірка зупиняється."""
import re, sys, pathlib

G, M, U = 'graphics/', 'modules/', 'graphics/draw/'
T = {
U + 'MenuHandler.cpp': {
 'Back': 'Назад', 'OK': 'OK', 'Got it!': 'Зрозуміло', 'No': 'Ні', 'Yes': 'Так', 'Confirm': 'Так', 'Finish': 'Готово',
 'Welcome to Meshtastic!\\nSwipe to navigate and\\nlong press to select\\nor open a menu.': 'Вітає Meshtastic!\\nГортайте пальцем,\\nдовгий дотик -\\nвибір або меню.',
 'Welcome to Meshtastic!\\nClick to navigate and\\nlong press to select\\nor open a menu.': 'Вітає Meshtastic!\\nКоротко - гортати,\\nдовго - вибрати\\nабо меню.',
 'Welcome to Meshtastic!\\nUse the Select button\\nto open menus\\nand make selections.': 'Вітає Meshtastic!\\nКнопка вибору\\nвідкриває меню\\nй вибирає.',
 'LoRa Actions': 'Радіо LoRa', 'Device Role': 'Роль плати', 'Radio Preset': 'Режим радіо', 'Frequency Slot': 'Слот частоти', 'LoRa Region': 'Регіон LoRa', 'Set the LoRa region': 'Виберіть регіон',
 'Client': 'Клієнт', 'Client Mute': 'Без ретрансляції', 'Lost and Found': 'Пошук плати', 'Tracker': 'Трекер', 'Slot 0 (Auto)': 'Слот 0 (авто)', 'Slot %lu': 'Слот %lu',
 '12-hour': '12 годин', '24-hour': '24 години', 'Time Format': 'Формат часу', 'Digital': 'Цифровий', 'Analog': 'Стрілки', 'Which Face?': 'Вигляд годинника', 'Clock Face': 'Вигляд', 'Clock Action': 'Годинник', 'Timezone': 'Часовий пояс', 'Pick Timezone': 'Часовий пояс', 'EU/Eastern': 'Київ, схід ЄС', 'EU/Central': 'Центр ЄС', 'EU/Western': 'Захід ЄС',
 'Reply': 'Відповісти', 'View Chats': 'Вибрати чат', 'Unmute Channel': 'Увімкнути звук', 'Mute Channel': 'Без звуку', 'Delete': 'Видалити', 'Read Aloud': 'Прочитати', 'Message Action': 'Повідомлення', 'Message': 'Лист',
 'With Preset': 'Шаблоном', 'With Freetext': 'Своїм текстом', 'Reply to Channel': 'Відповідь у групу', 'Reply to DM': 'Відповідь особисто', 'Reply to Last Msg': 'Відповідь на лист',
 'Delete Oldest': 'Найстаріше', 'Delete This Chat': 'Цей чат', 'Delete All': 'Усі', 'Delete All Chats': 'Усі чати', 'Delete Messages': 'Що видалити?', 'View All Chats': 'Усі чати', '#Ch%d': '#Кн%d', 'Node %08X': 'Нода %08X', 'Select Conversation': 'Виберіть чат',
 'Temporarily Mute': 'Тиша на час', 'Unmute': 'Увімкнути звук', 'Toggle Backlight': 'Підсвітка', 'Sleep Screen': 'Вимкнути екран', 'Send Position': 'Надіслати місце', 'Send Node Info': 'Показатися нодам', 'Home Action': 'Головна', 'Home': 'Головна', 'Position\\nSent': 'Місце\\nнадіслано', 'Node Info\\nSent': 'Дані плати\\nнадіслано',
 'New Preset Msg': 'Лист із шаблону', 'New Preset': 'Шаблон', 'New Freetext Msg': 'Новий лист',
 'Notifications': 'Звук сповіщень', 'Display Options': 'Екран', 'Bluetooth Toggle': 'Bluetooth', 'WiFi Toggle': 'WiFi', 'Power': 'Живлення', 'Reboot/Shutdown': 'Перезапуск/вимк.', 'Test Menu': 'Тест', 'System Action': 'Система', 'System': 'Система',
 'Go To Chat': 'Відкрити чат', 'Trace Route': 'Шлях до ноди', 'Remove Favorite': 'Прибрати зірку', 'Favorites Action': 'Обрана нода', 'Favorites': 'Обрана',
 'On/Off Toggle': 'Увімк./вимк.', 'Format': 'Формат', 'Smart Position': 'Розумне місце', 'Update Interval': 'Як часто читати', 'Broadcast Interval': 'Як часто слати', 'Compass': 'Компас', 'Compass Calibrate': 'Калібрувати', 'GPS Action': 'GPS',
 'Node Actions / Settings': 'Дії з нодою', 'Show Long/Short Name': 'Довгі/короткі імена', 'Reset NodeDB': 'Очистити список', 'Node Action': 'Ноди', 'Pick Node': 'Яка нода?', 'Pick A Node': 'Виберіть ноду',
 'Unfavorite': 'Прибрати зірку', 'Favorite': 'В обрані', 'Unmute Notifications': 'Увімкнути звук', 'Mute Notifications': 'Без звуку', 'Key Verification': 'Звірити ключ', 'Unignore Node': 'Знову слухати', 'Ignore Node': 'Не слухати',
 'Long': 'Довгі', 'Short': 'Короткі', 'Node Name Length': 'Імена нод', 'Reset All': 'Усі', 'Preserve Favorites': 'Крім обраних', 'Confirm Reset NodeDB': 'Очистити список?',
 'Dynamic': 'Обертати', 'Fixed Ring': 'Північ угорі', 'Freeze Heading': 'Без повороту', 'North Directions?': 'Компас', 'Enabled': 'Увімкнено', 'Disabled': 'Вимкнено', 'Toggle GPS': 'GPS',
 'Decimal Degrees': 'Градуси', 'Degrees Minutes Seconds': 'Град., хв, с', 'Universal Transverse Mercator': 'UTM', 'Military Grid Reference System': 'MGRS', 'Open Location Code': 'Plus Code', 'Ordnance Survey Grid Ref': 'OSGR', 'Maidenhead Locator': 'QTH-локатор', 'GPS Format': 'Формат місця', 'Toggle Smart Position': 'Розумне місце', 'Smrt Postn': 'Розумне',
 '8 seconds': '8 с', '20 seconds': '20 с', '40 seconds': '40 с', '1 minute': '1 хв', '80 seconds': '80 с', '90 seconds': '90 с', '2 minutes': '2 хв', '5 minutes': '5 хв', '10 minutes': '10 хв', '15 minutes': '15 хв', '30 minutes': '30 хв', '1 hour': '1 год', '2 hours': '2 год', '3 hours': '3 год', '4 hours': '4 год', '5 hours': '5 год', '6 hours': '6 год', '12 hours': '12 год', '18 hours': '18 год', '24 hours': '24 год', '36 hours': '36 год', '48 hours': '48 год', '72 hours': '72 год', 'At Boot Only': 'Лише при запуску',
 'Toggle Bluetooth': 'Bluetooth', 'All Enabled': 'Усі', 'All Disabled': 'Без звуку', 'System Only': 'Лише системні', 'DMs Only': 'Лише особисті', 'Notification Sounds': 'Звуки',
 'Low': 'Низька', 'Medium': 'Середня', 'High': 'Висока', 'Brightness': 'Яскравість', 'Switch to MUI?': 'Перейти на MUI?', 'Switch to MUI': 'Перейти на MUI',
 'Default': 'Типовий', 'Meshtastic Green': 'Зелений', 'Yellow': 'Жовтий', 'Red': 'Червоний', 'Orange': 'Оранжевий', 'Purple': 'Фіолетовий', 'Blue': 'Синій', 'Teal': 'Бірюзовий', 'Cyan': 'Блакитний', 'Ice': 'Лід', 'Pink': 'Рожевий', 'White': 'Білий', 'Gray': 'Сірий', 'Select Screen Color': 'Колір екрана', 'Screen Color': 'Колір екрана',
 'Reboot Device?': 'Перезапустити?', 'Reboot': 'Перезапуск', 'Rebooting...': 'Перезапуск...', 'Shutdown Device?': 'Вимкнути плату?', 'Shutdown': 'Вимкнути', 'Reboot / Shutdown': 'Живлення', 'Unfavorite This Node?\\n': 'Прибрати зірку?\\n', 'Node to Trace': 'Шлях до кого?', 'Node to Verify': 'Чий ключ?',
 'WiFi Menu': 'WiFi', 'WiFi Disabled': 'Вимкнено', 'WiFi Enabled': 'Увімкнено', 'WiFi Actions': 'WiFi', 'Verification: \\n': 'Перевірка:\\n', 'Reject': 'Не збігається', 'Accept': 'Збігається',
 'Frame Visibility': 'Які екрани', 'Display Units': 'Одиниці', 'Message Bubbles': 'Рамки листів', 'Show/Hide Frames': 'Екрани', 'Metric': 'Метри', 'Imperial': 'Милі', ' Select display units': 'Одиниці', 'Show Bubbles': 'Показувати', 'Hide Bubbles': 'Без рамок',
 'Show Node Lists': '+ Список нод', 'Hide Node Lists': '- Список нод', 'Show NL - Last Heard': '+ Коли чули', 'Hide NL - Last Heard': '- Коли чули', 'Show NL - Hops/Signal': '+ Сигнал', 'Hide NL - Hops/Signal': '- Сигнал', 'Show Position Lists': '+ Де ноди', 'Hide Position Lists': '- Де ноди', 'Show NL - Distance': '+ Відстань', 'Hide NL - Distance': '- Відстань', 'Show NL - Bearings': '+ Напрямок', 'Hide NL - Bearings': '- Напрямок', 'Show Position': '+ Моє місце', 'Hide Position': '- Моє місце', 'Show LoRa': '+ LoRa', 'Hide LoRa': '- LoRa', 'Show Clock': '+ Годинник', 'Hide Clock': '- Годинник', 'Show Favorites': '+ Обрані', 'Hide Favorites': '- Обрані', 'Hide Env. Telemetry': '- Датчики', 'Show Env. Telemetry': '+ Датчики', 'Hide AQ Telemetry': '- Повітря', 'Show AQ Telemetry': '+ Повітря', 'Hide Power': '- Живлення', 'Show Power': '+ Живлення',
 'Too Many Attempts\\nTry again in 60 seconds.': 'Забагато спроб.\\nЧекайте 60 секунд.'},
G + 'Screen.cpp': {'Resuming...': 'Вмикаюся...', 'Rebooting...': 'Перезапуск...', 'Message': 'Лист', 'Alert Received from\\n%s': 'Тривога від\\n%s', 'Alert Received': 'Тривога!', 'New Message': 'Новий лист', 'New Message from\\n%s': 'Новий лист від\\n%s'},
G + 'TimeFormatters.cpp': {'%s%ud %uh': '%s%uд %uг', '%s%uh %um': '%s%uг %uхв', '%s%um': '%s%uхв', '%s%um %us': '%s%uхв %uс', '%s%us': '%s%uс'},
U + 'DebugRenderer.cpp': {'WiFi: Not Connected': 'WiFi: немає', 'WiFi: Connected': "WiFi: є зв'язок", 'SSID Not Found': 'Мережу не знайдено', 'Connection Lost': "Зв'язок втрачено", 'Idle ... Reconnecting': "З'єднуюся...", 'Connection Failed': "Не з'єдналося", 'Unknown status: %d': 'Стан: %d', 'LoRa Info': 'Радіо LoRa', 'Role: %s': 'Роль: %s', 'Freq: %sMHz': '%s МГц', 'Freq: %sMHz (%d)': '%s МГц (%d)', '%sMHz': '%sМГц', '%sMHz (%d)': '%sМГц (%d)', 'ChUtil:': 'Ефір:', 'System': 'Система', 'Heap:': "Пам'ять:", 'Flash:': 'Диск:', 'Ver: %s': 'Версія %s', 'Ver: %.*s': 'Версія %.*s', 'Up: ': 'Працює: ', 'No %ss Connected': '%s: немає', 'Client': 'Телефон', 'App': 'Телефон', '%s Connected (BLE)': '%s: Bluetooth', '%s Connected (WiFi)': '%s: WiFi', '%s Connected (Serial)': '%s: USB', '%s Connected (Internal)': '%s: екран', '%s Connected (HTTP)': '%s: браузер', '%s Connected (Ethernet)': '%s: Ethernet'},
U + 'MessageRenderer.cpp': {'Messages': 'Листи', 'Ch%d': 'Кн%d', 'No messages': 'Листів немає', '(DM)': '(ос.)', '%us': '%uс', '%um': '%uхв', '%uh': '%uг', '%ud': '%uд', '%s to %s': '%s для %s', 'Alert Received from\\n%s': 'Тривога від\\n%s', 'Alert Received': 'Тривога!', 'New Message': 'Новий лист', 'New Message from\\n%s': 'Новий лист від\\n%s', 'in #%s': 'у #%s', 'in Ch%d': 'у Кн%d'},
U + 'NodeListRenderer.cpp': {'Last Heard': 'Чули', 'Hops/Sig': 'Сигнал', 'Hops/Signal': 'Сигнал', 'Nodes': 'Ноди', 'Distance': 'Відстань', 'Bearings': 'Напрямок', '%dm': '%dм', '%dk': '%dк', '1k': '1к'},
U + 'UIRenderer.cpp': {'Fixed': 'Задано', 'No Lock': 'Шукаю', 'No Sats': 'Нема суп.', '%u sats': '%u суп.', 'No GPS': 'Без GPS', 'GPS off': 'GPS вимк.', 'GPS not present': 'GPS немає', 'GPS is disabled': 'GPS вимкнено', 'No GPS present': 'GPS немає', 'No GPS Lock': 'Шукаю супутники', 'Altitude: %.0im': 'Висота: %.0iм', 'Altitude: %.0fft': 'Висота: %.0fфт', 'Out of Boundary': 'Поза межами', 'Node': 'Нода', 'Good': 'добрий', 'Fair': 'середній', 'Bad': 'слабкий', '%sSig:%s': '%s%s', ' Heard:?': ' Чули: ?', '%sHeard:%d%c ago': '%sЧули %d%s тому', '%sUp:': '%sПрацює ', '%sDistance:%dm': '%sДо неї %dм', '%sDistance:1km': '%sДо неї 1км', '%sDistance:%dkm': '%sДо неї %dкм', '%sBat:%d%% (%.2fV)': '%sБат. %d%% (%.2fВ)', '%sBat:%d%%': '%sБатарея %d%%', '%sPlugged In (%.2fV)': '%sВід мережі (%.2fВ)', '%sPlugged In': '%sВід мережі', '%sBat:%.2fV': '%sБат. %.2fВ', 'No': 'Нема', 'Heading': 'курсу', 'Fix': 'місця', 'Home': 'Головна', 'online': 'онл.', 'Up: ': '', 'Fixed GPS': 'Задано', '%01d.%02dV': '%01d.%02dВ', 'ChUtil:': 'Ефір:', 'BT off': 'BT ні', 'Sleeping': 'Сплю', 'Screen Paused': 'Екран спить', 'Position': 'Місце', 'Last: ': 'Було: ', 'Last: ?': 'Було: ?', 'Alt: %.0im': 'Вис: %.0iм', 'Alt: %.0fft': 'Вис: %.0fфт'},
U + 'NotificationRenderer.cpp': {'Creating SSL certificate': 'Створюю сертифікат', 'Please wait . . .': 'Зачекайте . . .', 'Please wait . .  ': 'Зачекайте . .  ', 'Signal:': 'Сигнал:', 'Alert Received': 'Тривога', 'Critical fault #%d': 'Збій #%d', 'For help, please visit \\nmeshtastic.org': 'Допомога:\\nmeshtastic.org', 'Updating': 'Оновлення', 'Please be patient and do not power off.': 'Зачекайте й не вимикайте живлення.'},
M + 'CannedMessageModule.cpp': {'[Select Destination]': '[Кому передати]', '[-- Free Text --]': '[-- Свій текст --]', '[Exit]': '[Вийти]', 'To: #%s': 'Кому: #%s', 'To: @%s': 'Кому: @%s', 'Send message?': 'Надіслати?', 'Sending...': 'Надсилаю...', 'Broadcast': 'Усім', 'Select Destination': 'Кому', 'Select Emote': 'Смайлик', 'Canned Message\\nModule disabled.': 'Шаблони вимкнено.', '%d left': 'ще %d', 'Dest: Shift + ': 'Кому: Shift + ', 'Good': 'добрий', 'Fair': 'середній', 'Bad': 'слабкий', 'Message sent to\\n#%s\\n\\nSignal: %s': 'Надіслано в\\n#%s\\n\\nСигнал: %s', 'DM sent to\\n@%s\\n\\nSignal: %s': 'Доставлено:\\n@%s\\n\\nСигнал: %s', 'DM Relayed\\n(Status Unknown)\\n%s\\n\\nSignal: %s': 'Передано далі,\\nчи дійшло - невідомо\\n%s\\n\\nСигнал: %s', 'Message failed to\\n#%s': 'Не надіслано в\\n#%s', 'DM failed to\\n@%s': 'Не доставлено:\\n@%s', 'unknown': 'невідомо', 'Hi|Bye|Yes|No|Ok': 'Прийняв|Так|Ні|Як чути?|Чую добре|Уже їду|На місці'},
M + 'TraceRouteModule.cpp': {'Route traced:\\n': 'Шлях:\\n', 'Invalid node': 'Немає такої ноди', 'Cannot trace self': 'Це ця сама плата', 'Wait for ': 'Чекайте ', 's': ' с', 'Tracing ': 'Шукаю ', 'Service unavailable': 'Зараз недоступно', 'Failed to send': 'Не надіслано', 'Route Result': 'Шлях до ноди', 'No response received': 'Відповіді немає'},
M + 'KeyVerificationModule.cpp': {'Verification: \\n': 'Перевірка:\\n', 'Security Number \\n%03u %03u': 'Число звірки\\n%03u %03u'},
M + 'AdminModule.cpp': {'Device is rebooting\\ninto DFU mode.': 'Перезапуск\\nу режим прошивки', 'Rebooting...': 'Перезапуск...'},
M + 'SystemCommandsModule.cpp': {'Bluetooth OFF\\nRebooting': 'Bluetooth вимкнено\\nПерезапуск', 'Bluetooth ON\\nRebooting': 'Bluetooth увімкнено\\nПерезапуск', 'Bluetooth OFF': 'Bluetooth вимкнено', 'Rebooting...': 'Перезапуск...', 'Position\\nSent': 'Місце\\nнадіслано', 'Node Info\\nSent': 'Дані плати\\nнадіслано'},
M + 'Telemetry/EnvironmentTelemetry.cpp': {'No Telemetry': 'Даних немає', 'Tmp: ': 'Темп: ', 'Hum: ': 'Волог: ', 'Prss: ': 'Тиск: ', ' hPa': ' гПа', 'Light: ': 'Світло: ', 'lx': 'лк', 'White: ': 'Біле: ', 'Weight: ': 'Вага: ', 'kg': 'кг', 'Level: ': 'Рівень: ', 'mm': 'мм', 'Rad: ': 'Рад: ', 'Unhealthy IAQ': 'Погане повітря', 'Very Unhealthy IAQ': 'Дуже погане повітря', 'Hazardous IAQ': 'Небезпечне повітря'},
M + 'Telemetry/AirQualityTelemetry.cpp': {'No Telemetry': 'Даних немає'},
M + 'Telemetry/PowerTelemetry.cpp': {'No measurement': 'Даних немає', 'Measurement Error': 'Помилка датчика'},
'mesh/RadioInterface.cpp': {'Rebooting...': 'Перезапуск...'}, 'main.cpp': {'Rebooting...': 'Перезапуск...'},
'Power.cpp': {'Device is powered off.\\nConnect USB to start!': 'Плату вимкнено.\\nПідключіть USB', 'Shutting Down...': 'Вимикаюся...'},
'nimble/NimbleBluetooth.cpp': {'Enter this code': 'Введіть цей код', 'Name: %s': "Ім'я: %s"},
'DisplayFormatters.cpp': {'Client': 'Клієнт', 'Client Mute': 'Без ретрансл.', 'Client Hidden': 'Прихований', 'Client Base': 'Домашня база', 'Lost and Found': 'Пошук плати', 'Tracker': 'Трекер', 'Sensor': 'Датчик', 'TAK Tracker': 'Трекер TAK', 'Router': 'Ретранслятор', 'Router Late': 'Ретранслятор 2', 'Unknown': 'Невідомо'},
}

# Зміни в самому коді: (файл, що було, що стало, скільки разів)
UNIT = "(days    ? 'd'\n                  : hours ? 'h'\n                          : 'm')"
UNIT2 = '(days    ? "д"\n                  : hours ? "г"\n                          : "хв")'
CODE = [
 (M + 'CannedMessageModule.cpp', 'static char buf[128];', 'static char buf[224];', 1),
 (U + 'UIRenderer.cpp', 'getStringWidth(pauseText, strlen(pauseText))', 'getStringWidth(pauseText, strlen(pauseText), true)', 1),
 (U + 'UIRenderer.cpp', UNIT, UNIT2, 1), (U + 'NodeListRenderer.cpp', UNIT, UNIT2, 1), (U + 'NodeListRenderer.cpp', '"%d%c"', '"%d%s"', None), (U + 'NodeListRenderer.cpp', 'char timeStr[10];', 'char timeStr[24];', None),
 (U + 'NotificationRenderer.cpp', '"Сигнал:", 7)', '"Сигнал:", 13)', 1),
 # помилка самого Meshtastic: без варіантів вибору масив мав нульову довжину
 (U + 'NotificationRenderer.cpp', 'uint16_t optionWidths[alertBannerOptions] = {0};', 'uint16_t optionWidths[alertBannerOptions + 1] = {0};', 1),
 # вибраний пункт меню складався в буфері на 40 байт: для двобайтних літер замало
 (U + 'NotificationRenderer.cpp', 'char lineBuffer[40] = {0};', 'char lineBuffer[128] = {0};', 1),
 (U + 'NotificationRenderer.cpp', 'strncpy(lineBuffer + 2, optionsArrayPtr[i], 36);\n                strncpy(lineBuffer + strlen(optionsArrayPtr[i]) + 2, " <", 3);', 'snprintf(lineBuffer + 2, sizeof(lineBuffer) - 2, "%.120s <", optionsArrayPtr[i]);', 1),
 (U + 'NotificationRenderer.cpp', 'strncpy(lineBuffer + 1, optionsArrayPtr[i], 37);\n                strncpy(lineBuffer + strlen(optionsArrayPtr[i]) + 1, "<", 2);', 'snprintf(lineBuffer + 1, sizeof(lineBuffer) - 1, "%.120s<", optionsArrayPtr[i]);', 1),
 (U + 'NotificationRenderer.cpp', "lineBuffer[39] = '\\0';", "lineBuffer[127] = '\\0';", 1),
 # літери з хвостиком у заголовку меню
 (U + 'NotificationRenderer.cpp', "strchr(lineBuffer, 'j'))", "strchr(lineBuffer, 'j') || strstr(lineBuffer, \"р\") ||\n                strstr(lineBuffer, \"у\") || strstr(lineBuffer, \"ф\") || strstr(lineBuffer, \"ц\") || strstr(lineBuffer, \"щ\") ||\n                strstr(lineBuffer, \"д\"))", 1),
 (U + 'MenuHandler.cpp', '[MAX_CHANNEL_OPTIONS - 1][12]', '[MAX_CHANNEL_OPTIONS - 1][24]', 1),
 (U + 'MenuHandler.cpp', 'message[40] = {0};', 'message[64] = {0};', 1), (U + 'MenuHandler.cpp', 'generateVerificationCode(message + 15)', 'generateVerificationCode(message + strlen(message))', 1),
 (M + 'KeyVerificationModule.cpp', 'generateVerificationCode(message + 15)', 'generateVerificationCode(message + strlen(message))', 1),
 (M + 'KeyVerificationModule.cpp', 'snprintf(message, 25, ', 'snprintf(message, sizeof(message), ', 1),
]
CUT = ('.substr(0, 15)', 'sanitizeString(node->user.long_name)', 'uaCut(sanitizeString(node->user.long_name))')
LIT = re.compile(r'"(?:[^"\\\n]|\\.)*"')
CYR = re.compile('[А-Яа-яЄІЇєії]')


WIDTH = '''#pragma once
// Коротка форма getStringWidth у бібліотеці екрана рахує байти, а не літери: кирилиця виходила вдвічі ширша
#include "configuration.h"
#if HAS_SCREEN
#include <OLEDDisplay.h>
static inline uint16_t uaWidth(OLEDDisplay *display, const String &text)
{
    return display->getStringWidth(text.c_str(), text.length(), true);
}
#endif
'''


def widths(src):
    n = 0
    (src / 'graphics/uaWidth.h').write_text(WIDTH, encoding='utf8')
    h = src / 'graphics/Screen.h'; t = h.read_text(encoding='utf8'); a = 'display->getStringWidth(s)'
    n += t.count(a); h.write_text(t.replace(a, 'display->getStringWidth(String(s).c_str(), String(s).length(), true)'), encoding='utf8')
    for p in sorted(src.rglob('*.cpp')):
        s, key, i, k = p.read_text(encoding='utf8'), 'display->getStringWidth(', 0, 0
        while (i := s.find(key, i)) >= 0:
            j = i + len(key); d, comma, q = 1, False, None
            while d:
                c = s[j]
                if q:
                    if c == '\\': j += 1
                    elif c == q: q = None
                elif c in '"\'': q = c
                elif c in '([{': d += 1
                elif c in ')]}': d -= 1
                elif c == ',' and d == 1: comma = True
                j += 1
            if not comma: s = s[:i] + 'uaWidth(display, ' + s[i + len(key):]; k += 1
            i += 5
        if k: p.write_text('#include "graphics/uaWidth.h"\n' + s, encoding='utf8'); n += k
    return n


# Підпис збірки другим екраном запуску: штатний спосіб Meshtastic для власних збірок (USERPREFS_OEM_*). Перший екран із логотипом Meshtastic лишається.
SIGN = """#pragma once
// Українська збірка: PavelRadar. Сама прошивка: Meshtastic, автори проєкту Meshtastic, GPL-3.0
#ifndef USERPREFS_OEM_TEXT
#define USERPREFS_OEM_TEXT "PavelRadar"
#define USERPREFS_OEM_FONT_SIZE 0
#define USERPREFS_OEM_IMAGE_WIDTH 128
#define USERPREFS_OEM_IMAGE_HEIGHT 31
#define USERPREFS_OEM_IMAGE_DATA {%s}
#endif
"""
SIGN_IMG = '0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x90,0x00,0x00,0x0A,0x00,0x00,0x00,0x00,0x86,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x90,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x01,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x90,0xD2,0x71,0x26,0xB1,0x90,0x1C,0x70,0xC7,0x9C,0xE4,0x00,0x00,0x00,0x00,0x00,0xE0,0x4E,0x4A,0xE4,0x89,0x73,0x12,0x60,0x89,0xA4,0x93,0x00,0x00,0x00,0x00,0x00,0x80,0x4A,0x4A,0x24,0x89,0x54,0x12,0x40,0x89,0xA4,0x92,0x00,0x00,0x00,0x00,0x00,0x70,0xD2,0x71,0x2E,0xB1,0x93,0x1C,0x30,0xC6,0x9D,0xE4,0x00,0x00,0x00,0x00,0x00,0x00,0x40,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x04,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0xF0,0x0F,0x00,0x00,0x00,0x00,0xC0,0x03,0xFF,0x00,0x00,0x00,0x03,0x00,0x00,0x00,0xF0,0x0F,0x00,0x00,0x00,0x00,0xC0,0x03,0xFF,0x00,0x00,0x00,0x03,0x00,0x00,0x00,0x30,0x30,0x00,0x00,0x00,0x00,0x00,0x03,0x03,0x03,0x00,0x00,0x03,0x00,0x00,0x00,0x30,0x30,0x00,0x00,0x00,0x00,0x00,0x03,0x03,0x03,0x00,0x00,0x03,0x00,0x00,0x00,0x30,0x30,0xFC,0x30,0x30,0xFC,0x00,0x03,0x03,0xC3,0x0F,0x3C,0xC3,0x0F,0xF3,0x00,0x30,0x30,0xFC,0x30,0x30,0xFC,0x00,0x03,0x03,0xC3,0x0F,0x3C,0xC3,0x0F,0xF3,0x00,0xF0,0x0F,0x00,0x33,0x30,0x03,0x03,0x03,0xFF,0x00,0x30,0xC3,0x03,0x30,0x0F,0x03,0xF0,0x0F,0x00,0x33,0x30,0x03,0x03,0x03,0xFF,0x00,0x30,0xC3,0x03,0x30,0x0F,0x03,0x30,0x00,0xFC,0xC3,0x0C,0xFF,0x03,0x03,0x33,0xC0,0x3F,0x03,0xC3,0x3F,0x03,0x00,0x30,0x00,0xFC,0xC3,0x0C,0xFF,0x03,0x03,0x33,0xC0,0x3F,0x03,0xC3,0x3F,0x03,0x00,0x30,0x00,0x03,0xC3,0x0C,0x03,0x00,0x03,0xC3,0x30,0x30,0xC3,0x33,0x30,0x03,0x00,0x30,0x00,0x03,0xC3,0x0C,0x03,0x00,0x03,0xC3,0x30,0x30,0xC3,0x33,0x30,0x03,0x00,0x30,0x00,0xFC,0x03,0x03,0xFC,0xC0,0x0F,0x03,0xC3,0x3F,0x3C,0xC3,0x3F,0x03,0x00,0x30,0x00,0xFC,0x03,0x03,0xFC,0xC0,0x0F,0x03,0xC3,0x3F,0x3C,0xC3,0x3F,0x03,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00'


def signed(src):
    (src / 'graphics/uaSign.h').write_text(SIGN % SIGN_IMG, encoding='utf8')
    p = src / 'graphics/draw/UIRenderer.h'; t = p.read_text(encoding='utf8'); a = '#include "graphics/Screen.h"\n'
    if t.count(a) != 1: sys.exit('Код прошивки змінився: UIRenderer.h')
    p.write_text(t.replace(a, a + '#include "graphics/uaSign.h"\n'), encoding='utf8')
    # на великому екрані той самий напис знизу зайвий: ім'я вже на картинці
    p = src / 'graphics/draw/UIRenderer.cpp'; t = p.read_text(encoding='utf8'); i = t.index('void UIRenderer::drawOEMIconScreen'); a = 'const char *title = USERPREFS_OEM_TEXT;'
    if t.count(a, i) != 1: sys.exit('Код прошивки змінився: екран підпису')
    p.write_text(t[:i] + t[i:].replace(a, 'const char *title = "";'), encoding='utf8')


def opened(src):
    """Новий лист одразу відкривається на екрані текстом, а не віконцем «Новий лист від…». Заглушені канали й тривоги — як були."""
    def one(f, a, b):
        p = src / f; t = p.read_text(encoding='utf8')
        if t.count(a) != 1: sys.exit(f'Код прошивки змінився: {f}: {a[:60]}')
        p.write_text(t.replace(a, b), encoding='utf8')
    one('graphics/Screen.cpp', 'void Screen::showSimpleBanner(const char *message, uint32_t durationMs)\n', '''void Screen::openMessages()
{
    if (!ui || !showingNormalScreen || NotificationRenderer::current_notification_type == notificationTypeEnum::text_input)
        return;
    ui->switchToFrame(framesetInfo.positions.textMessage);
    setFastFramerate();
}

void Screen::showSimpleBanner(const char *message, uint32_t durationMs)
''')
    b = '    void showSimpleBanner(const char *message, uint32_t durationMs = 0)'
    one('graphics/Screen.h', b + ' {}', '    void openMessages() {}\n' + b + ' {}')
    one('graphics/Screen.h', b + ';', '    void openMessages(); // показати розмову, у яку прийшов лист\n' + b + ';')
    one('graphics/draw/MessageRenderer.cpp', '''            word += ch;
            std::string test = line + word;
''', '''            word += ch;
            if ((static_cast<uint8_t>(messageBuf[i + 1]) & 0xC0) == 0x80)
                continue; // літера ще не вся: ширину половини міряти не можна
            std::string test = line + word;
''')
    one('graphics/draw/MessageRenderer.cpp', '        screen->showSimpleBanner(banner, inThread ? 1000 : 3000);', '''        if (isAlert || currentResolution == ScreenResolution::UltraLow)
            screen->showSimpleBanner(banner, inThread ? 1000 : 3000);''')
    one('graphics/draw/MessageRenderer.cpp', '''        setThreadFor(sm, packet);
    }

    // Reset scroll for a clean start
    resetScrollState();
''', '''        setThreadFor(sm, packet);
    }

    // Reset scroll for a clean start
    resetScrollState();
    if (packet.from != 0 && currentResolution != ScreenResolution::UltraLow)
        screen->openMessages();
''')


def patch(root, check=print):
    src, bad = pathlib.Path(root) / 'src', []
    for f, d in T.items():
        p = src / f
        s, used, o, skip = p.read_text(encoding='utf8'), set(), [], False
        for l in s.split('\n'):
            # журнал, імена файлів і режими всередині коду лишаємо англійською
            if skip or re.search(r'\bLOG_\w+\(|^\s*#include|^\s*//|\bstrcmp\(mode|extern "C"|"%s", "', l) and 'IF_SCREEN(' not in l and 'Out of Boundary' not in l:
                skip = ('LOG_' in l or skip) and not l.rstrip().endswith(';') and not l.rstrip().endswith('}')
                o.append(l); continue
            def r(m):
                k = m.group(0)[1:-1]
                if k in d and not (k == 's' and 'String("s")' not in l):
                    used.add(k); return '"' + d[k] + '"'
                return m.group(0)
            code, sep, note = l.partition(' // ')
            o.append(LIT.sub(r, code) + sep + note)
        s = '\n'.join(o)
        bad += [f'{f}: немає напису "{k}"' for k in d if k not in used]
        for ff, a, b, n in CODE:
            if ff == f:
                c = s.count(a)
                if not c or n and c != n: bad.append(f'{f}: очікував {n}, знайшов {c}: {a[:60]}')
                s = s.replace(a, b)
        if CUT[1] + CUT[0] in s:
            s = s.replace(CUT[1] + CUT[0], CUT[2])
            s = s.replace('namespace graphics\n{\n', '''namespace graphics
{

// Ім'я до 15 літер, не розрізаючи літеру навпіл
static std::string uaCut(const std::string &t)
{
    size_t i = 0;
    for (int n = 0; i < t.size() && n < 15; n++) {
        i++;
        while (i < t.size() && (static_cast<uint8_t>(t[i]) & 0xC0) == 0x80)
            i++;
    }
    return t.substr(0, i);
}
''', 1)
        # буфери, куди тепер пишеться кирилиця
        for m in list(re.finditer(r'(?:snprintf|strcpy|strncpy|getUptimeStr)\(([^;]*?);', s, re.S))[::-1]:
            if not CYR.search(m.group(1)): continue
            a = m.group(1)
            n = re.match(r'(\w+)', a).group(1) if not m.group(0).startswith('getUptime') else re.search(r', (\w+), sizeof', a).group(1)
            dl = list(re.finditer(r'\bchar ' + n + r'\[(\d+)\]', s[:m.start()]))
            if not dl: check(f'  {f}: буфер {n} не місцевий'); continue
            x = dl[-1]
            if int(x.group(1)) < 128 and '/*ua*/' not in s[x.end():x.end() + 6]: s = s[:x.start()] + f'char {n}[{int(x.group(1)) * 2}]/*ua*/' + s[x.end():]
        s = s.replace('char sigPart[20]', 'char sigPart[48]')
        p.write_text(s, encoding='utf8')
    n = widths(src)
    if n < 80: bad.append(f'ширину рядків виправлено лише {n} разів')
    if not bad: opened(src); signed(src)
    if bad: sys.exit('Код прошивки змінився:\n' + '\n'.join(bad))


if __name__ == '__main__':
    patch(sys.argv[1]); print('перекладено', sum(map(len, T.values())), 'написів')
