import {book,pastureLatte} from './recipes.js'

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
// The pasture's three introductory recipes use the printed lower stop as a
// pause, not a failed cup. Other towns keep their original instruments.
const pastureMeters={
 warm:{...scale('°C',12,82,[61,66],[55,71],[54,71],[45,78],4.8,'鲜奶温度'),spill:'奶皮起得太厚了'},
 load:{...measurements.load,limits:[10,24],spill:'豆子撒出来了'},
 grind:{...measurements.grind,limits:[55,106],spill:'咖啡粉太细，结块了'},
 brew:{...measurements.brew,limits:[150,290],relaxed:[195,265],spill:'分享壶溢出来了'},
 press:{...measurements.press,limits:[75,152],relaxed:[98,148],spill:'果汁溢出来了'},
 serve:{...measurements.serve,spill:'饮品洒在台面上了'},
 tamp:{...measurements.tamp,limits:[8,21],spill:'咖啡粉压得太实了'},
 extract:{...measurements.extract,spill:'萃取太久，咖啡发苦了'},
 milk:{...measurements.milk,limits:[30,72],spill:'牛奶溢出奶缸了'},
 steam:{...measurements.steam,limits:[48,73],spill:'奶泡过热了'},
 art:{...measurements.art,limits:[55,106],relaxed:[72,103],spill:'奶泡溢出杯口了'},
 infuse:scale('秒',0,12,[6,8],[4,10],[5,9],[3,11.5],12,'花茶焖煮')
}
function pastureMeter(action,name,relaxed){
 if(action==='heat'){
  if(name==='花茶')return {...teaHeat,limits:[relaxed?68:72,96],seconds:relaxed?9.2:6,spill:'水太烫，花茶发苦了'}
  return {...coffeeHeat,limits:[relaxed?76:80,99],seconds:relaxed?10:6.5,spill:'水烧开，扑锅了'}
 }
 const m=pastureMeters[action]
 if(!m)return
 if(action==='extract')return {...m,seconds:relaxed?m.seconds/.75:m.seconds,limits:[relaxed?12:15,36]}
 if(relaxed&&(action==='steam'||action==='art'))return {...m,seconds:m.seconds/.7}
 if(action==='infuse')return {...m,linear:true,seconds:relaxed?12/.7:12,limits:relaxed?[3,Infinity]:m.limits,spill:'焖得太久，花茶发苦了'}
 if(action==='serve'&&relaxed)return {...m,seconds:m.seconds/.6,taper:96}
 return {...m,seconds:relaxed?m.seconds/.8:m.seconds}
}
export function instrument(action,name,s={},data={}){
 const relaxed=!!data.relaxed
 const pasture=(data.chapter??0)===0&&['手冲咖啡','花茶','果汁','牧场热牛奶','云顶奶盖咖啡',pastureLatte].includes(name)
 let m=action==='heat'?(book[name].kind==='tea'?teaHeat:coffeeHeat):measurements[action]
 if(pasture)m=pastureMeter(action,name,relaxed)
 if(!m)return
 if(!pasture&&action==='load'&&s.mods?.includes('浓一点')){
  m={...m,max:50,sweet:[30,34],good:[26,38],relaxed:[28,36],limits:[0,50]}
 }
 let seconds=m.seconds
 if(!pasture&&relaxed)seconds/=action==='heat'?.65:action==='serve'?.6:action==='soda'?.5:.85
 if(action==='press'&&data.upgrades?.tea>=2)seconds=pasture?seconds/1.22:seconds*.78
 if(data.upgrades?.scale&&['load','serve','brew','milk'].includes(action))seconds*=1.2
 let sweet=relaxed?m.relaxed:m.sweet
 const boosted=pasture&&action==='extract'&&data.upgrades?.coffee>=3&&s.tampPerfect
 if(boosted)sweet=[sweet[0]-2,sweet[1]+2]
 return {...m,sweet,seconds,resumable:pasture&&action!=='extract',boosted:!!boosted}
}
export const level=(m,p)=>m.linear?Math.floor(p*m.max*10+1e-8)/10:m.min+Math.round(p*(m.max-m.min))
export const fraction=(m,v)=>(v-m.min)/(m.max-m.min)
// The sweet band slows the needle, especially near boiling, so even a low-FPS
// laptop has a few readable frames to react. The printed temperatures stay true.
export function progressAt(m,t){
 if(m.linear)return Math.min(1,t/m.seconds)
 const start=Math.max(0,fraction(m,m.sweet[0])-0.05)
 const before=start*.79
 let u=t/m.seconds
 if(m.taper){
  const threshold=elapsedAt(m,fraction(m,m.taper))/m.seconds
  if(u>threshold)u=threshold+(u-threshold)/2
 }
 return u<before?u/.79:Math.min(1,start+(1-start)*(u-before)/(1-before))
}
export function elapsedAt(m,progress){
 if(m.linear)return progress*m.seconds
 const start=Math.max(0,fraction(m,m.sweet[0])-0.05)
 if(m.taper)progress+=Math.max(0,progress-fraction(m,m.taper))
 return m.seconds*(progress<start?progress*.79:start*.79+(progress-start)/(1-start)*(1-start*.79))
}
export const grades={S:'完美特调',A:'顺口手作',B:'小小失手'}
export function judge(m,v){
 const [lo,hi]=m.limits
 if(v<lo&&m.resumable){
  const resume=m.unit==='°C'?'点火继续加热':m.linear?'继续焖一会儿':'按住继续'
  return {grade:'more',reason:m.label+'还差一点，'+resume+'。'}
 }
 if(v<lo||v>hi){
  if(v<lo&&m.label==='浓缩萃取')return {grade:'X',reason:'萃取过短，咖啡偏酸（'+v+'秒）'}
  const why=v<lo?'不足':m.unit==='°C'?'过热':m.unit==='秒'?'过萃':'溢出'
  return {grade:'X',reason:(m.spill||m.label+why)+'（'+v+m.unit+'）'}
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
 warm:['温奶','小锅加热，壶边冒出细泡时关火','toggle'],
 sieve:['滤花','提起滤网，沥尽茶汤','tap'],
 whip:['打发奶油','轻搅至奶油刚能挂住匙背','tap'],
 cap:['铺奶盖','沿杯背慢慢铺开','tap'],
 load:['称豆','按住舀豆，克数到了绿区就松手','hold'],
 grind:['磨豆','按住磨豆机，研磨度到了绿区就松手','hold'],
 filter:['装粉','点一下滤杯，把咖啡粉倒入滤纸','tap'],
 water:['接水','点一下水龙头，接一壶清水','tap'],
 heat:['烧水','点火后自动升温，到了绿区再点一下提壶离火','toggle'],
 bloom:['闷蒸','先湿润粉层，等三秒让它慢慢鼓起来','wait'],
 brew:['手冲','按住细嘴壶注水，水量到了绿区就松手','hold'],
 flowers:['拣花','点一下花碗，把干花投入玻璃壶','tap'],
 lavender:['添香','铺上一小撮薰衣草','down'],
 cinnamon:['肉桂','放入一截香甜的肉桂','down'],
 roast:['焙麦','轻摇麦粒，焙至香味刚好透出来','right'],
 infuse:['焖煮','注水后看秒数，到了绿区再点一下停止焖煮','toggle'],
 slice:['切果','点一下砧板，把鲜果切开','tap'],
 press:['压汁','按住压汁器，果汁到了绿区就松手','hold'],
 strain:['滤籽','点一下滤篮，滤去果籽','tap'],
 ice:['加冰','数好冰块，轻轻放进果汁','down'],
 syrup:['糖浆','沿壶壁注入海盐糖浆','down'],
 soda:['气泡','先斜握瓶身再缓缓倒入，留心泡沫高度','down'],
 layer:['分层','贴着冰块缓缓淋入浓缩','down'],
 chill:['冷浸','冰镇果汁与鲜花，让香气充分融合','wait'],
 tamp:['压粉','垂直下压粉锤，到达绿区就松手','down'],
 extract:['萃取','等浓缩变成金褐色，在黄金秒数关阀','down'],
 milk:['加奶','把奶注入拉花缸至半满','down'],
 steam:['奶泡','让蒸汽杆先浅后深，看到细泡就停','down'],
 art:['拉花','按住注入奶泡，到了绿区就松手','hold'],
 cocoa:['可可','按压两泵可可酱','down'],
 nuts:['松子','撒上一撮刚烤好的松子碎','down'],
 serve:['装杯','按住倒入杯中，杯壁水位到了绿区就松手','hold']
}
