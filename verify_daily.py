"""Second round fixtures only. Chrome is isolated and every request is routed to dist."""
from verify_game import page,browser,pw,press,goto,frames,state,shot,choose,click,errors
import sys
def load(**opts):
    goto('rv',station=1,km=800,**opts)
def panel():
    click('#daily-panel')
def reload():
    page.reload()
    page.wait_for_selector('#loading-screen.fade-out',state='attached',timeout=45000)
def kitchen():
    load(period=1,supplies=dict(toast=2,egg=2,milk=1,beans=125))
    panel()
    choose('共享库存');choose('冰箱');shot('daily-fridge')
    choose('全部库存');choose('厨房吊柜');shot('daily-pantry')
    choose('全部库存');choose('床底');shot('daily-tools')
    choose('全部库存');choose('返回日常')
    choose('车内灶台');choose('研究新菜')
    choose('鸡蛋');choose('鸡蛋')
    assert '换一份食材' in page.locator('#trail').inner_text()
    choose('重新选材');choose('鸡蛋');choose('鲜奶');choose('吐司')
    choose('确认组合')
    assert '最后一份鲜奶' in page.locator('#trail').inner_text()
    shot('daily-research')
    choose('试做');choose('装入餐盒')
    assert state()['supplies']['milk']==0 and state()['daily']['boxes']['french']==1
    reload();panel();choose('餐盒');choose('吃掉')
    assert state()['daily']['boxes']['french']==0 and 'french' in state()['daily']['known']
def sleep():
    load(period=0,daily={'power':0,'water':0},ranch=dict(version=2,cowDay=1))
    panel();shot('daily-board')
    choose('免费接水充电')
    assert state()['daily']['water']==100
    choose('卧铺休息')
    assert page.locator('#btn-wake-up').is_hidden()
    click('[data-period="1"]');assert state()['day']==1
    panel();choose('卧铺休息')
    assert page.locator('[data-period="1"]').is_hidden()
    click('[data-period="3"]')
    reload();panel();choose('卧铺休息')
    shot('daily-sleep')
    click('#btn-alarm')
    choose('合上');assert state()['day']==2
    press('m');choose('门边的鲜奶');choose('合上')
    reload()
    assert state()['day']==2 and state()['supplies']['milk']==1
    press('m');assert '门边的鲜奶' not in page.locator('#trail').inner_text()
    goto('meadow',station=1,out=True,daily={'time':90000,'water':0,'power':0})
    choose('直接回床');click('#btn-wake-up');choose('合上')
    assert state()['day']==2 and state()['daily']['water']==0
def friends():
    r=dict(version=2,people={'0':dict(talks=1,gifts=[],events=['初次谈话','听完第一声牧铃'],story=True,shared=True)})
    load(period=2,ranch=r,fareEarned=120)
    page.wait_for_function("()=>document.querySelector('#daily-panel').textContent.includes('敲窗')")
    page.wait_for_timeout(3200);shot('daily-knock')
    panel();choose('朵央在敲窗');choose('现在去')
    shot('daily-invite');choose('把热奶')
    choose('合上');press('m');choose('准备出发');choose('确认离开')
    choose('旅途信箱');choose('未读')
    shot('daily-letter');choose('下次见面再聊')
    reload();panel();choose('旅途信箱')
    assert '已回复' in page.locator('#trail').inner_text()
    assert state()['ranch']['people']['0']['reply']=='下次见面再聊'
    assert len(state()['pages'])==1
    choose('合上');press('j');choose('手作纪念')
    assert '来信' in page.locator('#trail').inner_text()
def pets():
    load(pets=[dict(id='orange',name='橘子',follow=True,affection=0),dict(id='fixture',name='测试伙伴',follow=True,affection=0)])
    panel();choose('旅途伙伴');choose('测试伙伴');choose('喂食');choose('留在车里')
    choose('返回伙伴');choose('陪它们一起玩')
    shot('daily-pair')
    reload()
    assert len(state()['pets'])==2 and not state()['pets'][1]['follow']
def village():
    from verify_compact import navigate
    goto('meadow',station=1,out=True,period=3,daily={'time':24*3600+180},ranch={'version':2,'park':2,'awards':['老牧羊人的信']})
    navigate('雾铃村')
    page.get_by_text('直接回床',exact=True).wait_for(timeout=30000)
    shot('daily-village')
    choose('沿路走回房车')
    page.wait_for_timeout(1100)
    assert not page.locator('dialog[open]').count()
    assert '房车侧门' in page.locator('#task').inner_text()
    press('m')
    choose('直接回床');click('#btn-wake-up');choose('合上')
    assert state()['day']==2 and state()['ranch']['park']==2
    assert state()['daily']['time']<8*3600
def adoption():
    from verify_compact import navigate
    for full in [False,True]:
        pets=[dict(id='test'+str(i),name='测试'+str(i),follow=False) for i in range(2)] if full else []
        goto('meadow',station=1,out=True,weather='rain',pets=pets)
        navigate('站棚与犬舍')
        press('e');choose('喂橘猫')
        if full:
            assert '邀请上车' not in page.locator('#trail').inner_text()
            shot('daily-full');choose('托洛桑照看')
            assert state()['pets']==pets and state()['ranch']['stories']['cat']=='stay'
        else:
            choose('托洛桑照看');choose('合上')
            press('e');choose('喂橘猫');choose('邀请上车')
            assert not state()['pets']
            shot('daily-adopt');choose('确认领养');choose('合上')
            reload()
            assert [p['id'] for p in state()['pets']]==['orange']
def midnight():
    load(period=3,daily={'time':23*3600+53*60},supplies=dict(beans=0,milk=2))
    press('f');page.wait_for_selector('.stall-brew')
    page.wait_for_function("()=>JSON.parse(localStorage['slow-road.alpine.v2']).daily.time>=86400")
    click('.stall-brew');page.wait_for_selector('.brew-advance')
    click('.brew-advance');page.wait_for_timeout(750)
    press('Escape')
    data=state()
    assert data['ranch']['orders'] and data['brew']['stages']['牧场热牛奶']['progress']>0
    reload();press('f');click('.stall-brew')
    shot('daily-midnight')
    assert state()['ranch']['orders'][0]['key']==data['ranch']['orders'][0]['key']
    assert state()['supplies']['milk']==2
if __name__=='__main__':
    page.set_default_timeout(16000)
    try:
        for fn in [kitchen,sleep,friends,pets,midnight,adoption,village]:
            if len(sys.argv)==1 or fn.__name__ in sys.argv:
                fn()
                print('OK',fn.__name__,flush=True)
        assert not errors,errors
    except Exception:
        print(page.locator('body').inner_text()[-690:])
        page.screenshot(path='checks/daily-error.jpg')
        raise
    finally:
        browser.close();pw.stop()
