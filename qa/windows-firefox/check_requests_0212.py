import os,json,platform,time
from pathlib import Path
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
import check_public_release as q
q.ORIGIN='https://bars-ytars-sys.github.io/openbazu-preview/demo-light-26-11'
services=['consultations','engineering','building','websites','shop-projects','house-design','materials','club'];rows=[];errors=[]
def run(scale,width,height):
 b=q.make_browser(scale)
 try:
  b.set_window_size(width,height+140)
  for _ in range(3):
   z=b.execute_script('return {w:innerWidth,h:innerHeight,ow:outerWidth,oh:outerHeight}')
   if abs(z['w']-width)<2:break
   b.set_window_size(round(z['ow']+width-z['w']),round(z['oh']+height-z['h']))
  q.visit(b,'/review-02-12.html');q.wait_for(b,lambda x:len(x.find_elements(By.CSS_SELECTOR,'.request-card'))==8)
  for key in services:
   q.click(b,f'[data-ob-demo-service="{key}"]');q.wait_for(b,lambda x:x.find_elements(By.CSS_SELECTOR,'.obrd-dialog form'))
   title=q.element(b,'.obrd-title').get_attribute('textContent');expected=b.execute_script('return window.OB_REQUEST_DEMOS[arguments[0]]',key);assert title==expected['title']
   q.click(b,'.obrd-dialog button[type=submit]');assert b.find_elements(By.CSS_SELECTOR,'.obrd-dialog form')
   q.element(b,'.obrd-dialog [name="Имя"]').send_keys('Тестовый просмотр');q.element(b,'.obrd-dialog [name="Телефон"]').send_keys('+7 999 000 00 00');q.click(b,'.obrd-dialog [name="Согласие"]');q.click(b,'.obrd-dialog button[type=submit]')
   q.wait_for(b,lambda x:x.find_elements(By.CSS_SELECTOR,'.obrd-success-text'));success=q.element(b,'.obrd-success-text').get_attribute('textContent');assert success==expected['success']
   q.screenshot(b,f'{width}-{scale}-{key}-confirmation');q.element(b,'body').send_keys(Keys.ESCAPE);q.wait_for(b,lambda x:not x.find_elements(By.CSS_SELECTOR,'.obrd-overlay'))
   rows.append({'viewport':width,'scale':scale,'service':key,'title':title,'confirmation':success,'browser':b.capabilities['browserVersion']})
  q.visit(b,'/index.html#gallery-own-br');q.wait_for(b,lambda x:x.find_elements(By.CSS_SELECTOR,'.rv-gallery[data-project="own-br"]'))
  assert len(b.find_elements(By.CSS_SELECTOR,'.rv-own-story li'))==4;q.screenshot(b,f'{width}-{scale}-br-story');q.element(b,'body').send_keys(Keys.ESCAPE)
  q.click(b,'#obp-own-bases [data-rv-gallery="own-bp"]');q.wait_for(b,lambda x:x.find_elements(By.CSS_SELECTOR,'.rv-gallery[data-project="own-bp"]'));assert len(b.find_elements(By.CSS_SELECTOR,'.rv-own-story li'))==4;q.screenshot(b,f'{width}-{scale}-bp-story');assert len(b.window_handles)==1
  assert b.execute_script('return document.documentElement.scrollWidth<=innerWidth+1')
 finally:b.quit()
if __name__=='__main__':
 try:
  assert os.name=='nt'
  for x in [(1.0,1366,900),(1.25,1093,760),(1.0,390,844)]:run(*x)
 except Exception as e:
  import traceback
  errors.append({'error':str(e),'stack':traceback.format_exc()});raise
 finally:
  report={'result':'failed'if errors else'passed','os':platform.platform(),'mode':'published demo; installed normal Firefox','rows':rows,'errors':errors,'real_leads_submitted':0,'tilda_changes':0,'scale_note':'Firefox rendering preference, not Windows display setting'};(q.OUT/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps({'result':report['result'],'service_scenarios':len(rows)}),flush=True)
