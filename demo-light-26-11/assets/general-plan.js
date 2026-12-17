(() => {
  const block = document.getElementById('general-plan');
  const preview = block.querySelector('video');
  const toggle = block.querySelector('.gp-toggle');
  const dialog = document.getElementById('gp-player');
  const player = dialog.querySelector('video');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let manual = null;

  function sync() {
    if (visible && !document.hidden && !dialog.open && (manual ?? !motion.matches)) {
      preview.play().catch(update);
    } else {
      preview.pause();
    }
  }
  function update() {
    toggle.classList.toggle('is-playing', !preview.paused);
    toggle.setAttribute('aria-label', preview.paused ? 'Воспроизвести анимацию' : 'Приостановить анимацию');
  }
  preview.addEventListener('play', update);
  preview.addEventListener('pause', update);
  toggle.addEventListener('click', () => {
    manual = preview.paused;
    sync();
  });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= 0.35 && preview.clientWidth > 0;
    sync();
  }, {threshold: [0, 0.35]});
  observer.observe(preview);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', () => { manual = null; sync(); });

  block.querySelectorAll('[aria-controls="gp-player"]').forEach(button => {
    button.addEventListener('click', () => {
      dialog.showModal();
      sync();
      if (!player.src) player.src = preview.src;
      player.currentTime = 0;
      player.play().catch(() => { /* Native controls remain available. */ });
    });
  });
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { player.pause(); sync(); });
})();
