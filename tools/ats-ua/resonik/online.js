// © 2026 PavelRadar. Онлайн-радіо й телебачення: одна сторінка для застосунку й для приймача ATS Mini.
// Списки: Radio Browser (радіо) та iptv-org (ТБ). Звук і відео грає цей телефон або комп'ютер.
window.onlineMount = function (box) {
  if (box.__onl) return; box.__onl = 1;
  const L = localStorage, E = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const J = (k, d) => { try { return JSON.parse(L[k]) || d; } catch (e) { return d; } };
  const RB = ['https://de1.api.radio-browser.info', 'https://de2.api.radio-browser.info', 'https://fi1.api.radio-browser.info', 'https://all.api.radio-browser.info'];
  const LAND = {UA: 'Україна', PL: 'Польща', DE: 'Німеччина', GB: 'Велика Британія', US: 'США', FR: 'Франція', IT: 'Італія', ES: 'Іспанія', CZ: 'Чехія', RO: 'Румунія', LT: 'Литва', LV: 'Латвія', EE: 'Естонія', CA: 'Канада', '': 'Усі країни'};
  // Платні кіно- та пізнавальні канали не показуємо: у відкритих списках вони зазвичай без дозволу власника
  const PAID = /viasat|histor|hollywood|geographic|megogo|kino|кино|film|planet|hbo|discovery|animal|eurosport|sky |canal\+|setanta|1\+1 int|plusplus|рыбалк|rybalka|dacha|запорожье/i;
  let kind = L.onlKind || 'r', land = L.onlLand === undefined ? 'UA' : L.onlLand, q = '', list = [], fav = J('onlFav', []), cur = null, el = null, hls = null, tm = 0, seq = 0;
  box.innerHTML = `<style>
.onl{max-width:768px;margin:0 auto;padding:0 8px;font:15px/1.4 system-ui,sans-serif}.onl button,.onl select,.onl input{font:inherit;color:inherit;background:#0F2F3C;border:1px solid #1D4A5C;border-radius:10px;padding:10px 12px;min-height:44px;width:auto;box-sizing:border-box;margin:0}
.onl .r{display:flex;gap:8px;margin:8px 0}.onl .r>*{flex:1 1 0;min-width:0;width:auto;white-space:nowrap}.onl .on{background:#108AB1;color:#fff}.onl .ost{display:flex;gap:8px;align-items:center;border-top:1px solid #1D4A5C}.onl .ost>button{flex:none;margin:0;width:auto;border:0;background:none;text-align:left}.onl .ost .n{flex:1 1 0;display:block;min-width:0;overflow:hidden;text-overflow:ellipsis}
.onl .ost small{display:block;opacity:.65}.onl .opl{position:sticky;top:0;z-index:5;background:#09202A;border:1px solid #1D4A5C;border-radius:12px;padding:10px;margin:8px 0}.onl video{width:100%;max-height:70vh;background:#000;border-radius:8px;display:block}.onl .full{position:fixed;inset:0;z-index:99999;border:0;border-radius:0;display:flex;flex-direction:column;background:#000;margin:0}.onl .full video{flex:1;min-height:0;max-height:none}
.onl .live .n b{color:#06D7A0}</style><div class="onl" data-noua><div class="r"><button data-k="r">📻 Радіо</button><button data-k="t">📺 ТБ</button><button data-k="f">⭐ Обране</button></div>
<div class="r" data-s><input data-q placeholder="Пошук за назвою" autocomplete="off"><select data-l>${Object.keys(LAND).map(k => `<option value="${k}">${LAND[k]}</option>`).join('')}</select></div>
<div class="opl" hidden><div data-v></div><div style="display:flex;gap:8px;align-items:center"><div style="flex:1;min-width:0"><b data-t></b><div data-m style="font-size:13px;opacity:.75"></div></div><button data-full hidden>⛶</button><button data-pp>⏸</button><button data-x>✕</button></div><input type="range" data-vol min="0" max="100" style="width:100%;min-height:32px;padding:0" aria-label="Гучність"></div>
<div data-list></div><p style="font-size:13px;opacity:.65">Грає цей пристрій, через інтернет. Списки ведуть спільноти Radio Browser та iptv-org, тож деякі станції можуть мовчати або бути закриті за межами своєї країни. Своє посилання теж можна додати: <button data-own style="min-height:32px;padding:4px 10px">➕ Додати посилання</button></p></div>`;
  const $ = s => box.querySelector(s), pl = $('.opl'), say = t => { $('[data-m]').textContent = t; };
  const isFav = u => fav.some(f => f.u === u), save = () => { L.onlFav = JSON.stringify(fav); };
  const get = async (u, ms) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 12000); try { const r = await fetch(u, {signal: c.signal}); if (!r.ok) throw Error(r.status); return r; } finally { clearTimeout(t); } };
  function draw(msg) {
    box.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('on', b.dataset.k === kind)); $('[data-s]').style.display = kind === 'f' ? 'none' : ''; $('[data-l]').value = land;
    const l = kind === 'f' ? fav : kind === 't' ? list.filter(s => !q || s.n.toLowerCase().includes(q.toLowerCase())) : list; box.__l = l;
    $('[data-list]').innerHTML = msg ? `<p>${E(msg)}</p>` : l.length ? l.slice(0, 300).map((s, i) => `<div class="ost${cur && cur.u === s.u ? ' live' : ''}"><button class="n" data-p="${i}"><b>${s.t ? '📺' : '📻'} ${E(s.n)}</b><small>${E(s.d || '')}</small></button><button data-fv="${i}" aria-label="Обране">${isFav(s.u) ? '⭐' : '☆'}</button></div>`).join('') : `<p>${kind === 'f' ? 'Тут будуть станції, позначені зірочкою.' : 'Нічого не знайдено.'}</p>`;
  }
  function parse(t) {
    const o = [], seen = {}; let n = null;
    for (const l of t.split(/\r?\n/)) {
      if (l.startsWith('#EXTINF')) n = l.slice(l.indexOf(',', l.lastIndexOf('"')) + 1).trim();
      else if (/^https?:/.test(l) && n) { const geo = /Geo-blocked/i.test(n), part = /Not 24\/7/i.test(n), h = (/\((\d+)[pi]\)/.exec(n) || [])[1], c = n.replace(/\s*[([][^)\]]*(\d[pi]|24\/7|blocked)[^)\]]*[)\]]/gi, '').trim(), k = c.toLowerCase(); if (!PAID.test(n) && (!seen[k] || +h > +seen[k].h)) { const s = {n: c, u: l.trim(), t: 1, h: h || 0, d: [h && h + 'p', geo && 'лише у своїй країні', part && 'не цілодобово'].filter(Boolean).join(' · ')}; if (seen[k]) Object.assign(seen[k], s); else { seen[k] = s; o.push(s); } } n = null; }
    }
    return o;
  }
  async function load() {
    const me = ++seq; if (kind === 'f') return draw(); list = []; draw('Шукаю…');
    try {
      let l = [];
      if (kind === 't') l = parse(await (await get('https://raw.githubusercontent.com/iptv-org/iptv/master/streams/' + (land || 'ua').toLowerCase().replace('gb', 'uk') + '.m3u', 20000)).text());
      else {
        const p = new URLSearchParams({hidebroken: 'true', order: 'clickcount', reverse: 'true', limit: '200'}); if (land) p.set('countrycode', land); if (q) p.set('name', q); let r, er;
        for (const h of RB) try { r = await (await get(h + '/json/stations/search?' + p)).json(); break; } catch (e) { er = e; }
        if (!r) throw er; const s = {}; for (const x of r) { const u = x.url_resolved || x.url; if (/^https?:/.test(u) && !s[u] && x.countrycode !== 'RU') { s[u] = 1; l.push({n: x.name.trim(), u, h5: x.hls ? 1 : 0, d: [x.state, (x.tags || '').split(',').slice(0, 3).join(', '), x.bitrate ? x.bitrate + ' кбіт/с' : ''].filter(Boolean).join(' · ')}); } }
      }
      if (me === seq) { list = l; draw(); }
    } catch (e) { if (me === seq) draw('Список не завантажився. Перевірте інтернет: телефон має бути в мережі з виходом в інтернет, а не в точці доступу приймача.'); }
  }
  function stop() { if (hls) { hls.destroy(); hls = null; } if (el) { el.onerror = null; el.pause(); el.removeAttribute('src'); el.load(); el.remove(); el = null; } pl.classList.remove('full'); }
  function play(s) {
    stop(); cur = s; pl.hidden = false; $('[data-t]').textContent = s.n; say('З\'єднуюсь…'); $('[data-full]').hidden = !s.t; $('[data-pp]').textContent = '⏸';
    const m = el = document.createElement(s.t ? 'video' : 'audio'); m.playsInline = true; m.volume = (L.onlVol || 80) / 100; if (s.t) $('[data-v]').appendChild(m); $('[data-vol]').value = L.onlVol || 80;
    const bad = () => { if (el === m) say('Не грає: станція мовчить, закрита для вашої країни або не дозволяє відкривати її тут.'); };
    m.onplaying = () => say('Грає'); m.onwaiting = () => say('Набираю…'); m.onerror = bad;
    const H = window.Hls, isH = s.h5 || /\.m3u8|manifest/i.test(s.u);
    if (isH && H && H.isSupported() && !m.canPlayType('application/vnd.apple.mpegurl')) { hls = new H(); hls.on(H.Events.ERROR, (e, d) => { if (d.fatal) bad(); }); hls.loadSource(s.u); hls.attachMedia(m); } else m.src = s.u;
    m.play().catch(e => { if (el === m && e.name === 'NotAllowedError') { say('Натисніть ▶'); $('[data-pp]').textContent = '▶'; } });
    if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({title: s.n, artist: s.t ? 'Телебачення' : 'Онлайн-радіо'});
    draw();
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.k) { kind = L.onlKind = d.k; q = $('[data-q]').value = ''; load(); }
    else if (d.p !== undefined) play(box.__l[d.p]);
    else if (d.fv !== undefined) { const s = box.__l[d.fv]; fav = isFav(s.u) ? fav.filter(f => f.u !== s.u) : fav.concat(s); save(); draw(); }
    else if ('x' in d) { stop(); cur = null; pl.hidden = true; draw(); }
    else if ('pp' in d && el) { if (el.paused) { el.play(); b.textContent = '⏸'; } else { el.pause(); b.textContent = '▶'; say('Пауза'); } }
    else if ('full' in d) pl.classList.toggle('full');
    else if ('own' in d) { const u = (prompt('Посилання на потік (http…)') || '').trim(); if (/^https?:\/\//.test(u)) { const n = (prompt('Назва станції') || u).trim(), t = confirm('Це телебачення? «Скасувати» = радіо'); fav = fav.filter(f => f.u !== u).concat({n, u, t: t ? 1 : 0, d: 'моє посилання'}); save(); kind = L.onlKind = 'f'; draw(); } }
  });
  $('[data-q]').oninput = e => { q = e.target.value.trim(); clearTimeout(tm); if (kind === 't') draw(); else tm = setTimeout(load, 500); };
  $('[data-l]').onchange = e => { land = L.onlLand = e.target.value; load(); };
  $('[data-vol]').oninput = e => { L.onlVol = e.target.value; if (el) el.volume = e.target.value / 100; };
  box.__stop = stop; load();
};
