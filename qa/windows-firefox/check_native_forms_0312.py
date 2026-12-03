import json,os,platform,traceback
from pathlib import Path
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
import check_public_release as q
DEFS=json.loads(Path(__file__).with_name('service-configs.json').read_text(encoding='utf-8'));rows=[];errors=[]
def run(scale,width,height):
 b=q.make_browser(scale)
 try:
  b.set_window_size(width,height+140)
  for _ in range(3):
   z=b.execute_script('return {w:innerWidth,h:innerHeight,ow:outerWidth,oh:outerHeight}')
   if abs(z['w']-width)<2:break
   b.set_window_size(round(z['ow']+width-z['w']),round(z['oh']+height-z['h']))
  for key,cfg in DEFS.items():
   q.visit(b,'/'+key);q.wait_for(b,lambda x:x.execute_script('return !!window.OB_NATIVE_SERVICE_CONFIGS'))
   b.execute_script('window.__qaBlockedSend=0;window.tildaForm.send=function(){window.__qaBlockedSend++;throw Error("No network submission permitted in QA")};')
   required=b.execute_script('return [...document.querySelectorAll("#form1934397191 [data-tilda-req=\\"1\\"]")].map(n=>n.name)')
   assert set(required)=={'NAME','PHONE','Checkbox'}
   q.click(b,'#t-header a[href="#popup:zayavka"]');q.wait_for(b,lambda x:x.find_elements(By.CSS_SELECTOR,f'.t-popup_show[data-ob-service="{key}"]'))
   q.wait_for(b,lambda x:x.execute_script('return Number(getComputedStyle(document.querySelector(".t-popup_show")).opacity)>.999'))
   assert q.element(b,'.t-popup_show .t702__title').get_attribute('textContent')==cfg['title']
   assert q.element(b,'.t-popup_show .t702__descr').get_attribute('textContent')==cfg['intro']
   q.element(b,'#form1934397191 [name="NAME"]').send_keys('Тестовый просмотр')
   phones=b.find_elements(By.CSS_SELECTOR,'#form1934397191 input[type=tel]');phone=next(e for e in phones if e.is_displayed());phone.send_keys('9990000000')
   q.click(b,'.t-popup_show .t-input-group_cb .t-checkbox__indicator')
   q.click(b,'.t-popup_show .obsvc-details summary')
   validation=b.execute_script('return window.tildaForm.validate(document.querySelector("#form1934397191")).map(e=>({type:e.type,name:e.obj.name}))');assert validation==[],validation
   payload=b.execute_script('return t_forms__getFormDataJSON(document.querySelector("#form1934397191"))')
   assert payload['Услуга']==cfg['label'] and payload['Запрошенная услуга']==cfg['label']
   assert len(payload['formservices'])==3 and payload['NAME']=='Тестовый просмотр' and payload['PHONE']
   assert 'Email'not in payload and 'НА КАКОМ ВЫ ЭТАПЕ?'not in payload
   q.click(b,'.t-popup_show .obsvc-details summary')
   assert b.execute_script('const e=document.querySelector(".t-popup_show .t-popup__container");return e.scrollWidth<=e.clientWidth+1')
   q.screenshot(b,f'{width}-{scale}-{key}-native-form')
   message=b.execute_script('const f=document.querySelector("#form1934397191");t_triggerEvent(f,"tildaform:aftersuccess");return f.querySelector(".js-successbox").getAttribute("data-success-message")')
   assert cfg['success']in message
   b.execute_script('t_forms__showSuccessbox(document.querySelector("#form1934397191"))')
   q.wait_for(b,lambda x:any(n.is_displayed()for n in x.find_elements(By.CSS_SELECTOR,f'[data-ob-service-success="{key}"]')))
   accent=b.execute_script('return getComputedStyle(document.querySelector("#tildaformsuccesspopupbtn-new")).backgroundColor')
   assert accent==('rgb(150, 31, 37)'if key=='building'else'rgb(82, 113, 157)'),accent
   q.screenshot(b,f'{width}-{scale}-{key}-native-confirmation')
   assert b.execute_script('return window.__qaBlockedSend')==0
   assert len(b.window_handles)==1
   rows.append({'viewport':width,'scale':scale,'service':key,'nativeValidation':True,'receiverCount':3,'confirmationRenderedLocally':True,'confirmationAccent':accent,'realLeadsSubmitted':0,'firefox':b.capabilities['browserVersion']});print(json.dumps(rows[-1],ensure_ascii=False),flush=True)
 finally:b.quit()
if __name__=='__main__':
 try:
  assert os.name=='nt'
  for scenario in [(1.0,1366,900),(1.25,1093,760),(1.0,390,844)]:run(*scenario)
 except Exception as e:errors.append({'error':str(e),'stack':traceback.format_exc()});raise
 finally:
  report={'result':'failed'if errors else'passed','os':platform.platform(),'mode':'published production; installed normal Firefox','rows':rows,'errors':errors,'real_leads_submitted':0,'confirmation_check':'native event and native renderer only; no backend success or CRM delivery claimed','scale_note':'Firefox rendering preference, not Windows display setting'};(q.OUT/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps({'result':report['result'],'checks':len(rows)}),flush=True)
