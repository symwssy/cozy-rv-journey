import {regions} from './regions.js'

// The calendar stores game seconds since dawn's calendar date, including 24:00–25:00.
export const hour=3600,midnight=24*hour,closing=25*hour
export const periodsAt=[7,12,17,20]
const phase=t=>t<12*hour?0:t<17*hour?1:t<20*hour?2:3
const clamp=n=>Math.max(0,Math.min(100,n))
export const late=d=>!d.chapter&&d.daily?.time>=midnight
export const bedtime=d=>!d.chapter&&d.daily?.time>=closing
export const timeText=d=>[Math.floor(d.daily.time/hour)%24,Math.floor(d.daily.time/60)%60].map(n=>String(n).padStart(2,'0')).join(':')
export function setup(d){
 const a=d.daily={time:periodsAt[d.period]*hour,water:100,power:100,food:82,energy:100,clean:100,boxes:{},known:['toast','egg'],...d.daily}
 d.period=phase(a.time)
 d.pets??=[]
 d.pets=d.pets.filter((p,i,list)=>list.findIndex(q=>q.id===p.id)===i).slice(0,2)
 const cat=d.pets.find(p=>p.id==='orange')
 if(cat){d.cat=cat.name;d.follow=cat.follow}
 else if(d.cat&&d.pets.length<2)adopt(d,'orange',d.cat)
 else if(!cat)d.cat=''
 return a
}
export function adopt(d,id,name){
 if(d.pets.length>=2||d.pets.some(p=>p.id===id))return false
 d.pets.push({id,name,follow:true,fed:0,brushed:0,affection:0})
 if(id==='orange'){d.cat=name;d.follow=true;d.petDay=d.day;d.petFed=false}
 return true
}
export function tend(d,p,act){
 if(!p||!d.pets.includes(p))return
 if(act==='follow')p.follow=!p.follow
 else if(act==='pet')p.affection=(p.affection||0)+1
 else if(['fed','brushed'].includes(act))p[act]=d.day
 if(p.id==='orange'){d.cat=p.name;d.follow=p.follow;d.petFed=p.fed===d.day}
}
function shift(d,time){
 const p=phase(time)
 if(d.period!==p){
  d.ranch.herd=0
  if(d.ranch.dryAt!=null)d.ranch.dryAt=d.ranch.seconds
 }
 d.period=p;d.daily.time=time
}
export function advanceTime(d,seconds,lights=false){
 if(!d.daily||bedtime(d)||seconds<=0)return []
 const a=d.daily,t=a.time,end=Math.min(closing,t+seconds*54),hours=(end-t)/hour
 const notices=[]
 a.food=clamp(a.food-hours*5);a.energy=clamp(a.energy-hours*4.6)
 if(lights)a.power=clamp(a.power-hours*2)
 if(a.food<=23&&!a.hungry){a.hungry=true;notices.push('咕噜……要不要热一份餐盒？')}
 if(t<22.5*hour&&end>=22.5*hour)notices.push('打了个哈欠。收音机里传来一声晚安。')
 if(t<midnight&&end>=midnight)notices.push('午夜了。结完手里的单子，就可以收摊了。')
 shift(d,end)
 return notices
}
export function restDay(d,p,alarm=7){
 const a=d.daily
 if(!a||d.drive||!d.station)return false
 if(p===0){
  if(a.time<20*hour||![5,7].includes(alarm))return false
  d.day++;a.energy=100;a.alarm=alarm
  d.ranch.herd=0;d.petFed=false
  shift(d,alarm*hour)
  return true
 }
 if(![1,2,3].includes(p)||periodsAt[p]*hour<=a.time)return false
 advanceTime(d,(periodsAt[p]*hour-a.time)/54)
 a.energy=clamp(a.energy+22)
 return true
}
export function spend(d,water=0,power=0){
 const a=d.daily
 if(!a)return true
 if(a.water<water||a.power<power)return false
 a.water-=water;a.power-=power
 return true
}
export function labour(d){
 const a=d.daily
 if(a){a.clean=clamp(a.clean-14);a.energy=clamp(a.energy-4);a.food=clamp(a.food-4)}
}
export const ingredients={toast:['吐司','绫姨的杂货铺'],egg:['鸡蛋','绫姨的杂货铺'],milk:['鲜奶','挤奶棚'],butter:['黄油','乳品工坊'],cream:['奶油','乳品工坊'],beans:['咖啡豆','站棚分豆'],flowers:['干花','绫姨的杂货铺'],wool:['羊毛','羊毛工坊'],yarn:['借线','青禾'],spun:['自纺线','纺轮'],plain:['普通织带','织机']}
export const dishes={
 toast:['烤吐司',['toast']],egg:['煎蛋',['egg']],
 thick:['黄油厚吐司',['toast','butter'],'阿梨说刚打好的黄油最适合抹在热面包上。'],
 steamed:['牧场蒸蛋',['egg','milk'],'卓叔总留一口奶打进蛋液。'],
 french:['牧场法式吐司',['toast','egg','milk'],'绫姨说，隔夜面包在蛋奶液里浸一浸就软了。']
}
const key=parts=>[...parts].sort().join('|')
export const discoverDish=parts=>Object.keys(dishes).find(id=>key(parts)===key(dishes[id][1]))
export const available=(d,id)=>dishes[id][1].every(k=>d.supplies[k]>=1)
export function useMilk(d){
 d.supplies.milk--
 if(d.ranch.prepared)d.ranch.prepared.milk=Math.min(d.supplies.milk,d.ranch.prepared.milk||0)
}
export function cook(d,id,serial){
 const a=d.daily
 if(!d.station||d.drive||!dishes[id]||serial!==(a.cooked||0)||!available(d,id))return false
 for(const k of dishes[id][1])if(k==='milk')useMilk(d);else d.supplies[k]--
 a.cooked=serial+1
 if(!a.known.includes(id))a.known.push(id)
 a.boxes[id]=(a.boxes[id]||0)+1
 return true
}
export function eat(d,id){
 const a=d.daily
 if(!a.boxes[id])return false
 a.boxes[id]--;a.food=clamp(a.food+48);a.hungry=false
 return true
}
export function stock(d,part){
 const rows=[]
 const add=(id,name,n,source)=>{if(n>0)rows.push({id,name,n,source})}
 const sets=[['milk','egg','cream','butter'],['toast','beans','flowers'],['wool','spun','plain','yarn']]
 for(const k of sets[part]||[])add(k,ingredients[k][0],d.supplies[k],ingredients[k][1])
 if(!part){
  for(const [id,n] of Object.entries(d.daily.boxes))add('food',dishes[id][0],n,'灶台 · 餐盒')
  for(const [id,n] of Object.entries(d.drinks)){
   const lots=d.drinkLots?.[id]||[],grades={}
   for(const cup of lots)grades[cup.grade]=(grades[cup.grade]||0)+1
   grades.A=(grades.A||0)+Math.max(0,n-lots.length)
   for(const [grade,count] of Object.entries(grades))add('cup',id+' '+grade+'级',count,'饮品台')
  }
 }
 if(part===2){
  add('raw','原毛',d.ranch.raw,'绵羊栏')
  add('wet','湿毛',+(d.ranch.wet||d.ranch.dryAt!=null),'晾架')
  if(d.ranch.ribbon||d.goods.includes(2))add('ribbon',d.ranch.pattern||'织带',1,d.maker==='player'?'亲手织成':'朵央代做')
  add('tools','剪具与奶桶',1,'工坊借用')
 }
 if(part===3){
  for(const g of new Set(d.gifts))add('gift',g,d.gifts.filter(x=>x===g).length,d.ranch.giftSources?.[g]?.join('、')||'车窗回礼')
  for(const k of d.ranch.awards)add('prize',k,1,'探索纪念')
  if(d.ranch.village.reward)add('bell','旧铜铃挂件',1,'雾铃村')
  if(d.ranch.stories.bottle)add('bottle','老奶瓶',1,'阿梨')
  if(d.ranch.enamel)add('cup','搪瓷杯',1,'朵央')
  for(const k of Object.keys(d.found))if(!d.given.includes(+k))add('find',regions[0].items[k],1,d.found[k])
 }
 return rows
}
