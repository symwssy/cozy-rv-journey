"""Purchase equipment and make two pasture lattes in an isolated release build."""
from verify_game import art, browser, choose, click, errors, goto, page, press, pw, shot, state
from verify_cups import advance, stop_at, wait_step

name = "牧场鲜奶拿铁"


def purchase(label, cost):
    coins = state()["coins"]
    choose(label)
    choose("选购")
    choose("确认购买")
    assert state()["coins"] == coins-cost


def tools():
    for recipe, step in [("花茶", "water"), ("果汁", "slice")]:
        goto("rv", station=1, km=400, recipes=[recipe], met=True, orchardFruits=["红苹果"],
             upgrades=dict(tea=2, scale=True))
        click("[data-panel=craft]")
        click(f'.brew-pick[aria-label="{recipe}"]')
        wait_step(recipe, step)
        shot("latte-tools-" + step)


def brew(level):
    high = level == 3
    goto("rv", station=1, km=400, coins=1200, sales=2, clerkMet=True, recipes=[name],
         stars=[level-1, 0, 0, 0, 0], stallBook=dict(pastureGifts=2, orders=5),
         upgrades=dict(bar=level-1, coffee=level-1))
    press("u")
    choose("设备升级")
    purchase("半自动意式咖啡机" if high else "黄铜温控壶", 280 if high else 120)
    purchase("露营咖啡吧" if high else "加长暖木", 300 if high else 140)
    purchase("电子秤", 70)
    press("Escape")
    press("f")
    page.wait_for_function("""n=>{
        const tickets=[...document.querySelectorAll('.stall-ticket')]
        return tickets.length===n&&tickets.every(b=>b.textContent.includes('等候'))
    }""", arg=level)
    click(f'.stall-ticket[data-slot="{level-1}"]')
    click('.stall-ticket[data-slot="0"]')
    shot(f"latte-{level}-queue")
    click(".stall-brew")
    s = wait_step(name, "load")
    assert page.locator(".brew-advance").inner_text()=="按住称豆"
    assert s["actions"] == ["load","grind"] + (["tamp"] if high else []) + ["extract","milk","steam","art"]
    for step in s["actions"]:
        if step == "milk":
            continue
        saved = wait_step(name, step)
        if step == "extract":
            assert ("22–31" if high else "24–29") in page.locator(".brew-band").inner_text()
            shot(f"latte-{level}-machine")
        if step == "steam":
            assert saved["readings"]["milk"] == 50
        if step == "art":
            chips = page.locator(".brew-pattern")
            assert chips.count() == (2 if high else 0)
            if high:
                chips.last.click()
                assert chips.last.get_attribute("aria-pressed") == "true"
                assert "格桑花" in page.locator(".brew-detail").inner_text()
                page.set_viewport_size(dict(width=320, height=688))
                shot("latte-narrow")
                assert page.evaluate("""() => {
                  const rect = s=>document.querySelector(s).getBoundingClientRect()
                  const strip=document.querySelector('.brew-strip')
                  return rect('.stall-tickets').bottom <= rect('.brew-top').top &&
                      strip.scrollWidth <= strip.clientWidth && rect('.brew-advance').right<=320
                }""")
                page.set_viewport_size(dict(width=1280, height=720))
            shot(f"latte-{level}-art")
        advance()
        if step == "extract":
            press("q")
        if step == "steam":
            page.wait_for_function("parseFloat(document.querySelector('.brew-meter').textContent)>=35")
            click(".brew-depth")
        stop_at()
    page.wait_for_selector(".stall-serve")
    cup = state()["drinkLots"][name][-1]
    assert cup["pattern"] == ("flower" if high else "heart") and cup["grade"] == "S", cup
    assert "serve" not in cup["readings"]
    shot(f"latte-{level}-ready")
    before = state()["coins"]
    press("e")
    page.wait_for_selector(".stall-receipt")
    words = page.locator(".stall-bar").inner_text()
    assert state()["coins"]-before == (84 if high else 67), words
    assert ("格桑花" in words) == high and ("牧场花纹小费" in words) == high, words
    assert state()["gifts"].count("牧场奶糖") == (2 if high else 1)
    shot(f"latte-{level}-receipt")
    print(level, cup["pattern"], state()["coins"]-before, "passed", flush=True)


if __name__ == "__main__":
    import sys
    try:
        for level in map(int, sys.argv[1:] or [2, 3]):
            brew(level)
        if len(sys.argv)==1:
            tools()
        assert not errors, errors
    except Exception:
        page.screenshot(path=art/"latte-error.jpg", quality=90)
        print(page.locator("body").inner_text()[-250:], state().get("brew"), errors, flush=True)
        raise
    finally:
        browser.close()
        pw.stop()
