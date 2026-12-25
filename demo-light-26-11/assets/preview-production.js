/* Preview transport only. Page markup, fonts and native Tilda forms come from production. */
(function(){
 'use strict';
 const base=new URL('../',document.currentScript.src),origin='https://xn--80abtjtnmcm9em.xn--p1ai',routes={
  '/':'index.html','/cases':'cases.html','/building':'building.html','/engineering':'engineering.html',
  '/consultations':'consultations.html','/materials':'materials.html','/services':'services.html',
  '/shop-projects':'shop-projects.html','/websites':'websites.html','/promotion':'websites.html',
  '/privacy':'privacy.html','/about':'about.html','/club':'club.html','/news':'news.html',
  '/blog':'blog.html','/house-design':'house-design.html'
 };
 window.LD_BASE=base.href;
 const release=new URL(location.href).searchParams.get('v')||new URL(document.currentScript.src).searchParams.get('v')||'prod-sync-28';
 window.LD_URL=function(path){const u=new URL(path,origin),key=u.pathname.replace(/\/+$/,'')||'/';if(!routes[key])return null;const target=new URL(routes[key]+u.search+u.hash,base);target.searchParams.set('v',release);return target.href};
 const blocked=[];window.OB_PREVIEW_BLOCKED=blocked;
 function note(kind,url){blocked.push({kind,url:String(url||'')})}
 function toast(){
  let n=document.getElementById('ob-preview-notice');
  if(!n){n=document.createElement('div');n.id='ob-preview-notice';n.setAttribute('role','status');n.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;width:max-content;max-width:calc(100% - 32px);box-sizing:border-box;padding:14px 20px;border-radius:14px;background:#313a39;color:#fffffb;font:16px/1.4 TildaSans,Arial,sans-serif;box-shadow:0 6px 24px #0002';document.body.appendChild(n)}
  n.textContent='Демо: заявка не отправляется.';n.hidden=false;clearTimeout(n._timer);n._timer=setTimeout(()=>n.hidden=true,3500);
 }
 const fetchOriginal=window.fetch.bind(window);
 window.fetch=function(input,options){const method=String(options?.method||input?.method||'GET').toUpperCase();if(!['GET','HEAD'].includes(method)){note('fetch',input?.url||input);return Promise.resolve(new Response('{"demoBlocked":true}',{status:400,headers:{'Content-Type':'application/json'}}))}return fetchOriginal(input,options)};
 const open=XMLHttpRequest.prototype.open,send=XMLHttpRequest.prototype.send;
 XMLHttpRequest.prototype.open=function(method,url){this._obPreviewBlocked=!['GET','HEAD'].includes(String(method).toUpperCase());this._obPreviewURL=url;return open.apply(this,arguments)};
 XMLHttpRequest.prototype.send=function(){if(this._obPreviewBlocked){note('xhr',this._obPreviewURL);return}return send.apply(this,arguments)};
 navigator.sendBeacon=function(url){note('beacon',url);return false};
 HTMLFormElement.prototype.submit=function(){note('form',this.action);toast()};
 window.addEventListener('submit',e=>{if(e.target.matches('[data-ob-demo-form]'))return;e.preventDefault();e.stopImmediatePropagation();note('form',e.target.action);toast()},true);
 window.addEventListener('click',e=>{
  if(window.OB_DEMO_REQUEST_TRIGGER?.(e))return;
  const submit=e.target.closest?.('form button[type="submit"],form input[type="submit"],form .t-submit');
  if(submit?.closest('[data-ob-demo-form]'))return;
  if(submit){e.preventDefault();e.stopImmediatePropagation();note('form-click',submit.form?.action);toast();return}
  const a=e.target.closest?.('a[href]');if(!a)return;const href=a.getAttribute('href');
  if(!href||href.startsWith('#')||/^(tel:|mailto:|javascript:)/i.test(href))return;
  let u;try{u=new URL(href,location.href)}catch{return}
  if(u.origin===origin||(u.origin===location.origin&&(routes[u.pathname.replace(/\/+$/,'')||'/']||!u.pathname.startsWith(base.pathname)))){const target=window.LD_URL(u.pathname+u.search+u.hash);if(target)a.href=target}
 },true);
 const demoStyle=document.createElement('link');demoStyle.rel='stylesheet';demoStyle.href=new URL('assets/request-demos-0212.css',base);document.head.appendChild(demoStyle);
 const demoScript=document.createElement('script');demoScript.src=new URL('assets/request-demos-0212.js?v=feedback-0312',base);document.head.appendChild(demoScript);
 // Тот же пересчёт Zero Block, что и на главной демо.
 function initHeader(){
   if(!document.getElementById('rec1855532261') || document.querySelector('script[src*="preview-header.js"]'))return;
   const script=document.createElement('script');
   script.src=new URL('assets/preview-header.js?v=pc25',base);
   document.head.appendChild(script);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initHeader,{once:true});
 else initHeader();
})();
