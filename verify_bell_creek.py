"""Visit the first town in an isolated profile. Exercise the physical sites and read-only keepsakes."""
from verify_game import art, browser, camera, choose, click, errors, goto, page, press, pw, shot, state
from verify_town import close, visit

def first_walk():
    goto("meadow",out=True,station=1,km=400,visit=1,weather="rain",period=1,ticket=True,pool=[0,1,4],gifts=["牧场奶糖"])
    shot("bell-start")
    press("m")
    assert not page.locator(".wm-place").filter(has_text="工匠").count()
    numbers=page.locator(".wm-place .wm-num").all_text_contents()
    assert numbers==page.locator(".wm-pin .wm-num").all_text_contents()==[f"{n+1:02}" for n in range(len(numbers))]
    shot("bell-map")
    visit("牧栏","bell-farm")
    choose("递一把嫩草")
    shot("bell-grass")
    visit("长椅")
    choose("歇一会儿")
    page.locator("#target").filter(has_text="起身").wait_for()
    shot("bell-sit")
    press("e")
    page.locator("#target").filter(has_text="长椅").wait_for()
    visit("杂货铺","bell-goods")
    choose("送一件东西")
    choose("牧场奶糖")
    shot("bell-gift")
    assert state()["friendship"]["绫姨"] == 1 and not state()["gifts"]
    choose("接着聊")
    choose("听听店里的事")
    visit("留言簿")
    click(".weaver-card")
    shot("bell-note")
    choose("取走")
    assert state()["found"]["4"]
    visit("水车溪岸")
    for i in range(3):
        page.locator(".sw-fish").nth(i).press("Enter")
    assert len(state()["fish"])==3
    visit("橘猫","bell-cat")
    assert "雨水" in page.locator("#trail").inner_text()
    choose("给它一点食物")
    choose("带它回车")
    close()
    press("m")
    choose("回车")
    page.wait_for_selector("body[data-scene=rv]")
    assert state()["cat"]=="橘子"
    press("m")
    choose("窗台与猫")
    choose("喂食与抚摸")
    close()
    shot("bell-bed")
    press("m")
    choose("窗台与猫")
    choose("喂食与抚摸")
    choose("添一小碗猫粮")
    shot("bell-pet")
    assert state()["petFed"]==state()["day"]
    page.wait_for_timeout(1750)
    shot("bell-rub")
    camera_view("sit")
    shot("bell-window")

def camera_view(view):
    page.locator("[data-cam="+view+"]").evaluate("b=>b.click()")

def again():
    goto("meadow",out=True,station=2,km=800,visit=2,weather="clear",period=3,stars=[1,0,0,0,0],ticket=True,pool=[0,2,4],coins=250)
    shot("bell-night")
    visit("工匠","bell-fix")
    assert "委托工匠" in page.locator("#trail").inner_text()
    choose("委托工匠")
    choose("确认施工")
    assert state()["build"]==1 and state()["coins"]==30
    visit("杂货铺","bell-again")
    visit("朵央","bell-loom")
    visit("橘猫")
    assert "镇上的人" in page.locator("#trail").inner_text()

def dawn():
    goto("rv",station=1,km=400,visit=1,period=0,fish=[0,1,2])
    click("#more")
    click("#btn-curtain")
    click("#btn-curtain")
    assert state()["events"].count("不用请假的日出")==1
    close()
    press("j")
    click(".rb-cab-nav button:nth-child(2)")
    body=page.locator(".rb-cab-body").inner_text()
    assert "日出" in body and "溪边速写" in body
    shot("bell-mementos")

def prize():
    goto("meadow",out=True,station=2,km=800,visit=2,period=1,stars=[2,0,0,0,0],
         found={i:"铃溪镇" for i in range(6)},made="彩色织带",maker="player",
         decor=["0-ornament","0-cloth","1-ornament","2-ornament","3-cloth"],
         worn={"cloth":3,"ornament":1})
    press("m")
    page.locator(".wm-place").filter(has_text="房车侧门").first.click()
    shot("bell-star")
    assert state()["stars"][0]==3
    press("e")
    page.wait_for_selector("[data-scene=rv]")
    press("u")
    choose("涂料与软装")
    for item in ["暖黄星星灯","米白亚麻帘","玻璃风铃"]:
        choose(item)
    equipped={"ornament":0,"cloth":0,"vinyl":1,"chime":2,"bedding":3}
    assert state()["worn"]==equipped,state()["worn"]
    shot("bell-decor")
    choose("玻璃风铃")
    del equipped["chime"]
    page.reload()
    page.wait_for_selector("#loading-screen.fade-out",state="attached")
    assert state()["worn"]==equipped

def garden():
    goto("rv",station=2,km=800,visit=2,period=1,build=1,growth=1,
         found={0:"溪畔",1:"铃溪镇",2:"花箱"},gifts=["牧场奶糖"])
    def shelf(name):
        press("m")
        choose("窗台与猫")
        choose(name)
    shelf("三连花槽")
    choose("二号盆")
    choose("三号盆")
    choose("一号盆")
    choose("二号盆")
    assert [p["stage"] for p in state()["pots"]]==[2,2,1]
    shot("bell-seeds")
    close()
    camera("sleep")
    click('[data-period="1"]')
    shelf("三连花槽")
    assert [p["stage"] for p in state()["pots"]]==[3,3,1]
    shot("bell-bloom")
    page.set_viewport_size({"width":390,"height":812})
    shot("bell-bloom-mobile")
    page.set_viewport_size({"width":1280,"height":720})
    choose("一号盆")
    assert state()["bookmark"] and [p["stage"] for p in state()["pots"]]==[2,3,1]
    choose("回到窗台")
    choose("布置车厢")
    for place,item in enumerate(["牧场奶糖","白纹石","旧牧铃"],1):
        choose(item)
        choose("摆在壁架 "+str(place))
        if place==1:
            choose("转动")
        if place<3:
            choose("返回")
    shot("bell-shelf")
    assert state()["slots"]==[None]*3+["牧场奶糖",0,1] and state()["angles"]["牧场奶糖"]==1
    choose("摆在窗边 2")
    shot("bell-ledge")
    assert state()["slots"]==[None,1,None,"牧场奶糖",0,None]
    page.reload()
    page.wait_for_selector("#loading-screen.fade-out",state="attached")
    press("j")
    click(".rb-cab-nav button:nth-child(2)")
    body=page.locator(".rb-cab-body").inner_text()
    assert "开了格桑花" in body and "格桑花书签" in body,body
    assert not page.locator(".rb-cab-body button").count()

if __name__=="__main__":
    import sys
    page.set_default_timeout(9000)
    try:
        sections={"first":first_walk,"again":again,"dawn":dawn,"prize":prize,"garden":garden}
        for section in sys.argv[1:] or sections:
            sections[section]()
        assert not errors,errors
        print("Bell Creek passed")
    except Exception:
        page.screenshot(path=art/"bell-error.jpg",quality=90)
        print(page.locator("body").inner_text()[-320:],errors)
        raise
    finally:
        browser.close()
        pw.stop()
