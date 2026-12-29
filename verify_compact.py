"""Run against game/dist in a fresh routed Chrome context. No live origin or player data."""
from verify_game import page, browser, pw, goto, press, choose, click, state, shot, errors, frames, camera
import time

def navigate(name):
    press("m")
    choose(name)
    page.wait_for_function("n=>document.querySelector('#target').textContent.includes(n)",arg=name,timeout=150000)
    page.wait_for_function("()=>!document.querySelector('#task').textContent.includes('沿路步行')",timeout=20000)
    print("walk",name,state()['ranch']['seconds'],flush=True)

def hit_green():
    page.evaluate("""async()=>{
          const b=document.querySelector('.brew-advance'),m=document.querySelector('.brew-meter')
          b.click()
          const start=performance.now()
          while(!m.classList.contains('green')){
           await new Promise(requestAnimationFrame)
           if(performance.now()-start>8000)throw Error(m.textContent)
          }
          b.click()
        }""")

def test_arrival():
    for km in [399,799]:
        goto('rv',station=0,drive=True,cruise=True,km=km,coins=1)
        page.wait_for_function("k=>JSON.parse(localStorage.getItem('slow-road.alpine.v1')).km>=k",arg=km+1)
        d=state()
        assert d['station']==int(km==799) and d['coins']==1 and d['fareEarned']==0
        assert not page.locator('dialog[open]').count()
        print('driving',d['km'],'station',d['station'],flush=True)
    press('m')
    assert page.locator('.bc-park').count()==3
    assert '准备出发' not in page.locator('#trail').inner_text()

def test_equipment():
    goto('rv',station=1,period=1,upgrades=dict(coffee=2,grinder=True,sink=True,coldStore=True),cat='橘子')
    press('m');choose('窗边摆摊')
    page.wait_for_selector('.stall-brew')
    page.get_by_text('另做一杯',exact=True).click()
    def opt(name):
        page.locator('.brew-link').filter(has_text=name).first.click()
    opt('定量供水');opt('备粉');opt('取消预备')
    assert state()['supplies']['beans']==2 and not state()['ranch']['prepared']['beans']
    click('.brew-pick[aria-label="手冲咖啡"]')
    hit_green()
    page.get_by_text('电磨一份',exact=True).click()
    page.locator('.brew-parallel').filter(has_text='恒温').click()
    page.locator('.brew-title').filter(has_text='装粉').wait_for()
    d=state()
    assert d['ranch']['temperature']['手冲咖啡']==92 and d['supplies']['beans']==2
    shot('compact-equipment')
    page.reload()
    page.wait_for_selector('#loading-screen.fade-out',state='attached',timeout=45000)
    d=state()
    assert d['brew']['stages']['手冲咖啡']['step']==4 and d['supplies']['beans']==2

def serve(n):
    page.wait_for_selector(".stall-brew")
    started=time.monotonic()
    click(".stall-brew")
    page.wait_for_selector(".brew-advance")
    if n==1: shot("compact-kitchen")
    for _ in range(2):
        hit_green()
    click('.stall-serve')
    page.wait_for_selector('.stall-receipt')
    d=state()
    assert d['sales']==n and d['supplies']['milk']==6-n
    assert sum(d['ranch']['income'])==d['fareEarned']
    print("milk",n,"6 clicks",round(time.monotonic()-started,2),"s",d['fareEarned'],flush=True)
    if n==1:shot('compact-receipt')

def test_window():
    goto('rv',station=2,leg=2,km=800,period=1, supplies={'beans':0,'milk':6})
    press('m')
    assert page.locator('.bc-park').count()==3
    assert page.locator('.bc-label').count()==12
    assert '36%' not in page.locator('#trail').inner_text()
    shot('compact-map')
    started=time.monotonic()
    choose('窗边摆摊')
    for n in range(1,7):
        if n>1:click('.stall-next')
        serve(n)
        if n==1 or state()['fareEarned']>=120:print('elapsed since opening',round(time.monotonic()-started,2),flush=True)
    click('.stall-close');click('.stall-confirm')
    before=state()
    assert before['fareEarned']>=120
    for k in [1,2,0]:
        press('m')
        page.locator('.bc-park').nth(k).click()
        choose('回驾驶座');choose('确认移车')
        frames(10)
        assert state()['ranch']['park']==k
        camera('sit')
        shot('compact-window-'+str(k))
        assert state()['fareEarned']==before['fareEarned']
        assert state()['stallBook']==before['stallBook']
    press('m');choose('准备出发');choose('继续留镇')
    page.reload()
    page.wait_for_selector('#loading-screen.fade-out',state='attached',timeout=45000)
    press('m');choose('准备出发');choose('确认离开')
    shot('compact-review');choose('返回铃溪镇')
    assert state()['fareEarned']==before['fareEarned']

def test_walk():
    goto('meadow',out=True,station=1,km=400,period=1)
    shot('compact-lake')
    assert state()['km']==800
    navigate('石拱桥')
    shot('compact-bridge')
    press('e');choose('听桥上的两种铃声')
    choose('合上')
    navigate('绵羊栏')
    press('e');choose('认羊');choose('背上有红');choose('伸手')
    for i in range(6):page.locator('.flock').nth(i).click()
    choose('继续');choose('和洛桑');choose('一起照料')
    for n in [4,3,2]:choose(str(n)+' 只')
    choose('确认交接')
    assert state()['fareEarned']==18
    choose('合上');navigate('羊毛工坊')
    shot('compact-workshop')
    press('e');choose('洗晾');choose('洗去草屑');choose('摊开晾毛')
    assert state()['ranch']['dryAt']>state()['ranch']['seconds']
    choose('合上')
    page.reload()
    page.wait_for_selector('#loading-screen.fade-out',state='attached',timeout=45000)
    assert state()['fareEarned']==18 and 'dryAt' in state()['ranch']

def test_dairy():
    goto('meadow',station=1,out=True,period=3,ranch={'version':2,'park':1},supplies={'beans':0})
    navigate('乳品工坊')
    navigate('挤奶棚')
    press('e');choose('挤奶');choose('棚下放草');choose('放下新草')
    choose('开始挤奶');choose('洗手');choose('后腹')
    for _ in range(3):
        choose('左手');choose('右手')
    choose('封瓶')
    assert state()['supplies']['milk']==2
    choose('合上');shot('compact-barn')
    navigate('乳品工坊')
    press('e');choose('分离奶油')
    for label in ['鲜奶 1','黄油 1']:
        choose(label)
        for _ in range(6):click('.wheel')
        choose('继续')
    choose('交售黄油');choose('再想想')
    assert state()['supplies']['butter']==1 and state()['coins']==0
    choose('分离奶油');choose('交售黄油');choose('确认交接')
    assert state()['supplies']['butter']==0 and state()['fareEarned']==18
    shot('compact-butter')

def test_seasons():
    goto('rv',station=1,period=0,day=2,ranch={'version':2,'cowDay':1,'lambDay':1})
    camera('sit')
    click('#more');click('#btn-curtain');click('#btn-curtain')
    page.locator('dialog[open]').wait_for()
    assert state()['ranch']['stories']['dawn']
    choose('合上')
    click('#more');shot('compact-dawn')
    press('m');choose('门边的鲜奶')
    choose('合上')
    assert state()['supplies']['milk']==1 and state()['fareEarned']==0
    press('m')
    assert '门边的鲜奶' not in page.locator('#trail').inner_text()
    assert not page.locator('.bc-village').count()
    choose('下车')
    page.wait_for_timeout(4800)
    shot('compact-lamb')
    goto('meadow',station=1,out=True,period=1,weather='rain',supplies={'beans':0})
    shot('compact-rain')
    press('m');choose('天气');choose('天气');choose('天气');choose('合上')
    assert state()['ranch']['rainbowUntil']>state()['ranch']['seconds']
    press('e');choose('在长椅坐下')
    page.wait_for_timeout(6700)
    shot('compact-dog')
    goto('meadow',station=1,out=True,period=3,ranch={'version':2,'park':1})
    navigate('牧铃广场')
    shot('compact-night')
    press('e');choose('听整点')
    page.wait_for_function("JSON.parse(localStorage.getItem('slow-road.alpine.v1')).ranch.special.clock")
    found={str(i):'镇上' for i in range(6)}
    ranch=dict(version=2,park=2,visits=found,people={str(i):{} for i in range(6)},
        work=dict(milk=True,cream=True,spin=True,shear=True,drink=True),
        stories=dict(lamb=True,rack=True,bottle=True,dawn=True,cat='stay'),
        special={'clock':True,'return':True})
    goto('meadow',station=1,out=True,period=0,ranch=ranch,found=found,fareEarned=120)
    press('m')
    shot('compact-complete')
    choose('探索度');choose('老牧羊人的信');choose('以后再去')
    choose('合上')
    navigate('雾铃村')
    shot('compact-village')
    press('e');choose('老牧羊人')
    for n in ['低 ·','中 ·','高 ·','轻敲','调节皮带']:choose(n)
    d=state()
    assert len(d['ranch']['awards'])==5 and d['ranch']['village']['reward']
    assert d['fareEarned']==120 and not d['sales']
    choose('合上');press('m');choose('准备出发');choose('确认离开')
    assert state()['coins']==0 and len(state()['pages'])==1
    choose('返回铃溪镇')

if __name__=='__main__':
    import sys
    page.set_default_timeout(35000)
    try:
        for name,fn in [('arrival',test_arrival),('equipment',test_equipment),('window',test_window),('walk',test_walk),('dairy',test_dairy),('seasons',test_seasons)]:
            if len(sys.argv)==1 or name in sys.argv:fn()
        assert not errors,errors
    except Exception:
        print(page.locator('body').inner_text()[-850:])
        page.screenshot(path='checks/compact-failure.jpg')
        raise
    finally:
        browser.close()
        pw.stop()
