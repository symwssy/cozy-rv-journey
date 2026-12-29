import test from 'node:test'
import assert from 'node:assert/strict'
import {restore,progress,routeOpen,leaveQuietly} from './game/src/progress.js'
import {order,handIn,collectGift} from './game/src/pastureIncome.js'
import {exploration,unlocked,consume,shortage,meet,areas,parking,dry} from './game/src/pasture.js'
import {pitch,destination,barriers,routePath,clear,tracks} from './game/src/pasturePaths.js'
import {ticket,sell} from './game/src/stallLedger.js'
import {putDrink,availableDrinks} from './game/src/recipes.js'
import {bellLife} from './game/src/bellLife.js'
import {validCaption} from './game/src/postscript.js'

const start=(extra={})=>restore({started:true,station:1,day:1,...extra})
const reload=d=>restore(structuredClone(d))
function paid(d,kind){
 const invoice=order(d,kind)
 assert.ok(invoice)
 const before=d.fareEarned
 assert.equal(handIn(d,invoice),true)
 assert.equal(handIn(d,invoice),false)
 assert.equal(handIn(reload(d),invoice),false)
 assert.equal(d.fareEarned,before+invoice.amount)
}
function hot(d,match=false){
 const p=ticket(d,[]),name='牧场热牛奶'
 if(!match)p.preference='手冲咖啡'
 assert.ok(consume(d,name))
 putDrink(d,name,{grade:'A'})
 assert.ok(sell(d,p,name))
 assert.equal(sell(d,p,name),undefined)
}
test('six standard sales alone, and mixed work plus tip, keep wallet separate',()=>{
 const d=start({supplies:{beans:0,milk:6}})
 for(let n=0;n<6;n++)hot(d)
 assert.deepEqual([d.fareEarned,d.coins,d.supplies.milk,routeOpen(d)],[120,120,0,true])
 assert.equal(consume(d,'牧场热牛奶'),false)
 const m=start({supplies:{beans:0,milk:1,cream:2,butter:1,plain:1,spun:1}})
 hot(m,true)
 m.ranch.jobs={rack:'ready',cow:'ready'}
 for(const k of ['rack','cow','plain','spun','cream','butter'])paid(m,k)
 assert.deepEqual(m.ranch.income,[22,18,30,38,16])
 assert.equal(m.fareEarned,124)
 m.coins-=100;progress(m)
 assert.equal(reload(m).fareEarned,124)
 assert.equal(order(m,'rack'),null)
 assert.equal(collectGift(m),false)
 m.day++
 assert.equal(collectGift(m),true)
 assert.equal(collectGift(reload(m)),false)
 assert.equal(m.fareEarned,124)
})
test('ordinary orders never remove story ribbon, a borrowed thread, shelf, photos or gifts',()=>{
 const d=start({supplies:{yarn:1},goods:[2],made:'手编织带',slots:[1],photos:[{id:'one'}],gifts:['牧场奶糖']})
 for(const key of ['plain','spun','cream','butter','yarn','ribbon'])assert.equal(order(d,key),null)
 d.supplies.plain=1
 const offer=order(d,'plain')
 assert.equal(d.supplies.plain,1)
 assert.ok(handIn(d,offer))
 assert.deepEqual([d.made,d.slots,d.photos,d.gifts,d.goods,d.supplies.yarn],['手编织带',[1],[{id:'one'}],['牧场奶糖'],[2],1])
})
test('pure work through the interaction menus, two rounds each, earns exactly 120',()=>{
 const d=start({period:1,supplies:{beans:0}})
 let choices=[],box
 const old=globalThis.document,frame=globalThis.requestAnimationFrame
 globalThis.requestAnimationFrame=fn=>fn(performance.now()+1700)
 globalThis.document={createElement:()=>({isConnected:true,children:[],style:{},classList:{add(){}},append(node){this.children.push(node)}})}
 const ctx={data:d,away:()=>[],audio:{playSfx(){}},event:note=>d.events.push(note),save(){},toast(){},
  menu(title,text,buttons,draw){choices=buttons;draw?.({open:true,append:node=>box=node})}}
 const go=bellLife(ctx).interact
 function pick(text){
  const found=choices.find(([key])=>key.includes(text))
  assert.ok(found,text+': '+choices.map(([key])=>key))
  found[1]()
 }
 function spin(){const button=box.children[0];for(let i=0;i<6;i++)button.onclick()}
 try{
  for(let i=0;i<2;i++){
   go(9);pick('和卓叔');pick('一起照料')
   for(const n of ['07','03','05'])pick(n)
   pick('确认交接')
   go(5);pick('认羊');pick('背上有红');pick('伸手')
   for(const part of box.children)part.onclick()
   go(6);pick('洗晾');pick('洗去');pick('摊开')
   assert.equal(dry(d),false)
   d.ranch.seconds+=31
   assert.equal(dry(d),true)
   assert.equal(dry(d),false)
   go(6);pick('洗晾');pick('干毛 1');spin();pick('继续')
   pick('自纺毛线 1');spin();pick('继续')
   pick('交售普通织带');pick('确认交接')
  }
  go(10);pick('挤奶');pick('棚下放草');pick('放下新草');pick('开始挤奶');pick('洗手');pick('后腹')
  pick('右手');assert.equal(d.ranch.presses,0)
  for(let i=0;i<3;i++){pick('左手');pick('右手')}
  pick('封瓶')
  for(let i=0;i<2;i++){
   go(11);pick('分离奶油');pick('鲜奶 1');spin();pick('继续')
   pick('黄油 1');spin();pick('继续');pick('交售黄油');pick('确认交接')
  }
  progress(d)
  assert.deepEqual([d.sales,d.coins,d.fareEarned,d.stars[0],d.pages.length],[0,120,120,0,0])
  assert.deepEqual(d.ranch.income,[0,36,36,48,0])
  assert.ok(leaveQuietly(d))
  assert.equal(leaveQuietly(reload(d)),false)
  assert.equal(d.coins,120)
 }finally{globalThis.document=old;globalThis.requestAnimationFrame=frame}
})
test('migration merges stations, zones and parking without inventing sales',()=>{
 for(const station of [1,2]){
  const d=start({station,km:station*400,coins:888,sales:15,photos:[{id:'a'}],stars:[1,0,0,0,0],
   friendship:{朵央:3},ranch:{version:1,park:station===1?2:4,visits:{1:true,4:true}},orchardFruits:['红苹果']})
  assert.deepEqual([d.station,d.km,d.fareEarned,d.ranch.park,d.photos[0].id,d.friendship['铃溪镇·朵央']],[1,800,0,1,'a',3])
  assert.equal(exploration(d).rows[0][1],1)
  assert.equal(routeOpen(d),false)
 }
 const old=start({fareEarned:119,coins:900})
 assert.equal(routeOpen(old),false)
 assert.deepEqual(reload(old).ranch.income,[119,0,0,0,0])
 assert.equal(routeOpen(start({fareEarned:120})),true)
})
test('all exploration categories and the obscured northern road',()=>{
 const d=start()
 const r=d.ranch
 assert.equal(areas.length,12);assert.equal(parking.length,3)
 assert.equal(exploration(d).score,0)
 for(let i=0;i<6;i++){r.visits[i]=true;meet(d,i);d.found[i]='found'}
 r.work={milk:true,cream:true,shear:true,spin:true,drink:true}
 r.stories={lamb:true,bottle:true,rack:true,dawn:true,cat:'stay'}
 r.special={return:true}
 progress(d)
 assert.equal(exploration(d).score,95)
 assert.equal(unlocked(d),false)
 assert.deepEqual(routePath(barriers(d),{x:-33,z:-84},destination(13,d)),[])
 r.special.clock=true;progress(d);progress(d)
 assert.equal(exploration(d).score,100)
 assert.equal(reload(d).ranch.awards.length,5)
 assert.ok(routePath(barriers(d),{x:-33,z:-84},destination(13,d)).length)
 assert.equal(routeOpen(d),false)
})
test('all twelve points reachable, three parks, time along the main road at unchanged speed',()=>{
 const d=start()
 for(let p=0;p<3;p++){
  d.ranch.park=p
  const [x,z]=destination(14,d),boxes=barriers(d)
  for(let i=0;i<areas.length;i++){
   const path=routePath(boxes,{x,z},destination(i,d))
   assert.ok(path.length&&path.every(([a,b])=>clear(boxes,a,b)),p+' -> '+i)
  }
 }
 const metres=pitch*tracks[0].slice(1,10).reduce((total,[x,z],i)=>total+Math.hypot(x-tracks[0][i][0],z-tracks[0][i][1]),0)
 console.log('West entrance to the high pass by street and barn',metres,'m',metres/2.56,'s')
 assert.ok(metres/2.56>=55&&metres/2.56<=80)
})
test('no ingredients at night, return a snack bag, reserved ingredients counted once',()=>{
 const d=start({period:3,supplies:{beans:0}})
 assert.ok(availableDrinks(d).every(n=>shortage(d,n)))
 let choices
 const life=bellLife({data:d,away:()=>[],menu:(_,__,c)=>choices=c,event(){},audio:{playSfx(){}}})
 life.interact(1);choices.find(([n])=>n.includes('值班窗'))[1]();choices[0][1]()
 assert.equal(d.supplies.beans,3)
 d.ranch.prepared={beans:2}
 consume(d,'手冲咖啡')
 assert.deepEqual([d.supplies.beans,d.ranch.prepared.beans,d.fareEarned],[2,1,0])
})
test('reject invented company and misattributed work in captions',()=>{
 for(const part of ['领养了橘猫','我和卓叔喝茶','我亲手编织了一条织带']){
  assert.ok(!validCaption({title:'雪山下的日子',body:part+'。在山脚下停好车，今天我看窗外的草坡，风吹过青草，我坐在窗边看着太阳慢慢落下。',refs:[0]},['途经铃溪镇','请朵央代做了手编织带']))
 }
})
// Drive the same choices as the walking UI, including reopening after a reload.
function visitor(d){
 let choices=[],title,text
 const town=bellLife({data:d,away:()=>[],save(){},updateHome(){},toast(){},audio:{playSfx(){},pastureBell(){}},
  event(note){d.events.push(note)},menu(heading,description,list=[]){title=heading;text=description;choices=list}})
 return {
  open:town.interact,
  get words(){return title+' '+text},
  has(label){return choices.some(([s])=>s.includes(label))},
  pick(...labels){
   for(const label of labels){
    const btn=choices.find(([s])=>s.includes(label))
    assert.ok(btn,label+' in '+title)
    btn[1]()
   }
  }
 }
}
test('both commissions require a handoff, cancellation and reload retain the unpaid work',()=>{
 const d=start({period:1})
 let v=visitor(d)
 v.open(2);v.pick('和绫姨','送回空奶罐')
 assert.equal(order(d,'can'),null)
 v.open(11);v.pick('分离奶油','放下绫姨')
 v.open(2);v.pick('和绫姨','送回空奶罐','再想想')
 assert.equal(d.fareEarned,0)
 const next=reload(d)
 v=visitor(next)
 v.open(2);v.pick('和绫姨','送回空奶罐','确认交接')
 v.open(6);v.pick('和青禾','晾架委托','搬进廊下','当面交给','确认交接')
 assert.deepEqual(next.ranch.income,[0,0,0,0,32])
 assert.ok(next.ranch.stories.rack)
 for(const kind of ['rack','can'])assert.equal(order(reload(next),kind),null)
 assert.equal(next.coins,32)
})
test('a shelf gift stays put and the cat and ribbon do not imply unrelated friendships',()=>{
 const d=start({period:1,weather:'rain',gifts:['牧场奶糖'],slots:['牧场奶糖']})
 const v=visitor(d)
 v.open(1);v.pick('喂橘猫','托洛桑照看')
 assert.equal(d.ranch.stories.cat,'stay')
 assert.ok(!d.cat&&!d.ranch.people[5])
 v.open(6);v.pick('和朵央','送礼物')
 v.pick('牧场奶糖','取消');assert.deepEqual(d.slots,['牧场奶糖'])
 d.gifts.push('牧场奶糖')
 v.open(6);v.pick('和朵央','送礼物','牧场奶糖')
 assert.deepEqual(d.gifts,['牧场奶糖'])
 assert.deepEqual(d.ranch.people[0].gifts,['牧场奶糖'])
 d.ranch.heard=true
 v.open(6);v.pick('和朵央','第一声牧铃','请她代做','靛蓝','砖红','交给朵央')
 assert.equal(d.maker,'host')
 assert.ok(!d.ranch.handmade)
 assert.equal(d.ranch.ending,'give')
 assert.deepEqual(reload(d).ranch.givenColors,['#355699','#b84132'])
 assert.equal(d.fareEarned,0)
})

test('both published menu combinations reach the threshold without gratuities',()=>{
 for(const [drinks,total] of [
  [['手冲咖啡','手冲咖啡',...Array(4).fill('牧场热牛奶')],124],
  [[...Array(3).fill('牧场鲜奶拿铁'),'牧场热牛奶'],128]
 ]){
  const d=start({supplies:{milk:4,beans:3},upgrades:{coffee:2},recipes:['牧场鲜奶拿铁']})
  for(const name of drinks){
   const guest=ticket(d,[])
   guest.preference='花茶'
   assert.ok(consume(d,name))
   putDrink(d,name,{grade:'A'})
   assert.ok(sell(d,guest,name))
   assert.equal(guest.bill.tip,0)
  }
  assert.deepEqual([d.fareEarned,d.coins,routeOpen(d)],[total,total,true])
 }
})
