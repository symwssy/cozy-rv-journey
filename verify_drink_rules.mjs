// Run with node --test verify_demo_logic.mjs verify_drink_rules.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {instrument,progressAt,elapsedAt,level,fraction,judge,quality,steps} from './game/src/brewRules.js'
import {recipeFor,salePrice,putDrink,peekDrink,takeDrink,drinkCount} from './game/src/recipes.js'
import {restore} from './game/src/progress.js'
import {capacity,ticket,quote,sell,dialogue} from './game/src/stallLedger.js'
import {prepareBrew} from './game/src/brewSession.js'

const coffee='手冲咖啡',tea='花茶',juice='果汁',latte='牧场鲜奶拿铁'
const meter=(action,name,relaxed=false)=>instrument(action,name,{mods:[]},{chapter:0,relaxed})
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' differs from '+b)

test('latte upgrades map old tamp and pour saves by action, without an extra cup',()=>{
 for(const level of [2,3]){
  const d=restore({upgrades:{coffee:level}})
  assert.equal(salePrice(d,latte,'S'),level===2?63:78)
  assert.equal(salePrice(d,latte,'A'),level===2?47:58)
  const actions=recipeFor(d,latte).steps
  assert.equal(actions.length,level+4)
  assert.equal(actions.at(-1),'art')
  for(const [old,next] of [[2,level===2?'extract':'tamp'],[7,'art']]){
   d.brew={active:latte,stages:{[latte]:{step:old,progress:.2,marks:[]}}}
   const s=prepareBrew(d).stages[latte]
   assert.equal(actions[s.step],next)
   assert.equal(s.progress,next==='tamp'?.2:0)
   assert.deepEqual(prepareBrew(d).stages[latte],s)
   assert.equal(drinkCount(d,latte),0)
  }
 }
})

test('pasture milk meters, perfect tamp, relaxed extraction, and hard limits',()=>{
 for(const [id,lo,hi] of [['tamp',8,21],['milk',30,72],['steam',48,73],['art',55,106]]){
  const m=meter(id,latte)
  assert.deepEqual([lo-1,lo,...m.sweet,hi,hi+1].map(v=>judge(m,v).grade),['more','B','S','S','B','X'])
  assert.ok(meter(id,latte,true).seconds>m.seconds)
 }
 for(const relaxed of [false,true]){
  const d={chapter:0,upgrades:{coffee:3},relaxed}
  const boosted=instrument('extract',latte,{tampPerfect:true},d)
  assert.deepEqual(boosted.sweet,relaxed?[18,36]:[22,31])
  assert.equal(judge(boosted,relaxed?11:14).grade,'X')
  assert.equal(judge(boosted,37).grade,'X')
  d.upgrades.coffee=2
  assert.deepEqual(instrument('extract',latte,{tampPerfect:true},d).sweet,relaxed?[20,34]:[24,29])
 }
})

test('the flower tip follows the actual cup, and only gift-bearing sales count for doubles',()=>{
 const d=restore({sales:1,stars:[2,0,0,0,0],recipes:[latte],upgrades:{coffee:3,bar:3}})
 for(const [role,grade,artTip,quantity] of [['shepherd','S',2,1],['postman','B',0,0],['shopkeeper','S',2,1],['elder','S',0,2]]){
  const person=ticket(d,[])
  assert.equal(person.role,role)
  putDrink(d,latte,{grade,pattern:'flower'})
  putDrink(d,latte,{grade,pattern:'heart'})
  assert.equal(quote(d,person,latte).artTip,0)
  takeDrink(d,latte)
  sell(d,person,latte)
  assert.equal(person.bill.artTip,artTip)
  assert.equal(person.bill.quantity,quantity)
  assert.equal(dialogue(person,3).includes('格桑花'),artTip>0)
 }
 assert.equal(d.gifts.length,4)
})

test('pasture orders put preparation after heating and leave later recipes untouched',()=>{
 const d=restore()
 assert.deepEqual(recipeFor(d,coffee).steps,['load','grind','water','heat','filter','bloom','brew','serve'])
 assert.deepEqual(recipeFor(d,tea).steps,['water','heat','flowers','infuse','serve'])
 assert.deepEqual(recipeFor(d,juice).steps,['slice','press','strain','serve'])
 for(const action of ['grind','press','brew'])assert.equal(steps[action][2],'hold')
 assert.equal(steps.bloom[2],'wait')
 d.chapter=1
 assert.deepEqual(recipeFor(d,tea).steps,['flowers','water','heat','infuse','serve'])
 assert.deepEqual(recipeFor(d,juice).steps,['slice','press','strain','ice','serve'])
 assert.equal(salePrice(d,juice),28)
 assert.equal(instrument('infuse',tea,{},d),undefined)
 assert.equal(instrument('heat',tea,{},d).seconds,3.6)
 assert.equal(judge(instrument('extract',latte,{},d),14).grade,'X')
})

// Lower stop, A interval, S interval, upper stop, relaxed S interval.
for(const [action,name,lo,a,s,hi,easy] of [
 ['load',coffee,10,[13,19],[15,17],24,[14,18]],
 ['grind',coffee,55,[70,98],[82,94],106,[74,100]],
 ['heat',coffee,80,[86,96],[90,93],99,[86,96]],
 ['heat',tea,72,[79,91],[83,87],96,[78,92]],
 ['brew',coffee,150,[190,270],[215,245],290,[195,265]],
 ['infuse',tea,3,[4,10],[6,8],11.5,[5,9]],
 ['press',juice,75,[95,146],[111,135],152,[98,148]],
 ['serve',juice,50,[70,96],[80,90],100,[72,96]]
]){
 test(name+' '+action+' pauses below the lower stop, grades both sides and fails only above the red line',()=>{
  const m=meter(action,name),r=meter(action,name,true)
  for(const [v,grade] of [
   [m.min,'more'],[lo-1,'more'],[lo,'B'],[a[0]-1,'B'],[a[0],'A'],[s[0]-1,'A'],
   [s[0],'S'],[s[1],'S'],[s[1]+1,'A'],[a[1],'A'],[a[1]+1,'B'],[hi,'B'],[hi+.1,'X']
  ])assert.equal(judge(m,v).grade,grade,action+' at '+v)
  assert.match(judge(m,m.min).reason,/继续/)
  assert.deepEqual(r.sweet,easy)
  for(const v of easy)assert.equal(judge(r,v).grade,'S')
  const relaxedLow=action==='heat'?lo-4:lo
  assert.equal(judge(r,relaxedLow-1).grade,'more')
  assert.equal(judge(r,relaxedLow).grade,'B')
  assert.equal(judge(r,r.max).grade,action==='infuse'?'B':'X')
  for(const gauge of [m,r])for(let p=0;p<=100;p++){
   near(progressAt(gauge,elapsedAt(gauge,p/100)),p/100)
  }
 })
}
test('heating, infusion and the relaxed pour keep continuous clocks across pauses',()=>{
 for(const [name,standard,relaxed] of [[coffee,6.5,10],[tea,6,9.2]]){
  assert.equal(meter('heat',name).seconds,standard)
  assert.equal(meter('heat',name,true).seconds,relaxed)
 }
 const cold=meter('heat',coffee)
 for(const v of [22,50,79])assert.equal(judge(cold,v).grade,'more')
 const offset=elapsedAt(cold,fraction(cold,79))
 assert.ok(level(cold,progressAt(cold,offset+.2))>=80)
 const steep=meter('infuse',tea)
 for(const t of [0,2.9,3,6,8,11.5,11.6,12])assert.equal(level(steep,progressAt(steep,t)),t)
 const slow=meter('infuse',tea,true)
 assert.equal(level(slow,progressAt(slow,10)),7)
 const pour=meter('serve',tea,true)
 const time=v=>elapsedAt(pour,fraction(pour,v))
 assert.ok(time(99)-time(96)>time(96)-time(93))
 for(const [action,name] of [['load',coffee],['grind',coffee],['press',juice],['brew',coffee],['serve',tea]]){
  near(meter(action,name).seconds/meter(action,name,true).seconds,action==='serve'?.6:.8)
 }
})
test('quality and unit prices are independent of the selected pace',()=>{
 for(const [marks,grade] of [['SSS','S'],['ASS','A'],['AAS','A'],['AAA','B'],['SBS','B']]){
  assert.equal(quality([...marks].map(grade=>({grade}))).grade,grade)
 }
 for(const relaxed of [false,true])for(const [name,upgrades,a,s] of [
  [coffee,{},22,30],[coffee,{coffee:2},29,39],[coffee,{coffee:3},35,48],
  [tea,{},25,34],[tea,{tea:2},31,42],[juice,{},24,32]
 ]){
  const d=restore({relaxed,upgrades})
  assert.deepEqual([salePrice(d,name),salePrice(d,name,'S')],[a,s])
 }
})
test('the sold cup determines the fruit after stock changes, and a receipt is paid once',()=>{
 const d=restore({sales:1,recipes:[juice],orchardFruits:['红苹果'],drinks:{果汁:1}})
 const visitor=ticket(d,[])
 assert.match(dialogue(visitor,1),/鲜榨苹果汁/)
 assert.equal(recipeFor(d,juice).fruit,'红苹果')
 assert.deepEqual([salePrice(d,juice),salePrice(d,juice,'S')],[27,36])
 assert.equal(quote(d,visitor,juice).price,24)
 putDrink(d,juice,{grade:'S',fruit:d.orchardFruits.pop()})
 assert.equal(recipeFor(d,juice).title,'鲜榨果汁')
 assert.equal(salePrice(d,juice),24)
 assert.equal(salePrice(d,juice,'A',peekDrink(d,juice)),27)
 assert.match(sell(d,visitor,juice),/鲜榨苹果汁/)
 assert.deepEqual([visitor.bill.price,visitor.bill.tip,d.coins,d.sales,d.salesS],[36,4,40,2,1])
 assert.equal(sell(d,visitor,juice),undefined)
 assert.equal(drinkCount(d,juice),1)
 assert.deepEqual(d.gifts,['牧场奶糖'])
 const next=ticket(d,[])
 assert.equal(quote(d,next,juice).grade,'A')
 sell(d,next,juice)
 assert.equal(next.bill.title,'鲜榨果汁')
 assert.equal(next.bill.price,24)
 assert.equal(peekDrink(d,juice),null)
})
test('only the tutorial is single-file, with each newly craftable drink requested once',()=>{
 const d=restore({upgrades:{bar:3},recipes:[latte,tea,juice],stallBook:{nextByTown:{0:2}}})
 assert.equal(capacity(d),1)
 const first=ticket(d,[])
 assert.deepEqual([first.name,first.preference,first.mods],['朵央',coffee,[]])
 assert.equal(ticket(d,[first.role]).role,first.role)
 putDrink(d,coffee,{grade:'A'})
 sell(d,first,coffee)
 assert.deepEqual([first.bill.price,first.bill.tip,d.gifts],[22,2,['牧场奶糖']])
 for(const bar of [1,2,3]){
  d.upgrades.bar=bar
  assert.equal(capacity(d),bar)
 }
 const post=ticket(d,[]),shop=ticket(d,[post.role])
 assert.deepEqual([post.role,post.preference,shop.role,shop.preference],['postman',tea,'shopkeeper',juice])
 assert.equal(ticket(d,[]).preference,juice)
 d.upgrades.coffee=2
 assert.equal(ticket(d,[]).preference,latte)
 const resumed=restore(structuredClone(d))
 const busy=[]
 for(const [role,preference] of [['postman',juice],['shopkeeper',latte],['elder',juice],['shepherd',tea]]){
  const person=ticket(resumed,busy)
  assert.deepEqual([person.role,person.preference,person.mods],[role,preference,[]])
  busy.push(role)
 }
})
test('pasture tips and candy distinguish mismatches, B and S cups',()=>{
 for(const [grade,name,expected] of [['A',tea,[25,0,null]],['S',tea,[34,0,'牧场奶糖']],['B',coffee,[17,0,null]]]){
  const d=restore()
  putDrink(d,name,{grade})
  const bill=quote(d,ticket(d,[]),name)
  assert.deepEqual([bill.price,bill.tip,bill.gift],expected)
 }
})
