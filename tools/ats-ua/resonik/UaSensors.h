// © 2026 PavelRadar. MIT. Датчики погоди для ATS Mini (українська збірка RESONIK)
// I2C: GPIO12 = SDA, GPIO13 = SCL. DS18B20: GPIO14, резистор 4,7 кОм до 3,3 В.
// GPIO11 не чіпаємо: на платах V4B туди заведено звук. Шина приймача SI4732 окрема.
#pragma once
#include <stdint.h>
struct UaSensors { volatile float t, h, p, lx, out; volatile uint8_t n; };   // NAN = немає даних
extern UaSensors uaSens;
void uaSensorsStart();
void uaSensorsDraw(bool wifi);   // верхній рядок екрана
int uaSensorsText(char *b, int n, bool web);
