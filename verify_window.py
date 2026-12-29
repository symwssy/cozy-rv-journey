"""First pasture order, entirely on the main canvas in an isolated save."""
from verify_game import art, browser, click, errors, frames, goto, page, press, pw, shot, state
from verify_cups import advance, stop_at, wait_step


def coffee():
    name = "手冲咖啡"
    goto("rv", station=1, km=400, coins=0)
    page.mouse.click(965, 263)  # Right-hand window, 1280 × 720
    page.wait_for_selector(".stall-brew")
    assert "朵央" in page.locator(".stall-ticket").inner_text()
    shot("window-order")
    click(".stall-brew")
    wait_step(name, "load")
    assert not page.locator("dialog[open]").count()
    assert page.locator("canvas:visible").count() == 1
    shot("window-beans")

    # Hold still on the actual bean plate, then use the keyboard on the mill.
    page.mouse.move(683, 352)
    page.mouse.down()
    page.wait_for_function("parseFloat(document.querySelector('.brew-meter').textContent) >= 13", timeout=5500)
    page.mouse.up()
    wait_step(name, "grind")
    page.keyboard.down("Space")
    page.wait_for_function("parseFloat(document.querySelector('.brew-meter').textContent) >= 72", timeout=5500)
    page.keyboard.up("Space")
    wait_step(name, "water")
    click(".brew-advance")
    wait_step(name, "heat")
    assert page.locator(".brew-advance").inner_text()=="点火烧水"
    page.locator(".brew-advance").evaluate("b=>{b.click();b.click()}")
    stage = wait_step(name, "heat")
    assert "heat" not in stage["readings"] and "继续" in page.locator(".brew-detail").inner_text()

    advance()
    press("q")
    page.locator(".brew-title").filter(has_text="已装粉").wait_for()
    assert 45 <= stop_at(45) < 80
    assert wait_step(name, "heat")["prepped"]
    shot("window-filter")
    press("Tab")
    page.wait_for_selector(".stall-brew")
    press("h")
    assert not page.locator(".stall-ticket").is_visible()
    click("#zen-exit")
    click(".stall-brew")
    assert wait_step(name, "heat")["prepped"]
    advance()
    assert 90 <= stop_at() <= 93
    wait_step(name, "bloom")
    advance()
    shot("window-bloom")
    wait_step(name, "brew")
    assert page.locator(".brew-advance").inner_text()=="按住注水"
    advance()
    assert 215 <= stop_at() <= 245
    wait_step(name, "serve")
    assert page.locator(".brew-advance").inner_text()=="按住装杯"
    advance()
    assert 80 <= stop_at() <= 90
    page.wait_for_selector('.stall-serve[data-drink="0"]')
    assert state()["drinks"][name] == 1 and not state()["brew"].get("pending")
    frames(18)
    page.mouse.move(663, 520)
    page.mouse.down()
    page.mouse.move(678, 370, steps=12)
    assert page.locator(".stall-tray.over").is_visible()
    page.screenshot(path=art / "window-drag.jpg", quality=92)
    page.mouse.up()
    paid = state()
    assert paid["sales"] == 1 and paid["coins"] > 0 and not paid["drinks"].get(name)
    page.reload()
    page.wait_for_selector("#loading-screen.fade-out", state="attached")
    press("f")
    page.wait_for_selector(".stall-brew")
    saved = state()
    assert saved["coins"] == paid["coins"] and saved["sales"] == 1 and not saved["drinks"].get(name)
    click("#bench-zen")
    click("#zen-exit")
    assert page.locator(".stall-brew").is_visible()
    print("Window, held bean plate, keyboard mill, heat and prep, bloom, drag and reload passed.")


def carry_over():
    name = "手冲咖啡"
    cup = dict(grade="A", mods=[], readings={"serve": 84})
    goto("rv", station=1, km=400, coins=0, brew=dict(pending=dict(name=name, cup=cup)))
    press("f")
    page.wait_for_selector(".stall-brew")
    assert not page.locator(".stall-serve").count()
    click(".stall-brew")
    click(".brew-stock")
    page.wait_for_selector('.stall-serve[data-drink="0"]')
    assert state()["drinks"][name] == 1 and not state()["brew"].get("pending")
    shot("window-open")
    click(".stall-close")
    shot("window-closing")
    click(".stall-stay")
    shot("window-reopen")
    press("e")
    page.wait_for_selector(".stall-receipt")
    assert state()["sales"] == 1 and not state()["drinks"].get(name)
    print("Pending cup available immediately. Closing and cancelling kept the order.")


if __name__ == "__main__":
    import sys
    try:
        page.set_default_timeout(15000)
        if "pending" not in sys.argv:
            coffee()
        carry_over()
        assert not errors, errors
    except Exception:
        page.screenshot(path=art / "window-error.jpg", quality=90)
        print(page.locator("body").inner_text()[-230:], state().get("brew"), errors)
        raise
    finally:
        browser.close()
        pw.stop()
