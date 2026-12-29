"""Exercise five optional village stories and both stops in a fresh Chrome profile.

Build first with npm.cmd --prefix game run build -- --outDir dist-town
"""
import verify_game as app
from verify_game import (browser, choose, click, errors, frames, goto, page, press,
                         pw, shot, state)

towns = ["铃溪镇", "穗仓镇", "潮汐镇", "风信镇", "木溪镇"]
hosts = ["朵央", "周伯", "阿海", "弥生", "林师傅"]
asks = ["最亮的线", "一直住", "出海吗", "剪剩的", "这么小"]
sites = ["水车溪岸", "果树园", "寄信桌", "花院", "工具棚"]
acts = ["认一条鱼", "摘蜜橙", "读明信片", "去花院浇水", "去后巷"]
replies = ["浮标红", "摘过了", "写信的人", "浇好了", "理好了"]
dialog = page.locator("#trail[open]")


def close():
    if dialog.count():
        press("Escape")
        dialog.wait_for(state="hidden")


def interact(label):
    marker = page.locator("#target").filter(has_text=label)
    marker.wait_for()
    press("e")
    dialog.wait_for()


def visit(label, photo=None):
    close()
    press("m")
    page.locator(".wm-place").filter(has_text=label).first.click()
    if photo:
        shot(photo)
    interact(label)


def return_to_route():
    close()
    click("#stopbar button:last-child")
    page.wait_for_selector("body[data-scene=rv]")
    press("m")


def watch_fish():
    # Use keyboard activation because the targets swim in CSS.
    for i in (0, 0, 1, 2):
        page.locator(".sw-fish").nth(i).press("Enter")
    assert state()["fish"] == [0, 1, 2]
    assert "3 / 3" in dialog.inner_text()
    shot("detour-creek")


def tell_story(index):
    print("story", towns[index], flush=True)
    host = hosts[index]
    visit(host)
    assert state()["met"] and state()["recipes"]
    choose(asks[index])
    choose("接着听")
    choose(acts[index])
    if index == 0:
        shot("detour-bank")
    interact(sites[index])
    if index == 0:
        watch_fish()
    elif index == 1:
        click(".sw-fruit")
        assert "蜜橙" in state()["orchardFruits"]
    elif index == 2:
        assert state()["townMemory"]["letterRead"]
    else:
        choose("浇花" if index == 3 else "帮忙整理工具")
    visit(host)
    choose("回来说说")
    choose(replies[index])
    assert state()["storyBeat"] == 3 and state()["friendship"][host] == 1
    choose("再聊两句")
    choose("听听私房故事")
    close()


def send_card(index):
    visit("寄信桌", "detour-post" if index == 0 else None)
    assert "看看我留下" not in dialog.inner_text()
    choose("留一句给")
    text = dialog.locator(".choices button").first.inner_text()
    dialog.locator(".choices button").first.click()
    assert state()["posted"] == text
    if index == 0:
        shot("detour-card")
    choose("再读陌生人的信")
    assert "留一句给" not in dialog.inner_text()
    choose("看看我留下")
    assert text in dialog.inner_text()
    return text


def check_basket():
    visit("果树园", "detour-orchard")
    click(".sw-fruit")
    assert state()["orchardFruits"] == ["红苹果"]
    page.reload()
    page.wait_for_selector("body[data-scene=meadow]", timeout=60000)
    visit("果树园")
    assert page.locator(".sw-fruit").count() == 4
    shot("detour-basket")
    for _ in range(2):
        click(".sw-fruit:enabled")
    assert state()["harvested"] and len(state()["orchardFruits"]) == 3
    visit("果树园")
    assert page.locator(".sw-fruit").count() == 0
    visit("朵央")
    choose("送一件东西")
    choose("红苹果")
    assert state()["friendship"]["朵央"] == 2
    assert len(state()["orchardFruits"]) == 2


def delivery():
    visit("杂货铺")
    assert "舒缓花茶" in dialog.inner_text()
    choose("打听邮差")
    interact("邮差")
    choose("顺路帮忙")
    visit("杂货铺")
    choose("交给店主")
    choose("带着回信")
    interact("邮差")
    choose("递出回信")
    assert state()["vouchers"] == 2
    visit("杂货铺")
    choose("兑换 · 羊毛毯")
    assert state()["vouchers"] == 1 and state()["goods"] == [0]
    choose("找散步的老人")
    interact("老人")
    choose("坐一会儿")
    assert "铃溪镇的往事" in dialog.inner_text()


def run():
    # Other towns are unlocked for free travel. Their quests start untouched.
    goto("meadow", out=True, station=1, km=400, visit=1, ticket=True,
         stallBook={"regulars": {"铃溪镇·shopkeeper": {"drink": "花茶", "visits": 1}}},
         friendship={"绫姨": 1},
         pool=[0, 1, 4], stars=[0, 1, 1, 1, 1])
    visit("留言簿")
    choose("取走织纹样卡")
    assert not state()["met"] and "留言簿" in state()["found"]["4"]
    tell_story(0)
    check_basket()
    letter = send_card(0)
    delivery()
    return_to_route()
    choose("后半程")
    press("m")
    choose("前往下一站")
    press("m")
    choose("从侧门下车")
    visit("寄信桌")
    choose("看看我留下")
    assert letter in dialog.inner_text() and state()["period"] == 2
    visit("果树园")
    assert page.locator(".sw-fruit").count() == 5 and not state()["harvested"]
    visit("朵央")
    assert "上回你送来的红苹果" in dialog.inner_text()
    assert state()["vouchers"] == 2
    return_to_route()
    choose("立即加满")
    for i in range(1, 5):
        choose("免费回访")
        choose(towns[i])
        choose("从侧门下车")
        tell_story(i)
        send_card(i)
        return_to_route()
    choose("回到主线")
    frames()
    assert state()["posted"] == letter and state()["chapter"] == 0
    assert state()["delivery"] == 3 and state()["storyBeat"] == 3
    assert all(state()["archives"][str(i)]["storyBeat"] == 3 for i in range(1, 5))
    assert len({state()["archives"][str(i)]["posted"] for i in range(1, 5)}) == 4
    assert not errors, errors
    print("All five town stories and postcards passed.", flush=True)


if __name__ == "__main__":
    app.dist = app.root / "game" / "dist-town"
    try:
        run()
    except Exception:
        print(page.locator("body").inner_text()[-1200:], flush=True)
        shot("detour-error")
        raise
    finally:
        browser.close()
        pw.stop()
