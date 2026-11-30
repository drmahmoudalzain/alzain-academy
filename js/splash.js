(() => {
  const ID = 'az-splash';
  const hide = () => {
    const el = document.getElementById(ID);
    if (!el || el.classList.contains('az-splash--hide')) return;
    el.classList.add('az-splash--hide');
    setTimeout(() => { try { el.remove(); } catch {} }, 650);
  };
  const ready = () => {
    if (document.readyState === 'complete') { setTimeout(hide, 350); }
    else window.addEventListener('load', () => setTimeout(hide, 350), { once: true });
  };
  setTimeout(hide, 4500);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
  else ready();
})();
