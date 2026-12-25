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

  // Контролируем фактический зазор, в том числе при загрузке шрифта и
  // смене масштаба Zero Block. Иконка остаётся ссылкой с доступным именем.
  const labelRule = document.createElement('style');
  labelRule.textContent = '#rec1855532261 #ob-max[data-icon-only] .ob-max__t{position:absolute;left:45px;visibility:hidden;width:max-content}';
  document.head.appendChild(labelRule);
  const phone = header.querySelector('[data-elem-id="1777313207550000002"] .tn-atom');
  const caption = header.querySelector('[data-elem-id="1777313117478000001"] .tn-atom');
  const watch = new ResizeObserver(fitMax);
  let link;
  function fitMax() {
    const next = header.querySelector('#ob-max');
    if (!next || !phone) return;
    if (link !== next) {
      link = next;
      link.setAttribute('aria-label', 'Наше сообщество в MAX');
      watch.observe(link);
    }
    const label = link.querySelector('.ob-max__t');
    if (!label) return;
    const edge = Math.min(...[phone,caption].filter(Boolean).map(e => e.getBoundingClientRect())
      .filter(r => r.width && r.left > 0 && r.left < innerWidth).map(r => r.left));
    const text = label.getBoundingClientRect();
    link.toggleAttribute('data-icon-only', text.width > 2 && text.right + 12 > edge);
  }
  watch.observe(header);
  if (phone) watch.observe(phone);
  const additions = new MutationObserver(fitMax);
  additions.observe(header, {childList:true});
  header.addEventListener('artBoardResized',fitMax);
  window.addEventListener('resize',fitMax);
  document.fonts?.ready.then(fitMax);
  fitMax();
})();
