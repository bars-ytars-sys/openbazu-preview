/* Обе витрины работают с одним набором примеров только в памяти этой вкладки. */
(()=>{
  const root=document.querySelector('#rz-catalog');
  if(!root) return;
  const get=id=>document.getElementById('tr-'+id);
  const el=(tag,text,cls)=>{
    const node=document.createElement(tag);
    if(text!=null)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  };
  const button=(label,fn,primary=false)=>{
    const b=el('button',label,primary?'tr-primary':'');
    b.type='button'; b.onclick=fn; return b;
  };
  const types=['Строительство домов','Инженерные сети','Благоустройство'];
  const areas=['Московская область','Тверская область','Калужская область'];
  const sites=['Открытьбазу.рф','Биржа земли'];
  const examples=[
    ['Мастерская домов','Проект и сборка каркасных домиков. Утепление для круглогодичного проживания.','dom'],
    ['Инженерное бюро','Подбор очистных сооружений и разводка воды от скважины до гостевых домов.','seti'],
    ['Ландшафтная студия','Планировка дорожек, освещение мест отдыха и озеленение территории.','park']
  ].map(([company,work,mail],i)=>({id:i,company,work,mail:mail+'@example.org',service:types[i],region:areas[i]}));
  const form=get('form'), filters=[get('service'),get('region')],site=get('site');
  [types,areas].forEach((list,i)=>{
    filters[i].add(new Option(i?'Все регионы':'Все услуги',''));
    for(const s of list){
      filters[i].add(new Option(s,s));
      form.elements[i?'region':'service'].add(new Option(s,s));
    }
  });
  const actions=root.querySelector('.tr-buttons'),report=get('report');
  const log=[], paid=new Set();
  let current=null,draft=null,invoice=0,expiry=0,listed=false;
  const date=t=>new Date(t).toLocaleDateString('ru-RU');
  const active=()=>current&&listed&&expiry>Date.now();
  function nextMonth(t){
    const d=new Date(t),day=d.getDate();
    d.setMonth(d.getMonth()+1,1);
    d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));
    return d.getTime();
  }
  function record(id,kind){
    log.push({id,source:site.selectedIndex,kind,time:Date.now()});
  }
  function card(row,interactive){
    const a=el('article');
    const num=types.indexOf(row.service);
    const line=el('div',null,'tr-art');
    const icons=['M2 19L16 7L30 19M6 17V29H26V17M13 29V21H19V29','M9 5V20H27M4 5H14M4 9H14M27 15V25M23 15V25M16 12A5 5 0 1 1 26 12','M4 23L11 5L18 23ZM11 23V29M17 16L22 4L29 21H20M22 21V29M3 29H30'];
    line.innerHTML='<svg aria-hidden="true" viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="'+icons[num]+'"/></svg>';
    line.append(el('span',row.service));
    a.append(line,el('h3',row.company),el('span',row.region,'tr-note'),el('p',row.work));
    if(!interactive)return a;
    const info=el('div',null,'tr-contact');info.hidden=true;
    const done=log.some(v=>v.source===site.selectedIndex&&v.id===row.id&&v.kind==='reply');
    const reply=button(done?'Отклик учтён в демо':'Оставить тестовый отклик',()=>{
      if(reply.disabled)return;
      record(row.id,'reply');reply.disabled=true;reply.textContent='Отклик учтён в демо';
    },true);
    reply.disabled=done;
    info.append(el('strong',row.mail),el('small','Пример контакта. Письмо не отправляется.'),reply);
    const open=button('Показать контакт',()=>{
      info.hidden=!info.hidden;
      open.setAttribute('aria-expanded',String(!info.hidden));
      open.textContent=info.hidden?'Показать контакт':'Скрыть контакт';
      if(!info.hidden)record(row.id,'contact');
    });
    open.setAttribute('aria-expanded','false');
    a.append(open,info);return a;
  }
  function catalog(){
    const list=get('list'), [service,region]=filters.map(e=>e.value);
    const rows=(active()?[current,...examples]:examples).filter(c=>(!service||c.service===service)&&(!region||c.region===region));
    list.replaceChildren(...rows.map(r=>card(r,true)));
    if(!rows.length)list.append(el('p','По этим условиям подрядчиков нет.'),button('Сбросить фильтры',()=>{filters.forEach(e=>e.selectedIndex=0);catalog()}));
  }
  function stats(){
    const id=report.value||String(current?.id??0);
    report.replaceChildren(...(current?[current,...examples]:examples).map(r=>new Option(r.company,String(r.id))));
    report.value=id;
    const results=get('stats'), items=log.filter(r=>r.id===Number(id));
    results.replaceChildren();
    for(const [i,name] of sites.entries()){
      const src=items.filter(x=>x.source===i);
      const n=k=>src.filter(x=>x.kind===k).length;
      const col=el('div');col.append(el('strong',name),el('p','Открытий контакта — '+n('contact')),el('p','Откликов — '+n('reply')));
      for(const r of src.filter(x=>x.kind==='reply'))col.append(el('small','Тестовый отклик · '+new Date(r.time).toLocaleTimeString('ru-RU')));
      results.append(col);
    }
  }
  function tab(name){
    for(const b of root.querySelectorAll('[data-tr-tab]'))b.setAttribute('aria-pressed',String(name===b.dataset.trTab));
    for(const p of root.querySelectorAll('[data-tr-panel]'))p.hidden=p.dataset.trPanel!==name;
    if(name==='catalog')catalog();
    if(name==='stats')stats();
  }
  function state(msg){
    get('message').textContent=msg;
    actions.replaceChildren();
    get('preview').replaceChildren(...(current?[card(current,false)]:[]));
    if(!current)return;
    const valid=expiry>Date.now();
    const status=!valid?'Срок истёк':(listed?'Размещено':'Снято')+' на двух витринах до '+date(expiry);
    get('preview').prepend(el('strong',status));

    if(valid){
      actions.append(button(listed?'Снять с обеих площадок':'Вернуть на обе площадки',()=>{listed=!listed;state('Статус изменён на обеих витринах.')}));
      actions.append(button('Проверить окончание срока',()=>{expiry=Date.now();listed=false;state('В демо срок закончился. Карточка скрыта.')}))
    }
    actions.append(button('Продлить на месяц',()=>checkout(current,true)));
    if(active())actions.append(button('Посмотреть на витрине',()=>{filters.forEach(e=>e.selectedIndex=0);tab('catalog');root.scrollIntoView()}));
    catalog();
  }
  function checkout(value,renew=false){
    draft=value;
    const bill=++invoice;
    const end=nextMonth(Math.max(Date.now(),expiry));
    get('preview').replaceChildren(card(value,false),el('strong','Обе витрины до '+date(end)+' · 10 000 ₽'));
    get('message').textContent='Тестовый заказ. Банковские данные не нужны.';
    const pay=()=>{
      if(bill!==invoice||paid.has(bill))return;
      paid.add(bill);current=draft;listed=true;expiry=end;report.replaceChildren();
      form.querySelector('button').textContent='Сохранить изменения';
      state(renew?'Тестовый срок продлён.':'Карточка добавлена в демо. Деньги не списаны.');
    };
    actions.replaceChildren(button('Оплатить в демо',pay,true),button('Отменить',()=>{invoice++;state('Заказ отменён. Изменений нет.')}));
  }
  form.addEventListener('input',()=>{
    invoice++;
    get('preview').replaceChildren();actions.replaceChildren();get('message').textContent='Проверьте данные перед сохранением.';
  });
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const value={id:3,...Object.fromEntries(new FormData(form))};
    if(!value.company.trim()||!value.work.trim()){get('message').textContent='Укажите название и описание услуги.';return}
    if(!current)checkout(value);
    else {invoice++;current=value;state('Данные обеих витрин обновлены.') }
    get('preview').scrollIntoView({block:'nearest'});
  });
  for(const node of [...filters,site])node.onchange=catalog;
  report.onchange=stats;
  for(const b of root.querySelectorAll('[data-tr-tab]'))b.onclick=()=>tab(b.dataset.trTab);
  const linked=()=>{if(location.hash==='#podryadchiki'){root.open=true;root.scrollIntoView()}};
  addEventListener('hashchange',linked);linked();catalog();
})();
