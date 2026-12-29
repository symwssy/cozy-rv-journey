"""One spread per chapter. Run after the build. Optional --dev uses a local Vite server and a stub AI response."""
from verify_game import art,browser,choose,click,errors,frames,goto,page,press,pw,shot,state,sys
from struct import unpack

dev='--dev' in sys.argv
requests=[]
held=[]
caption="铃溪镇的风从窗缝钻进来。我把格桑花和照片挨着贴好，想起这一天，竟然有那么长的时间，可以只看窗外。"
def respond(route):
    data=route.request.post_data_json
    requests.append(data)
    if len(requests)==2:
        held.append(route)
        return
    assert data['photoCount']==1 and data['chapter']==0
    assert {v['name'] for v in data['placedItems']}=={'格桑花','照片','羊群过坡'}
    assert 'data:image/' not in str(data)
    route.fulfill(json={'title':'花开在雪线下','body':caption,'refs':[1,2]})
def fresh():
    seed=dict(started=True,drive=False,day=1,fuel=100,weather='clear',km=400,station=1,visit=1,
              found={'0':'石桥','2':'花箱','3':'牧栏'},events=['记事'+str(i) for i in range(18)]+['不用请假的日出'],
              archives={'1':dict(events=['照看麦田'])})
    if dev:
        # Forward only the local dev files. This test never contacts a model.
        def local(route):
            url=route.request.url
            if url.endswith('/api/travel-page'):return respond(route)
            if url.endswith('/fixture'):return route.fulfill(content_type='text/html',body='<!DOCTYPE html>')
            if url.startswith('http://127.0.0.1:5173/'):return route.continue_()
            route.abort()
        page.route('**/*',local)
        page.goto('http://127.0.0.1:5173/fixture')
        page.evaluate("s=>localStorage.setItem('slow-road.alpine.v2',JSON.stringify({saveVersion:2,generation:'fixture',...s}))",seed)
        page.goto('http://127.0.0.1:5173/')
        page.wait_for_selector('#loading-screen.fade-out',state='attached',timeout=45000)
        page.wait_for_selector('body[data-scene=rv]')
    else:goto('rv',**seed)

def run():
    fresh()
    press('p')
    frames(7)
    assert len(state()['photos'])==1
    press('j')
    assert page.locator('.rb-leaf').count()==2 and page.locator('.rb-tab').count()==2
    choose('风景相册')
    assert page.locator('.rb-snapshots img').count()==1
    choose('拼贴手账')
    click('.rb-snapshots .rb-photo')
    assert page.locator('.rb-snapshots img').count()==0 and page.locator('.rb-print').count()==1
    choose('风物图鉴')
    assert page.locator('.rb-rack button:disabled').count()==3
    page.locator('.rb-rack [aria-label="格桑花"]').drag_to(page.locator('.rb-right .rb-board'))
    assert page.locator('.rb-right .rb-piece').count()==1
    choose('转右')
    choose('中号')
    choose('声音磁带')
    click('.rb-cab-body .lit')
    choose('换页')
    choose('手作纪念')
    click('.rb-craft')
    assert page.locator('.rb-piece').count()==4
    choose('撤下')
    choose('风物图鉴')
    shot('paper-arrange')
    choose('保存并生成配文')
    if dev:
        page.wait_for_function("()=>document.querySelector('.rb-body').innerText.includes('窗缝')")
        assert len(requests)==1
    assert len(state()['scrapbook']['1-0']['pieces'])==3
    assert state()['pages']==[], 'scrapbook must not unlock a chapter'
    choose('风景相册')
    shot('paper-saved')
    assert page.locator('.rb-layout img').count()==1
    click('.rb-print')
    page.wait_for_function("()=>document.querySelector('.rb-viewer img')?.naturalWidth>0")
    choose('返回手账')
    for label,size in [('横版 PNG',(1600,1000)),('竖版 PNG',(1080,1920))]:
        with page.expect_download() as dl:choose(label)
        dest=art/('paper-'+str(size[0])+'.png')
        dl.value.save_as(dest)
        assert unpack('>II',dest.read_bytes()[16:24])==size
    choose('下一章')
    assert not page.locator('.rb-print').count()
    choose('上一章')
    assert page.locator('.rb-print').count()==1
    page.reload()
    page.wait_for_selector('#loading-screen.fade-out',state='attached')
    press('j')
    assert page.locator('.rb-piece').count()==3
    choose('拼贴手账')
    click('.rb-print')
    choose('转左')
    choose('保存并生成配文')
    assert not dev or len(requests)==1
    if dev:
        choose('拼贴手账')
        click('.rb-rack [aria-label="白纹石"]')
        choose('保存并生成配文')
        page.wait_for_function("()=>document.querySelector('.rb-bottom').innerText.includes('正在配文')")
        assert len(held)==1
        choose('拼贴手账')
        click('.rb-rack [aria-label="白纹石"]')
        choose('撤下')
        choose('保存并生成配文')
        page.wait_for_function("()=>document.querySelector('.rb-body').innerText.includes('窗缝')")
        held.pop().fulfill(json={'title':'很久前的旧稿','body':caption,'refs':[1,2]})
        frames(5)
        assert state()['scrapbook']['1-0']['title']=='花开在雪线下'
    page.set_viewport_size({'width':390,'height':812})
    choose('拼贴手账')
    choose('风景相册')
    page.locator('.rb-cabinet').scroll_into_view_if_needed()
    shot('paper-small')
    assert page.evaluate("()=>document.querySelector('.rb-reader').getBoundingClientRect().bottom<=innerHeight")
    choose('清空重摆')
    assert page.locator('.rb-snapshots img').count()==1
    choose('取消')
    assert page.locator('.rb-piece').count()==3
    choose('拼贴手账')
    choose('清空重摆')
    choose('保存空白排版')
    assert len(state()['photos'])==1 and not state()['scrapbook'] and len(state()['found'])==3
    assert not errors,errors
    print('Chapter scrapbook passed', 'AI stub' if dev else 'offline')
try:
    run()
except Exception:
    page.screenshot(path=art/'paper-error.jpg',quality=90)
    print(page.locator('body').inner_text()[-540:],errors)
    raise
finally:
    browser.close();pw.stop()
