"""Check save deletion against game/dist in verify_game's temporary Chrome profile."""
from urllib.parse import parse_qs, urlsplit

from verify_game import art, browser, choose, errors, goto, page, press, pw, serve, shot, state


OTHER = {"other.app": "keep", "slow-roadside.settings": "unrelated"}
LEGACY = {"slow-road.legacy": "old", "slow-road.preferences.v1": "on"}
RESET = "清除存档重开"
CONFIRM = "确认清除并重开"


def storage():
    return page.evaluate("() => ({...localStorage})")


def image_count(photo_id=None):
    # A read transaction started after the shutter's write waits for it to commit.
    return page.evaluate("""id => new Promise((resolve, reject) => {
        const open = indexedDB.open('slow-road.album')
        open.onupgradeneeded = () => open.transaction.abort()
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
            const db = open.result
            try {
                const tx = db.transaction('images', 'readonly')
                const store = tx.objectStore('images')
                const count = store.count()
                const image = id && store.get(id)
                tx.onabort = () => reject(tx.error)
                tx.oncomplete = () => {
                    if (id && (!image.result?.startsWith('data:image/jpeg;base64,') ||
                               image.result !== document.querySelector('#polaroid-img').src)) {
                        reject(new Error('Album does not contain the captured photograph'))
                    } else resolve(count.result)
                }
            } catch (err) { reject(err) }
            finally { db.close() }
        }
    })""", photo_id)


def saved_trip(scene="rv"):
    stop = dict(out=True, station=1, km=400, visit=1, ticket=True, pool=[0, 1, 4])
    goto(scene, coins=73, day=4, cat="橘子", **(stop if scene == "meadow" else dict(km=120)))
    page.evaluate("items => Object.assign(localStorage, items) && true", OTHER | LEGACY)
    press("p")
    data = state()
    assert data["started"] and data["coins"] == 73 and len(data["photos"]) == 1
    photo_id = data["photos"][0]["id"]
    assert photo_id and image_count(photo_id) == 1
    return photo_id


def check_office():
    page.wait_for_selector('body[data-scene="office"] #target[data-step="rise"]')
    page.wait_for_selector("#loading-screen.fade-out", state="attached")
    assert "晚上九点四十" in page.locator("#task").inner_text()
    assert not page.locator("dialog[open]").count()
    remaining = storage()
    assert remaining == OTHER, list(remaining)
    assert image_count() == 0
    assert not errors, errors


def check_restart(name):
    check_office()
    shot("reset-" + name + "-office")
    page.reload()
    check_office()
    print(name, "reset and reload passed", flush=True)


def menu_reset(scene, name):
    photo_id = saved_trip(scene)
    before = storage()
    press("m")
    if scene == "meadow":
        page.wait_for_selector("dialog[open] .wm-place")
    page.locator("dialog[open] button").filter(has_text=RESET).first.scroll_into_view_if_needed()
    shot("reset-" + name)
    choose(RESET)
    confirm = page.locator("dialog[open] button").filter(has_text=CONFIRM)
    confirm.wait_for()
    shot("reset-" + name + "-confirm")
    assert storage() == before and image_count(photo_id) == 1
    choose("取消")
    confirm.wait_for(state="hidden")
    assert page.locator("body").get_attribute("data-scene") == scene
    assert storage() == before and image_count(photo_id) == 1

    # Cancel may return to the map or close it. Reopen from the same scene.
    if page.locator("dialog[open]").count():
        press("Escape")
        page.wait_for_selector("dialog[open]", state="hidden")
    press("m")
    choose(RESET)
    choose(CONFIRM)
    check_restart(name)


def run():
    page.set_default_timeout(45000)
    menu_reset("rv", "route")
    menu_reset("meadow", "town")
    saved_trip()
    # Leave a second live copy of the old trip running throughout the reset.
    other = page.context.new_page()
    other.route("**/*", serve)
    other.goto("https://rv.local/index.html")
    other.wait_for_selector('body[data-scene="rv"] #loading-screen.fade-out', state="attached")
    try:
        page.goto("https://rv.local/?reset=1&keep=yes#entry")
        other.wait_for_selector('body[data-scene="office"] #target[data-step="rise"]')
    finally:
        other.close()
    check_office()
    url = urlsplit(page.url)
    assert parse_qs(url.query, keep_blank_values=True) == {"keep": ["yes"]}, page.url
    assert url.fragment == "entry", page.url
    check_restart("url")
    # Failed IndexedDB transaction must leave the save available for a retry.
    photo_id = saved_trip()
    page.evaluate("""() => {
        const original = IDBObjectStore.prototype.clear
        IDBObjectStore.prototype.clear = function() {
            IDBObjectStore.prototype.clear = original
            const request = original.call(this)
            this.transaction.abort()
            return request
        }
    }""")
    press("m")
    choose(RESET)
    choose(CONFIRM)
    page.wait_for_selector('dialog[open] :text("未能完成清除")')
    assert state()["coins"] == 73 and image_count(photo_id) == 1
    choose("重新尝试清除")
    check_office()
    print("Aborted album transaction preserved the trip, retry passed", flush=True)


if __name__ == "__main__":
    try:
        run()
    except Exception:
        page.screenshot(path=art / "reset-error.jpg", quality=92)
        print(page.url, page.locator("body").inner_text()[-750:], flush=True)
        raise
    finally:
        browser.close()
        pw.stop()
