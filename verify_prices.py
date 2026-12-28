"""Check the same bill in the kitchen, serving window, till and closing note."""
import os
import verify_game as game
from verify_game import page, goto, click, press, state, shot

game.dist = game.root / 'game' / os.environ.get('PRICE_DIST', 'dist')
page.set_default_timeout(45000)


def visible_text(selector):
    node = page.locator(selector)
    node.wait_for(state='visible')
    assert node.evaluate('el => el.scrollWidth <= el.clientWidth + 1')
    assert node.evaluate("""el => {
        const panel = el.closest('.stall-bar, .brew-work')
        return panel.scrollWidth <= panel.clientWidth + 1
    }""")
    assert not page.locator('dialog[open]').count()
    return node.inner_text()


def serve(width, level, grade, standard, perfect, base, tip):
    page.set_viewport_size({'width': width, 'height': 812})
    name = '手冲咖啡'
    goto('rv', station=1, km=400, coins=0, upgrades={'coffee': level},
         drinks={name: 1}, drinkLots={name: [{'grade': grade, 'mods': []}]})
    click('#btn-stall')
    page.wait_for_function("()=>document.querySelector('.stall-ticket')?.textContent.includes('等候')")
    click('.stall-ticket')
    quote = visible_text('.stall-request span')
    assert f'A 级 {standard} 旅币' in quote and f'S 级 {perfect} 旅币' in quote
    assert '起算' not in quote
    button = '.stall-serve[data-drink="0"]'
    earnings = f'{grade} 级 +{base + tip} 旅币'
    parts = f'售价 {base} + 小费 {tip}'
    preview = visible_text(button)
    assert earnings in preview and parts in preview
    shot('price-order-' + grade)
    click('.stall-brew')
    click('.brew-link')
    card = '.brew-pick[aria-label="' + name + '"]'
    label = f'A 级标准价 {standard} 旅币'
    assert label in visible_text(card)
    assert label in page.locator(card).get_attribute('aria-description')
    if grade == 'S':
        shot('price-kitchen')
    press('Escape')
    page.wait_for_selector('.stall-request')
    click(button)
    receipt = visible_text('.stall-receipt')
    assert earnings in receipt and parts in receipt
    assert state()['coins'] == base + tip
    if grade == 'B':
        shot('price-receipt-B')
    click('.stall-close')
    assert f'收到 {base + tip} 旅币' in page.locator('.stall-copy').inner_text()
    click('.stall-confirm')
    assert f'收到 {base + tip} 旅币' in page.locator('#toast').inner_text()
    print(width, quote, earnings, parts, flush=True)


try:
    serve(390, 1, 'S', 22, 30, 30, 4)
    serve(320, 1, 'B', 22, 30, 17, 0)
    serve(1280, 2, 'A', 29, 39, 29, 2)
    assert not game.errors, game.errors
finally:
    game.browser.close()
    game.pw.stop()
