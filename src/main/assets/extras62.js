// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── 10.21: повідомлення між раціями (українська збірка GOGUFW)
(function () {
  const droid = k => !!(window.Android && Android[k]), $$ = id => document.getElementById(id);
  const APPS = [['gogu-fmvfo.app', 'FM VFO', 'радіо FM, налаштування вручну'], ['gogu-fmmemory.app', 'FM Memory', 'радіо FM, збережені станції. Ставте разом з FM VFO'], ['gogu-search.app', 'Search', 'пошук частоти й тону: F, потім 4 або *']];
  const pic = (n, t) => `<figure style="margin:0"><img src="images/gsm${n}.png" alt="${t}" style="width:100%;image-rendering:pixelated;border-radius:8px;display:block"><figcaption class="muted" style="font-size:12px;margin-top:4px">${t}</figcaption></figure>`;
  const st = (n, t, h) => `<div class="box" style="margin:8px 0"><b>${n}. ${t}</b><div style="margin-top:6px;line-height:1.5">${h}</div></div>`;
  const g2 = h => `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px">${h}</div>`;
  const go = k => { tab = 'more'; msub = localStorage.msub = k; render(); scrollTo(0, 0); };
  const fits = () => !/^k(5|58|6|10)$/.test(localStorage.myRadio || '');
  function pageSms(m) {
    m.innerHTML = moreTabs() + `<div class="form"><p>Дві рації пишуть одна одній короткі листи, до 36 знаків, без телефона й інтернету.</p>
      ${fits() ? '' : '<div class="box" style="border:1px solid #F2A65A"><b>Ваша модель не підходить</b><div>Ця прошивка лише для UV-K1 і UV-K5 V3. На UV-K5, K5(8), K6 і K10 її шити не можна.</div></div>'}
      ${st(1, 'Прошийте обидві рації', `Потрібні дві UV-K1 або UV-K5 V3 з прошивкою GOGUFW. Каріна листів не вміє, її доведеться замінити, а потім можна повернути. Спершу збережіть калібрування й канали.${fits() ? '<button class="btn pri" id="gsF" style="margin-top:8px">⚡ До прошивок</button>' : ''}`)}
      ${st(2, 'Налаштуйте кожну', 'У меню рації, розділ <b>Повід</b>:<br>• <b>Позивн</b>: своє ім\'я латиницею, до 6 знаків, у кожної рації інше<br>• <b>ПовПрм</b>: УВІМК, приймати листи<br>• <b>ПовПід</b>: УВІМК, тоді той, хто пише, бачить «дійшло». Після прошивки вимкнено<br>• <b>ПовЗвк</b> і <b>ПовСвт</b>: звук і світло на новий лист')}
      ${st(3, 'Однакова частота', 'Поставте на обох раціях той самий канал, вид FM. Лист піде на канал, який зараз вибрано. Якщо рація каже «НЕ МОЖНА», під написом стоїть причина.')}
      ${st(4, 'Напишіть', `<b>F</b>, потім <b>MENU</b>: відкриються листи.<br>• цифри: літери за абеткою, 2 = АБВГҐ, 3 = ДЕЄЖЗ…<br>• цифра довго: сама цифра<br>• <b>0</b>: пробіл<br>• <b>*</b>: АБВ, абв, ABC, abc, 123 по колу<br>• <b>F</b>: стерти, стрілки: рухати курсор<br>• <b>MENU</b>: надіслати${g2(pic(1, 'Головна сторінка') + pic(2, 'Набір листа'))}`)}
      ${st(5, 'Чи дійшло', `У «Надіслані» біля листа: <b>+</b> отримано, <b>?</b> ще чекає, <b>x</b> ніхто не відповів. Унизу видно, хто саме отримав.${g2(pic(3, 'Лист отримала BRAVO') + pic(4, 'Хто поруч: F, потім 7'))}`)}
      <div class="box" style="margin:8px 0"><b>📻 Додатки для цієї прошивки</b><p class="muted">Радіо FM і пошук частоти в GOGUFW ставляться окремо, вже після прошивки. Рація ввімкнена звичайно.</p>${APPS.map((a, i) => `<button class="btn" data-ga="${i}" style="margin:4px 0;text-align:left;height:auto;padding:8px 12px"><b>⬇ ${a[1]}</b><br><span class="muted" style="font-size:12px">${a[2]}</span></button>`).join('')}<div class="box mono" id="rlog" style="font-size:13px;white-space:pre-wrap;margin:8px 0">${esc(rlog.join('\n')) || 'Тут з\'явиться хід роботи'}</div></div>
      <div class="box" style="margin:8px 0"><b>Варто знати</b><div style="line-height:1.5">• Листи йдуть відкрито: їх прочитає кожен, у кого така сама прошивка й частота. Таємного не пишіть<br>• Передавайте лише там, де вам дозволено<br>• Рація з англійською GOGUFW листи прийме, але частину українських літер покаже порожніми. Туди пишіть латиницею<br>• Meshtastic і Каріна цих листів не чують<br>• Українську збірку перевірено на моделі рації в комп'ютері, на справжній ще ні</div></div></div>`;
    const f = $$('gsF'); if (f) f.onclick = () => go('fw');
    m.querySelectorAll('[data-ga]').forEach(b => b.onclick = () => {
      const a = APPS[+b.dataset.ga]; if (!droid('appInstall')) return alert('Працює лише в програмі з рацією');
      const d = Android.assetB64('fw/' + a[0]); if (!d) return alert('Файл не знайдено');
      if (!confirm(`Записати «${a[1]}» у рацію?\n\nУ рації має бути GOGUFW. Увімкніть її звичайно, кабель не виймайте.`)) return; rlog = []; Android.appInstall('', '', d);
    });
  }
  const x = MENU.find(q => q[0] === 'Рація'); if (x) x[1].push(['gsms', '✉', 'Листи між раціями']); if (typeof DESC === 'object') DESC.gsms = 'повідомлення з рації на рацію, прошивка GOGUFW';
  window.addEventListener('DOMContentLoaded', () => {
    const p = window.renderMore; window.renderMore = m => { if (msub !== 'gsms') return p(m); $('#title').textContent = 'Листи між раціями'; pageSms(m); bindMoreTabs(m); };
    const r = window.renderRadio; if (r) window.renderRadio = m => { r(m); const e = m.querySelector('[data-kr2]') || m.querySelector('[data-hb="chk"]'); if (!e || m.querySelector('[data-gs1]') || !fits()) return; e.insertAdjacentHTML('afterend', '<button class="mi" data-gs1="1"><span style="font-size:24px">✉</span><span style="text-align:left;min-width:0"><b style="display:block">Листи між раціями</b><span class="muted" style="font-size:12px">прошивка й інструкція</span></span></button>'); m.querySelector('[data-gs1]').onclick = () => go('gsms'); };
    const f = renderFw; renderFw = m => { f(m); m.querySelectorAll('[data-bfw]').forEach(b => { if (!/GOGUFW/.test(b.textContent)) return; b.insertAdjacentHTML('beforeend', '<img src="images/gsm1.png" alt="" style="width:96px;image-rendering:pixelated;border-radius:6px;display:block;margin-top:6px">'); b.insertAdjacentHTML('afterend', '<button class="chip" id="gsH" style="margin:0 0 8px">📖 Як писати листи</button>'); $$('gsH').onclick = () => go('gsms'); }); };
  });
})();
