(()=>{
 const f=document.querySelector('#rz-lead'), $=id=>document.getElementById(id);
 const btn=f.querySelector('button'),out=f.querySelector('output'),contact=f.elements.contact;
 const demo=f.hasAttribute('data-ob-demo-form'), drafts={land:'',base:''};
 const intro=$('rz-intro').textContent, detail=$('rz-detail').textContent;
 let route='land',place='inline',via='',pending=false,sent=false,requestId='';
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
   sent=false;requestId='';btn.disabled=false;out.className='wide';out.textContent=demo?'Тестовая версия. Данные не отправляются.':'';
 }
 document.addEventListener('click',e=>{
   const a=e.target.closest('a[data-rz]');if(!a)return;
   e.preventDefault();e.stopImmediatePropagation();
   const key=a.dataset.rz;
   if(key.endsWith('_hero')){goal('ob_'+key);via=key}
   if(pending)return;
     mode(key.startsWith('base')?'base':'land');
     place=key; if(!via.startsWith(route))via='';
   const hash=a.hash;
   const dest=new URL(location.href);
   dest.hash=hash;
   if(route==='base')dest.searchParams.set('topic','base');
   else dest.searchParams.delete('topic');
   history.pushState({rzPlace:place,rzVia:via},'',dest);
   const target=$(hash.slice(1));if(target.tagName!=='A')target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'start'});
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
 function fail(msg){pending=false;btn.disabled=false;out.className='wide error';out.textContent=msg}
 f.addEventListener('submit',e=>{
   e.preventDefault();if(sent||pending)return;
   const value=contact.value.trim(),email=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
   if(!email&&!( /^\+?[\d ()-]+$/.test(value)&&/^\d{10,15}$/.test(value.replace(/\D/g,'')) )){
     contact.setCustomValidity('Укажите телефон с кодом или адрес электронной почты.');contact.reportValidity();return;
   }
   pending=true;btn.disabled=true;out.className='wide';out.textContent='Проверяем данные…';
   requestId ||= crypto.randomUUID();
   const data=Object.fromEntries(new FormData(f));delete data.contact;
   data[email?'Email':'PHONE']=value;
   data.topic=$('rz-title').textContent;data.button_place=place;data.first_button=via;
   data.request_id=requestId;
   for(const [key,val] of new URLSearchParams(location.search))if(/^utm_[a-z0-9_]+$/i.test(key))data[key]=val.slice(0,500);
   if(demo){
     window.dispatchEvent(new CustomEvent('ob:preview-lead',{detail:{fields:Object.keys(data),topic:data.topic,button_place:place,first_button:via,request_id:requestId}}));
     setTimeout(()=>fail('Демо. Поля проверены, заявка не отправлена в CRM.'),650);return;
   }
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
     if(sent)return;sent=true;pending=false;out.textContent='Заявка отправлена. Мы свяжемся с вами.';goal('ob_razbor_success');bridge.remove();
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
