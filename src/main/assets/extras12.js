// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── Майстерня: плати ESP32 / Arduino (фото, розпіновки), модулі, готові схеми, конструктор з генерацією скетчу
(function () {
  // Піни — за pins_arduino.h (espressif/arduino-esp32), ESP-IDF «GPIO & RTC GPIO», документацією Arduino.
  const B = {
    esp32: {n: 'ESP32 DevKitC (WROOM-32)', img: 'esp32', pin: 'esp32_pin', esp: 1, v: 3.3, ma3: 500, i2c: [21, 22], spi: [18, 19, 23], uart: [16, 17], cs: [5], int: [26, 27, 25, 33, 32, 4], pwm: [13, 25, 27, 26, 33, 32], d: [27, 26, 25, 33, 32, 13, 4, 14, 16, 17], a: [34, 35, 32, 33],
      txt: '2 ядра 240 МГц, Wi-Fi 2.4 ГГц, Bluetooth Classic і BLE, 34 GPIO. Найпоширеніша плата для саморобок.',
      warn: ['<b>GPIO 6–11</b> зайняті флеш-пам\'яттю — не чіпати.', '<b>GPIO 34–39</b> — лише вхід, без внутрішньої підтяжки.', '<b>GPIO 0, 2, 5, 12, 15</b> визначають режим запуску. Особливо 12: якщо при ввімкненні на ньому високий рівень, плата може не стартувати.', '<b>Аналогові входи ADC2</b> (0, 2, 4, 12–15, 25–27) не працюють разом із Wi-Fi. Беріть ADC1: 32–39.', '<b>GPIO 16–17</b> на модулях WROVER (з PSRAM) зайняті.']},
    s3: {n: 'ESP32-S3 DevKitC-1', img: 's3', pin: 's3_pin', esp: 1, v: 3.3, ma3: 500, i2c: [8, 9], spi: [12, 13, 11], uart: [18, 17], cs: [10], int: [4, 5, 6, 7, 15], pwm: [21, 47, 39, 40], d: [4, 5, 6, 7, 15, 16, 21, 47, 39, 40, 41, 42], a: [1, 2, 4, 5],
      txt: '2 ядра 240 МГц, Wi-Fi і BLE (без класичного Bluetooth), рідний USB. На ньому зроблено Heltec V3/V4 і T-Beam Supreme.',
      warn: ['<b>GPIO 26–32</b> — флеш-пам\'ять; на версіях з Octal PSRAM (N8R8, N16R8) зайняті ще й <b>33–37</b>.', '<b>GPIO 19, 20</b> — рідний USB.', '<b>GPIO 0, 3, 45, 46</b> впливають на запуск.', 'Кольоровий світлодіод на платі: GPIO 48 (перша версія) або 38 (v1.1).']},
    c3: {n: 'ESP32-C3 DevKitM-1', img: 'c3', pin: 'c3_pin', esp: 1, v: 3.3, ma3: 500, i2c: [3, 10], spi: [4, 5, 6], uart: [18, 19], cs: [7], int: [1, 0, 7], pwm: [1, 0, 7], d: [1, 0, 7, 18, 19], a: [0, 1],
      txt: '1 ядро RISC-V 160 МГц, Wi-Fi і BLE. Дешевий і економний, але виводів мало.',
      warn: ['<b>GPIO 12–17</b> — флеш-пам\'ять.', '<b>GPIO 2, 8, 9</b> впливають на запуск (9 — кнопка BOOT, 8 — світлодіод). Тому I²C тут розведено на 3 і 10.', '<b>GPIO 18, 19</b> — рідний USB; на DevKitM-1 вони вільні, бо роз\'єм підключено через окрему мікросхему. На платах «C3 Super Mini» зайняті роз\'ємом.']},
    uno: {n: 'Arduino Uno R3', img: 'uno', pin: 'uno_pin', v: 5, ma3: 50, i2c: ['A4', 'A5'], spi: [13, 12, 11], uart: [4, 3], cs: [10], int: [2, 3], pwm: [6, 5, 9, 3], d: [7, 8, 9, 6, 5, 2, 3, 4], a: ['A0', 'A1', 'A2', 'A3'],
      txt: 'ATmega328P, 16 МГц, 32 КБ програми, 2 КБ пам\'яті. Логіка 5 В. Найкраща для навчання, але без Wi-Fi і Bluetooth.',
      warn: ['Логіка <b>5 В</b>: модулі LoRa та інші на 3.3 В напряму до виходів підключати не можна — потрібен перетворювач рівнів.', 'Вивід <b>3.3V дає лише 50 мА</b> — для LoRa на передачі мало.', '<b>D0, D1</b> — зв\'язок із комп\'ютером, залишайте вільними.', 'Переривання — лише на <b>D2 і D3</b>.', 'З одного виводу — до 20 мА.']},
    nano: {n: 'Arduino Nano', img: 'nano', pin: 'nano_pin', v: 5, ma3: 50, i2c: ['A4', 'A5'], spi: [13, 12, 11], uart: [4, 3], cs: [10], int: [2, 3], pwm: [6, 5, 9, 3], d: [7, 8, 9, 6, 5, 2, 3, 4], a: ['A0', 'A1', 'A2', 'A3', 'A6', 'A7'],
      txt: 'Те саме, що Uno, але вміщується в макетну плату.',
      warn: ['Обмеження ті самі, що в Uno: логіка <b>5 В</b>, 3.3V — до 50 мА.', '<b>A6 і A7</b> — лише аналогові входи.', 'Якщо копія не прошивається, оберіть <b>Processor → ATmega328P (Old Bootloader)</b> і встановіть драйвер CH340.']},
    mega: {n: 'Arduino Mega 2560', img: 'mega', pin: 'mega_pin', v: 5, ma3: 50, i2c: [20, 21], spi: [52, 50, 51], uart: [19, 18], cs: [53], int: [2, 3], pwm: [6, 5, 7, 8, 9], d: [22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33], a: ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'],
      txt: '54 цифрові виводи, 16 аналогових, 4 послідовні порти, 256 КБ програми. Коли в Uno закінчились виводи.',
      warn: ['Логіка <b>5 В</b>, 3.3V — до 50 мА.', 'SPI тут на <b>50–52</b>, а не на 11–13, як в Uno.', 'I²C — на <b>20 (SDA) і 21 (SCL)</b>.']}
  };
  const RADIO = [
    {n: 'LILYGO T-Beam v1.1', img: 'tbeam', pin: 'tbeam_pin', t: 'ESP32, LoRa, GPS і тримач 18650 на одній платі.', p: [['LoRa SCK / MISO / MOSI', '5 / 19 / 27'], ['LoRa CS / RST', '18 / 23'], ['LoRa DIO0 / DIO1 / DIO2', '26 / 33 / 32'], ['Екран SDA / SCL', '21 / 22'], ['GPS → плата (RX) / плата → GPS (TX)', '34 / 12'], ['Кнопка', '38']]},
    {n: 'Heltec WiFi LoRa 32', img: 'heltec', pin: 'heltec_pin', t: 'ESP32-S3, SX1262 і екран. На фото й розпіновці — V4; у таблиці — виводи V3.', p: [['LoRa SCK / MISO / MOSI', '9 / 11 / 10'], ['LoRa CS / RST', '8 / 12'], ['LoRa BUSY / DIO1', '13 / 14'], ['Екран SDA / SCL / RST', '17 / 18 / 21'], ['Живлення екрана (Vext, вмикається нулем)', '36'], ['Датчики I²C: SDA / SCL', '41 / 42'], ['Вимірювання батареї', '1'], ['Світлодіод / кнопка', '35 / 0']]},
    {n: 'RAK WisBlock 4631', img: 'rak', t: 'nRF52840 і SX1262. Споживає в рази менше за ESP32 — найкращий для вузла на сонячній батареї. Модулі вставляються в гнізда без паяння.', p: [['I²C SDA / SCL', '13 / 14'], ['UART1 RX / TX', '15 / 16'], ['UART2 RX / TX', '8 / 6'], ['Батарея', 'роз\'єм JST на базовій платі — перевірте полярність']]}
  ];

  // Модулі. pins: [вивід модуля, тип або живлення, примітка]. V — живлення логіки модуля.
  const M = {
    oled: {g: 'Екрани', i: '🖥', n: 'OLED SSD1306 0.96″', bus: 'i2c', ad: '0x3C', ma: 20, pins: [['VCC', 'V33'], ['GND', 'GND'], ['SDA', 'sda'], ['SCL', 'scl']], t: 'Екран 128×64 точки. Якщо темний — спробуйте адресу 0x3D.', lib: ['U8g2'],
      code: c => ({inc: '#include <Wire.h>\n#include <U8x8lib.h>', glob: `U8X8_SSD1306_128X64_NONAME_HW_I2C oled(U8X8_PIN_NONE${c.esp ? `, ${c.p.SCL}, ${c.p.SDA}` : ''});`, setup: 'oled.begin();\noled.setFont(u8x8_font_chroma48medium8_r);'})},
    lcd: {g: 'Екрани', i: '🔤', n: 'LCD 1602 з I²C', bus: 'i2c', ad: '0x27', ma: 30, pins: [['VCC', 'V5'], ['GND', 'GND'], ['SDA', 'sda'], ['SCL', 'scl']], t: 'Два рядки по 16 знаків. Контраст — синім резистором на звороті. Адреса 0x27 або 0x3F.', lib: ['LiquidCrystal I2C'], pull5: 1,
      code: () => ({inc: '#include <Wire.h>\n#include <LiquidCrystal_I2C.h>', glob: 'LiquidCrystal_I2C lcd(0x27, 16, 2);', setup: 'lcd.init();\nlcd.backlight();'})},
    lora433: {g: 'Радіо', i: '📡', n: 'LoRa 433 МГц (SX1278, Ra-02)', bus: 'spi', one: 'lora', ma: 120, l33: 1, pins: [['3V3', 'V33'], ['GND', 'GND'], ['SCK', 'sck'], ['MISO', 'miso'], ['MOSI', 'mosi'], ['NSS', 'cs'], ['RST', 'd'], ['DIO0', 'int']], t: 'Передавач до 100 мВт. <b>Без антени не вмикати</b> — згорить. Живлення тільки 3.3 В.', lib: ['LoRa (Sandeep Mistry)'], code: c => lora(c, '433E6')},
    lora868: {g: 'Радіо', i: '📡', n: 'LoRa 868 МГц (SX1276, RFM95)', bus: 'spi', one: 'lora', ma: 120, l33: 1, pins: [['3.3V', 'V33'], ['GND', 'GND'], ['SCK', 'sck'], ['MISO', 'miso'], ['MOSI', 'mosi'], ['NSS', 'cs'], ['RESET', 'd'], ['DIO0', 'int']], t: 'Для смуги 868 МГц. Антена саме на 868, <b>без антени не вмикати</b>. Живлення тільки 3.3 В. Крок виводів 2 мм — зручніше з платою-перехідником.', lib: ['LoRa (Sandeep Mistry)'], code: c => lora(c, '868E6')},
    nrf: {g: 'Радіо', i: '📶', n: 'nRF24L01 2.4 ГГц', bus: 'spi', ma: 115, pins: [['VCC', 'V33'], ['GND', 'GND'], ['SCK', 'sck'], ['MISO', 'miso'], ['MOSI', 'mosi'], ['CSN', 'cs'], ['CE', 'd']], t: 'Дешевий зв\'язок між платами. Живлення 3.3 В, входи витримують 5 В. Упритул до VCC і GND припаяйте конденсатор 10–47 мкФ — без нього часто не працює.', lib: ['RF24'],
      code: c => ({inc: '#include <SPI.h>\n#include <RF24.h>', glob: `RF24 nrf(${c.p.CE}, ${c.p.CSN});\nconst uint8_t nrfAddr[6] = "NODE1";`, setup: 'if (!nrf.begin()) Serial.println("nRF24 not found");\nnrf.openReadingPipe(1, nrfAddr);\nnrf.startListening();', fast: 'if (nrf.available()) {\n  char b[33] = {0};\n  nrf.read(b, 32);\n  Serial.println(b);\n}'})},
    ptt: {g: 'Радіо', i: '🎙', n: 'Керування PTT рації', ma: 10, pins: [['Анод (1)', 'd', 'через 330 Ω'], ['Катод (2)', 'GND']], t: 'Оптопара PC817: плата й рація не з\'єднані електрично. Колектор (4) — на контакт PTT рації, емітер (3) — на спільний контакт. Де в гарнітурному роз\'ємі PTT, дивіться в інструкції до рації. У скетчі: надішліть «p» у монітор порту — передача на 1 секунду.', lib: [],
      code: c => ({glob: `const int PTT = ${c.p['Анод (1)']};`, setup: 'digitalWrite(PTT, LOW);\npinMode(PTT, OUTPUT);', key: ['p', 'digitalWrite(PTT, HIGH);\ndelay(1000);\ndigitalWrite(PTT, LOW);']})},
    gps: {g: 'Датчики', i: '🛰', n: 'GPS NEO-6M', bus: 'uart', one: 'uart', ma: 50, pins: [['VCC', 'VB'], ['GND', 'GND'], ['TX', 'rx'], ['RX', 'tx', '@l33']], t: 'TX модуля йде на RX плати й навпаки. Перший пошук супутників надворі — до кількох хвилин.', lib: ['TinyGPSPlus'],
      code: c => ({inc: '#include <TinyGPSPlus.h>' + (c.esp || c.b === 'mega' ? '' : '\n#include <SoftwareSerial.h>'), glob: `TinyGPSPlus gps;\n` + (c.esp || c.b === 'mega' ? '#define gpsPort Serial1' : `SoftwareSerial gpsPort(${c.p.TX}, ${c.p.RX}); // RX, TX`), setup: c.esp ? `gpsPort.begin(9600, SERIAL_8N1, ${c.p.TX}, ${c.p.RX}); // RX, TX` : 'gpsPort.begin(9600);', fast: 'while (gpsPort.available()) gps.encode(gpsPort.read());', slow: 'if (gps.location.isValid()) {\n  show("Lat " + String(gps.location.lat(), 5));\n  show("Lon " + String(gps.location.lng(), 5));\n} else show("GPS: search " + String(gps.satellites.value()));'})},
    sim: {g: 'Радіо', i: '📞', n: 'GSM SIM800L — SMS і дзвінки', bus: 'uart', one: 'uart', ma: 0, ext4: 1, pins: [['VCC', 'EXT4', '1000 мкФ поруч'], ['GND', 'GND'], ['TXD', 'rx'], ['RXD', 'tx', '@sim']], t: 'Працює лише в мережі 2G; SIM-картка — без PIN. Живлення 3.7–4.2 В із запасом 2 А: <b>ні 3.3 В, ні 5 В плати не підходять</b> — найпростіше взяти один елемент 18650. Антену прикрутіть до ввімкнення. Займає той самий порт, що й GPS, тому разом їх не поставити.', lib: [],
      code: c => ({inc: c.esp || c.b === 'mega' ? '' : '#include <SoftwareSerial.h>', glob: 'const char PHONE[] = "+380XXXXXXXXX"; // <- your number\n' + (c.esp || c.b === 'mega' ? '#define gsm Serial1' : `SoftwareSerial gsm(${c.p.TXD}, ${c.p.RXD}); // RX, TX`), setup: (c.esp ? `gsm.begin(9600, SERIAL_8N1, ${c.p.TXD}, ${c.p.RXD}); // RX, TX` : 'gsm.begin(9600);') + '\ndelay(3000);\ngsm.println("AT+CMGF=1"); // text mode\ndelay(300);\ngsm.println("AT+CNMI=2,2,0,0,0"); // incoming SMS -> Serial', fast: 'while (gsm.available()) Serial.write(gsm.read());', key: ['t', 'gsm.print("AT+CMGS=\\"");\ngsm.print(PHONE);\ngsm.println("\\"");\ndelay(500);\ngsm.print("Test from UR");\ngsm.write(26); // Ctrl+Z = send']})},
    rfid: {g: 'Датчики', i: '💳', n: 'RFID-зчитувач RC522', bus: 'spi', ma: 30, l33: 1, pins: [['3.3V', 'V33'], ['GND', 'GND'], ['SCK', 'sck'], ['MISO', 'miso'], ['MOSI', 'mosi'], ['SDA (SS)', 'cs'], ['RST', 'd']], t: 'Читає номер карток і брелоків Mifare 13.56 МГц з 2–4 см. Вивід IRQ не підключають. Номер картки легко скопіювати — для справжнього замка цього замало.', lib: ['MFRC522'],
      code: c => ({inc: '#include <SPI.h>\n#include <MFRC522.h>', glob: `MFRC522 rfid(${c.p['SDA (SS)']}, ${c.p.RST});`, setup: (c.esp ? '' : 'SPI.begin();\n') + 'rfid.PCD_Init();', fast: 'if (rfid.PICC_IsNewCardPresent() && rfid.PICC_ReadCardSerial()) {\n  Serial.print("Card");\n  for (byte i = 0; i < rfid.uid.size; i++) {\n    Serial.print(rfid.uid.uidByte[i] < 16 ? " 0" : " ");\n    Serial.print(rfid.uid.uidByte[i], HEX);\n  }\n  Serial.println();\n  rfid.PICC_HaltA();\n  rfid.PCD_StopCrypto1();\n}'})},
    gas: {g: 'Датчики', i: '🔥', n: 'Датчик газу MQ-2', ma: 160, pins: [['VCC', 'V5'], ['GND', 'GND'], ['AO', 'a', '@half']], t: 'Дим, пропан, метан. Нагрівач має прогрітися кілька хвилин, а новий датчик — добу. Показує лише «більше чи менше», не точну концентрацію. <b>Не замінює сертифікований сигналізатор газу чи чадного газу.</b>', lib: [],
      code: c => ({glob: `const int GAS = ${c.p.AO};`, slow: `show("Gas " + String(${c.esp ? 'analogReadMilliVolts(GAS) * 2 / 50' : 'analogRead(GAS) * 100L / 1023'}) + " %");`})},
    bme: {g: 'Датчики', i: '🌡', n: 'BME280 — температура, вологість, тиск', bus: 'i2c', ad: '0x76', ma: 1, l33: 1, pins: [['VIN', 'V33'], ['GND', 'GND'], ['SDA', 'sda'], ['SCL', 'scl']], t: 'Адреса 0x76 або 0x77. Часто замість нього продають BMP280 — той без вологості.', lib: ['Adafruit BME280 Library'],
      code: () => ({inc: '#include <Wire.h>\n#include <Adafruit_BME280.h>', glob: 'Adafruit_BME280 bme;', setup: 'if (!bme.begin(0x76)) Serial.println("BME280 not found");', slow: 'show("T " + String(bme.readTemperature(), 1) + " C");\nshow("H " + String(bme.readHumidity(), 0) + " %");\nshow("P " + String(bme.readPressure() / 100.0, 0) + " hPa");'})},
    dht: {g: 'Датчики', i: '💧', n: 'DHT22 — температура й вологість', max: 2, ma: 2, pins: [['VCC', 'VB'], ['DATA', 'd', '10 кΩ до VCC'], ['GND', 'GND']], t: 'Опитувати не частіше, ніж раз на 2 с. На модулі з платкою резистор уже є.', lib: ['DHT sensor library (Adafruit)'],
      code: c => ({inc: '#include <DHT.h>', glob: `DHT dht${c.k}(${c.p.DATA}, DHT22);`, setup: `dht${c.k}.begin();`, slow: `show("T${c.k} " + String(dht${c.k}.readTemperature(), 1) + " C");\nshow("H${c.k} " + String(dht${c.k}.readHumidity(), 0) + " %");`})},
    ds18: {g: 'Датчики', i: '🌡', n: 'DS18B20 — термометр у гільзі', ma: 2, pins: [['VCC (червоний)', 'VB'], ['DATA (жовтий)', 'd', '4.7 кΩ до VCC'], ['GND (чорний)', 'GND']], t: 'Водостійкий, −55…+125 °C. На один провід можна повісити кілька штук.', lib: ['OneWire', 'DallasTemperature'],
      code: c => ({inc: '#include <OneWire.h>\n#include <DallasTemperature.h>', glob: `OneWire oneWire(${c.p['DATA (жовтий)']});\nDallasTemperature ds(&oneWire);`, setup: 'ds.begin();', slow: 'ds.requestTemperatures();\nshow("DS " + String(ds.getTempCByIndex(0), 1) + " C");'})},
    ina: {g: 'Датчики', i: '⚡', n: 'INA219 — струм і напруга', bus: 'i2c', ad: '0x40', ma: 1, pins: [['VCC', 'V33'], ['GND', 'GND'], ['SDA', 'sda'], ['SCL', 'scl']], t: 'До 26 В і 3.2 А. Вмикається в розрив плюса: джерело → VIN+, навантаження ← VIN−. Мінус спільний із платою.', lib: ['Adafruit INA219'],
      code: () => ({inc: '#include <Wire.h>\n#include <Adafruit_INA219.h>', glob: 'Adafruit_INA219 ina;', setup: 'if (!ina.begin()) Serial.println("INA219 not found");', slow: 'show("U " + String(ina.getBusVoltage_V(), 2) + " V");\nshow("I " + String(ina.getCurrent_mA(), 0) + " mA");'})},
    vbat: {g: 'Датчики', i: '🔋', n: 'Напруга акумулятора 1S', ma: 0, pins: [['Середина дільника', 'a', '100 кΩ + 100 кΩ'], ['Мінус батареї', 'GND']], t: 'Плюс Li-ion → 100 кΩ → вхід → 100 кΩ → мінус. Лише для одного елемента (до 4.2 В); для 12 В порахуйте інший дільник у розділі «Основи».', lib: [],
      code: c => ({glob: `const int VBAT = ${c.p['Середина дільника']};`, slow: `show("Bat " + String(${c.esp ? 'analogReadMilliVolts(VBAT) * 2 / 1000.0' : 'analogRead(VBAT) * 5.0 / 1023.0 * 2'}, 2) + " V");`})},
    pir: {g: 'Датчики', i: '🚶', n: 'Датчик руху HC-SR501', ma: 1, pins: [['VCC', 'V5'], ['OUT', 'd'], ['GND', 'GND']], t: 'Живлення 5 В, вихід 3.3 В — безпечно для ESP32. Після ввімкнення близько хвилини «прогрівається».', lib: [],
      code: c => ({glob: `const int PIR = ${c.p.OUT};`, setup: 'pinMode(PIR, INPUT);', slow: 'show(digitalRead(PIR) ? "Motion: YES" : "Motion: no");'})},
    sr04: {g: 'Датчики', i: '📏', n: 'Далекомір HC-SR04', ma: 15, pins: [['VCC', 'V5'], ['TRIG', 'd'], ['ECHO', 'd', '@div'], ['GND', 'GND']], t: 'Відстань 2–400 см ультразвуком. Вихід ECHO дає 5 В.', lib: [],
      code: c => ({glob: `const int TRIG = ${c.p.TRIG}, ECHO = ${c.p.ECHO};`, setup: 'pinMode(TRIG, OUTPUT);\npinMode(ECHO, INPUT);', slow: 'digitalWrite(TRIG, LOW);\ndelayMicroseconds(2);\ndigitalWrite(TRIG, HIGH);\ndelayMicroseconds(10);\ndigitalWrite(TRIG, LOW);\nunsigned long us = pulseIn(ECHO, HIGH, 30000);\nshow("D " + String(us * 0.0343 / 2, 1) + " cm");'})},
    rtc: {g: 'Датчики', i: '🕒', n: 'Годинник DS3231', bus: 'i2c', ad: '0x68', ma: 1, pins: [['VCC', 'V33'], ['GND', 'GND'], ['SDA', 'sda'], ['SCL', 'scl']], t: 'Точний час із батарейкою. На синіх модулях ZS-042 є коло заряджання: звичайну CR2032 воно може роздути — потрібна LIR2032 або треба прибрати діод.', lib: ['RTClib (Adafruit)'],
      code: () => ({inc: '#include <Wire.h>\n#include <RTClib.h>', glob: 'RTC_DS3231 rtc;', setup: 'if (!rtc.begin()) Serial.println("DS3231 not found");\nif (rtc.lostPower()) rtc.adjust(DateTime(F(__DATE__), F(__TIME__)));', slow: '{\n  DateTime n = rtc.now();\n  char b[17];\n  snprintf(b, sizeof b, "%02d:%02d:%02d", n.hour(), n.minute(), n.second());\n  show(b);\n}'})},
    sd: {g: 'Інше', i: '💾', n: 'Картка microSD (модуль 3.3 В)', bus: 'spi', ma: 100, l33: 1, pins: [['3V3', 'V33'], ['GND', 'GND'], ['CLK', 'sck'], ['DO', 'miso'], ['DI', 'mosi'], ['CS', 'cs']], t: 'Картка до 32 ГБ, FAT32. Для Arduino є модулі на 5 В із перетворювачем рівнів — тоді живлення з 5V.', lib: ['SD'],
      code: c => ({inc: '#include <SPI.h>\n#include <SD.h>', setup: `if (!SD.begin(${c.p.CS})) Serial.println("SD not found");`, slow: `{\n  File f = SD.open("/log.txt", ${c.esp ? 'FILE_APPEND' : 'FILE_WRITE'}); // дописуємо в кінець\n  if (f) {\n    f.print(millis());\n${c.has('gps') ? '    f.print(",");\n    f.print(gps.location.lat(), 6);\n    f.print(",");\n    f.print(gps.location.lng(), 6);\n' : ''}    f.println();\n    f.close();\n  }\n}`})},
    keypad: {g: 'Керування', i: '🔢', n: 'Клавіатура 4×4', ma: 0, pins: [['R1', 'd'], ['R2', 'd'], ['R3', 'd'], ['R4', 'd'], ['C1', 'd'], ['C2', 'd'], ['C3', 'd'], ['C4', 'd']], t: 'Займає 8 виводів. Рахуйте контакти шлейфа зліва, клавішами до себе: спершу чотири рядки, потім чотири стовпці.', lib: ['Keypad'],
      code: c => ({inc: '#include <Keypad.h>', glob: `char keyMap[4][4] = {{'1','2','3','A'}, {'4','5','6','B'}, {'7','8','9','C'}, {'*','0','#','D'}};\nbyte rowPins[4] = {${[1, 2, 3, 4].map(i => c.p['R' + i]).join(', ')}}, colPins[4] = {${[1, 2, 3, 4].map(i => c.p['C' + i]).join(', ')}};\nKeypad keypad = Keypad(makeKeymap(keyMap), rowPins, colPins, 4, 4);`, fast: '{\n  char kk = keypad.getKey();\n  if (kk) {\n    Serial.print("Key ");\n    Serial.println(kk);\n  }\n}'})},
    step: {g: 'Керування', i: '🔄', n: 'Кроковий двигун 28BYJ-48', ma: 250, ext: 1, pins: [['+ (5V)', 'EXT'], ['− (GND)', 'GND'], ['IN1', 'd'], ['IN2', 'd'], ['IN3', 'd'], ['IN4', 'd']], t: 'З платою ULN2003. Один оберт вала — 2048 кроків. Кнопка №1 або «m» у моніторі порту повертає вал на 90°. Для поворотки підійде лише дуже легка антена.', lib: ['Stepper'],
      code: c => ({inc: '#include <Stepper.h>', glob: `Stepper motor(2048, ${c.p.IN1}, ${c.p.IN3}, ${c.p.IN2}, ${c.p.IN4}); // порядок саме такий: IN1, IN3, IN2, IN4`, setup: 'motor.setSpeed(10); // об/хв', tog: 'motor.step(512);', key: ['m', 'motor.step(512);']})},
    relay: {g: 'Керування', i: '🔀', n: 'Реле (модуль 5 В)', max: 4, ma: 75, pins: [['VCC', 'V5'], ['GND', 'GND'], ['IN', 'd']], t: 'Більшість модулів вмикається низьким рівнем. <b>220 В небезпечні для життя</b>: лише в корпусі, при вимкненій мережі, краще з електриком.', lib: [], r5: 1,
      code: c => ({glob: `const int RELAY${c.k} = ${c.p.IN}; // LOW = on`, setup: `digitalWrite(RELAY${c.k}, HIGH);\npinMode(RELAY${c.k}, OUTPUT);`, tog: `digitalWrite(RELAY${c.k}, !digitalRead(RELAY${c.k}));`})},
    servo: {g: 'Керування', i: '⚙️', n: 'Сервопривід SG90', max: 3, ma: 500, ext: 1, pins: [['Червоний', 'EXT'], ['Коричневий', 'GND'], ['Помаранчевий', 'pwm']], t: 'Кут 0–180°. У ривку бере до 0.5 А і більше, тому живлення окреме.', lib: ['ESP32Servo — для ESP32'],
      code: c => ({inc: c.esp ? '#include <ESP32Servo.h>' : '#include <Servo.h>', glob: `Servo servo${c.k};`, setup: `servo${c.k}.attach(${c.p['Помаранчевий']});\nservo${c.k}.write(90);`, tog: `servo${c.k}.write(servo${c.k}.read() > 90 ? 45 : 135);`})},
    ws: {g: 'Керування', i: '🌈', n: 'Стрічка WS2812 (8 шт.)', ma: 480, ext: 1, pins: [['5V', 'EXT'], ['GND', 'GND'], ['DIN', 'd', 'через 330 Ω']], t: 'До 60 мА на діод при білому світлі. Паралельно живленню — конденсатор 1000 мкФ.', lib: ['Adafruit NeoPixel'], w33: 1,
      code: c => ({inc: '#include <Adafruit_NeoPixel.h>', glob: `Adafruit_NeoPixel strip(8, ${c.p.DIN}, NEO_GRB + NEO_KHZ800);`, setup: 'strip.begin();\nstrip.setBrightness(40);\nstrip.fill(strip.Color(0, 150, 80));\nstrip.show();'})},
    led: {g: 'Керування', i: '💡', n: 'Світлодіод', max: 4, ma: 10, pins: [['Анод (довга ніжка)', 'd', 'через 330 Ω'], ['Катод', 'GND']], t: 'Резистор обов\'язковий.', lib: [],
      code: c => ({glob: `const int LED${c.k} = ${c.p['Анод (довга ніжка)']};`, setup: `pinMode(LED${c.k}, OUTPUT);`, tog: `digitalWrite(LED${c.k}, !digitalRead(LED${c.k}));`})},
    btn: {g: 'Керування', i: '🔘', n: 'Кнопка', max: 4, ma: 0, pins: [['Контакт 1', 'd'], ['Контакт 2', 'GND']], t: 'Резистор не потрібен — вмикається внутрішня підтяжка. У скетчі кнопка перемикає світлодіоди, реле й серво з тим самим номером.', lib: [],
      code: c => ({glob: `const int BTN${c.k} = ${c.p['Контакт 1']};`, setup: `pinMode(BTN${c.k}, INPUT_PULLUP);`, btn: 1})},
    buz: {g: 'Керування', i: '🔔', n: 'Активний зумер', ma: 30, pins: [['+', 'd', 'через транзистор, якщо > 20 мА'], ['−', 'GND']], t: 'Активний пищить сам від напруги. У скетчі: короткий сигнал при старті.', lib: [],
      code: c => ({glob: `const int BUZ = ${c.p['+']};`, setup: 'pinMode(BUZ, OUTPUT);\ndigitalWrite(BUZ, HIGH);\ndelay(80);\ndigitalWrite(BUZ, LOW);'})}
  };
  function lora(c, f) {
    const rst = c.p.RST ?? c.p.RESET;
    return {inc: '#include <SPI.h>\n#include <LoRa.h>', setup: `LoRa.setPins(${c.p.NSS}, ${rst}, ${c.p.DIO0});\nif (!LoRa.begin(${f})) Serial.println("LoRa not found");\nLoRa.setTxPower(10); // dBm`, fast: 'if (LoRa.parsePacket()) {\n  String s;\n  while (LoRa.available()) s += (char)LoRa.read();\n  Serial.println("RX: " + s + "  RSSI " + String(LoRa.packetRssi()));\n}', key: ['s', 'LoRa.beginPacket();\nLoRa.print("Hello");\nLoRa.endPacket();\nSerial.println("TX ok");']};
  }

  // Готові схеми: [назва, плата, модулі, опис]
  const P = [
    ['📡 Приймач-передавач LoRa з екраном', 'esp32', {lora868: 1, oled: 1, btn: 1}, 'Дві такі плати — і можна перевіряти дальність LoRa. «s» у моніторі порту надсилає пакет.'],
    ['🛰 GPS-трекер із записом', 'esp32', {gps: 1, oled: 1, sd: 1}, 'Координати на екрані й у файлі log.txt на картці.'],
    ['🌤 Метеостанція', 'esp32', {bme: 1, oled: 1, rtc: 1}, 'Температура, вологість, тиск і час. Усе на двох проводах I²C.'],
    ['🔋 Контроль живлення вузла', 'esp32', {ina: 1, vbat: 1, oled: 1}, 'Скільки споживає Meshtastic-вузол і чи встигає заряджати сонячна батарея.'],
    ['🎙 Маяк або ретранслятор: PTT', 'nano', {ptt: 1, led: 1, btn: 1}, 'Керування передачею рації через оптопару.'],
    ['🚨 Сигналізація', 'esp32', {pir: 1, buz: 1, relay: 1, btn: 1}, 'Рух, зумер і реле.'],
    ['🔥 Термометр підсилювача', 'uno', {ds18: 1, lcd: 1, relay: 1, btn: 1}, 'Датчик на радіаторі, реле для вентилятора.'],
    ['📏 Далекомір', 'uno', {sr04: 1, lcd: 1}, 'Перша схема для навчання.'],
    ['🔭 Поворотка антени', 'esp32', {servo: 2, btn: 2, oled: 1}, 'Азимут і нахил легкої антени двома сервами.']
    , ['🔐 Замок за карткою', 'esp32', {rfid: 1, relay: 1, buz: 1, oled: 1}, 'Зчитує номер картки. Порівняння зі своїм номером допишіть у скетч.'],
    ['📞 SMS із датчиків', 'esp32', {sim: 1, pir: 1, ds18: 1}, 'Команда «t» надсилає пробне SMS; далі прив\'яжіть до датчика руху.']
  ];

  // ---------- розведення ----------
  const NC = {'3V3': '#FF6B6B', '5V': '#FFA24D', '5V зовн.': '#FF7A1A', '4V зовн.': '#FF5CA8', GND: '#8FA3AB'}, PAL = ['#5FD3B4', '#7EB6FF', '#E6D25A', '#C792FF', '#7CE07C', '#FF9BD2', '#59D8F0', '#D9A877', '#B4C0FF', '#A8E05F'];
  function plan(bk, ms) {
    const b = B[bk], used = new Set(), out = {conns: [], warn: [], miss: [], mods: []};
    const keys = Object.keys(M).filter(k => ms[k]);
    const bus = t => keys.some(k => M[k].bus === t);
    if (bus('i2c')) b.i2c.forEach(p => used.add(p)); if (bus('spi')) b.spi.forEach(p => used.add(p)); if (bus('uart')) b.uart.forEach(p => used.add(p));
    const take = t => { const l = (t === 'cs' ? b.cs : t === 'int' ? b.int : t === 'pwm' ? b.pwm : t === 'a' ? b.a : []).concat(t === 'cs' || t === 'd' ? b.d : t === 'int' && b.esp ? b.d : []); const p = l.find(x => !used.has(x)); if (p !== undefined) used.add(p); return p; };
    const FX = {sda: b.i2c[0], scl: b.i2c[1], sck: b.spi[0], miso: b.spi[1], mosi: b.spi[2], rx: b.uart[0], tx: b.uart[1]};
    const items = []; keys.forEach(k => { for (let j = 1; j <= ms[k]; j++) items.push({k, m: M[k], j, id: k + '#' + j, pins: {}}); });
    // спершу найвибагливіші: аналогові, переривання, ШІМ, CS — потім звичайні
    for (const t of ['a', 'int', 'cs', 'pwm', 'd']) for (const it of items) it.m.pins.forEach(([mp, ty]) => { if (ty === t) { const p = take(t); if (p === undefined) out.miss.push(`${it.m.n}: ${mp}`); else it.pins[mp] = p; } });
    for (const it of items) for (const [mp, ty, note] of it.m.pins) {
      let net = ty === 'V33' ? '3V3' : ty === 'V5' ? '5V' : ty === 'VB' ? (b.v === 5 ? '5V' : '3V3') : ty === 'EXT' ? '5V зовн.' : ty === 'EXT4' ? '4V зовн.' : ty === 'GND' ? 'GND' : FX[ty] !== undefined ? FX[ty] : it.pins[mp];
      if (net === undefined) net = '—'; if (FX[ty] !== undefined) it.pins[mp] = net;
      let nt = note || '';
      if (nt === '@div') nt = b.v === 5 ? '' : 'дільник 1 кΩ / 2 кΩ';
      if (nt === '@half') nt = b.v === 5 ? '' : 'дільник 10 кΩ / 10 кΩ';
      if (nt === '@sim') nt = b.v === 5 ? 'дільник 10 кΩ / 10 кΩ' : 'через 1 кΩ';
      if (nt === '@l33') nt = b.v === 5 ? 'дільник 1 кΩ / 2 кΩ' : '';
      if (it.m.l33 && b.v === 5 && !/^(V33|GND|miso)$/.test(ty)) nt = 'через перетворювач рівнів';
      out.conns.push({it, mp, net, nt, ty});
    }
    out.mods = items;
    const n3 = items.filter(i => i.m.pins.some(p => p[1] === 'V33' || (p[1] === 'VB' && b.v !== 5))).reduce((s, i) => s + i.m.ma, 0);
    const n5 = items.filter(i => i.m.pins.some(p => p[1] === 'V5' || (p[1] === 'VB' && b.v === 5))).reduce((s, i) => s + i.m.ma, 0), ne = items.filter(i => i.m.ext).reduce((s, i) => s + i.m.ma, 0);
    out.ma = [n3, n5, ne];
    const W = out.warn;
    if (out.miss.length) W.push('❌ Не вистачило виводів: ' + out.miss.join('; ') + '. Приберіть щось або візьміть більшу плату.');
    const lim = b.esp ? 300 : b.ma3;
    if (n3 > lim) W.push(`⚡ Від 3.3 В потрібно до ${n3} мА, а плата ${b.esp ? 'надійно' : ''} дає близько ${lim} мА. Поставте окремий стабілізатор 3.3 В (AMS1117-3.3), мінуси з'єднайте.`);
    if (n5 > 400) W.push(`⚡ Від 5 В потрібно до ${n5} мА — порт USB може не витягнути, потрібне окреме живлення.`);
    if (ne) W.push(`🔌 Окреме джерело 5 В щонайменше на ${(Math.ceil(ne * 1.3 / 500) * .5).toFixed(1)} А. Його мінус обов'язково з'єднайте з GND плати.`);
    if (items.some(i => i.m.ext4)) W.push('🔋 SIM800L живіть окремо: 3.7–4.2 В, до 2 А (елемент 18650 або перетворювач на 4.0 В). Від 5 В він згорить, від 3.3 В не ввійде в мережу. Мінус з\'єднайте з GND плати.');
    if (b.v === 5 && items.some(i => i.m.l33)) W.push('⚠ Плата має логіку 5 В, а частина модулів — 3.3 В. Потрібен перетворювач рівнів (наприклад, TXS0108E або на BSS138), інакше модуль зіпсується. Модулі з власним перетворювачем рівнів можна підключати напряму.');
    if (b.v !== 5 && items.some(i => i.m.pull5)) W.push('⚠ LCD на 5 В підтягує лінії I²C до 5 В. Поставте перетворювач рівнів або візьміть OLED на 3.3 В.');
    if (b.v !== 5 && items.some(i => i.m.r5)) W.push('⚠ Деякі реле на 5 В не вимикаються від сигналу 3.3 В. Візьміть модуль із позначкою 3.3 В або додайте транзистор.');
    if (b.v !== 5 && items.some(i => i.m.w33)) W.push('ℹ WS2812 від сигналу 3.3 В зазвичай працює, але за паспортом треба більше. Якщо блимає — додайте 74AHCT125.');
    if (items.some(i => i.m.one === 'lora')) W.push('📡 Перш ніж подати живлення, прикрутіть антену до модуля LoRa.');
    if (!b.esp && bk !== 'mega' && items.length > 4) W.push('ℹ В Uno й Nano лише 2 КБ пам\'яті. Багато бібліотек разом можуть не вміститися — тоді беріть Mega або ESP32.');
    return out;
  }
  const pn = (bk, p) => typeof p === 'number' ? (B[bk].esp ? 'IO' + p : 'D' + p) : String(p);

  // ---------- схема SVG ----------
  function svg(bk, pl) {
    const cs = pl.conns.filter(c => c.net !== '—'), order = ['3V3', '5V', 'GND', '5V зовн.', '4V зовн.'];
    const nets = [...new Set(cs.map(c => c.net))].sort((a, b) => { const x = order.indexOf(a), y = order.indexOf(b); return (x < 0 ? 9 : x) - (y < 0 ? 9 : y); });
    let pi = 0; const col = {}; nets.forEach(n => col[n] = NC[n] || PAL[pi++ % PAL.length]);
    const R = 18, bx = 4, bw = 74, lx = bx + bw + 12, ls = 10, mx = lx + nets.length * ls + 8, mw = 178, w = mx + mw + 4;
    const ext = nets.filter(n => / зовн/.test(n)), bn = nets.filter(n => !/ зовн/.test(n));
    let y = 6, o = ''; const at = {}; const jobs = [];
    for (const it of pl.mods) {
      const rows = cs.filter(c => c.it === it), h = 24 + rows.length * R;
      o += `<rect x="${mx}" y="${y}" width="${mw}" height="${h}" rx="8" fill="#1B282F" stroke="#3A4E56"/><text x="${mx + 8}" y="${y + 15}" fill="#E6EEF0" font-size="11" font-weight="700">${esc(it.m.n.split(' — ')[0].split(' (')[0].slice(0, 24))}${it.m.max && pl.mods.filter(q => q.k === it.k).length > 1 ? ' №' + it.j : ''}</text>`;
      rows.forEach((c, i) => { const yy = y + 24 + i * R + 6; jobs.push([c.net, yy]); o += `<text x="${mx + 9}" y="${yy + 4}" fill="#C6D3D8" font-size="10.5">${esc(c.mp)}${c.nt ? ` <tspan fill="#E6D25A" font-size="8.5">${esc(c.nt.replace('через перетворювач рівнів', '⇄ рівні').replace('через транзистор, якщо > 20 мА', '').replace('через ', ''))}</tspan>` : ''}</text>`; });
      y += h + 10;
    }
    const bh = 30 + bn.length * R, tot = Math.max(y, bh + ext.length * 48 + 16), by = 6;
    o += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="8" fill="#17443A" stroke="#5FD3B4"/><text x="${bx + 7}" y="${by + 16}" fill="#fff" font-size="10.5" font-weight="700">${esc(B[bk].n.replace('Arduino ', '').replace(' DevKitC (WROOM-32)', '').replace(/ DevKit.*/, ''))}</text>`;
    bn.forEach((n, i) => { at[n] = by + 32 + i * R; o += `<text x="${bx + bw - 7}" y="${at[n] + 4}" text-anchor="end" fill="${col[n]}" font-size="11" font-weight="700">${pn(bk, n)}</text>`; });
    ext.forEach((en, i) => { const ey = by + bh + 12 + i * 48; at[en] = ey + 24; o += `<rect x="${bx}" y="${ey}" width="${bw}" height="36" rx="8" fill="#4A2A12" stroke="#FFA24D"/><text x="${bx + 6}" y="${ey + 14}" fill="#fff" font-size="9.5">Живлення</text><text x="${bx + bw - 7}" y="${ey + 28}" text-anchor="end" fill="#FFA24D" font-size="11" font-weight="700">+${en.slice(0, 2)}</text>`; });
    let wi = '';
    nets.forEach((n, i) => { const x = lx + i * ls, ys = jobs.filter(j => j[0] === n).map(j => j[1]), all = ys.concat(at[n]), c = col[n];
      wi += `<path d="M${bx + bw} ${at[n]}H${x}M${x} ${Math.min(...all)}V${Math.max(...all)}${ys.map(q => `M${x} ${q}H${mx}`).join('')}" stroke="${c}" stroke-width="2" fill="none"/>` + (ys.length > 1 ? ys.map(q => `<circle cx="${x}" cy="${q}" r="3" fill="${c}"/>`).join('') : ''); });
    return `<svg class="labsvg" viewBox="0 0 ${w} ${tot}" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif" style="background:#10181C;border-radius:12px;display:block">${wi}${o}</svg>`;
  }

  // ---------- скетч ----------
  function sketch(bk, pl) {
    const b = B[bk], inc = new Set(['#include <Arduino.h>']), glob = [], st = [], fast = [], slow = [], keys = [], tog = {}, btns = [], libs = new Set();
    const has = k => pl.mods.some(i => i.k === k), bus = t => pl.mods.some(i => i.m.bus === t);
    for (const it of pl.mods) {
      const c = it.m.code({b: bk, esp: b.esp, p: it.pins, k: it.j, has}); it.m.lib.forEach(l => { if (!/для ESP32/.test(l) || b.esp) libs.add(l); });
      if (c.inc) c.inc.split('\n').forEach(x => inc.add(x)); if (c.glob) glob.push(c.glob); if (c.setup) st.push(c.setup); if (c.fast) fast.push(c.fast); if (c.slow) slow.push(c.slow);
      if (c.key) keys.push(c.key); if (c.tog) (tog[it.j] = tog[it.j] || []).push(c.tog); if (c.btn) btns.push(it.j);
    }
    const ind = (t, n) => t.split('\n').map(l => ' '.repeat(n) + l).join('\n');
    const nt = Math.max(0, ...btns);
    let s = `// ${b.n}\n// Модулі: ${pl.mods.map(i => i.m.n.split(' — ')[0]).join(', ')}\n` + (libs.size ? `// Бібліотеки (Менеджер бібліотек): ${[...libs].join(', ')}\n` : '') + '//\n' + pl.conns.map(c => `// ${c.it.m.n.split(' — ')[0]}${c.it.m.max ? ' ' + c.it.j : ''}: ${c.mp} -> ${pn(bk, c.net)}${c.nt ? ' (' + c.nt + ')' : ''}`).join('\n') + '\n\n';
    s += [...inc].join('\n') + '\n\n' + (glob.length ? glob.join('\n') + '\n\n' : '');
    if (has('oled')) s += 'uint8_t row = 0;\n'; if (has('lcd')) s += 'uint8_t lrow = 0;\n';
    if (slow.length) s += `\nvoid show(String s) {\n  Serial.println(s);\n${has('oled') || has('lcd') ? '  while (s.length() < 16) s += \' \';\n' : ''}${has('oled') ? '  if (row < 8) oled.drawString(0, row++, s.c_str());\n' : ''}${has('lcd') ? '  if (lrow < 2) { lcd.setCursor(0, lrow++); lcd.print(s.substring(0, 16)); }\n' : ''}}\n`;
    s += `\nvoid setup() {\n  Serial.begin(115200);\n`;
    if (b.esp && bus('i2c')) s += `  Wire.begin(${b.i2c[0]}, ${b.i2c[1]}); // SDA, SCL\n`;
    if (b.esp && bus('spi')) s += `  SPI.begin(${b.spi.join(', ')}); // SCK, MISO, MOSI\n`;
    const css = pl.conns.filter(c => c.ty === 'cs' && c.net !== '—'); if (css.length > 1) s += css.map(c => `  pinMode(${c.net}, OUTPUT);\n  digitalWrite(${c.net}, HIGH);\n`).join('');
    s += st.map(x => ind(x, 2)).join('\n') + (st.length ? '\n' : '') + (has('oled') && !slow.length ? '  oled.drawString(0, 0, "Ready");\n' : '') + (has('lcd') && !slow.length ? '  lcd.print("Ready");\n' : '') + '}\n\nvoid loop() {\n';
    if (fast.length) s += fast.map(x => ind(x, 2)).join('\n') + '\n';
    btns.forEach(k => { s += `  {\n    static bool was${k} = false;\n    bool now = digitalRead(BTN${k}) == LOW;\n    if (now != was${k}) {\n      delay(20); // брязкіт контактів\n      was${k} = now;\n      if (now) {\n        Serial.println("Button ${k}");\n${(tog[k] || []).map(x => ind(x, 8) + '\n').join('')}      }\n    }\n  }\n`; });
    if (keys.length) s += `  if (Serial.available()) {\n    char k = Serial.read();\n${keys.map(([q, x]) => `    if (k == '${q}') {\n${ind(x, 6)}\n    }\n`).join('')}  }\n`;
    if (slow.length) s += `  static unsigned long t = 0;\n  if (millis() - t >= 2000) {\n    t = millis();\n${has('oled') ? '    row = 0;\n' : ''}${has('lcd') ? '    lrow = 0;\n' : ''}${slow.map(x => ind(x, 4)).join('\n')}\n  }\n`;
    return s + '}\n';
  }
  const labX = window.labX = {};
  window.labZoom = zoom; window.__lab = {B, M, P, plan, sketch, svg};

  // ---------- сторінки ----------
  const T = {plat: '🧩 Плати', cons: '🛠 Конструктор', sch: '📐 Схеми', mod: '🔌 Модулі', pj: '🧰 Проєкти', fl: '⚡ Прошити ESP32', ser: '🖥 Монітор порту', esp: 'ESP32', ard: 'Arduino', bas: '🧮 Основи'};
  let lt = localStorage.labT || 'plat', cur = JSON.parse(localStorage.labC || '{"b":"esp32","m":{"lora868":1,"oled":1}}');
  let saved = JSON.parse(localStorage.labS || '[]');
  const keep = () => localStorage.labC = JSON.stringify(cur);
  const im = (k, a) => `<img src="lab/${k}.webp" data-zoom alt="${esc(a)}" loading="lazy" style="width:100%;max-height:260px;object-fit:contain;background:#fff;border-radius:12px;display:block;margin:8px 0">`;
  const tbl = r => `<table style="width:100%;border-collapse:collapse;font-size:14px">${r.map(x => `<tr style="border-top:1px solid #2A3A40"><td style="padding:6px 6px 6px 0">${x[0]}</td><td style="padding:6px 0;text-align:right"><b>${x[1]}</b></td></tr>`).join('')}</table>`;
  const CRED = '<p class="muted" style="font-size:12px">Фото й розпіновки: Arduino (docs-content, CC BY-SA 4.0), Espressif (esp-dev-kits, CC BY-SA 4.0), Meshtastic (репозиторій документації, GPL-3.0). Зменшено й перетворено у WebP.</p>';
  function zoom(src) {
    const o = document.createElement('div'); o.id = 'labzoom'; o.style.cssText = 'position:fixed;inset:0;background:#000;z-index:99999;overflow:auto';
    o.innerHTML = `<div style="position:fixed;top:12px;right:12px;display:flex;gap:8px;z-index:2">${[['−', 'm'], ['+', 'p'], ['✕', 'x']].map(([t, k]) => `<button data-z="${k}" style="width:46px;height:46px;border-radius:23px;border:0;background:#5FD3B4;color:#0E1417;font-size:22px;font-weight:700">${t}</button>`).join('')}</div><div id="lzi" style="width:100%;padding:70px 0 40px">${src}</div>`;
    document.body.appendChild(o); let k = 1; const box = o.querySelector('#lzi');
    o.onclick = e => { const z = e.target.dataset.z; if (z === 'x') return o.remove(); const q = z === 'm' ? Math.max(1, k / 1.6) : z === 'p' ? Math.min(7, k * 1.6) : k; if (q === k) return; const cx = (o.scrollLeft + o.clientWidth / 2) / k, cy = (o.scrollTop + o.clientHeight / 2 - 70) / k; k = q; box.style.width = k * 100 + '%'; o.scrollLeft = cx * k - o.clientWidth / 2; o.scrollTop = cy * k + 70 - o.clientHeight / 2; };
  }
  const bsel = id => `<select id="${id}" style="width:100%;height:46px;border-radius:12px;background:#162026;color:#E6EEF0;border:1px solid #2A3A40;padding:0 12px;font-size:15px">${Object.entries(B).map(([k, b]) => `<option value="${k}" ${k === cur.b ? 'selected' : ''}>${b.n}</option>`).join('')}</select>`;
  const wires = (bk, pl) => tbl(pl.conns.map(c => [`${pl.mods.length > 1 ? `<span class="muted">${esc(c.it.m.n.split(' — ')[0].split(' (')[0])}${c.it.m.max && pl.mods.filter(q => q.k === c.it.k).length > 1 ? ' №' + c.it.j : ''}</span> · ` : ''}${esc(c.mp)}${c.nt ? `<div style="color:#E6D25A;font-size:12px">${esc(c.nt)}</div>` : ''}`, esc(pn(bk, c.net))]));

  function pPlat() {
    return `<p>Натисніть на фото або розпіновку, щоб збільшити.</p>` + Object.values(B).map(b => `<h3>${b.n}</h3><p>${b.txt}</p>${im(b.img, b.n)}<b>Розпіновка</b>${im(b.pin, 'Розпіновка ' + b.n)}
      ${tbl([['Логіка', b.v + ' В'], ['I²C: SDA / SCL', b.i2c.map(p => pn(Object.keys(B).find(k => B[k] === b), p)).join(' / ')], ['SPI: SCK / MISO / MOSI', b.spi.map(p => (b.esp ? 'IO' : 'D') + p).join(' / ')], ['UART: RX / TX', b.uart.map(p => (b.esp ? 'IO' : 'D') + p).join(' / ')]])}<ul>${b.warn.map(w => `<li>${w}</li>`).join('')}</ul>`).join('')
      + '<h3>Плати з LoRa (Meshtastic)</h3>' + RADIO.map(r => `<h3>${r.n}</h3><p>${r.t}</p>${im(r.img, r.n)}${r.pin ? '<b>Розпіновка</b>' + im(r.pin, 'Розпіновка ' + r.n) : ''}${tbl(r.p)}`).join('') + `<p class="muted">Виводи — за вихідним кодом прошивки Meshtastic та Arduino-ESP32. На копіях розташування може відрізнятися: звіряйте з написами на платі.</p>` + CRED;
  }
  const pMod = () => `<p>Оберіть плату — підключення покажеться саме для неї.</p>${bsel('lbs')}` + [...new Set(Object.values(M).map(m => m.g))].map(g => `<h3>${g}</h3>` + Object.entries(M).filter(([, m]) => m.g === g).map(([k, m]) => { const pl = plan(cur.b, {[k]: 1}); return `<details style="background:#162026;border-radius:12px;padding:12px;margin:8px 0"><summary><b>${m.i} ${m.n}</b></summary><p>${m.t}</p>${svg(cur.b, pl)}${wires(cur.b, pl)}${pl.warn.map(w => `<p class="muted">${w}</p>`).join('')}${m.lib.length ? `<p class="muted">Бібліотека: ${m.lib.join(', ')}</p>` : ''}<button class="btn" data-ladd="${k}">🛠 Додати в конструктор</button></details>`; }).join('')).join('');
  const pSch = () => '<p>Готові схеми: відкрийте, змініть під себе й візьміть скетч.</p>' + P.map((p, i) => `<details style="background:#162026;border-radius:12px;padding:12px;margin:8px 0"><summary><b>${p[0]}</b><div class="muted" style="font-size:13px">${B[p[1]].n}. ${p[3]}</div></summary><div style="margin-top:10px" data-lsv="${i}"></div><button class="btn pri" data-lpr="${i}" style="margin-top:10px">🛠 Відкрити в конструкторі</button></details>`).join('');
  function pCons() {
    const pl = plan(cur.b, cur.m), any = pl.mods.length, code = any ? sketch(cur.b, pl) : '';
    return `<p>1. Плата</p>${bsel('lbs')}${im(B[cur.b].img, B[cur.b].n).replace('260px', '130px')}<p>2. Модулі</p>` + [...new Set(Object.values(M).map(m => m.g))].map(g => `<div class="muted" style="font-size:12px;margin:8px 0 4px">${g}</div><div style="display:flex;flex-wrap:wrap;gap:6px">${Object.entries(M).filter(([, m]) => m.g === g).map(([k, m]) => `<button class="chip ${cur.m[k] ? 'on' : ''}" data-lm="${k}">${m.i} ${m.n.split(' — ')[0].split(' (')[0]}${cur.m[k] > 1 ? ' ×' + cur.m[k] : ''}</button>`).join('')}</div>`).join('') + '<p class="muted" style="font-size:13px">Повторний дотик додає ще один (кнопки, реле, світлодіоди, серво), далі — прибирає.</p>'
      + (any ? `${pl.warn.map(w => `<div class="warn" style="background:#33301a">${w}</div>`).join('')}<p>3. Схема</p><div data-zoomsvg>${svg(cur.b, pl)}</div><p>4. З'єднання</p>${wires(cur.b, pl)}<p class="muted">Струм, найбільше: 3.3 В — ${pl.ma[0]} мА, 5 В — ${pl.ma[1]} мА${pl.ma[2] ? `, окреме 5 В — ${pl.ma[2]} мА` : ''}</p><p>5. Скетч для Arduino IDE</p><pre class="mono" style="background:#10181C;border-radius:12px;padding:12px;font-size:12px;overflow:auto;max-height:360px;white-space:pre">${esc(code)}</pre><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn pri" id="lcp">📋 Копіювати</button><button class="btn" id="lsf">💾 Файл .ino</button><button class="btn" id="lsh">📤 Надіслати файл</button><button class="btn" id="lpng">🖼 Схема картинкою</button><button class="btn" id="lsv">⭐ Зберегти схему</button><button class="btn" id="lcl">🗑 Очистити</button></div>` : '<p class="muted">Додайте хоча б один модуль.</p>')
      + (saved.length ? `<h3>Збережені</h3>${saved.map((s, i) => `<div class="freq" style="margin-bottom:6px"><button class="chip" data-lop="${i}">${esc(s.n)}</button><button class="chip" data-ldl="${i}">✕</button></div>`).join('')}` : '');
  }
  const pEsp = () => `${im('esp32_parts', 'Будова ESP32 DevKitC')}
    <p class="muted">1 — світлодіод живлення; 2 — контакти; 3 — модуль із антеною; 4 — перетворювач USB; 5 — кнопка BOOT; 6 — USB; 7 — кнопка EN (перезапуск).</p>
    <h3>Перший запуск</h3><ol><li>На комп'ютері встановіть <b>Arduino IDE</b> 2.</li><li>File → Preferences → Additional boards manager URLs, вставте:<div class="mono" style="font-size:12px;word-break:break-all;background:#162026;padding:8px;border-radius:8px;margin:6px 0">https://espressif.github.io/arduino-esp32/package_esp32_index.json</div></li><li>Tools → Board → Boards Manager → знайдіть <b>esp32</b> від Espressif і встановіть.</li><li>Підключіть плату кабелем, що передає дані. Оберіть Tools → Board (для звичайної — <b>ESP32 Dev Module</b>) і Port.</li><li>File → Examples → 01.Basics → Blink, кнопка «→».</li></ol>
    <h3>Не прошивається</h3><ul><li><b>Порту немає:</b> інший кабель (часто він лише зарядний) або драйвер CP210x чи CH340 — яка мікросхема біля USB.</li><li><b>«Connecting…»:</b> тримайте <b>BOOT</b>, коротко натисніть <b>EN</b>, відпустіть BOOT, коли піде запис.</li><li><b>Рідний USB (S3, C3):</b> якщо монітор порту порожній — увімкніть Tools → USB CDC On Boot.</li><li><b>«Brownout detector»:</b> мало живлення. Коротший кабель, інший порт, конденсатор 470 мкФ між 5V і GND.</li><li><b>Не стартує з підключеним модулем:</b> від'єднайте все від GPIO 0, 2, 5, 12, 15.</li></ul>
    <h3>Живлення</h3><ul><li>USB або 5 В на вивід <b>5V</b>. На виводах GPIO — <b>не більше 3.3 В</b>.</li><li>Одночасно USB і зовнішні 5 В на вивід 5V не подавайте.</li><li>Із Wi-Fi короткі сплески струму — до 0.5 А.</li><li>Глибокий сон сам чип — близько 10 мкА, але звичайна плата через стабілізатор і світлодіод їсть кілька мА. Для батареї беріть плату, зроблену під неї.</li></ul>
    <h3>Яку обрати</h3>${tbl([['Перша плата, Bluetooth Classic', 'ESP32'], ['Екран, USB, Meshtastic', 'ESP32-S3'], ['Маленьке й дешеве', 'ESP32-C3'], ['Довго від батареї', 'nRF52840 (RAK4631)']])}
    <h3>Meshtastic на ESP32</h3><ol><li>Готові плати — розділ «Плати». Спершу <b>прикрутіть антену</b>.</li><li>На комп'ютері в Chrome: <b>flasher.meshtastic.org</b> → оберіть точну модель → Flash.</li><li>Регіон, назва, канал — у застосунку Meshtastic.</li><li>Далі підключайте вузол сюди: Ефір → 🕸 Meshtastic.</li></ol>${CRED}`;
  const pArd = () => `${im('uno', 'Arduino Uno R3')}<h3>Перший запуск</h3><ol><li>Встановіть <b>Arduino IDE</b> 2.</li><li>Підключіть плату. Tools → Board → Arduino AVR Boards → Uno, Nano або Mega. Tools → Port.</li><li>File → Examples → 01.Basics → <b>Blink</b> → кнопка «→». Світлодіод біля D13 блимає раз на секунду.</li></ol>
    <h3>З чого складається скетч</h3><pre class="mono" style="background:#10181C;border-radius:12px;padding:12px;font-size:12px;overflow:auto">void setup() {          // один раз при старті
  pinMode(13, OUTPUT);
  Serial.begin(115200);
}
void loop() {           // безкінечно
  digitalWrite(13, HIGH);
  delay(500);
  digitalWrite(13, LOW);
  delay(500);
  Serial.println("ok"); // Tools → Serial Monitor
}</pre>
    <h3>Основні команди</h3>${tbl([['pinMode(n, INPUT_PULLUP)', 'вхід для кнопки'], ['digitalRead(n)', '0 або 1'], ['digitalWrite(n, HIGH)', 'увімкнути'], ['analogRead(A0)', '0…1023'], ['analogWrite(n, 0…255)', 'яскравість, лише ~'], ['millis()', 'мс від старту']])}
    <h3>Живлення</h3><ul><li>USB, роз'єм або <b>VIN: 7–12 В</b>.</li><li>На вивід <b>5V</b> — рівно 5 В, цей вхід нічим не захищений.</li><li>Мотори, серво, стрічки — від окремого джерела зі спільним мінусом.</li></ul>
    <h3>Не прошивається</h3><ul><li><b>«avrdude: not in sync»:</b> не та плата чи порт. Для копій Nano — Processor → Old Bootloader.</li><li><b>Щось підключено до D0, D1</b> — від'єднайте на час прошивки.</li><li><b>Порту немає</b> — драйвер CH340 або інший кабель.</li></ul>${CRED}`;
  const inp = (id, l, v) => `<label style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin:6px 0"><span>${l}</span><input id="${id}" type="number" step="any" value="${v}" style="width:110px"></label>`;
  const pBas = () => `<h3>Резистор для світлодіода</h3>${inp('la', 'Живлення, В', 5)}${inp('lb', 'Падіння на діоді, В', 2)}${inp('lc', 'Струм, мА', 10)}<div class="say" id="lr1"></div><p class="muted">Червоний, жовтий ≈ 2 В; зелений, синій, білий ≈ 3 В.</p>
    <h3>Дільник напруги</h3>${inp('ld', 'Найбільша вхідна, В', 14.4)}${inp('le', 'R1 (до плюса), кΩ', 100)}${inp('lf', 'R2 (до мінуса), кΩ', 27)}<div class="say" id="lr2"></div>
    <h3>Час роботи від батареї</h3>${inp('lg', 'Ємність, мА·год', 3000)}${inp('lh', 'Середній струм, мА', 90)}<div class="say" id="lr3"></div>
    <h3>Шини: чим відрізняються</h3>${tbl([['I²C', '2 проводи, багато модулів за адресами'], ['SPI', '3 спільні + окремий CS на кожен, швидка'], ['UART', '2 проводи навхрест: TX → RX, один модуль'], ['1-Wire', '1 провід, кілька DS18B20']])}
    <h3>Чотири головні правила</h3><ol><li><b>Спільний мінус</b> у всіх частин схеми.</li><li>Збирайте з вимкненим живленням, перед увімкненням ще раз перевірте <b>плюс і мінус</b>.</li><li>3.3 В і 5 В не плутати: 5 В на вході ESP32 його псує.</li><li>Індуктивне навантаження (реле без модуля, мотор) — зі зворотним діодом 1N4007.</li></ol>
    <h3>Кольори резисторів</h3>${tbl([['Чорний 0, коричневий 1, червоний 2', 'помаранчевий 3, жовтий 4'], ['Зелений 5, синій 6, фіолетовий 7', 'сірий 8, білий 9'], ['330 Ω', 'помар.-помар.-коричн.'], ['4.7 кΩ', 'жовт.-фіол.-червон.'], ['10 кΩ', 'коричн.-чорн.-помар.']])}
    <h3>Паяння</h3><ul><li>320–350 °C для припою Sn63/Pb37, спершу грійте контакт і вивід, потім подавайте припій.</li><li>Готове паяння блискуче й увігнуте; кулька — не пропаяно.</li><li>Провітрюйте. Li-ion не паяйте напряму — лише елементи з пелюстками.</li></ul>`;
  function calc() {
    const v = i => parseFloat($('#' + i).value) || 0, E = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2, 10];
    const r = (v('la') - v('lb')) / v('lc') * 1000; let t = 'Напруги живлення замало';
    if (r > 0 && isFinite(r)) { const d = 10 ** Math.floor(Math.log10(r)), n = Math.round(E.find(e => e * d >= r - 1e-6) * d * 100) / 100; t = `Потрібно ${Math.round(r)} Ω → візьміть <b>${n} Ω</b>, на ньому ${Math.round((v('la') - v('lb')) ** 2 / n * 1000)} мВт`; }
    $('#lr1').innerHTML = t;
    const o = v('ld') * v('lf') / (v('le') + v('lf')); $('#lr2').innerHTML = `На вході буде <b>${o.toFixed(2)} В</b> — ${o <= 3.1 ? '✅ підходить для ESP32 і Arduino' : o <= 3.3 ? '⚠ на межі: ESP32 точно міряє приблизно до 3.1 В' : o <= 5 ? '❌ для ESP32 забагато, для Arduino 5 В підходить' : '❌ забагато для обох'}. У коді множте на ${((v('le') + v('lf')) / v('lf')).toFixed(3)}`;
    const h = v('lg') * .8 / v('lh'); $('#lr3').innerHTML = isFinite(h) ? `Приблизно <b>${h < 48 ? h.toFixed(1) + ' год' : (h / 24).toFixed(1) + ' діб'}</b> (враховано 80% ємності)` : '—';
  }
  function renderLab(m) {
    $('#title').textContent = 'Майстерня';
    m.innerHTML = moreTabs() + `<div class="chips" id="labt" style="flex-wrap:wrap">${Object.entries(T).map(([k, n]) => `<button class="chip ${k === lt ? 'on' : ''}" data-lt="${k}">${n}</button>`).join('')}</div><div class="doc" id="labp">${({plat: pPlat, cons: pCons, sch: pSch, mod: pMod, esp: pEsp, ard: pArd, bas: pBas, pj: () => labX.pj(), fl: () => labX.fl(), ser: () => labX.ser()})[lt]()}</div>`;
    const q = (s, f) => m.querySelectorAll(s).forEach(f), redo = () => { keep(); const y = window.scrollY, my = m.scrollTop; renderLab(m); if (typeof bindMoreTabs === 'function') bindMoreTabs(m); window.scrollTo(0, y); m.scrollTop = my; };
    const go = t => { lt = t; localStorage.labT = t; keep(); renderLab(m); bindMoreTabs(m); window.scrollTo(0, 0); m.scrollTop = 0; };
    q('[data-lt]', b => b.onclick = () => go(b.dataset.lt));
    bindZoom(m);
    q('#lbs', s => s.onchange = () => { cur.b = s.value; redo(); });
    q('[data-ladd]', b => b.onclick = () => { add(b.dataset.ladd, 1); go('cons'); });
    q('[data-lpr]', b => b.onclick = () => { const p = P[b.dataset.lpr]; cur = {b: p[1], m: {...p[2]}}; go('cons'); });
    q('[data-lsv]', d => { const p = P[d.dataset.lsv]; d.innerHTML = svg(p[1], plan(p[1], p[2])); d.onclick = () => zoom(d.innerHTML); });
    q('[data-zoomsvg]', d => d.onclick = () => zoom(d.innerHTML));
    q('[data-lm]', b => b.onclick = () => { add(b.dataset.lm); redo(); });
    q('[data-lop]', b => b.onclick = () => { const s = saved[b.dataset.lop]; cur = {b: s.b, m: {...s.m}}; go('cons'); });
    q('[data-ldl]', b => b.onclick = () => { if (!confirm('Видалити збережену схему?')) return; saved.splice(b.dataset.ldl, 1); localStorage.labS = JSON.stringify(saved); redo(); });
    if ($('#lcp')) {
      const code = () => sketch(cur.b, plan(cur.b, cur.m));
      $('#lcp').onclick = e => { const t = document.createElement('textarea'); t.value = code(); document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); e.target.textContent = ok ? '✓ Скопійовано' : 'Не вдалося — скористайтесь «Файл .ino»'; };
      const fn = () => [cur.b, ...Object.keys(M).filter(k => cur.m[k])].join('_').slice(0, 50) + '.ino';
      const send = () => { if (window.Android && Android.shareFile) Android.shareFile(fn(), code()); else shareTxt(fn(), code()); };
      $('#lsh').onclick = send;
      $('#lpng').onclick = async () => {
        try { const pl = plan(cur.b, cur.m), u = await labPng(svg(cur.b, pl), B[cur.b].n + ': ' + pl.mods.map(i => i.m.n.split(' — ')[0].split(' (')[0]).join(', ')), n = fn().replace('.ino', '.png');
          if (window.Android && Android.shareFile) Android.shareFile(n, u); else { const a = document.createElement('a'); a.href = u; a.download = n; a.click(); }
        } catch (e) { alert('❌ ' + e.message); }
      };
      $('#lsf').onclick = () => {
        if (window.Android && Android.saveText) { const r = Android.saveText(fn(), code()); if (r) alert(r); else send(); return; }
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([code()], {type: 'application/octet-stream'})); a.download = fn(); a.click();
      };
      $('#lsv').onclick = () => { const n = prompt('Назва схеми', B[cur.b].n.split(' (')[0]); if (!n) return; saved.push({n, b: cur.b, m: {...cur.m}}); localStorage.labS = JSON.stringify(saved); redo(); };
      $('#lcl').onclick = () => { cur.m = {}; redo(); };
    }
    if (lt === 'pj') labX.bindPj(m); if (lt === 'fl') labX.bindFl(m); if (lt === 'ser') labX.bindSer(m);
    if (lt === 'bas') { q('#labp input', i => i.oninput = calc); calc(); }
  }
  function add(k, only) {
    const m = M[k], n = cur.m[k] || 0;
    if (only && n) return;
    if (n >= (m.max || 1)) delete cur.m[k]; else { if (m.one) Object.keys(M).forEach(x => { if (M[x].one === m.one) delete cur.m[x]; }); cur.m[k] = n + 1; }
  }
  const bindZoom = m => m.querySelectorAll('[data-zoom]').forEach(i => i.onclick = () => zoom(`<img src="${i.getAttribute('src')}" style="width:100%;background:#fff;display:block">`));

  const g = MENU.find(x => x[0] === 'Навчання'); if (g) g[1].push(['lab', '🔧', 'Майстерня']);
  if (typeof DESC === 'object') DESC.lab = 'ESP32, Arduino, розпіновки, схеми, конструктор';
  window.addEventListener('DOMContentLoaded', () => {
  // Фото й підключення в довіднику
  if (typeof GUIDES === 'object') {
    const link = t => `<p><button class="btn" data-golab="plat">🧩 Усі плати й розпіновки</button></p><p><button class="btn pri" data-golab="${t}">🛠 ${t === 'cons' ? 'Конструктор схем' : 'Готові схеми'}</button></p>`;
    GUIDES.mesh[1] += '<h3>Фото, розпіновки, підключення</h3>' + RADIO.map(r => `<p><b>${r.n}.</b> ${r.t}</p>${im(r.img, r.n)}${r.pin ? im(r.pin, 'Розпіновка ' + r.n) : ''}${tbl(r.p)}`).join('') + link('sch') + CRED;
    const pl = plan('esp32', {lora868: 1});
    GUIDES.lora[1] += `<h3>Підключення модуля LoRa до ESP32</h3><div data-zoomsvg>${svg('esp32', pl)}</div>${wires('esp32', pl)}<p>Модуль на 433 МГц (Ra-02, SX1278) підключається так само. Живлення <b>тільки 3.3 В</b>, антену прикрутіть до ввімкнення.</p>${im('esp32', 'ESP32 DevKitC')}<b>Розпіновка ESP32</b>${im('esp32_pin', 'Розпіновка ESP32')}` + link('cons') + CRED;
  }
    const _rm = renderMore;
    renderMore = function (m) {
      if (msub === 'lab') { renderLab(m); bindMoreTabs(m); return; }
      _rm(m);
      if (msub === 'guide') { bindZoom(m); m.querySelectorAll('[data-zoomsvg]').forEach(d => d.onclick = () => zoom(d.innerHTML)); m.querySelectorAll('[data-golab]').forEach(b => b.onclick = () => { lt = b.dataset.golab; localStorage.labT = lt; msub = 'lab'; render(); window.scrollTo(0, 0); m.scrollTop = 0; }); }
    };
    if (typeof goBack === 'function') { const _gb = goBack; window.goBack = function () { const z = document.getElementById('labzoom'); if (z) { z.remove(); return true; } return _gb(); }; }
  });
  if (typeof CHANGES === 'object') CHANGES['6.3'] = ['Конструктор: скетч зберігається файлом .ino у «Завантаження», можна й надіслати файлом'];
  if (typeof CHANGES === 'object') CHANGES['6.2'] = ['Навчання → 🔧 Майстерня: ESP32 і Arduino — фото, розпіновки, 22 модулі, готові схеми', 'Конструктор: обираєте плату й модулі — застосунок розводить виводи, малює схему, попереджає про помилки й пише скетч', 'Довідник LoRa і Meshtastic: фото плат, розпіновки, підключення', 'Незнайома прошивка рації: перед записом питає підтвердження і зберігає копію', 'Meshtastic: виправлено підключення по Bluetooth і Wi-Fi'];
})();
