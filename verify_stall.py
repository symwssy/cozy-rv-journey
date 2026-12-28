"""Isolated browser integration checks for the serving window and its till."""
import os,sys
import verify_game as game
from verify_game import page, goto, state, click, choose, press, read, shot, frames
game.dist=game.root/'game'/os.environ.get('STALL_DIST','dist')
page.set_default_timeout(45000)
def begin(ch,level,drinks,lots,**kw):
 goto('rv',station=1,km=400,ticket=True,pool=[1,2,3],chapter=ch,coins=0,
      upgrades=dict(bar=level,coffee=3 if ch else 1,tea=1,ice=ch>=2),
      recipes=['花茶','果汁','柠檬汽水','海风气泡美式','焦香麦茶','玫瑰薰衣草茶','林间松子摩卡','牧场鲜奶拿铁'],
      drinks=drinks,drinkLots=lots,**kw)
 click('#btn-stall')
 page.wait_for_function("()=>[...document.querySelectorAll('.stall-ticket')].length && [...document.querySelectorAll('.stall-ticket')].every(b=>!b.textContent.includes('走来'))")
def cup(grade,*mods):
 return dict(grade=grade,mods=list(mods),reason='')
def done():
 page.wait_for_selector('#trail[open] .stall-receipt')
 read()
def sale(n):
 click(f'#trail [data-drink="{n}"]')
 done()
def first():
 begin(0,1,{'手冲咖啡':2},{'手冲咖啡':[cup('B'),cup('S')]})
 shot('counter-first')
 click('.stall-ticket')
 shot('counter-order')
 read()
 choose('去做饮品')
 page.wait_for_selector('.brew-work')
 choose('返回摊位')
 btn=page.locator('#trail [data-drink="0"]')
 btn.drag_to(page.locator('.stall-tray'))
 done()
 shot('counter-paid')
 d=state()
 assert d['sales']==d['salesS']==1 and d['coins']==34 and d['drinks']['手冲咖啡']==1
 assert d['gifts']==['牧场奶糖']
 choose('招呼下一位')
 page.wait_for_function("()=>document.querySelector('.stall-ticket').textContent.includes('邮差 · 等候')")
 click('#btn-stall')
 sale(0)
 assert state()['sales']==2 and state()['salesS']==1 and state()['coins']==51
 choose('收摊')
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
 assert '洒出来也没关系' in page.locator('#trail').inner_text()
 choose('收摊')
def third():
 begin(2,2,{'柠檬汽水':1},{'柠檬汽水':[cup('A','多冰')]})
 shot('counter-coast')
 click('.stall-ticket[data-slot="1"]')
 sale(5)
 d=state()
 assert d['newSales']==d['customSales']==1 and d['coins']==56
 choose('收摊')
def fifth():
 begin(4,3,{'林间松子摩卡':1,'果汁':1},{'林间松子摩卡':[cup('S')]})
 shot('counter-group')
 assert page.locator('.stall-ticket').count()==3
 click('.stall-ticket')
 read()
 assert page.locator('#trail button:disabled').count()==1
 click('#trail .stall-orders button:enabled')
 done()
 d=state()
 assert d['mirrorServed'] and d['advancedS']==1 and d['coins']==140
 shot('counter-mirror')
 choose('合上')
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