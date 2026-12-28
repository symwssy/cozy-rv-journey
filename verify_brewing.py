"""Isolated kitchen regression. Use 'full' for the built game, 'shots' for screenshots."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import os, subprocess, sys
root=Path(__file__).resolve().parent
game=root/'game'

def window_order():
 """Exercise the production build with the genuine clock, RV, queue, and IndexedDB origin."""
 import verify_game as rig
 rig.dist=game/os.environ.get('BREW_DIST','dist')
 page=rig.page
 page.set_default_timeout(45000)
 def shot(name):
  if 'shots' in sys.argv:rig.shot('brew-rv-'+name)
 def timed():
  # Stop the instrument on its first visibly green frame. No clock substitution.
  value=page.evaluate("""async()=>{
    const button=document.querySelector('.brew-advance'),meter=document.querySelector('.brew-meter')
    const t=performance.now()
    button.click()
    for(let i=0;;i++){
      await new Promise(resolve=>requestAnimationFrame(resolve))
      if(meter.classList.contains('green')){
       const reading=meter.textContent
       button.click()
       return [reading,i,performance.now()-t]
      }
      if(performance.now()-t>9000||button.textContent!=='停下')throw Error('Missed: '+meter.textContent)
    }
  }""")
  print('Green',value,flush=True)
 try:
  rig.goto('rv',station=1,km=400,chapter=1,recipes=['果汁','焦香麦茶'],orchardFruits=['蜜橙'])
  rig.click('#btn-stall')
  page.wait_for_function("document.querySelector('.stall-ticket')?.textContent.includes('等候')")
  rig.click('.stall-ticket')
  rig.choose('去做饮品')
  rig.click('.brew-pick[aria-label="果汁"]')
  page.locator('[aria-label="正常冰"]').select_option(label='少冰')
  page.locator('[aria-label="鲜果"]').select_option(label='蜜橙')
  shot('order')
  rig.click('.brew-advance')
  assert rig.state()['brew']['stages']['果汁']['step']==1
  page.reload()
  page.wait_for_selector('#loading-screen.fade-out',state='attached')
  rig.click('#btn-stall')
  page.wait_for_function("document.querySelector('.stall-ticket')?.textContent.includes('等候')")
  rig.click('.stall-ticket')
  rig.choose('去做饮品')
  page.wait_for_selector('.brew-gauge')
  timed()
  rig.click('.brew-advance') # strain
  rig.click('.brew-advance') # one cube
  timed()
  shot('ready')
  assert rig.state()['drinks']['果汁']==1 and not rig.state()['orchardFruits']
  rig.click('.brew-orders')
  rig.click('button[data-drink="3"]')
  page.wait_for_selector('.stall-receipt')
  shot('paid')
  d=rig.state()
  assert d['sales']==d['newSales']==d['customSales']==1 and d['drinks']['果汁']==0,d
  assert not rig.errors,rig.errors
  print('Window order reloaded, fulfilled and paid.',flush=True)
 except Exception:
  print(page.locator('body').inner_text()[-1000:],flush=True)
  page.screenshot(path=rig.art/'brew-rv-error.jpg')
  raise
 finally:rig.browser.close();rig.pw.stop()

if 'full' in sys.argv:
 window_order()
 sys.exit(0)
entry="""
import {drinks} from './src/drinks.js'
import {book,learnRecipes,availableDrinks,takeDrink,salePrice,peekDrink} from './src/recipes.js'
import {instrument,judge,grades,level,elapsedAt,progressAt,quality,portions} from './src/brewRules.js'
import {group} from './src/studio.js'
import * as T from 'three'
let t=0
const epoch=performance.now()
Object.defineProperty(performance,'now',{value:()=>epoch+t})
const rv=new T.Group()
const refs={}
const data={chapter:0,events:[],drinks:{},orchardFruits:['蜜橙']}
const dialog=document.getElementById('trail')
let snapshot
function menu(title,desc,actions,build){
 dialog.replaceChildren()
 build(dialog)
 if(!dialog.open)dialog.showModal()
}
function save(){snapshot=JSON.stringify(data)}
let kitchen
function load(){
 if(kitchen)kitchen.reset()
 if(snapshot)Object.assign(data,JSON.parse(snapshot))
 kitchen=drinks({rv,refs,menu,save,data,event:e=>data.events.push(e)})
 kitchen.open()
}
function goTo(v){t+=v}
load()
Object.assign(window,{book,data,refs,goTo,save,load,learnRecipes,availableDrinks,takeDrink,salePrice,peekDrink,
 instrument,judge,level,elapsedAt,progressAt,quality,portions})
"""
with TemporaryDirectory() as tmp,sync_playwright() as driver:
 path=Path(tmp)
 subprocess.run([str(game/'node_modules/.bin/esbuild.cmd'),'--bundle','--loader=js','--format=iife','--outfile='+str(path/'kit.js'),'--define:import.meta.env.BASE_URL="/"'],input=entry,cwd=game,check=True,encoding='utf8')
 (path/'index.html').write_text('<!doctype html><meta charset="utf-8"><link rel=stylesheet href=kit.css><dialog id=trail></dialog><script src=kit.js></script>',encoding='utf8')
 browser=driver.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
 page=browser.new_page(viewport={'width':1280,'height':720})
 errors=[]
 def fail(message):errors.append(message);print('ERROR',message,flush=True)
 page.on('pageerror',lambda e:fail(e.stack or str(e)))
 page.on('console',lambda e:fail(e.text) if e.type=='error' else None)
 page.goto((path/'index.html').as_uri())
 page.set_default_timeout(6000)
 ev=page.evaluate
 def shot(fn):
  if 'shots' in sys.argv:page.screenshot(path=root/'checks'/('brew-'+fn+'.jpg'),quality=91)
 def pick(k):page.locator('.brew-pick[aria-label="'+k+'"]').click()
 def click(sel='.brew-advance'):page.locator(sel).click()
 def op():return page.locator('.brew-guidance').inner_text()
 def swipe():
  rect=page.locator('.brew-view').bounding_box()
  x=rect['x']+rect['width']/2
  page.mouse.move(x,rect['y']+20)
  page.mouse.down()
  page.mouse.move(x,rect['y']+rect['height']-20,steps=6)
  page.mouse.up()
 def run(name,grade='S'):
  for step in range(22):
   label=op()
   print(name,label.split('\n')[0],flush=True)
   if '级 ·' in label:break
   if '这一杯重来' in label:raise Exception(label)
   if '上次做' in label:click();continue
   if '气泡' in label and '斜握' in label:click('.brew-action')
   if '闷蒸' in label or '冰镇果汁' in label:
    click();ev('goTo(3100)');page.wait_for_function('!document.querySelector(".brew-advance").disabled');continue
   if page.locator('.brew-gauge').is_visible():
    ev("""()=>{
     const q=k=>document.querySelector(k)
     const action=book[data.brew.active].steps[data.brew.stages[data.brew.active].step]
     const button=q('.brew-advance')
     let band=q('.brew-gauge .sweet').style
     const start=parseFloat(band.left)/100-.05
     const center=parseFloat(band.left)/100+parseFloat(band.width)/200
     const duration={load:2.9,grind:2.8,press:2.6,heat:3.6,brew:3,serve:3.3,tamp:2.7,extract:4.2,milk:2.8,steam:3.5,soda:3.6,art:2.8,layer:3.1}
     if(data.brew.active==='手冲咖啡')duration.heat=3.7
     if(data.upgrades?.tea>=2)duration.press*=.78
     if(data.upgrades?.scale)for(const k of ['load','serve','milk','brew'])duration[k]*=1.2
     const target=(start*.79+(center-start)/(1-start)*(1-start*.79))*duration[action]*1000
     button.click()
     if(action==='steam'){
      goTo(target*.5);q('.brew-action').click()
      goTo(target*.5)
     }else goTo(target)
    }""")
    page.wait_for_function("document.querySelector('.brew-meter').classList.contains('green')")
    if '萃取' in label or '烧水' in label or '装杯' in label:shot(name+'-'+str(step))
    click()
   else:click()
  assert grade+' 级' in op(),op()
  assert ev('n=>peekDrink(data,n).grade',name)==grade
  shot(name+'-ready')
  click('.brew-link')
 try:
  checks=ev("""()=>{
   const grade=(action,k,nums,relaxed=false)=>{
    const meter=instrument(action,k,{mods:[]},{relaxed})
    return nums.map(n=>judge(meter,n).grade).join('')
   }
   const inverse=Object.entries(book).every(([name,recipe])=>recipe.steps.every(action=>{
    const m=instrument(action,name,{mods:[]},data)
    if(!m)return true
    for(let i=0;i<=100;i++){
     if(Math.abs(progressAt(m,elapsedAt(m,i/100))-i/100)>1e-5)return false
    }
    return true
   }))
   return [
    grade('heat','手冲咖啡',[85,86,90,93,96,99,100]),
    grade('heat','花茶',[78,79,83,87,91,96,97]),
    grade('heat','花茶',[78,92],true),
    grade('serve','果汁',[49,50,70,80,90,96,99,101]),
    grade('steam','牧场鲜奶拿铁',[54,55,60,65,69,73,74]),
    grade('extract','林间松子摩卡',[14,15,21,24,29,32,36,37]),
    quality([{grade:'A'},{grade:'S'},{grade:'A'}]).grade,
    quality([{grade:'A'},{grade:'A'},{grade:'A'}]).grade,
    inverse
   ]
  }""")
  assert checks==['BASSABX','BASSABX','SS','XBASSABX','BASSABX','XBASSABX','A','B',True],checks
  assert ev('availableDrinks(data).length')==1
  shot('0')
  pick('手冲咖啡')
  assert page.locator('.brew-tab.done').count()==0
  click();ev('goTo(400)');click()
  assert '摇磨' in op()
  ev('load()')
  assert '摇磨' in op()
  ev('goTo(4200)')
  click();ev('goTo(3200)');page.wait_for_function('document.querySelector(".brew-guidance").innerText.includes("接水")')
  click();click();ev('goTo(4900)')
  page.wait_for_function('document.querySelector(".brew-guidance").innerText.includes("重来")')
  shot('mistake')
  ev('load()')
  for i in range(3):click()
  run('手冲咖啡')
  assert ev('data.drinks.手冲咖啡')==1
  assert ev("data.mugMemory&&data.events.filter(q=>q.includes('旧杯子')).length===1")
  ev("data.upgrades={coffee:3,sink:true,scale:true,tea:2,ice:true};data.chapter=4;for(let i=0;i<5;i++)learnRecipes(data,i);save();load()")
  assert ev('availableDrinks(data).length')==11
  shot('menu')
  for name in ev('availableDrinks(data).slice(1)'):
   pick(name)
   if name=='果汁':
    click()
    page.locator('[aria-label=鲜果]').select_option(label='蜜橙')
    page.locator('[aria-label=标准甜]').select_option(label='去糖')
   run(name)
  assert ev('peekDrink(data,"果汁").mods[0]')=='去糖'
  assert not ev('data.orchardFruits.length')
  assert ev('takeDrink(data,"果汁").fruit')=='蜜橙'
  assert ev('takeDrink(data,"果汁")')==None
  # Initialize precisely at the ice step, then exercise real pointer swipes and reload.
  ev("""()=>{
   data.brew={active:'柠檬汽水',stages:{柠檬汽水:{step:3,progress:0,marks:[],mods:['多冰','多糖'],readings:{}}}}
   save();load()
  }""")
  for i in range(3):
   swipe()
   assert ev('data.brew.stages.柠檬汽水.ice')==i+1
   assert '加冰' in op()
  ev('load()')
  swipe()
  assert '糖浆' in op()
  for i in range(3):swipe()
  assert '斜握瓶身' in op()
  click();ev('goTo(3000)')
  page.wait_for_function('document.querySelector(".brew-guidance").innerText.includes("重来")')
  assert ev('data.drinks.柠檬汽水')==1
  click()
  assert '切果' in op()
  ev("""()=>{
   Object.assign(data.brew.stages.柠檬汽水,{step:3,mods:['去冰','去糖']});save();load()
  }""")
  assert page.locator('.brew-advance').inner_text()=='去冰'
  assert not page.locator('.brew-action').count()
  click()
  assert page.locator('.brew-advance').inner_text()=='仅加海盐'
  click()
  assert '斜握瓶身' in op()
  click('.brew-action');click();ev('goTo(430)')
  page.wait_for_function("data.brew.stages.柠檬汽水.progress>0")
  before=ev("""()=>{
   Object.defineProperty(document,'hidden',{configurable:true,value:true})
   document.dispatchEvent(new Event('visibilitychange'))
   delete document.hidden
   const progress=data.brew.stages.柠檬汽水.progress
   goTo(90000)
   return progress
  }""")
  page.evaluate('()=>new Promise(r=>requestAnimationFrame(r))')
  assert ev("data.brew.stages.柠檬汽水.progress")==before
  assert not ev("data.brew.spill")
  assert not errors,errors
  print('all recipe tests passed',flush=True)
 finally:browser.close()
