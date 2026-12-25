(()=>{
 const f=document.querySelector('#rz-lead'), $=id=>document.getElementById(id);
 const btn=f.querySelector('button'),out=f.querySelector('output'),contact=f.elements.contact;
 const demo=f.hasAttribute('data-ob-demo-form'), drafts={land:'',base:''};
 const intro=$('rz-intro').textContent, detail=$('rz-detail').textContent;
 let route='land',place='inline',via='',pending=false,sent=false,requestId='';
 // Режим приёмки живёт только в демо. В квитанциях нет имени, контакта или текста полей.
 const qa=demo && new URLSearchParams(location.search).get('qa')==='1';
 const receipts=new Map(), actions=new Map(), keys={land:'',base:''};
 const stats={attempts:0,success:0};
 let scenario,monitor,summary;
 // Только для стенда ?qa=1. Храним тему, случайные идентификаторы и тип события.
 // Отдельные ключи позволяют вкладкам записывать события независимо друг от друга.
 const prefix='obrf:razbor:qa:1:';
 const memory=new Map();
 let storage,visitor;
 function initReport(){
   try{
     storage=localStorage;
     visitor=storage.getItem(prefix+'visitor')||crypto.randomUUID();
     storage.setItem(prefix+'visitor',visitor);
   }catch{
     visitor=visitor||crypto.randomUUID();
     storage=null;
   }
   function refresh(){
     if(storage)try{
       for(let i=0;i<storage.length;i++){
         const k=storage.key(i);
         if(k?.startsWith(prefix+'hit:')||k?.startsWith(prefix+'lead:'))memory.set(k,storage.getItem(k));
       }
     }catch{storage=null}
     const counts={};
     for(const topic of ['land','base','all'])counts[topic]={people:new Set(),leads:0};
     for(const [key,value] of memory){
       const [topic,id]=String(value).split('/');
       if(!['land','base'].includes(topic)||!id)continue;
       for(const row of [counts[topic],counts.all]){
         if(key.startsWith(prefix+'hit:'))row.people.add(id);
         else row.leads++;
       }
     }
     for(const [topic,{people,leads}] of Object.entries(counts)){
       const cells=summary.querySelector('[data-topic="'+topic+'"]').cells;
       cells[1].textContent=people.size;
       cells[2].textContent=leads;
     }
     summary.querySelector('[data-scope]').textContent=storage?'Данные только в этом браузере.':'Данные только на время открытия страницы.';
   }
   summary.addEventListener('toggle',refresh);
   window.addEventListener('storage',e=>{if(e.key?.startsWith(prefix))refresh()});
   summary.querySelector('button').addEventListener('click',()=>{
     if(pending)return;
     // Начинаем новый тест с чистой формой, предыдущие итоги остаются в отчёте.
     visitor=crypto.randomUUID();
     try{storage?.setItem(prefix+'visitor',visitor)}catch{storage=null}
     f.reset();
     drafts.land=drafts.base=keys.land=keys.base=requestId=via='';
     sent=false;btn.disabled=false;out.textContent='';
     f.querySelectorAll('input,textarea').forEach(el=>{
       el.removeAttribute('aria-invalid');el.setCustomValidity('');
     });
     f.querySelectorAll('.rz-error').forEach(el=>el.textContent='');
     scenario.value='ok';
     monitor.textContent='Новый тестовый посетитель';
     const start=new URL(location.href);
     start.hash='';start.searchParams.delete('topic');
     history.replaceState(null,'',start);
     restoreRoute();
     openStage(null);
     window.scrollTo({top:0,behavior:'instant'});
   });
   refresh();
   return (topic,request)=>{
     const k=prefix+(request?'lead:'+request:'hit:'+topic+':'+visitor);
     const value=topic+'/'+visitor;
     memory.set(k,value);
     try{storage?.setItem(k,value)}catch{storage=null}
     refresh();
   };
 }
 let countEvent;
 if(qa){
   const panel=document.createElement('aside');
   panel.id='rz-qa';
   panel.innerHTML='<strong>Проверка формы · без CRM</strong><label><select aria-label="Ответ тестовой формы"><option value="ok">Тестовое подтверждение</option><option value="error">Ошибка до приёма</option><option value="lost">Потеря подтверждения</option></select></label><output aria-live="polite">Можно проверить отправку</output>';
   $('rz-intro').after(panel);scenario=panel.querySelector('select');monitor=panel.querySelector('output');
   summary=document.createElement('details');
   summary.className='ob21-summary';summary.id='obrf-report';
   summary.innerHTML=`
     <summary>Переходы к форме и заявки</summary>
     <table aria-label="Демонстрация по направлениям">
       <thead><tr><th scope="col">Тема</th><th scope="col">Перешли</th><th scope="col">Заявки</th></tr></thead>
       <tbody>
         <tr data-topic="land"><th scope="row">Разбор участка</th><td></td><td></td></tr>
         <tr data-topic="base"><th scope="row">Загрузка и продажи</th><td></td><td></td></tr>
       </tbody>
       <tfoot><tr data-topic="all"><th scope="row">Итого</th><td></td><td></td></tr></tfoot>
     </table>
     <p>Один посетитель может перейти к обеим формам. В итоге он учитывается один раз. Заявку засчитываем после тестового подтверждения.</p>
     <p data-scope></p>
     <button type="button">Начать тест за другого посетителя</button>`;
   panel.append(summary);
   countEvent=initReport();
   if(location.hash==='#obrf-report'){
     summary.open=true;
     const reveal=()=>{if(location.hash==='#obrf-report')summary.scrollIntoView({block:'start',behavior:'instant'})};
     requestAnimationFrame(reveal);
     window.addEventListener('load',reveal,{once:true});
   }
 }
 function showReceipt(row,status){
   if(!monitor)return;
   monitor.textContent=[status,row.topic,'Путь — '+[...new Set([row.first_button,row.button_place].filter(Boolean))].join(' → '),
    ...Object.entries(row.utm).map(([k,v])=>k+' = '+v),
    'ID — '+row.request_id,'Попыток — '+stats.attempts,'Тестовых записей — '+receipts.size,'Целей успеха — '+stats.success].join('\n');
 }
 function preview(data){
   const record={topic:data.topic,button_place:data.button_place,first_button:data.first_button,request_id:data.request_id,
     fields:Object.keys(data),utm:Object.fromEntries(Object.entries(data).filter(([k])=>/^utm_/i.test(k)))};
   const state=scenario?.value||'preview';
   window.dispatchEvent(new CustomEvent('ob:preview-lead',{detail:record}));
   stats.attempts++;
   const pendingRoute=route;
   setTimeout(()=>{
     if(!qa){
       fail('Демо. Поля проверены, заявка не отправлена в CRM.');
       out.className='wide rz-info';
       return;
     }
     if(state==='error'&&!receipts.has(record.request_id)){
       fail('Тестовая ошибка. Данные сохранены. Выберите подтверждение и повторите.');
       showReceipt(record,'Ошибка до приёма');
       return;
     }
     const first=!receipts.has(record.request_id);
     if(first) receipts.set(record.request_id,record);
     const saved=receipts.get(record.request_id);
     if(state==='lost'&&first){
       fail('Нет подтверждения. Повторите проверку, чтобы получить ответ по тому же номеру.');
       showReceipt(saved,'Ответ прерван');
       return;
     }
     pending=false;sent=true;btn.disabled=true;
     out.className='wide rz-info';
     out.textContent='Демо. Проверка пройдена. В CRM ничего не отправлено.';
     if(!actions.has(saved.request_id)){
       actions.set(saved.request_id,pendingRoute);stats.success++;countEvent(pendingRoute,saved.request_id);goal('ob_razbor_success');
     }
     showReceipt(saved,'Тестовое подтверждение');
   },480);
 }
 // Ошибка видна рядом с полем и остаётся, пока посетитель его не исправит.
 for(const field of f.querySelectorAll('[required]')){
   const note=document.createElement('span');
   note.className='rz-error';note.id='rz-error-'+field.name;note.setAttribute('role','alert');
   if(field.type==='checkbox') field.nextElementSibling.append(note);
   else field.after(note);
   field.setAttribute('aria-describedby',note.id);
   field.addEventListener('invalid',()=>{
     field.setAttribute('aria-invalid','true');
     note.textContent=field===contact?'Укажите телефон с кодом или электронную почту.':field.type==='checkbox'?'Подтвердите согласие на обработку данных.':'Укажите имя.';
   });
   field.addEventListener('input',()=>{
     field.removeAttribute('aria-invalid');note.textContent='';field.setCustomValidity('');
   });
 }

 function goal(name){
   if(demo)window.dispatchEvent(new CustomEvent('ob:preview-goal',{detail:{goal:name,demo:true}}));
   else if(typeof window.ym==='function')window.ym(window.mainMetrikaId||108184957,'reachGoal',name);
 }
 function mode(next){
   if(next===route)return;
   drafts[route]=$('rz-detail').parentNode.querySelector('input').value;
   route=next;
   const base=next==='base',input=$('rz-detail').parentNode.querySelector('input');
   input.name=base?'base':'plot';input.value=drafts[next];
   $('rz-title').textContent=base?'Обсудить загрузку и продажи':'Разобрать мой участок';
   $('rz-detail').textContent=base?'Название или ссылка на базу':detail;
   $('rz-intro').textContent=base?'Оставьте контакты. Уточним, как гости находят вашу базу и где теряются бронирования.':intro;
   requestId=keys[next];sent=actions.has(requestId);btn.disabled=sent;
   out.className='wide';
   out.textContent=sent?'Демо. Эта проверка уже пройдена.':demo?'Предпросмотр. Заявка не будет отправлена.':'';
   if(monitor)monitor.textContent=sent?'Тестовое подтверждение уже получено':'Ожидаем проверку';
 }
 f.addEventListener('input',()=>{
   if(!pending){
     requestId=keys[route]='';sent=false;btn.disabled=false;out.className='wide';out.textContent=demo?'Предпросмотр. Заявка не будет отправлена.':'';
   }
 });
 const stages=$('rz-stages');
 const doors=stages.querySelectorAll('[data-ob-door]');
 function openStage(key){
   for(const door of doors){
     const active=door.dataset.obDoor===key;
     const panel=$(door.getAttribute('aria-controls'));
     door.setAttribute('aria-expanded',String(active));
     panel.hidden=!active;
     panel.classList.toggle('is-open',active);
   }
 }
 for(const door of doors)door.addEventListener('click',()=>{
   openStage(door.getAttribute('aria-expanded')==='true'?null:door.dataset.obDoor);
   if(door.getBoundingClientRect().top<75)door.scrollIntoView({block:'start',behavior:'instant'});
 });
 document.addEventListener('click',e=>{
   const a=e.target.closest('a[data-rz]');if(!a)return;
   e.preventDefault();e.stopImmediatePropagation();
   const key=a.dataset.rz;
   if(key.endsWith('_hero')){goal('ob_'+key);via=key}
   if(pending)return;
     mode(key.startsWith('base')?'base':'land');
     place=key; if(!via.startsWith(route))via='';
   const hash=a.hash;
   if(hash==='#deystvuyushchaya-baza')openStage('work');
   if(qa && hash==='#razbor-uchastka'){countEvent(route)}
   const dest=new URL(location.href);
   dest.hash=hash;
   if(route==='base')dest.searchParams.set('topic','base');
   else dest.searchParams.delete('topic');
   history.pushState({rzPlace:place,rzVia:via},'',dest);
   const target=$(hash.slice(1));if(!target.matches('a,button'))target.tabIndex=-1;target.focus({preventScroll:true});const position=()=>target.scrollIntoView({block:'start',behavior:'instant'});
   position();
   requestAnimationFrame(()=>{if(location.hash===hash && document.activeElement===target && Math.abs(target.getBoundingClientRect().top-85)>12)position()});
 },true);
 function restoreRoute(){
   if(pending)return;
   const hash=location.hash;
   if(hash==='#deystvuyushchaya-baza')openStage('work');
   const base=hash==='#deystvuyushchaya-baza'||(hash==='#razbor-uchastka'&&new URL(location.href).searchParams.get('topic')==='base');
   mode(base?'base':'land');
   place=history.state?.rzPlace||'inline';
   via=history.state?.rzVia||'';
 }
 restoreRoute();
 addEventListener('popstate',restoreRoute);
 addEventListener('hashchange',restoreRoute);
 contact.oninput=()=>contact.setCustomValidity('');
 function fail(msg){pending=false;btn.disabled=false;out.className='wide error';out.textContent=msg}
 f.addEventListener('submit',e=>{
   e.preventDefault();if(sent||pending)return;
   const value=contact.value.trim(),email=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
   if(!email&&!( /^\+?[\d ()-]+$/.test(value)&&/^\d{10,15}$/.test(value.replace(/\D/g,'')) )){
     contact.setCustomValidity('Укажите телефон с кодом или адрес электронной почты.');contact.reportValidity();return;
   }
   pending=true;btn.disabled=true;out.className='wide';out.textContent='Проверяем данные…';
   requestId ||= crypto.randomUUID();keys[route]=requestId;
   const data=Object.fromEntries(new FormData(f));delete data.contact;
   data[email?'Email':'PHONE']=value;
   data.topic=$('rz-title').textContent;data.button_place=place;data.first_button=via;
   data.request_id=requestId;
   for(const [key,val] of new URLSearchParams(location.search))if(/^utm_[a-z0-9_]+$/i.test(key))data[key]=val.slice(0,500);
   if(demo){preview(data);return}
   const source=$('form1934397191'),services=source?.querySelectorAll('input[name="formservices[]"]');
   if(!services?.length||!window.t_forms__onClick){fail('Не удалось подключить форму. Попробуйте позже.');return}
   const bridge=source.cloneNode(false);bridge.id='form'+f.closest('.t-rec').id.replace('rec','');
   bridge.name=bridge.id;bridge.removeAttribute('data-success-callback');bridge.hidden=true;
   services.forEach(el=>bridge.append(el.cloneNode(true)));
   for(const [name,value] of Object.entries({...data,'tildaspec-formname':data.topic})){
     const input=document.createElement('input');Object.assign(input,{type:'hidden',name,value});bridge.append(input);
   }
   bridge.insertAdjacentHTML('beforeend','<div class="js-successbox"></div><div class="js-errorbox-all"></div><button class="t-submit" type="submit"></button>');
   f.after(bridge);
   bridge.addEventListener('submit',e=>e.preventDefault());
   bridge.addEventListener('tildaform:aftererror',()=>{bridge.remove();fail('Не удалось отправить. Проверьте контакт и попробуйте ещё раз.')},{once:true});
   bridge.addEventListener('tildaform:aftersuccess',()=>{
     if(sent)return;sent=true;actions.set(requestId,route);pending=false;out.textContent='Заявка отправлена. Мы свяжемся с вами.';goal('ob_razbor_success');bridge.remove();
   },{once:true});
   const trigger=bridge.querySelector('button');window.t_forms__onClick(trigger);trigger.click();
   setTimeout(()=>{if(bridge.isConnected&&pending)out.textContent='Ждём подтверждения отправки. Повторно отправлять не нужно.'},12000);
 });
})();
const rzVisibility=new IntersectionObserver(entries=>{
 for(const entry of entries)entry.target.toggleAttribute('data-rz-visible',entry.isIntersecting);
 document.documentElement.classList.toggle('rz-active',!!document.querySelector('[data-rz-visible]'));
});
document.querySelectorAll('.rz,.ob-doors,.rz-extra,#obp-own-bases').forEach(el=>rzVisibility.observe(el));
