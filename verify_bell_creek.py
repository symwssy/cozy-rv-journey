"""Visit the first town in an isolated profile. Exercise the physical sites and read-only keepsakes."""
from verify_game import art, browser, choose, click, errors, goto, page, press, pw, shot, state
from verify_town import close, visit

def first_walk():
    goto("meadow",out=True,station=1,km=400,visit=1,weather="rain",period=1,ticket=True,pool=[0,1,4],gifts=["牧场奶糖"])
    shot("bell-start")
    press("m")
    assert not page.locator(".wm-place").filter(has_text="工匠").count()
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

if __name__=="__main__":
    import sys
    page.set_default_timeout(9000)
    try:
        for section in sys.argv[1:] or ["first","again","dawn"]:
            {"first":first_walk,"again":again,"dawn":dawn}[section]()
        assert not errors,errors
        print("Bell Creek passed")
    except Exception:
        page.screenshot(path=art/"bell-error.jpg",quality=90)
        print(page.locator("body").inner_text()[-320:],errors)
        raise
    finally:
        browser.close()
        pw.stop()
