// ── 8.6: MeshCore — чат, контакти й налаштування плати з прошивкою companion (протокол docs/companion_protocol.md, v1.19)
(function () {
  const $$ = id => document.getElementById(id), droid = k => !!(window.Android && Android[k]), L = localStorage, now = () => Date.now(), TE = new TextEncoder(), TD = new TextDecoder(), J = (k, d) => { try { return JSON.parse(L[k]) || d; } catch (e) { return d; } };
  const hx = u => Array.from(u, x => x.toString(16).padStart(2, '0')).join(''), unhx = s => Uint8Array.from(s.match(/../g) || [], x => parseInt(x, 16)), bytes = t => TE.encode(t).length, u32 = v => [v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255], cstr = u => { const i = u.indexOf(0); return TD.decode(i < 0 ? u : u.subarray(0, i)); }, fix = (t, n) => { const o = new Uint8Array(n); o.set(TE.encode(t).subarray(0, n - 1)); return o; };
  const cut = (t, n) => { let o = ''; for (const c of t) { if (bytes(o + c) > n) break; o += c; } return o; }, all = (m, s, f) => m.querySelectorAll(s).forEach(f), on1 = (i, f) => { const e = $$(i); if (e) e.onclick = f; };
  const PUB = '8b3387e9c5cdea6ac9e5edbaa115cd72';
  let on = false, how = '', note = '', found = {}, me = null, dev = null, C = {}, ch = [], near = {}, bat = 0, ready = false, sub = 'chat', conv = '', msgs = J('mcMsgs', []), buf = new Uint8Array(0), draft = {}, qrOn = '', lastTs = 0;
  const save = () => { try { L.mcMsgs = JSON.stringify(msgs = msgs.slice(-500)); } catch (e) {} };
  const page = () => tab === 'more' && msub === 'mc', redo = () => { if (page()) render(); };

  // ---------- кадри ----------
  /** Bluetooth: сповіщення = кадр. USB: «>» + довжина (2 байти) + кадр. */
  window.mcRx = s => {
    const a = Uint8Array.from(atob(s), c => c.charCodeAt(0)); if (how !== 'USB') return safe(a);
    const n = new Uint8Array(buf.length + a.length); n.set(buf); n.set(a, buf.length); buf = n;
    for (;;) { let i = buf.indexOf(62); if (i < 0) { buf = new Uint8Array(0); return; } if (buf.length < i + 3) { buf = buf.slice(i); return; } const l = buf[i + 1] | buf[i + 2] << 8; if (!l || l > 300) { buf = buf.slice(i + 1); continue; } if (buf.length < i + 3 + l) { buf = buf.slice(i); return; } const f = buf.slice(i + 3, i + 3 + l); buf = buf.slice(i + 3 + l); safe(f); }
  };
  const safe = f => { try { if (f.length) frame(f); } catch (e) { console.log(e); } };
  const raw = u => { const f = how === 'USB' ? [60, u.length & 255, u.length >> 8, ...u] : u; Android.mcSend(btoa(String.fromCharCode(...f))); };
  // одна команда — одна відповідь; наступна йде після відповіді або через 6 секунд
  let q = [], cur = null; const cmd = (a, multi) => new Promise(done => { q.push({a, multi, done, L: []}); next(); });
  function next() { if (cur || !q.length || !on) return; cur = q.shift(); cur.t = setTimeout(() => fin(null), 6000); raw(cur.a); }
  function fin(r) { const c = cur; if (!c) return; clearTimeout(c.t); cur = null; c.done(r); next(); }
  function frame(f) {
    const k = f[0]; if (k >= 0x80) return push(k, f); if (!cur) return;
    if (k === 2) return; if (k === 3 && cur.multi) { cur.L.push(f); clearTimeout(cur.t); cur.t = setTimeout(() => fin(null), 6000); return; } fin(k === 4 && cur.multi ? {k, L: cur.L} : {k, f});
  }
  const okc = r => !!r && r.k !== 1, i32 = (f, o) => new DataView(f.buffer, f.byteOffset).getInt32(o, true), ui = (f, o) => new DataView(f.buffer, f.byteOffset).getUint32(o, true);
  const contact = f => { const pk = hx(f.subarray(1, 33)), id = pk.slice(0, 12); return {id, pk, type: f[33], flags: f[34], hops: f[35] === 255 ? -1 : f[35] & 63, name: cstr(f.subarray(100, 132)), adv: ui(f, 132) * 1000}; };
  function push(k, f) {
    if (k === 0x83) return void sync(); if (k === 0x82) { const a = ui(f, 1), m = msgs.find(x => x.acks && x.acks.includes(a)); if (m) { m.st = 'ok'; m.rtt = ui(f, 5); clearTimeout(tm[m.id]); save(); redo2(); } return; }
    if (k === 0x80 || k === 0x81) { const pk = f.slice(1, 33); if (C[hx(pk).slice(0, 12)]) C[hx(pk).slice(0, 12)].seen = now(); cmd([30, ...pk]).then(r => { if (r && r.k === 3) { const c = contact(r.f); C[c.id] = {...c, seen: now()}; if (sub === 'con') redo2(); } }); return; }
    if (k === 0x8A) { const c = contact(f); near[c.id] = {...c, f: hx(f)}; if (sub === 'con') redo2(); }
  }

  // ---------- з'єднання ----------
  window.mcFound = (a, n, r) => { found[a] = [n, r]; if (page() && sub === 'set') redo(); };
  window.mcState = (s, t) => { if (s === 1) { how = t; on = true; note = ''; buf = new Uint8Array(0); found = {}; hello(); } else { if (s === 0) off(); note = t; } redo(); };
  let anon = null;
  function off() { on = ready = false; me = dev = null; anon = null; C = {}; ch = []; near = {}; q.forEach(x => x.done(null)); q = []; if (cur) { clearTimeout(cur.t); const c = cur; cur = null; c.done(null); } for (const k in tm) clearTimeout(tm[k]); msgs.forEach(m => { if (m.mine && m.st === 'q') m.st = 'no'; }); }
  function parseMe(f) { const v = new DataView(f.buffer, f.byteOffset); me = {tx: f[2], max: f[3], pk: hx(f.subarray(4, 36)), lat: i32(f, 36), lon: i32(f, 40), acks: f[44], loc: f[45], tele: f[46], man: f[47], freq: v.getUint32(48, true) / 1000, bw: v.getUint32(52, true) / 1000, sf: f[56], cr: f[57], name: TD.decode(f.subarray(58))}; }
  const start = async () => { const r = await cmd([1, 0, 0, 0, 0, 0, 0, 0, ...TE.encode('Repeaters')]); if (!r || r.k !== 5) return false; parseMe(r.f); return true; };
  async function hello() {
    const d = await cmd([22, 3]); if (!on) return; if (!d || d.k !== 13) { note = '⚠ Плата не відповідає. Потрібна прошивка MeshCore companion: ble для Bluetooth, usb для кабелю. Версії repeater і room-server телефон не обслуговують.'; Android.mcStop(); return redo(); }
    const f = d.f; dev = {v: f[1], maxCh: f[3] || 8, pin: f.length > 7 ? ui(f, 4) : 0, model: f.length > 59 ? cstr(f.subarray(20, 60)) : '', ver: f.length > 79 ? cstr(f.subarray(60, 80)) : ''};
    if (!await start()) { note = '⚠ Плата не віддала своїх даних. Підключіться ще раз.'; Android.mcStop(); return redo(); } await autoHide(); if (!on) return; const pv = await cmd([0x70]); anon = pv && pv.k === 0x70 ? !!pv.f[1] : null; redo(); await cmd([6, ...u32(Math.floor(now() / 1000))]);
    await contacts(); await channels(); if (!on) return; ready = true; const b = await cmd([20]); if (b && b.k === 12) bat = b.f[1] | b.f[2] << 8; redo(); sync();
  }
  async function contacts() { const r = await cmd([4], true); if (!okc(r) || !r.L) return; const o = C; C = {}; r.L.forEach(f => { const c = contact(f); C[c.id] = {...c, seen: (o[c.id] || {}).seen}; }); }
  /** Закритий канал: свій випадковий ключ. Public, нульовий ключ і #назва відомі всім. */
  async function closed(name, sec) { if (sec === PUB || /^0+$/.test(sec)) return false; for (const n of [name, '#' + name.replace(/^#/, ''), name.toLowerCase(), '#' + name.replace(/^#/, '').toLowerCase()]) if (hx(new Uint8Array(await crypto.subtle.digest('SHA-256', TE.encode(n)))).slice(0, 32) === sec) return false; return true; }
  async function channels() { const l = []; for (let i = 0; i < dev.maxCh && on; i++) { const r = await cmd([31, i]); if (!r || r.k !== 18) { if (r && r.k === 1) break; continue; } const name = cstr(r.f.subarray(2, 34)), sec = hx(r.f.subarray(34, 50)); if (name || !/^0+$/.test(sec)) l.push({i, name, sec, ok: await closed(name, sec)}); } if (on) ch = l; }
  let syncing = false, more = false; async function sync() {
    if (syncing) { more = true; return; } if (!ready) return; syncing = true; do { more = false; for (let n = 0; n < 300 && on; n++) { const r = await cmd([10]); if (!r || r.k === 10 || r.k === 1) break; incoming(r.k, r.f); } } while (more && on); syncing = false;
  }
  function incoming(k, f) {
    const v3 = k === 16 || k === 17, o = v3 ? 4 : 1, snr = v3 ? (f[1] << 24 >> 24) / 4 : null; let m;
    if (k === 7 || k === 16) { const id = hx(f.subarray(o, o + 6)), ty = f[o + 7]; if (ty !== 0 && ty !== 2) return; const ts = ui(f, o + 8), t = TD.decode(f.subarray(o + 12 + (ty === 2 ? 4 : 0))); m = {k: 'd' + id, txt: t, ts, snr, hop: f[o + 6]}; }
    else if (k === 8 || k === 17) { const i = f[o], c = ch.find(x => x.i === i); if (!c || !c.ok || f[o + 2]) return; const t = TD.decode(f.subarray(o + 7)), p = t.indexOf(': '); m = {k: 'c' + c.sec.slice(0, 12), who: p > 0 ? t.slice(0, p) : '', txt: p > 0 ? t.slice(p + 2) : t, ts: ui(f, o + 3), snr, hop: f[o + 1]}; } else return;
    if (msgs.some(x => !x.mine && x.k === m.k && x.ts === m.ts && x.txt === m.txt && x.who === m.who)) return; m.t = Math.abs(m.ts * 1000 - now()) < 6048e5 ? Math.min(m.ts * 1000, now()) : now(); if (!(page() && conv === m.k && !document.hidden)) m.u = 1; m.id = rid(); msgs.push(m); save();
    if (navigator.vibrate) navigator.vibrate(80); if (document.hidden && droid('meshNote')) Android.meshNote('🔵 ' + (m.who || title(m.k)), m.txt); redo2();
  }
  const rid = () => now().toString(36) + Math.random().toString(36).slice(2, 7), title = k => k[0] === 'c' ? (ch.find(c => c.sec.startsWith(k.slice(1))) || J('mcNames', {})[k] && {name: J('mcNames', {})[k]} || {name: 'Група'}).name : (C[k.slice(1)] || {name: J('mcNames', {})[k] || k.slice(1)}).name;
  const keep = k => { const n = J('mcNames', {}), t = title(k); if (n[k] !== t) { n[k] = t; L.mcNames = JSON.stringify(n); } };

  // ---------- приватність ----------
  function audit() { if (!ready) return null; const o = []; if (me.loc) o.push('плата додає своє місце до оголошень'); if (me.lat || me.lon) o.push('на платі збережено координати'); if (me.tele) o.push('плата віддає телеметрію, зокрема місце, на запит'); const op = ch.filter(c => !c.ok); if (op.length) o.push('відкриті канали: ' + op.map(c => c.name || '№ ' + c.i).join(', ') + ' — їх читає будь-хто'); return o; }
  /** Місце й телеметрія: назовні нічого. Каналів не чіпає. */
  async function hide() { let good = true; if (me.lat || me.lon) good = okc(await cmd([14, ...u32(0), ...u32(0)])); return okc(await cmd([38, me.man, 0, 0, me.acks])) && good; }
  /** Сам при кожному підключенні, без запитань. */
  async function autoHide() { if (!(me.loc || me.lat || me.lon || me.tele)) return; const good = await hide(); if (!on) return; await start(); if (on && window.meshX && meshX.tell) meshX.tell(good && !(me.loc || me.lat || me.lon || me.tele) ? '🔒 Готово: плата не передає місця й телеметрії.' : '⚠ Плата не прийняла заборону місця. Натисніть «🔒 Увімкнути приватність».'); }
  async function fixPriv(ask = true) {
    const a = audit(); if (!a || !a.length) return true; if (ask && !confirm('Буде записано на плату:\n• місце не передається, збережені координати стерто\n• телеметрію закрито\n• відкриті канали видалено\n\nПродовжити?')) return false; let bad = false;
    bad = !await hide(); for (const c of ch.filter(x => !x.ok)) bad = !okc(await cmd([32, c.i, ...new Uint8Array(48)])) || bad;
    await start(); await channels(); redo(); if (bad || (audit() || [1]).length) { alert('Записалося не все. Спробуйте ще раз.'); return false; } return true;
  }
  /** Перемикач є лише в нашій мультипрошивці: плата себе не оголошує й на чужі запити не відповідає. */
  const anonBox = () => anon == null ? '' : `<div class="box" style="margin:10px 0;border:1px solid ${anon ? '#5FD3B4' : '#F2A65A'}"><label style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="mcan" style="width:22px;height:22px;flex:0 0 auto" ${anon ? 'checked' : ''}> <b>🥷 Найбільша приватність</b></label><div class="muted" style="margin-top:6px">${anon ? 'Плата не оголошує себе, не відповідає на чужі запити й не ретранслює. Знайомтеся через QR.' : 'Знято: інші можуть побачити назву плати, коли ви «показуєтеся». Місце застосунок однаково закриває.'}</div></div>`;
  const setAnon = async v => { if (!v && !confirm('Зняти найбільшу приватність?\n\nПлата зможе оголошувати свою назву сусідам і відповідати на запити. Повернути можна тут само.')) return redo(); const r = await cmd([0x70, v ? 1 : 0]); if (r && r.k === 0x70 && !!r.f[1] === v) anon = v; else alert('Плата не прийняла зміну. Спробуйте ще раз.'); redo(); };
  const guard = () => { const a = audit(); if (a === null) return alert('Зачекайте: ще читаю налаштування плати.'), false; if (a.length) return alert('Плата ще не приватна:\n• ' + a.join('\n• ') + '\n\nНатисніть «🔒 Увімкнути приватність».'), false; return true; };

  // ---------- надсилання ----------
  const tm = {}, LIM = 150;
  function split(t, lim) { if (bytes(t) <= lim) return [t]; const o = []; let c = ''; for (const w of t.split(/(\s+)/)) { if (bytes(c + w) <= lim - 8) { c += w; continue; } if (c.trim()) o.push(c.trim()); c = ''; for (const x of w) { if (bytes(c + x) > lim - 8) { o.push(c); c = ''; } c += x; } } if (c.trim()) o.push(c.trim()); return o.map((x, i) => `${x} (${i + 1}/${o.length})`); }
  const stamp = () => lastTs = Math.max(Math.floor(now() / 1000), lastTs + 1);
  function send(k, text) {
    if (!on || !ready) { alert('Спершу підключіть плату. Текст збережено.'); return false; } if (!guard()) return false; const c = k[0] === 'c' && ch.find(x => x.ok && x.sec.startsWith(k.slice(1))); if (k[0] === 'c' && !c || k[0] === 'd' && !C[k.slice(1)]) { alert('На цій платі немає такого ' + (k[0] === 'c' ? 'каналу' : 'контакту') + '.'); return false; }
    const p = split(text, k[0] === 'c' ? LIM - bytes(me.name) - 2 : LIM); if (p.length > 5) { alert('Задовге: скоротіть текст.'); return false; } for (const t of p) { const m = {k, txt: t, mine: 1, t: now(), ts: stamp(), id: rid(), st: 'q', n: 0, acks: []}; msgs.push(m); go(m); } keep(k); save(); return true;
  }
  async function go(m) {
    if (!on) { m.st = 'no'; return redo2(); } if (m.k[0] === 'c') { const c = ch.find(x => x.ok && x.sec.startsWith(m.k.slice(1))), r = c && await cmd([3, 0, c.i, ...u32(m.ts), ...TE.encode(m.txt)]); m.st = okc(r) ? 'tx' : 'no'; save(); return redo2(); }
    const id = m.k.slice(1), c = C[id]; if (!c) { m.st = 'no'; return redo2(); } if (m.n === 2) await cmd([13, ...unhx(c.pk)]); // третя спроба — без збереженого маршруту, через усю мережу
    const r = await cmd([2, 0, m.n, ...u32(m.ts), ...unhx(id), ...TE.encode(m.txt)]); if (m.st === 'ok') return; m.n++; let w = 8000; if (r && r.k === 6) { m.acks.push(ui(r.f, 2)); m.st = 'w'; w = Math.min(60000, Math.max(4000, ui(r.f, 6) * 1.3)); } save(); redo2();
    clearTimeout(tm[m.id]); tm[m.id] = setTimeout(() => { if (m.st === 'ok') return; if (m.n < 3 && on) go(m); else { m.st = 'no'; save(); redo2(); } }, w);
  }
  const ST = m => m.st === 'ok' ? '<b style="color:#5FD3B4">✓✓ доставлено</b>' : m.st === 'tx' ? '✓ передано в групу' : m.st === 'w' ? '🕓 чекаю підтвердження' + (m.n > 1 ? `, спроба ${m.n} з 3` : '') : m.st === 'q' ? '🕓 надсилаю' : '⚠ не доставлено';

  // ---------- посилання й QR ----------
  const chLink = c => `meshcore://channel/add?name=${encodeURIComponent(c.name)}&secret=${c.sec}`, meLink = () => `meshcore://contact/add?name=${encodeURIComponent(me.name)}&public_key=${me.pk}&type=1`;
  const qr = u => { const x = qrcode(0, 'M'); x.addData(u); x.make(); return `<div style="background:#fff;border-radius:12px;padding:10px;margin-top:8px">${x.createSvgTag({cellSize: 4, margin: 8, scalable: true})}</div>`; };
  async function addCh(name, sec) { if (ch.some(c => c.sec === sec)) return alert('Така група вже є'); const u = ch.map(c => c.i); let i = 0; while (u.includes(i)) i++; if (i >= dev.maxCh) return alert('На платі немає місця для ще одного каналу'); const r = await cmd([32, i, ...fix(name, 32), ...unhx(sec)]); if (!okc(r)) return alert('Плата не прийняла канал'); await channels(); redo(); }
  async function link(t) {
    const m = t.trim().match(/^meshcore:\/\/(channel|contact)\/add\?(.+)$/i); if (!m) return alert('Це не посилання MeshCore'); const p = new URLSearchParams(m[2]), name = cut(p.get('name') || '', 31); if (!name) return alert('У посиланні немає назви');
    if (/channel/i.test(m[1])) { const s = (p.get('secret') || '').toLowerCase(); if (!/^[0-9a-f]{32}$/.test(s)) return alert('У посиланні немає правильного ключа'); if (!await closed(name, s)) return alert('Це відкритий канал, його ключ знають усі. Тут чат тільки закритий.'); return addCh(name, s); }
    const pk = (p.get('public_key') || '').toLowerCase(), ty = +p.get('type') || 1; if (!/^[0-9a-f]{64}$/.test(pk)) return alert('У посиланні немає правильного ключа'); if (pk === me.pk) return alert('Це ваша власна плата'); await addC(unhx(pk), ty, name);
  }
  async function addC(pk, ty, name) { const r = await cmd([9, ...pk, ty, 0, 255, ...new Uint8Array(64), ...fix(name, 32), ...u32(0), ...u32(0), ...u32(0)]); if (!okc(r)) return alert(r && r.f[1] === 3 ? 'На платі закінчилося місце для контактів' : 'Плата не прийняла контакт'); await contacts(); delete near[hx(pk).slice(0, 12)]; redo(); }

  // ---------- сторінка ----------
  const hm = t => new Date(t).toLocaleString('uk-UA', new Date(t).toDateString() === new Date().toDateString() ? {hour: '2-digit', minute: '2-digit'} : {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}), KD = {1: '👤', 2: '📡', 3: '🚪', 4: '🌡'}, KN = {1: '', 2: 'ретранслятор', 3: 'кімната', 4: 'датчик'}, unread = k => msgs.filter(m => m.u && (!k || m.k === k)).length;
  const PR = [['Україна 433 МГц', 433.65, 250, 11, 5, 10], ['Україна 868 МГц', 868.3, 250, 11, 5, 14]];
  const redo2 = () => { if (!page()) return; if (conv && $$('mctx')) { const l = $$('mcls'), b = l.scrollHeight - l.scrollTop - l.clientHeight < 80; bubbles(); if (b) l.scrollTop = 1e7; return; } if (sub !== 'set') render(); };
  function bubbles() { const l = $$('mcls'), M = msgs.filter(m => m.k === conv).slice(-150); if (!document.hidden) { let c = 0; M.forEach(m => { if (m.u) { delete m.u; c = 1; } }); if (c) save(); } l.innerHTML = M.map(m => `<div class="mbb ${m.mine ? 'i' : ''}" data-mm="${m.id}">${m.who ? `<b style="font-size:13px;color:#5FD3B4">${esc(m.who)}</b><br>` : ''}${esc(m.txt)}<span class="m">${hm(m.t)}${m.mine ? ' · ' + ST(m) : m.snr != null ? ` · ${m.snr.toFixed(0)} дБ` : ''}</span></div>`).join('') || '<p class="muted" style="text-align:center;margin:auto">Повідомлень ще немає</p>'; all(l, '[data-mm]', b => b.onclick = () => { const m = msgs.find(x => x.id === b.dataset.mm); if (!m || !m.mine || m.st !== 'no') return; if (!on || !ready || !guard() || !confirm('Надіслати ще раз?')) return; m.n = 0; m.st = 'q'; m.acks = []; m.ts = stamp(); go(m); redo2(); }); }
  function conv1(m) {
    m.innerHTML = `<div class="mcv"><div class="mhd"><button id="mcb" aria-label="Назад">‹</button><div style="flex:1;min-width:0"><b>${conv[0] === 'c' ? '👥' : '👤'} ${esc(title(conv))}</b><div class="muted" style="font-size:12px">${conv[0] === 'c' ? 'закрита група MeshCore' : 'особисто, зашифровано'}${on ? '' : ' · плату не підключено'}</div></div></div><div class="mls" id="mcls"></div><div class="min"><textarea id="mctx" rows="1" placeholder="Повідомлення"></textarea><button class="pri" id="mcgo" aria-label="Надіслати">➤</button></div></div>`;
    bubbles(); $$('mcls').scrollTop = 1e7; const t = $$('mctx'); t.value = draft[conv] || ''; t.oninput = () => { draft[conv] = t.value; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }; $$('mcb').onclick = () => { conv = ''; render(); }; $$('mcgo').onclick = () => { const v = t.value.trim(); if (v && send(conv, v)) { t.value = draft[conv] = ''; t.style.height = 'auto'; bubbles(); $$('mcls').scrollTop = 1e7; } };
  }
  const banner = () => { const a = audit(); return a === null ? '' : a.length ? `<div class="box" style="margin:10px 0;border:1px solid #F2A65A"><b>⚠ Плата не приватна</b><ul style="margin:6px 0;padding-left:20px">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul><button class="btn pri" id="mcpv">🔒 Увімкнути приватність</button></div>` : '<p class="muted">🔒 Приватно: канали закриті, місце не передається</p>'; };
  function draw(m) {
    $('#title').textContent = 'MeshCore'; if (conv && sub === 'chat') return conv1(m); const un = unread();
    let h = moreTabs() + `<div class="chips">${[['chat', '💬 Чати' + (un ? ` (${un})` : '')], ['con', '👤 Контакти'], ['set', '⚙️ Плата']].map(([k, n]) => `<button class="chip ${k === sub ? 'on' : ''}" data-mcs="${k}">${n}</button>`).join('')}</div><div class="form" style="padding-top:0">`;
    if (note) h += `<div class="box" style="margin:10px 0">${esc(note)}</div>`; if (!on && sub !== 'set') h += '<div class="box" style="margin:10px 0"><b>Плату не підключено</b><button class="btn pri" id="mcc" style="margin-top:8px">🔌 Підключити</button></div>'; if (on && !ready) h += '<div class="box" style="margin:10px 0">🟡 Читаю дані з плати…</div>'; h += banner(); if (sub !== 'chat') h += anonBox();
    if (sub === 'chat') {
      const K = {}; ch.filter(c => c.ok).forEach(c => K['c' + c.sec.slice(0, 12)] = 0); msgs.forEach(x => K[x.k] = Math.max(K[x.k] || 0, x.t)); const l = Object.entries(K).sort((a, b) => b[1] - a[1]);
      h += l.map(([k]) => { const x = msgs.filter(y => y.k === k).pop(), n = unread(k); return `<button class="freq" data-mck="${esc(k)}" style="width:100%;margin-top:6px;text-align:left;border:0;color:inherit;font:inherit;display:block"><b>${k[0] === 'c' ? '👥' : '👤'} ${esc(title(k))}</b>${n ? `<span class="mbd">${n}</span>` : ''}<div class="muted" style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${x ? (x.mine ? 'Я: ' : x.who ? esc(x.who) + ': ' : '') + esc(x.txt) + ' · ' + hm(x.t) : 'Повідомлень ще немає'}</div></button>`; }).join('') || (ready ? '<p class="muted">Чатів ще немає. Створіть закриту групу або виберіть людину в «Контактах».</p>' : '');
      if (ready) h += '<button class="btn" id="mcng" style="margin-top:12px">➕ Нова закрита група</button>';
    } else if (sub === 'con') {
      if (ready) h += `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0"><button class="btn" id="mca0">👋 Показатися поруч</button><button class="btn" id="mca1">📣 Показатися далі</button></div><p class="muted">Щоб писати одне одному, обидві плати мають знати одна одну. Натисніть кнопку на обох або обміняйтеся QR. Усі поруч побачать назву плати, але не місце.</p><button class="btn" id="mcme">📱 Мій QR</button>${qrOn === 'me' ? qr(meLink()) : ''}
        ${Object.values(near).map(c => `<div class="freq" style="margin-top:6px;border:1px solid #5FD3B4"><div><b>${KD[c.type] || '❔'} ${esc(c.name)}</b><div class="muted" style="font-size:13px">новий поруч</div></div><button class="chip on" data-ma="${c.id}">Додати</button></div>`).join('')}
        ${Object.values(C).sort((a, b) => (a.type - b.type) || (b.seen || b.adv) - (a.seen || a.adv)).map(c => `<div class="freq" style="margin-top:6px;flex-wrap:wrap;gap:6px"><div><b>${KD[c.type] || '❔'} ${esc(c.name)}</b><div class="muted" style="font-size:13px">${[KN[c.type], c.seen || c.adv ? 'чули ' + hm(c.seen || c.adv) : '', c.hops < 0 ? 'маршрут ще невідомий' : c.hops ? 'ретрансляторів: ' + c.hops : 'напряму'].filter(Boolean).join(' · ')}</div></div><div style="display:flex;gap:6px">${c.type === 1 ? `<button class="chip on" data-mw="${c.id}">💬 Написати</button>` : ''}<button class="chip" data-md="${c.id}" aria-label="Видалити">✕</button></div></div>`).join('') || '<p class="muted">Контактів ще немає.</p>'}
        <h3>Додати за посиланням</h3><input id="mcl" autocapitalize="off" placeholder="meshcore://contact/add?…"><button class="btn" id="mclg" style="margin-top:8px">📥 Додати</button><p class="muted">Відскануйте QR камерою телефона, скопіюйте посилання й вставте сюди. Так само додаються групи.</p>`;
    } else if (on && me) {
      h += `<div class="box" style="margin:10px 0"><b>🟢 ${esc(me.name)}</b><div class="muted">${esc(dev.model)} · MeshCore ${esc(dev.ver)} · ${esc(how)}${bat ? ' · ' + (bat / 1000).toFixed(2) + ' В' : ''}</div><button class="btn" id="mcx" style="margin-top:8px">⏹ Відключити</button></div>
      ${ready ? `<h3>Закриті групи</h3>${ch.filter(c => c.ok).map(c => `<div class="freq" style="margin-top:6px"><b>👥 ${esc(c.name)}</b><div style="display:flex;gap:6px"><button class="chip" data-mq="${c.i}">QR</button><button class="chip" data-mz="${c.i}" aria-label="Видалити">✕</button></div></div>${qrOn === c.sec ? qr(chLink(c)) + '<p class="muted">Хто має цей QR, той читає групу.</p>' : ''}`).join('') || '<p class="muted">Ще немає.</p>'}<button class="btn" id="mcng" style="margin-top:8px">➕ Нова закрита група</button>
      <h3>Назва</h3><input id="mcn" value="${esc(me.name)}" maxlength="31"><button class="btn" id="mcns" style="margin-top:8px">💾 Записати назву</button>
      <h3>Радіо</h3><p class="muted">В усіх плат і ретрансляторів групи ці числа мають бути однакові. Дозволені межі частот і потужності перевірте за правилами для вашого діапазону.</p><div class="chips" style="padding:0">${PR.map((p, i) => `<button class="chip" data-mp="${i}">${p[0]}</button>`).join('')}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label>Частота, МГц</label><input id="mrf" inputmode="decimal" value="${+me.freq.toFixed(3)}"></div><div><label>Смуга, кГц</label><select id="mrb">${[...new Set([7.8, 10.4, 15.6, 20.8, 31.25, 41.7, 62.5, 125, 250, 500, me.bw])].sort((a, b) => a - b).map(b => `<option ${Math.abs(b - me.bw) < .01 ? 'selected' : ''}>${b}</option>`).join('')}</select></div><div><label>SF</label><select id="mrs">${[5, 6, 7, 8, 9, 10, 11, 12].map(x => `<option ${x === me.sf ? 'selected' : ''}>${x}</option>`).join('')}</select></div><div><label>CR</label><select id="mrc">${[5, 6, 7, 8].map(x => `<option ${x === me.cr ? 'selected' : ''}>${x}</option>`).join('')}</select></div><div><label>Потужність, дБм</label><input id="mrp" type="number" min="0" max="${me.max}" value="${me.tx << 24 >> 24}"></div></div><button class="btn" id="mrw" style="margin-top:8px">💾 Записати радіо</button>` : ''}`;
    } else h += `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0"><button class="btn pri" id="mcbt">📶 Bluetooth</button><button class="btn" id="mcus">🔌 Кабель</button></div>${Object.entries(found).map(([a, [n, r]]) => `<button class="freq" data-mf0="${esc(a)}" style="width:100%;margin-top:6px;border:0;color:inherit;font:inherit"><b>${esc(n || a)}</b><span class="muted">${r} дБм</span></button>`).join('')}<div class="box" style="margin:10px 0"><b>Що потрібно</b><p class="muted">Плата з прошивкою MeshCore версії <b>companion</b>: «ble» для Bluetooth, «usb» для кабелю. Її можна записати звідси.</p><button class="btn" id="mcfw">⚡ Прошивки MeshCore</button><p class="muted">MeshCore і Meshtastic — різні мережі. Плата працює лише в одній.</p></div><p class="muted">Плата сама приймає повідомлення й тримає їх, доки телефон не підключено.</p>`;
    m.innerHTML = h + '</div>'; bindMoreTabs(m); bind(m);
  }
  function bind(m) {
    const need = () => { if (!droid('mcSend')) { alert('Працює лише в застосунку на телефоні'); return false; } note = ''; return true; };
    all(m, '[data-mcs]', b => b.onclick = () => { sub = b.dataset.mcs; qrOn = ''; render(); }); on1('mcc', () => { sub = 'set'; render(); }); on1('mcpv', () => fixPriv()); all(m, '[data-mck]', b => b.onclick = () => { conv = b.dataset.mck; render(); });
    on1('mcbt', () => { if (need()) { found = {}; Android.mcScan(); } }); on1('mcus', () => { if (need()) { rlog = []; Android.mcUsb(); } }); all(m, '[data-mf0]', b => b.onclick = () => need() && Android.mcBle(b.dataset.mf0)); on1('mcx', () => Android.mcStop()); on1('mcfw', () => __lora.go('mc'));
    on1('mcng', async () => { if (!ready) return; const n = cut((prompt('Назва групи', 'Rodyna') || '').trim(), 31); if (!n) return; await addCh(n, hx(crypto.getRandomValues(new Uint8Array(16)))); const c = ch.find(x => x.name === n && x.ok); if (c) { sub = 'set'; qrOn = c.sec; render(); alert('Групу створено. Покажіть її QR тим, з ким будете спілкуватися.'); } });
    on1('mcan', () => setAnon($$('mcan').checked)); const vis = () => !anon || (alert('Зараз увімкнено «Найбільшу приватність», тому плата не показується. Обміняйтеся QR або зніміть позначку вгорі.'), false);
    on1('mca0', async () => { if (guard() && vis()) alert(okc(await cmd([7, 0])) ? 'Плата назвалася сусідам. Нові контакти з\'являться в списку.' : 'Не вдалося'); }); on1('mca1', async () => { if (guard() && vis()) alert(okc(await cmd([7, 1])) ? 'Оголошення пішло через ретранслятори.' : 'Не вдалося'); }); on1('mcme', () => { qrOn = qrOn === 'me' ? '' : 'me'; render(); }); on1('mclg', () => link($$('mcl').value));
    all(m, '[data-ma]', b => b.onclick = () => { const c = near[b.dataset.ma]; if (c) addC(unhx(c.pk), c.type, c.name); }); all(m, '[data-mw]', b => b.onclick = () => { conv = 'd' + b.dataset.mw; keep(conv); sub = 'chat'; render(); });
    all(m, '[data-md]', b => b.onclick = async () => { const c = C[b.dataset.md]; if (!confirm(`Видалити контакт «${c.name}»?`)) return; if (okc(await cmd([15, ...unhx(c.pk)]))) { delete C[c.id]; redo(); } else alert('Не вдалося'); });
    all(m, '[data-mq]', b => b.onclick = () => { const c = ch.find(x => x.i === +b.dataset.mq); qrOn = qrOn === c.sec ? '' : c.sec; render(); }); all(m, '[data-mz]', b => b.onclick = async () => { const c = ch.find(x => x.i === +b.dataset.mz); if (!confirm(`Видалити групу «${c.name}»? Без QR її ключ не відновити.`)) return; await cmd([32, c.i, ...new Uint8Array(48)]); await channels(); redo(); });
    on1('mcns', async () => { const n = $$('mcn').value.trim(); if (!n || bytes(n) > 31) return alert('Назва: до 31 латинської або 15 українських літер'); if (!okc(await cmd([8, ...TE.encode(n)]))) return alert('Не вдалося'); await start(); redo(); alert('Записано'); });
    all(m, '[data-mp]', b => b.onclick = () => { const p = PR[+b.dataset.mp]; $$('mrf').value = p[1]; $$('mrb').value = p[2]; $$('mrs').value = p[3]; $$('mrc').value = p[4]; $$('mrp').value = Math.min(p[5], me.max); });
    on1('mrw', async () => { const f = parseFloat($$('mrf').value.replace(',', '.')), b = +$$('mrb').value, s = +$$('mrs').value, c = +$$('mrc').value, p = +$$('mrp').value; if (!(f >= 150 && f <= 960)) return alert('Перевірте частоту'); if (!(p >= 0 && p <= me.max)) return alert('Потужність: від 0 до ' + me.max + ' дБм'); const e = b / 2000, ua = f - e >= 433 && f + e <= 434.79 || f - e >= 868 && f + e <= 868.6;
      if (!confirm(`${f} МГц, смуга ${b} кГц, SF${s}, CR${c}, ${p} дБм.${ua ? '' : '\n\n⚠ Це поза звичними для України ділянками 433,05–434,79 і 868,0–868,6 МГц.'}\n\nАнтену на цю частоту прикручено?`)) return; const a = await cmd([12, p]), r = await cmd([11, ...u32(Math.round(f * 1000)), ...u32(Math.round(b * 1000)), s, c]); await start(); redo(); alert(okc(a) && okc(r) ? 'Радіо записано' : 'Плата не прийняла цих значень'); });
  }
  window.__mc = {state: () => ({on, ready, me, dev, C, ch, msgs}), audit, closed, split};
  const g = MENU.find(x => x[1].some(y => y[0] === 'mesh')) || MENU[0], i0 = g[1].findIndex(y => y[0] === 'mesh'); g[1].splice(i0 + 1, 0, ['mc', '🔵', 'MeshCore']); if (typeof DESC === 'object') DESC.mc = 'інша мережа LoRa: закриті групи, контакти, плата';
  window.addEventListener('DOMContentLoaded', () => {
    const pm = window.renderMore; window.renderMore = m => msub === 'mc' ? draw(m) : pm(m); const gb = goBack; goBack = function () { if (page() && conv) { conv = ''; render(); return true; } return gb.apply(this, arguments); };
    document.addEventListener('visibilitychange', () => { if (!document.hidden && page() && conv && $$('mctx')) redo2(); });
  });
  if (typeof CHANGES === 'object') CHANGES['8.6'] = ['🔵 MeshCore прямо в застосунку: закриті групи, особисті повідомлення з доставкою, контакти, QR', '🔒 MeshCore: приватність однією кнопкою, без відкритих каналів і без місця', '⚙️ MeshCore: назва, частота й потужність плати'];
})();
