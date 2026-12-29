// Only received payments enter this book. Balance changes, reserved ingredients,
// collectibles and borrowed yarn have no path into the purchase table.
export const sources=['窗边经营','牧场照料','乳品交售','羊毛手作','居民委托']
export const trades={
 cow:[1,18,'引牛归栏'],sheep:[1,18,'清点归栏羊群'],
 cream:[2,12,'奶油'],butter:[2,18,'黄油'],
 spun:[3,14,'自纺毛线'],plain:[3,24,'普通织带'],
 can:[4,16,'绫姨的空奶罐'],rack:[4,16,'青禾的晾架']
}
export function accounts(d){
 const r=d.ranch
 r.income??=[d.fareEarned,0,0,0,0]
 r.serial??=0
 r.jobs??={}
 return r
}
export function earn(d,source,amount,serial){
 const r=accounts(d)
 if(serial!==r.serial||!sources[source]||!Number.isSafeInteger(amount)||amount<=0)return false
 r.serial++
 r.income[source]+=amount
 d.coins+=amount;d.fareEarned+=amount
 if(d.fareEarned>=120)r.funded??=r.seconds
 return true
}
export function order(d,kind){
 const r=accounts(d),offer=trades[kind]
 if(!offer)return null
 const [source,amount,name]=offer
 if(source===1||source===4){
  if(r.jobs[kind]!=='ready')return null
 }else if(!(d.supplies[kind]>0))return null
 return {serial:r.serial,kind,source,amount,name}
}
export function handIn(d,invoice){
 if(!invoice)return false
 const next=order(d,invoice.kind)
 if(!next||next.serial!==invoice.serial||!earn(d,next.source,next.amount,next.serial))return false
 const {source,kind}=next
 if(source===1||source===4){
  d.ranch.jobs[kind]='paid'
  if(kind==='cow')d.ranch.cowDay=d.day
 }else d.supplies[kind]--
 return true
}
export function collectGift(d){
 const r=d.ranch
 if(r.cowDay!==d.day-1||r.giftDay===d.day)return false
 r.giftDay=d.day;d.supplies.milk++
 return true
}
