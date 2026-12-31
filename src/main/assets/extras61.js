// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
// ── 10.19: онлайн-радіо й телебачення
(function () {
  let box = null;
  const MI = MENU.find(q => q[0] === 'Ефір'); if (MI) MI[1].push(['onl', '📺', 'Онлайн-радіо й ТБ']); if (typeof DESC === 'object') DESC.onl = 'станції України та світу через інтернет';
  window.addEventListener('DOMContentLoaded', () => { const p = window.renderMore; window.renderMore = m => {
    if (msub !== 'onl') return p(m);
    $('#title').textContent = 'Онлайн-радіо й ТБ'; if (box && m.contains(box)) return;
    m.innerHTML = moreTabs(); if (!box) box = document.createElement('div'); m.appendChild(box); onlineMount(box); bindMoreTabs(m);
    const v = box.querySelector('video'); if (v && v.src) v.play().catch(() => 0);
  }; });
})();
