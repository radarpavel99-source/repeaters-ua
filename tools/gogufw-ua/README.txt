Українська збірка GOGUFW 5.1.0 (UV-K1 / UV-K5 V3, повідомлення між раціями). © 2026 PavelRadar, Apache License 2.0.
Основа: Gogu-Qs/GOGUFW-UV-K1-Messenger, тег v5.1.0 (Apache License 2.0), на основі F4HWN Fusion 7.0.0.
Змінено: українські шрифти, тексти меню й листів, набір листів і назв каналів кирилицею, додатки FM VFO, FM Memory і Search.
Вимкнено, щоб звільнити місце: сторінку зайнятої пам'яті в «Інфо» та запис типових частот після скидання. Радіочастина без змін.

Потрібен arm-none-eabi-gcc 15.2 (зі старішим не вміщується).
python3 goguua.py <тека з кодом v5.1.0>
cmake --preset GOGUFW-5.1.0 && cmake --build --preset GOGUFW-5.1.0
