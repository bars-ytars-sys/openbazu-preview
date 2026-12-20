// Local preview only. Never pass contact values, URL parameters or test events to production.
(() => {
  const events = [];
  const query = new URLSearchParams(location.search);
  const channel = /^(yandex|ya|direct|yandex_direct)$/i.test(query.get('utm_source')) ? 'direct'
    : /^(vk|vkontakte|vk_ads)$/i.test(query.get('utm_source')) ? 'vk' : 'other';
  const record = (goal, type='click') => {
    const detail = Object.freeze({goal, type, channel, demo:true});
    events.push(detail);
    window.dispatchEvent(new CustomEvent('ob:preview-goal',{detail}));
  };
  window.obDemoEvents = () => events.slice();
  const list=document.querySelector('.ob-house-list');
  if (list) {
    const cards=[...list.querySelectorAll('.ob-house')];
    const filters=document.createElement('div');
    filters.className='ob-bedrooms';
    filters.setAttribute('role','group');
    filters.setAttribute('aria-label','Число спален в трёх проектах');
    const choices=[['','Все три'], ...cards.map(card=>[card.dataset.model,card.querySelector('.ob-cap + span').textContent.split('·').pop().trim()])];
    for(const [id,title] of choices){
      const button=document.createElement('button');
      button.type='button';
      button.textContent=title;
      button.setAttribute('aria-pressed',String(!id));
      button.onclick=()=>{
        cards.forEach(card=>card.hidden=!!id && id!==card.dataset.model);
        for(const el of filters.children)el.setAttribute('aria-pressed',String(el===button));
        record('ob_filter_'+(id||'all'));
      };
      filters.append(button);
    }
    list.prepend(filters);
  }
  const links = {
    'xn----7sbcscidf0aj2b.xn--p1ai':'ob_land',
    'myshtab.pro':'ob_shtab',
    'mesto.travel':'ob_mesto_guest',
    'apps.apple.com':'ob_mesto_ios',
    'play.google.com':'ob_mesto_android'
  };
  window.addEventListener('click', e => {
    const link=e.target.closest('a,button');
    if (e.target.closest('.ob-compare:not([open]) summary')) record('ob_compare');
    if (!link) return;
    if (link.matches('.ob-pdf')) record('ob_guide_pdf');
    if (link.closest('#ob-products-1012')) {
      const goal=link.pathname==='/for-owners' ? 'ob_mesto_owner' : links[link.hostname];
      if (goal) record(goal);
    } else if (link.matches('.ob-project-link')) record('ob_project_open');
    else if (link.matches('.ob-work-example-1012')) record('ob_cases');
    else if (link.matches('.ob-house')) record('ob_house_'+link.dataset.model);
    else if (link.closest('.t778__col[data-product-lid="6822365549215"]') && link.matches('.t778__btn:not(.t778__btn_second)')) record('ob_bundle_cart');
  },true);

  function openGuide() {
    record('ob_guide_open');
    const dialog=document.createElement('dialog');
    dialog.id='ob-guide-demo';
    dialog.setAttribute('aria-labelledby','ob-guide-title');
    dialog.innerHTML=`
      <button type="button" class="ob-close" aria-label="Закрыть">×</button>
      <h2 id="ob-guide-title">Гайд по выбору участка и прайс</h2>
      <form data-ob-demo-form>
        <p>Укажите почту для получения гайда и прайса на услуги. Телефон не нужен.</p>
        <label>Электронная почта<input type="email" placeholder="name@example.ru" autocomplete="email" required maxlength="254"></label>
        <label class="ob-accept"><input type="checkbox" required><span>Соглашаюсь на обработку данных в соответствии с <a href="privacy.html" target="_blank" rel="noopener">политикой конфиденциальности</a></span></label>
        <button class="ob-send" type="submit">Получить гайд и прайс</button>
        <small>Демо. Данные не сохраняются, письмо не отправляется.</small>
      </form>`;
    document.body.append(dialog);
    dialog.querySelector('.ob-close').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    dialog.querySelector('form').addEventListener('submit',e=>{
      e.preventDefault();
      record('ob_guide_valid','preview');
      dialog.querySelector('h2').textContent='Гайд по выбору участка';
      e.target.innerHTML='<p role="status">Скачайте список вопросов для осмотра участка. В демо доступен только гайд. Письмо и прайс не отправляются.</p><a class="ob-pdf" href="assets/land-checklist.pdf" download="Выбор участка.pdf">Скачать гайд в PDF ↓</a><button class="ob-send" type="button">Закрыть</button>';
      const close=e.target.querySelector('button');
      close.onclick=()=>dialog.close(); e.target.querySelector('a').focus();
    });
    dialog.showModal();
  }
  function setup() {
    const old=document.querySelector('#ob-bzw[data-ob-mode="lead"]');
    if (old && old.tagName==='A' && old.closest('.obp2611')) {
      const panel=document.createElement('div');
      panel.id=old.id;panel.style.cssText=old.style.cssText;panel.dataset.obMode='lead';
      old.replaceWith(panel);
      const link=old;
      link.removeAttribute('id');link.removeAttribute('style');
      link.className='ob-project-link';
      link.href='#popup:zayavka';
      link.setAttribute('aria-haspopup','dialog');
      link.dataset.obMaterial='price';
      link.innerHTML='<span class="ob-bzw__n">Оставить заявку</span><span class="ob-bzw__d"></span>';
      const desktop=window.matchMedia('(min-width:960px)');
      const syncLeadText=()=>{link.querySelector('.ob-bzw__d').textContent=desktop.matches
        ? 'Получи бесплатный гайд и полный прайс на все услуги'
        : 'Обсудим ваш вопрос и подберём подходящую услугу.'};
      syncLeadText();
      desktop.addEventListener('change',syncLeadText);
      const guide=document.createElement('button');
      guide.className='ob-guide-link';guide.type='button';
      guide.setAttribute('aria-haspopup','dialog');
      guide.innerHTML='<span class="ob-guide-long">Получить бесплатный гайд и прайс на наши услуги</span><span class="ob-guide-short">Подарок к заявке</span> <span aria-hidden="true">↗</span>';
      guide.onclick=openGuide;
      panel.append(link,guide);
      panel.addEventListener('click',e=>{if(e.target===panel) link.click()});
    }
    const form=document.querySelector('#form1934397191');
    const fields=form?.querySelector('.obctx-fields');
    if(fields && !fields.querySelector('.ob-project-row')) {
      const marker=document.createElement('input');
      const stage=fields.querySelector('select[name="Этап проекта"]');
      if(stage) stage.disabled=true;
      marker.type='hidden';marker.name='Тип обращения';marker.value='Обсуждение проекта';
      form.append(marker);
      fields.insertAdjacentHTML('afterbegin',`
        <label class="ob-project-row">Регион проекта<input class="ob-project-field" name="Регион проекта" placeholder="Область, край или республика" maxlength="120"></label>
        <label class="ob-project-row">Есть ли участок?<select class="ob-project-field" name="Наличие участка"><option value="">Выберите вариант</option><option>Участок есть</option><option>Ищу участок</option><option>Нужна помощь с подбором</option></select></label>
        <label class="ob-project-row">Когда планируете начать?<select class="ob-project-field" name="Планируемый старт"><option value="">Выберите срок</option><option>В ближайшие 3 месяца</option><option>Через 3–6 месяцев</option><option>Позже</option><option>Пока не определился</option></select></label>`);
    }
  }
  if (!document.getElementById('rec3452320701')) return;
  let attempts=0;
  const timer=setInterval(()=>{
    setup();
    if(++attempts>60 || (document.querySelector('.ob-project-link') && document.querySelector('#form1934397191 .ob-project-row'))) clearInterval(timer);
  },200);
  document.addEventListener('click',e=>{
    if(e.target.closest('[href="#popup:zayavka"]'))setTimeout(setup,250);
  },true);
})();
