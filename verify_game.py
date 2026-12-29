"""Exercise the release bundle in an isolated Chrome profile, never the player's saves."""
from pathlib import Path
import sys, json, re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
dist=root/'game'/'dist'
art=root/'checks'
art.mkdir(exist_ok=True)
pw=sync_playwright().start()
browser=pw.chromium.launch(channel="chrome",headless=True,args=['--enable-unsafe-swiftshader','--no-first-run'])
context=browser.new_context(viewport={'width':1280,'height':720})
page=context.new_page()
page.set_default_timeout(16000)
errors=[]
def error(message):
 print('ERROR',message,flush=True);errors.append(message)
page.on('pageerror',lambda e:error(e.stack or str(e)))
page.on('console',lambda m:error(m.text[:750]) if m.type=='error' else None)
def serve(route):
 if route.request.url=='https://rv.local/fixture':
  return route.fulfill(content_type='text/html',body='<!doctype html><title>Local test fixture</title>')
 path=dist/(route.request.url.split('/',3)[-1].split('?')[0] or 'index.html')
 if path.is_file() and path.resolve().is_relative_to(dist):route.fulfill(path=path)
 else:route.fulfill(status=404)
page.route('**/*',serve)
def state():return page.evaluate("JSON.parse(localStorage.getItem('slow-road.alpine.v2')||'{}')")
def goto(scene='rv',**kw):
 init=dict(started=True,day=1,fuel=100,weather='clear',drive=False) if scene!='office' else {}
 # Stage data in an empty same-origin page. A previous game's pagehide
 # autosave must finish before the next independent fixture is written.
 page.goto('https://rv.local/fixture')
 page.evaluate("d=>{localStorage.setItem('slow-road.alpine.v2',JSON.stringify({saveVersion:2,generation:'fixture',...d}))}",init|kw)
 page.goto('https://rv.local/index.html')
 page.wait_for_timeout(1600)
 page.wait_for_selector('#loading-screen.fade-out',state='attached',timeout=45000)
 page.wait_for_selector('body[data-scene='+scene+']')
def frames(n=8):
 page.evaluate("n=>new Promise(resolve=>{function f(){if(--n<=0)resolve();else requestAnimationFrame(f)}f()})",n)
def shot(n):
 page.wait_for_timeout(960)
 frames(5)
 page.screenshot(path=art/(n+'.jpg'),quality=92)
 print(n,page.locator('body').get_attribute('data-scene'),page.locator('#target').text_content(),flush=True)
def click(selector):page.locator(selector).first.click()
def choose(text):page.locator('dialog[open] button').filter(has_text=text).first.click()
def press(key):page.keyboard.press(key)
def camera(mode):
 page.evaluate("v=>document.querySelector('[data-cam='+v+']').click()",mode);frames(16)
def read():print(page.locator('dialog[open]').inner_text(),flush=True)
def start(replay=False):
 if replay:
  goto('rv',km=120.25,fuel=69.9375,drive=False,succulentWatered=True)
  press('m');choose('重温序章')
 else:goto('office')
 def scene_shot(n):
  if not replay:shot(n)
 def target(step):
  b=page.locator('#target[data-step="'+step+'"]')
  b.wait_for(state='visible',timeout=30000)
  return b
 def ready(step):
  b=target(step)
  if '转向' in b.text_content():press('e');frames(12)
  if not page.locator('#target.near').count():
   page.keyboard.down('w')
   try:page.wait_for_selector('#target.near',timeout=20000)
   finally:page.keyboard.up('w')
 target('rise')
 assert '晚上九点四十' in page.locator('#task').inner_text()
 scene_shot('01-office')
 if replay:
  press('w')
 else:click('#target')
 ready('notice')
 assert page.locator('#prologue-sound').get_attribute('aria-pressed')=='true'
 if replay:click('#prologue-sound')
 scene_shot('02-notice')
 press('e')
 assert '不够好' in page.locator('#paper').inner_text()
 scene_shot('02-letter')
 click('#paper button')
 for step in ('cup','leaves','phones','badge','carton'):
  ready(step)
  if step=='leaves':
   assert '差点养死' in page.locator('#task').inner_text()
   scene_shot('02-plant')
  if step=='carton':scene_shot('03-badge')
  press('e')
 target('exit')
 scene_shot('03-exit')
 click('#target')
 page.locator('#toast').filter(has_text='WASD').wait_for()
 assert page.locator('body').get_attribute('data-scene')=='office'
 page.keyboard.down('d')
 try:page.wait_for_function("()=>document.querySelector('#task').textContent.includes('沿着过道')",timeout=13000)
 finally:page.keyboard.up('d')
 scene_shot('04-aisle')
 ready('exit');press('e')
 page.wait_for_selector('body[data-scene=rv]',timeout=30000)
 page.wait_for_timeout(2400)
 if replay:
  data=state()
  assert data['cruise'] and data['km']==120.25 and data['fuel']==69.9375 and data['mood']==1
  assert data['succulentWatered'] and not page.locator('#drive-panel').is_visible()
  assert page.locator('#btn-audio').get_attribute('aria-pressed')=='false'
  print('Office replay kept the original trip and explicit mute',flush=True)
  return
 scene_shot('05-road')
 assert state()['cruise']==False and state()['mood']==0
 assert state()['fuel']==100 and state()['km']==0
 assert page.locator('#drive-panel').is_visible() and not page.locator('#arrive').is_visible()
def tour():
 goto('rv',cat='橘子')
 shot('10-ride')
 press('h');shot('11-wide')
 for mode in ['sit','sketch','close','sleep']:
  camera(mode);shot('12-'+mode)
 camera('full');press('h')
 click('#arrive');click('#arrive')
 page.wait_for_selector('body[data-scene=meadow]',timeout=40000)
 shot('13-town');click('#stopbar button:first-child');shot('14-map');read()
def menus():
 goto('rv',station=1,km=400,ticket=True,pool=[0,2,4])
 click('#btn-stall');shot('20-stall')
 page.wait_for_selector('.stall-brew');shot('21-orders')
 press('Escape');click('.stall-confirm')
 click('#more');click('[data-panel=mixer]')
 assert page.locator('#feature-drawer').is_visible()
 click('[data-panel=craft]');shot('22-craft')
 assert not page.locator('#feature-drawer').is_visible()
 assert page.locator('.brew-shelf').is_visible() and not page.locator('dialog[open]').count()
 press('Escape');click('[data-panel=journal]');shot('23-journal')
if __name__=='__main__':
 try:
  for action in sys.argv[1:]:
   {'start':start,'replay':lambda:start(True),'tour':tour,'menus':menus}[action]()
  assert not errors,errors
 finally:
  browser.close();pw.stop()
