# Репітери

Android-застосунок для радіоаматорів: репітери України (mapy73.pl, HearHam, список Київщини), відстань і азимут за GPS, карта OpenStreetMap, зони покриття для різних антен, аварійні частоти й порядок дій, редактор і запис каналів у Quansheng UV-K1 через OTG-кабель.

## Оновлення
Застосунок раз на 6 годин перевіряє останній випуск (Releases) цього репозиторію й пропонує встановити новий APK.

Новий випуск: підняти `versionCode` і `versionName` у `build.gradle`, закомітити й надіслати тег `v<versionName>` — GitHub Actions збере APK і створить випуск.

## Ліцензії
- Протокол UV-K1 перенесено з CHIRP (GPLv3).
- `RtlUsb.java` (приймач RTL-SDR) перенесено з librtlsdr, гілка RTL-SDR Blog: GPL-2.0-or-later (`LICENSE-GPL-2.0.txt`).
- `rtl433.js` — rtl_433 (GPL-2.0-or-later), зібраний у WebAssembly; обгортка й збірка в `tools/rtl433`.
- `SdrDec.java`: приймання Mode S за зразком dump1090 (BSD, Salvatore Sanfilippo).
- usb-serial-for-android — MIT (`LICENSE-usb-serial-for-android.txt`).
- Дані репітерів: mapy73.pl (AGPL-3.0), HearHam.com, shepherdvovkes/sdr.
- `keystore/app.keystore` — ключ підпису збірок; тримайте репозиторій приватним.
