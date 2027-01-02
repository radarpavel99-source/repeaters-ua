#!/usr/bin/env python3
"""Робить UaFont.h: кириличні шрифти для LovyanGFX (GFXfont) з Liberation Sans (SIL OFL 1.1)."""
import sys
from PIL import Image, ImageDraw, ImageFont
R = [(0x20, 0x7E), (0xB0, 0xB0), (0x404, 0x404), (0x406, 0x407), (0x410, 0x44F), (0x454, 0x454), (0x456, 0x457), (0x490, 0x491)]
def make(name, path, size, adv):
    f = ImageFont.truetype(path, size); bm = bytearray(); gl = []
    for a, b in R:
        for c in range(a, b + 1):
            ch = chr(c); im = Image.new('1', (60, 60), 0); d = ImageDraw.Draw(im); d.fontmode = '1'
            d.text((15, 40), ch, 1, font=f, anchor='ls'); bb = im.getbbox(); w = round(f.getlength(ch))
            if not bb: gl.append((len(bm), 0, 0, w, 0, 0)); continue
            x0, y0, x1, y1 = bb; off = len(bm); bits = [1 if im.getpixel((x, y)) else 0 for y in range(y0, y1) for x in range(x0, x1)]
            bits += [0] * (-len(bits) % 8)
            for i in range(0, len(bits), 8): bm.append(int(''.join(map(str, bits[i:i + 8])), 2))
            gl.append((off, x1 - x0, y1 - y0, w, x0 - 15, y0 - 40))
    o = [f'static const uint8_t {name}_b[] = {{{",".join(map(str, bm))}}};', f'static const lgfx::GFXglyph {name}_g[] = {{{",".join("{%d,%d,%d,%d,%d,%d}" % g for g in gl)}}};']
    base = 0; r = []
    for a, b in R: r.append('{%d,%d,%d}' % (a, b, base)); base += b - a + 1
    o.append(f'static const lgfx::EncodeRange {name}_r[] = {{{",".join(r)}}};')
    o.append(f'static const lgfx::GFXfont {name}((uint8_t*){name}_b, (lgfx::GFXglyph*){name}_g, {R[0][0]}, {R[-1][1]}, {adv}, {len(R)}, (lgfx::EncodeRange*){name}_r);')
    return '\n'.join(o)
D = '/usr/share/fonts/truetype/liberation/'
print('// Створено font.py з Liberation Sans, SIL Open Font License 1.1\n#pragma once\n#include <LovyanGFX.hpp>')
print(make('UaSmall', D + 'LiberationSans-Regular.ttf', 13, 16)); print(make('UaLarge', D + 'LiberationSans-Regular.ttf', 22, 26))
