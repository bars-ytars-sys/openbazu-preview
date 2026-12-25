// Zero Block откладывает общий пересчёт на 500 мс. Шапка должна следовать
// за шириной окна сразу, в том числе при повороте телефона.
(() => {
  const id = '1855532261';
  const header = document.querySelector('#rec' + id + ' .t396__artboard');
  if (!header) return;
  let previous = document.documentElement.clientWidth;
  window.addEventListener('resize', () => {
    const width = document.documentElement.clientWidth;
    const tn = window.tn;
    if (width === previous || !tn?.['ab' + id] || typeof window.t396_doResize !== 'function') return;
    previous = width;
    // doResize с флагом true обновляет общие размеры. Тильда сравнивает
    // их с новыми, чтобы решить, надо ли пересчитывать остальные блоки.
    const before = [tn.window_width, tn.window_height, tn.window_width_css, window.tn_scale_factor];
    try {
      window.t396_doResize(id, true);
    } finally {
      [tn.window_width, tn.window_height, tn.window_width_css, window.tn_scale_factor] = before;
    }
  });
})();
