"""Read-only UI checks of the public release on a real Windows runner.

The test uses an isolated Firefox profile, never fills contact fields, never
submits a lead, and never changes website or Tilda content.
"""
import json
import os
import platform
import shutil
import time
from pathlib import Path

from selenium import webdriver
from selenium.common.exceptions import ElementClickInterceptedException
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service
from selenium.webdriver.support.ui import WebDriverWait

ORIGIN = 'https://xn--80abtjtnmcm9em.xn--p1ai'
OUT = Path(os.environ.get('QA_OUTPUT', 'qa-results'))
OUT.mkdir(parents=True, exist_ok=True)
ROWS, ERRORS, NORMAL_REFRESHES = [], [], []
LAST_VISIT = 0.0
SCENARIOS = [
    (1.0, [(1366, 768), (1440, 900), (1920, 1080)]),
    (1.25, [(1093, 614), (1536, 864)]),
    (1.5, [(960, 600)]),
]


def normalize(value):
    return ' '.join(value.split())


def firefox_path():
    candidates = [
        Path(os.environ.get('PROGRAMFILES', 'C:/Program Files')) / 'Mozilla Firefox/firefox.exe',
        Path(os.environ.get('PROGRAMFILES(X86)', 'C:/Program Files (x86)')) / 'Mozilla Firefox/firefox.exe',
    ]
    found = shutil.which('firefox')
    if found:
        candidates.insert(0, Path(found))
    for candidate in candidates:
        if candidate.exists():
            return str(candidate)
    raise RuntimeError('Installed Firefox was not found on the Windows image')


def service_path():
    root = os.environ.get('GECKOWEBDRIVER')
    if root:
        root = Path(root)
        candidate = root / 'geckodriver.exe' if root.is_dir() else root
        if candidate.exists():
            return str(candidate)
    return shutil.which('geckodriver')


def make_browser(scale):
    options = Options()
    options.binary_location = firefox_path()
    options.page_load_strategy = 'eager'
    options.set_preference('app.update.auto', False)
    options.set_preference('layout.css.devPixelsPerPx', str(scale))
    service = Service(executable_path=service_path(), log_output=str(OUT / f'geckodriver-{scale}.log'))
    browser = webdriver.Firefox(options=options, service=service)
    browser.set_page_load_timeout(55)
    browser.set_script_timeout(15)
    return browser


def wait_for(browser, predicate, timeout=25):
    return WebDriverWait(browser, timeout, poll_frequency=.15).until(predicate)


def element(browser, selector):
    return browser.find_element(By.CSS_SELECTOR, selector)


def click(browser, selector):
    target = element(browser, selector)
    browser.execute_script('arguments[0].scrollIntoView({block:"center",behavior:"instant"})', target)

    def attempt(_):
        try:
            target.click()
            return True
        except ElementClickInterceptedException:
            return False
    wait_for(browser, attempt, 10)


def close_form(browser):
    element(browser, 'body').send_keys(Keys.ESCAPE)
    wait_for(browser, lambda b: b.execute_script('''return ![...document.querySelectorAll('.t-popup')].some(n=>{
      const s=getComputedStyle(n);return s.display!=='none'&&s.visibility!=='hidden'&&s.pointerEvents!=='none'
    })'''), 10)


def visit(browser, path):
    global LAST_VISIT
    delay = 6 - (time.monotonic() - LAST_VISIT)
    if delay > 0:
        time.sleep(delay)
    LAST_VISIT = time.monotonic()
    browser.get(ORIGIN + path)
    body = browser.execute_script('return document.body.innerText')
    if 'Forbidden' in body and ('456' in body or '403' in body):
        raise RuntimeError('The server refused this test session; stopping without retries or bypassing the refusal')
    browser.execute_async_script('''const done=arguments[arguments.length-1];
      Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,7000))]).then(()=>done(true));''')
    time.sleep(1.3)  # Let the site's native page fade finish before visual capture.
    if path == '/building' and not browser.find_elements(By.CSS_SELECTOR, '#ob-building-title-center-3011'):
        before = browser.execute_script('return {url:location.href,modified:document.lastModified}')
        screenshot(browser, 'initial-old-response-' + str(len(NORMAL_REFRESHES)))
        browser.refresh()  # One ordinary browser refresh after publication; no URL or UA substitution.
        browser.execute_async_script('const done=arguments[arguments.length-1];document.fonts.ready.then(()=>done(true));')
        time.sleep(1.3)
        NORMAL_REFRESHES.append({'before':before,'after':browser.execute_script('return {url:location.href,modified:document.lastModified,releasePresent:!!document.getElementById("ob-building-title-center-3011")}')})


def screenshot(browser, name):
    browser.save_screenshot(str(OUT / (name + '.png')))


def check(browser, scale, width, height):
    global LAST_VISIT
    browser.set_window_size(width, height + 140)
    for _ in range(3):
        sizes=browser.execute_script('return {w:innerWidth,h:innerHeight,ow:outerWidth,oh:outerHeight}')
        if abs(sizes['w']-width)<=1 and abs(sizes['h']-height)<=1:break
        browser.set_window_size(round(sizes['ow']+width-sizes['w']),round(sizes['oh']+height-sizes['h']))
    viewport=browser.execute_script('return {width:innerWidth,height:innerHeight,devicePixelRatio,platform:navigator.platform,userAgent:navigator.userAgent}')
    assert abs(viewport['width']-width)<=2 and abs(viewport['devicePixelRatio']-scale)<.03,viewport
    label=f'{os.environ.get("WINDOWS_QA_RUNNER")}-{width}-{scale}'
    visit(browser,'/building')
    wait_for(browser,lambda b:b.find_elements(By.CSS_SELECTOR,'#ob-building-title-center-3011'))
    hero=browser.execute_script(r"""const root=document.querySelector('#rec1989914461'),rect=n=>{const r=n.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}},title=root.querySelector('[data-elem-id="1772575465505000007"]'),copy=root.querySelector('[data-elem-id="1772576967362000008"]'),photo=root.querySelector('[data-elem-id="1780865469656000002"]'),atom=photo.querySelector('.tn-atom'),t=title.querySelector('.tn-atom'),a=copy.querySelector('.tn-atom'),range=document.createRange();range.selectNodeContents(a);const node=[...t.childNodes].find(x=>x.nodeType===3),text=node.textContent.toLowerCase(),bounds=word=>{const r=document.createRange(),i=text.indexOf(word);r.setStart(node,i);r.setEnd(node,i+word.length);return rect(r)};return{root:rect(root),title:rect(title),copy:rect(copy),copyInk:rect(range),photo:rect(photo),titleAlign:getComputedStyle(t).textAlign,copyAlign:getComputedStyle(a).textAlign,image:getComputedStyle(atom).backgroundImage,size:getComputedStyle(atom).backgroundSize,position:getComputedStyle(atom).backgroundPosition,words:['строительство','баз','отдыха'].map(bounds),text:a.textContent,zoom:parseFloat(getComputedStyle(title).zoom)||1,overflow:window.scrollMaxX||0,nativeForms:document.querySelectorAll('form').length,desktop:matchMedia('(min-width:960px)').matches,wide:matchMedia('(min-width:1440px)').matches};""")
    assert hero['overflow']==0 and hero['nativeForms']==16,hero
    assert normalize(hero['text']).endswith('Работаем с участками любой сложности и подбираем оптимальные решения под ваш бюджет и формат проекта.'),hero
    assert hero['copyInk']['bottom']<hero['root']['bottom']+1,hero
    assert 'stroyka-komanda-2k-flagi.webp' in hero['image'] and hero['size']=='cover',hero
    if hero['desktop']:
        assert hero['titleAlign']=='center' and hero['copyAlign']=='center',hero
        assert abs(hero['title']['x']+hero['title']['width']/2-hero['copy']['x']-hero['copy']['width']/2)<2,hero
        zoom=hero['zoom'];wide=hero['wide']
        assert abs(hero['title']['y']/zoom-(120 if wide else 100))<2,hero
        assert hero['position']=='42% 55%',hero
        expected={'x':700 if wide else 505,'y':65,'width':730 if wide else 451,'height':555 if wide else 472}
        for key,value in expected.items():assert abs(hero['photo'][key]-value*zoom)<3,(key,hero)
        if wide:
            assert abs(hero['words'][0]['y']-hero['words'][1]['y'])<2,hero
            assert hero['words'][2]['y']>hero['words'][1]['y']+hero['words'][1]['height']/2,hero
    else:
        assert hero['photo']['bottom']<hero['title']['y'],hero
        assert hero['photo']['right']<=hero['root']['right']+2,hero
    screenshot(browser,label+'-approved-hero')
    navigation=None
    if width==1366 and scale==1:
        visit(browser,'/')
        links=[x for x in browser.find_elements(By.CSS_SELECTOR,'a[href="/building"]')if x.is_displayed()]
        assert links,'Visible construction link missing'
        time.sleep(max(0,6-(time.monotonic()-LAST_VISIT)));LAST_VISIT=time.monotonic()
        target=links[0];browser.execute_script('arguments[0].scrollIntoView({block:"center",behavior:"instant"})',target);target.click();time.sleep(.5)
        offers=browser.find_elements(By.CSS_SELECTOR,'.ob-уход:not([hidden])')
        if offers and offers[0].is_displayed():click(browser,'.ob-уход:not([hidden]) .ob-уход__ещё')
        wait_for(browser,lambda b:b.current_url.rstrip('/')==ORIGIN+'/building')
        wait_for(browser,lambda b:b.find_elements(By.CSS_SELECTOR,'#ob-building-title-center-3011'))
        assert len(browser.window_handles)==1,browser.window_handles
        navigation=browser.current_url;screenshot(browser,label+'-actual-main-click')
    ROWS.append({'runner':os.environ.get('WINDOWS_QA_RUNNER'),'firefox_version':browser.capabilities['browserVersion'],'render_scale':scale,'requested_viewport':[width,height],'actual_viewport':viewport,'hero':hero,'real_main_click':navigation})
    print(json.dumps({'passed':True,'viewport':viewport,'scale':scale,'version':browser.capabilities['browserVersion']},ensure_ascii=True),flush=True)


def main():
    assert os.name == 'nt', 'This test must run on real Windows'
    for scale, viewports in SCENARIOS:
        browser = None
        try:
            browser = make_browser(scale)
            for width, height in viewports:
                check(browser, scale, width, height)
        except Exception as error:
            import traceback
            ERRORS.append({'scale':scale,'error':str(error),'type':type(error).__name__,'stack':traceback.format_exc()})
            if browser:
                screenshot(browser, f'failure-{scale}')
            raise
        finally:
            if browser:
                browser.quit()


if __name__ == '__main__':
    try:
        main()
    finally:
        report = {'result':'failed' if ERRORS else 'passed','platform':platform.platform(),'runner':os.environ.get('WINDOWS_QA_RUNNER'),'rows':ROWS,'errors':ERRORS,'real_leads_submitted':0,'site_changes':0,'isolated_temporary_profiles':True,'browser_mode':'normal Firefox window','ordinary_browser_refreshes':NORMAL_REFRESHES,'scale_note':'Firefox render scale (layout.css.devPixelsPerPx), not a claim about the user computer display setting.'}
        (OUT / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
        print(json.dumps({'result':report['result'],'groups':len(ROWS),'errors':len(ERRORS)}), flush=True)
