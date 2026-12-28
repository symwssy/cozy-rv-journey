"""First stop, peaceful route and return visits in an isolated Chrome profile."""
from verify_game import art, browser, camera, choose, click, errors, frames, goto, page, press, pw, shot, state

page.set_default_timeout(40000)
dialog = page.locator('#trail[open]')


def journal_entry():
    assert not page.locator('#trail input,#trail textarea,#trail [contenteditable]').count()
    assert len(state()['pages']) == 1
    return state()['pages'][0]


def reload():
    page.reload()
    page.wait_for_selector('#loading-screen.fade-out', state='attached')
    frames(4)


def sell(milestone=None, photo=None):
    page.wait_for_function("()=>document.querySelector('.stall-ticket')?.textContent.includes('等候')")
    click('.stall-ticket')
    assert not dialog.count()
    click('.stall-serve[data-drink="0"]')
    if milestone:
        assert milestone in page.locator('#milestone').inner_text()
        page.screenshot(path=art/photo, quality=92)
    page.wait_for_selector('.stall-receipt')


def close_stall():
    click('.stall-close')
    click('.stall-confirm')
    page.locator('.stall-window').wait_for(state='hidden')


def first_stop():
    goto('rv', hudVersion=1, km=400, station=1, visit=1, met=True,
         drinks={'手冲咖啡': 2}, drinkLots={'手冲咖啡': [{'grade': 'B'}, {'grade': 'S'}]})
    click('#btn-stall')
    sell()
    assert state()['coins'] == 34 and not state()['pages']
    click('.stall-next')
    sell('自动收录', 'pasture-star.jpg')
    d = state()
    assert d['stars'][0] == 1 and d['mood'] == 2 and d['coins'] == 51 + 40
    assert len(d['pages']) == 1 and d['pages'][0]['distance'] == 400
    close_stall()
    assert '收到 51 旅币' in page.locator('#toast').inner_text()
    reload()
    assert state()['coins'] == 91
    press('u')
    assert '工匠' not in dialog.inner_text() and '硬装' not in dialog.inner_text()
    choose('设备升级')
    choose('全景防抖云台')
    assert '第 2 章' in dialog.inner_text() and '选购' not in dialog.inner_text()
    press('Escape')
    press('m')
    assert '后半程' in dialog.inner_text() and '驶向穗仓镇' in dialog.inner_text()
    shot('pasture-route')
    choose('翻开章末手账')
    assert journal_entry()['distance'] == 400 and '400 km' in dialog.inner_text()
    shot('pasture-book')
    press('Escape')
    press('m')
    choose('驶向穗仓镇')
    assert state()['chapter'] == 1 and state()['coins'] == 91
    print('First stop, B/S sales, star, till and gate passed', flush=True)


def scenic():
    goto('rv', hudVersion=1, drinks={'手冲咖啡': 2},
         drinkLots={'手冲咖啡': [{'grade': 'B'}, {'grade': 'B'}]})
    click('#arrive')
    assert state()['station'] == 1 and not dialog.count()
    press('m')
    choose('立即加满')
    assert '安静看风景' not in dialog.inner_text() and '驶向穗仓镇' not in dialog.inner_text()
    choose('后半程')
    click('#arrive')
    assert state()['station'] == 2 and not dialog.count()
    press('m')
    choose('立即加满')
    shot('pasture-quiet')
    choose('直接启程')
    d = state()
    assert d['chapter'] == 1 and d['mood'] == 2 and d['stars'][0] == d['coins'] == 0
    entry = journal_entry()
    assert entry['distance'] == 800 and entry['quiet'] and not entry['photoCount']
    assert not any(s in entry['body'] for s in ['朵央','咖啡','拍下','织带'])
    click('#btn-drive-toggle')
    reload()
    press('m')
    choose('免费回访')
    choose('铃溪镇')
    assert state()['returnTrip']['chapter'] == 1
    choose('翻开章末手账')
    assert entry == journal_entry() and '800 km' in dialog.inner_text()
    shot('pasture-quiet-book')
    press('Escape')
    press('m')
    choose('回到主线')
    assert state()['chapter'] == 1 and state()['coins'] == 0 and state()['stars'][0] == 0
    print('Quiet round trip, no fabricated events and no payout passed', flush=True)
    # Meet the host and actually earn the star after a peaceful first trip.
    press('m')
    choose('免费回访')
    choose('铃溪镇')
    choose('从侧门下车')
    page.wait_for_selector('body[data-scene=meadow]')
    press('m')
    page.locator('.wm-place').filter(has_text='织物摊').first.click()
    frames(5)
    press('e')
    assert state()['met']
    press('Escape')
    click('#stopbar button:last-child')
    click('#btn-stall')
    sell()
    click('.stall-next')
    sell('补领', 'pasture-return.jpg')
    close_stall()
    assert state()['coins'] == 34 + 40 and state()['stars'][0] == 1
    assert journal_entry() == entry
    press('m')
    choose('回到主线')
    reload()
    assert state()['chapter'] == 1 and state()['coins'] == 74 and journal_entry() == entry
    print('Earned star on a later visit, no double payment after reload', flush=True)


def approach():
    goto('rv', hudVersion=1, km=340, fuel=15)
    page.wait_for_selector('#journey.approach')
    camera('sit')
    shot('pasture-map')
    press('Tab')
    page.wait_for_selector('#drive-panel')
    shot('pasture-dashboard')
    goto('rv', hudVersion=1, km=399.99, fuel=0.01, drive=True)
    page.wait_for_selector('#btn-stall')
    assert state()['station'] == 1 and not dialog.count()
    assert not page.locator('#journey.approach').count()
    print('Approach and automatic parking without modal passed', flush=True)


if __name__ == '__main__':
    try:
        first_stop()
        scenic()
        approach()
        assert not errors, errors
    except Exception:
        page.screenshot(path=art/'pasture-error.jpg', quality=92)
        print(page.locator('body').inner_text()[-950:])
        raise
    finally:
        browser.close()
        pw.stop()
