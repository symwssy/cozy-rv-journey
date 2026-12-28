"""Isolated browser integration checks for the serving window and its till."""
import os,sys
import verify_game as game
from verify_game import page, goto, state, click, press, shot, frames
game.dist=game.root/'game'/os.environ.get('STALL_DIST','dist')
page.set_default_timeout(45000)
def begin(ch,level,drinks,lots,**kw):
 goto('rv',station=1,km=400,ticket=True,pool=[1,2,3],chapter=ch,coins=0,
      upgrades=dict(bar=level,coffee=3 if ch else 1,tea=1,ice=ch>=2),
      recipes=['花茶','果汁','柠檬汽水','海风气泡美式','焦香麦茶','玫瑰薰衣草茶','林间松子摩卡','牧场鲜奶拿铁'],
      drinks=drinks,drinkLots=lots,**kw)
 click('#btn-stall')
 page.wait_for_function("()=>[...document.querySelectorAll('.stall-ticket')].length && [...document.querySelectorAll('.stall-ticket')].every(b=>!b.textContent.includes('走来'))")
 assert not page.locator('dialog[open]').count()
def read():
 print(page.locator('.stall-bar').inner_text(),flush=True)
def close():
 click('.stall-close')
 click('.stall-confirm')
 page.locator('.stall-window').wait_for(state='hidden')
def cup(grade,*mods):
 return dict(grade=grade,mods=list(mods),reason='')
def done():
 page.wait_for_selector('.stall-receipt')
 read()
def sale(n):
 button=f'.stall-serve[data-drink="{n}"]'
 if not page.locator(button).count():click('.stall-more')
 click(button)
 done()
def first():
 begin(0,1,{'手冲咖啡':2},{'手冲咖啡':[cup('B'),cup('S')]})
 shot('counter-first')
 click('.stall-ticket')
 shot('counter-order')
 read()
 click('.stall-brew')
 page.wait_for_selector('body.brewing .brew-advance')
 assert '经典手冲咖啡' in page.locator('.brew-kicker').inner_text()
 assert not page.locator('dialog[open]').count()
 press('Tab')
 page.wait_for_selector('.stall-serve[data-drink="0"]')
 frames(18)
 # Grab the physical cup and release over the right coaster in the 1280x720 view.
 page.mouse.move(663,520)
 page.mouse.down()
 try:
  page.mouse.move(678,370,steps=14)
  assert page.locator('.stall-tray.over').is_visible()
 finally:page.mouse.up()
 done()
 shot('counter-paid')
 d=state()
 assert d['sales']==d['salesS']==1 and d['coins']==34 and d['drinks']['手冲咖啡']==1
 assert d['gifts']==['牧场奶糖']
 press('e')
 page.wait_for_function("()=>document.querySelector('.stall-ticket').textContent.includes('邮差 · 等候')")
 sale(0)
 assert state()['sales']==2 and state()['salesS']==1 and state()['coins']==51
 close()
 frames(13)
 assert not page.locator('.stall-ticket').count()
 shot('counter-closed')
def second():
 begin(1,2,{'果汁':1},{'果汁':[cup('A','少冰')]})
 assert page.locator('.stall-ticket').count()==2
 click('.stall-ticket')
 sale(3)
 d=state()
 assert d['newSales']==d['customSales']==1 and d['coins']==31
 assert '洒出来也没关系' in page.locator('.stall-bar').inner_text()
 close()
def third():
 begin(2,2,{'柠檬汽水':1},{'柠檬汽水':[cup('A','多冰')]})
 shot('counter-coast')
 click('.stall-ticket[data-slot="1"]')
 sale(5)
 d=state()
 assert d['newSales']==d['customSales']==1 and d['coins']==56
 close()
def fifth():
 begin(4,3,{'林间松子摩卡':1,'果汁':1},{'林间松子摩卡':[cup('S')]})
 shot('counter-group')
 assert page.locator('.stall-ticket').count()==3
 click('.stall-ticket')
 read()
 click('.stall-more')
 assert page.locator('.stall-orders button:disabled').count()==1
 click('.stall-orders button:enabled')
 done()
 d=state()
 assert d['mirrorServed'] and d['advancedS']==1 and d['coins']==140
 shot('counter-mirror')
 click('.stall-ticket[data-slot="2"]')
 read()
 sale(3)
 assert state()['sales']==2 and len(state()['gifts'])==1
 page.reload()
 page.wait_for_selector('#loading-screen.fade-out',state='attached')
 click('#btn-stall')
 frames(6)
 assert '年轻旅人' not in page.locator('.stall-tickets').inner_text()
 assert state()['sales']==2
if __name__=='__main__':
 try:
  for k in sys.argv[1:] or ['first','second','third','fifth']:
   print('Testing',k,flush=True)
   globals()[k]()
  assert not game.errors,game.errors
  print('ok',flush=True)
 except Exception:
  page.screenshot(path=game.art/'counter-error.jpg')
  raise
 finally:
  game.browser.close();game.pw.stop()
