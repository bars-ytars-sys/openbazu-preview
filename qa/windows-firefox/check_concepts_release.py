import os,json,time,platform
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
import check_public_release as q
R=[];E=[]
def wait(b,f):return q.wait_for(b,f,30)
def offer(b):
 time.sleep(.4)
 n=b.find_elements(By.CSS_SELECTOR,'.ob-уход:not([hidden])')
 if n and n[0].is_displayed():q.click(b,'.ob-уход:not([hidden]) .ob-уход__ещё')
def cases(b):
 wait(b,lambda x:x.current_url.split('?')[0].split('#')[0].rstrip('/')==q.ORIGIN+'/cases');wait(b,lambda x:x.find_elements(By.CSS_SELECTOR,'body.obp-ready'))
 assert 'Проекты, созданные нашей командой' in q.element(b,'#obc26-portfolio h1').get_attribute('textContent')
 ids=b.execute_script("return [...document.querySelectorAll('#obp-project-grid>article')].map(n=>n.querySelector('[data-rv-gallery]').dataset.rvGallery)")
 assert len(ids)==15 and ids[-2:]==['concept-1','concept-2'],ids
 assert len(b.find_elements(By.CSS_SELECTOR,'form'))==16
 assert not b.find_elements(By.CSS_SELECTOR,'#obp-own-bases,[data-tooltip-hook^="#case"]')
 return ids
def run(scale,w,h):
 b=q.make_browser(scale)
 try:
  b.set_window_size(w,h+140)
  for _ in range(3):
   s=b.execute_script('return {w:innerWidth,h:innerHeight,ow:outerWidth,oh:outerHeight}')
   if abs(s['w']-w)<2:break
   b.set_window_size(round(s['ow']+w-s['w']),round(s['oh']+h-s['h']))
  q.visit(b,'/');wait(b,lambda x:x.find_elements(By.CSS_SELECTOR,'#ob-concepts-shared-3011'))
  assert b.execute_script("return [...document.querySelectorAll('#rec4637216901 .ob-cnn,#rec4637216901 .rv-project')].map(n=>n.dataset.obSelectedConcept)")==['north','yalla','istra']
  gap=b.execute_script("return document.querySelector('#rec4639792501 #obRegSec .ob-label').getBoundingClientRect().top-document.querySelector('#rec4637216901 .ob-кейс-cta').getBoundingClientRect().bottom");assert 0<=gap<85,gap
  q.click(b,'#rec4634304401 [data-ob-door="zem"]');q.click(b,'#rec4634304401 [data-ob-panel-action="zem"]');offer(b);ids=cases(b)
  q.click(b,'#obp-project-grid [data-rv-gallery="istra"]');wait(b,lambda x:x.find_elements(By.CSS_SELECTOR,'.rv-gallery[data-project="istra"]'))
  wait(b,lambda x:x.execute_script("const i=document.querySelector('.rv-gallery__stage img');return !!i&&i.complete&&i.naturalWidth>0"));q.click(b,'[data-rv-zoom]');wait(b,lambda x:x.find_elements(By.CSS_SELECTOR,'.rv-lightbox'));q.screenshot(b,f'{w}-{scale}-full-photo');q.element(b,'body').send_keys(Keys.ESCAPE);wait(b,lambda x:not x.find_elements(By.CSS_SELECTOR,'.rv-lightbox'))
  q.click(b,'.rv-overlay [data-rv-request="istra"]');wait(b,lambda x:x.find_elements(By.CSS_SELECTOR,'.t-popup_show[data-tooltip-hook="#popup:zayavka"]'));topic=q.element(b,'.t-popup_show input[name="Запрошенная услуга"]').get_attribute('value');assert 'Истринском районе' in topic;q.close_form(b)
  
  if scale==1.0 and w==1366:q.visit(b,'/cases#case1');cases(b);q.visit(b,'/cases?v=photo-11-26');cases(b)
  q.visit(b,'/building');wait(b,lambda x:x.find_elements(By.CSS_SELECTOR,'#ob-concepts-shared-3011'));assert b.find_elements(By.CSS_SELECTOR,'#ob-building-title-center-3011')
  assert b.execute_script("return [...document.querySelectorAll('#rec3778830701 .ob-cnn,#rec3778830701 .rv-project')].map(n=>n.dataset.obSelectedConcept)")==['north','yalla','istra']
  q.click(b,'#rec3778830701 .ob-all-cases');offer(b);cases(b);assert len(b.window_handles)==1
  
  if scale==1.0 and w==1366:b.switch_to.new_window('tab');q.visit(b,'/cases');cases(b);b.close();b.switch_to.window(b.window_handles[0])
  q.screenshot(b,f'{w}-{scale}-cases')
  R.append({'scale':scale,'viewport':b.execute_script('return {w:innerWidth,h:innerHeight,dpr:devicePixelRatio,platform:navigator.platform}'),'version':b.capabilities['browserVersion'],'actual_stage_destination':q.ORIGIN+'/cases','case_order':ids,'partner_gap':gap,'request_topic':topic,'new_tab':True,'old_hash':True,'old_version_query':True})
 except Exception:
  q.screenshot(b,f'failure-{w}-{scale}')
  state=b.execute_script("return {url:location.href,modified:document.lastModified,title:document.title,release:!!document.getElementById('ob-concepts-shared-3011'),text:document.body.innerText.slice(0,400)}")
  (q.OUT/f'failure-{w}-{scale}.json').write_text(json.dumps(state,ensure_ascii=False,indent=2),encoding='utf-8')
  raise
 finally:b.quit()
if __name__=='__main__':
 try:
  assert os.name=='nt'
  for args in [(1.0,1366,900),(1.25,1093,760),(1.0,390,844)]:run(*args)
 except Exception as e:
  import traceback
  E.append({'error':str(e),'stack':traceback.format_exc()});raise
 finally:
  report={'result':'failed' if E else 'passed','platform':platform.platform(),'runner':os.environ.get('WINDOWS_QA_RUNNER'),'browser_mode':'normal Firefox window','rows':R,'errors':E,'real_leads_submitted':0,'site_changes':0,'scale_note':'Firefox render scale, not physical Windows display scaling'};(q.OUT/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps({'result':report['result'],'scenarios':len(R),'errors':len(E)}),flush=True)
