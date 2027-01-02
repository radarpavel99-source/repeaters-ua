// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── 10.24: українська RESONIK для ATS Mini просто з вкладки
(function () {
  const $$ = id => document.getElementById(id), OWN = 'radarpavel99-source/repeaters-ua', RE = /^ats-ua-resonik/, MIN = 'ats-ua-resonik-2.48-r9-3';
  let note = '', busy = false;
  const inst = () => { try { const x = JSON.parse(localStorage.atsFw || 'null'); return x && x.r === OWN && RE.test(x.t || '') ? x.t : ''; } catch (e) { return ''; } };
  const fresh = () => { const t = inst(); return !!t && !__newer(MIN, t); };
  async function load(kind) {
    if (busy) return; const p = localStorage.atsPsram; if (!p) return; busy = true; note = 'Завантажую й перевіряю…'; paint();
    try {
      const L = JSON.parse(await fetchText('https://api.github.com/repos/' + OWN + '/releases?per_page=100')).filter(x => !x.draft && RE.test(x.tag_name)).sort((a, b) => __newer(a.tag_name, b.tag_name) ? -1 : 1);
      const f = (L[0] && L[0].assets || []).find(a => a.name.endsWith(`-${p}-${kind}.bin`)); if (!f) throw new Error('немає файла для вашого приймача');
      const j = await __cat.get('esp', [{u: f.browser_download_url, n: f.name, sha: /^sha256:/.test(f.digest || '') ? f.digest.slice(7) : ''}]);
      __atsSrc({r: OWN, t: L[0].tag_name, d: L[0].published_at, n: 'ATS Mini українською'}); note = '✅ Готово. Під\'єднайте приймач кабелем і натисніть кнопку запису нижче.'; busy = false; window.fwChosen(f.name, j);
    } catch (e) { busy = false; note = '⚠ Не вийшло: ' + esc(e.message); paint(); }
  }
  function paint() {
    const e = $$('uares'); if (!e) return; const p = localStorage.atsPsram, d = busy ? 'disabled' : '';
    e.innerHTML = `<b>🔔 RESONIK українською: виправлено Wi-Fi</b><div style="line-height:1.5;margin:6px 0">Працює зі старими й повільними роутерами, знаходить приховані мережі, пробує знову сама й пише, чому не вийшло.${fresh() ? '<br>✅ Ця версія у вас уже стоїть.' : ''}</div>${p ? `<button class="btn pri" data-ur="app" ${d}>⬇ Оновити, налаштування лишаться</button><div class="muted" style="font-size:13px;margin:4px 0 10px">Якщо RESONIK українською вже стоїть</div><button class="btn" data-ur="merged" ${d}>⬇ Поставити начисто</button><div class="muted" style="font-size:13px;margin-top:4px">Якщо зараз інша прошивка. Налаштування зітруться. Пам'ять вашого приймача: ${p.toUpperCase()}</div>` : `<div style="margin-bottom:8px">Спершу треба дізнатися, яка у приймачі пам'ять. Під'єднайте його кабелем.</div><button class="btn pri" id="urq">🔌 Визначити кабелем</button><div class="muted" style="font-size:13px;margin-top:4px">Або натисніть OSPI чи QSPI нижче, якщо знаєте</div>`}${note ? `<div style="margin-top:10px">${note}</div>` : ''}`;
    e.querySelectorAll('[data-ur]').forEach(b => b.onclick = () => load(b.dataset.ur)); const q = $$('urq'); if (q) q.onclick = () => $$('fwq').click();
  }
  window.addEventListener('DOMContentLoaded', () => { const p = window.renderMore; window.renderMore = m => {
    p(m); if (msub !== 'ats' || $$('uares') || $$('uarb')) return; const A = window.__ats;
    if (A.sub() === 'fw') { const q = $$('fwq'), b = q && q.closest('.box'); if (b) { b.insertAdjacentHTML('beforebegin', '<div class="box" id="uares" style="margin:10px 0;border:1px solid #5FD3B4"></div>'); paint(); } return; }
    if (fresh() || localStorage.uaResHide === MIN) return; const f = m.querySelector('.form'); if (!f) return;
    f.insertAdjacentHTML('afterbegin', '<div class="box" id="uarb" style="margin:0 0 10px;border:1px solid #5FD3B4"><b>🔔 Нова прошивка: виправлено Wi-Fi</b><div style="display:flex;gap:8px;margin-top:8px"><button class="btn pri" id="uarg" style="flex:1">⚡ Прошити</button><button class="btn" id="uarx" style="width:auto">Сховати</button></div></div>');
    $$('uarg').onclick = () => { A.go('fw'); tab = 'more'; msub = 'ats'; render(); scrollTo(0, 0); }; $$('uarx').onclick = () => { localStorage.uaResHide = MIN; $$('uarb').remove(); };
  }; });
})();
