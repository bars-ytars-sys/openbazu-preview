/* Синтетическая демонстрация. GitHub Pages работает только с IndexedDB.
   Отдельный локальный стенд загружает этот же экран с серверным хранилищем. */
(async()=>{
  'use strict';
  const root=document.querySelector('#rz-catalog');
  if(!root)return;
  const core=window.TradeDemo;
  const {types,areas,names:sites}=core;
  const get=id=>document.getElementById('tr-'+id);
  const el=(tag,text,cls)=>{
    const node=document.createElement(tag);
    if(text!=null)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  };
  let busy=false, state=core.empty(), mode='catalog', bank=false, dirty=false;
  const button=(label,fn,primary=false)=>{
    const b=el('button',label,primary?'tr-primary':'');
    b.type='button'; b.onclick=fn; return b;
  };
  const page=document.body.classList.contains('tr-standalone');
  const server=page && document.body.dataset.lab==='local' && location.hostname==='127.0.0.1';
  const params=new URLSearchParams(location.search);
  const side=page&&params.get('site')==='birzha'?1:0;
  const uri=i=>(!i&&!server?'./?v=partners27#podryadchiki':'contractors.html?site='+(i?'birzha':'obrf')+'&v=partners27');
  if(page){
    document.body.classList.toggle('tr-market',!!side);
    document.querySelector('.tr-brand').textContent=sites[side];
    document.title=sites[side]+' · Подрядчики для базы отдыха';
  }
  get('origin').textContent=sites[side];
  get('twin').href=uri(1-side);
  get('twin').textContent='Подрядчики на '+(side?'Открытьбазу.рф':'Бирже земли')+' ↗';
  const target=get('environment');
  const uid=()=>crypto.randomUUID();
  let editedVersion=null;
  const key='obrf-21-12-partner-demo-v1';
  let db, channel;
  function open(){
    return new Promise((ok,bad)=>{
      const req=indexedDB.open(key,1);
      req.onupgradeneeded=()=>req.result.createObjectStore('demo');
      req.onerror=()=>bad(req.error);
      req.onsuccess=()=>ok(req.result);
    });
  }
  async function exchange(action){
    if(server){
      const res=await fetch('/api/demo',{method:action?'POST':'GET',cache:'no-store',
        headers:{'Content-Type':'application/json','X-Trade-Lab':'1'},
        body:action?JSON.stringify(action):undefined});
      const data=await res.json();
      if(!res.ok)throw Error(data.error||'Проверить операцию не удалось.');
      bank=data.bank; return data.state;
    }
    return new Promise((ok,bad)=>{
      const tx=db.transaction('demo',action?'readwrite':'readonly');
      const table=tx.objectStore('demo'), request=table.get('one');
      let next;
      request.onsuccess=()=>{
        try{
          next=request.result||core.empty();
          if(action){
            next=action.type==='reset'?core.empty():core.apply(next,action);
            table.put(next,'one');
          }
        }catch(e){bad(e);tx.abort()}
      };
      tx.oncomplete=()=>ok(next);
      tx.onabort=()=>bad(Error('Не удалось сохранить демо в браузере.'));
    });
  }
  const notify=msg=>{get('message').textContent=msg};
  const date=t=>new Date(t).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow'});
  let stamp='',timer;
  const form=get('form'), filters=[get('service'),get('region')];
  const actions=root.querySelector('.tr-buttons'),report=get('report');
  const place=get('place'), plan=get('plan');
  const money=n=>new Intl.NumberFormat('ru-RU').format(n/100)+' ₽';
  const platform=key=>key==='obrf'?sites[0]:'Открытьбазу.рф и Биржа земли';
  const planInfo=()=>{get('plan-info').textContent=platform(plan.value)+' · '+money(core.price(plan.value))+' за месяц в демо.'};
  plan.value=server||side?'both':'obrf';
  plan.options[plan.selectedIndex].defaultSelected=true;
  plan.onchange=planInfo;
  planInfo();
  const offer=root.querySelector('[data-tr-tab="offer"]');
  const metrics=root.querySelector('[data-tr-tab="stats"]');
  place.addEventListener('click',()=>{offer.click();root.scrollIntoView({block:'start'});form.tabIndex=-1;form.focus({preventScroll:true})});
  [types,areas].forEach((list,i)=>{
    filters[i].add(new Option(i?'Все регионы':'Все услуги',''));
    for(const s of list){
      filters[i].add(new Option(s,s));
      form.elements[i?'region':'service'].add(new Option(s,s));
    }
  });
  function render(previous){
    clearTimeout(timer);
    const changed=!previous||state.version!==previous.version||state.order?.status!==previous.order?.status;
    if(changed){
      const value=core.pending(state)?state.order.data:state.listing;
      if(value&&!dirty)for(const key of ['company','work','mail','region','service'])form.elements[key].value=value[key];
      if(previous?.listing&&!value){form.reset();dirty=false}
      if(!previous?.listing&&state.listing)report.value='';
      if(!previous?.listing&&state.listing)filters.forEach(e=>e.selectedIndex=0);
      payment();
      catalog();
      if(mode==='stats'&&!state.listing)tab('catalog');
    }else if(previous?.events.length!==state.events.length&&mode==='catalog'){
      for(const row of get('list').querySelectorAll('[data-reply]')){
        if(replied(+row.dataset.reply)){row.disabled=true;row.textContent='Отклик сохранён'}
      }
    }
    if(mode==='stats')stats();
    if(state.until>Date.now())timer=setTimeout(()=>render(null),Math.min(2147483000,Math.max(1,state.until-Date.now()+10)));
    stamp=JSON.stringify(state);
  }
  async function sync(){
    if(busy)return;
    try{
      const latest=await exchange();
      if(busy||JSON.stringify(latest)===stamp)return;
      const previous=state;state=latest;render(previous);
      if(dirty&&previous.version!==latest.version)notify('В другом окне карточку изменили. Сверьте данные перед сохранением.');
    }catch{target.textContent='Не удалось обновить статусы. Проверьте соединение и перезагрузите страницу.'}
  }
  async function run(action,success){
    if(busy)return false;
    busy=true;root.setAttribute('aria-busy','true');
    try{
      const previous=state;
      state=await exchange({...action,version:state.version});
      if(action.type!=='signal')dirty=false;
      render(previous);channel?.postMessage('sync');
      if(success)notify(typeof success==='function'?success():success);
      return true;
    }catch(e){
      notify(e.message);
      if(mode!=='offer')target.textContent=e.message;
      return false;
    }finally{busy=false;root.removeAttribute('aria-busy');sync()}
  }
  const replied=id=>state.events.some(v=>v.source===side&&v.id===id&&v.kind==='reply');
  function record(id,kind){return run({type:'signal',id,kind,source:side,uid:uid()})}
  function card(row,interactive){
    const a=el('article');
    a.className='tr-company';
    a.append(el('small','Реклама · '+row.region,'tr-tag'),el('h3',row.company),el('b',row.service),el('p',row.work));
    if(!interactive)return a;
    const info=el('div',null,'tr-contact');info.hidden=true;
    const done=replied(row.id);
    const reply=button(done?'Отклик сохранён':'Оставить тестовый отклик',async()=>{
      if(reply.disabled)return;
      if(!await record(row.id,'reply'))return;reply.disabled=true;reply.textContent='Отклик сохранён';
    },true);
    reply.dataset.reply=String(row.id);reply.disabled=done;
    info.append(el('strong',row.mail),el('small','Проверка отклика без отправки письма.'),reply);
    const open=button('Показать контакт',()=>{
      info.hidden=!info.hidden;
      open.setAttribute('aria-expanded',String(!info.hidden));
      open.textContent=info.hidden?'Показать контакт':'Скрыть контакт';
      if(!info.hidden)record(row.id,'contact');
    });
    open.setAttribute('aria-expanded','false');
    a.append(open,info);return a;
  }
  // Один показ за просмотр страницы. При смене фильтра и вкладки счётчик не накручивается.
  let dwell,seenOrder;
  const observer=typeof IntersectionObserver==='undefined'||server?null:new IntersectionObserver(entries=>{
    const item=entries[entries.length-1];
    clearTimeout(dwell);
    if(!item.target.isConnected||item.intersectionRatio<0.5||!item.isIntersecting||document.hidden)return;
    const token=state.until;
    dwell=setTimeout(async()=>{
      if(seenOrder===token||mode!=='catalog'||state.until!==token||document.hidden||!item.target.isConnected)return;
      if(await record(3,'view'))seenOrder=token;
    },1000);
  },{threshold:[0,0.5]});
  function catalog(){
    const list=get('list'), [service,region]=filters.map(e=>e.value);
    const active=core.visible(state)&&core.includesSite(state,side), ad=state.listing;
    observer?.disconnect();clearTimeout(dwell);
    metrics.hidden=!ad;
    offer.textContent=ad?'Моё объявление':'Разместить объявление';
    place.firstChild.textContent=ad?'Моё объявление ':'Разместить объявление ';
    get('filters').hidden=!active&&!service&&!region;
    list.replaceChildren();
    if(!active){
      if(service||region)list.append(el('p','В выбранной категории пока нет объявлений.'),button('К видам работ',()=>{filters.forEach(e=>e.selectedIndex=0);catalog();root.scrollIntoView()}));
      return;
    }
    if((!service||ad.service===service)&&(!region||ad.region===region)){
      const listing=card(ad,true);
      list.append(listing);
      if(seenOrder!==state.until)observer?.observe(listing);
    }else{
      list.append(el('p','В выбранном регионе пока нет объявлений по этой услуге.'),button('Показать все объявления',()=>{filters.forEach(e=>e.selectedIndex=0);catalog()}));
    }
  }
  function stats(){
    if(!state.listing){
      report.replaceChildren();get('stats').replaceChildren(el('p','Статистика появится после размещения объявления.'));
      return;
    }
    const id=state.listing.id;
    report.replaceChildren(new Option(state.listing.company,String(id)));
    const days=Number(get('period').value);
    const results=get('stats'), items=state.events.filter(r=>r.id===Number(id)&&(!days||r.time>=Date.now()-days*86400000));
    results.replaceChildren();
    for(const [i,name] of sites.entries()){
      if(!core.includesSite(state,i))continue;
      const src=items.filter(x=>x.source===i);
      const n=k=>src.filter(x=>x.kind===k).length;
      const col=el('div');col.append(el('strong',name),el('p','Показов карточки — '+n('view')),el('p','Открытий контакта — '+n('contact')),el('p','Откликов — '+n('reply')));
      for(const r of src.filter(x=>x.kind==='reply'))col.append(el('small','Тестовый отклик · '+date(r.time)+' · '+new Date(r.time).toLocaleTimeString('ru-RU',{timeZone:'Europe/Moscow'})+' МСК'));
      results.append(col);
    }
  }
  function tab(name){
    if(name==='stats'&&!state.listing)name='offer';
    mode=name;
    for(const b of root.querySelectorAll('[data-tr-tab]'))b.setAttribute('aria-pressed',String(name===b.dataset.trTab));
    for(const p of root.querySelectorAll('[data-tr-panel]'))p.hidden=p.dataset.trPanel!==name;
    if(name==='catalog')catalog();
    if(name==='stats')stats();
  }
  function payment(){
    const current=state.listing,o=state.order,waiting=core.pending(state);
    const view=get('preview');
    view.replaceChildren();actions.replaceChildren();get('links').replaceChildren();
    for(const input of form.elements)input.disabled=waiting;
    if(o||current)plan.value=waiting?(o.plan||'both'):current?(state.plan||'both'):(o.plan||'both');
    plan.disabled=waiting||!!current||server;
    planInfo();
    form.querySelector('button').textContent=current?'Сохранить изменения':'Посмотреть карточку';
    if(waiting){
      const until=core.month(Math.max(o.created,state.until));
      const resolve=status=>run({type:'resolve',id:o.id,status,amount:o.amount},
        status==='paid'?'Тестовая оплата подтверждена. Деньги не списаны.':status==='rejected'?'Платёж отклонён. Можно повторить оформление.':'Заказ отменён. Изменений нет.');
      view.append(el('strong',platform(o.plan)+'\n'+money(o.amount)+' за месяц, до '+date(until)),card(o.data,false),el('small','Заказ '+o.id.slice(0,8)+' · ждём подтверждения'));
      if(bank){
        if(o.url){
          const a=el('a','Открыть тестовую форму Т-Банка ↗','tr-pay');
          a.target='_blank';a.rel='noopener noreferrer';a.href=o.url;actions.append(a);
        }
        actions.append(button('Проверить оплату',()=>run({type:'verify',id:o.id},()=>core.pending(state)?'Ожидаем подтверждения банка.':state.order.status==='paid'?'Тестовый платёж подтверждён.':'Платёж не прошёл. Объявление не оплачено.'),true));
      }else{
        actions.append(button('Оплатить в демо',()=>resolve('paid'),true),button('Проверить отказ',()=>resolve('rejected')),button('Отменить',()=>resolve('cancelled')));
      }
      return;
    }
    if(o){
      const result={paid:'Оплата подтверждена',cancelled:'Заказ отменён',rejected:'Оплата отклонена'}[o.status];
      get('links').append(el('small','№ '+o.id.slice(0,8)+' · '+result+' · '+money(o.amount)));
    }
    if(!current)return;
    const valid=state.until>Date.now();
    const status=!valid?'Срок истёк':state.visible?platform(state.plan)+' до '+date(state.until):'Публикация приостановлена';
    view.append(el('strong',status),card(current,false));
    if(valid){
      const solo=state.plan==='obrf';
      actions.append(button(solo?(state.visible?'Снять объявление':'Вернуть объявление'):(state.visible?'Снять с обеих площадок':'Вернуть на обе площадки'),()=>run({type:'visibility',show:!state.visible},'Статус объявления изменён.')));
      if(!bank)actions.append(button('Проверить окончание срока',()=>run({type:'expire'},'В демо срок закончился. Карточка скрыта.')));
    }
    actions.append(button('Продлить на месяц',()=>run({type:'begin',id:uid(),renew:true},'Подтвердите продление ещё на месяц.')));
    if(core.visible(state)&&!core.includesSite(state,side)){
      const home=el('a','Открыть объявление на Открытьбазу.рф ↗','tr-pay');
      home.href=uri(0);home.target='_blank';home.rel='noopener noreferrer';actions.append(home);
    }else if(core.visible(state))actions.append(button('К объявлению',()=>{filters.forEach(e=>e.selectedIndex=0);tab('catalog');root.scrollIntoView()}));
  }
  form.addEventListener('input',()=>{
    if(!dirty)editedVersion=state.version;dirty=true;notify('Проверьте данные перед сохранением.');
    actions.replaceChildren();
  });
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(core.pending(state)||busy)return;
    if(dirty&&editedVersion!==state.version){notify('В другом окне карточку изменили. Обновите страницу перед новой правкой.');get('message').scrollIntoView({block:'center'});return}
    const row=Object.fromEntries(new FormData(form));
    const edit=!!state.listing;
    const saved=await run(edit?{type:'edit',row}:{type:'begin',row,id:uid()},edit?'Данные объявления обновлены.':bank?'Оплатите в тестовой форме банка, затем проверьте статус.':'Тестовый заказ. Банковские данные не нужны.');
    const panel=saved?get('preview'):get('message');
    panel.tabIndex=-1;
    panel.focus({preventScroll:true});
    panel.scrollIntoView({block:'start',behavior:'instant'});
  });
  // У подэкранов нет одноимённого id. WebKit иначе возвращает к исходному якорю при догрузке изображений.
  const hashTab=()=>/^#podryadchiki(?:-(catalog|offer|stats))?$/.exec(location.hash);
  const linked=()=>{
    if(page||!hashTab())return;
    if(root.tagName==='DETAILS')root.open=true;
    if(ready)tab(hashTab()[1]||'catalog');
    root.scrollIntoView();
  };
  let ready=false;
  addEventListener('hashchange',linked);linked();
  try{
    if(!server){
      db=await open();
      if('BroadcastChannel' in window){channel=new BroadcastChannel(key);channel.onmessage=sync}
    }
    state=await exchange();
  }catch{
    target.textContent='Нет доступа к хранилищу демо. Проверьте, разрешены ли данные сайта, и перезагрузите страницу.';
    root.querySelectorAll('button').forEach(b=>b.disabled=true);return;
  }
  target.textContent=bank?'Используйте только тестовые данные банка.':'';
  get('reset').hidden=server;
  get('reset').onclick=async()=>{
    if(!confirm('Сбросить объявление, тестовые заказы и отклики в этом браузере?'))return;
    if(await run({type:'reset'},'Демо сброшено.')){form.reset();render(null);tab('catalog')}
  };
  for(const node of filters)node.onchange=catalog;
  root.querySelectorAll('.tr-find').forEach((item,i)=>item.onclick=()=>{
    filters[0].value=types[i];
    catalog();
    get('filters').focus({preventScroll:true});
    get('filters').scrollIntoView({block:'start'});
  });
  report.onchange=get('period').onchange=stats;
  for(const b of root.querySelectorAll('[data-tr-tab]'))b.onclick=()=>{
    if(!page)history.replaceState(history.state,'','#podryadchiki-'+b.dataset.trTab);
    tab(b.dataset.trTab);
  };
  addEventListener('focus',sync);addEventListener('pageshow',sync);
  document.addEventListener('visibilitychange',()=>{
    clearTimeout(dwell);
    if(!document.hidden){
      sync();
      const card=get('list').querySelector('.tr-company');
      if(card&&observer&&seenOrder!==state.until){observer.disconnect();observer.observe(card)}
    }
  });
  if(server||!channel)setInterval(()=>{if(!document.hidden)sync()},1700);
  render(null);
  ready=true;
  const entry=(!page&&hashTab()?.[1])||params.get('tab');
  if(['stats','offer'].includes(entry))tab(entry);
  if(!page&&hashTab())requestAnimationFrame(()=>root.scrollIntoView({block:'start'}));
})();
