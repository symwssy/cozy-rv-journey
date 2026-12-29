import test from 'node:test'
import assert from 'node:assert/strict'
import {restore,progress,snapshot,enterChapter} from './game/src/progress.js'
import {advanceTime,restDay,timeText,hour,late,bedtime,cook,eat,discoverDish,stock,spend,adopt,tend} from './game/src/daily.js'
import {friends,memory,rank,knock,offer,recollect,sendLetters} from './game/src/friends.js'
import {consume,exploration,shortage} from './game/src/pasture.js'
import {handIn,order,collectGift} from './game/src/pastureIncome.js'
import {ticket,sell} from './game/src/stallLedger.js'
import {putDrink} from './game/src/recipes.js'
import {bellLife} from './game/src/bellLife.js'
const start=(more={})=>restore({station:1,started:true,day:1,period:0,...more})
const reload=d=>restore(structuredClone(d))
test('07:00 day reaches closing in exactly 1200 active seconds and cannot tick into tomorrow',()=>{
 const d=start()
 assert.equal(timeText(d),'07:00')
 advanceTime(d,866);assert.ok(!restDay(d,0))
 advanceTime(d,1);assert.equal(d.period,3)
 assert.ok(advanceTime(d,167).some(s=>s.includes('晚安')))
 assert.ok(advanceTime(d,100).every(s=>!s.includes('晚安')))
 assert.ok(late(d));advanceTime(d,66);assert.ok(bedtime(d))
 advanceTime(d,5000);assert.equal(d.day,1)
 assert.equal(timeText(d),'01:00');assert.ok(restDay(d,0,5))
 assert.equal(timeText(d),'05:00');assert.ok(!restDay(d,0))
 const next=reload(d)
 assert.equal(next.day,2);advanceTime(next,133);assert.ok(next.daily.time<7*hour)
})
test('naps only move forward, driving blocks rest, sleep is independent of water and charge',()=>{
 const d=start()
 assert.ok(!restDay(d,0))
 for(const period of [1,2,3]){
  assert.ok(restDay(d,period));assert.ok(!restDay(d,period))
 }
 d.drive=true;assert.ok(!restDay(d,0))
 d.drive=false
 assert.ok(spend(d,100,100));assert.ok(!spend(d,1))
 d.ranch.cowDay=d.day
 assert.ok(restDay(d,0));assert.ok(collectGift(d));assert.ok(!collectGift(reload(d)))
 assert.equal(d.daily.energy,100)
})
test('three milks, cream sale, cooking and reload have a single balance and unique serial',()=>{
 const d=start({supplies:{milk:3}})
 d.supplies.milk--;d.supplies.cream++
 assert.ok(handIn(d,order(d,'cream')))
 const score=exploration(d).score
 assert.ok(cook(d,'steamed',0));assert.ok(!cook(d,'steamed',0))
 d.ranch.park=2
 const next=reload(d)
 assert.equal(stock(next,0).find(r=>r.id==='milk').n,1)
 assert.equal(next.fareEarned,12);assert.equal(exploration(next).score,score)
 assert.ok(next.daily.known.includes('steamed'))
 assert.ok(eat(next,'steamed'));assert.ok(!eat(next,'steamed'))
 assert.ok(cook(next,'steamed',1))
 assert.ok(shortage(next,'牧场热牛奶'));assert.ok(!consume(next,'牧场热牛奶'))
 assert.ok(!cook(next,'steamed',2))
 assert.deepEqual(next.pages,[])
})
test('exact multiset research, no recipe or extra ingredients leave pantry untouched',()=>{
 assert.equal(discoverDish(['milk','toast','egg']),'french')
 assert.equal(discoverDish(['egg','milk']),'steamed')
 assert.equal(discoverDish(['butter','toast']),'thick')
 for(const a of [['butter','toast','milk'],['egg','egg'],['toast','milk']])assert.equal(discoverDish(a),undefined)
 const d=start({supplies:{egg:1e6}})
 const before=JSON.stringify(d)
 assert.ok(!cook(d,'bad',0));assert.equal(JSON.stringify(d),before)
 assert.equal(stock(d,0).find(r=>r.id==='egg').n,1e6)
})
test('friendship follows actual delivery, different moments, invitation, hut then reunion or reply',()=>{
 const d=start(),p=ticket(d,[])
 assert.equal(rank(d,0),0)
 putDrink(d,'手冲咖啡',{grade:'A'});sell(d,p,'手冲咖啡')
 assert.equal(rank(d,0),1)
 assert.match(recollect(d,0),/手冲/)
 for(let j=0;j<5;j++)memory(d,0,'收到奶糖')
 assert.equal(rank(d,0),1)
 const m=memory(d,0,'听完第一声牧铃');m.story=true
 assert.equal(knock(d),0);assert.equal(knock(d),undefined)
 m.declined=true
 assert.equal(offer(d,0),'看看新生的小羊')
 m.shared=true
 assert.equal(rank(d,0),3)
 restDay(d,2);assert.match(offer(d,0),/小屋/)
 m.hut=true;sendLetters(d);sendLetters(d)
 assert.equal(d.events.filter(e=>e.startsWith('来信')).length,1)
 assert.equal(rank(d,0),3);m.reply='下次见面再聊'
 const after=reload(d)
 assert.match(recollect(after,0),/下次见面再聊/)
 assert.equal(rank(after,0),4);assert.ok(after.ranch.enamel)
 assert.equal(rank(after,1),0)
})
test('all other residents have individual invitations and letters, no spillover to other towns',()=>{
 const d=start()
 for(let i=1;i<6;i++){
  memory(d,i,'交谈');const m=memory(d,i,'劳动')
  assert.ok(offer(d,i));m.shared=true
  assert.equal(rank(d,i),3);recollect(d,i);assert.equal(rank(d,i),4)
 }
 sendLetters(d);progress(d)
 assert.equal(d.events.filter(t=>t.startsWith('来信')).length,5)
 snapshot(d);enterChapter(d,1)
 assert.equal(rank(d,1),0);assert.ok(!knock(d))
})
test('two companions keep separate care and follow flags across maps, cabin, parking and reload',()=>{
 const d=start()
 assert.ok(adopt(d,'orange','橘子'));assert.ok(!adopt(d,'orange','重复'))
 assert.ok(adopt(d,'fixture','测试伙伴'));assert.ok(!adopt(d,'third','第三只'))
 tend(d,d.pets[1],'fed');tend(d,d.pets[0],'follow')
 d.ranch.park=2;snapshot(d);enterChapter(d,1)
 const next=reload(d)
 assert.equal(next.pets.length,2)
 assert.equal(next.pets[1].fed,1);assert.equal(next.pets[0].fed,0)
 assert.ok(!next.follow);assert.ok(!adopt(next,'third','第三只'))
})
test('no space still allows the cat story, no shepherd dog adoption',()=>{
 const d=start({weather:'rain',pets:[{id:'one'},{id:'two'}]})
 let choices=[]
 const life=bellLife({data:d,menu:(t,x,c)=>choices=c,away:()=>[],event(){},audio:{playSfx(){}}})
 life.interact(1)
 choices.find(([s])=>s.includes('喂橘猫'))[1]()
 assert.ok(!choices.some(([s])=>s.includes('邀请上车')))
 choices.find(([s])=>s.includes('照看'))[1]()
 assert.equal(d.ranch.stories.cat,'stay');assert.ok(!d.cat)
 assert.deepEqual(d.pets.map(p=>p.id),['one','two'])
})
test('declining is neutral, a manual reunion works, and a delegated ribbon is not a hand-made one',()=>{
 const d=start({maker:'host'})
 const r=d.ranch
 let choices=[],text=''
 const ctx={data:d,menu:(_,desc,list)=>{text=desc;choices=list},updateHome(){},event(){},audio:{playSfx(){}}}
 const pick=tag=>choices.find(([title])=>title.includes(tag))[1]()
 const m=memory(d,0,'看过羊群')
 memory(d,0,'听完第一声牧铃');m.story=true
 const ui=friends(ctx)
 assert.equal(knock(d),0)
 ui.invitation(0,()=>{});pick('婉拒')
 assert.equal(rank(d,0),2);assert.ok(m.declined)
 ui.visit(0,()=>{});pick('扶着小羊')
 assert.equal(rank(d,0),3)
 r.handmade=true;r.pattern='砖红 × 靛蓝';r.threads=['砖红','靛蓝']
 restDay(d,2);ui.visit(0,()=>{})
 assert.match(text,/那天咱们挑的线/);assert.doesNotMatch(text,/亲手/)
 pick('热奶');recollect(d,0)
 assert.ok(r.enamel);assert.equal(rank(d,0),4);assert.ok(!m.letter)
})
test('giving the last displayed candy withdraws exactly one, keeps its memory and original sender',()=>{
 const d=start({period:1})
 const p=ticket(d,[])
 putDrink(d,'手冲咖啡',{grade:'S'});sell(d,p,'手冲咖啡')
 d.slots=['牧场奶糖']
 const note=d.events.find(t=>t.startsWith('收到回礼'))
 assert.ok(note.includes(p.name))
 let choices=[]
 const life=bellLife({data:d,menu:(_,__,list)=>choices=list,away:()=>[],updateHome(){},event(){},audio:{playSfx(){}}})
 life.interact(2)
 for(const tag of ['和绫姨','送礼物','已陈列','确认赠出'])choices.find(([s])=>s.includes(tag))[1]()
 assert.deepEqual(d.slots,[null]);assert.equal(d.gifts.length,0)
 assert.ok(reload(d).events.includes(note))
})
