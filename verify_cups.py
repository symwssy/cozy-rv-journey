"""Play through the orchard, both recipes and the galley in an isolated Chrome profile."""
import os

import verify_game as game
from verify_game import art, browser, choose, click, errors, goto, page, press, pw, shot, state

game.dist = game.root / "game" / os.environ.get("CUPS_DIST", "dist")
page.set_default_timeout(45000)
dialog = page.locator("#trail[open]")
juice = page.locator('.brew-pick[aria-label="果汁"]')
tea = page.locator('.brew-pick[aria-label="花茶"]')


def visit(label):
    if dialog.count():
        press("Escape")
        dialog.wait_for(state="hidden")
    press("m")
    page.locator(".wm-place").filter(has_text=label).first.click()
    page.locator("#target").filter(has_text=label).wait_for()
    press("e")
    dialog.wait_for()


def unlock():
    goto("meadow", out=True, hudVersion=1, station=1, km=400, visit=1, pool=[0, 1, 4])
    visit("朵央")
    assert state()["recipes"] == ["花茶"]
    assert "舒缓花茶已收入菜单" in dialog.inner_text() and "拿铁" not in dialog.inner_text()
    shot("cups-shepherd")
    visit("绫姨")
    assert state()["recipes"] == ["花茶", "牧场鲜奶拿铁"]
    assert "牧场鲜奶拿铁已收入菜单" in dialog.inner_text() and "Lv.2" in dialog.inner_text()
    shot("cups-shopkeeper")
    visit("果树园")
    click(".sw-fruit:enabled")
    d = state()
    assert d["orchardFruits"] == ["红苹果"] and d["recipes"].count("果汁") == 1
    assert "鲜榨果汁已收入菜单" in dialog.inner_text()
    shot("cups-orchard")
    choose("回到房车")
    page.wait_for_selector("body[data-scene=rv]")
    print("Both hosts and the first apple unlocked their own recipes.", flush=True)


def menu(relaxed):
    click('[data-panel="craft"]')
    page.wait_for_selector("body.brewing .brew-shelf")
    assert not page.locator("dialog[open]").count()
    assert page.locator('.brew-pick[aria-label="牧场鲜奶拿铁"]').is_disabled()
    if state()["relaxed"] != relaxed:
        click(".brew-mode")
    assert state()["relaxed"] == relaxed


def wait_step(name, action):
    # Read only persisted progress. All changes come from real controls.
    page.wait_for_function("""([name, action]) => {
        const brew = JSON.parse(localStorage.getItem('slow-road.alpine.v2')).brew
        const stage = brew.stages[name]
        return !brew.spill && stage?.actions[stage.step] === action
    }""", arg=[name, action])
    return state()["brew"]["stages"][name]


def advance():
    page.locator(".brew-advance:enabled").evaluate("button => button.click()")


def stop_at(minimum=None):
    # Stop in the same animation frame that shows the requested reading. Waiting
    # for a second browser round trip can miss a short green band on SwiftShader.
    return page.wait_for_function("""minimum => {
        const meter = document.querySelector('.brew-meter')
        const value = parseFloat(meter.textContent)
        if (minimum === null ? !meter.classList.contains('green') : !(value >= minimum)) return false
        document.querySelector('.brew-advance').click()
        return {value}
    }""", arg=minimum, timeout=18000).json_value()["value"]


def finish(name):
    wait_step(name, "serve")
    advance()
    stop_at()
    page.wait_for_selector(".brew-stock")
    pending = state()["brew"]["pending"]
    assert pending["name"] == name and pending["cup"]["grade"] == "S", pending
    return pending["cup"]


def store_juice(apple):
    menu(relaxed=True)
    title, price = ("鲜榨苹果汁", 27) if apple else ("鲜榨果汁", 24)
    assert title in juice.inner_text() and f"A 级标准价 {price} 旅币" in juice.inner_text()
    shot("cups-apple-menu" if apple else "cups-fruit-menu")
    juice.click()
    stage = wait_step("果汁", "slice")
    assert stage["actions"] == ["slice", "press", "strain", "serve"]
    assert stage["fruit"] == ("红苹果" if apple else None)
    advance()
    wait_step("果汁", "press")
    advance()
    stop_at()
    wait_step("果汁", "strain")
    advance()
    cup = finish("果汁")
    assert cup.get("fruit") == ("红苹果" if apple else None)
    assert not state()["orchardFruits"]
    before = 0 if apple else 1
    assert state()["drinks"].get("果汁", 0) == before
    shot("cups-apple-ready" if apple else "cups-fruit-ready")
    click(".brew-stock")
    page.wait_for_selector("body.brewing", state="detached")
    d = state()
    assert d["drinks"]["果汁"] == before + 1 and not d.get("mugDrink")
    assert d["drinkLots"]["果汁"][-1] == cup and not d["brew"].get("pending")
    assert d["drinkLots"]["果汁"][0]["fruit"] == "红苹果"
    print(title, price, "stored once", flush=True)


def drink_tea():
    menu(relaxed=False)
    tea.click()
    wait_step("花茶", "water")
    advance()
    wait_step("花茶", "heat")
    advance()
    page.locator(".brew-parallel:enabled").evaluate("button => button.click()")
    page.locator(".brew-title").filter(has_text="干花已入壶").wait_for()
    assert 40 <= stop_at(40) < 72
    stage = wait_step("花茶", "heat")
    assert stage["prepped"] and 0 < stage["progress"] < 1 and not stage["marks"]
    assert "继续" in page.locator(".brew-detail").inner_text()
    shot("cups-heat-resume")
    advance()
    stop_at()
    stage = wait_step("花茶", "infuse")
    assert 83 <= stage["readings"]["heat"] <= 87 and not stage["prepped"]
    advance()
    assert .5 <= stop_at(.5) < 3
    stage = wait_step("花茶", "infuse")
    assert stage["progress"] > 0 and len(stage["marks"]) == 1
    assert "继续" in page.locator(".brew-detail").inner_text()
    shot("cups-steep-resume")
    advance()
    stop_at()
    cup = finish("花茶")
    assert 6 <= cup["readings"]["infuse"] <= 8
    assert "自己慢饮" in page.locator(".brew-advance").inner_text()
    shot("cups-tea-ready")
    advance()
    page.wait_for_selector("body.brewing", state="detached")
    d = state()
    assert d["mugDrink"] == "花茶" and d["mugMemory"]
    assert not d["brew"].get("pending") and not d["drinks"].get("花茶")
    assert not d["drinkLots"].get("花茶") and d["drinks"]["果汁"] == 2
    shot("cups-mug")
    print("Heating, parallel flowers, resumed infusion and a single mug passed.", flush=True)


if __name__ == "__main__":
    try:
        unlock()
        store_juice(apple=True)
        store_juice(apple=False)
        drink_tea()
        assert not errors, errors
    except Exception:
        page.screenshot(path=art / "cups-error.jpg", quality=92)
        print(page.locator("body").inner_text()[-1000:], state().get("brew"), errors, flush=True)
        raise
    finally:
        browser.close()
        pw.stop()
