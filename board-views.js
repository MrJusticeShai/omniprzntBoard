(() => {
  const layout = document.querySelector('[data-view-layout]');
  const controls = document.querySelector('[data-view-switch]');
  if (!layout || !controls) return;
  const key = 'omniprznt-board-view';
  function setView(mode) {
    const view = mode === 'list' ? 'list' : 'grid';
    layout.dataset.viewMode = view;
    controls.querySelectorAll('[data-view]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.view === view));
    });
  }
  try { setView(localStorage.getItem(key)); } catch { setView('grid'); }
  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-view]');
    if (!button || !controls.contains(button)) return;
    setView(button.dataset.view);
    try { localStorage.setItem(key, layout.dataset.viewMode); } catch {}
  });
})();
