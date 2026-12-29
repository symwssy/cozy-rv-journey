"""Isolated kitchen regression. Use 'full' for the built game, 'shots' for screenshots."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import os, subprocess, sys
root=Path(__file__).resolve().parent
game=root/'game'

def window_order():
 """Exercise the production build with real time, RV, queue and local storage."""
 import verify_game as rig
 rig.dist=game/os.environ.get('BREW_DIST','dist')
 page=rig.page
 page.set_default_timeout(45000)
 def shot(name):
  if 'shots' in sys.argv:rig.shot('brew-rv-'+name)
 def open_order():
  rig.click('#btn-stall')
  page.wait_for_function("document.querySelector('.stall-ticket')?.textContent.includes('等候')")
  rig.click('.stall-ticket')
  assert '少冰' in page.locator('.stall-request').inner_text()
  rig.click('.stall-brew')
  page.wait_for_selector('body.brewing .brew-advance')
  assert not page.locator('dialog[open]').count()
 def wait_step(action):
  page.wait_for_function("""action=>{
   const b=JSON.parse(localStorage.getItem('slow-road.alpine.v2')).brew
   const s=b.stages['果汁']
   return !b.spill&&s?.actions[s.step]===action
  }""",arg=action)
  return rig.state()['brew']['stages']['果汁']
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
  open_order()
  wait_step('slice')
  page.locator('[aria-label="正常冰"]').select_option(label='少冰')
  page.locator('[aria-label="鲜果"]').select_option(label='蜜橙')
  shot('order')
  rig.click('.brew-advance')
  assert wait_step('press')['step']==1
  page.reload()
  page.wait_for_selector('#loading-screen.fade-out',state='attached')
  open_order()
  stage=wait_step('press')
  assert stage['fruit']=='蜜橙' and stage['mods']==['少冰'],stage
  page.wait_for_selector('.brew-gauge')
  timed()
  wait_step('strain')
  rig.click('.brew-advance') # strain
  wait_step('ice')
  rig.click('.brew-advance') # one cube
  wait_step('serve')
  timed()
  page.wait_for_selector('body.brewing',state='detached')
  page.wait_for_selector('.stall-serve[data-drink="3"]')
  shot('ready')
  d=rig.state()
  assert d['drinks']['果汁']==1 and not d['orchardFruits']
  cup=d['drinkLots']['果汁'][-1]
  assert cup['grade']=='S' and cup['fruit']=='蜜橙' and cup['mods']==['少冰'],cup
  rig.click('.stall-serve[data-drink="3"]')
  page.wait_for_selector('.stall-receipt')
  shot('paid')
  d=rig.state()
  assert d['sales']==d['newSales']==d['customSales']==d['salesS']==1 and d['drinks']['果汁']==0,d
  assert not rig.errors,rig.errors
  print('Window order reloaded, fulfilled and paid.',flush=True)
 except Exception:
  print(page.locator('body').inner_text()[-1000:],flush=True)
  if 'shots' in sys.argv:page.screenshot(path=rig.art/'brew-rv-error.jpg')
  raise
 finally:rig.browser.close();rig.pw.stop()

if 'full' in sys.argv:
 window_order()
 sys.exit(0)
entry="""
import {drinks} from './src/drinks.js'
import {book,learnRecipes,availableDrinks,takeDrink,peekDrink} from './src/recipes.js'
import {instrument,judge,elapsedAt,progressAt,quality} from './src/brewRules.js'
import * as T from 'three'
let t=0
const epoch=performance.now()
Object.defineProperty(performance,'now',{value:()=>epoch+t})
const rv=new T.Group()
const refs={}
const data={chapter:0,events:[],upgrades:{},drinks:{},orchardFruits:['蜜橙']}
const state={camMode:'sit'}
let snapshot
function save(){snapshot=JSON.stringify(data)}
const kitchen=drinks({rv,refs,save,data,state,posture:mode=>state.camMode=mode,
 toast:()=>{},event:e=>data.events.push(e)})
function show(){kitchen.open();kitchen.update()}
function load(){
 // Read the last persisted checkpoint before leave() makes its own save.
 const restored=JSON.parse(snapshot)
 kitchen.reset()
 for(const key of Object.keys(data))delete data[key]
 Object.assign(data,restored)
 show()
}
function goTo(v){t+=v;kitchen.update()}
function action(){
 const s=data.brew.stages[data.brew.active]
 return s?.actions[s.step]
}
function remaining(){
 const s=data.brew.stages[data.brew.active]
 const m=instrument(action(),data.brew.active,s,data)
 const band=document.querySelector('.brew-gauge .sweet').style
 const center=parseFloat(band.left)/100+parseFloat(band.width)/200
 return 1000*(elapsedAt(m,center)-elapsedAt(m,s.progress))
}
Object.assign(window,{book,data,refs,goTo,save,load,show,action,remaining,learnRecipes,
 availableDrinks,takeDrink,peekDrink,instrument,judge,elapsedAt,progressAt,quality})
show()
"""
with TemporaryDirectory() as tmp,sync_playwright() as driver:
 path=Path(tmp)
 esbuild=game/'node_modules/.bin'/('esbuild.cmd' if os.name=='nt' else 'esbuild')
 subprocess.run([str(esbuild),'--bundle','--loader=js','--format=iife','--outfile='+str(path/'kit.js'),'--define:import.meta.env.BASE_URL="/"'],input=entry,cwd=game,check=True,encoding='utf8')
 (path/'index.html').write_text('<!doctype html><meta charset="utf-8"><link rel=stylesheet href=kit.css><body><script src=kit.js></script>',encoding='utf8')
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
 def op():return page.locator('.brew-copy').inner_text()
 def tick(ms):ev('ms=>goTo(ms)',ms)
 def pointer_down():
  rect=page.locator('.brew-advance').bounding_box()
  x,y=rect['x']+rect['width']/2,rect['y']+rect['height']/2
  page.mouse.move(x,y)
  page.mouse.down()
  return x,y
 def swipe():
  # The advance control owns pointer capture during a drag off the button.
  x,y=pointer_down()
  page.mouse.move(x,y-100,steps=5)
  page.mouse.up()
 def timed():
  action=ev('action()')
  ms=ev('remaining()')
  assert ms>0,(action,ms,op())
  if action=='soda':click('.brew-tilt')
  click()
  if action=='steam':
   tick(ms/2)
   click('.brew-depth')
   tick(ms/2)
  else:tick(ms)
  assert page.locator('.brew-meter.green').is_visible(),(action,op())
  click()
 def run(name,grade='S',store=True):
  previous=ev('n=>data.drinks[n]||0',name)
  for step in range(30):
   if ev('!!data.brew.pending'):break
   assert not ev('data.brew.spill'),op()
   action=ev('action()')
   assert action,op()
   if '冲净器具' in op():
    click();tick(1700)
   elif page.locator('.brew-gauge').is_visible():
    if action in ('extract','heat','serve'):shot(name+'-'+str(step))
    timed()
   else:
    click()
    if action in ('bloom','chill'):
     tick(2900)
     assert ev('action()')==action and page.locator('.brew-advance').is_disabled()
     tick(200)
    else:tick(1700)
  pending=ev('data.brew.pending')
  assert pending and pending['name']==name and pending['cup']['grade']==grade,(pending,op())
  assert grade+' 级' in op() and '这一杯做好了' in op(),op()
  assert ev('n=>data.drinks[n]||0',name)==previous
  shot(name+'-ready')
  click('.brew-stock' if store else '.brew-advance')
  assert not ev('data.brew.pending') and not page.locator('.brew-work').is_visible()
  assert ev('n=>data.drinks[n]||0',name)==previous+int(store)
  if store:assert ev('n=>peekDrink(data,n)',name)==pending['cup']
  print(name,grade,'stored' if store else 'sipped',flush=True)
  ev('show()')
 try:
  checks=ev("""()=>{
   const grade=(action,k,nums,relaxed=false)=>{
    const meter=instrument(action,k,{mods:[]},{chapter:1,relaxed})
    return nums.map(n=>judge(meter,n).grade).join('')
   }
   const inverse=[0,4].every(chapter=>Object.entries(book).every(([name,recipe])=>recipe.steps.every(action=>{
    const m=instrument(action,name,{mods:[]},{chapter})
    if(!m)return true
    for(let i=0;i<=100;i++){
     if(Math.abs(progressAt(m,elapsedAt(m,i/100))-i/100)>1e-5)return false
    }
    return true
   })))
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
  assert not page.locator('dialog[open]').count()
  assert ev('action()')=='load'
  # A short press is resumable in chapter 1. Release from a real pointer hold.
  pointer_down();tick(400);page.mouse.up()
  assert '继续' in op() and ev('data.brew.stages.手冲咖啡.progress')>0
  timed()
  assert ev('action()')=='grind'
  ev('load()')
  assert ev('action()')=='grind'
  timed()
  assert ev('action()')=='water'
  click();tick(1700)
  assert ev('action()')=='heat'
  click();tick(7000)
  assert ev('data.brew.spill.name')=='手冲咖啡' and '扑锅' in op(),op()
  shot('mistake')
  ev('load()')
  for i,title in enumerate(['倒进废水槽','冲洗器具','擦干台面']):
   assert ev('data.brew.spill.step')==i and title in op(),op()
   click();tick(1000)
  assert ev('!data.brew.spill && action()==="load"')
  run('手冲咖啡')
  assert ev('data.drinks.手冲咖啡===1 && !data.mugMemory')
  pick('手冲咖啡')
  timed();timed();click();tick(1700)
  assert ev('action()')=='heat'
  click();click('.brew-parallel');tick(950)
  assert ev('data.brew.stages.手冲咖啡.prepped') and '已装粉' in op()
  tick(ev('remaining()'))
  click()
  assert ev('action()')=='bloom'
  run('手冲咖啡',store=False)
  assert ev('data.drinks.手冲咖啡===1 && data.mugDrink==="手冲咖啡"')
  assert ev("data.mugMemory&&data.events.filter(q=>q.includes('旧杯子')).length===1")
  ev("""()=>{
   data.upgrades={coffee:3,sink:true,scale:true,tea:2,ice:true}
   data.chapter=4
   data.archives={0:{met:true,clerkMet:true}}
   for(let i=0;i<5;i++)learnRecipes(data,i)
   save();load()
  }""")
  assert ev('availableDrinks(data).length')==11
  shot('menu')
  for name in ev('availableDrinks(data).slice(1)'):
   pick(name)
   if name=='果汁':
    assert '冲净器具' in op()
    click();tick(1700)
    page.locator('[aria-label=鲜果]').select_option(label='蜜橙')
    page.locator('[aria-label=标准甜]').select_option(label='去糖')
   run(name)
  assert ev('peekDrink(data,"果汁").mods[0]')=='去糖'
  assert not ev('data.orchardFruits.length')
  assert ev('takeDrink(data,"果汁").fruit')=='蜜橙'
  assert ev('takeDrink(data,"果汁")')==None
  # An old save without action names must resume on the original ice step.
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
  click();tick(3000)
  assert ev('data.brew.spill.name')=='柠檬汽水' and '高压冲净' in op(),op()
  assert ev('data.drinks.柠檬汽水')==1
  click();tick(1700)
  assert '切果' in op()
  ev("""()=>{
   Object.assign(data.brew.stages.柠檬汽水,{step:3,mods:['去冰','去糖']});save();load()
  }""")
  assert page.locator('.brew-advance').inner_text()=='不加冰'
  assert not page.locator('.brew-tilt').count()
  click()
  assert page.locator('.brew-advance').inner_text()=='不加糖'
  click()
  assert '斜握瓶身' in op()
  click('.brew-tilt');click();tick(430)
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
