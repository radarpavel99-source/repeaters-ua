# Українська збірка Karina 02.11 для UV-K5 / K5(8) / K6 (процесор DP32G030). Шрифти, тексти й .data стиснуті LZ, розпаковуються під час запуску.
import struct,sys,re
sys.path.insert(0,'..')
from glyphs import *
from keystone import Ks,KS_ARCH_ARM,KS_MODE_THUMB
ks=Ks(KS_ARCH_ARM,KS_MODE_THUMB)
o=open('k5.bin','rb').read(); d=bytearray(o); assert len(o)==61380
C0=0x80; own=[c for c in ALL if c not in SAME]; CODE={c:C0+i for i,c in enumerate(own)}; END=C0+len(own); assert END<=0xB1
def enc(s): return bytes(CODE[c] if c in CODE else ord(SAME.get(c,c)) for c in s)+b'\0'
def tenc(s): return enc(''.join(c.upper() if c in ALL else c for c in s))
src=open('../patch.py').read(); exec(src[src.index('def cols('):src.index('free=0x12ad0')].replace('0x11427','0xdd0c').replace('0x11d04','0xe4ef').replace('0x111ed','0xdad2').replace('0x10eef','0xd7d4'))
RAM0=0x200019a4; R=bytearray()
def put(b): 
    a=RAM0+len(R); R.extend(b); return a
def ptr(at,old,new): assert struct.unpack_from('<I',d,at)[0]==old,hex(at); struct.pack_into('<I',d,at,new)
def font(base,have,n,sz,f,lit):
    t=bytearray(o[base:base+min(have,n)*sz]).ljust(n*sz,b'\0')
    for c,k in CODE.items(): t[(k-32)*sz:(k-31)*sz]=f(c)
    ptr(lit,base,put(t))
n=END-0x20
font(0xdd0c,95,n,16,big,0x3bdc); font(0xdad2,95,n,6,lambda c:sm(c,SM_UP,SM_LO),0x3c3c); font(0xe4ef,95,n,6,lambda c:sm(c,B_UP,B_LO),0x9740); font(0xd7d4,160,0xB2-0x20,3,tiny,0x3d30)
for a in (0x3c1e,0x9722): assert d[a]==0x5e and d[a+1]&0xf8==0x28; d[a]=n-1
M={k:v for k,v in (l.split('=') for l in re.search(r"M='''(.*?)'''",src,re.S).group(1).split('|'))}
for i in range(40):
    k=0xd694+8*i; a=o[k:k+8].split(b'\0')[0].decode(); e=enc(M[a]); assert len(e)<=8; d[k:k+8]=e.ljust(8,b'\0')
REF={}
for j in range(0,len(o)-3,4): REF.setdefault(struct.unpack_from('<I',o,j)[0],[]).append(j)
LIT={((p+4)&~3)+o[p]*4 for p in range(0xc0,0xd2d8,2) if o[p+1]>>3==9}
TAB=[(0xd4c8,0xd508),(0xd5d8,0xd604),(0xe72c,0xe7be),(0xea4c,0xefc4)]
def S(a,old,new,t=0,only=None):
    assert o[a:o.index(b'\0',a)]==old.encode('latin1'),(old,o[a:a+12])
    refs=only or REF.get(a,[]); assert refs,(old,hex(a))
    for r in refs: assert r in LIT or any(x<=r<y for x,y in TAB),(old,hex(r))
    n=put((tenc if t else enc)(new))
    for r in refs: ptr(r,a,n)
def F(old,new,t=0,only=None): # за текстом
    a=o.index(b'\0'+old.encode('latin1')+b'\0',0xe7bd)+1; S(a,old,new,t,only)
S(0xe7be,'CH-%03d','КН-%03d') if 0xe7be in REF else None
for a,b in (('NULL','НЕМА'),('SURE?','ТОЧНО?'),('WAIT!','ЧЕКАЙ!'),('%d.%02dKHz','%d.%02dкГц'),('%d bri','яскр. %d'),('MAN','РУЧНА'),('%dmin','%d хв'),('LIST%d','СПИС.%d'),('MHz','МГц'),('up/down/*','вгр/вн/*'),('SCAN CMP','СКАН ГОТОВО'),('SCAN FAIL','НЕ ЗНАЙДЕНО'),('PRESS #','НАТИСНИ #'),('CH-%03u','КН-%03u'),('SAVE?','ЗАПИС?'),('DEL?','ВИДАЛ?'),('VFO(CH%02d)','VFO(КН%02d)'),('MR(CH%02d)','MR(КН%02d)'),('M-SCAN','К-СКАН'),('CH-%02d','КН-%02d'),('FREQ:%d.%05d','ЧАСТ:%d.%05d'),('CTC:%d.%dHz','CTC:%d.%dГц'),('SAVE:','ЗАП.:'),('System','Рацію'),('activated','увімкнено'),('LOCK','ВВЕДИ КОД'),('NORMAL','НОРМА'),('BUSY','ЗАЙН.'),('BAT LOW','РОЗРЯД'),('TIMEOUT','ТАЙМАУТ'),('ALARM','ТРИВОГА'),('VOL HIGH','ПЕРЕНАПР'),('DEFAULT','ЯК МЕЖІ F'),('ENABLE','ДОЗВІЛ'),('DISABLE','ЗАБОРОНА'),('f start','F почат.'),('f end','F кінець')): F(a,b)
S(0xe8b7,'SCAN','СКАН'); S(0xe8dd,'%d.%dHz','%d.%dГц')
F('MID','СЕР',1); S(0xe929,'LOW','МАЛ',1); S(0xe947,'HIGH','ВЕЛ',1); F('%d dBm','%d дБм',1)
S(0xe9e3,'OFF','ВИМК',0,[0x4394,0xd500]); S(0xe9e7,'ON','УВІМК',0,[0xd504]); S(0xe9e3,'OFF','НІ',1,[0xe730]); S(0xe9e7,'ON','ТАК',1,[0xe734])
for a,b,e in ((0xea15,'Mult','Мульт'),(0xea1a,'ATT','Атен'),(0xea1e,'Turbo','Турбо'),(0xea24,'SQ','Шум'),(0xea27,'Delay','Затр'),(0xea2d,'Lna','МШП'),(0xea31,'EXP','Експ'),(0xea35,'SAVE','Запис'),(0xea3a,'ECO','Еко')): S(a,b,e,1)
T=[]
def A(base,st,l):
    for i,x in enumerate(l.split('|')):
        a,b=x.split('='); k=base+st*i; assert o[k:o.index(b'\0',k)]==a.encode(),(a,o[k:k+st]); T.append((k,put(enc(b))))
A(0xd4a6,5,'LOW=МАЛА|MID=СЕРЕДНЯ|HIGH=ВЕЛИКА'); A(0xd4b5,4,'OFF=ВИМК|+=+|-=-|upc=upc')
A(0xd4d4,4,'OFF=ВИМК|KEY=КНОПКИ|2s=2 с|5s=5 с|10s=10 с|20s=20 с|2m=2 хв|ON=ПОСТІЙНО'); A(0xd50c,4,'OFF=ВИМК|1:1=1:1|1:2=1:2|1:3=1:3|1:4=1:4|MAX=МАКС')
A(0xd524,5,'OFF=ВИМК|CH_A=КАНАЛ A|CH_B=КАНАЛ B|SCAN=СКАН'); A(0xd538,3,'TO=5 с|CO=НЕСУЧА|SE=СТОП')
A(0xd541,7,'FREQ=ЧАСТОТА|CHAN=КАНАЛ|NAME=НАЗВА|NAME+F=НАЗВА+F'); A(0xd55d,4,'VFO=VFO|ALL=УСЕ'); A(0xd565,7,'OFF=ВИМК')
sig=put(tenc('Українська: PavelRadar'))
while len(R)%4: R.append(0)
tab=put(b''.join(struct.pack('<II',a,b) for a,b in T)+bytes(8))
# ---- LZ: біт 1 — літерал, 0 — (зсув 12 біт, довжина 3+)
def lz(hist,x):
    h=hist[-4095:]; b=h+x; s=len(h); N=len(b); best=[None]*(N+1); best[N]=(0,0,0)
    for i in range(N-1,s-1,-1):
        c=(9+best[i+1][0],1,0); ml=min(N-i,273); L=0
        for p in range(max(0,i-4095),i):
            if L and (i+L>=N or b[p+L]!=b[i+L]): continue
            l=0
            while l<ml and b[p+l]==b[i+l]: l+=1
            if l>L:
                for m in range(max(3,L+1),l+1):
                    v=(17+(8 if m>=18 else 0)+best[i+m][0],m,i-p)
                    if v[0]<c[0]: c=v
                L=l
                if L==ml: break
        best[i]=c
    out=bytearray(); i=s; k=8
    while i<N:
        if k==8: f=len(out); out.append(0); k=0
        _,l,of=best[i]
        if of==0: out[f]|=1<<k; out.append(b[i])
        else:
            z=l-3; out+=bytes([of&255,of>>8|min(z,15)<<4])
            if z>=15: out.append(z-15)
        k+=1; i+=l
    return bytes(out)
def asm(s,at): return bytes(ks.asm(s,at)[0])
HOLES=[[0xdad2,0xe2fc],[0xea4c,0xf000],[0xe4ef,0xe729],[0xd7d4,0xd9b4]]
for a,b in HOLES: d.extend(b'\xff'*(max(0,b-len(d))))
data=bytes(d[0xea4c:0xefc4])
for a,b in HOLES: d[a:b]=b'\xff'*(b-a)
def take(n,al=1):
    for h in sorted(HOLES,key=lambda h:h[1]-h[0]):
        a=(h[0]+al-1)//al*al
        if a+n<=h[1]: h[0]=a+n; return a
    raise SystemExit('не влазить %d: %s'%(n,HOLES))
def place(b,al=1): a=take(len(b),al); d[a:a+len(b)]=b; return a
def hook(at,old,s):
    b=asm(s,0x8000); a=take(len(b)+4,4); b=asm(s,a); d[a:a+len(b)]=b
    assert bytes(d[at:at+4])==asm('bl #%d'%old,at),hex(at); d[at:at+4]=asm('bl #%d'%a,at)
hook(0x41e4,0xd26c,f'''push {{r4,lr}}
ldr r2,tb
l: ldr r3,[r2]
cmp r3,#0
beq e
cmp r3,r1
beq f
adds r2,#8
b l
f: ldr r1,[r2,#4]
e: bl #{0xd26c}
pop {{r4,pc}}
.align 2
tb: .word {tab}''')
hook(0x82f4,0x3c9a,f'''push {{r4,lr}}
sub sp,#8
ldr r4,[sp,#16]
str r4,[sp]
bl #{0x3c9a}
str r4,[sp]
ldr r0,sg
movs r1,#20
movs r2,#43
movs r3,#0
bl #{0x3c9a}
add sp,#8
pop {{r4,pc}}
.align 2
sg: .word {sig}''')
segs=[]; z=lz(b'',data); segs.append((place(z),0x20000000,0x20000000+len(data)))
DEC='''push {{r4,r5,r6,r7,lr}}
ldr r7,tb
seg: ldmia r7!,{{r0,r1,r2}}
cmp r0,#0
beq dn
movs r3,#1
lp: cmp r1,r2
bhs seg
cmp r3,#1
bne go
ldrb r3,[r0]
adds r0,#1
movs r4,#1
lsls r4,r4,#8
orrs r3,r4
go: lsrs r3,r3,#1
bcc mt
ldrb r4,[r0]
adds r0,#1
strb r4,[r1]
adds r1,#1
b lp
mt: ldrb r4,[r0]
ldrb r5,[r0,#1]
adds r0,#2
lsls r6,r5,#28
lsrs r6,r6,#20
orrs r4,r6
lsrs r5,r5,#4
cmp r5,#15
bne c
ldrb r5,[r0]
adds r0,#1
adds r5,#15
c: adds r5,#3
subs r4,r1,r4
cp: ldrb r6,[r4]
adds r4,#1
strb r6,[r1]
adds r1,#1
subs r5,#1
bne cp
b lp
dn: pop {{r4,r5,r6,r7,pc}}
.align 2
tb: .word {0}'''
b=asm(DEC.format(0),0x8000); dec=take(len(b),4); tt=take(12*5+4,4)
b=asm(DEC.format(tt),dec); d[dec:dec+len(b)]=b
# «Назвати»: стрілки доходять і до українських літер (0x80…), порожні коди пропускаємо; цифра з клавіатури ставить саму цифру
sb=asm("""adds r0,r0,r4
uxtb r0,r0
movs r7,#0x29
ldrb r7,[r5,r7]
cmp r7,#33
bne x
movs r2,#%d
adds r0,r1,r4
cmp r0,#0x7a
bls x
cmp r0,#0x80
bhs x
movs r0,#0x80
cmp r4,#1
beq x
movs r0,#0x7a
x: bx lr"""%(END-1),0x8000); at5=take(len(sb),2); d[at5:at5+len(sb)]=sb
assert bytes(d[0x596:0x59a])==asm('adds r0,r0,r4\nuxtb r0,r0',0x596); d[0x596:0x59a]=asm('bl #%d'%at5,0x596)
sb=asm("""adds r2,#0x72
cmp r0,#32
bhs x
m: cmp r0,#10
blo y
subs r0,#10
b m
y: adds r0,#0x30
str r0,[r4,#0x34]
x: strb r0,[r2]
bx lr""",0x8000); at5=take(len(sb),2); d[at5:at5+len(sb)]=sb
assert bytes(d[0x3fc2:0x3fc2+4])==asm("adds r2,#0x72\nstrb r0,[r2]",0x3fc2); d[0x3fc2:0x3fc2+4]=asm('bl #%d'%at5,0x3fc2)
# решту ділимо по вільних місцях
pos=0; R=bytes(R); tot=len(z)
while pos<len(R):
    h=max(HOLES,key=lambda h:h[1]-h[0]); room=h[1]-h[0]; lo,hi=pos,len(R)
    if len(lz(R[:pos],R[pos:]))<=room: lo=hi
    while hi-lo>8:
        m=(lo+hi)//2
        if len(lz(R[:pos],R[pos:m]))<=room: lo=m
        else: hi=m
    assert lo>pos,'не влазить: лишилось %d байт'%(len(R)-pos)
    q=lz(R[:pos],R[pos:lo]); a=h[0]; d[a:a+len(q)]=q; h[0]+=len(q); segs.append((a,RAM0+pos,RAM0+lo)); tot+=len(q); pos=lo
assert len(segs)<=5; d[tt:tt+12*len(segs)+4]=b''.join(struct.pack('<III',*s) for s in segs)+bytes(4)
assert bytes(d[0x10e:0x112])==asm('bl #0x7a8',0x10e); d[0x10e:0x112]=asm('bl #%d'%dec,0x10e)
assert len(d)<=0xF000; d=bytes(d)
print('розмір',len(d),'.data %d→%d'%(len(data),len(z)),'шрифти й тексти %d, разом стиснуто %d'%(len(R),tot),'вільно',sum(b-a for a,b in HOLES),'RAM до',hex(RAM0+len(R)),[tuple(map(hex,s)) for s in segs])
open('k5ua.bin','wb').write(d); open('ram.bin','wb').write(R); open('data.bin','wb').write(data)
K=bytes(eval(re.search(r'K=bytes\((\[.*?\])\)',open('../unp.py').read()).group(1))); pk=open('dl/karina-v1.packed.bin','rb').read()
ver=bytes(b^K[(0x2000+i)%128] for i,b in enumerate(pk[0x2000:0x2010]))
exec(src[src.index('def crc('):src.index("ver=bytes(b^K")])
assert pack(o,ver)==pk; open('karina-k5-ua.packed.bin','wb').write(pack(d,ver)); print('ok',ver)
