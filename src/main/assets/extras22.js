// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── 7.2: прогноз проходження (CCIR + спрощений ITU-R P.533), країни за позивним, змагання й дипломи
(function () {
  const $$ = id => document.getElementById(id), R = Math.PI / 180, sin = Math.sin, cos = Math.cos;
  // ---------- Країни DXCC: назва | широта | довгота | префікси (AA-AK — проміжок за останньою літерою) ----------
  const DX = `Україна|49|31|UR-UZ,EM-EO
Росія (Європа)|56|38|R,UA-UI
Росія (Азія)|57|85|
Калінінград|54.7|20.5|R2F,RA2,UA2
Білорусь|53.9|27.6|EU-EW
Молдова|47|28.9|ER
Польща|52.2|21|SN-SR,3Z,HF
Румунія|44.4|26|YO-YR
Угорщина|47.5|19|HA,HG
Словаччина|48.7|19.5|OM
Чехія|50|14.4|OK,OL
Болгарія|42.7|23.3|LZ
Греція|38|23.7|SV-SZ,J4
Крит|35.2|24.9|SV9
Додеканес|36.4|28.2|SV5
Туреччина|39.9|32.8|TA-TC,YM
Кіпр|35|33|5B,C4,H2,P3
Бази Британії на Кіпрі|34.6|33|ZC4
Німеччина|51|10|DA-DR
Австрія|48.2|16.4|OE
Швейцарія|46.9|7.4|HB
Ліхтенштейн|47.1|9.5|HB0
Італія|42.5|12.5|I
Сардинія|40|9|IS0,IM0
Ватикан|41.9|12.45|HV
Сан-Марино|43.9|12.4|T7
Мальта|35.9|14.4|9H
Франція|47|2|F,TM
Корсика|42|9|TK
Монако|43.7|7.4|3A
Іспанія|40|-4|EA-EH,AM-AO
Балеарські о-ви|39.5|3|EA6
Канарські о-ви|28|-15.5|EA8
Сеута й Мелілья|35.6|-4|EA9
Португалія|39|-8.5|CQ-CS,CT
Мадейра|32.7|-17|CT3,CR3,CQ3
Азорські о-ви|38|-27|CU
Андорра|42.5|1.5|C3
Англія|52|-1|G,M,2E
Шотландія|56.5|-4|GM,MM,2M
Уельс|52.3|-3.7|GW,MW,2W
Півн. Ірландія|54.6|-6.7|GI,MI,2I
о. Мен|54.2|-4.5|GD,MD,2D
Джерсі|49.2|-2.1|GJ,MJ,2J
Гернсі|49.5|-2.6|GU,MU,2U
Ірландія|53.3|-7|EI,EJ
Нідерланди|52.2|5.3|PA-PI
Бельгія|50.8|4.4|ON-OT
Люксембург|49.8|6.1|LX
Данія|56|10|OU-OZ,5P,5Q
Фарерські о-ви|62|-7|OY
Гренландія|67|-50|OX
Норвегія|61|9|LA-LN
Шпіцберген|78.2|15.6|JW
Ян-Маєн|71|-8.5|JX
Швеція|59.5|16|SA-SM,7S,8S
Фінляндія|62|25|OF-OI
Аландські о-ви|60.2|20|OH0
Естонія|58.8|25.5|ES
Латвія|57|24.5|YL
Литва|55.3|24|LY
Ісландія|64.8|-19|TF
Словенія|46|14.8|S5
Хорватія|45.5|16|9A
Боснія і Герцеговина|44|18|E7
Сербія|44.5|20.7|YT,YU
Чорногорія|42.6|19.2|4O
Півн. Македонія|41.7|21.7|Z3
Косово|42.6|21|Z6
Албанія|41.2|20|ZA
Гібралтар|36.1|-5.4|ZB
Афон|40.2|24.2|SV2/A
Грузія|42|44|4L
Вірменія|40.2|44.7|EK
Азербайджан|40.4|49|4J,4K
Казахстан|48|68|UN-UQ
Узбекистан|41.3|65|UK-UM
Туркменістан|38.5|59|EZ
Таджикистан|38.8|70.5|EY
Киргизстан|41.7|74.5|EX
Ізраїль|32|35|4X,4Z
Палестина|31.7|35|E4
Ліван|33.9|35.8|OD
Сирія|34.5|37|YK
Йорданія|31.5|36.3|JY
Ірак|33.3|44.4|YI
Іран|33|53|EP,EQ
Кувейт|29.4|47.8|9K
Бахрейн|26|50.5|A9
Катар|25.3|51.2|A7
ОАЕ|24.4|54.4|A6
Оман|22.5|58|A4
Ємен|15.5|46|7O
Саудівська Аравія|24|45|HZ,7Z,8Z
Афганістан|34.5|67|YA,T6
Пакистан|30.5|70|AP-AS
Індія|21|78|VU,AT-AW
Шрі-Ланка|7|80.7|4S
Мальдіви|4|73|8Q
Непал|28|84.5|9N
Бутан|27.4|90.4|A5
Бангладеш|24|90|S2
М'янма|19|96|XZ
Таїланд|15|101|HS,E2
Лаос|18|103|XW
Камбоджа|12|105|XU
В'єтнам|16|107.5|3W,XV
Малайзія|3.5|102|9M2,9M4
Сабах і Саравак|4|114|9M6,9M8
Сінгапур|1.3|103.8|9V
Бруней|4.5|114.7|V8
Індонезія|-6|107|YB-YH,7A-7I
Тимор-Лешті|-8.7|126|4W
Філіппіни|14|121|DU-DZ,4D-4I
Китай|35|110|B
Гонконг|22.3|114.2|VR
Макао|22.2|113.5|XX9
Тайвань|24|121|BM-BQ,BU-BX
Японія|36|138|JA-JS,7J-7N,8J-8N
Огасавара|27|142|JD1
Півд. Корея|36.5|128|HL,DS,DT,6K-6N
Півн. Корея|39|126|P5
Монголія|47|105|JT-JV
США|39|-95|K,W,N,AA-AK
Аляска|62|-150|KL,AL,NL,WL
Гаваї|21|-157|KH6,KH7,AH6,AH7,NH6,NH7,WH6,WH7
Гуам|13.4|144.8|KH2,AH2,NH2,WH2
Півн. Маріани|15|145.7|KH0,AH0,NH0,WH0
Амер. Самоа|-14|-170.7|KH8,AH8,NH8,WH8
Пуерто-Рико|18.3|-66.3|KP3,KP4,NP3,NP4,WP3,WP4
Віргінські о-ви США|18|-64.8|KP2,NP2,WP2
Канада|50|-90|VA-VG,VO,VX,VY,CF-CK
Мексика|21|-101|XA-XI,4A-4C,6D-6J
Куба|22|-79|CL,CM,CO,T4
Ямайка|18|-77|6Y
Гаїті|18.8|-72.5|HH,4V
Домініканська Респ.|18.8|-70|HI
Багами|24|-76|C6
Бермуди|32.3|-64.7|VP9
Кайманові о-ви|19.3|-81|ZF
Барбадос|13.2|-59.6|8P
Антигуа|17|-61.8|V2
Домініка|15.4|-61.3|J7
Сент-Люсія|14|-61|J6
Сент-Вінсент|13.2|-61.2|J8
Гренада|12.1|-61.7|J3
Сент-Кітс і Невіс|17.3|-62.7|V4
Тринідад і Тобаго|10.5|-61.3|9Y,9Z
Гваделупа|16|-61.7|FG
Мартиніка|14.6|-61|FM
Аруба|12.5|-70|P4
Кюрасао|12.2|-69|PJ2
Бонайре|12.2|-68.3|PJ4
Сінт-Мартен|18|-63.1|PJ7
Беліз|17.2|-88.7|V3
Гватемала|15|-90.5|TG,TD
Гондурас|15|-86.5|HQ,HR
Сальвадор|13.7|-89|YS,HU
Нікарагуа|12.5|-85.5|YN,H7
Коста-Рика|10|-84|TI,TE
Панама|8.7|-80|HO,HP,H3,H8,H9,3E,3F
Колумбія|4.6|-74|HJ,HK,5J,5K
Венесуела|8|-66|YV-YY,4M
Гаяна|6|-59|8R
Суринам|4|-56|PZ
Французька Гвіана|4|-53|FY
Еквадор|-1|-78.5|HC,HD
Галапагос|-0.5|-90.5|HC8,HD8
Перу|-10|-76|OA-OC,4T
Болівія|-17|-65|CP
Бразилія|-15|-48|PP-PY,ZV-ZZ
Парагвай|-23|-58|ZP
Уругвай|-33|-56|CV-CX
Аргентина|-34|-64|LO-LW,AY,AZ,L2-L9
Чилі|-33|-71|CA-CE,XQ,XR,3G
Фолклендські о-ви|-51.7|-58.5|VP8
Марокко|32|-6|CN,5C-5G
Західна Сахара|25|-13|S0
Алжир|34|3|7X,7R,7T-7W,7Y
Туніс|35|10|3V,TS
Лівія|31|15|5A
Єгипет|28|31|SU,SSA-SSM
Судан|15|32|ST
Південний Судан|5|31.5|Z8
Ефіопія|9|39|ET
Еритрея|15|39|E3
Джибуті|11.7|42.8|J2
Сомалі|5|46|T5,6O
Кенія|0|37|5Y,5Z
Уганда|1|32.5|5X
Танзанія|-6|35|5H,5I
Руанда|-2|30|9X
Бурунді|-3.3|29.9|9U
ДР Конго|-3|23|9O-9T
Конго|-1|15.5|TN
Габон|-0.5|11.5|TR
Камерун|5|12|TJ
ЦАР|7|20.5|TL
Чад|15|18.5|TT
Екваторіальна Гвінея|2|10|3C
Сан-Томе і Принсіпі|0.3|6.6|S9
Нігерія|9|8|5N,5O
Нігер|16|8|5U
Бенін|9|2.3|TY
Того|8.5|1|5V
Гана|7.5|-1|9G
Кот-д'Івуар|7.5|-5.5|TU
Буркіна-Фасо|12|-1.5|XT
Малі|15|-4|TZ
Сенегал|14.5|-15|6V,6W
Гамбія|13.4|-16|C5
Гвінея-Бісау|12|-15|J5
Гвінея|10.5|-11|3X
Сьєрра-Леоне|8.5|-12|9L
Ліберія|6.5|-9.5|EL,A8,D5,5L,5M,6Z
Мавританія|19|-12|5T
Кабо-Верде|15.5|-23.7|D4
о. Св. Єлени|-16|-5.7|ZD7
о. Вознесіння|-8|-14.4|ZD8
Ангола|-12|17.5|D2,D3
Намібія|-22|17|V5
Ботсвана|-22|24|A2,8O
Зімбабве|-19|30|Z2
Замбія|-14|28|9I,9J
Малаві|-13.5|34|7Q
Мозамбік|-18|35|C8,C9
ПАР|-29|25|ZR-ZU
Лесото|-29.5|28|7P
Есватіні|-26.5|31.5|3DA,3DB,3DC
Мадагаскар|-19|47|5R,5S,6X
Маврикій|-20.3|57.6|3B8
о. Родригес|-19.7|63.4|3B9
Реюньйон|-21|55.5|FR
Майотта|-12.8|45.2|FH
Коморські о-ви|-12|44|D6
Сейшели|-4.6|55.5|S7
Австралія|-28|140|VK,VH-VN,AX,VZ
Нова Зеландія|-41|174|ZK-ZM
Папуа Нова Гвінея|-6|146|P2
Соломонові о-ви|-9.5|160|H4
Вануату|-17|168|YJ
Нова Каледонія|-21|165|FK
Фіджі|-18|178|3D2
Самоа|-13.8|-172|5W
Тонга|-21|-175|A3
Кірибаті|1.4|173|T30
Тувалу|-8.5|179|T2
Науру|-0.5|167|C2
Маршаллові о-ви|7|171|V7
Мікронезія|7|158|V6
Палау|7.4|134.5|T8
Французька Полінезія|-17.6|-149.5|FO
Острови Кука (півд.)|-21|-159.8|E5
Ніуе|-19|-170|E6
Антарктида|-70|0|CE9,KC4,DP0,EM1,RI1AN
Мальтійський орден|41.9|12.4|1A
ООН, Нью-Йорк|40.8|-74|4U1UN
Женева, ITU|46.2|6|4U1ITU`.split('\n').map(l => { const [n, la, lo, p] = l.split('|'); return {n, lat: +la, lon: +lo, p}; });
  const PX = new Map(), byN = new Map(DX.map(d => [d.n, d]));
  for (const d of DX) for (const p of d.p.split(',')) { if (!p) continue; const r = p.match(/^(\w)(\w)-\1(\w)$/); if (r) for (let c = r[2].charCodeAt(0); c <= r[3].charCodeAt(0); c++) PX.set(r[1] + String.fromCharCode(c), d.n); else PX.set(p, d.n); }
  function dxcc(call) {
    let c = String(call || '').toUpperCase().trim(); if (c === 'SV2ASP/A') return 'Афон'; const q = c.split('/').filter(x => x && !/^(P|M|MM|AM|A|QRP|QRPP|LH|B|BCN|\d)$/.test(x)); if (/\/(MM|AM)$/.test(c)) return ''; if (!q.length) return ''; if (q.length > 1) { q.sort((a, b) => a.length - b.length); c = q[0]; } else c = q[0]; if (!/^(\d[A-Z]|[A-Z]\d|[A-Z]{1,2})/.test(c)) return '';
    for (let l = Math.min(6, c.length); l > 0; l--) { const n = PX.get(c.slice(0, l)); if (n) { if (n === 'Росія (Європа)') { const d = (c.match(/^[A-Z]+(\d)/) || [])[1]; return '890'.includes(d) && d && !/^[A-Z]+[89][FGX]/.test(c) ? 'Росія (Азія)' : n; } return n; } } return '';
  }
  window.dxcc = dxcc;
  const wpx = c => { c = c.replace(/\/(P|M|MM|QRP)$/, ''); const m = c.match(/^([A-Z]?\d?[A-Z]{0,2}\d+)/) || c.match(/^(\d[A-Z]\d*)/); return m ? m[1] : c.slice(0, 2) + '0'; };

  // ---------- Іоносфера: foF2, M(3000) — карти CCIR; foE — формула IRI ----------
  let C = null, MD = null, ld = null; const QF = [12, 12, 9, 5, 2, 1, 1, 1, 1], QM = [7, 8, 6, 3, 2, 1, 1], NF = 13 * 76, NM = 9 * 49, MON = 2 * (NF + NM);
  const load = () => ld = ld || (async () => { if (!window.IONO) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'iono.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); const b = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer; C = new Float32Array(b(IONO.c)); MD = new Int16Array(b(IONO.m)); })();
  function modip(lat, lon) { const x = (((lon + 180) % 360 + 360) % 360) / 5, y = (Math.max(-90, Math.min(90, lat)) + 90) / 5, i = Math.min(71, Math.floor(x)), j = Math.min(35, Math.floor(y)), u = x - i, v = y - j, g = (a, b) => MD[b * 73 + a] / 300; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; }
  function G(Q, lat, lon, mo) { const o = [], s = sin(mo * R), c = cos(lat * R); for (let j = 0; j < Q.length; j++) for (let i = 0; i < Q[j]; i++) { const a = s ** i * c ** j; o.push(a * cos(lon * j * R)); if (j) o.push(a * sin(lon * j * R)); } return o; }
  function mapv(off, nj, g, ut, w) { const nk = g.length, h = (15 * ut - 180) * R; let r = 0; for (let s = 0; s < 2; s++) { let v = 0; for (let j = 0; j < nj; j++) { const a = j ? (j % 2 ? sin((j + 1) / 2 * h) : cos(j / 2 * h)) : 1; let t = 0; for (let k = 0; k < nk; k++) t += C[off + s * nj * nk + j * nk + k] * g[k]; v += a * t; } r += v * w[s]; } return r; }
  const R12 = f => (-.728 + Math.sqrt(.728 ** 2 - 4 * 8.9e-4 * (63.75 - Math.max(64, f)))) / (2 * 8.9e-4), IG = f => { const r = R12(f); return -11.5634 + 1.5332 * r - .0031 * r * r; };
  function sunAt(mth, day, ut) { const t = (Date.UTC(2027, mth - 1, day, 0, ut * 60) / 864e5 + 2440587.5 - 2451545) / 36525, L = 280.46 + 36000.771 * t, a = (357.527723 + 35999.05034 * t) * R, e = (L + 1.914666471 * sin(a) + .01999464 * sin(2 * a)) * R, ep = (23.439291 - .0130042 * t) * R, dec = Math.asin(sin(ep) * sin(e)), ra = Math.atan2(cos(ep) * sin(e), cos(e)) / R, gm = (((67310.54841 + (876600 * 3600 + 8640184.812866) * t) % 86400 + 86400) % 86400) / 240; return {lon: ra - gm, dec}; }
  const zen = (s, lat, lon) => Math.acos(Math.max(-1, Math.min(1, sin(s.dec) * sin(lat * R) + cos(s.dec) * cos(lat * R) * cos((s.lon - lon) * R)))) / R, fx = x => Math.exp(Math.max(-80, Math.min(80, x)));
  const pt = (mth, lat, lon) => { const mo = modip(lat, lon); return {mth, lat, lon, gf: G(QF, lat, lon, mo), gm: G(QM, lat, lon, mo)}; };
  function iono(p, ut, f107) {
    const o = (p.mth - 1) * MON, ig = IG(f107), w = [(100 - ig) / 100, ig / 100], chi = zen(sunAt(p.mth, 15, ut), p.lat, p.lon), ee = fx(12 * (chi - 86.23292796)), ce = ((90 - .24 * fx(20 - .2 * chi)) * ee + chi) / (ee + 1), sea = [-1, -1, 0, 0, 1, 1, 1, 1, 0, 0, -1, -1][p.mth - 1], e = fx(.3 * p.lat * R), E = f => Math.sqrt(.49 + (1.112 - .019 * sea * (e - 1) / (e + 1)) ** 2 * Math.sqrt(f) * cos(ce * R) ** .6);
    return {f2: Math.max(.5, mapv(o, 13, p.gf, ut, w)), m3: Math.max(1.5, mapv(o + 2 * NF, 9, p.gm, ut, w)), e: E(f107), chi};
  }
  // велике коло
  const gc = (a, b) => { const c = Math.acos(Math.max(-1, Math.min(1, sin(a.lat * R) * sin(b.lat * R) + cos(a.lat * R) * cos(b.lat * R) * cos((a.lon - b.lon) * R)))); return c; };
  const along = (a, b, d, t) => { if (d < 1e-6) return {lat: a.lat, lon: a.lon}; const A = sin((1 - t) * d) / sin(d), B = sin(t * d) / sin(d), x = A * cos(a.lat * R) * cos(a.lon * R) + B * cos(b.lat * R) * cos(b.lon * R), y = A * cos(a.lat * R) * sin(a.lon * R) + B * cos(b.lat * R) * sin(b.lon * R), z = A * sin(a.lat * R) + B * sin(b.lat * R); return {lat: Math.atan2(z, Math.hypot(x, y)) / R, lon: Math.atan2(y, x) / R}; };
  /** МЗЧ одного стрибка через шар F2 (рівняння ITU-R P.1240). */
  function mufF(i, D) { const x = Math.max(i.f2 / i.e, 2), M = i.m3, B = M - .124 + (M * M - 4) * (.0215 + .005 * sin(7.854 / x - 1.9635)), dm = Math.min(4000, 4780 + (12610 + 2140 / x ** 2 - 49720 / x ** 4 + 688900 / x ** 6) * (1 / B - .303)), cd = d => { const Z = 1 - 2 * d / dm; return .74 - .591 * Z - .424 * Z ** 2 - .09 * Z ** 3 + .088 * Z ** 4 + .181 * Z ** 5 + .096 * Z ** 6; }, d = Math.min(D, dm); return i.f2 * (1 + cd(d) / cd(3000) * (B - 1)) + 1.2 / 2 * (1 - d / dm); }
  const elev = (D, h) => { const p = D / 2 / 6371, a = Math.atan((cos(p) - 6371 / (6371 + h)) / sin(Math.max(p, 1e-4))); return Math.max(a, 3 * R); };
  const cdf = z => 1 / (1 + Math.exp(-1.7 * z));
  /** Готує шлях і повертає функцію (година UTC, МГц) → імовірність 0…1. */
  function path(a, b, mth, sfi, md) {
    const d = gc(a, b), D = d * 6371, P = f => { const q = along(a, b, d, f); return pt(mth, q.lat, q.lon); }, pF = D <= 4000 ? [P(.5)] : [P(2000 / D), P(1 - 2000 / D)], n = Math.max(1, Math.ceil(D / 3500)), hop = D / n, ab = Array.from({length: n}, (_, i) => P((i + .5) / n)), cache = {}, r12 = Math.max(0, R12(sfi));
    const el = elev(hop, 300), sl = 2 * n * Math.sqrt((6671 * sin(Math.acos(6371 / 6671 * cos(el)) - el)) ** 2 + (6671 * cos(Math.acos(6371 / 6671 * cos(el)) - el) - 6371) ** 2), si = 1 / cos(Math.asin(6371 / 6481 * cos(el)));
    const st = u => cache[u] = cache[u] || (() => { const F = pF.map(p => mufF(iono(p, u, sfi), D <= 4000 ? Math.max(hop, 50) : Math.min(4000, D / Math.ceil(D / 4000)))), A = ab.map(p => iono(p, u, sfi)), ne = Math.max(1, Math.ceil(D / 2000)), he = D / ne, ie = elev(he, 110), E = D <= 4000 ? Math.min(...ab.map((_, i) => A[i].e)) / Math.sqrt(1 - (6371 / 6481 * cos(ie)) ** 2) : 0; return {muf: Math.max(Math.min(...F), E), abs: A.reduce((s, x) => s + Math.max(.1, (1 + .0037 * r12) * Math.max(0, cos(Math.min(90, .881 * x.chi) * R)) ** 1.3), 0)}; })();
    const fn = (u, f) => { const s = st(u), z = Math.log(s.muf / f) / (f < s.muf ? .12 : .1), pm = cdf(z), L = 32.45 + 20 * Math.log10(f) + 20 * Math.log10(sl) + 677.2 * s.abs * si / ((f + 1.2) ** 1.98 + 10.2) + 2 * (n - 1) + 9, N = Math.max(67.2 - 27.7 * Math.log10(f), 52 - 23 * Math.log10(f)) - 204 + 10 * Math.log10(md.bw), snr = md.dbw + md.g - L - N; return pm * cdf((snr - md.need) / 8); };
    fn.muf = u => st(u).muf; fn.D = D; return fn;
  }
  const MODE = {ssb: {n: 'SSB 100 Вт', dbw: 20, g: 8, bw: 2500, need: 6}, cw: {n: 'Морзе 100 Вт', dbw: 20, g: 8, bw: 500, need: 0}, ft8: {n: 'FT8 100 Вт', dbw: 20, g: 8, bw: 2500, need: -17}, qrp: {n: 'FT8 5 Вт', dbw: 7, g: 8, bw: 2500, need: -17}, bc: {n: 'Слухати мовлення', dbw: 50, g: 10, bw: 6000, need: 20}};
  const HB = [['80', 3.65], ['60', 5.36], ['40', 7.1], ['30', 10.12], ['20', 14.15], ['17', 18.1], ['15', 21.2], ['12', 24.93], ['10', 28.4]], BB = [['75', 3.95], ['49', 6], ['41', 7.35], ['31', 9.65], ['25', 11.8], ['22', 13.7], ['19', 15.4], ['16', 17.65], ['13', 21.6]];
  window.__pr = {load, iono, pt, path, MODE, dxcc, wpx, modip, byN};

  const ZN = ['Польща', 'Німеччина', 'Англія', 'Італія', 'Іспанія', 'Швеція', 'Туреччина', 'Ізраїль', 'США', 'Канада', 'Бразилія', 'Аргентина', 'Японія', 'Китай', 'Індія', 'Індонезія', 'Австралія', 'Нова Зеландія', 'ПАР', 'Кенія', 'Канарські о-ви', 'Куба'];
  let q = J('prop', {to: 'Німеччина', md: 'ssb', sfi: 0}), W = J('solar', {}), wt = '', view = 'day';
  function J(k, d) { try { return {...d, ...JSON.parse(localStorage[k])}; } catch (e) { return d; } }
  const sfi = () => q.sfi || W.f || 120, clr = p => p < .08 ? '#162026' : p < .25 ? '#24404a' : p < .5 ? '#2f7a73' : p < .75 ? '#5FD3B4' : '#F2D25A';
  async function sunGet() {
    wt = 'Завантажую дані Сонця…'; pUi(); const B = 'https://services.swpc.noaa.gov/'; let ok = 0;
    try { let j = JSON.parse(await fetchText(B + 'products/summary/10cm-flux.json')); if (Array.isArray(j)) j = j[j.length - 1]; const f = parseFloat(j.Flux ?? j.flux); if (f > 50 && f < 500) { W.f = f; ok++; } } catch (e) {}
    try { const j = JSON.parse(await fetchText(B + 'products/noaa-planetary-k-index.json')), r = j[j.length - 1], k = parseFloat(Array.isArray(r) ? r[1] : r.Kp ?? r.kp_index ?? r.kp); if (k >= 0 && k <= 9) { W.k = k; ok++; } } catch (e) {}
    if (ok) { W.t = Date.now(); localStorage.solar = JSON.stringify(W); wt = ''; } else wt = '⚠ Дані Сонця не завантажилися. Можна вписати індекс F10.7 самому.'; if ($$('prs')) render();
  }
  function target() { const d = byN.get(q.to); if (d) return d; const l = typeof locToLL === 'function' && /^[A-R]{2}\d\d/i.test(q.to) && locToLL(q.to); if (l) return {n: q.to.toUpperCase(), lat: l.lat, lon: l.lon}; const n = dxcc(q.to); return n ? {...byN.get(n), n: n + ' (' + q.to.toUpperCase() + ')'} : null; }
  const cell = (p, t) => `<td title="${t}" style="background:${clr(p)};height:22px;padding:0;border:1px solid #0E1417"></td>`;
  async function pUi() {
    const s = $$('prs'); if (!s) return; s.innerHTML = `☀️ F10.7: <b>${Math.round(sfi())}</b>${q.sfi ? ' (вписано вручну)' : W.f ? '' : ' (типове, оновіть)'}${W.k !== undefined ? ` · Kp: <b style="color:${W.k >= 5 ? '#F25F5C' : W.k >= 4 ? '#F2A65A' : '#5FD3B4'}">${W.k}</b>${W.k >= 5 ? ' — магнітна буря, буде гірше за прогноз' : ''}` : ''}${W.t ? ` <span class="muted">· ${new Date(W.t).toLocaleString('uk', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})}</span>` : ''}${wt ? '<br>' + wt : ''}`;
    try { await load(); } catch (e) { $$('pro').textContent = 'Не вдалося прочитати дані іоносфери'; return; } const o = $$('pro'); if (!o) return;
    const md = MODE[q.md], BD = q.md === 'bc' ? BB : HB, now = new Date(), mth = now.getUTCMonth() + 1, hu = now.getUTCHours(), H = [...Array(24).keys()], lh = u => { const d = new Date(now); d.setUTCHours(u, 0, 0, 0); return d.getHours(); };
    if (view === 'now') { const rows = ZN.map(n => { const d = byN.get(n), f = path(me, d, mth, sfi(), md); return [n, f.D, BD.map(b => f(hu, b[1]))]; }).sort((a, b) => Math.max(...b[2]) - Math.max(...a[2])); o.innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:12px;table-layout:fixed"><tr><td style="width:92px"></td>${BD.map(b => `<td style="text-align:center" class="muted">${b[0]}</td>`).join('')}</tr>${rows.map(r => `<tr><td style="white-space:nowrap;overflow:hidden"><a data-pt="${esc(r[0])}">${esc(r[0])}</a></td>${r[2].map(p => cell(p, Math.round(p * 100) + '%')).join('')}</tr>`).join('')}</table><p class="muted">Діапазони в метрах. Торкніться країни, щоб побачити всю добу.</p>`; o.querySelectorAll('[data-pt]').forEach(a => a.onclick = () => { q.to = a.dataset.pt; localStorage.prop = JSON.stringify(q); view = 'day'; render(); }); return; }
    const t = target(); if (!t) { o.innerHTML = '<p class="muted">Не розпізнав. Впишіть країну зі списку, позивний або локатор.</p>'; return; } const f = path(me, t, mth, sfi(), md), hs = [...H].sort((a, b) => lh(a) - lh(b)), V = BD.map(b => H.map(u => f(u, b[1]))), nowB = BD.map((b, i) => [b[0], V[i][hu]]).sort((a, b) => b[1] - a[1])[0];
    const best = BD.map((b, i) => { const m = Math.max(...V[i]); if (m < .3) return ''; const g = hs.filter(u => V[i][u] >= Math.max(.3, m * .75)).map(lh), r = []; for (const h of g) { const l = r[r.length - 1]; if (l && l[1] === h - 1) l[1] = h; else r.push([h, h]); } return `<li><b>${b[0]} м</b>: ${r.map(([x, y]) => `${x}:00–${(y + 1) % 24}:00`).join(', ')} (до ${Math.round(m * 100)}%)</li>`; }).filter(Boolean).join('');
    o.innerHTML = `<div class="box" style="margin:8px 0"><b>${esc(t.n)}</b> · ${Math.round(f.D)} км, азимут ${Math.round(az(me, t))}°<br>${nowB[1] >= .25 ? `Зараз найкраще: <b style="color:#5FD3B4">${nowB[0]} м</b>, ${Math.round(nowB[1] * 100)}%` : 'Зараз шансів мало'} · МЗЧ ${f.muf(hu).toFixed(1)} МГц</div><table style="width:100%;border-collapse:collapse;font-size:11px;table-layout:fixed">${BD.map((b, i) => `<tr><td class="muted" style="width:26px">${b[0]}</td>${hs.map(u => cell(V[i][u], `${lh(u)}:00 — ${Math.round(V[i][u] * 100)}%`)).join('')}</tr>`).reverse().join('')}<tr><td></td>${hs.map((u, i) => `<td class="muted" style="text-align:left;overflow:visible;white-space:nowrap;${u === hu ? 'border-top:3px solid #F2A65A' : ''}">${i % 4 ? '' : lh(u)}</td>`).join('')}</tr></table><p class="muted">Години місцеві, помаранчева риска — зараз. Діапазони в метрах.</p>${best ? `<ul style="padding-left:18px;line-height:1.5">${best}</ul>` : ''}`;
  }
  function renderProp(m) {
    m.innerHTML = moreTabs() + `<div class="form"><div class="box" id="prs" style="margin:0 0 8px"></div><div style="display:grid;grid-template-columns:1fr 110px;gap:8px"><button class="btn" id="prg">🔄 Оновити дані Сонця</button><input id="prf" inputmode="numeric" placeholder="F10.7" value="${q.sfi || ''}"></div>
      <div class="chips" style="padding:8px 0"><button class="chip ${view === 'day' ? 'on' : ''}" data-pv="day">Країна за добу</button><button class="chip ${view === 'now' ? 'on' : ''}" data-pv="now">Куди відкрито зараз</button></div>
      ${view === 'day' ? `<input id="prt" list="prl" value="${esc(q.to)}" placeholder="Країна, позивний або локатор"><datalist id="prl">${DX.map(d => `<option value="${esc(d.n)}">`).join('')}</datalist>` : ''}<div class="chips" style="padding:8px 0">${Object.entries(MODE).map(([k, v]) => `<button class="chip ${q.md === k ? 'on' : ''}" data-pm="${k}">${v.n}</button>`).join('')}</div><div id="pro"><p class="muted">Рахую…</p></div>
      <div style="display:flex;gap:4px;align-items:center;font-size:12px;flex-wrap:wrap">${[[0, 'ні'], [.1, 'рідко'], [.3, 'інколи'], [.6, 'добре'], [.8, 'дуже добре']].map(([p, n]) => `<span style="background:${clr(p)};width:18px;height:14px;display:inline-block;border:1px solid #2A3A40"></span>${n}`).join(' ')}</div><p class="muted">Це місячна оцінка за картами іоносфери CCIR та спрощеною моделлю ITU: звичайні дипольні антени в обох, тихе заміське місце. Бурі, місцеві завади й Es (коротке літнє проходження на 10 м) не враховано. Рахується без інтернету.</p></div>`;
    const sv = () => localStorage.prop = JSON.stringify(q), all = (s, f) => m.querySelectorAll(s).forEach(f); $$('prg').onclick = sunGet; $$('prf').onchange = e => { const v = parseFloat(e.target.value); q.sfi = v >= 60 && v <= 400 ? v : 0; sv(); render(); }; all('[data-pv]', b => b.onclick = () => { view = b.dataset.pv; render(); }); all('[data-pm]', b => b.onclick = () => { q.md = b.dataset.pm; sv(); render(); }); if ($$('prt')) { $$('prt').onfocus = e => e.target.select(); $$('prt').onchange = e => { q.to = e.target.value.trim(); sv(); pUi(); }; }
    pUi(); if ((!W.t || Date.now() - W.t > 6 * 36e5) && navigator.onLine && window.Android && Android.fetchUrl && !wt) sunGet();
  }

  // ---------- Змагання ----------
  /** Субота n-х повних вихідних місяця (n < 0 — останніх). */
  function wknd(y, mo, n) { const f = new Date(Date.UTC(y, mo - 1, 1)), s = 1 + (6 - f.getUTCDay()) % 7, l = new Date(Date.UTC(y, mo, 0)).getUTCDate(), a = []; for (let d = s; d + 1 <= l; d += 7) a.push(d); return Date.UTC(y, mo - 1, n < 0 ? a[a.length + n] : a[n - 1]); }
  const CT = [['CQ WW DX SSB', 10, -1, 0, 48, 'SSB'], ['CQ WW DX CW', 11, -1, 0, 48, 'CW'], ['CQ WPX SSB', 3, -1, 0, 48, 'SSB'], ['CQ WPX CW', 5, -1, 0, 48, 'CW'], ['CQ WW RTTY', 9, -1, 0, 48, 'RTTY'], ['CQ WPX RTTY', 2, 2, 0, 48, 'RTTY'], ['CQ 160 м CW', 1, -1, -2, 48, 'CW'], ['CQ 160 м SSB', 2, -1, -2, 48, 'SSB'], ['ARRL DX CW', 2, 3, 0, 48, 'CW'], ['ARRL DX SSB', 3, 1, 0, 48, 'SSB'], ['ARRL 10 м', 12, 2, 0, 48, 'CW, SSB'], ['Чемпіонат IARU, КХ', 7, 2, 12, 24, 'CW, SSB'], ['Ukrainian DX Contest', 11, 1, 12, 24, 'CW, SSB'], ['WAE DX CW', 8, 2, 0, 48, 'CW'], ['WAE DX SSB', 9, 2, 0, 48, 'SSB'], ['WAE DX RTTY', 11, 2, 0, 48, 'RTTY'], ['SP DX Contest', 4, 1, 15, 24, 'CW, SSB'], ['LZ DX Contest', 11, 3, 12, 24, 'CW, SSB'], ['OK/OM DX CW', 11, 2, 12, 24, 'CW'], ['Scandinavian CW', 9, 3, 12, 24, 'CW'], ['Scandinavian SSB', 10, 2, 12, 24, 'SSB'], ['Чемпіонат Європи, КХ', 8, 1, 12, 12, 'CW, SSB'], ['King of Spain CW', 5, 3, 12, 24, 'CW'], ['Croatian CW', 12, 3, 14, 24, 'CW'], ['Польовий день CW', 6, 1, 15, 24, 'CW'], ['Польовий день SSB', 9, 1, 13, 24, 'SSB'], ['IARU R1 УКХ, 1-й тур', 3, 1, 14, 24, '2 м і вище'], ['IARU R1 УКХ, 2-й тур', 5, 1, 14, 24, '2 м і вище'], ['IARU R1 УКХ, 3-й тур', 7, 1, 14, 24, '2 м і вище'], ['IARU R1 145 МГц', 9, 1, 14, 24, '2 м'], ['IARU R1 УВЧ', 10, 1, 14, 24, '70 см і вище'], ['Марконі, 2 м CW', 11, 1, 14, 24, '2 м, CW'], ['IARU R1 50 МГц', 6, 3, 14, 24, '6 м']];
  const cal = (t = Date.now()) => { const y = new Date(t).getUTCFullYear(); return [y - 1, y, y + 1].flatMap(Y => CT.map(c => { const a = wknd(Y, c[1], c[2]) + c[3] * 36e5; return {n: c[0], a, b: a + c[4] * 36e5, m: c[5]}; })).filter(c => c.b > t && c.a < t + 365 * 864e5).sort((a, b) => a.a - b.a); }; window.__pr.cal = cal;
  let T = J('tst', {on: 0, n: '', id: 0, ex: 'nr', ft: '', pt: '1', mu: 'dxcc', f: '14.200', m: 'SSB'}), nq = {c: '', r: '', x: ''}; const tl = () => logs.filter(l => l.tst === T.id), bnd = f => ([[1.8, 2, 160], [3.5, 4, 80], [5, 5.5, 60], [7, 7.3, 40], [10, 10.2, 30], [14, 14.4, 20], [18, 18.2, 17], [21, 21.5, 15], [24.8, 25, 12], [28, 29.7, 10], [50, 54, 6], [144, 148, 2], [430, 440, .7]].find(b => f >= b[0] && f <= b[1]) || [, , Math.round(f)])[2];
  const mm = m => /FT|RTTY|DMR|C4FM|D-STAR/.test(m) ? 'D' : m === 'CW' ? 'C' : 'P', bk = l => bnd(+l.f) + mm(l.m), dupe = c => tl().find(l => l.call === c && bk(l) === bnd(+T.f) + mm(T.m)), LC = /\b([A-R]{2}\d\d(?:[A-X]{2})?)\b/i;
  const mult = l => T.mu === 'dxcc' ? dxcc(l.call) : T.mu === 'wpx' ? wpx(l.call) : T.mu === 'loc' ? ((l.xr || '').match(LC) || [])[1]?.slice(0, 4).toUpperCase() : T.mu === 'ex' ? (l.xr || '').toUpperCase() : '';
  const km = l => { const g = ((l.xr || '').match(LC) || [])[1], x = g && locToLL(g); return x ? Math.max(1, Math.round(gc(me, x) * 6371)) : 0; };
  function score() { const s = new Set(), M = new Set(); let p = 0, n = 0; for (const l of tl()) { const k = l.call + bk(l); if (s.has(k)) continue; s.add(k); n++; p += T.pt === 'km' ? km(l) : +T.pt || 1; const x = mult(l); if (x) M.add(T.mu === 'wpx' ? x : bnd(+l.f) + x); } return {n, p, m: M.size, t: T.mu === 'no' ? p : p * M.size, d: tl().length - n}; }
  const serial = () => tl().reduce((a, l) => Math.max(a, parseInt(l.xs) || 0), 0) + 1, sent = () => T.ex === 'nr' ? String(serial()).padStart(3, '0') + (T.ft ? ' ' + T.ft : '') : T.ft;
  function cabrillo() { const c = myCall(), P = (s, n) => String(s).padEnd(n); return `START-OF-LOG: 3.0\nCREATED-BY: RepeatersUA\nCONTEST: ${T.n}\nCALLSIGN: ${c}\nGRID-LOCATOR: ${loc(me.lat, me.lon)}\nCLAIMED-SCORE: ${score().t}\n` + tl().map(l => `QSO: ${P(+l.f < 30 ? Math.round(l.f * 1000) : bnd(+l.f) === .7 ? 432 : Math.round(l.f) , 5)} ${({D: 'RY', C: 'CW'})[mm(l.m)] || (l.m === 'FM' ? 'FM' : 'PH')} ${l.d} ${l.t.replace(':', '')} ${P(c, 13)} ${P(l.s, 3)} ${P(l.xs || '', 9)} ${P(l.call, 13)} ${P(l.r, 3)} ${P(l.xr || '', 9)}`).join('\n') + '\nEND-OF-LOG:\n'; }
  function renderTest(m) {
    const f = d => new Date(d).toLocaleString('uk', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}), now = Date.now(), c = cal(), sel = (id, o, v) => `<select id="${id}">${o.map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`, s = T.on ? score() : null;
    m.innerHTML = moreTabs() + `<div class="form">` + (T.on ? `<div class="box" style="margin:0 0 8px"><b>${esc(T.n)}</b><div>Зв'язків: <b>${s.n}</b> · очок: <b>${s.p}</b>${T.mu === 'no' ? '' : ` · множник: <b>${s.m}</b> · разом: <b style="color:#5FD3B4">${s.t}</b>`}${s.d ? ` · повторів: ${s.d}` : ''}</div></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label>Частота, МГц</label><input id="tf" inputmode="decimal" value="${esc(T.f)}"></div><div><label>Режим</label>${sel('tm', ['SSB', 'CW', 'FM', 'RTTY', 'FT8'].map(x => [x, x]), T.m)}</div></div><label>Позивний</label><input id="tc" autocapitalize="characters" autocomplete="off" value="${esc(nq.c)}" style="font-size:20px;font-weight:700"><div id="ti" style="min-height:22px;font-size:14px"></div>
      <div style="display:grid;grid-template-columns:80px 1fr;gap:8px"><div><label>Рапорт</label><input id="tr" inputmode="numeric" value="${esc(nq.r || (/SSB|FM/.test(T.m) ? '59' : '599'))}"></div><div><label>Отриманий номер / обмін</label><input id="tx" autocapitalize="characters" autocomplete="off" value="${esc(nq.x)}"></div></div><p>Передайте: <b class="mono" style="font-size:18px;color:#F2A65A">${/SSB|FM/.test(T.m) ? '59' : '599'} ${esc(sent())}</b></p><button class="btn pri" id="tg">✓ Записати зв'язок</button>
      <h3>Останні</h3>${tl().slice(-12).reverse().map(l => `<div class="freq" style="margin-bottom:6px"><div><b class="mono">${esc(l.call)}</b> <span class="muted">${esc(l.t)} · ${bnd(+l.f)} м ${esc(l.m)}</span><div class="muted" style="font-size:13px">передано ${esc(l.xs || '')}, отримано ${esc(l.xr || '')} · ${esc(dxcc(l.call))}</div></div><button class="chip" data-td="${logs.indexOf(l)}" aria-label="Видалити">✕</button></div>`).join('') || '<p class="muted">Ще порожньо.</p>'}<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><button class="btn" id="tcb">📤 Cabrillo</button><button class="btn" id="tend">🏁 Завершити</button></div>`
      : `<h3>Почати змагання</h3><label>Назва</label><input id="tn" list="tnl" value="${esc(T.n)}" placeholder="CQ WW DX SSB"><datalist id="tnl">${CT.map(x => `<option value="${esc(x[0])}">`).join('')}</datalist><label>Що передаєте</label>${sel('te', [['nr', 'порядковий номер (001, 002…)'], ['tx', 'незмінний текст (зона, область…)']], T.ex)}<label>Текст: зона, область або локатор</label><input id="tt" value="${esc(T.ft)}" autocapitalize="characters" placeholder="напр. 16 або KO50"><label>Очки за зв'язок</label>${sel('tp', [['1', '1'], ['2', '2'], ['3', '3'], ['5', '5'], ['10', '10'], ['km', 'за відстанню, км (УКХ, потрібен локатор)']], T.pt)}<label>Множник</label>${sel('tu', [['dxcc', 'країни на кожному діапазоні'], ['wpx', 'префікси (WPX)'], ['loc', 'квадрати локатора на діапазоні'], ['ex', 'різний обмін на діапазоні'], ['no', 'без множника']], T.mu)}<button class="btn pri" id="tgo" style="margin-top:12px">▶ Почати</button><p class="muted">Підрахунок приблизний: у багатьох змаганнях очки залежать від континенту. Остаточний результат рахують організатори.</p>
      <h3>Календар</h3>${c.map(x => `<div class="freq" style="margin-bottom:6px${x.a <= now ? ';border:1px solid #5FD3B4' : ''}"><div><b>${esc(x.n)}</b><div class="muted" style="font-size:13px">${f(x.a)} – ${f(x.b)}, місцевий час · ${esc(x.m)}</div></div>${x.a <= now ? '<span style="color:#5FD3B4">зараз</span>' : `<span class="muted">${Math.max(1, Math.ceil((x.a - now) / 864e5))} дн.</span>`}</div>`).join('')}<p class="muted">Дати обчислено за звичними правилами («останні повні вихідні жовтня» тощо). Перед участю звірте їх на сайті організатора, а також чинні обмеження на передачу в Україні.</p>`) + '</div>';
    const sv = () => localStorage.tst = JSON.stringify(T);
    if (!T.on) { $$('tgo').onclick = () => { if (!myCall()) return alert('Спершу вкажіть свій позивний у налаштуваннях'); T = {...T, n: $$('tn').value.trim() || 'Змагання', ex: $$('te').value, ft: $$('tt').value.trim().toUpperCase(), pt: $$('tp').value, mu: $$('tu').value}; if (T.ex === 'tx' && !T.ft) return alert('Впишіть текст, який передаєте'); T.on = 1; T.id = Date.now(); sv(); render(); }; return; }
    const hint = () => { const x = nq.c, d = x && dupe(x), n = x.length > 1 && dxcc(x), nm = x.length > 3 && T.mu === 'dxcc' && n && !tl().some(l => dxcc(l.call) === n && bnd(+l.f) === bnd(+T.f)); $$('ti').innerHTML = d ? `<b style="color:#F25F5C">Повтор: був о ${esc(d.t)}</b>` : n ? esc(n) + (nm ? ' <b style="color:#5FD3B4">новий множник!</b>' : '') : ''; };
    $$('tf').onchange = e => { T.f = e.target.value.replace(',', '.'); sv(); hint(); }; $$('tm').onchange = e => { T.m = e.target.value; nq.r = ''; sv(); render(); }; $$('tc').oninput = e => { nq.c = e.target.value.trim().toUpperCase(); hint(); }; $$('tr').oninput = e => nq.r = e.target.value; $$('tx').oninput = e => nq.x = e.target.value; hint();
    $$('tg').onclick = () => { if (!/^(?=.*\d)[A-Z0-9/]{3,}$/.test(nq.c)) return alert('Перевірте позивний'); if (!(+T.f > 0)) return alert('Перевірте частоту'); if (!nq.x.trim() && !confirm('Обмін порожній. Записати?')) return; if (dupe(nq.c) && !confirm('Це повтор. Усе одно записати?')) return; const i = new Date().toISOString(), r = $$('tr').value.trim(), x = nq.x.trim().toUpperCase(), g = (x.match(LC) || [])[1]; logs.push({d: i.slice(0, 10), t: i.slice(11, 16), call: nq.c, f: T.f, m: T.m, s: /SSB|FM/.test(T.m) ? '59' : '599', r, n: `${T.n}: ${sent()} / ${x}`, tst: T.id, xs: sent(), xr: x, ...(g ? {g} : {})}); saveLogs(); nq = {c: '', r: '', x: ''}; render(); $$('tc').focus(); };
    m.querySelectorAll('[data-td]').forEach(b => b.onclick = () => { if (confirm('Видалити запис?')) { logs.splice(+b.dataset.td, 1); saveLogs(); render(); } }); $$('tcb').onclick = () => { const t = cabrillo(); if (window.Android && Android.shareFile) Android.shareFile((myCall() || 'log').replace(/\W/g, '-') + '.log', t); else shareTxt('contest.log', t); }; $$('tend').onclick = () => { if (confirm('Завершити? Зв\'язки лишаться в журналі. Файл Cabrillo збережіть до завершення.')) { T.on = 0; sv(); render(); } };
  }

  // ---------- Країни й дипломи ----------
  let aw = 'qso';
  function renderAw(m) {
    const L = logs.filter(l => aw === 'swl' ? l.swl : !l.swl), by = {}, bs = new Set(), gr = new Set(), wp = new Set(); for (const l of L) { const n = /\d/.test(l.call) && dxcc(l.call), b = bnd(+l.f); if (l.g) gr.add(l.g.slice(0, 4).toUpperCase()); if (n) { (by[n] = by[n] || new Set()).add(b); bs.add(b); wp.add(wpx(l.call)); } }
    const B = [...bs].sort((a, b) => b - a), nm = b => b === .7 ? '70 см' : b + ' м', K = Object.keys(by).sort((a, b) => by[b].size - by[a].size || a.localeCompare(b, 'uk')), bar = (n, v, t) => `<div style="margin:8px 0"><div style="display:flex;justify-content:space-between"><b>${n}</b><span>${v} із ${t}</span></div><div style="height:8px;border-radius:4px;background:#162026"><div style="height:8px;border-radius:4px;background:#5FD3B4;width:${Math.min(100, v / t * 100)}%"></div></div></div>`;
    m.innerHTML = moreTabs() + `<div class="form"><div class="chips" style="padding:0 0 8px"><button class="chip ${aw === 'qso' ? 'on' : ''}" data-aw="qso">Мої зв'язки</button><button class="chip ${aw === 'swl' ? 'on' : ''}" data-aw="swl">Почуте (SWL)</button></div>${bar('DXCC: країни', K.length, 100)}${bar('WPX: префікси', wp.size, 300)}${bar('Квадрати локатора', gr.size, 100)}<p class="muted">Рахунок за журналом. Для справжніх дипломів зв'язки треба підтвердити (QSL, LoTW), а правила й пороги в кожного свої.</p>
      ${K.length ? `<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><td></td>${B.map(b => `<td class="muted" style="text-align:center">${nm(b)}</td>`).join('')}</tr>${K.map(k => `<tr style="border-top:1px solid #2A3A40"><td style="padding:6px 0">${esc(k)}</td>${B.map(b => `<td style="text-align:center;color:#5FD3B4">${by[k].has(b) ? '✓' : ''}</td>`).join('')}</tr>`).join('')}</table>` : '<p class="muted">У журналі ще немає позивних.</p>'}</div>`;
    m.querySelectorAll('[data-aw]').forEach(b => b.onclick = () => { aw = b.dataset.aw; render(); });
  }
  const g = MENU.find(x => x[0] === 'Ефір'); g[1].push(['prop', '🌍', 'Проходження'], ['tst', '🏆', 'Змагання'], ['aw', '🎖', 'Країни й дипломи']); Object.assign(DESC, {prop: 'коли й на чому чути країну', tst: 'календар, журнал, очки', aw: 'зібрані країни, префікси'});
  window.addEventListener('DOMContentLoaded', () => { const p = window.renderMore, F = {prop: ['Проходження', renderProp], tst: ['Змагання', renderTest], aw: ['Країни й дипломи', renderAw]}; window.renderMore = m => { if (F[msub]) { $('#title').textContent = F[msub][0]; F[msub][1](m); bindMoreTabs(m); } else p(m); }; });
})();
