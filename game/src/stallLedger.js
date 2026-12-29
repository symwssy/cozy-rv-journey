import {memory} from './friends.js'
import {shortage,locals,identity,currentDrink,sale} from './pasture.js'
import {regions} from './regions.js'
import {book,recipeFor,availableDrinks,availableMods,hot,peekDrink,takeDrink,salePrice,pastureLatte} from './recipes.js'

const gifts=['牧场奶糖','烘麦小饼','海盐太妃糖','玫瑰花酱','松子酥']
const hostNotes=[
 ['羊都过桥了，鞋里还塞着半把草。','最小那只羊总爱走在末尾，昨天它竟然第一个过桥。今晚给它换个新铃。'],
 ['推车上还剩最后一袋新麦。','小时候跟我爹收麦，睡在车斗里醒过来，月亮还慢悠悠跟着。'],
 ['刚收了网，袖口都晒出盐花了。','海雾最浓的那天，我们在码头煮面。后来找不着路的船说，是葱花香把他们带回来的。'],
 ['今早给月季剪枝，手上还留着花香。','上个月花箱里开出一朵蓝的。我只种过粉的，大概是鸟捎来的。'],
 ['木屑扫干净了，来你这儿歇歇。','山那头那扇红门是我学徒时做的。昨天我去看，门框上又添了一道量身高的印子。']
]
const chatter=[
 ['我给坡上的人家送报纸，得先把报纸卷得细细的。羊见了报角就想咬。','装纽扣的铁盒是奶奶留下的。下雨倒出来挑一把，听着跟外面的雨点一样。','从这儿能听见三家的牧铃。闭上眼，我也知道谁家的羊先进圈。'],
 ['有户人家门口种了片向日葵。七月去送信，得低下头来钻。','前些天一个孩子来买面粉，往口袋里掏了半天，掏出个热乎乎的鸡蛋。','我家那台旧磨盘现在拿来晒南瓜籽。向阳那一面，猫跟鸟都爱占。'],
 ['码头上的渔船也有信箱，挨个挂在防波堤上。红漆三个月就晒成了粉的。','店门口那只招财猫是海里捞的，肚子里还有一枚小贝壳。','潮水退到底能看见一段老路，我还记得小时候踏着石头过海。'],
 ['今天分信的时候，信袋底掉出两粒种子。我把它们种在邮筒边了。','最后一束花我总留给打烊的铺子。等明早开门，屋里就有了香味。','老伴说，她年轻时来镇上找我，沿着一排开花的篱笆，没问过一次路。'],
 ['林子里两家都姓林，门牌也都褪了色。幸好一家种松树，一家种栗子。','店里的木头抽屉，下雨很难拉开。推回去的时候，闻着像雨里的树林。','我孙女把一颗橡子埋在屋后，天天去看。我偷偷给它插了块木牌，写着「在长啦」。']
]

export function ledger(d){
 const b=d.stallBook??={}
 b.orders??=0
 b.regulars??={}
 b.nextByTown??={}
 return b
}

export function capacity(d){
 if(d.chapter===0&&!d.sales)return 1
 return Math.min(d.upgrades?.bar||1,[3,2,2,3,3][d.chapter])
}

// Local ids stay stable if someone changes clothes or takes a different shift.
const walkers=[
 ['小栎','trail','沿着湖走了一圈，手有点冻。'],
 ['春嫂','picker','面包出炉了，过来换口味。'],
 ['蓝姐','knitter','刚补完最后一段流苏。'],
 ['杜爷爷','painter','为了拍云隙里的光，从五点等到现在。'],
 ['乔师傅','farmer','换班了，奶车正好停在外头。'],
 ['程野','postman','跑了一路，鞋子都湿透了。'],
 ['阿禾','florist','还赶得上回去听晚钟。'],
 ['阿岚','elder','我最喜欢这一路的雪峰。']
]
function pastureTicket(d,occupied,b){
 const r=d.ranch
 const id=[0,1,0][r.park]
 const shift=[1,1,0][r.park]
 const guest=d.weather==='rain'?5:d.period===3?6:[0,1,3][r.park]
 const order=[guest,id+8,(guest+1)%8,(id+2)%6+8,(guest+3)%8,(guest+4)%8,...walkers.keys()]
 if(!r.recent.length&&!d.sales&&!r.park)order.unshift(8)
 else if(d.period!==shift)order.unshift((guest+d.period+2)%8)
 const list=order.map(n=>{
  const local=n>=8?n-8:null
  const [name,look,line]=local==null?walkers[n]:locals[local].slice(0,2)
  const key=local==null?'铃溪镇·过客·'+name:identity(local)
  return {name,look,line:line||'歇一会儿，想捧杯热的。',key,friend:key,local,role:look,ch:0,mirror:false,
   story:['湖边还有一小块没化的冰。','广场的钟走得很准。','山色又变了。'][r.park]}
 })
 const person=list.find(p=>!occupied.includes(p.key)&&!occupied.includes(p.role)&&!r.recent.includes(p.key))
 if(!person)return null
 const available=availableDrinks(d).filter(n=>peekDrink(d,n)||!shortage(d,n))
 const history=b.regulars[person.key]
 const last=history&&currentDrink(d,history.drink)?history:null
 const fresh=available.find(n=>n!=='手冲咖啡'&&!r.receipts[n])
 const preference=(!d.sales&&available.includes('手冲咖啡')?'手冲咖啡':fresh)||available.find(n=>n===last?.drink)||available[0]||'手冲咖啡'
 r.recent=[...r.recent.slice(-2),person.key]
 return {...person,last,preference,preferenceTitle:recipeFor(d,preference).title,mods:[],first:!d.sales}
}
function residents(ch){
 const r=regions[ch]
 return [
  [r.role,r.host,...hostNotes[ch]],
  ['postman','邮差','这片区最后一封信也送到了。',chatter[ch][0]],
  ['shopkeeper'+(ch?ch+1:''),r.clerk,'趁店里不忙，出来走两步。',chatter[ch][1]],
  ['elder','老人','刚坐在树下听了半天鸟叫。',chatter[ch][2]]
 ]
}
const passer=['mirror','年轻旅人','辞职的时候，大家都问我以后要去哪儿。我还没想好。','我以为今天会一个人开很久。谢谢你把窗推开了。']

function request(d,role,last,round){
 const ch=d.chapter
 const available=availableDrinks(d)
 const local=available.filter(n=>book[n].chapter===ch)
 const priority={
  postman:['柠檬汽水','海风气泡美式','果汁'],
  elder:['果汁','焦香麦茶','肉桂苹果热饮','花茶'],
  shop:['牧场鲜奶拿铁','手冲咖啡']
 }
 let preference='手冲咖啡'
 if(role!=='mirror'){
  const fav=priority[role.startsWith('shopkeeper')?'shop':role]||local
  const options=fav.filter(n=>available.includes(n))
  // Let the first sale in a new town introduce its freshly learned recipe.
  const candidates=!d.newSales&&local.length?local:options.length?options:available
  preference=candidates[(last?.visits||round)%candidates.length]
 }
 const mods=[]
 if(ch>0&&role!=='mirror'){
  const choices=availableMods(preference)
  const sweets=choices.filter(v=>v.endsWith('糖'))
  const other=choices.filter(v=>!sweets.includes(v))
  const order=role==='elder'?'去冰':role==='postman'?'多冰':role==='carpenter'?'浓一点':null
  if(other.length)mods.push(other.includes(order)?order:other[round%other.length])
  if((ch>=3||!other.length)&&sweets.length)mods.push(role==='elder'?'去糖':sweets[round%sweets.length])
 }
 return {preference,mods,first:false}
}

// Generate from this town's cursor, never from a role's history in a different
// town. A pending story visitor always returns on reopening the window.
export function ticket(d,occupied,invite=true){
 const ch=d.chapter,b=ledger(d),first=ch===0&&!d.sales
 if(!ch)return pastureTicket(d,occupied,b)
 const list=residents(ch)
 const mirror=ch===4&&!d.mirrorServed&&invite&&!occupied.includes('mirror')
 let index=first?0:b.nextByTown[ch]||0
 while(!first&&occupied.includes(list[index%list.length][0]))index++
 const resident=mirror?passer:list[index%list.length]
 const [role,name,line,story]=resident,look=role
 const key=regions[ch].town+'·'+role
 const last=b.regulars[key]
 const friend=['elder','postman'].includes(role)?regions[ch].town+name:name
 const order=request(d,role,last,Math.floor(index/list.length))
 return {role,look,name,line,story,key,friend,last,ch,mirror,...order,preferenceTitle:recipeFor(d,order.preference).title}
}

export function quote(d,person,name){
 if(!currentDrink(d,name)||!Object.hasOwn(book,name)||person.ch!==d.chapter||person.drink||person.mirror&&!hot(name))return null
 const cup=peekDrink(d,name)
 if(!cup)return null
 const match=person.preference===name&&person.mods.every(tag=>cup.mods?.includes(tag))
 const grade=cup.grade||'A'
 const price=salePrice(d,name,grade,cup)
 const flower=d.chapter===0&&name===pastureLatte&&cup.pattern==='flower'
 const artTip=flower&&['shepherd','shopkeeper'].includes(person.role)?2:0
 const tip=artTip+(match&&grade!=='B'?2+person.mods.length+(grade==='S'?2:0):0)
 const gift=grade==='S'||match&&(d.chapter!==0||grade!=='B')?gifts[d.chapter]:null
 return {grade,price,tip,artTip,pattern:cup.pattern,gift,total:price+tip,match,reason:cup.reason,title:recipeFor(d,name,cup).title}
}

export function sell(d,person,name){
 const bill=quote(d,person,name)
 if(!bill||!takeDrink(d,name))return
 const ch=d.chapter,b=ledger(d)
 const perfect=bill.grade==='S'
 const story=person.mirror?'递给另一个自己':ch===1&&!d.sales?'洒出来也没关系':''
 person.drink=name
 person.bill=bill
 person.beat=story
 if(ch===0&&bill.gift)b.pastureGifts=(b.pastureGifts||0)+1
 const bonus=d.upgrades?.bar>=3&&bill.gift&&(ch===0?b.pastureGifts:b.orders+1)%3===0
 const gifts=bonus?2:bill.gift?1:0
 bill.quantity=gifts
 if(gifts)(d.gifts??=[]).push(...Array(gifts).fill(bill.gift))
 if(!ch){
  sale(d,name,bill.total)
  if(person.local!=null)memory(d,person.local,'窗边递杯')
  if(bill.gift){
   const source='收到回礼 · '+person.name+' · '+bill.gift
   if(!d.events.includes(source))d.events.push(source)
   const origins=d.ranch.giftSources??={}
   ;(origins[bill.gift]??=[]).push(...Array(gifts).fill(person.name))
  }
 }
 else d.coins=(d.coins||0)+bill.total
 d.sales=(d.sales||0)+1
 if(perfect)d.salesS=(d.salesS||0)+1
 if(perfect&&book[name].kind==='latte')d.advancedS=(d.advancedS||0)+1
 if(book[name].chapter===ch)d.newSales=(d.newSales||0)+1
 if(bill.match&&person.mods.length)d.customSales=(d.customSales||0)+1
 if(person.mirror)d.mirrorServed=true
 else{
  d.friendship??={}
  d.friendship[person.friend]=(d.friendship[person.friend]||0)+1
 }
 b.regulars[person.key]={drink:name,title:bill.title,visits:(person.last?.visits||0)+1}
 b.orders++
 if(!person.mirror)b.nextByTown[ch]=person.first?1:(b.nextByTown[ch]||0)+1
 const gift=gifts?'，'+person.name+'回赠了'+(gifts===2?'两份':'一份')+bill.gift:''
 return '在'+regions[ch].town+'第'+d.sales+'次出杯，我亲手做了一杯'+bill.title+'，从房车窗边递给'+person.name+gift
}

export function dialogue(person,level){
 const {bill,drink,name,preference,last,line,mods,mirror}=person
 if(!drink){
  if(mirror)return '衬衫领口皱着。年轻人捏着车钥匙，低声说：“'+line+'有黑咖啡吗？别的热饮也行。”'
  const intro=last?'上回那杯'+(last.title||recipeFor({chapter:person.ch},last.drink,last)?.title||last.drink)+'，我还记得。':line
  return '“'+intro+'能来杯'+(person.preferenceTitle||book[preference].title)+(mods.length?'，'+mods.join('、'):'')+'吗？”'
 }
 if(mirror)return '我擦干杯底，讲起刚出隧道时的雪山，车窗边的麦浪，还有把袖子吹得鼓起来的海风。\n年轻人慢慢松开手里的钥匙，抬头笑了。“'+person.story+'”'
 if(person.beat){
  const drinkNote=hot(drink)?'热乎乎的，挺顺口嘛。':'这一口，真解渴。'
  return '递杯时，两滴落在了手背上。我差点又说出那句「连杯饮料都做不好」。\n'+name+'拿起杯子尝了一口。“'+drinkNote+'谁还没洒过两回？来，给你张纸。”'
 }
 const praise=person.role==='shepherd'?'四瓣格桑花！我织带子时，也爱在收尾处留这么一朵。':'这朵格桑花，跟我店门口那丛一模一样。都舍不得喝了。'
 const line1=bill.artTip?praise:bill.grade==='B'?'慢慢喝，味道就出来了。':bill.match?
  (bill.grade==='S'?'这口味正合我意，连最后一口也舍不得。':'就是我想喝的味道。'):'换个口味尝尝也好。'
 const chat=level>=3||bill.grade==='S'||bill.match?person.story:'杯子我带回去，明天给你捎过来。'
 return '“'+(!person.ch?(bill.grade==='B'?'温度有些偏，入口还算柔和。':'暖到指尖了，口感也细。'):'')+line1+chat+'”'
}
