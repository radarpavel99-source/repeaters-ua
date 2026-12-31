#!/usr/bin/env python3
"""Українська збірка RESONIK (ep3mhb/resonik-ats-mini, MIT). Запуск: patch.py <тека ats-mini>.
Кожна заміна має трапитись рівно один раз, інакше збірка зупиняється."""
import json, re, shutil, sys
from pathlib import Path
H, D = Path(__file__).resolve().parent, Path(sys.argv[1])

def load(*names):
    d = {}
    for n in names:
        for i, l in enumerate((H / n).read_text().split('\n')):
            if not l.strip() or l.startswith('# '): continue
            a, s, b = l.partition(' => ')
            assert s and a and b, (n, i + 1, l)
            for c in '*#': assert a.count(c) == b.count(c), l
            assert [c for c in a if c in '*#'] == [c for c in b if c in '*#'], l
            d[a] = b
    return d

STAR = ('*STATION*',)
pat = lambda k: ('*' in k or '#' in k) and k not in STAR
def split(d):
    return {k: v for k, v in d.items() if not pat(k)}, sorted(((k, v) for k, v in d.items() if pat(k)), key=lambda p: -len(re.sub('[*#]', '', p[0])))
q = lambda s: json.dumps(s, ensure_ascii=False)

w, p = split(load('screen.txt', 'names.txt'))
o = ['// Створено patch.py зі screen.txt і names.txt', '#pragma once', f'#define UA_WORDS {len(w)}', 'static const char *const uaWords[UA_WORDS][2] = {']
o += [f'  {{{q(k)}, {q(w[k])}}},' for k in sorted(w, key=lambda s: s.encode())]
o += ['};', 'static const char *const uaPatterns[][2] = {'] + [f'  {{{q(k)}, {q(v)}}},' for k, v in p] + ['};']
(D / 'UaDict.h').write_text('\n'.join(o) + '\n')

w, p = split(load('screen.txt', 'names.txt', 'web.txt'))
js = (H / 'ua.js').read_text().replace('__DICT__', json.dumps(w, ensure_ascii=False, separators=(',', ':'))).replace('__PAT__', json.dumps(p, ensure_ascii=False, separators=(',', ':')))
assert ')UAJS"' not in js
parts = []; b = js.encode()
while b:
    n = min(12000, len(b))
    while n < len(b) and (b[n] & 0xC0) == 0x80: n -= 1
    parts.append(b[:n].decode()); b = b[n:]
(D / 'UaWeb.h').write_text('// Створено patch.py з ua.js\n#pragma once\nstatic const char uaJs[] =\n' + '\n'.join(f'R"UAJS({x})UAJS"' for x in parts) + ';\n')
for f in ('UaSprite.h', 'FontInter14.h', 'FontInter15.h'): shutil.copy(H / f, D / f)
shutil.copy(H.parent / 'UaFont.h', D / 'UaFont.h')

def ed(f, subs):
    t = (D / f).read_text()
    for a, b in subs:
        assert t.count(a) == 1, (f, t.count(a), a)
        t = t.replace(a, b)
    (D / f).write_text(t)

ed('Common.h', [('extern LGFX_Sprite spr;', '#include "UaSprite.h"\nextern UaSprite spr;')])
ed('TileDraw.h', [('    char label[20];', '    char label[48];'),
    ('for(const char *p = items[i].label ; *p', 'for(const char *p = uaTr(items[i].label) ; *p')])
ed('OnAir.cpp', [('return(strcasecmp(x->label ? x->label : x->key, y->label ? y->label : y->key));',
    'return(strcasecmp(uaTr(x->label ? x->label : x->key), uaTr(y->label ? y->label : y->key)));')])
ed('About.cpp', [('  spr.drawString(AUTHORS_LINE1, 2, 70, FONT_SMALL);', '  spr.drawString("Українська збірка: PavelRadar", 2, 55, FONT_SMALL);\n  spr.drawString(AUTHORS_LINE1, 2, 70, FONT_SMALL);')])
# Самооновлення з мережі поставило б англійський оригінал замість української збірки
ed('Ota.cpp', [('static bool otaDownloadLatest(bool install)\n{\n', 'static bool otaDownloadLatest(bool install)\n{\n  return otaFail("Upload the file on the Update web page");\n')])
ed('UpdateNotice.cpp', [('  if(!updNoticeIdx) return(false);\n  if(!firstSeen)', '  return(false);\n  if(!firstSeen)')])
ed('PageCommon.h', [('rel=\\"noopener\\">GitHub</a></footer>\\n"', 'rel=\\"noopener\\">GitHub</a></footer>\\n<script src=\\"/ua.js\\" defer></script>\\n"')])
ed('Web.cpp', [('  server.on("/splash.png", HTTP_GET', '''  server.on("/ua.js", HTTP_GET, [] (AsyncWebServerRequest *request) {
    AsyncWebServerResponse *r = request->beginResponse(200, "application/javascript; charset=utf-8", (const uint8_t *)uaJs, sizeof(uaJs) - 1);
    r->addHeader("Cache-Control", "max-age=600");
    request->send(r);
  });

  server.on("/splash.png", HTTP_GET'''), ('#include "Common.h"\n', '#include "Common.h"\n#include "UaWeb.h"\n')])

# Гучність відразу. Пункт «Нова версія» тут зайвий, його місце займає «Гучн.ручкою»
ed('ats-mini.ino', [('LGFX_Sprite spr(&tft);', 'UaSprite spr(&tft);'),
    ('''  bool changed = false;
  if(pressed)
  {
    switch(currentCmd)''', '''  bool changed = false;
  // Українська збірка: гучність без меню (Звук > Гучн.ручкою)
  if((currentCmd == CMD_NONE && (dirVolIdx == 2 ? !pressed : dirVolIdx == 1 && pressed)) ||
     ((currentCmd == CMD_SCAN || currentCmd == CMD_FT8) && dirVolIdx && pressed))
  {
    if(muteOn(MUTE_MAIN)) muteOn(MUTE_MAIN, false);
    doVolume(enc);
    char v[8];
    snprintf(v, sizeof(v), "%d", volume);
    statusShow("Volume", v, 1500);
    elapsedSleep = elapsedCommand = millis();
    return true;
  }
  if(currentCmd == CMD_NONE && dirVolIdx == 2 && pressed && !freqLock)
  {
    changed = doTune(accelerated);
    prefsRequestSave(SAVE_CUR_BAND);
    elapsedSleep = elapsedCommand = millis();
    return changed;
  }
  if(pressed)
  {
    switch(currentCmd)''')])
ed('Menu.h', [('extern uint8_t freqLock; ', 'extern uint8_t dirVolIdx;          // Гучність відразу: 0 як в оригіналі, 1 тисни й крути, 2 просто крути\nextern uint8_t freqLock; ')])
ed('Menu.cpp', [('uint8_t freqLock = 0;', 'uint8_t dirVolIdx = 1;\nstatic const char *const dirVolDesc[] = { "As original", "Hold & turn", "Turn" };\nuint8_t freqLock = 0;'),
    ('  "Upd. Notice",', '  "Dir. Volume",'),
    ('{ TI_PERF, TILE_SET | MENU_PERF }, { TI_FIRMWARE, TILE_SET | MENU_UPDNOTICE },', '{ TI_PERF, TILE_SET | MENU_PERF },'),
    ('  { TI_VOLUME, MENU_VOLUME }, { TI_AGC, MENU_AGC_ATT },', '  { TI_VOLUME, MENU_VOLUME }, { TI_KNOB, TILE_SET | MENU_UPDNOTICE }, { TI_AGC, MENU_AGC_ATT },'),
    ('updNoticeIdx = wrap_range(updNoticeIdx, scrollDirection * enc, 0, 1);', '''dirVolIdx = wrap_range(dirVolIdx, scrollDirection * enc, 0, 2);
      if(dirVolIdx) statusShow("Direct volume", dirVolIdx == 1 ? "Hold the knob and turn" : "Turn: volume. Hold+turn: tuning");'''),
    ('drawOptionList(settings[MENU_UPDNOTICE], updNoticeDesc, 2, updNoticeIdx, x, y, sx)', 'drawOptionList(settings[MENU_UPDNOTICE], dirVolDesc, 3, dirVolIdx, x, y, sx)'),
    ('return(updNoticeDesc[i]);', 'return(dirVolDesc[i]);'),
    ('v.count = 2; v.idx = updNoticeIdx;', 'v.count = 3; v.idx = dirVolIdx;'),
    ('wjItem(j, CMD_UPDSET, "Power and time", "New version notice", "b"); j += \'}\';', 'wjItem(j, CMD_UPDSET, "Audio", "Direct volume", "l"); j += ",\\"o\\":"; wjList(j, dirVolDesc, ITEM_COUNT(dirVolDesc)); j += \'}\';'),
    ('kv(CMD_UPDSET, updNoticeIdx);', 'kv(CMD_UPDSET, dirVolIdx);'),
    ('updNoticeIdx = v ? 1 : 0;', 'dirVolIdx = v > 2 ? 1 : v;')])
ed('Storage.cpp', [('    prefs.putUChar("FreqLock", ', '    prefs.putUChar("DirVol",      dirVolIdx);      // Гучність відразу (українська збірка)\n    prefs.putUChar("FreqLock", '),
    ('    freqLock       = prefs.getUChar(', '    dirVolIdx      = prefs.getUChar("DirVol", dirVolIdx); if(dirVolIdx > 2) dirVolIdx = 1;\n    freqLock       = prefs.getUChar(')])
print(len(w), 'рядків,', len(p), 'шаблонів, вебсловник', len(js.encode()), 'Б')
