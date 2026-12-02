import os,json,platform,traceback
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
import check_public_release as q
rows=[];errors=[]
def run(scale,width,height):
 b=q.make_browser(scale)
 try:
  b.set_window_size(width,height+140)
  for _ in range(3):
   z=b.execute_script('return {w:innerWidth,h:innerHeight,ow:outerWidth,oh:outerHeight}')
   if abs(z['w']-width)<2:break
   b.set_window_size(round(z['ow']+width-z['w']),round(z['oh']+height-z['h']))
  q.visit(b,'/');q.wait_for(b,lambda x:x.find_elements(By.CSS_SELECTOR,'#obp-own-bases'))
  assert b.execute_script('return document.forms.length')==16
  assert not b.execute_script('return !!window.OB_DEMO_OPEN')
  hero=b.execute_script('const e=document.querySelector(".obp2611");return {bg:getComputedStyle(e).backgroundImage,mobile:matchMedia("(max-width:639px)").matches,color:getComputedStyle(e.querySelector("h1")).color}')
  if hero['mobile']:assert 'linear-gradient' in hero['bg'] and hero['color']=='rgb(49, 58, 57)'
  q.screenshot(b,f'{width}-{scale}-hero')
  for ident,count,title in [('own-br',17,'Берёзовая роща'),('own-bp',20,'Барские поля')]:
   q.click(b,f'#obp-own-bases .obc26-cover[data-rv-gallery="{ident}"]');q.wait_for(b,lambda x:x.find_elements(By.CSS_SELECTOR,f'.rv-gallery[data-project="{ident}"]'))
   assert len(b.find_elements(By.CSS_SELECTOR,'.rv-own-story li'))==4
   assert len(b.find_elements(By.CSS_SELECTOR,'.rv-gallery__thumbs button'))==count
   q.wait_for(b,lambda x:x.execute_script('const i=document.querySelector(".rv-gallery__stage img");return i.complete&&i.naturalWidth>0'))
   assert 'Александра Резниченко' in q.element(b,'.rv-gallery__description').text
   q.click(b,'.rv-gallery__stage');q.wait_for(b,lambda x:x.find_elements(By.CSS_SELECTOR,'.rv-lightbox'))
   q.element(b,'body').send_keys(Keys.ESCAPE);q.wait_for(b,lambda x:not x.find_elements(By.CSS_SELECTOR,'.rv-lightbox'))
   if ident=='own-bp':
    q.click(b,'[data-rv-photo="own-bp:9"]');q.wait_for(b,lambda x:'bp-bedroom-linen-0212.webp' in q.element(x,'.rv-gallery__stage img').get_attribute('src'))
   q.screenshot(b,f'{width}-{scale}-{ident}-gallery')
   q.click(b,'.rv-gallery__actions [data-rv-request]');q.wait_for(b,lambda x:x.find_elements(By.CSS_SELECTOR,'.t-popup_show form'))
   assert not b.find_elements(By.CSS_SELECTOR,'.rv-overlay')
   contains=b.execute_script('return [...document.querySelector(".t-popup_show form").elements].some(x=>String(x.value||"").includes(arguments[0]))',title);assert contains
   q.screenshot(b,f'{width}-{scale}-{ident}-native-form');q.click(b,'.t-popup_show .t-popup__close-wrapper');q.wait_for(b,lambda x:not x.find_elements(By.CSS_SELECTOR,'.t-popup_show'))
   q.click(b,f'#obp-own-bases [data-rv-photo="{ident}:1"]');q.wait_for(b,lambda x:''.join(q.element(x,'.rv-gallery__counter').text.split())==f'2/{count}');q.element(b,'body').send_keys(Keys.ESCAPE)
   external_verified=False
   if width==1366:
    q.click(b,f'#obp-own-bases .obc26-cover[data-rv-gallery="{ident}"]');q.wait_for(b,lambda x:x.find_elements(By.CSS_SELECTOR,f'.rv-gallery[data-project="{ident}"]'))
    original=b.current_window_handle;handles=set(b.window_handles);q.click(b,'.rv-gallery__actions a')
    q.wait_for(b,lambda x:len(x.window_handles)>len(handles)or any(e.is_displayed()for e in x.find_elements(By.CSS_SELECTOR,'.ob-уход__ещё')))
    assert not b.find_elements(By.CSS_SELECTOR,'.rv-overlay')
    if len(b.window_handles)==len(handles):q.click(b,'.ob-уход__ещё')
    q.wait_for(b,lambda x:len(x.window_handles)>len(handles));dest=next(x for x in b.window_handles if x not in handles);b.switch_to.window(dest)
    q.wait_for(b,lambda x:x.find_elements(By.CSS_SELECTOR,'h1'));expected='ecobr.ru' if ident=='own-br' else 'barskie-polya.ru';assert expected in b.current_url;b.close();b.switch_to.window(original);external_verified=True
   rows.append({'viewport':width,'scale':scale,'id':ident,'photos':count,'native_form_topic_verified':contains,'external_gallery_site_verified':external_verified,'hero':hero,'firefox':b.capabilities['browserVersion']})
  assert b.execute_script('return document.documentElement.scrollWidth<=innerWidth+1')
  assert len(b.window_handles)==1
 finally:b.quit()
if __name__=='__main__':
 try:
  assert os.name=='nt'
  for scenario in [(1.0,1366,900),(1.25,1093,760),(1.0,390,844)]:run(*scenario)
 except Exception as e:errors.append({'error':str(e),'stack':traceback.format_exc()});raise
 finally:
  report={'result':'failed'if errors else'passed','os':platform.platform(),'mode':'published production; installed normal Firefox','rows':rows,'errors':errors,'real_leads_submitted':0,'scale_note':'Firefox rendering preference, not Windows display setting'};(q.OUT/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps({'result':report['result'],'checks':len(rows)}),flush=True)
