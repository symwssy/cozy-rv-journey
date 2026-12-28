"""Check progressive cabin controls against a release bundle in an isolated Chrome profile."""
import os
import verify_game as g
from verify_game import page, goto, press, click, camera, frames, shot, state

g.dist = g.root / 'game' / os.environ.get('HUD_DIST', 'dist')
intro = ['带上旧杯、多肉和耳机离开了写字楼', '开出隧道，第一次看见雪线上的蓝天']
basic = '#day-label #odometer #fuel-readout #btn-polaroid #btn-zen [data-panel=map] #btn-drive-toggle #btn-audio'
station = '#stars #trip-coins [data-panel=packing] [data-panel=craft] #more'
journal = '[data-panel=journal]'
style = '[data-panel=style]'


def check(visible='', hidden=''):
    for selectors, expected in ((visible, True), (hidden, False)):
        for selector in selectors.split():
            assert page.locator(selector).is_visible() == expected, (selector, expected)


def size(w, h):
    page.set_viewport_size({'width': w, 'height': h})
    frames(3)
    # Check hit testing too. A button inside a clipping or overlapping panel
    # can have a positive bounding box while being unreachable by touch.
    problems = page.evaluate("""() => {
      const problems = []
      for (const el of document.querySelectorAll('.hud-layer :is(button,input,.trip-stat)')) {
        const r = el.getBoundingClientRect()
        if (!r.width) continue
        const hit = document.elementFromPoint(r.x+r.width/2, r.y+r.height/2)
        if (!el.contains(hit) || r.left<0 || r.top<0 || r.right>innerWidth || r.bottom>innerHeight)
          problems.push(el.id || el.title || el.textContent)
      }
      return problems
    }""")
    assert not problems, (w, h, problems)


def sound(enabled, mixer=False):
    value = str(enabled).lower()
    assert page.locator('#btn-audio').get_attribute('aria-pressed') == value
    assert page.locator('#btn-audio').inner_text() == ('🔊' if enabled else '🔇')
    if mixer:
        assert page.locator('#mix-master').get_attribute('aria-pressed') == value


def first_ride():
    goto('rv', hudVersion=1, drive=True, events=intro)
    check(basic, f'{station} {journal} {style} #btn-stall #speed-slider')
    shot('hud-first')
    # Unlisted shortcuts and the 3D radio remain usable.
    for key, panel in [('b', '.fg-deck'), ('j', '.rb-reader'), ('u', '#trail[open]')]:
        press(key)
        check(panel)
        press('Escape')
        page.wait_for_selector('#trail[open]', state='detached')
    check(basic, f'{station} {journal} {style}')
    camera('sleep')
    check('#btn-drive-toggle.active', '#sleep-overlay')
    camera('sit')
    page.wait_for_timeout(1250)  # settle the animated camera before casting a ray
    page.mouse.move(800, 500)
    assert page.locator('#hover-hint').inner_text() == '切换电台'
    sound(False)
    page.mouse.click(800, 500)
    sound(True)
    shot('hud-radio')
    click('#btn-audio')
    sound(False)
    press('h')
    check('#zen-exit', '#top-hud #journey #control-dock')
    click('#zen-exit')
    press('p')
    page.wait_for_selector(journal)
    check(f'{basic} {journal}', f'{station} {style}')
    assert len(state()['photos']) == 1
    shot('hud-photo')
    click('#arrive')
    page.wait_for_selector('#btn-stall')
    check(f'{basic} {journal} {station} #btn-stall', f'{style} #trail[open]')
    shot('hud-station')
    click('#more')
    check('[data-panel=mixer] [data-cam=sleep]', '#speed-slider')
    for w, h in [(844, 390), (390, 812), (320, 688)]:
        size(w, h)
        shot(f'hud-full-{w}')
    click('[data-panel=mixer]')
    sound(False, True)
    station_name = page.locator('#mix-station').inner_text()
    click('#mix-next-radio')
    assert page.locator('#mix-station').inner_text() != station_name
    sound(True, True)
    click('#btn-audio')
    sound(False, True)
    page.locator('#channel-gravel').press('ArrowRight')
    sound(True, True)
    check('#mix-master', '#toast')
    shot('hud-mixer')
    click('#drawer-close')
    click('[data-cam=sleep]')
    check('#sleep-overlay')
    click('[data-period="2"]')
    check('#stars', '#sleep-overlay')
    assert state()['period'] == 2


def approach():
    size(1280, 720)
    goto('rv', hudVersion=1, km=339.9, fuel=15, events=intro, coins=39)
    check(basic, f'{station} {journal} {style} #journey.approach')
    click('#btn-drive-toggle')
    page.wait_for_selector('#journey.approach')
    click('#btn-drive-toggle')
    size(390, 812)
    shot('hud-approach')
    click('#arrive')
    page.wait_for_selector('#btn-stall')
    check(station, f'#journal-count {journal} {style} #journey.approach #trail[open]')
    click('#more')
    click('[data-cam=sleep]')
    click('#btn-wake-up')
    page.wait_for_selector('#trail[open]')
    assert '不用请假的日出' in state()['events']
    press('Escape')
    page.wait_for_selector(journal)
    check(f'{station} {journal}', style)


def restored_trips():
    size(1280, 720)
    for options in [dict(), dict(run=2, hudVersion=1)]:
        goto('rv', drive=True, **options)
        check(f'{basic} {journal} {station} {style}')
        click('#more')
        click('[data-cam=sleep]')
        check('#btn-drive-toggle.active', '#sleep-overlay')
        click('#btn-drive-toggle')
        click('[data-cam=sleep]')
        check('#sleep-overlay')
        click('#btn-stay-bed')
        click('#btn-drive-toggle')
        check('#btn-drive-toggle.active [data-cam=full].active', '#sleep-overlay')
    for options in [dict(coins=40), dict(decorOpen=True), dict(stars=[1,0,0,0,0])]:
        goto('rv', hudVersion=1, leg=2, km=412, **options)
        check(f'{station} {style}', '#btn-stall')
        click('#more')
        check('#speed-slider')
    goto('rv', hudVersion=1, station=2, km=800, leg=2, pages=[dict(chapter=0, run=1, quiet=True)])
    check(f'{station} {journal}', style)
    goto('rv', hudVersion=1, station=1, km=400, coins=40, found={'0': '牧场'})
    check(f'{station} {journal} {style}')
    click('#more')
    size(390, 812)
    shot('hud-decor')


if __name__ == '__main__':
    try:
        first_ride()
        approach()
        restored_trips()
        assert not g.errors, g.errors
        print('Progressive HUD, approach, sound, rest and narrow layout PASS')
    finally:
        g.browser.close()
        g.pw.stop()
