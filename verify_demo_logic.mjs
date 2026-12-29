// Run with Node 22.15+ or 24. No browser storage or build files are touched.
import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {chapterSummary,payload,uniquePhotos,validCaption} from './game/src/postscript.js'
import {canPlace,captionSource,fitPiece,layoutPieces,localCaption,materials,restorePieces,sheetKey} from './game/src/scrapbook.js'
import {enterChapter,progress,restore,snapshot,quietAvailable,leaveQuietly,routeOpen,bloomPots} from './game/src/progress.js'
import {regions} from './game/src/regions.js'
import {availableDrinks,mastered} from './game/src/recipes.js'

// Resolve the same extensionless imports as Vite. No rendering is needed to
// exercise townLife.interact, so omit the stylesheet side effects.
const loader=registerHooks({resolve(specifier,context,next){
 if(specifier.endsWith('.css'))return {shortCircuit:true,url:'data:text/javascript,'}
 return next(/^\.\/[^.]+$/.test(specifier)?specifier+'.js':specifier,context)
}})
const {townLife}=await import('./game/src/townLife.js')
loader.deregister()

const page=chapter=>({chapter,run:1})
const reload=d=>restore(structuredClone(d))
test('a photo and its tape appear once per spread and never enter a caption as image bytes',()=>{
 const photos=[{id:'one',url:'data:image/jpeg;base64,abcd',place:'铃溪镇'},{id:'one'}, {id:'two',place:'路上'}]
 const entry={c:0,run:1,shots:uniquePhotos(photos),crafts:[],log:[],found:[{name:'白纹石',i:0},{name:'羊群过坡',i:3}]}
 assert.equal(entry.shots.length,2)
 assert.equal(uniquePhotos([{url:photos[0].url},{url:photos[0].url}]).length,1)
 entry.items=materials(entry,photos)
 const saved={pieces:['photo:one','photo:one','item:3','item:3','item:2','photo:missing'].map(id=>({id,angle:25,side:0}))}
 const pieces=restorePieces(entry,saved)
 assert.deepEqual(pieces.map(p=>p.id),['photo:one','item:3'])
 const src=captionSource(entry,pieces)
 assert.equal(src.photoCount,1)
 assert.ok(!/白纹石|abcd|路上/.test(JSON.stringify(src)))
 assert.match(localCaption(entry,src).body,/铃溪镇.*羊群过坡/)
 assert.notEqual(sheetKey(entry),sheetKey({...entry,run:2}))
 assert.notEqual(sheetKey(entry),sheetKey({...entry,c:1}))
 assert.ok(canPlace(entry,pieces,'photo:two',0))
 for(const piece of layoutPieces(entry,pieces))for(const ratio of [.66,1,3.7]){
  const p=fitPiece({...piece,x:0,y:1},ratio),a=p.angle*Math.PI/180
  assert.ok((p.w*Math.cos(a)+p.h*Math.sin(a)/ratio)/2<=p.x+1e-8)
  assert.ok((p.h*Math.cos(a)+p.w*Math.sin(a)*ratio)/2<=1-p.y+1e-8)
 }
})
test('legacy furnishings and flowers survive upgrades, travel and repeated restores',()=>{
 const saved={worn:{ornament:2,cloth:3},growth:2,started:true}
 const d=reload(restore(saved))
 assert.deepEqual(d.worn,{chime:2,bedding:3})
 assert.deepEqual(saved.worn,{ornament:2,cloth:3})
 Object.assign(d.worn,{ornament:0,cloth:0,vinyl:1,nightlight:4})
 assert.deepEqual(reload(d).worn,d.worn)
 d.pots.push({chapter:0,stage:1},{chapter:0,stage:2})
 snapshot(d);enterChapter(d,1)
 bloomPots(d);bloomPots(d)
 assert.deepEqual(reload(d).pots.map(p=>p.stage),[3,1,3])
 assert.deepEqual(d.events,['窗台上开了格桑花'])
})
test('rainy office and manual drive remain at S0 through a reload',()=>{
 assert.equal(restore().mood,0)
 const d=restore({started:true,cruise:false,mood:1})
 assert.equal(d.mood,0)
 progress(d)
 assert.equal(reload(d).mood,0)
 assert.equal(restore({started:true}).mood,1)
})

test('one star advances mood without a second payout or a premature bloom',()=>{
 const d=restore({started:true})
 const stages=[2,3,4,4,5]
 for(let n=0;n<5;n++){
  if(n){snapshot(d);enterChapter(d,n)}
  Object.assign(d,{met:true,sales:3,newSales:1,customSales:1,renovations:1,build:1,mirrorServed:n===4})
  progress(d)
  assert.equal(d.stars[n],0)
  if(n===4)assert.equal(reload(d).mood,4)
  d.pages.push(page(n))
  progress(d)
  assert.equal(d.stars[n],1)
  assert.equal(d.mood,stages[n])
  const copy=reload(d)
  progress(copy)
  assert.equal(copy.mood,stages[n])
  assert.equal(copy.coins,d.coins)
 }
 assert.equal(d.coins,400)
 snapshot(d);enterChapter(d,0)
 assert.equal(reload(d).mood,5)
})

test('legacy saves restore current progress when revisiting, correcting early S5',()=>{
 for(const chapter of [3,4]){
  const d=restore({started:true,chapter,mood:5,stars:[1,1,1,1,0]})
  assert.equal(d.mood,4)
 }
 assert.equal(restore({started:true,chapter:0,returnTrip:{chapter:3}}).mood,4)
 assert.equal(restore({started:true,chapter:0,pages:[page(0)]}).mood,2)
 assert.equal(restore({started:true,chapter:0,pages:[0,1,2,3,4].map(page)}).mood,5)
 assert.equal(restore({started:true,chapter:0,mood:5,run:2,pages:[0,1,2,3,4].map(page)}).mood,1)
})

const hand='在朵央的摊上亲手做了手编织带（松绿和落日）'
const host='请朵央代做了手编织带（姜黄和湖蓝）'
const cup='在铃溪镇第1次出杯，我亲手做了一杯经典手冲咖啡，从房车窗边递给朵央'
test('either conversation or two finds plus two sales bind one first-stop page',()=>{
 for(const condition of [{met:true},{found:{0:'牧场',1:'桥边'}}]){
  const d=restore({started:true,station:1,km:400,sales:1,...condition})
  progress(d)
  assert.deepEqual([routeOpen(d),d.coins,d.pages.length,d.mood],[false,0,0,1])
  d.sales++
  progress(d)
  assert.deepEqual([routeOpen(d),d.coins,d.pages.length,d.mood,d.stars[0]],[true,40,1,2,1])
  assert.deepEqual([d.pages[0].distance,d.pages[0].mood,d.pages[0].quiet],[400,2,false])
  const after=reload(d)
  progress(after)
  assert.deepEqual([after.coins,after.pages.length,after.stars[0]],[40,1,1])
 }
 const d=restore({started:true,station:1,km:400,sales:2,found:{0:'牧场'}})
 progress(d)
 assert.equal(d.pages.length,0)
})
test('a later craft, find or photo updates the same page at its original distance',()=>{
 const d=restore({started:true,station:1,km:400,sales:2,met:true,events:[cup]})
 progress(d)
 const early=d.pages[0]
 Object.assign(d,{station:2,leg:2,km:800,made:'手编织带',maker:'player'})
 d.events.push(hand)
 d.found[3]='第 1 程 · 站棚'
 d.photos.push({run:1,chapter:0},{run:2,chapter:0})
 progress(d)
 early.body='迟到的旧配文'
 assert.match(d.pages[0].body,/亲手做了手编织带/)
 assert.equal(d.pages[0].found[3],d.found[3])
 assert.deepEqual([d.pages.length,d.pages[0].distance,d.pages[0].photoCount,d.coins],[1,400,1,40])
})
test('quiet passage at 800km is free and permits earning a single star on return',()=>{
 const d=restore({started:true,station:1,km:400})
 assert.equal(leaveQuietly(d),false)
 Object.assign(d,{leg:2,station:2,km:799})
 assert.equal(quietAvailable(d),false)
 d.km=800
 assert.ok(leaveQuietly(d))
 assert.equal(leaveQuietly(d),false)
 progress(d)
 assert.deepEqual([routeOpen(d),d.coins,d.stars[0],d.mood,d.pages.length],[true,0,0,2,1])
 assert.doesNotMatch(d.pages[0].body,/朵央|相机|拍下|咖啡|织带/)
 const page=structuredClone(d.pages[0])
 snapshot(d);enterChapter(d,1)
 const back=reload(d)
 assert.deepEqual([routeOpen(back,0),back.stars[0],back.mood],[true,0,2])
 snapshot(back);enterChapter(back,0)
 Object.assign(back,{returnTrip:{chapter:1},met:true,sales:2})
 progress(back);progress(back)
 assert.equal(reload(back).coins,40)
 assert.equal(back.stars[0],1)
 assert.deepEqual(back.pages,[page])
})
test('a handmade ribbon survives competing memories and the provider limit',()=>{
 const d=restore({started:true,km:400,visit:1,posted:'明信片',events:[cup,host,'收养了橘猫',
  ...Array.from({length:50},(_,i)=>'在小镇里散步 '+i),hand],
  photos:[{run:1,chapter:0,url:'private'},{run:2,chapter:0},{run:1,chapter:1},{run:1,chapter:0,url:'private'}]})
 const p=chapterSummary(d),data=payload(p)
 assert.match(p.body,/亲手做了手编织带（松绿和落日）/)
 assert.doesNotMatch(p.body,/代做|停了两回/)
 assert.equal(p.photo,3)
 assert.equal(data.photoCount,2)
 assert.equal(data.chapter,0)
 assert.equal(data.myActions.length,48)
 assert.equal(data.myActions[47],hand)
 assert.ok(!JSON.stringify(data).includes('private'))
 assert.equal(validCaption({title:p.title,body:p.body,refs:[47]},data.myActions),true)
 assert.equal(validCaption({title:p.title,body:p.body.replace('织带','花束'),refs:[47]},data.myActions),false)
 assert.equal(payload({...p,photoCount:undefined,photo:0}).photoCount,1)
 assert.equal(payload({...p,photoCount:undefined,photo:-1}).photoCount,0)
})
test('a sale is not a handicraft and a delegated ribbon stays delegated',()=>{
 const d=restore({started:true,events:[cup]})
 assert.match(chapterSummary(d).body,/递给朵央一杯刚做好的经典手冲咖啡/)
 assert.doesNotMatch(chapterSummary(d).body,/织带/)
 d.events.push(host)
 assert.match(chapterSummary(d).body,/请朵央代做了手编织带/)
})

function greet(d,site=4){
 let line
 const life=townLife({data:d,menu:(_,s)=>line=s,region:()=>regions[d.chapter],
  left:()=>[],event:t=>d.events.push(t),save:()=>{}})
 life.interact(site)
 return line
}
test('each pasture host teaches just their recipe in either order',()=>{
 for(const first of [4,9]){
  const d=restore({started:true,station:1,visit:1,sales:2,salesS:2,decor:['0-shell']})
  const expected=first===4?'花茶':'牧场鲜奶拿铁'
  const line=greet(d,first)
  assert.match(line,first===4?/舒缓花茶已收入菜单/:/牧场鲜奶拿铁已收入菜单（添置咖啡机 Lv\.2 即可制作）/)
  assert.doesNotMatch(line,first===4?/拿铁/:/花茶/)
  assert.doesNotMatch(greet(d,first),/已收入菜单/)
  progress(d)
  const resumed=reload(d)
  assert.deepEqual(resumed.recipes,[expected])
  assert.equal(mastered(resumed),false)
  assert.equal(resumed.stars[0],first===4?1:0)
  assert.match(greet(resumed,first===4?9:4),/已收入菜单/)
  progress(resumed)
  assert.equal(mastered(resumed),true)
  assert.equal(resumed.stars[0],2)
  assert.deepEqual(availableDrinks(resumed),['手冲咖啡','花茶'])
  resumed.upgrades.coffee=2
  assert.deepEqual(availableDrinks(resumed),['手冲咖啡','花茶','牧场鲜奶拿铁'])
 }
})
test('the pasture three-star fixture needs both meetings, with or without an existing menu',()=>{
 const earned={started:true,station:2,km:800,sales:2,salesS:2,met:true,
  made:'手编织带',decor:['0-shell'],found:Object.fromEntries(Array.from({length:6},(_,i)=>[i,'散步']))}
 const old=restore({...earned,recipes:['花茶','牧场鲜奶拿铁']})
 progress(old)
 assert.deepEqual(old.recipes,['花茶','牧场鲜奶拿铁'])
 assert.equal(old.stars[0],1)
 greet(old,9)
 progress(old)
 assert.deepEqual([old.stars[0],old.coins],[3,100])
 const d=restore({...earned,clerkMet:true})
 progress(d)
 const after=reload(d)
 progress(after)
 assert.deepEqual([after.stars[0],after.coins],[3,100])
})
test('old saves keep recorded menus and recover missing recipes from the correct town',()=>{
 assert.deepEqual(restore({met:true}).recipes,['花茶'])
 assert.deepEqual(restore({clerkMet:true}).recipes,['牧场鲜奶拿铁'])
 const old=restore({met:true,recipes:['果汁']})
 assert.deepEqual(old.recipes,['果汁'])
 assert.match(greet(old),/舒缓花茶已收入菜单/)
 assert.deepEqual(old.recipes,['果汁','花茶'])
 assert.deepEqual(restore({chapter:1,archives:{0:{clerkMet:true}}}).recipes,['牧场鲜奶拿铁'])
 assert.deepEqual(restore({chapter:1,met:true}).recipes,['果汁','焦香麦茶'])
 assert.deepEqual(restore({townMemory:{pickedBefore:true}}).recipes,['果汁'])
 assert.deepEqual(restore({orchardFruits:['红苹果']}).recipes,['果汁'])
})
test('the first actual apple click unlocks juice, even before either host is met',()=>{
 const d=restore({started:true,station:1,visit:1})
 const nodes=[]
 const previous=globalThis.document
 globalThis.document={createElement(){
  const el={append(){},style:{},classList:{add(){}},setAttribute(){}}
  nodes.push(el)
  return el
 }}
 try{
  const life=townLife({data:d,region:()=>regions[0],audio:{playSfx(){}},save:()=>{},
   event:t=>d.events.push(t),menu:(_title,_text,_choices,draw)=>draw({append(){}})})
  life.interact(15)
  assert.deepEqual(availableDrinks(d),['手冲咖啡'])
  const apples=nodes.filter(el=>el.className==='sw-fruit')
  apples[0].onclick()
  assert.deepEqual(availableDrinks(d),['手冲咖啡','果汁'])
  assert.match(nodes.find(el=>el.className==='sw-note').textContent,/鲜榨果汁已收入菜单/)
  apples[0].onclick()
  apples[1].onclick()
  assert.deepEqual(d.orchardFruits,['红苹果','红苹果'])
  assert.deepEqual(reload(d).recipes,['果汁'])
  assert.equal(mastered(d),false)
 }finally{
  if(previous===undefined)delete globalThis.document
  else globalThis.document=previous
 }
})
test('only a real return with a player craft recalls the chosen colours',()=>{
 const r=regions[0]
 const d=restore({started:true,station:1,visit:1})
 assert.ok(greet(d).includes(r.line))
 Object.assign(d,{maker:'player',made:'手编织带'})
 assert.ok(!greet(d).includes(r.again))
 Object.assign(d,{visit:2,station:2})
 assert.ok(greet(d).includes(r.again))
 assert.ok(!greet(reload(d)).includes(r.again))
 const delegated=restore({started:true,met:true,station:2,visit:2,made:'手编织带',maker:'host'})
 assert.ok(!greet(delegated).includes(r.again))
 const skipped=restore({started:true,met:true,station:2,visit:2})
 assert.ok(!greet(skipped).includes(r.again))
 const newGuest=restore({started:true,station:2,visit:2})
 assert.ok(greet(newGuest).includes(r.line))
 assert.ok(!greet(newGuest).includes(r.again))
})

test('legacy tutorial distance remains separate from chapter mileage after reload',()=>{
 const d=restore({started:true,cruise:false,km:9.7,fuel:97})
 assert.deepEqual([d.km,d.introKm,d.fuel,d.mood],[0,9.7,100,0])
 assert.equal(reload(d).introKm,9.7)
 const resumed=restore({started:true,cruise:true,km:9.7,fuel:97})
 assert.deepEqual([resumed.km,resumed.fuel],[9.7,97])
})

test('window succulent is separate from flower-garden watering and repairs older saves',()=>{
 const d=restore({started:true,watered:true})
 assert.equal(d.succulentWatered,false)
 d.succulentWatered=true
 snapshot(d);enterChapter(d,1)
 assert.equal(d.watered,false)
 assert.equal(reload(d).succulentWatered,true)
 for(const saved of [{mood:2},{chapter:1},{stars:[1,0,0,0,0]},{returnTrip:{chapter:2}}]){
  const old=restore({started:true,...saved})
  assert.equal(old.succulentWatered,true)
  assert.equal(old.watered,false)
  assert.deepEqual(old.events,[])
 }
 assert.equal(restore({started:true,mugMemory:true,lastDrink:'花茶'}).mugDrink,'花茶')
 assert.equal(restore({started:true,lastDrink:'手冲咖啡'}).mugDrink,undefined)
})
