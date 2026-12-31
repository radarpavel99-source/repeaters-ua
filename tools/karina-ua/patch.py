import struct
from glyphs import *
from keystone import Ks,KS_ARCH_ARM,KS_MODE_THUMB
ks=Ks(KS_ARCH_ARM,KS_MODE_THUMB)
o=open('k1.bin','rb').read(); d=bytearray(o); B=0x08002800
C0=0xC0; own=[c for c in ALL if c not in SAME]; CODE={c:C0+i for i,c in enumerate(own)}; assert C0+len(own)<0xFF
def enc(s): 
    return bytes(CODE[c] if c in CODE else ord(SAME.get(c,c)) for c in s)+b'\0'
def tenc(s): return enc(''.join(c.upper() if c in ALL else c for c in s))
# ---- шрифти
def cols(rows,w,p,top):
    b=bytearray(w*p)
    for y,r in enumerate(rows):
        for x,c in enumerate(r):
            if c=='#': assert x<w and 0<=y+top<8*p,(rows,); b[(y+top)//8*w+x]|=1<<((y+top)%8)
    return bytes(b)
def lat(base,w,p,ch): i=base+(ord(ch)-32)*w*p; return o[i:i+w*p]
def orr(a,b): return bytes(x|y for x,y in zip(a,b))
def big(c):
    if c=='Й': return orr(big('И'),cols(['.##.##','..###'],8,2,0))
    if c=='Ї': return orr(lat(0x11427,8,2,'I'),cols(['.##..##'],8,2,1))
    if c=='Ґ': return orr(big('Г'),cols(['.....##','.....##'],8,2,1))
    if c=='й': return orr(big('и'),cols(['.##.##','..###'],8,2,3))
    if c=='ґ': return orr(big('г'),cols(['....##'],8,2,5))
    if c=='ї': return cols(['.##.##','','.###','..##','..##','..##','..##','..##','.####'],8,2,4)
    if c in BIG_UP: return cols(BIG_UP[c],8,2,3)
    r=BIG_LO[c]; return cols(r,8,2,{'б':3,'ф':5}.get(c,6))
def sm(c,U,L):
    if c=='Ї': return cols(['##.##','','.###','..#','..#','..#','.###'] if U is SM_UP else ['##.##','','.####','..##','..##','..##','.####'],6,1,0)
    if c=='ї': return cols(['#.#','','##','.#','.#','###'] if U is SM_UP else ['##.##','','.###','..##','..##','.####'],6,1,1)
    if c in U: return cols(U[c],6,1,0)
    if c in L: r=L[c]; return cols(r,6,1,{5:2,7:0,6:2 if c=='ф' else 1}[len(r)])
    return sm(c,SM_UP,SM_LO)
def tiny(c):
    c=c.upper()
    if c=='Ї': return cols(['#.#','...','.#','.#','.#'],3,1,0)
    return lat(0x10eef,3,1,SAME[c]) if c in SAME else cols(TINY[c],3,1,0)
free=0x12ad0
def put(b,al=1):
    global free
    while free%al: d.append(0); free+=1
    assert len(d)==free; a=free; d.extend(b); free+=len(b); return a
def ptr(at,old,new):
    assert struct.unpack_from('<I',d,at)[0]==B+old,(hex(at),hex(old)); struct.pack_into('<I',d,at,B+new)
def font(base,n,sz,f,lit):
    t=bytearray(o[base:base+n*sz])+bytes((224-n)*sz)
    for c,k in CODE.items(): t[(k-32)*sz:(k-31)*sz]=f(c)
    ptr(lit,base,put(t))
font(0x11427,95,16,big,0x4a1c)
font(0x111ed,95,6,lambda c:sm(c,SM_UP,SM_LO),0x4a7c)
font(0x11d04,95,6,lambda c:sm(c,B_UP,B_LO),0x8d3c+4)
font(0x10eef,160,3,tiny,0x4c3c)
lim=C0+len(own)-1-0x20
for a in (0x4a5e,0x8d22):
    assert d[a]==0x5e and d[a+1]&0xf8==0x28,hex(a); d[a]=lim
# ---- меню
M='''Sql=Шумопод|Step=Крок|Power=Потужн.|R_DCS=DCS ПРМ|R_CTCS=CTC ПРМ|T_DCS=DCS ПРД|T_CTCS=CTC ПРД|Shift=Напрям|Offs=Зсув|W/N=Смуга|Scrambl=Скремб.|BusyCL=Зайнято|Mem_ch=Зап.кан|Save=Економ.|VOX=VOX|Light=Підсвіт|DW=2 прийм|Beep=Звуки|TxTime=Час ПРД|Scan=Скан|Name=Вигляд|STE=Хвіст|Mic=Мікроф.|SList=Список|Roger=Роджер|Modulat=Модул.|AM_fix=АРП AM|AMf_lvl=Рів. AM|LNA_hi=МШП LNA|rx_filt=Тон ПРМ|tx_filt=Тон ПРД|Del_ch=Вид.кан|Reset=Скинути|Rename=Назвати|Preset=Профіль|Sql2=Шумод B|Loot=Улов|F Lock=Межі F|Tx All=ПРД все|Sat=Супутн.|F_Corr=Кор. F|r.Open=r.Відкр|r.Close=r.Закр|n.Open=n.Відкр|n.Close=n.Закр|g.Close=g.Закр|g.Open=g.Відкр|PWR=Кал.PWR'''
for i,l in enumerate(M.split('|')):
    a,b=l.split('='); k=0x10d6f+8*i
    assert bytes(d[k:k+8]).split(b'\0')[0]==a.encode(),(a,bytes(d[k:k+8])); e=enc(b); assert len(e)<=8,b
    d[k:k+8]=e.ljust(8,b'\0')
# ---- рядки: (адреса, посилання або None=усі, стара, нова, дрібний шрифт)
R=[]
for j in range(0,len(o)-3,4): R.append(struct.unpack_from('<I',o,j)[0]-B)
def S(a,old,new,t=0,only=None):
    assert o[a:o.index(b'\0',a)]==old.encode('latin1'),(old,o[a:a+12])
    refs=only or [4*k for k,v in enumerate(R) if v==a]; assert refs,old
    n=put((tenc if t else enc)(new))
    for r in refs: ptr(r,a,n)
S(0x12072,'CH-%03d','КН-%03d'); S(0x1207a,'NULL','НЕМА'); S(0x1209a,'*Lock','*ЗАБЛ',1)
S(0x120c3,'SURE?','ТОЧНО?'); S(0x120c9,'WAIT!','ЧЕКАЙ!'); S(0x120cf,'%d.%02dKHz','%d.%02dкГц'); S(0x120da,'0hz','0Гц')
S(0x120ea,'%d bri','яскр. %d'); S(0x120f1,'MAN','РУЧНА'); S(0x120f5,'%dmin','%d хв'); S(0x120fb,'LIST%d','СПИС.%d')
S(0x12102,'MHz','МГц'); S(0x12106,'%02u:%02um ago','%02u:%02uхв тому',1); S(0x12115,'up/down/*','вгр/вн/*')
S(0x1214f,'FM','РАДІО',0,[0x9be0]); S(0x1215a,'DEFAULT','ЯК МЕЖІ F'); S(0x12162,'ENABLE','ДОЗВІЛ'); S(0x12169,'DISABLE','ЗАБОРОНА')
S(0x1217b,'SCAN CMP','СКАН ГОТОВО'); S(0x12184,'SCAN FAIL','НЕ ЗНАЙДЕНО'); S(0x1218e,'PRESS #','НАТИСНИ #')
S(0x121af,'CH-%03u','КН-%03u'); S(0x121bd,'SCR','СКР',1); S(0x121c1,'SAVE?','ЗАПИС?'); S(0x121c7,'DEL?','ВИДАЛ?')
S(0x121cc,'VFO(CH%02d)','VFO(КН%02d)'); S(0x121d8,'MR(CH%02d)','MR(КН%02d)'); S(0x121e3,'M-SCAN','К-СКАН'); S(0x121e5,'SCAN','СКАН')
S(0x121ea,'CH-%02d','КН-%02d'); S(0x121f2,'Pass/Recov/Err bytes %d/%d/%d','Добре/випр/помил %d/%d/%d',1); S(0x12210,'NONE','НЕМА',1)
S(0x12288,'FREQ:%d.%05d','ЧАСТ:%d.%05d'); S(0x122ac,'SAVE:','ЗАП.:')
S(0x12295,'CTC:%d.%dHz','CTC:%d.%dГц'); S(0x12299,'%d.%dHz','%d.%dГц')
S(0x122b2,'System','Рацію'); S(0x122b9,'activated','увімкнено'); S(0x122c3,'LOCK','ВВЕДИ КОД')
S(0x122ca,'MID','СЕР',1); S(0x122e5,'LOW','МАЛ',1); S(0x122fb,'HIGH','ВЕЛ',1)
S(0x122d5,'NORMAL','НОРМА'); S(0x122dc,'BUSY','ЗАЙН.'); S(0x122e1,'BAT LOW','РОЗРЯД'); S(0x122e9,'TIMEOUT','ТАЙМАУТ'); S(0x122f1,'ALARM','ТРИВОГА'); S(0x122f7,'VOL HIGH','ПЕРЕНАПР')
S(0x1233d,'f start','F почат.'); S(0x12345,'f end','F кінець'); S(0x12356,'%d dBm','%d дБм',1)
S(0x12373,'OFF','ВИМК',0,[0x52e0,0x10c74]); S(0x12377,'ON','УВІМК',0,[0x10c78])
S(0x12373,'OFF','НІ',1,[0x11fe0]); S(0x12377,'ON','ТАК',1,[0x11fe4])
for a,x,y in ((0x123a5,'Mult','Мульт'),(0x123aa,'ATT','Атен'),(0x123ae,'Turbo','Турбо'),(0x123b4,'SQ','Шум'),(0x123b7,'Delay','Затр'),(0x123bd,'Lna','МШП'),(0x123c1,'EXP','Експ'),(0x123c5,'SAVE','Запис'),(0x123ca,'ECO','Еко')): S(a,x,y,1)
# ---- масиви фіксованої ширини: strcpy меню (0x51fc) через таблицю відповідності
T=[]
def A(base,st,l):
    for i,x in enumerate(l.split('|')):
        a,b=x.split('='); k=base+st*i; assert o[k:o.index(b'\0',k)]==a.encode(),(a,o[k:k+st]); T.append((k,put(enc(b))))
A(0x10c18,5,'LOW=МАЛА|MID=СЕРЕДНЯ|HIGH=ВЕЛИКА'); A(0x10c27,4,'OFF=ВИМК|+=+|-=-|upc=upc|scn=скан')
A(0x10c48,4,'OFF=ВИМК|KEY=КНОПКИ|2s=2 с|5s=5 с|10s=10 с|20s=20 с|2m=2 хв|ON=ПОСТІЙНО'); A(0x10c80,4,'OFF=ВИМК|1:1=1:1|1:2=1:2|1:3=1:3|1:4=1:4|MAX=МАКС')
A(0x10c98,5,'OFF=ВИМК|CH_A=КАНАЛ A|CH_B=КАНАЛ B|SCAN=СКАН'); A(0x10cac,3,'TO=5 с|CO=НЕСУЧА|SE=СТОП')
A(0x10cb5,7,'FREQ=ЧАСТОТА|CHAN=КАНАЛ|NAME=НАЗВА|NAME+F=НАЗВА+F'); A(0x10cd1,4,'VFO=VFO|ALL=УСЕ'); A(0x10cd9,7,'OFF=ВИМК')
tb=b''.join(struct.pack('<II',B+a,B+b) for a,b in T)+bytes(8)
def asm(src,at): return bytes(ks.asm(src,B+at)[0])
tab=put(tb,4)
def hook(at,old,src):
    while free%4: put(b'\0')
    a=free; put(asm(src,a)); assert bytes(d[at:at+4])==asm('bl #%d'%(B+old),at),hex(at); d[at:at+4]=asm('bl #%d'%(B+a),at); return a
def imm(v): return '.word %d'%v
hook(0x51fc,0x10970,f'''push {{r4,lr}}
ldr r2,tb
l: ldr r3,[r2]
cmp r3,#0
beq e
cmp r3,r1
beq f
adds r2,#8
b l
f: ldr r1,[r2,#4]
e: bl #{B+0x10970}
pop {{r4,pc}}
.align 2
tb: {imm(B+tab)}''')
# ---- підпис збірки під рядком автора прошивки (autumn rain 22.11 лишається)
sig=put(tenc('Українська: PavelRadar'))
hook(0xf298,0x4ba6,f'''push {{r4,lr}}
sub sp,#8
ldr r4,[sp,#16]
str r4,[sp]
bl #{B+0x4ba6}
str r4,[sp]
ldr r0,sg
movs r1,#20
movs r2,#43
movs r3,#0
bl #{B+0x4ba6}
add sp,#8
pop {{r4,pc}}
.align 2
sg: {imm(B+sig)}''')
while len(d)%16: d.append(0)
assert B+len(d)<0x08020000
open('k1ua.bin','wb').write(d); print('size',len(d),hex(len(d)))
# ---- пакування
import re
K=bytes(eval(re.search(r'K=bytes\((\[.*?\])\)',open('unp.py').read()).group(1)))
src=open('../../src/main/assets/fw/karina-k1.packed.bin','rb').read()
def crc(b):
    c=0
    for x in b:
        c^=x<<8
        for _ in range(8): c=(c<<1^0x1021 if c&0x8000 else c<<1)&0xffff
    return c
def pack(body,ver):
    p=body[:0x2000]+ver+body[0x2000:]; e=bytes(b^K[i%128] for i,b in enumerate(p)); c=crc(e); return e+struct.pack('<H',c)
ver=bytes(b^K[(0x2000+i)%128] for i,b in enumerate(src[0x2000:0x2010]))
assert pack(o,ver)==src,'пакування не відтворює оригінал'
open('karina-k1-ua.packed.bin','wb').write(pack(bytes(d),ver)); print('ok',ver)
