(()=>{
 const f=document.querySelector('#rz-lead'), $=id=>document.getElementById(id);
 const btn=f.querySelector('button'),out=f.querySelector('output'),contact=f.elements.contact;
 const demo=f.hasAttribute('data-ob-demo-form'), drafts={land:'',base:''};
 const intro=$('rz-intro').textContent, detail=$('rz-detail').textContent;
 let route='land',place='inline',via='',pending=false,sent=false,requestId='';
 // Режим приёмки живёт только в демо. В квитанциях нет имени, контакта или текста полей.
 if(demo && location.hash==='#obrf-report'){
   const home=new URL(location.href);
   home.hash='';home.searchParams.delete('qa');
   history.replaceState(history.state,'',home);
 }
 const qa=demo && new URLSearchParams(location.search).get('qa')==='1';
 const receipts=new Map(), actions=new Map(), keys={land:'',base:''};
 const stats={attempts:0,success:0};
 let scenario,monitor;
 if(qa){
   const panel=document.createElement('aside');
   panel.id='rz-qa';
   panel.innerHTML='<strong>Проверка формы · без CRM</strong><label><select aria-label="Ответ тестовой формы"><option value="ok">Тестовое подтверждение</option><option value="error">Ошибка до приёма</option><option value="lost">Потеря подтверждения</option></select></label><output aria-live="polite">Можно проверить отправку</output>';
   $('rz-intro').after(panel);scenario=panel.querySelector('select');monitor=panel.querySelector('output');
 }
 function showReceipt(row,status){
   if(!monitor)return;
   monitor.textContent=[status,row.topic,'Путь — '+[...new Set([row.first_button,row.button_place].filter(Boolean))].join(' → '),
    ...Object.entries(row.utm).map(([k,v])=>k+' = '+v),
    'ID — '+row.request_id,'Попыток — '+stats.attempts,'Тестовых записей — '+receipts.size,'Целей успеха — '+stats.success].join('\n');
 }

 const labels = {land:'Разобрать мой участок',base:'Обсудить загрузку и продажи'};
 const phoneDigits = value => value.replace(/[^0-9]/g,'');
 const allowedPhone = value => /^\+?[0-9 ()-]+$/.test(value) && /^\d{10,15}$/.test(phoneDigits(value));
 const fields=[...f.querySelectorAll('input,textarea')];
 const pendingRoute={land:false,base:false};
 function lock(active) {
   pending=active;
   f.setAttribute('aria-busy',String(active));
   fields.forEach(x=>{x.disabled=active});
   btn.disabled=active||sent;
 }
 function status(msg,style) {
   out.className='wide '+(style||'');out.textContent=msg;
   if(out.getBoundingClientRect().bottom>innerHeight-8)out.scrollIntoView({block:'nearest'});
 }
 function fail(msg){lock(false);status(msg,'error')}
 function accept(id){
   if(!pending||id!==requestId||actions.has(id))return;
   sent=true;actions.set(id,route);stats.success++;
   pendingRoute[route]=false;
   lock(false);
   status(demo?'Тестовая заявка принята. В CRM ничего не отправлено.':'Заявка отправлена. Мы свяжемся с вами.','rz-info');
   goal('ob_razbor_success');
 }
 // Public preview stores receipts only in the open tab. No personal fields leave the page.
 async function preview(data){
   const record={topic:data.topic,button_place:data.button_place,first_button:data.first_button,request_id:data.request_id,
     fields:Object.keys(data),utm:Object.fromEntries(Object.entries(data).filter(([k])=>/^utm_/i.test(k)))};
   const state=scenario?.value||'ok';
   window.dispatchEvent(new CustomEvent('ob:preview-lead',{detail:record}));
   stats.attempts++;
   try{
     await new Promise(resolve=>setTimeout(resolve,420));
     if(state==='error'&&!receipts.has(record.request_id))throw Error();
     const first=!receipts.has(record.request_id);
     let reply={accepted:true,request_id:record.request_id};
     if(qa && typeof window.obrfTestReceiver==='function')reply=await window.obrfTestReceiver(record);
     if(!reply?.accepted||reply.request_id!==requestId)throw Error();
     if(first)receipts.set(record.request_id,record);
     const saved=receipts.get(record.request_id);
     if(state==='lost'&&first){
       pendingRoute[route]=true;
       fail('Нет подтверждения. Повторите проверку, чтобы получить ответ по тому же номеру.');
       showReceipt(saved,'Ответ прерван');return;
     }
     accept(saved.request_id);
     showReceipt(saved,'Тестовое подтверждение');
   }catch{
     fail('Не удалось отправить. Данные сохранены. Попробуйте ещё раз.');
     showReceipt(record,'Ошибка до подтверждения');
   }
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
     note.textContent=field===contact?'Введите телефон с кодом страны, от 10 до 15 цифр.':field.type==='checkbox'?'Подтвердите согласие на обработку данных.':'Укажите имя.';
   });
   field.addEventListener('input',()=>{
     field.removeAttribute('aria-invalid');note.textContent='';field.setCustomValidity('');
   });
 }

 function goal(name){
   const context={topic:labels[route],button_place:place,first_button:via||place};
   if(demo)window.dispatchEvent(new CustomEvent('ob:preview-goal',{detail:{goal:name,demo:true,...context}}));
   else if(typeof window.ym==='function')window.ym(window.mainMetrikaId||108184957,'reachGoal',name,context);
 }
 function mode(next){
   if(next===route)return;
   f.querySelectorAll('[aria-invalid]').forEach(x=>{x.removeAttribute('aria-invalid');x.setCustomValidity('')});f.querySelectorAll('.rz-error').forEach(x=>x.textContent='');
   drafts[route]=$('rz-detail').parentNode.querySelector('input').value;
   route=next;
   const base=next==='base',input=$('rz-detail').parentNode.querySelector('input');
   input.name=base?'base':'plot';input.value=drafts[next];
   $('rz-title').textContent=base?'Обсудить загрузку и продажи':'Разобрать мой участок';
   $('rz-detail').textContent=base?'Название или ссылка на базу':detail;
   $('rz-intro').textContent=base?'Оставьте контакты. Уточним, как гости находят вашу базу и где теряются бронирования.':intro;
   requestId=keys[next];sent=actions.has(requestId);btn.disabled=sent;
   out.className='wide';
   out.textContent=sent?'Демо. Эта проверка уже пройдена.':demo?'Демо. Используйте тестовые данные.':'';
   if(monitor)monitor.textContent=sent?'Тестовое подтверждение уже получено':'Ожидаем проверку';
 }
 f.addEventListener('input',()=>{
   if(!pending){
     if(!pendingRoute[route])requestId=keys[route]='';sent=false;btn.disabled=false;out.className='wide';out.textContent=demo?'Демо. Используйте тестовые данные.':'';
   }
 });

 const head=document.querySelector('#rec1855532261 .t396__artboard');
 function fitHeader() {
   const box=head?.getBoundingClientRect();
   document.documentElement.style.setProperty('--home-head',Math.ceil((box?.height||60)+10)+'px');
 }
 fitHeader();
 if(head&&window.ResizeObserver)new ResizeObserver(()=>requestAnimationFrame(fitHeader)).observe(head);
 addEventListener('resize',fitHeader,{passive:true});
 document.addEventListener('click',e=>{
   const a=e.target.closest('a[data-rz]');if(!a)return;
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
   e.preventDefault();e.stopImmediatePropagation();
   const key=a.dataset.rz;
   if(pending)return;
   if(key.endsWith('_hero'))via=key;
     mode(key.startsWith('base')?'base':'land');
     place=key; if(!via.startsWith(route))via='';
   const hash=a.hash;fitHeader();
   if(key.endsWith('_hero'))goal('ob_'+key);
   const dest=new URL(location.href);
   dest.hash=hash;
   if(route==='base')dest.searchParams.set('topic','base');
   else dest.searchParams.delete('topic');
   history.pushState({rzPlace:place,rzVia:via},'',dest);
   const target=$(hash.slice(1));if(!target.matches('a,button'))target.tabIndex=-1;target.focus({preventScroll:true});const position=()=>target.scrollIntoView({block:'start',behavior:'instant'});
   position();
   requestAnimationFrame(()=>{if(location.hash===hash && document.activeElement===target && Math.abs(target.getBoundingClientRect().top-parseFloat(getComputedStyle(target).scrollMarginTop))>4)position()});
 },true);
 function restoreRoute(){
   if(pending)return;
   const hash=location.hash;

   const base=hash==='#deystvuyushchaya-baza'||(hash==='#razbor-uchastka'&&new URL(location.href).searchParams.get('topic')==='base');
   mode(base?'base':'land');
   place=history.state?.rzPlace||'inline';
   via=history.state?.rzVia||'';
 }
 restoreRoute();
 addEventListener('popstate',restoreRoute);
 addEventListener('hashchange',restoreRoute);
 contact.oninput=()=>contact.setCustomValidity('');

 f.addEventListener('submit',e=>{
   e.preventDefault();if(sent||pending)return;
   const value=contact.value.trim();
   contact.setCustomValidity(allowedPhone(value)?'':'Введите телефон с кодом страны.');
   if(!f.checkValidity()){
     const first=f.querySelector(':invalid');first?.focus({preventScroll:true});first?.scrollIntoView({block:'center'});
     return;
   }
   requestId ||= crypto.randomUUID();keys[route]=requestId;
   const data=Object.fromEntries(new FormData(f));delete data.contact;
   data.NAME=data.NAME.trim();data.PHONE=value;
   data.topic=labels[route];data.button_place=place;data.first_button=via||place;
   data.request_id=requestId;
   for(const [key,val] of new URLSearchParams(location.search))if(/^utm_[a-z0-9_]+$/i.test(key))data[key.toLowerCase()]=val.slice(0,500);
   lock(true);out.className='wide';out.textContent='Ждём подтверждения…';
   if(demo){preview(data);return}
   if(window.OB_PREVIEW_BLOCKED){fail('Демо. Отправка отключена.');return}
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
     accept(data.request_id);bridge.remove();
   },{once:true});
   const trigger=bridge.querySelector('button');
   try{window.t_forms__onClick(trigger);trigger.click()}catch{bridge.remove();fail('Не удалось подключить форму. Введённые данные сохранены.');return}
   setTimeout(()=>{if(bridge.isConnected&&pending)out.textContent='Ждём подтверждения отправки. Повторно отправлять не нужно.'},12000);
 });
})();
const rzVisibility=new IntersectionObserver(entries=>{
 for(const entry of entries)entry.target.toggleAttribute('data-rz-visible',entry.isIntersecting);
 document.documentElement.classList.toggle('rz-active',!!document.querySelector('[data-rz-visible]'));
});
document.querySelectorAll('.rz,#rz-stages,.ob-doors,.rz-extra,#obp-own-bases').forEach(el=>rzVisibility.observe(el));
