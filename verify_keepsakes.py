"""Follow the three office keepsakes into an isolated save of the production game."""
from verify_game import *
page.set_default_timeout(30000)
def reload():
 page.reload()
 page.wait_for_selector('#loading-screen.fade-out',state='attached')
 frames(14)
def at_window():
 camera('sit')
 page.wait_for_timeout(1200)
 frames(10)
def touch(mode,x,y):
 at_window()
 page.mouse.move(x,y)
 print(mode,x,y,page.locator('#hover-hint').text_content(),flush=True)
 page.mouse.click(x,y)
 page.wait_for_selector('#trail[open][data-keepsake="'+mode+'"]',timeout=5000)
 page.wait_for_timeout(850);frames(10)
def inspect(name):
 press('m');choose('窗台与猫');choose(name);frames(14)
def esc():
 press('Escape');frames(2)
def check():
 goto('rv',coins=200)
 at_window();shot('intro-stock')
 assert not page.locator('#btn-fairy').is_visible()
 touch('plant',288,520)
 assert '裂开' in page.locator('#trail').inner_text()
 shot('intro-plant')
 choose('浇一点清水')
 assert state()['succulentWatered'] and not state()['watered']
 page.wait_for_selector('body.watering',state='attached')
 page.wait_for_timeout(1900)
 page.screenshot(path=art/'intro-pour.jpg',quality=92)
 page.wait_for_selector('body.watering',state='detached')
 shot('intro-green')
 reload()
 inspect('工位上的多肉')
 assert '轻轻碰一碰' in page.locator('#trail').inner_text()
 assert len([x for x in state()['events'] if '浇了清水' in x])==1
 choose('轻轻碰一碰')
 touch('mug',520,520)
 assert '速溶' in page.locator('#trail').inner_text()
 shot('intro-mug');choose('去吧台泡一杯热饮')
 page.wait_for_selector('.brew-pick')
 esc()
 touch('phones',652,527)
 assert '0 / 5' in page.locator('#trail').inner_text()
 choose('开启旅途声音');choose('戴上降噪')
 assert '摘下耳机' in page.locator('#trail').inner_text()
 shot('intro-phones')
 esc();camera('sleep');click('#btn-stay-bed');camera('full')
 inspect('旧耳机')
 assert '戴上降噪' in page.locator('#trail').inner_text()
 esc()
 at_window()
 press('u');choose('涂料与软装')
 for label in ['米白亚麻帘','暖黄星星灯','蜂蜜原木漆']:
  choose(label);choose('确认购买')
 esc();frames(16);shot('intro-closed')
 click('#more');click('#btn-curtain');click('#more');frames(24);shot('intro-soft')
 assert state()['coins']==20 and state()['build']==0
 click('#more');click('#btn-fairy');click('#btn-fairy');click('#more')
 reload();at_window();shot('intro-soft-reload')
 assert state()['worn']==dict(cloth=0,ornament=0,wall=0)
 goto('rv',lastDrink='手冲咖啡',mugMemory=True,found={'3':'站棚'},mood=2,archives={'1':dict(found={'3':'站棚'})})
 inspect('旧粗陶马克杯')
 shot('intro-hot');choose('抿一口热饮');frames(25)
 inspect('工位上的多肉')
 assert '轻轻碰一碰' in page.locator('#trail').inner_text() and state()['succulentWatered']
 esc()
 inspect('旧耳机')
 assert '2 / 5' in page.locator('#trail').inner_text()
 choose('回听 · 羊群过坡')
 assert state()['headphoneMemory']
 shot('intro-tape')
 page.wait_for_function("()=>document.querySelector('#trail').innerText.includes('回听结束')",timeout=10000)
 choose('返回旧耳机')
 assert '戴上降噪' in page.locator('#trail').inner_text()
 choose('回听 · 羊群过坡');esc()
 assert len([x for x in state()['events'] if '旧耳机回听' in x])==1
 reload();page.set_viewport_size({'width':390,'height':812})
 inspect('工位上的多肉')
 assert page.locator('#trail').evaluate('d=>d.scrollWidth<=d.clientWidth')
 shot('intro-narrow')
 print('Window keepsakes, first water, playback, soft furnishings and reload passed',flush=True)
try:
 check()
 assert not errors,errors
except Exception:
 page.screenshot(path=art/'intro-error.jpg',quality=94)
 print(page.locator('body').inner_text()[-480:],flush=True)
 raise
finally:
 browser.close();pw.stop()
