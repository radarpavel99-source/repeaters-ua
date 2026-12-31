#!/usr/bin/env python3
"""Вносить українські написи в код ats-mini. Якщо код автора змінився і місце не знайдено — зупиняється з помилкою."""
import sys, pathlib, shutil
S = pathlib.Path(sys.argv[1]); H = pathlib.Path(__file__).parent
for f in ('UaFont.h', 'UaText.h'): shutil.copy(H / f, S / f)
def ed(name, L):
    p = S / name; s = p.read_text(encoding='utf-8')
    for a, b in L:
        if s.count(a) != 1: sys.exit(f'{name}: очікував одне місце, знайдено {s.count(a)}: {a[:60]}')
        s = s.replace(a, b)
    p.write_text(s, encoding='utf-8')
inc = ('#include "Draw.h"\n', '#include "Draw.h"\n#include "UaText.h"\n')
ed('Menu.cpp', [inc,
  ('  char buffer[32];\n  spr.drawString(menuText(text, buffer), x, y, font);', '  const char *t = ua(text);\n  if(t != text) { spr.drawString(t, x, y, font == FONT_SMALL ? &UaSmall : &UaLarge); return; }\n  char buffer[32];\n  spr.drawString(menuText(text, buffer), x, y, font);'),
  ('  spr.drawString(text, x + MENU_WIDTH / 2, y + 64 + row * 16, font);', '  const char *t = ua(text);\n  if(t != text) font = &UaSmall;\n  spr.drawString(t, x + MENU_WIDTH / 2, y + 64 + row * 16, font);'),
  ('  char label_memory[16];\n  sprintf(label_memory, "%s %2.2d", menu[MENU_MEMORY], memoryIdx + 1);\n  drawCommon(label_memory, x, y, true);', '  char label_memory[32];\n  snprintf(label_memory, sizeof(label_memory), "%s %2.2d", ua(menu[MENU_MEMORY]), memoryIdx + 1);\n  drawCommon("", x, y, true);\n  spr.setTextDatum(MC_DATUM);\n  spr.setTextColor(TH.menu_hdr);\n  spr.drawString(label_memory, x + MENU_WIDTH / 2, 10+y, &UaSmall);\n  spr.setTextColor(TH.menu_item);'),
])
ed('Draw.cpp', [inc,
  ('  spr.drawString(statusLines[0], x, y, FONT_SMALL);\n    spr.drawString(statusLines[1], x, y+17, FONT_SMALL);', '  for(int i = 0; i < 2; i++) { const char *t = ua(statusLines[i]); spr.drawString(t, x, y + 17 * i, t != statusLines[i] ? (const lgfx::IFont *)&UaSmall : FONT_SMALL); }'),
  ('  spr.drawString(text, left + width / 2, RDS_OFFSET_Y, FONT_LARGE);', '  const char *t = ua(text);\n  spr.drawString(t, left + width / 2, RDS_OFFSET_Y, t != text ? (const lgfx::IFont *)&UaLarge : FONT_LARGE);'),
])
# хто зробив українську збірку: рядок на сторінці авторів приймача, під справжніми авторами
ed('About.cpp', [inc, ('  spr.drawString(AUTHORS_LINE4, 2, 70 + 16 * 3, FONT_SMALL);\n', '  spr.drawString(AUTHORS_LINE4, 2, 70 + 16 * 3, FONT_SMALL);\n  spr.drawString("Українська збірка: PavelRadar", 2, 70 + 16 * 4 + 4, &UaSmall);\n')])
print('ok')
