# Українська збірка F4HWN Fusion: переклад, шрифти, назви каналів кирилицею.
# python3 f4ua.py <тека з кодом armel/uv-k1-k5v3-firmware-custom>
# Сирцевий код F4HWN — Apache-2.0; цей файл змінює його, перелік змін у README.
import re,sys,os
from glyphs import *
R=os.path.join(sys.argv[1],'App','')
own=[c for c in ALL if c not in SAME]; CODE={c:0xC0+i for i,c in enumerate(own)}; N=len(own); assert 0xC0+N<0xFF
def enc(s): return ''.join('\\%03o'%CODE[c] if c in CODE else SAME.get(c,c) for c in s)
F={}
def rd(p):
    if p not in F: F[p]=open(R+p,encoding='utf-8').read()
    return F[p]
def sub(p,a,b,n=1):
    t=rd(p); k=t.count(a); assert k==n,(p,a,k); F[p]=t.replace(a,b)
def S(p,l):
    for x in l.strip().split('\n'):
        a,b=x.strip().split(' => '); n=1
        m=re.match(r'(\d)\*',a)
        if m: n=int(m[1]); a=a[2:]
        sub(p,'"'+a+'"','"'+enc(b)+'"',n)
# ---- шрифти
def cols(rows,w,p,top):
    b=[0]*(w*p)
    for y,r in enumerate(rows):
        for x,c in enumerate(r):
            if c=='#': assert x<w and 0<=y+top<8*p,(rows,x,y); b[(y+top)//8*w+x]|=1<<((y+top)%8)
    return b
orr=lambda a,b:[x|y for x,y in zip(a,b)]
BIG=T('''
Б
######
##
##
##
######
##...##
##...##
##...##
##...##
######

Г
#######
##
##
##
##
##
##
##
##
##

Щ
##.#.#
##.#.#
##.#.#
##.#.#
##.#.#
##.#.#
##.#.#
##.#.#
##.#.#
#######
.....##

Ь
##
##
##
##
######
##...##
##...##
##...##
##...##
######

Ф
...#
.#####
##.#.##
##.#.##
##.#.##
##.#.##
##.#.##
.#####
...#
...#

в
######
##...##
##...##
######
##...##
##...##
######

г
#######
##
##
##
##
##
##

т
#######
...##
...##
...##
...##
...##
...##

щ
##.#.#
##.#.#
##.#.#
##.#.#
##.#.#
##.#.#
#######
.....##

ю
##.###
##.#.##
##.#.##
####.##
##.#.##
##.#.##
##.###

Ю
##.###
##.#.##
##.#.##
##.#.##
####.##
####.##
##.#.##
##.#.##
##.#.##
##.###
''')
def big(c):
    if c=='Й': return orr(big('И'),cols(['..###'],7,2,0))
    if c=='Ї': return cols(['##..##','','.####','..##','..##','..##','..##','..##','..##','.####'],7,2,2)
    if c=='Ґ': return orr(big('Г'),cols(['.....##','.....##'],7,2,0))
    if c=='й': return orr(big('и'),cols(['.##.##','..###'],7,2,2))
    if c=='ґ': return orr(big('г'),cols(['.....##'],7,2,4))
    if c=='ї': return cols(['##..##','','','.###','..##','..##','..##','..##','..##','.####'],7,2,2)
    if c in BIG: r=BIG[c]; return cols(r,7,2,2 if c.isupper() else 5)
    if c in BIG_UP: return cols(BIG_UP[c],7,2,2)
    return cols(BIG_LO[c],7,2,{'б':2,'ф':4}.get(c,5))
def sm(c,U,L):
    if c=='Ї': return cols(['##.##','','.###','..#','..#','..#','.###'] if U is SM_UP else ['##.##','','.####','..##','..##','..##','.####'],6,1,0)
    if c=='ї': return cols(['#.#','','##','.#','.#','###'] if U is SM_UP else ['##.##','','.###','..##','..##','.####'],6,1,1)
    if c in U: return cols(U[c],6,1,0)
    if c in L: r=L[c]; return cols(r,6,1,{5:2,7:0,6:2 if c in 'фщц' and len(r)==6 and c!='ц' else 1}[len(r)])
    return sm(c,SM_UP,SM_LO)
def tiny(c):
    if c in SAME: # великий аналог у латиниці
        s=rd('font.c'); s=s[re.search(r'gFont3x5\[[^;=]*=',s).end():]; r=re.findall(r'\{([^{}]*0x[^{}]*)\}',re.sub(r'//.*','',s))[ord(SAME[c])-32]; return [int(x,16) for x in r.split(',') if x.strip()]
    if c=='У': return cols(['#.#','#.#','.##','..#','##'],3,1,0)
    if c=='Ї': return cols(['#.#','...','.#','.#','.#'],3,1,0)
    return cols(TINY[c],3,1,0)
def rows(f): return ''.join('    {'+', '.join('0x%02X'%b for b in f(c))+'},    // %s\n'%c for c in own)
def table(p,name,f):
    t=rd(p); a=re.search(name+r'\[[^;=]*FW_ASSET\s*=',t).start(); e=t.index('};',a); k=e
    while t[k-1].isspace(): k-=1
    head=t[a:k]
    # кома після останнього рядка, навіть якщо за нею коментар
    m=max(head.rfind('}'),0)+a+1
    F[p]=t[:m]+(',' if t[m]!=',' else '')+t[m:e]+'    // Українські літери, яких немає в латиниці (код 0xC0 і далі)\n'+rows(f)+t[e:]
sub('font.h','#define FONT_SMALL_GLYPH_COUNT (95u - 1u)','''#define FONT_SMALL_GLYPH_COUNT (95u - 1u + UA_COUNT)

// Номер малюнка: ASCII '!'..'~', далі українські літери; -1 — немає.
static inline int FONT_Index(const char ch)
{
    const uint8_t c = (uint8_t)ch;
    if (c > ' ' && c < 127u) return c - ' ' - 1;
    if (c >= UA_FIRST && c < UA_FIRST + UA_COUNT) return (int)(94u + c - UA_FIRST);
    return -1;
}''')
sub('font.h','gFont3x5[96][3]','gFont3x5[96 + UA_COUNT][3]')
sub('font.h','extern const uint8_t gFont3x5','#define UA_FIRST               0xC0u\n#define UA_COUNT               %du\nextern const uint8_t gFont3x5'%N)
sub('font.c','gFontBig[95 - 1][16 - 2]','gFontBig[95 - 1 + UA_COUNT][16 - 2]')
sub('font.c','gFontSmall[95-1][6]','gFontSmall[FONT_SMALL_GLYPH_COUNT][6]')
t=rd('font.c'); m=re.search(r'gFontSmallBold\[([^\]]*)\]\[6\] FW_ASSET',t); sub('font.c',m[0],'gFontSmallBold[FONT_SMALL_GLYPH_COUNT][6] FW_ASSET')
table('font.c','gFontBig',big)
table('font.c','gFontSmall',lambda c:sm(c,SM_UP,SM_LO)); table('font.c','gFontSmallBold',lambda c:sm(c,B_UP,B_LO))
table('font_alt.c','gFontSmallBlock',lambda c:sm(c,B_UP,B_LO)); table('font_alt.c','gFontSmallSmallCaps',lambda c:sm(c,SM_UP,SM_LO))
table('font_alt.c','gFontSmallBoldSmallCaps',lambda c:sm(c,B_UP,B_LO)); table('font.c','gFont3x5',lambda c:tiny(c.upper()))
# ---- малювання тексту
sub('ui/helper.c',"        const unsigned int index = pString[i] - ' ' - 1;\n        if (pString[i] > ' ' && pString[i] < 127) {","        const int index = FONT_Index(pString[i]);\n        if (index >= 0) {")
sub('ui/helper.c',"        if (pString[i] > ' ' && pString[i] < 127)\n        {\n            const unsigned int index = pString[i] - ' ' - 1;","        const int index = FONT_Index(pString[i]);\n        if (index >= 0)\n        {")
sub('ui/helper.c','        c -= 0x20;','        c = (c >= UA_FIRST) ? (uint8_t)(c - UA_FIRST + 96u) : (uint8_t)(c - 0x20u);\n        if (c >= 96u + UA_COUNT) c = 0;')
sub('ui/status.c','            text[n] = (char)(text[n] & 0xDFu);','            if ((uint8_t)text[n] < 0x80u)\n                text[n] = (char)(text[n] & 0xDFu);')
# ---- назви каналів і привітання: пропускати українські коди
sub('settings.c','        if (s[i] < 32 || s[i] > 127)',"        if (s[i] != ' ' && s[i] != 127 && FONT_Index(s[i]) < 0)")
sub('settings.c','if (c < 0x20 || c > 0x7E) {',"if (c != ' ' && FONT_Index(c) < 0) {")
if '"font.h"' not in rd('settings.c'): sub('settings.c','#include "settings.h"','#include "font.h"\n#include "settings.h"')
# ---- набір назви каналу: # перемикає abc → ABC → абв → АБВ
lo='абвгґдеєжзиіїйклмнопрстуфхцчшщьюя'; up=lo.upper()
KEYS=[' 0','.,-()@/\\\\+=*#<>[]~1','абвгґ2','деєжз3','иіїйк4','лмноп5','рсту6','фхцч7','шщь8','юя9']
sub('app/menu.c','/* ChName and MyCall share the 10-character text editor. */','''/* Українська розкладка: ті самі клавіші, літери за абеткою. */
static const char ua_map[10][12] FW_ASSET = {
'''+''.join('    "%s",\n'%enc(k if i!=1 else '') for i,k in enumerate(KEYS))+f'''}};
static const char ua_lower[] FW_ASSET = "{enc(lo)}";
static const char ua_upper[] FW_ASSET = "{enc(up)}";
bool edit_is_ua = false;

static char MENU_UaUpper(const char c)
{{
    char l[sizeof(ua_lower)], u[sizeof(ua_upper)];
    FW_ASSETS_COPY(l, ua_lower);
    FW_ASSETS_COPY(u, ua_upper);
    const char *p = strchr(l, c);
    return (c && p) ? u[p - l] : c;
}}

/* Наступна або попередня літера абетки (стрілки в українському режимі). */
static char MENU_UaStep(const char c, const int8_t dir)
{{
    char t[sizeof(ua_lower)];
    if (edit_is_uppercase) FW_ASSETS_COPY(t, ua_upper); else FW_ASSETS_COPY(t, ua_lower);
    const char *p = strchr(t, c);
    const int n = (int)sizeof(ua_lower) - 1;
    int i = (c && p) ? (int)(p - t) + dir : (dir > 0) ? 0 : n - 1;
    return t[(i + n) % n];
}}

/* ChName and MyCall share the 10-character text editor. */''')
if '"fw_assets.h"' not in rd('app/menu.c'): F['app/menu.c']=re.sub(r'(#include "[^"\n]*settings\.h"\n)',r'\1#include "fw_assets.h"\n',rd('app/menu.c'),count=1)
sub('app/menu.c','    edit_is_uppercase = UI_MENU_GetCurrentMenuId() == MENU_MY_CALL;','    edit_is_uppercase = UI_MENU_GetCurrentMenuId() == MENU_MY_CALL;\n    edit_is_ua = false;')
sub('app/menu.c','''            edit_char_index++;
            if (char_map[key_idx][edit_char_index] == '\\0')
            {
                edit_char_index = 0;
            }
        }

        char c = char_map[key_idx][edit_char_index];
        if (edit_is_uppercase''','''            edit_char_index++;
        }

        char ua[sizeof(ua_map[0])];
        FW_ASSETS_STRCPY(ua, ua_map, key_idx);
        const char *keys = (edit_is_ua && ua[0]) ? ua : char_map[key_idx];
        if (edit_char_index >= strlen(keys))
            edit_char_index = 0;

        char c = keys[edit_char_index];
        if (edit_is_ua && edit_is_uppercase)
            c = MENU_UaUpper(c);
        else if (edit_is_uppercase''')
sub('app/menu.c','''        if (edit_index < 10 && Direction != 0)
        {''','''        if (edit_index < 10 && Direction != 0 && edit_is_ua)
        {
            edit[edit_index] = MENU_UaStep(edit[edit_index], Direction);
            edit_last_key = 255;
            gRequestDisplayScreen = DISPLAY_MENU;
            return;
        }
        if (edit_index < 10 && Direction != 0)
        {''')
sub('app/menu.c','                    edit_is_uppercase = !edit_is_uppercase;','''                    edit_is_uppercase = !edit_is_uppercase;
                    if (!edit_is_uppercase && UI_MENU_GetCurrentMenuId() == MENU_MEM_NAME)
                        edit_is_ua = !edit_is_ua;''')
sub('ui/menu.h','extern bool              edit_is_uppercase;','extern bool              edit_is_uppercase;\nextern bool              edit_is_ua;')
sub('ui/menu.c','edit_is_uppercase ? "ABC" : "abc"',f'edit_is_ua ? (edit_is_uppercase ? "{enc("АБВ")}" : "{enc("абв")}") : (edit_is_uppercase ? "ABC" : "abc")')
sub('ui/menu.c',"            if (edit[i] != 'g' && edit[i] != 'j')","            if (edit[i] != 'g' && edit[i] != 'j' && edit[i] != '\\%03o' && edit[i] != '\\%03o')"%(CODE['ц'],CODE['щ']))
# ---- меню
for l in '''Step=Крок|Power=Потужн|RxDCS=DCSпрм|RxCTCS=CTCпрм|TxDCS=DCSпрд|TxCTCS=CTCпрд|TxODir=Напрям|TxOffs=Зсув|W/N=Смуга|BusyCL=БлЗайн|Compnd=Компнд|Mode=Модул.|TXLock=БлПрд|ChList=КнСпис|ChSave=КнЗап.|ChDele=КнВид.|ChName=КнНазв|ScList=СкСпис|ScPri=СкПріо|PriCh1=Пріо 1|PriCh2=Пріо 2|ScnRev=СкДалі|F1Shrt=F1 кор|F1Long=F1 дов|F2Shrt=F2 кор|F2Long=F2 дов|M Long=M дов.|KeyLck=АвтоБл|TxTOut=ЛімПрд|BatSav=Економ|BatTxt=БатВид|Mic=Мікроф|MicBar=МікІнд|ChDisp=КнВигл|POnMsg=Привіт|BLTime=СвЧас|BLMin=СвМін|BLMax=СвМакс|BLTxRx=СвЕфір|Beep=Звуки|Roger=Роджер|1 Call=1 Викл|UPCode=КодПоч|DWCode=КодКін|D ST=DTзвук|D Prel=DTзатр|D Live=DTдек.|SysInf=Інфо|RxMode=Прийом|Sql=Шумод.|SetPwr=РівПот|SetPTT=ВидPTT|SetTOT=СигЛім|SetEOT=СигКін|SetCtr=Контр.|SetInv=Інверс|SetLck=ЩоБлок|SetMet=S-метр|SetGUI=Вигляд|SetRxA=Тембр|SetRxG=ШумГейт|SetTmr=Таймер|SetOff=АвтВим|SetNFM=ВузьFM|SetVol=Гучн.|SetKey=КнСтар|SetScn=СкШвид|SetSav=Застав|SetCfg=НабНал|CpyCfg=КопНал|SetFnt=Шрифт|MyCall=Позивн|RfLog=Журнал|F Lock=МежіF|350 En=350МГц|BatCal=БатКал|BatTyp=БатТип|SetNav=Навіг.|Reset=Скинут'''.replace('ШумГейт','Гейт').split('|'):
    a,b=l.split('='); assert len(b)<=6,b; sub('ui/menu_list.def','MENU_ITEM("%s",'%a,'MENU_ITEM("%s",'%enc(b))
# ---- варіанти: таблиці сталої ширини; ширина росте, якщо треба
def tab(name,l,maxw=9):
    p='ui/menu.c'; t=rd(p); m=re.search(name+r'\[[^\n]*\]\[(\d+)\] FW_ASSET\s*=\s*\{',t); assert m,name; e=t.index('};',m.end()); b=t[m.end():e]; w=int(m[1])
    for x in l.split('|'):
        a,v=x.split('='); q='"%s"'%a.replace('\n','\\n'); assert b.count(q)==1,(name,a,b.count(q)); b=b.replace(q,'"%s"'%enc(v).replace('\n','\\n')); w=max(w,len(v)+1)
        assert all(len(z)<=maxw for z in v.split('\n')),(name,v)
    h=m[0].replace('[%s] FW'%m[1],'[%d] FW'%w); F[p]=t[:m.start()]+h+b+t[e:]
    if w!=int(m[1]):
        H=rd('ui/menu.h'); F['ui/menu.h'],k=re.subn('('+name+r'\[[^\n]*\])\['+m[1]+r'\];',r'\g<1>[%d];'%w,H); assert k>=1 or name.startswith('gSetFnt'),name
tab('gSetFntLabels','|'.join('%s / %s=%s / %s'%(a,x,b,y) for a,b in (('NORMAL','ЗВИЧ.'),('CAPS','КАПІТ.'),('BLOCK','ЖИРНИЙ')) for x,y in (('TERMINUS','TERMINUS'),('ALT','ІНШИЙ'),('7 SEGMENT','7 СЕГМ.'),('ORIGINAL','ПЕРШИЙ'))),19)
tab('gSubMenu_TXP','USER=СВОЯ|LOW 1=МАЛА 1|LOW 2=МАЛА 2|LOW 3=МАЛА 3|LOW 4=МАЛА 4|LOW 5=МАЛА 5|MID=СЕРЕДНЯ|HIGH=ВЕЛИКА')
tab('gSubMenu_SET_PWR','< 20m=< 20м|125m=125м|250m=250м|500m=500м')
tab('gSubMenu_SFT_D','OFF=ВИМК')
tab('gSubMenu_W_N','WIDE=ШИРОКА|NARROW=ВУЗЬКА')
tab('gSubMenu_OFF_ON','OFF=ВИМК|ON=УВІМК')
tab('gSubMenu_RXMode','MAIN\nONLY=ЛИШЕ\nОСНОВНИЙ|DUAL RX\nRESPOND=ДВА, ВІД-\nПОВІДЬ|CROSS\nBAND=КРОС-\nБЕНД|MAIN TX\nDUAL RX=ПРД ОСН.\nПРМ ОБИДВА|FULL RX\nRESPOND=ПРМ УСІ,\nВІДПОВІДЬ|MAIN TX\nFULL RX=ПРД ОСН.\nПРМ УСІ'.replace('ПРМ ОБИДВА','ПРМ ОБА'))
tab('gSubMenu_MDF','FREQ=ЧАСТОТА|CHANNEL\nNUMBER=НОМЕР\nКАНАЛУ|NAME=НАЗВА|NAME\n+\nFREQ=НАЗВА\n+\nЧАСТОТА')
tab('gSubMenu_PTT_ID','OFF=ВИМК|UP CODE=КОД ПОЧ.|DOWN CODE=КОД КІН.|UP+DOWN\nCODE=ПОЧ.+КІН.\nКОД|APOLLO\nQUINDAR=APOLLO\nQUINDAR')
tab('gSubMenu_PONMSG','ALL=УСЕ|SOUND=ЗВУК|MESSAGE=ТЕКСТ|VOLTAGE=НАПРУГА|LOGO=ЛОГО|NONE=НЕМА')
tab('gSubMenu_SET_SAV','OFF=ВИМК|LOGO=ЛОГО|LOGO+=ЛОГО+|MATRIX=МАТРИЦЯ')
tab('gSubMenu_ROGER','OFF=ВИМК|ROGER=РОДЖЕР')
tab('gSubMenu_RESET','ALL=УСЕ')
tab('gSubMenu_F_LOCK','DEFAULT+\n137-174\n400-470=ЗВИЧАЙНІ\n137-174\n400-470|DISABLE\nALL=ЗАБОРОНА\nУСІХ|UNLOCK\nALL=ДОЗВІЛ\nУСІХ')
tab('gSubMenu_RX_TX','OFF=ВИМК|TX=ПЕРЕДАЧА|RX=ПРИЙОМ|TX/RX=ПРД/ПРМ')
tab('gSubMenu_BAT_TXT','NONE=НЕМА|VOLTAGE=НАПРУГА|PERCENT=ВІДСОТКИ')
tab('gSubMenu_SET_NAV','LEFT\nRIGHT\nUV-K1=ВЛІВО\nВПРАВО\nUV-K1|UP\nDOWN\nUV-K5(8)=ВГОРУ\nВНИЗ\nUV-K5(8)')
tab('gSubMenu_SET_PTT','CLASSIC=ТРИМАТИ|ONEPUSH=НАТИСК')
tab('gSubMenu_SET_TOT','OFF=ВИМК|SOUND=ЗВУК|VISUAL=СВІТЛО|ALL=УСЕ')
tab('gSubMenu_SET_LCK','KEYS=КНОПКИ|KEYS\nACTIONS=КНОПКИ\nБІЧНІ|KEYS\nPTT=КНОПКИ\nPTT|KEYS\nACTIONS\nPTT=КНОПКИ\nБІЧНІ\nPTT')
tab('gSubMenu_SET_MET','TINY=МАЛИЙ|CLASSIC=ЗВИЧАЙН.')
tab('gSubMenu_SET_SCN','NORMAL=ЗВИЧАЙНО|FAST=ШВИДКО')
tab('gSubMenu_SET_AUD_FM','FLAT=РІВНИЙ|CLEAN=ЧИСТИЙ|MID=СЕРЕДНІЙ|BOOST=ГУЧНІШИЙ|MAX=МАКС.'); tab('gSubMenu_SET_AUD_AM','SHARP=РІЗКИЙ|STOCK=ЗАВОД.|OPEN=ШИРОКИЙ')
tab('gSubMenu_SET_NFM','NARROW=ВУЗЬКА|NARROWER=НАЙВУЖЧА')
tab('gSubMenu_SET_KEY','KEY_MENU=MENU|KEY_UP=ВГОРУ|KEY_DOWN=ВНИЗ|KEY_EXIT=EXIT|KEY_STAR=*')
tab('CategoryNames','Channels=Канали|Scan=Скан|Keys=Кнопки|Power=Живлення|Display=Екран|Timers=Таймери|Audio=Звук|Radio=Радіо|Service=Сервіс|All=Усе',8)
tab('gBatCalLabel','CAL=КАЛ')
# дії бічних кнопок — макрос
for l in '''NONE=НЕМА|FLASH\\nLIGHT=ЛІХТАРИК|POWER=ПОТУЖН.|MONITOR=МОНІТОР|SCAN=СКАН|FM RADIO=РАДІО FM|1750Hz=1750Гц|LOCK\\nKEYPAD=БЛОК\\nКНОПОК|MODE=МОДУЛЯЦ.|RX MODE=РЕЖИМ\\nПРИЙОМУ|MAIN ONLY=ЛИШЕ\\nОСНОВНИЙ|WIDE\\nNARROW=ШИРОКА\\nВУЗЬКА|MUTE=БЕЗ ЗВУКУ|RF LOG=ЖУРНАЛ|BEAM=ОБМІН\\nКАНАЛОМ|POWER\\nHIGH=НАЙБІЛЬША\\nПОТУЖН.|REMOVE\\nOFFSET=БЕЗ\\nЗСУВУ|FOX HUNT=ПОШУК\\nМАЯКА|BEACON=МАЯК|TONE CALL=ТОН\\nВИКЛИКУ'''.replace('НАЙБІЛЬША','ВЕЛИКА').split('|'):
    a,b=l.split('='); t=rd('ui/menu.c'); q='"%s")'%a; i=t.index('#define SIDEFUNCTION_NAMES'); j=t.index('#define SIDEFUNCTION_NAME_ENTRY'); z=t[i:j]; assert z.count(', %s'%q)+z.count(' %s'%q)>=1,(a)
    v=b.replace('\\n','\n'); assert len(v)<=17 and all(len(x)<=9 for x in v.split('\n')),v
    F['ui/menu.c']=t[:i]+re.sub(r'(?<=\s)'+re.escape(q),lambda m:'"%s")'%enc(b),z)+t[j:]
sub('ui/menu.c','gSubMenu_SIDEFUNCTIONS[ACTION_OPT_LEN][14]','gSubMenu_SIDEFUNCTIONS[ACTION_OPT_LEN][18]'); sub('ui/menu.h','gSubMenu_SIDEFUNCTIONS[ACTION_OPT_LEN][14]','gSubMenu_SIDEFUNCTIONS[ACTION_OPT_LEN][18]')
S('ui/menu.c','''items => пунктів
SELECTED => ВИБРАНО
SURE? => ТОЧНО?
WAIT! => ЧЕКАЙ!
BUILD => ЗБІРКА
BATTERY => БАТАРЕЯ
MEMORY => ПАМ'ЯТЬ
CODE => КОД
WIKI => ДОВІДКА
READ\\nMANUAL => ЧИТАЙ\\nОПИС
Inside\\nF Lock\\nPlan => У межах\\nплану\\nМежіF
Font %u => Шрифт %u
ABCDabcd => АБВГабвг
FLASH %u.%u%% => ПРОГ. %u.%u%%
SRAM  %u.%u%% => ОЗП   %u.%u%%
4*N/A => Н/Д
SCAN => СКАН
%d.%02ukHz => %d.%02uкГц
%u.%uHz => %u.%uГц
MHz => МГц
None => Нема
STOP => СТОП
%u*100ms => %u*100мс
%02dm:%02ds => %02dхв:%02dс
%dh:%02dm => %dг:%02dхв
MIX => ДЕКІЛЬКА
ALL => УСІ
OFF => ВИМК
ON => УВІМК''') if 0 else None
def L(p,a,b,ctx=None): # усі появи рядка в коді файла, крім таблиць, які вже перекладено
    t=rd(p); q='"%s"'%a; assert q in t,(p,a); F[p]=t.replace(q,'"%s"'%enc(b))
for a,b in (l.split(' => ') for l in r'''items => пунктів
SELECTED => ВИБРАНО
SURE? => ТОЧНО?
WAIT! => ЧЕКАЙ!
BUILD => ЗБІРКА
BATTERY => БАТАРЕЯ
MEMORY => ПАМ'ЯТЬ
CODE => КОД
WIKI => ДОВІДКА
READ\nMANUAL => ЧИТАЙ\nОПИС
Inside\nF Lock\nPlan => У межах\nплану\nМежіF
Font %u => Шрифт %u
ABCDabcd => АБВГабвг
FLASH %u.%u%% => ПРОГ %u.%u%%
SRAM  %u.%u%% => ОЗП  %u.%u%%
N/A => Н/Д
SCAN => СКАН
%d.%02ukHz => %d.%02uкГц
%u.%uHz => %u.%uГц
%d\n%u.%06u\nMHz => %d\n%u.%06u\nМГц
MHz => МГц
None => Нема
NONE => НЕМА
NULL => НЕМА
STOP => СТОП
%u*100ms => %u*100мс
%d*10ms => %d*10мс
%02dm:%02ds => %02dхв %02dс
%dh:%02dm => %dг %02dхв
%ds => %dс
MIX => ВИБІР
ALL => УСІ
OFF => ВИМК
ON => УВІМК
%s\n%sW => %s\n%sВт
CFG ERROR => НЕМА НАБ.
SLOT ? => СЛОТ ?
CFG M => НАБ M'''.split('\n')):
    if '"%s"'%a not in rd('ui/menu.c'): print('нема:',a); continue
    L('ui/menu.c',a,b)
# капсула «ВИБРАНО» вужча за «SELECTED», «УВІМК» не влазить у 11 px
sub('ui/menu.c','UI_MENU_DrawFixedCapsule("%s", 115, 11,'%enc('УВІМК'),'UI_MENU_DrawFixedCapsule("+", 115, 11,')
def G(d):
    p=None
    for l in d.strip('\n').split('\n'):
        if l.startswith('@'): p=l[1:]; continue
        L(p,*l.split(' => '))
G(r'''
@ui/helper.c
BUSY => ЗАЙНЯТО
BAT LOW => РОЗРЯДЖЕНО
TX DISABLE => НЕ МОЖНА
TIMEOUT => ЧАС ВИЙШОВ
VOLT HIGH => ПЕРЕНАПРУГА
LOW BATTERY => БАТАРЕЯ СІЛА
SCAN LIST  => СКАН-СПИС 
TRIPLE WATCH => ТРИ КАНАЛИ
QUAD WATCH => 4 КАНАЛИ
UNLOCK KEYBOARD => РОЗБЛОКУЙ КНОП
Save? => Запис?
Save: => Зап.:
Search Freq => Шукаю F
Search Tone => Шукаю тон
Scan Complete => Готово
Scan Failed => Не знайшов
Freq:---.----- => Част:---.-----
Tone:--- => Тон:---
Tone:None => Тон:нема
F4HWN APPS => ДОДАТКИ
APP ERROR => ПОМИЛКА ДОД.
Press any key => Тисни кнопку
NO APPS => НЕМА ДОДАТКІВ
BAD SLOT => ЗІПСОВ. СЛОТ
NO APP => НЕМА ДОДАТКА
UPDATE APP => ОНОВИ ДОДАТОК
UPDATE FIRMWARE => ОНОВИ ПРОШИВКУ
REINSTALL APP => ЗАПИШИ ЩЕ РАЗ
AUTH => НЕ ДОЗВОЛЕНО
NOT SUPPORTED => НЕ ПІДТРИМУЄ
ERROR => ПОМИЛКА
CH-%04u => КН-%04u
None => Нема
NULL => НЕМА
Press EXIT => Тисни EXIT
@ui/main.c
SENDING => НАДСИЛАЮ
SENT => НАДІСЛАНО
WAITING => ЧЕКАЮ
RECEIVED => ОТРИМАНО
MEM FULL => ПАМ'ЯТЬ ПОВНА
ERROR => ПОМИЛКА
BEAM TX => ОБМІН ПРД
BEAM RX => ОБМІН ПРМ
% 4d %s => % 4d %s
%u.%uHz => %u.%uГц
Long press # => Утримуй #
to unlock => щоб відкрити
ScnRng => Межі
ALL => УСІ
OFF => НІ
CH-%04u => КН-%04u
N/A => Н/Д
L1", "L2", "L3", "L4", "L5", "M", "H => М1", "М2", "М3", "М4", "М5", "С", "В
LOW1", "LOW2", "LOW3", "LOW4", "LOW5", "MID", "HIGH => МАЛ1", "МАЛ2", "МАЛ3", "МАЛ4", "МАЛ5", "СЕР", "ВЕЛ
W", "N", "N+ => Ш", "В", "В+
WIDE", "NAR", "NAR+ => ШИР", "ВУЗ", "ВУЗ+
MONI => МОНІ
SQL%d => ШУМ%d
Charge %u.%02uV %u%% => Заряд %u.%02uВ %u%%
@ui/status.c
MIX => ВИБ
ALL => УСІ
MENU => МЕНЮ
@ui/lock.c
PASSWORD => ПАРОЛЬ
@ui/scanner.c
Freq:%u.%05u => Част:%u.%05u
CTCSS:%u.%uHz => CTCSS:%u.%uГц
@ui/fmradio.c
SAVE? => ЗАПИС?
DEL? => ВИДАЛ?
MR(CH%02u) => ПАМ(КН%02u)
VFO(CH%02u) => VFO(КН%02u)
A-SCAN(%u) => А-СКАН(%u)
M-SCAN => СКАН
CH-%02u => КН-%02u
@ui/welcome.c
RELEASE => ВІДПУСТИ
ALL KEYS => УСІ КНОПКИ
VOLTAGE => НАПРУГА
WELCOME => ВІТАЮ
BIENVENUE => НА ЗВ'ЯЗКУ
%s Edition => %s українською
@ui/multiboot.c
empty => порожньо
new header => новий формат
incomplete => недописано
bad size => не той розмір
CRC ERROR => помилка CRC
SPI ERROR => помилка SPI
bad index => не той номер
auth => не дозволено
RAM LOAD ERROR => помилка ОЗП
error => помилка
F4HWN MULTIBOOT => ВИБІР ПРОШИВКИ
CFG ERROR => ПОМИЛКА НАЛ.
Scanning slots... => Шукаю прошивки
Please wait => Зачекай
SELECT => ВИБІР
QUIT => ВИЙТИ
DO NOT POWER OFF => НЕ ВИМИКАЙ!
Restore Main => Повертаю осн.
Writing / Verify => Пишу/звіряю
Init Main => Готую основну
STATE ERROR => ПОМИЛКА СТАНУ
Flash state unknown => Стан невідомий
Restart radio => Перезапусти
Restore Main? => Повернути осн.?
CONFIRM => ТАК
BACK => НАЗАД
Release keys => Відпусти кнопки
SLOT NOT VALID => СЛОТ ЗІПСОВАНО
Marker not saved => Мітку не запис.
RESTORE REFUSED => НЕ ПОВЕРНУТО
@apps/app_menu.c
RUN => ПУСК
QUIT => ВИЙТИ
@app/spectrum.c
WEAK", "NORM", "STRG => СЛАБ", "НОРМ", "СИЛЬ
''')
t=rd('ui/multiboot.c'); assert t.count('slot_title')>=4
F['ui/multiboot.c']=t.replace('"Restore slot 0"','"%s"'%enc('Повертаю слот 0')).replace('"Restore slot 0?"','"%s"'%enc('Повернути слот 0?'))
for q,n in (('Повертаю слот 0',14),('Повернути слот 0?',15)): # цифра слота стоїть в іншому місці
    a='    char slot_title[] = "%s";\n    slot_title['%enc(q); assert q[n]=='0'; sub('ui/multiboot.c',a+'13]',a+'%d]'%n)
sub('ui/main.c',"*p++ = 'M'; *p++ = 'I'; *p++ = 'X';","*p++ = '%s'; *p++ = '%s'; *p++ = '%s';"%tuple(enc(c) for c in 'ВИБ'))
sub('ui/main.c',"*p++ = 'A'; *p++ = 'L'; *p++ = 'L';","*p++ = '%s'; *p++ = '%s'; *p++ = '%s';"%tuple(enc(c) for c in 'УСІ'))
# ---- підпис збірки (автор прошивки F4HWN лишається на своєму місці)
sub('ui/welcome.c','        UI_PrintStringSmallNormal(WelcomeString3, 0, 127, 6);\n\n#else','        UI_PrintStringSmallNormal(WelcomeString3, 0, 127, 5);\n        GUI_DisplaySmallest("%s", 20, 50, false, true);\n\n#else'%enc('Українська: PavelRadar'))
for p,t in F.items(): open(R+p,'w',encoding='utf-8').write(t)
print('змінено файлів:',len(F))
