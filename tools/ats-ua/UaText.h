// Українські написи для екрана ATS Mini. Перекладається лише те, що малюється:
// веб-сторінка, порт і команди лишаються оригінальними, тож застосунки працюють як раніше.
#pragma once
#include <strings.h>
#include "UaFont.h"
static const char *const uaDict[][2] = {
  {"Menu", "Меню"}, {"Settings", "Налаштув."}, {"Mode", "Режим"}, {"Band", "Діапазон"}, {"Volume", "Гучність"}, {"Step", "Крок"}, {"Seek", "Пошук"}, {"Scan", "Огляд"},
  {"Memory", "Пам'ять"}, {"Squelch", "Шумодав"}, {"Bandwidth", "Смуга"}, {"AGC/ATTN", "АРП/Атт."}, {"SoftMute", "М'яке глуш."},
  {"Brightness", "Яскравість"}, {"Date/Time", "Дата й час"}, {"UTC Offset", "Пояс UTC"}, {"Sleep Timer", "Таймер сну"}, {"Sleep Mode", "Режим сну"}, {"Off Timer", "Вимкнення"},
  {"Theme", "Тема"}, {"UI Layout", "Вигляд"}, {"Zoom Menu", "Велике меню"}, {"Scroll Dir.", "Напрямок"}, {"Enc. Accel.", "Прискор."}, {"FM Stereo", "FM стерео"}, {"FM Region", "FM регіон"},
  {"Capacitor", "Ємність"}, {"Amp Class", "Підсилювач"}, {"Calibration", "Калібруван."}, {"DSP Patches", "Патчі DSP"}, {"Load EiBi", "Розкл. EiBi"}, {"Update FW", "Оновлення"},
  {"USB Port", "Порт USB"}, {"TCP Port", "Порт TCP"}, {"About", "Про прилад"},
  {"Auto", "Авто"}, {"Mono", "Моно"}, {"Off", "Вимк."}, {"On", "Увімк."}, {"Locked", "Блок"}, {"Unlocked", "Без блоку"}, {"CPU Sleep", "Сон чипа"}, {"Default", "Звичайний"}, {"S-Meter", "S-метр"},
  {"Unpair All", "Забути всі"}, {"AP Only", "Лише точка"}, {"AP+Connect", "Точка+мер."}, {"Connect", "Мережа"}, {"Sync Only", "Лише час"}, {"Check", "Перевірити"}, {"Update", "Оновити"},
  {"min", "хв"}, {"sec", "с"}, {"Max Attn", "Макс. осл."}, {"Max Gain", "Макс. підс."}, {"Step:", "Крок:"}, {"Vol:", "Гучн:"}, {"BW:", "Смуга:"}, {"AGC:", "АРП:"}, {"Att:", "Атт:"}, {"Zzz:", "Сон:"},
  {"Dial: Volume", "Ручка: гучність"}, {"Dial: Frequency", "Ручка: частота"}, {"Time synchronized", "Час синхронізовано"}, {"NTP sync failed", "Час не отримано"},
  {"Connecting to WiFi network...", "Підключаюсь до Wi-Fi..."}, {"Synchronizing time...", "Отримую час..."}, {"No WiFi connection", "Немає Wi-Fi"}, {"Updating Firmware", "Оновлення прошивки"},
  {"Connecting...", "Підключаюсь..."}, {"DONE!", "ГОТОВО!"}, {"CANCELED!", "СКАСОВАНО!"}, {"Failed connecting to EiBi!", "EiBi не відповідає!"}, {"Loading EiBi Schedule", "Завантажую розклад EiBi"},
};
/** Український напис або той самий вказівник, якщо перекладу немає. */
static inline const char *ua(const char *t) {
  if(t) for(const auto &d : uaDict) if(!strcasecmp(d[0], t)) return d[1];
  return t;
}
