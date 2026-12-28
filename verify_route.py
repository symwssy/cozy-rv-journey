from verify_game import *
def dismiss():
 if page.locator("dialog[open]").count():press('Escape');frames(2)
def walkto(label):
 click('#stopbar button:first-child')
 page.locator('.wm-place').filter(has_text=label).first.click()
 frames(5)
 print('walkto',label,page.locator('#target').text_content(),flush=True)
def enter():
 click('#arrive')
 press('m')
 choose('从侧门下车')
 page.wait_for_selector('[data-scene=meadow]',timeout=60000)
 frames(3)
def leave():
 click('#stopbar button:last-child')
 page.wait_for_selector('[data-scene=rv]')
 click('[data-panel=map]')
 if page.locator('dialog[open]').get_by_text('立即加满').count():choose('立即加满')
def serve(n):
 # Use prepared stock here. verify_cups.py exercises the galley controls.
 count=[2,2,3,3,1][n]
 click('#btn-stall')
 for order in range(count):
  page.wait_for_function("""()=>document.querySelector('.stall-ticket')?.textContent.match(/等候|想喝热的/)""",timeout=38000)
  click('.stall-ticket')
  assert not page.locator('dialog[open]').count()
  drink=[0,3,5,0,0][n] if order==0 else 0
  cup=f'.stall-serve[data-drink="{drink}"]'
  if not page.locator(cup).count():click('.stall-more')
  click(cup)
  page.wait_for_selector('.stall-receipt',timeout=25000)
  assert state()['sales']==order+1
  if order<count-1:click('.stall-next')
 click('.stall-close')
 click('.stall-confirm')
 page.locator('.stall-window').wait_for(state='hidden')
 if n==2:assert state()['customSales']>=1
 if n==4:assert state()['mirrorServed']
 frames(4)
 print('sold',n,state()['coins'],flush=True)
def verify():
 page.set_default_timeout(32000)
 goto('rv',drive=True,drinks={'手冲咖啡':9,'果汁':1,'柠檬汽水':1},drinkLots={'柠檬汽水':[dict(grade='A',mods=['少冰'])]})
 page.set_viewport_size(dict(width=1000,height=624))
 for n,(host,work,act) in enumerate(zip(['朵央','周伯','阿海','弥生','林师傅'],['织物摊','农家集市','渔港鱼市','花农小铺','木作铺'],['选两种','分装','平安结','挑三枝','打磨'])):
  print('chapter',n,flush=True)
  enter()
  if not n:
   shot('station-in')
   click('#stopbar button:first-child');shot('station-map');dismiss()
   walkto('橘猫');shot('kitten');press('e');choose('给它');choose('带它');dismiss()
   walkto('观景台');shot('bridge');press('c')
   # A bridge photo can also discover a randomly selected keepsake.
   dismiss()
   walkto('杂货铺');press('e');read();dismiss()
  walkto(work)
  shot('town-'+str(n))
  press('e');read();choose(act);shot('craft-'+str(n))
  choose('代做');dismiss()
  assert state().get('maker')=='host'
  leave()
  dismiss()
  serve(n)
  if n==0:
   click('#stars');shot('goals');dismiss()
  if n==1:
   press('u');choose('设备升级');choose('电子秤');choose('选购');choose('确认购买');dismiss()
   assert state()['upgrades']['scale']
  if n==3:
   press('u');choose('请工匠');choose('委托工匠');choose('确认施工');dismiss()
   assert state()['build']==1
  press('m')
  if page.locator('dialog[open]').get_by_text('立即加满').count():choose('立即加满')
  choose('后半程');frames(4)
  if n in [0,2,4]:shot('ride-'+str(n))
  click('#arrive')
  press('m');choose('立即加满')
  choose('翻开章末手账' if n==0 else '收好这一程');shot('book-'+str(n))
  assert len(state()['pages'])==n+1 and state()['stars'][n]>=1
  assert not page.locator('#trail input,#trail textarea,#trail [contenteditable=true]').count()
  dismiss();click('[data-panel=map]')
  choose('驶向' if n<4 else '驶入故乡');frames(6)
  if n==4:page.wait_for_selector('[data-scene=meadow]')
  assert state()['chapter']==min(n+1,4)
 walkto('推开家门');press('e');read();choose('空手回家');read();choose('第一声牧铃');shot('ending')
 assert state().get('finished') and len(state()['photos'])>=1
 assert not errors,errors
 print('ALL PASSED',flush=True)
try:verify()
except:
 print(page.locator('body').inner_text()[-1100:]);shot('route-error');raise
finally:browser.close();pw.stop()
