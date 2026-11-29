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
ROWS, ERRORS = [], []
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
    options.add_argument('-headless')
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


def screenshot(browser, name):
    browser.save_screenshot(str(OUT / (name + '.png')))


def check(browser, scale, width, height):
    browser.set_window_size(width, height + 140)
    for _ in range(3):
        sizes = browser.execute_script('return {w:innerWidth,h:innerHeight,ow:outerWidth,oh:outerHeight}')
        if abs(sizes['w'] - width) <= 1 and abs(sizes['h'] - height) <= 1:
            break
        browser.set_window_size(round(sizes['ow'] + width - sizes['w']), round(sizes['oh'] + height - sizes['h']))
    viewport = browser.execute_script('return {width:innerWidth,height:innerHeight,devicePixelRatio,platform:navigator.platform,userAgent:navigator.userAgent}')
    assert abs(viewport['width'] - width) <= 2, viewport
    assert abs(viewport['devicePixelRatio'] - scale) < .03, viewport
    label = f'{os.environ.get("WINDOWS_QA_RUNNER", "windows")}-{width}-{scale}'

    visit(browser, '/building')
    wait_for(browser, lambda b: b.find_elements(By.CSS_SELECTOR, '#ob-building-desktop-release-2911'))
    hero = browser.execute_script('''const rect=n=>{const b=n.getBoundingClientRect();return{x:b.x,y:b.y,width:b.width,height:b.height,right:b.right,bottom:b.bottom}},
      root=document.querySelector('#rec1989914461 .t396__artboard'),copy=document.querySelector('#rec1989914461 [data-elem-id="1772576967362000008"] .tn-atom'),range=document.createRange();range.selectNodeContents(copy);
      return{root:rect(root),copy:rect(range),text:copy.textContent,scrollMaxX:window.scrollMaxX||0};''')
    assert hero['scrollMaxX'] == 0, hero
    assert normalize(hero['text']).endswith('Работаем с участками любой сложности и подбираем оптимальные решения под ваш бюджет и формат проекта.'), hero
    assert hero['copy']['bottom'] <= hero['root']['bottom'] + 2, hero
    assert hero['copy']['right'] <= hero['root']['right'] + 2, hero
    if viewport['width'] >= 960:
        assert hero['copy']['right'] <= hero['root']['x'] + hero['root']['width'] * .52 + 4, hero
    screenshot(browser, label + '-building')

    formats = browser.execute_script('''const n=document.querySelector('#rec3776178001'),rect=x=>{const b=x.getBoundingClientRect();return{x:b.x,y:b.y,width:b.width,height:b.height,right:b.right,bottom:b.bottom}};
      return{title:getComputedStyle(n.querySelector('.ob-h2')).color,cards:[...n.querySelectorAll('.ob-фор__c')].map(c=>({card:rect(c),number:rect(c.querySelector('.ob-фор__ном')),heading:rect(c.querySelector('h3')),button:rect(c.querySelector('a:last-child'))})),buttons:[...n.querySelectorAll('.ob-фор__gg a')].map(a=>({text:a.textContent,background:getComputedStyle(a).backgroundColor,color:getComputedStyle(a).color}))};''')
    assert len(formats['cards']) == 4, formats
    assert formats['title'] == 'rgb(150, 31, 37)', formats
    assert formats['buttons'][0]['background'] == 'rgb(255, 255, 251)', formats
    assert formats['buttons'][1]['background'] == 'rgb(150, 31, 37)', formats
    for card in formats['cards']:
        assert card['number']['bottom'] < card['heading']['y'], card
        assert card['button']['bottom'] <= card['card']['bottom'] + 2, card
        assert card['button']['right'] <= card['card']['right'] + 2, card
    browser.execute_script('document.querySelector("#rec3776178001").scrollIntoView({block:"start",behavior:"instant"});scrollBy(0,-95)')
    screenshot(browser, label + '-formats')

    visit(browser, '/')
    wait_for(browser, lambda b: b.find_elements(By.CSS_SELECTOR, '#rec3452320701.obp2611-ready'))
    wait_for(browser, lambda b: b.find_elements(By.CSS_SELECTOR, '#ob-stage-links-release-2911'))
    header = browser.execute_script('''const rect=n=>{const b=n.getBoundingClientRect();return{x:b.x,y:b.y,width:b.width,height:b.height,right:b.right,bottom:b.bottom}},m=document.getElementById('ob-max'),p=[...document.querySelectorAll('a[href^="tel:"]')].find(n=>{const r=n.getBoundingClientRect();return r.width>0&&r.y>=0&&r.bottom<120});return{max:m&&rect(m),phone:p&&rect(p)};''')
    if header['max'] and header['max']['width'] and header['phone']:
        m, p = header['max'], header['phone']
        assert m['right'] <= p['x'] + 1 or m['bottom'] <= p['y'] + 1, header
    screenshot(browser, label + '-main')

    click(browser, 'button[data-ob-door="nozem"]')
    time.sleep(.4)
    first = element(browser, '[data-ob-panel="nozem"] .ob-chainx__s')
    assert first.get_dom_attribute('href') == '#popup:zayavka'
    assert 'Подобрать удобный формат консультации' in normalize(first.text)
    assert element(browser, '[data-ob-panel="nozem"] .ob-stage-mini').get_dom_attribute('href') == 'https://xn----7sbcscidf0aj2b.xn--p1ai/'
    click(browser, '[data-ob-panel="nozem"] .ob-chainx__s')
    wait_for(browser, lambda b: b.find_elements(By.CSS_SELECTOR, '.t-popup_show[data-tooltip-hook="#popup:zayavka"]'))
    close_form(browser)

    click(browser, 'button[data-ob-door="zem"]')
    time.sleep(.4)
    panel = element(browser, '[data-ob-panel="zem"]')
    assert 'Создаём сайт, настраиваем SEO оптимизацию, запускаем рекламу.' in normalize(panel.text)
    assert element(browser, '[data-ob-panel="zem"] .ob-stage-mini').get_dom_attribute('href') == '/cases'
    banner = browser.execute_script('''const n=document.querySelector('#rec4637216901 .ob-кейс-cta'),r=n.getBoundingClientRect(),a=n.querySelector('a'),b=a.getBoundingClientRect();return{heading:n.querySelector('.ob-кейс-cta__h').textContent,text:n.querySelector('.ob-кейс-cta__т').textContent,bg:getComputedStyle(n).backgroundColor,buttonBg:getComputedStyle(a).backgroundColor,buttonFits:b.x>=r.x&&b.right<=r.right+2&&b.y>=r.y&&b.bottom<=r.bottom+2};''')
    assert normalize(banner['heading']) == 'Узнали свою идею?'
    assert normalize(banner['text']) == 'Расскажите о вашем участке и планах — обсудим формат базы, бюджет и сроки запуска.'
    assert banner['bg'] == 'rgb(237, 242, 244)' and banner['buttonBg'] == 'rgb(82, 113, 157)' and banner['buttonFits'], banner
    browser.execute_script('document.querySelector("#rec4637216901 .ob-кейс-cta").scrollIntoView({block:"center",behavior:"instant"})')
    screenshot(browser, label + '-banner')
    click(browser, '#rec4637216901 .ob-кейс-cta__b')
    wait_for(browser, lambda b: b.find_elements(By.CSS_SELECTOR, '.t-popup_show[data-tooltip-hook="#popup:zayavka"]'))
    close_form(browser)
    overflow = browser.execute_script('return {scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth,innerWidth,scrollMaxX:window.scrollMaxX||0}')
    assert overflow['scrollMaxX'] == 0, overflow
    cases_target = None
    if width == 1366 and scale == 1:
        click(browser, '[data-ob-panel="zem"] .ob-stage-mini')
        time.sleep(.3)
        offers = browser.find_elements(By.CSS_SELECTOR, '.ob-уход:not([hidden])')
        if offers and offers[0].is_displayed():
            click(browser, '.ob-уход:not([hidden]) .ob-уход__ещё')
        wait_for(browser, lambda b: '/cases' in b.current_url)
        cases_target = browser.current_url
    row = {'runner':os.environ.get('WINDOWS_QA_RUNNER'),'firefox_version':browser.capabilities['browserVersion'],'render_scale':scale,'requested_viewport':[width,height],'actual_viewport':viewport,'hero':hero,'formats':formats,'header':header,'banner':banner,'overflow_after_form_close':overflow,'forms_opened_and_closed':2,'cases_navigation':cases_target}
    ROWS.append(row)
    print(json.dumps({'passed':True,'viewport':viewport,'scale':scale,'version':row['firefox_version']}, ensure_ascii=True), flush=True)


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
        report = {'result':'failed' if ERRORS else 'passed','platform':platform.platform(),'runner':os.environ.get('WINDOWS_QA_RUNNER'),'rows':ROWS,'errors':ERRORS,'real_leads_submitted':0,'site_changes':0,'isolated_temporary_profiles':True,'scale_note':'Firefox render scale (layout.css.devPixelsPerPx), not a claim about the user computer display setting.'}
        (OUT / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
        print(json.dumps({'result':report['result'],'groups':len(ROWS),'errors':len(ERRORS)}), flush=True)
