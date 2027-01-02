// Екран українською: спрайт, що перекладає рядок у мить малювання.
// Тексти, які йдуть у порт, на вебсторінки й у команди, лишаються оригінальними.
#pragma once
#include <LovyanGFX.hpp>
#include <string.h>
#include "UaFont.h"
#include "UaDict.h"

static inline bool uaNum(char c) { return (c >= '0' && c <= '9') || strchr(" .:-+/%,", c); }

// Рядок проти шаблону: * - будь-що, # - лише числа. Повертає довжини уривків.
static inline bool uaMatch(const char *p, const char *t, const char **cap, int *len, int n = 0)
{
  while(*p && *p != '*' && *p != '#') if(*p++ != *t++) return false;
  if(!*p) return !*t;
  if(n >= 6) return false;
  const bool num = *p == '#';
  for(int i = 0 ; ; i++)
  {
    if(uaMatch(p + 1, t + i, cap, len, n + 1)) { cap[n] = t; len[n] = i; return true; }
    if(!t[i] || (num && (!t[i] || !uaNum(t[i])))) return false;
  }
}

static inline const char *uaExact(const char *t)
{
  int a = 0, b = UA_WORDS - 1;
  while(a <= b)
  {
    int m = (a + b) / 2, c = strcmp(uaWords[m][0], t);
    if(!c) return uaWords[m][1];
    if(c < 0) a = m + 1; else b = m - 1;
  }
  return nullptr;
}

static inline const char *uaTr(const char *t)
{
  static char out[4][160];
  static uint8_t turn = 0;
  if(!t || !*t) return t;
  if(const char *e = uaExact(t)) return e;
  // Самі числа та вже перекладене шаблонів не потребують
  bool letters = false;
  for(const char *q = t ; *q ; q++) { if(*q & 0x80) return t; if((*q | 32) >= 'a' && (*q | 32) <= 'z') letters = true; }
  if(!letters) return t;
  for(const auto &w : uaPatterns)
  {
    const char *cap[6]; int len[6] = {0};
    const char c = w[0][0];
    if(c != '*' && c != '#' && c != t[0]) continue;
    if(!uaMatch(w[0], t, cap, len)) continue;
    char *o = out[turn++ & 3]; int n = 0, k = 0;
    for(const char *p = w[1] ; *p && n < 150 ; p++)
    {
      if(*p != '*' && *p != '#') { o[n++] = *p; continue; }
      char part[64]; int l = len[k] < 63 ? len[k] : 63;
      memcpy(part, cap[k], l); part[l] = 0; k++;
      const char *u = uaExact(part); if(!u) u = part;
      while(*u && n < 150) o[n++] = *u++;
    }
    while(n && (o[n - 1] & 0xC0) == 0x80 && n >= 150) n--;
    o[n] = 0;
    return o;
  }
  return t;
}

class UaSprite : public LGFX_Sprite
{
  static bool cyr(const char *t) { for( ; t && *t ; t++) if(*t & 0x80) return true; return false; }
  const lgfx::IFont *pick(const char *t, const lgfx::IFont *f)
  {
    if(!cyr(t)) return f;
    if(f == &lgfx::fonts::Font0 || f == &lgfx::fonts::Font2) return &UaSmall;
    if(f == &lgfx::fonts::Font4 || f == &lgfx::fonts::Orbitron_Light_24) return &UaLarge;
    // Довга підказка плавним шрифтом не влізає в екран: пишемо вужчим
    return f != &UaSmall && f != &UaLarge && strlen(t) > 60 && LGFX_Sprite::textWidth(t, f) > 306 ? &UaSmall : f;
  }
public:
  using LGFX_Sprite::LGFX_Sprite;
  size_t drawString(const char *s, int32_t x, int32_t y) { return drawString(s, x, y, getFont()); }
  size_t drawString(const char *s, int32_t x, int32_t y, const lgfx::IFont *f)
  {
    s = uaTr(s); f = pick(s, f);
    return LGFX_Sprite::drawString(s, x, y, f);
  }
  int32_t textWidth(const char *s) { return textWidth(s, getFont()); }
  int32_t textWidth(const char *s, const lgfx::IFont *f) { s = uaTr(s); return LGFX_Sprite::textWidth(s, pick(s, f)); }
  // Паролі й назви мереж показуємо як є
  size_t drawRaw(const char *s, int32_t x, int32_t y, const lgfx::IFont *f) { return LGFX_Sprite::drawString(s, x, y, pick(s, f)); }
  int32_t widthRaw(const char *s, const lgfx::IFont *f) { return LGFX_Sprite::textWidth(s, pick(s, f)); }
#ifdef ARDUINO
  size_t drawString(const String &s, int32_t x, int32_t y) { return drawString(s.c_str(), x, y); }
  size_t drawString(const String &s, int32_t x, int32_t y, const lgfx::IFont *f) { return drawString(s.c_str(), x, y, f); }
  int32_t textWidth(const String &s, const lgfx::IFont *f) { return textWidth(s.c_str(), f); }
#endif
};
