import json,os,platform,time
from pathlib import Path
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
import check_public_release as q
MODE=Path(__file__).with_name('building-mode.txt').read_text().strip()
CSS=Path(__file__).with_name('building-heading.css').read_text()
rows=[];errors=[]
def run(scale,width,height):
 b=q.make_browser(scale)
 try:
  b.set_window_size(width,height+140)
  for _ in range(3):
   z=b.execute_script('return {w:innerWidth,h:innerHeight,ow:outerWidth,oh:outerHeight}')
   if abs(z['w']-width)<2:break
   b.set_window_size(round(z['ow']+width-z['w']),round(z['oh']+height-z['h']))
  q.visit(b,'/building')
  if MODE=='candidate':
   b.execute_script("const s=document.createElement('style');s.textContent=arguments[0];document.head.append(s);document.querySelector('#rec3778830701').after(document.querySelector('#rec3776403901'));",CSS)
  time.sleep(.5)
  state=b.execute_script('''const root=document.querySelector('#rec1989914461'),h=root.querySelector('h1'),t=h.firstChild,text=t.textContent.toLowerCase(),rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom}},word=w=>{const i=text.indexOf(w),r=document.createRange();r.setStart(t,i);r.setEnd(t,i+w.length);return rect(r)},pic=root.querySelector('[data-elem-id="1780865469656000002"] .tn-atom'),s=getComputedStyle(pic);return{url:location.href,words:['строительство','баз','отдыха'].map(word),desktop:matchMedia('(min-width:960px)').matches,forms:document.forms.length,overflow:document.documentElement.scrollWidth-innerWidth,photo:{image:s.backgroundImage,size:s.backgroundSize,position:s.backgroundPosition},next:document.querySelector('#rec3778830701').nextElementSibling.id,copy:rect(root.querySelector('[data-elem-id="1772576967362000008"]')),hero:rect(root),titleAlign:getComputedStyle(h).textAlign,viewport:{w:innerWidth,h:innerHeight,dpr:devicePixelRatio,platform:navigator.platform}}''')
  assert state['forms']==16 and state['overflow']<=1,state
  assert state['next']=='rec3776403901',state
  assert state['copy']['bottom']<=state['hero']['bottom']+2,state
  assert 'stroyka-komanda-2k-flagi.webp'in state['photo']['image']and state['photo']['size']=='cover',state
  if state['desktop']:
   a,base,rest=state['words'];assert base['y']>a['y']and abs(base['y']-rest['y'])<2,state
   assert state['titleAlign']=='center'and state['photo']['position']=='42% 55%',state
  q.screenshot(b,f'{MODE}-{width}-{scale}-hero')
  cards=b.find_elements(By.CSS_SELECTOR,'#rec3776403901 [data-ютуб]');assert len(cards)==3
  players=[]
  for i in range(3):
   q.click(b,f'#rec3776403901 [data-ютуб]:nth-child({i+1})')
   q.wait_for(b,lambda x:x.find_elements(By.CSS_SELECTOR,'#ob-lupa-yt.открыт iframe'))
   frame=q.element(b,'#ob-lupa-yt iframe');src=frame.get_attribute('src');assert '/embed/'+cards[i].get_attribute('data-ютуб')+'?'in src,src
   players.append(src);q.element(b,'body').send_keys(Keys.ESCAPE)
   q.wait_for(b,lambda x:not x.find_elements(By.CSS_SELECTOR,'#ob-lupa-yt iframe'))
  q.click(b,'#rec3776403901 [data-ютуб]');q.element(b,'body').send_keys(Keys.ESCAPE);q.screenshot(b,f'{MODE}-{width}-{scale}-videos')
  assert len(b.window_handles)==1
  rows.append({'mode':MODE,'scale':scale,'browser':b.capabilities['browserVersion'],'state':state,'players':players,'tabs':len(b.window_handles)})
 except Exception:
  q.screenshot(b,f'failure-{MODE}-{width}-{scale}');raise
 finally:b.quit()
if __name__=='__main__':
 try:
  assert os.name=='nt'
  for case in [(1.0,1366,900),(1.25,1093,760),(1.0,390,844)]:run(*case)
 except Exception as e:
  import traceback
  errors.append({'error':str(e),'stack':traceback.format_exc()});raise
 finally:
  report={'result':'failed'if errors else'passed','mode':MODE,'os':platform.platform(),'browser_mode':'normal installed Firefox on actual Windows Server 2025','rows':rows,'errors':errors,'real_leads_submitted':0,'tilda_changes':0,'scale_note':'Firefox rendering preference, not physical display scaling'}
  (q.OUT/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps({'mode':MODE,'result':report['result'],'scenarios':len(rows)}),flush=True)
