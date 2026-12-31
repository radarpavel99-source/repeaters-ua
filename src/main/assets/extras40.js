// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── 9.6: телефон і ПК разом: приймач через Wi-Fi і перенесення всього з пристрою на пристрій
(function () {
  const X = window.__sdr.x, droid = n => window.Android && typeof Android[n] === 'function', $$ = id => document.getElementById(id), on1 = (i, f) => { const e = $$(i); if (e) e.onclick = f; }, has = () => droid('lanFind'), here = window.PC ? 'цього комп\'ютера' : 'цього телефона', wfw = window.PC ? ' Якщо Windows спитає про доступ до мережі, дозвольте для приватних мереж.' : '';
  let sh = 0, shT = '', of = 0, ofT = '', code = '', seen = {}, look = false, got = '', from = null;
  const seenL = k => Object.values(seen).filter(x => x.k === k);

  // ---------- приймач для іншого пристрою ----------
  function shD() {
    const b = $$('sdb'); if (!b || !has()) return; let e = $$('lns'); if (!e) { e = document.createElement('div'); e.id = 'lns'; b.after(e); }
    const net = X.on() && /через Wi-Fi/.test(b.textContent), l = seenL('sdr'); if (net) { e.innerHTML = ''; return; }
    e.innerHTML = `<div class="box" style="margin:10px 0"><b>📱💻 Телефон і ПК разом</b>` + (X.on() || sh ? `<div class="muted" style="margin:4px 0 8px">${sh ? esc(shT) : 'Приймач лишається тут біля доброї антени, а слухати можна на іншому пристрої в тій самій мережі Wi-Fi.'}</div><button class="btn" id="lnsb">${sh ? '⏹ Не віддавати' : '📤 Віддати приймач іншому пристрою'}</button>${sh ? `<p class="muted" style="margin:8px 0 0">На іншому пристрої: SDR → «Знайти приймач у мережі». Програму тут не закривайте.${wfw} Поки приймач віддано, ним може скористатися будь-хто у вашій мережі.</p>` : ''}`
      : `<div class="muted" style="margin:4px 0 8px">Приймач в іншому пристрої? Там натисніть «Віддати приймач», а тут — кнопку нижче.</div><button class="btn" id="lnsf">${look ? '⏳ Шукаю…' : '🔎 Знайти приймач у мережі'}</button>${l.map((x, i) => `<button class="btn pri" style="margin-top:8px" data-lns="${i}">📡 ${esc(x.n)} · ${esc(x.h)}</button>`).join('')}`) + '</div>';
    on1('lnsb', () => { if (sh) { sh = 0; Android.lanShare(false); shD(); } else Android.lanShare(true); }); on1('lnsf', () => { seen = {}; look = true; Android.lanFind(); shD(); }); e.querySelectorAll('[data-lns]').forEach(q => q.onclick = () => { const x = l[+q.dataset.lns]; Android.sdrNet(x.h, x.p); });
  }

  // ---------- перенесення всього ----------
  const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', norm = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  function cpD() {
    const a = $$('fbexp'); if (!a || !has() || !window.__enc) return; let e = $$('lnc'); if (!e) { e = document.createElement('div'); e.id = 'lnc'; a.parentElement.after(e); } if (e.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return; const l = seenL('data');
    e.innerHTML = `<div class="box" style="margin:14px 0 0;background:#0E1417"><b>📱💻 Перенести на інший пристрій</b><p class="muted">Напряму через домашній Wi-Fi, без інтернету. Переходить усе: канали, пам'ять ATS Mini, налаштування й ключі плат, чати, журнал. Дані зашифровано кодом.</p>${of === 1 ? `<div class="muted">Код для іншого пристрою</div><div class="mono" style="font-size:28px;letter-spacing:2px;margin:4px 0 8px">${code.slice(0, 5)}-${code.slice(5)}</div><p class="muted">На ньому відкрийте Налаштування → «Тема й резервна копія» й натисніть «Отримати». Чекаю 5 хвилин. Адреса ${here}: ${esc(ofT)}.${wfw}</p><button class="btn" id="lnx">Скасувати</button>` : `${of ? `<p>${of === 3 ? '✅ ' : ''}${esc(ofT)}</p>` : ''}<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn" id="lno">📤 Передати</button><button class="btn" id="lnf">${look ? '⏳ Шукаю…' : '📥 Отримати'}</button></div>${got ? `<p>${esc(got)}</p>` : ''}${l.map((x, i) => `<button class="btn pri" style="margin-top:8px" data-lnc="${i}">📥 ${esc(x.n)} · ${esc(x.h)}</button>`).join('')}`}</div>`;
    on1('lnx', () => { Android.lanStop(); of = 0; code = ''; cpD(); }); on1('lnf', () => { seen = {}; got = ''; look = true; Android.lanFind(); cpD(); });
    on1('lno', async () => { const b = $$('lno'); b.disabled = true; b.textContent = 'Шифрую…'; try { code = [...crypto.getRandomValues(new Uint8Array(10))].map(x => AB[x & 31]).join(''); Android.lanOffer(await window.__enc.enc(await __bk.pack(false), code)); } catch (x) { code = ''; alert('Не вдалося: ' + x.message); cpD(); } });
    e.querySelectorAll('[data-lnc]').forEach(q => q.onclick = () => { from = l[+q.dataset.lnc]; got = 'Отримую…'; cpD(); Android.lanGet(from.h, from.p); });
  }
  const upd = () => { shD(); cpD(); };
  window.lanFound = (k, h, p, n) => { const id = k + h; if (seen[id] && seen[id].p === p) return; seen[id] = {k, h, p, n}; upd(); };
  window.lanState = (k, s, m) => {
    if (k === 'find') { look = false; if (!Object.keys(seen).length) got = 'Нікого не знайдено. Обидва пристрої мають бути в одній мережі Wi-Fi, а на іншому вже має бути натиснуто «Передати» або «Віддати приймач».'; }
    if (k === 'sdr') { sh = s; shT = m; if (s === 2 && X.job()) X.stopJ(); if (!s && m) alert(m); } if (k === 'data') { of = s === 0 ? 2 : s === 2 ? 3 : 1; ofT = m; } if (k === 'get') got = m; upd();
  };
  window.lanData = async t => { const j = window.__enc.isEnc(t); got = ''; if (!j) { got = 'Дивна відповідь від пристрою.'; return cpD(); } for (;;) { const c = prompt('Код з іншого пристрою:'); if (c === null) return cpD(); try { const s = await window.__enc.dec(j, norm(c)); cpD(); return __bk.unpack(s); } catch (e) { alert('Код не підходить'); } } };
  const need0 = X.need; X.need = () => sh === 2 ? (alert('Приймачем зараз користується інший пристрій. Натисніть «Не віддавати» на вкладці «Приймач».'), false) : need0();
  window.addEventListener('DOMContentLoaded', () => { const p = window.renderMore; window.renderMore = m => { p(m); if (msub === 'sdr') { if (X.at('rx')) shD(); } else setTimeout(cpD, 0); }; const s0 = window.sdrState; window.sdrState = (s, t) => { s0(s, t); if (msub === 'sdr' && X.at('rx')) shD(); }; });
  if (typeof CHANGES === 'object') CHANGES['9.6'] = ['📡 Приймач у ПК біля антени, а слухати в телефоні через Wi-Fi (або навпаки): SDR → «Приймач»', '📱💻 Перенести всі канали, налаштування й чати з телефона на ПК і назад без інтернету: там, де резервна копія', '📟 Пошук цифрових рацій більше не пропускає DMR із короткими імпульсами', '🔵 На ПК запрацював Bluetooth для Meshtastic, MeshCore та ATS Mini'];
})();
