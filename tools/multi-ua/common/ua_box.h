// Українські написи на екрані RNode замість картинок з англійським текстом: біла плашка, чорні літери 5x8
#pragma once
#include "ua_font.h"
static int uaDraw(int x, int y, const char *s, uint16_t color)
{
    while (*s) {
        uint16_t c = (uint8_t)*s++;
        if (c >= 0xC0) { c = (c & 0x1F) << 6 | (*s & 0x3F); if (*s) s++; }
        for (int k = 0; k < UA_FONT_N; k++) if (UA_FONT[k].c == c) for (int i = 0; i < 5; i++) for (int j = 0; j < 8; j++) if (UA_FONT[k].col[i] >> j & 1) disp_area.drawPixel(x + i, y + j, color);
        x += 5;
    }
    return x;
}
static int uaLen(const char *s) { int n = 0; for (; *s; s++) if ((*s & 0xC0) != 0x80) n++; return n; }
static void uaBox(int y, const char *a, const char *b = "")
{
    disp_area.fillRect(0, y, 64, 27, SSD1306_WHITE);
    uaDraw((65 - uaLen(a) * 5) / 2, y + (*b ? 4 : 5), a, SSD1306_BLACK); uaDraw((65 - uaLen(b) * 5) / 2, y + 14, b, SSD1306_BLACK);
}
