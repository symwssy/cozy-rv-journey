"""Drive through the tutorial and verify milestones in a private browser profile."""
import verify_game as g
from verify_game import page,frames,click,press,shot,choose,goto,state
import os
g.dist=g.root/'game'/os.environ.get('DRIVE_DIST','dist')
page.set_default_timeout(45000)
def load():
 page.reload()
 page.wait_for_selector('#loading-screen.fade-out',state='attached')
 frames(4)
def until(km):
 page.wait_for_function("x=>(JSON.parse(localStorage.getItem('slow-road.alpine.v1')).introKm||0)>=x",arg=km,timeout=160000)
def drive():
 goto('rv',cruise=False)
 page.wait_for_selector('#drive-panel')
 assert not page.locator('#arrive').is_visible()
 shot('drive-city')
 press('j');press('m');press('b');press('Tab')
 assert not page.locator('#trail[open]').count()
 page.keyboard.down('w')
 page.wait_for_function("()=>parseInt(document.querySelector('#drive-panel strong').textContent)>37")
 page.keyboard.up('w');page.keyboard.down('a');frames(6);page.keyboard.up('a')
 page.locator('#toast').filter(has_text='明早的闹钟').wait_for(timeout=140000)
 page.screenshot(path=g.art/'drive-bridge.jpg',quality=94)
 until(8)
 assert state()['km']==0 and state()['fuel']==100 and state()['mood']==0
 shot('drive-tunnel')
 page.wait_for_selector('#trail[open]',timeout=65000)
 assert state()['cruise'] and '自动驾驶' in page.locator('#trail').inner_text()
 assert state()['km']==0 and state()['fuel']==100 and state()['mood']==1
 assert 'introKm' not in state()
 assert page.locator('#odometer').inner_text()=='0 km' and page.locator('#fuel-readout').inner_text()=='100%'
 shot('drive-unlocked')
 choose('到窗边坐坐')
 frames(10)
 press('p');shot('drive-blue')
 load()
 assert state()['cruise'] and len(state()['photos'])==1
 press('Tab');page.wait_for_selector('#drive-panel');shot('drive-country')
 press('Tab');page.wait_for_selector('#arrive')
 press('j');choose('风景相册')
 page.wait_for_function("()=>document.querySelector('.rb-snapshots img')?.naturalWidth>0")
 assert not page.locator('#trail input,#trail textarea,#trail [contenteditable]').count()
 shot('drive-book')
 press('Escape')
 print('Driving and photo passed',flush=True)
def legacy():
 goto('rv',cruise=False,km=8.5,fuel=97.875)
 page.wait_for_selector('#drive-panel')
 assert state()['introKm']==8.5 and state()['km']==0 and state()['fuel']==100
 assert '隧道' in page.locator('#drive-panel span').text_content()
 click('#drive-panel button:first-of-type')
 page.wait_for_function("()=>parseInt(document.querySelector('#drive-panel strong').textContent)>10")
 click('#drive-panel button:first-of-type')
 page.wait_for_function("()=>document.querySelector('#drive-panel strong').textContent==='0 km/h'")
 assert not state()['cruise']
 load()
 assert 8.5<state()['introKm']<12 and state()['km']==0 and state()['fuel']==100
 print('Legacy tutorial save and touch braking passed',flush=True)
def portal():
 goto('rv',cruise=False,introKm=10.73)
 shot('intro-tunnel-before')
 click('#drive-panel button:first-of-type')
 page.wait_for_function("!document.body.classList.contains('overcast')")
 page.wait_for_timeout(1230)
 page.screenshot(path=g.art/'intro-tunnel-light.jpg',quality=92)
 page.wait_for_selector('#trail[open]')
 assert state()['cruise'] and state()['fuel']==100
 assert page.locator('#btn-audio').get_attribute('aria-pressed')=='true'
 print('Mouse-only tunnel exit passed',flush=True)
def snowfall():
 # The second leg crosses the high pass. No menu or weather override.
 goto('rv',km=478,leg=2,drive=True,fuel=80)
 g.camera('sit')
 page.wait_for_function("JSON.parse(localStorage.getItem('slow-road.alpine.v1')).weather==='snow'")
 frames(34)
 shot('drive-snow')
 load()
 assert state()['weather']=='snow'
 goto('rv',km=638,leg=2,drive=True,fuel=42,weather='snow')
 g.camera('sit')
 page.wait_for_function("JSON.parse(localStorage.getItem('slow-road.alpine.v1')).weather==='rain'")
 frames(34)
 shot('drive-sleet')
 print('Pasture pass snow, reload and downhill rain passed',flush=True)
def milestones():
 goto('rv',km=800,station=2,leg=2,met=True,sales=1,coins=40,pool=[1,2,3],taken=[1],found={'1':'桥边'})
 press('m')
 assert '安静看风景' in page.locator('#trail').inner_text()
 choose('驿站星章')
 assert page.locator('.star-card').count() and len(state()['pages'])==0
 press('Escape');g.camera('sleep');click('#btn-wake-up')
 assert '不用请假' in page.locator('#trail').inner_text()
 press('Escape');frames(9);shot('drive-dawn')
 assert state()['period']==0 and state()['pool']==[1,2,3] and state()['taken']==[1]
 g.camera('sleep');click('[data-period="3"]');frames(9);shot('drive-night')
 load()
 assert state()['period']==3 and state()['taken']==[1]
 goto('rv',km=800,station=2,leg=2,met=True,clerkMet=True,sales=2,salesS=2,coins=0,
      made='手编织带',decor=['0-shell'],found={str(i):'第 1 程 · 步行时' for i in range(6)})
 press('m');choose('翻开章末手账');frames(3)
 assert state()['stars'][0]==3 and state()['coins']==100
 press('Escape');load()
 assert state()['coins']==100 and len(state()['pages'])==1
 press('m');choose('驶向穗仓镇');frames(3)
 click('#btn-drive-toggle')
 press('m');choose('免费回访');choose('铃溪镇')
 frames(4);before=state()
 assert before['chapter']==0 and before['mood']==2 and before['returnTrip']['chapter']==1
 load()
 press('m');choose('回到主线')
 after=state()
 assert after['km']==before['archives']['1']['km'] and after['chapter']==1
 assert after['fuel']==before['returnTrip']['fuel'] and after['pages']==before['pages']
 print('Stars, free revisit, rest and save passed',flush=True)
try:
 import sys
 for key in sys.argv[1:] or ['drive','legacy','portal','snowfall','milestones']:
  globals()[key]()
 assert not g.errors,g.errors
except Exception:
 page.screenshot(path=g.art/'drive-error.jpg')
 print(page.locator('body').inner_text()[-780:])
 raise
finally:
 g.browser.close();g.pw.stop()
