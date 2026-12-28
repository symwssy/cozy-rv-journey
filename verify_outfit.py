"""Check GDD 10 remodelling using Chromium's throwaway save, outside the working build."""
import os
import verify_game as suite
from verify_game import goto, page, shot, click, camera, frames, press, state, choose, browser,pw
suite.dist=suite.root/'game'/os.environ.get('OUTFIT_DIST','dist-outfit')
page.set_default_timeout(28000)
page.on("console",lambda m: print('WARN',m.text[:300],flush=True) if m.type=='warning' and 'GPU' not in m.text else None)
page.set_viewport_size({'width':1024,'height':640})
def roof(name):
 camera('sleep')
 click('#btn-stay-bed')
 page.mouse.move(560,506)
 page.mouse.down()
 page.mouse.move(560,170,steps=4)
 page.mouse.up()
 frames(10)
 shot(name)
try:
 goto('rv',build=3,worn=dict(ornament=0,cloth=1,shell=3,wall=2),mood=5,period=3)
 shot('finish-full')
 roof('finish-night')
 camera('full')
 camera('sleep')
 click('[data-period="1"]')
 shot('finish-sit')
 roof('finish-day')
 goto('rv',station=1,km=400,build=0,coins=1400,mood=5,returnTrip={'chapter':4},decorOpen=True)
 shot('finish-start')
 for i in range(3):
  press('u');choose('请工匠');choose('委托');choose('确认施工')
  press('Escape');frames(10)
  assert state()['build']==i+1
  shot('finish-stage-'+str(i+1))
 assert state()['coins']==250
 press('u');choose('涂料与软装');choose('暖黄星星灯');choose('确认购买');press('Escape');frames(4)
 assert state()['coins']==180 and state()['worn']['ornament']==0
 page.reload()
 page.wait_for_selector('#loading-screen.fade-out',state='attached')
 assert state()['worn']['ornament']==0 and state()['build']==3
 shot('finish-restored')
 press('u');choose('涂料与软装');choose('暖黄星星灯');press('Escape')
 assert state()['coins']==180 and 'ornament' not in state()['worn']
 goto('rv',station=1,km=400,chapter=2,build=2,worn=dict(ornament=2,cloth=2,wall=3,shell=2),mood=4)
 camera('sit');shot('finish-chime')
 click('#arrive');page.wait_for_selector('[data-scene=meadow]');frames(4)
 page.mouse.move(920,344);page.mouse.down();page.mouse.move(188,344,steps=5);page.mouse.up()
 frames(12);shot('finish-outside')
 assert not suite.errors
 print('PASS')
finally:
 browser.close();pw.stop()
