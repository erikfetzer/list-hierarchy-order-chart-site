// hierarchy.guide — site chrome: mobile menu and footer modals.
(function () {
  // mobile kebab menu
  const btn = document.getElementById('menu-btn');
  const nav = document.getElementById('site-nav');
  if (btn && nav) {
    const set = (open) => {
      btn.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('open', open);
      if (open) { const first = nav.querySelector('a'); if (first) first.focus(); }
    };
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); btn.focus(); } });
    document.addEventListener('click', (e) => { if (nav.classList.contains('open') && !nav.contains(e.target) && !btn.contains(e.target)) set(false); });
  }
  // footer modals
  document.querySelectorAll('[data-modal]').forEach((b) => b.addEventListener('click', () => {
    const d = document.getElementById(b.dataset.modal); if (d) d.showModal();
  }));
  document.querySelectorAll('dialog.modal').forEach((d) => {
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  });
})();
