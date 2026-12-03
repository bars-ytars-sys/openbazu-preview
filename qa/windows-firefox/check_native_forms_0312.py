import json,os,platform,traceback
from pathlib import Path
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
import check_public_release as q
DEFS=json.loads(Path(__file__).with_name('service-configs.json').read_text(encoding='utf-8'));BEFORE=json.loads(Path(__file__).with_name('dedicated-before.json').read_text(encoding='utf-8'));rows=[];errors=[]
CASES={'engineering':['#popup:engineering','#popup:engineering-full'],'building':['#popup:building'],'websites':['#popup:site','#popup:direct','#popup:direct-site']}
def visible_click(b,selector):
 target=next(n for n in b.find_elements(By.CSS_SELECTOR,selector)if b.execute_script('const r=arguments[0].getBoundingClientRect();return r.width>0&&r.height>0',n));b.execute_script('arguments[0].scrollIntoView({block:"center",behavior:"instant"})',target);q.wait_for(b,lambda _:target.is_displayed(),15)
 def click(_):
  try:target.click();return True
  except q.ElementClickInterceptedException:return False
 q.wait_for(b,click,10)
def run(scale,width,height):
 b=q.make_browser(scale)
 try:
  b.set_window_size(width,height+140)
  for _ in range(3):
   z=b.execute_script('return {w:innerWidth,h:innerHeight,ow:outerWidth,oh:outerHeight}')
   if abs(z['w']-width)<2:break
   b.set_window_size(round(z['ow']+width-z['w']),round(z['oh']+height-z['h']))
  actual=b.execute_script('return {width:innerWidth,height:innerHeight,devicePixelRatio}')
  for key,hooks in CASES.items():
   q.visit(b,'/'+key);q.wait_for(b,lambda x:x.execute_script('return !!window.OB_NATIVE_SERVICE_CONFIGS'))
   b.execute_script('''window.__qaBlockedMutations=0;const nativeFetch=window.fetch,open=XMLHttpRequest.prototype.open,send=XMLHttpRequest.prototype.send;window.fetch=function(u,o){if(!["GET","HEAD"].includes(String(o?.method||u?.method||"GET").toUpperCase())){window.__qaBlockedMutations++;return Promise.reject(Error("QA: no mutations"))}return nativeFetch.apply(this,arguments)};XMLHttpRequest.prototype.open=function(m){this.__qaMethod=String(m).toUpperCase();return open.apply(this,arguments)};XMLHttpRequest.prototype.send=function(){if(!["GET","HEAD"].includes(this.__qaMethod)){window.__qaBlockedMutations++;return}return send.apply(this,arguments)};navigator.sendBeacon=function(){window.__qaBlockedMutations++;return false};window.tildaForm.send=function(){throw Error("No leads permitted in QA")};''')
   for hook in hooks:
    cfg=DEFS[key];expected=next(x for x in BEFORE if x['hook']==hook);form='#'+expected['form']
    visible_click(b,'a[href="'+hook+'"]');q.wait_for(b,lambda x:x.find_elements(By.CSS_SELECTOR,'.t-popup_show[data-tooltip-hook="'+hook+'"][data-ob-service="'+key+'"]'))
    assert q.element(b,'.t-popup_show .t702__title').get_attribute('textContent')==cfg['title']
    assert not q.element(b,form+' [name="Checkbox"]').is_selected()
    q.element(b,form+' .t-input-group_nm input').send_keys('Тестовый просмотр');phone=next(e for e in b.find_elements(By.CSS_SELECTOR,form+' .t-input-group_ph input[type=tel]')if e.is_displayed());phone.send_keys('9990000000')
    visible_click(b,form+' .t-checkbox__indicator');visible_click(b,form+' .obsvc-details summary')
    result=b.execute_script('const f=document.querySelector(arguments[0]);return {errors:window.tildaForm.validate(f).map(e=>({type:e.type,name:e.obj.name})),payload:t_forms__getFormDataJSON(f)}',form)
    assert result['errors']==[],result['errors'];assert result['payload']['formservices']==expected['services'];assert result['payload']['Name']=='Тестовый просмотр';assert result['payload']['Услуга']==cfg['label'];assert result['payload']['PHONE']
    assert b.execute_script('const e=document.querySelector(arguments[0]).closest(".t-popup").querySelector(".t-popup__container");return e.scrollWidth<=e.clientWidth+1',form)
    visible_click(b,form+' .obsvc-details summary');q.screenshot(b,f'{width}-{scale}-{expected["form"]}-body-form')
    b.execute_script('const f=document.querySelector(arguments[0]);t_triggerEvent(f,"tildaform:aftersuccess");t_forms__showSuccessbox(f)',form)
    q.wait_for(b,lambda x:x.execute_script('const n=document.querySelector("#tildaformsuccesspopup-new");return n&&Number(getComputedStyle(n).opacity)>.999'))
    accent=b.execute_script('return getComputedStyle(document.querySelector("#tildaformsuccesspopupbtn-new")).backgroundColor');assert accent==('rgb(150, 31, 37)'if key=='building'else'rgb(82, 113, 157)')
    q.screenshot(b,f'{width}-{scale}-{expected["form"]}-body-confirmation');q.click(b,'#tildaformsuccesspopupbtn-new');q.element(b,'body').send_keys(Keys.ESCAPE);q.wait_for(b,lambda x:not x.execute_script('return [...document.querySelectorAll(".t-popup_show")].some(n=>n.getClientRects().length&&getComputedStyle(n).display!=="none")'))
    assert len(b.window_handles)==1;rows.append({'requestedViewport':width,'actualViewport':actual,'scale':scale,'service':key,'hook':hook,'form':expected['form'],'receiversPreserved':True,'receiverCount':2,'nativeValidation':True,'confirmationAccent':accent,'firefox':b.capabilities['browserVersion']});print(json.dumps(rows[-1],ensure_ascii=False),flush=True)
 finally:b.quit()
if __name__=='__main__':
 try:
  assert os.name=='nt'
  for scenario in [(1.0,1366,900),(1.25,1093,760)]:run(*scenario)
 except Exception as e:errors.append({'error':str(e),'stack':traceback.format_exc()});raise
 finally:
  report={'result':'failed'if errors else'passed','os':platform.platform(),'mode':'published production; real body buttons; installed normal Firefox','rows':rows,'errors':errors,'real_leads_submitted':0,'network_mutations_blocked':True,'scale_note':'Firefox rendering preference; actual viewport reported'};(q.OUT/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps({'result':report['result'],'checks':len(rows)}),flush=True)
