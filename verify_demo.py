"""Use a fresh Chromium profile. The pool is pinned, all clicks use the release UI."""
from verify_game import *
page.set_default_timeout(32000)
def near(label):
 press('m')
 page.locator('.wm-place').filter(has_text=label).first.click()
 frames(5)
def esc():
 if page.locator('dialog[open]').count():press('Escape');frames(2)
def validate():
 goto('rv',station=1,leg=1,km=400,visit=1,ticket=True,pool=[2,3,5],sales=2)
 click('[data-panel=packing]')
 deck=page.locator('.fg-deck')
 assert deck.locator('button:disabled').count()==6
 assert not any(t in deck.inner_text() for t in ['花院','溪桥','牧铃','格桑花','站棚'])
 shot('demo-unseen')
 esc();press('h');click('#zen-exit')
 click('#btn-audio')
 click('#arrive')
 page.wait_for_selector('[data-scene=meadow]')
 press('h');click('#zen-exit')
 near('观景台');press('p');frames()
 assert '5' in state()['found'] and len(state()['photos'])==1
 shot('demo-stamp');esc()
 near('站棚');press('e');choose('保存环境声');esc()
 d=state()
 assert d['stars'][0]==1 and len(d['pages'])==1 and d['pages'][0]['distance']==400
 near('花院');press('e');choose('留种');esc()
 near('织物摊');press('e');choose('选两种')
 canvas=page.locator('.workshop canvas');canvas.scroll_into_view_if_needed()
 def point(x,y):
  a=canvas.bounding_box()
  return a['x']+a['width']*x,a['y']+a['height']*y
 for x in [.11,.44]:page.mouse.click(*point(x,.82))
 for k in range(9):
  if page.locator('.ws-keep').is_visible():break
  a,b=(.15,.85) if k%2==0 else (.85,.15)
  page.mouse.move(*point(a,.31));page.mouse.down()
  page.mouse.move(*point(b,.31),steps=5);page.mouse.up()
 click('.ws-keep');esc()
 assert state()['maker']=='player'
 click('#stopbar button:last-child');frames(4)
 press('b');shot('demo-deck')
 assert len(state()['found'])==3 and deck.locator('svg').count()==3
 assert '3 / 30' in page.locator('.fg-total').inner_text()
 click('.fg-deck .lit');assert page.locator('.fg-sketch').count()==1;esc()
 press('j')
 shelf=page.locator('.rb-cabinet')
 assert shelf.locator('.lit').count()==3
 shot('demo-album');click('.rb-rack .lit');shot('demo-notes')
 choose('手作纪念');assert '亲手做了手编织带' in shelf.inner_text()
 choose('风景相册');click('.rb-snapshots .rb-photo')
 page.wait_for_function("()=>document.querySelector('.rb-viewer img')?.naturalWidth>0")
 choose('返回手账')
 choose('声音磁带');choose('回听采音');assert '正在回听' in shelf.inner_text()
 assert not page.locator('#trail input,#trail textarea,#trail [contenteditable]').count()
 esc();press('m');choose('后半程');click('#arrive')
 assert not page.locator('dialog[open]').count()
 press('m');choose('立即加满');choose('翻开章末手账')
 d=state()
 assert d['mood']==2 and d['pages'][0]['photoCount']==1
 assert '织带' in d['pages'][0]['body'] and d['pages'][0]['distance']==400 and len(d['pages'])==1
 shot('demo-bound')
 for label in ['横版 PNG','竖版 PNG']:
  with page.expect_download() as task:choose(label)
  assert task.value.path().stat().st_size>10000
 esc();press('m');choose('窗台与猫');choose('工位上的多肉')
 assert '周伯' not in page.locator('#trail').inner_text()
 esc()
 page.reload()
 page.wait_for_selector('#loading-screen.fade-out',state='attached')
 press('j');choose('风景相册');click('.rb-snapshots .rb-photo')
 page.wait_for_function("()=>document.querySelector('.rb-viewer img')?.naturalWidth>0")
 choose('返回手账')
 page.set_viewport_size(dict(width=390,height=812))
 choose('风物图鉴');shelf.scroll_into_view_if_needed();shot('demo-narrow')
 assert state()['coins']==d['coins'] and len(state()['pages'])==1
 assert not errors,errors
 print('P0 demo integration passed',flush=True)
try:validate()
except Exception:
 print(page.locator('body').inner_text()[-750:]);shot('demo-debug');raise
finally:browser.close();pw.stop()
