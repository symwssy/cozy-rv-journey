import {book} from './recipes.js'

// All readings use the units printed on the instrument, including the red limits.
// Keep the judgement independent of FPS, DOM and animations.
const scale=(unit,min,max,sweet,good,relaxed,limits,seconds,label)=>({unit,min,max,sweet,good,relaxed,limits,seconds,label})
const coffeeHeat=scale('°C',22,101,[90,93],[86,96],[86,96],[0,99],3.7,'手冲水温')
const teaHeat=scale('°C',22,98,[83,87],[79,91],[78,92],[0,96],3.6,'茶水温度')
const measurements={
 load:scale('g',0,25,[15,17],[13,19],[14,18],[0,25],2.9,'咖啡豆量'),
 grind:scale('%',0,110,[82,94],[70,98],[74,100],[0,110],2.8,'研磨度'),
 brew:scale('ml',0,300,[215,245],[190,270],[197,265],[0,300],3,'手冲注水'),
 press:scale('ml',0,155,[111,135],[95,146],[100,148],[0,155],2.6,'鲜果汁量'),
 serve:scale('%',0,102,[80,90],[70,96],[72,96],[50,100],3.3,'杯壁水位'),
 tamp:scale('kg',0,22,[14,16],[11,18],[12,18],[0,22],2.7,'压粉力度'),
 extract:scale('秒',0,38,[24,29],[21,32],[20,34],[15,36],4.2,'浓缩萃取'),
 milk:scale('%',0,76,[46,54],[40,60],[39,61],[0,72],2.8,'奶缸水位'),
 steam:scale('°C',18,75,[60,65],[55,69],[54,70],[0,73],3.5,'奶泡温度'),
 soda:scale('%',0,102,[65,75],[58,80],[59,81],[0,100],3.6,'气泡水位'),
 art:scale('%',0,108,[82,97],[70,103],[73,102],[0,108],2.8,'奶花覆盖'),
 layer:scale('%',0,102,[79,91],[69,96],[71,97],[50,100],3.1,'分层比例')
}
export function instrument(action,name,s,data){
 let m=action==='heat'?(book[name].kind==='tea'?teaHeat:coffeeHeat):measurements[action]
 if(!m)return
 if(action==='load'&&s.mods.includes('浓一点')){
  m={...m,max:50,sweet:[30,34],good:[26,38],relaxed:[28,36],limits:[0,50]}
 }
 const relaxed=!!data.relaxed
 let seconds=m.seconds
 if(relaxed)seconds/=action==='heat'?.65:action==='serve'?.6:action==='soda'?.5:.85
 if(action==='press'&&data.upgrades?.tea>=2)seconds*=.78
 if(data.upgrades?.scale&&['load','serve','brew','milk'].includes(action))seconds*=1.2
 const sweet=relaxed?m.relaxed:m.sweet
 return {...m,sweet,seconds}
}
export const level=(m,p)=>m.min+Math.round(p*(m.max-m.min))
export const fraction=(m,v)=>(v-m.min)/(m.max-m.min)
// The sweet band slows the needle, especially near boiling, so even a low-FPS
// laptop has a few readable frames to react. The printed temperatures stay true.
export function progressAt(m,t){
 const start=Math.max(0,fraction(m,m.sweet[0])-0.05)
 const u=Math.min(1,t/m.seconds)
 const before=start*.79
 return u<before?u/.79:start+(1-start)*(u-before)/(1-before)
}
export function elapsedAt(m,progress){
 const start=Math.max(0,fraction(m,m.sweet[0])-0.05)
 return m.seconds*(progress<start?progress*.79:start*.79+(progress-start)/(1-start)*(1-start*.79))
}
export const grades={S:'完美特调',A:'顺口手作',B:'小小失手'}
export function judge(m,v){
 const [lo,hi]=m.limits
 if(v<lo||v>hi){
  const why=v<lo?'不足':m.unit==='°C'?'过热':m.unit==='秒'?'过萃':'溢出'
  return {grade:'X',reason:m.label+why+'（'+v+m.unit+'）'}
 }
 if(v>=m.sweet[0]&&v<=m.sweet[1])return {grade:'S',reason:''}
 const why=v<m.sweet[0]?'偏低':'偏高'
 return {grade:v>=m.good[0]&&v<=m.good[1]?'A':'B',reason:m.label+why+'（'+v+m.unit+'）'}
}
export function quality(results){
 const off=results.filter(r=>r.grade!=='S')
 const big=off.find(r=>r.grade==='B')
 return {grade:big||off.length>2?'B':off.length?'A':'S',reason:big?.reason||off[0]?.reason||''}
}
// Keep the measured pump/cube counts identical for buttons, gestures, and props.
export function portions(action,mods=[]){
 if(action==='ice')return mods.includes('去冰')?0:mods.includes('少冰')?1:mods.includes('多冰')?4:2
 if(action==='syrup')return mods.includes('去糖')?0:mods.includes('少糖')?1:mods.includes('多糖')?3:2
 if(action==='cocoa')return 2
 return null
}
export const steps={
 load:['称豆','看克数，舀豆落到绿区就停手','down'],
 grind:['摇磨','沿着圆环匀速磨豆，也可以用按钮控磨','turn'],
 filter:['装粉','把接粉盒向右移到滤纸上，轻轻拍平','right'],
 water:['接水','向右拖到水龙头下，接一壶清水','right'],
 heat:['烧水','盯住温度计，到了绿区就提壶','up'],
 bloom:['闷蒸','先湿润粉层，等三秒让它慢慢鼓起来','wait'],
 brew:['手冲','在滤杯中心缓缓绕圈，不要冲刷滤纸','turn'],
 flowers:['拣花','将干花轻轻送进玻璃壶','down'],
 lavender:['添香','铺上一小撮薰衣草','down'],
 cinnamon:['肉桂','放入一截香甜的肉桂','down'],
 roast:['焙麦','轻摇麦粒，焙至香味刚好透出来','right'],
 infuse:['冲泡','倾斜水壶，等香气慢慢散开','right'],
 slice:['切果','沿着果皮从上往下切','down'],
 press:['压汁','握住半颗鲜果，转动挤出原汁','turn'],
 strain:['去籽','提起滤篮，让最后几滴果汁落下','up'],
 ice:['加冰','数好冰块，轻轻放进果汁','down'],
 syrup:['糖浆','沿壶壁注入海盐糖浆','down'],
 soda:['气泡','先斜握瓶身再缓缓倒入，留心泡沫高度','down'],
 layer:['分层','贴着冰块缓缓淋入浓缩','down'],
 chill:['冷浸','冰镇果汁与鲜花，让香气充分融合','wait'],
 tamp:['压粉','垂直下压粉锤，到达绿区就松手','down'],
 extract:['萃取','等浓缩变成金褐色，在黄金秒数关阀','down'],
 milk:['加奶','把奶注入拉花缸至半满','down'],
 steam:['奶泡','让蒸汽杆先浅后深，看到细泡就停','down'],
 art:['拉花','从心尖沿轮廓注入奶泡，或用按钮控流','trace'],
 cocoa:['可可','按压两泵可可酱','down'],
 nuts:['松子','撒上一撮刚烤好的松子碎','down'],
 serve:['装杯','慢慢倾倒分享壶，看准杯壁水位后收手','right']
}
