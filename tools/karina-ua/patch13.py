import struct
from glyphs import *
from keystone import Ks,KS_ARCH_ARM,KS_MODE_THUMB
ks=Ks(KS_ARCH_ARM,KS_MODE_THUMB)
import sys
V3=len(sys.argv)>1 and sys.argv[1]=='v3' # K5 V3: той самий код, але адреси зсунуто
NM='v3' if V3 else 'k1'; o=open(NM+'.bin','rb').read(); d=bytearray(o); B=0x08002800
MAP={0x4a5e:0x4a86,0x8d22:0x8be6,0x51fc:0x5224,0xf298:0xf2dc,0x4ba6:0x4bce,0x10970:0x109b0,0x9be0:0x9c24,0x52e0:0x5308,0x4a1c:0x4a44,0x4a7c:0x4aa4,0x8d40:0x8c04,0x4c3c:0x4c64,0x604:0x604,0x630:0x630,0x5112:0x513a}
def X(a):
    if not V3: return a
    return MAP[a] if a in MAP else a+0x40 if 0x10b00<=a<0x12060 else 1/0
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
    if c=='Ї': return orr(lat(X(0x11427),8,2,'I'),cols(['.##..##'],8,2,1))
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
    return lat(X(0x10eef),3,1,SAME[c]) if c in SAME else cols(TINY[c],3,1,0)
while len(d)%16: d.append(0)
free=len(d); assert V3 or free==0x12ad0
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
font(X(0x11427),95,16,big,X(0x4a1c))
font(X(0x111ed),95,6,lambda c:sm(c,SM_UP,SM_LO),X(0x4a7c))
font(X(0x11d04),95,6,lambda c:sm(c,B_UP,B_LO),X(0x8d40))
font(X(0x10eef),160,3,tiny,X(0x4c3c))
lim=C0+len(own)-1-0x20
for a in (X(0x4a5e),X(0x8d22)):
    assert d[a]==0x5e and d[a+1]&0xf8==0x28,hex(a); d[a]=lim
# ---- меню
M='''Sql=Шумопод|Step=Крок|Power=Потужн.|R_DCS=DCS ПРМ|R_CTCS=CTC ПРМ|T_DCS=DCS ПРД|T_CTCS=CTC ПРД|Shift=Напрям|Offs=Зсув|W/N=Смуга|Scrambl=Скремб.|BusyCL=Зайнято|Mem_ch=Зап.кан|Save=Економ.|VOX=VOX|Light=Підсвіт|DW=2 прийм|Beep=Звуки|TxTime=Час ПРД|Scan=Скан|Name=Вигляд|STE=Хвіст|Mic=Мікроф.|SList=Список|Roger=Роджер|Modulat=Модул.|AM_fix=АРП AM|AMf_lvl=Рів. AM|LNA_hi=МШП LNA|rx_filt=Тон ПРМ|tx_filt=Тон ПРД|Del_ch=Вид.кан|Reset=Скинути|Rename=Назвати|Preset=Профіль|Sql2=Шумод B|Loot=Улов|F Lock=Межі F|Tx All=ПРД все|Sat=Супутн.|F_Corr=Кор. F|r.Open=r.Відкр|r.Close=r.Закр|n.Open=n.Відкр|n.Close=n.Закр|g.Close=g.Закр|g.Open=g.Відкр|PWR=Кал.PWR'''
for i,l in enumerate(M.split('|')):
    a,b=l.split('='); k=X(0x10d6f)+8*i
    assert bytes(d[k:k+8]).split(b'\0')[0]==a.encode(),(a,bytes(d[k:k+8])); e=enc(b); assert len(e)<=8,b
    d[k:k+8]=e.ljust(8,b'\0')
# ---- рядки: (адреса, посилання або None=усі, стара, нова, дрібний шрифт)
K1=open('k1.bin','rb').read()
R=[]
for j in range(0,len(o)-3,4): R.append(struct.unpack_from('<I',o,j)[0]-B)
def S(a,old,new,t=0,only=None):
    if V3:
        q=old.encode('latin1')+b'\0'; c=[i for i in range(0x12060,len(o)) if o[i:i+len(q)]==q and i in R]; w=[i for i in c if o[i-1]==K1[a-1]] or c; assert w,old
        a=min(w,key=lambda i:abs(i-a-0x40)); only=only and [X(z) for z in only]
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
        a,b=x.split('='); k=X(base)+st*i; assert o[k:o.index(b'\0',k)]==a.encode(),(a,o[k:k+st]); T.append((k,put(enc(b))))
A(0x10c18,5,'LOW=МАЛА|MID=СЕРЕДНЯ|HIGH=ВЕЛИКА'); A(0x10c27,4,'OFF=ВИМК|+=+|-=-|upc=upc|scn=скан')
A(0x10c48,4,'OFF=ВИМК|KEY=КНОПКИ|2s=2 с|5s=5 с|10s=10 с|20s=20 с|2m=2 хв|ON=ПОСТІЙНО'); A(0x10c80,4,'OFF=ВИМК|1:1=1:1|1:2=1:2|1:3=1:3|1:4=1:4|MAX=МАКС')
A(0x10c98,5,'OFF=ВИМК|CH_A=КАНАЛ A|CH_B=КАНАЛ B|SCAN=СКАН'); A(0x10cac,3,'TO=5 с|CO=НЕСУЧА|SE=СТОП')
A(0x10cb5,7,'FREQ=ЧАСТОТА|CHAN=КАНАЛ|NAME=НАЗВА|NAME+F=НАЗВА+F'); A(0x10cd1,4,'VFO=VFO|ALL=УСЕ'); A(0x10cd9,7,'OFF=ВИМК')
tb=b''.join(struct.pack('<II',B+a,B+b) for a,b in T)+bytes(8)
def asm(src,at): return bytes(ks.asm(src,B+at)[0])
tab=put(tb,4)
def hook(at,old,src):
    at,old=X(at),X(old)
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
e: bl #{B+X(0x10970)}
pop {{r4,pc}}
.align 2
tb: {imm(B+tab)}''')
# ---- «Назвати»: стрілки йдуть за абеткою, далі латиниця, цифри, знаки (в оригіналі — лише коди 0x20…0x5A)
order=enc(' АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯабвгґдеєжзиіїйклмнопрстуфхцчшщьюя0123456789DFGJLNQRSUVWYZ-./+*#()!?&:_=@')[:-1]
assert len(set(order))==len(order)<255
otab=put(order+b'\0'); at=X(0x604); assert bytes(d[at:at+4])==bytes.fromhex('6a462b6b')
while free%4: put(b'\0')
a=free; put(asm(f'''mov r2,sp
ldr r3,[r5,#0x30]
adds r5,#0x28
ldrb r1,[r5]
subs r5,#0x28
cmp r1,#33
beq e
bx lr
e: uxtb r3,r3
ldr r1,tb
movs r0,#0
l: ldrb r2,[r1,r0]
cmp r2,#0
beq nf
cmp r2,r3
beq fd
adds r0,#1
b l
fd: lsls r2,r4,#24
bmi dn
adds r0,#1
ldrb r2,[r1,r0]
cmp r2,#0
bne ok
nf: ldrb r2,[r1]
b ok
dn: subs r0,#1
bpl g
movs r0,#{len(order)-1}
g: ldrb r2,[r1,r0]
ok: ldr r1,bk
bx r1
.align 2
tb: {imm(B+otab)}
bk: {imm(B+X(0x630)+1)}''',a)); d[at:at+4]=asm('bl #%d'%(B+a),at)
# цифра з клавіатури у «Назвати» ставить саму цифру (в оригіналі виходив порожній символ)
at=X(0x5112); assert bytes(d[at:at+4])==bytes.fromhex('74327431')
while free%4: put(b'\0')
a=free; put(asm('''adds r2,#0x74
adds r1,#0x74
cmp r3,#32
bhs x
m: cmp r3,#10
blo y
subs r3,#10
b m
y: adds r3,#0x30
str r3,[r4,#0x30]
x: bx lr''',a)); d[at:at+4]=asm('bl #%d'%(B+a),at)
# ---- підпис збірки під рядком автора прошивки (autumn rain 22.11 лишається)
sig=put(tenc('Українська: PavelRadar'))
hook(0xf298,0x4ba6,f'''push {{r4,lr}}
sub sp,#8
ldr r4,[sp,#16]
str r4,[sp]
bl #{B+X(0x4ba6)}
str r4,[sp]
ldr r0,sg
movs r1,#20
movs r2,#43
movs r3,#0
bl #{B+X(0x4ba6)}
add sp,#8
pop {{r4,pc}}
.align 2
sg: {imm(B+sig)}''')
while len(d)%16: d.append(0)
assert B+len(d)<0x08020000
open(NM+'ua.bin','wb').write(d); print('size',len(d),hex(len(d)))
# ---- пакування
import re
K=bytes(eval(re.search(r'K=bytes\((\[.*?\])\)',open('unp.py').read()).group(1)))
src=open('/home/user/RepeaterApp/src/main/assets/fw/karina-%s.packed.bin'%NM,'rb').read()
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
open('karina-%s-ua.packed.bin'%NM,'wb').write(pack(bytes(d),ver)); print('ok',ver)
