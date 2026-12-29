"""Шрифт 5x8 (X11 misc-fixed, суспільне надбання) для кирилиці MeshCore: 5 стовпців на знак, біт 0 згори."""
import sys; sys.path.insert(0,'')
def load(f):
    g={};c=None;r=None
    for l in open(f,encoding='latin1'):
        w=l.split()
        if not w: continue
        if w[0]=='ENCODING': c=int(w[1])
        elif w[0]=='BBX': b=list(map(int,w[1:5]))
        elif w[0]=='BITMAP': r=[]
        elif w[0]=='ENDCHAR': g[c]=(b,r);r=None
        elif r is not None: r.append(int(w[0],16))
    return g
def main(bdf,out):
    g=load(bdf);ch=[c for c in list(range(0x20,0x7F))+list(range(0x401,0x460))+[0x490,0x491,0x2BC,0x2019,0xAB,0xBB,0x2014,0x2013,0x2116,0xB0] if c in g];L=[]
    for c in sorted(ch):
        b,r=g[c];top=7-(b[1]+b[3]);col=[0]*5
        for i,x in enumerate(r):
            for k in range(5):
                if x>>(7-k)&1 and 0<=top+i<8: col[k]|=1<<(top+i)
        L.append('{0x%04X,{%s}}'%(c,','.join('0x%02X'%x for x in col)))
    open(out,'w').write('// Створено font.py з 5x8.bdf (X11 misc-fixed, суспільне надбання)\n#pragma once\n#include <stdint.h>\nstruct UaGlyph { uint16_t c; uint8_t col[5]; };\nstatic const UaGlyph UA_FONT[] = {\n'+',\n'.join(L)+'};\nstatic const int UA_FONT_N = %d;\n'%len(L))
main(sys.argv[1],sys.argv[2])
