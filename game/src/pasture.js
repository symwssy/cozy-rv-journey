import {accounts,earn} from './pastureIncome.js'
// Coordinates in metres (west/east, north/south), then label centres on the approved painting.
export const areas=[
 ['湖畔草地',-19,15,117,841],['站棚与犬舍',-27,8,195,665],['牧场街',0,15,780,859],
 ['牧铃广场',0,6,777,653],['石拱桥',-22,0,249,562],['绵羊栏',-27,-9,115,379],
 ['羊毛工坊',-23,-16,165,210],['高山草甸',-11,-21,536,176],['雪山观景台',22,-21,1336,114],
 ['奶牛草场',16,-11,1165,331],['挤奶棚',27,9,1466,620],['乳品工坊',15,3,1128,610]
].map(([n,x,z,u,v])=>[n,x*3,z*4,u,v])
export const zones=['湖畔营地','石桥犬舍','广场商街住宅','西羊场','东牛场','高山草甸观景台']
export const zoneOf=[0,1,2,2,1,3,3,5,5,4,4,4]
export const parking=[
 [0,-55,64,443,861,'看湖水与过桥羊群','散步客'],
 [3,2,34,896,677,'钟楼与石板街','午后赶集人'],
 [8,70,-79,1526,170,'雪峰与云海','晨光摄影客']
]
export const locals=[
 ['朵央','shepherd',5,6,4,5],['绫姨','shopkeeper',2,2,3,2],
 ['卓叔','reed',10,9,3,10],['阿梨','baker',11,11,11,11],
 ['青禾','dyer',6,6,6,6],['洛桑','rider',1,5,5,1]
]
export const locationOf=(d,i)=>d.period===0&&i===2&&d.ranch.herd>=35&&d.ranch.herd<53?11:d.weather==='rain'&&i===2?10:locals[i][2+d.period]
export const identity=i=>'铃溪镇·'+locals[i][0]
export const fare=120
export const supplies=()=>({toast:2,egg:2,beans:2,flowers:0,milk:0,cream:0,butter:0,wool:0,yarn:0,spun:0,plain:0})
export const fareNote=d=>'已赚 '+d.fareEarned+' / '+fare+' 旅币'+(d.fareEarned<fare?' · 还差 '+(fare-d.fareEarned):' · 旅费已足')
export const milkMenu=['牧场热牛奶','牧场鲜奶拿铁','云顶奶盖咖啡']
const needs={手冲咖啡:['beans'],花茶:['flowers'],牧场鲜奶拿铁:['beans','milk'],牧场热牛奶:['milk'],云顶奶盖咖啡:['beans','cream']}
export const currentDrink=(d,name)=>d.chapter!==0||Object.hasOwn(needs,name)
const source={beans:'缺豆 · 牧场街或站棚分豆',flowers:'缺干花 · 牧场街',milk:'缺奶 · 东边挤奶棚',cream:'缺奶油 · 乳品工坊'}
export function shortage(d,name){
 if(d.chapter!==0)return ''
 if(!currentDrink(d,name))return '旧日纪念'
 return source[needs[name].find(k=>!(d.supplies[k]>0))]||''
}
export function consume(d,name){
 if(shortage(d,name))return false
 if(d.chapter===0){
  for(const k of needs[name]){
   d.supplies[k]--
   if(d.ranch.prepared?.[k])d.ranch.prepared[k]--
  }
  if(milkMenu.includes(name))d.ranch.work.drink=true
 }
 return true
}
export function pantry(d){
 const {beans,flowers,milk,cream,butter}=d.supplies
 return '豆 '+beans+' · 干花 '+flowers+' · 鲜奶 '+milk+' · 奶油 '+cream+' · 黄油 '+butter
}
export const newRanch=()=>({version:2,park:0,visits:{},people:{},stories:{},work:{},special:{},receipts:{},awards:[],seconds:0,herd:0,recent:[],village:{}})
const profiles=[
 ['花茶','少糖','青禾是我的织友。'],['手冲咖啡','怕太甜','青禾是我的外甥女。'],
 ['牧场热牛奶','不爱冷饮','阿梨收我的头一罐奶。'],['云顶奶盖咖啡','少糖','卓叔一早就来送奶。'],
 ['花茶','不喝浓咖啡','绫姨雨天给我留伞。'],['牧场鲜奶拿铁','怕烫','朵央托我照应羊群。']
]
export function meet(d,i){
 const r=d.ranch
 const [taste,avoid,relation]=profiles[i]
 if(!r.people[i]?.events)r.people[i]={talks:0,gifts:[],events:[],taste,avoid,relation,...(typeof r.people[i]==='object'?r.people[i]:{})}
 if(!i)d.met=true
 if(i===1)d.clerkMet=true
 return r.people[i]
}
export function settleTown(d){
 if(!d)return
 const old=d.ranch
 d.ranch={...newRanch(),...old}
 if(old&&old.version!==2){
  d.ranch.park=[0,1,1,2,1][old.park]??0
  d.ranch.visits=Object.fromEntries(Object.keys(old.visits||{}).filter(i=>old.visits[i]&&zoneOf[i]!=null).map(i=>[zoneOf[i],true]))
 }
 d.ranch.version=2
 accounts(d)
 if(!parking[d.ranch.park])d.ranch.park=1
 d.supplies={...supplies(),...d.supplies}
 if(d.station||d.leg===2){
  d.station=d.leg=1;d.km=800;d.fuel=100;d.drive=false
  d.pool=[0,1,2,3,4,5];d.taken=d.pool.filter(i=>d.found[i])
 }
 if(d.met)meet(d,0)
 if(d.clerkMet)meet(d,1)
 if(d.maker==='player'&&d.made)d.ranch.handmade=true
 if(d.cat)d.ranch.stories.cat='ride'
 if(d.events.includes('不用请假的日出'))d.ranch.stories.dawn=true
}
const checklist=[
 ['区域',20,'visits',zones.map((_,i)=>i)],
 ['居民',15,'people',locals.map((_,i)=>i)],
 ['风物',20,'found',[0,1,2,3,4,5]],
 ['本地故事',20,'stories',['lamb','bottle','rack','dawn','cat']],
 ['生产体验',15,'work',['milk','cream','shear','spin','drink']],
 ['特别发现',10,'special',['return','clock']]
]
export function exploration(d){
 let units=0
 const rows=checklist.map(([name,weight,key,ids])=>{
  const flags=key==='found'?d.found:d.ranch[key]
  const count=ids.filter(id=>flags[id]).length
  // All denominators divide 60. Keep the sum integral up to the final floor.
  units+=weight*count*(60/ids.length)
  return [name,count,ids.length,weight]
 })
 return {rows,score:Math.floor(units/60)}
}
export const prizes=['雪山明信片','奶瓶贴纸','羊毛靠垫','金线拓印纸','老牧羊人的信']
export function discover(d,notices){
 const {score}=exploration(d)
 for(const [i,name] of prizes.entries()){
  if(score<(i+1)*20||d.ranch.awards.includes(name))continue
  d.ranch.awards.push(name)
  d.events.push('收到了'+name)
  notices.push('探索 '+(i+1)*20+'% · '+name)
 }
}
export const unlocked=d=>d.ranch.awards.includes(prizes[4])
export function sale(d,name,total){
 const r=accounts(d)
 if(!earn(d,0,total,r.serial))return
 r.firstSale??=r.seconds
 r.receipts[name]=(r.receipts[name]||0)+1
}
export const colors={'砖红':'#b84132','松绿':'#287265','鹅黄':'#ffc94c','靛蓝':'#355699'}
export function milkStep(r,side){
 if(side!==r.presses%2)return false
 r.presses++
 return true
}
export function dry(d){
 const r=d.ranch
 if(r.dryAt!=null&&r.seconds>=r.dryAt){delete r.dryAt;d.supplies.wool++;return true}
 return false
}
