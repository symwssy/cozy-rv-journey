import {available,bedtime,cook,dishes,discoverDish,eat,ingredients,late,spend,stock,tend,timeText} from './daily'
import {places} from './pantryView'
import {friends,offer} from './friends'
import {locals} from './pasture'
export function dailyUI(ctx){
 const {data:d,state:s,menu,save,audio,posture,toast,updateHome,shelf,view,home}=ctx
 const inside=()=>s.scene==='rv'&&d.station&&!s.isDriving
 const social=friends(ctx)
 function wash(){
  if(!spend(d,5))return toast('洗漱需要 5 格水，泊位可免费接水。')
  d.daily.clean=100;audio.playSfx('pour')
 }
 const closer=()=>{if(!inside())home();posture('sleep',true)}
 function panel(){
  const a=d.daily
  const choices=[['共享库存',inventory],['旅途伙伴 · '+d.pets.length+'/2',pets],['旅途信箱',()=>social.mail(panel)]]
  if(inside()){
   choices.unshift(['车内灶台',kitchen],['餐盒',boxes],['洗漱 · 水 5',()=>{wash();panel()}],['免费接水充电',()=>{a.power=a.water=100;panel()}],['卧铺休息',closer])
   const i=d.ranch.invite
   if(i!=null&&offer(d,i))choices.unshift([locals[i][0]+'在敲窗',()=>social.invitation(i,panel)])
  }else choices.push(['返回房车',home])
  const value=n=>Math.floor(n)+'%'
  menu('房车日常 · '+timeText(d),'第 '+d.day+' 天　饱腹 '+value(a.food)+'　精力 '+value(a.energy)+'　清洁 '+value(a.clean)+
  '\n清水 '+value(a.water)+'　生活电池 '+value(a.power)+'　夜灯独立供电'+(a.clean<80?'\n袖口沾着些碎草。':'')+
  (late(d)?'\n午夜已过，暂不接新单。':'')+'\n20 点起可以过夜，凌晨 1 点收尾。',choices)
 }
 function inventory(){
  menu('共享库存','随身与车内共用，架面摆不下的物品也会收好。',places.map((name,i)=>[name+' · '+stock(d,i).reduce((n,row)=>n+row.n,0),()=>open(i)]).concat([['返回日常',panel]]))
 }
 function open(i){
  const rows=stock(d,i)
  const list=[['全部库存',inventory]]
  if(inside()&&i===0)list.unshift(['打开餐盒',boxes],['车内灶台',kitchen])
  if(inside()&&i===3)list.unshift(['布置车厢',shelf.display])
  menu(places[i],rows.map(r=>r.name+' × '+r.n+'　· '+r.source).join('\n')||'这里还空着。',list,el=>{
   if(!inside()||i===3)return
   el.dataset.keepsake='store'+i
   view.show(i,rows);posture('store'+i,true)
  })
 }
 function boxes(){
  const choices=Object.entries(d.daily.boxes).filter(([,n])=>n>0).map(([id,n])=>['吃掉 '+dishes[id][0]+' × '+n,()=>{eat(d,id);boxes()}])
  menu('餐盒','饱腹 '+Math.floor(d.daily.food)+'%'+(!choices.length?'　还没备餐。':''),[...choices,['回到厨房',kitchen]])
 }
 const recipe=id=>dishes[id][1].map(k=>ingredients[k][0]+' 1 / 有 '+d.supplies[k]+(!d.supplies[k]?' · 去'+ingredients[k][1]:'')).join('\n')
 function kitchen(all=false){
  if(!inside()||bedtime(d))return toast('驻车后在白天或晚间开火。')
  const ids=d.daily.known.filter(k=>all||available(d,k))
  const choices=ids.map(id=>[dishes[id][0],()=>detail(id)])
  menu('车内灶台',all?'已学会的食谱。缺料时可以去牧场街采购。':ids.length?'选一道今天能做的菜。餐盒和饮品共用原料。':'暂时缺料，到牧场街找绫姨补货。',[
   ...choices,['研究新菜',()=>research()], [all?'仅看能做的':'全部食谱',()=>kitchen(!all)],['餐盒',boxes],['打开冰箱',()=>open(0)],['饮品制作',()=>ctx.use('brewBoard')]])
 }
 function research(parts=[]){
  const choices=[]
  if(parts.length<3)for(const k of ['toast','egg','milk','butter','cream','beans','flowers']){
   const n=d.supplies[k]-parts.filter(p=>p===k).length
   if(n>0)choices.push([ingredients[k][0]+' × '+n,()=>research([...parts,k])])
  }
  const id=parts.length>=2&&discoverDish(parts)
  const match=id?d.daily.known.includes(id)?'已学会 · '+dishes[id][0]:'这几样搭在一起，值得试一试。':parts.length>=2?'换一份食材试试，先把材料放回去。':'选择两至三份食材。'
  if(id)choices.unshift([d.daily.known.includes(id)?'打开食谱':'确认组合',()=>detail(id)])
  menu('食谱研究',parts.map(k=>ingredients[k][0]).join(' ＋ ')+'\n'+match+'\n'+Object.entries(dishes).filter(([k])=>!d.daily.known.includes(k)).map(([,v])=>v[2]).join('\n'),[...choices,['重新选材',()=>research()],['回到厨房',kitchen]])
 }
 function detail(id){
  const known=d.daily.known.includes(id),serial=d.daily.cooked||0
  const last=dishes[id][1].includes('milk')&&d.supplies.milk===1
  function prepare(){
   if(!inside()||!cook(d,id,serial))return kitchen()
   save();audio.playSfx('clack')
   const finish=()=>menu(dishes[id][0]+' · 出锅了',known?'趁热吃吧。':'新食谱已记在厨房里。',[['现在吃',()=>{eat(d,id);panel()}],['装入餐盒',boxes]])
   menu('灶上冒着热气','已经留好一份。',[['跳过动画',finish]],el=>{
    const pan=document.createElement('div')
    pan.innerHTML=`<svg viewBox="0 0 200 102" width="200" aria-hidden="true">
     <ellipse cx="93" cy="89" rx="65" ry="6" fill="#62332220"/>
     <g fill="none" stroke="#a68d6f" stroke-linecap="round" stroke-width="4">
      <path d="M72 45 q-8-7 0-14 t0-14"/><path d="M95 41 q8-7 0-14 t0-14"/><path d="M118 45 q-8-7 0-14 t0-14"/>
     </g>
     <path d="M133 61L181 49" stroke="#704735" stroke-width="12" stroke-linecap="round"/>
     <path d="M31 56 Q36 86 66 86 H114 Q143 86 149 56" fill="#2f5653"/>
     <ellipse cx="90" cy="56" rx="59" ry="11" fill="#233c3b" stroke="#cb996a" stroke-width="3"/>
     <ellipse cx="90" cy="56" rx="40" ry="7" fill="#fff1c5"/>
     <ellipse cx="91" cy="54" rx="14" ry="6" fill="#e7a842"/>
    </svg>`
    if(dishes[id][1].includes('toast'))pan.querySelector('svg').lastElementChild.outerHTML='<rect x="61" y="43" width="58" height="18" rx="6" fill="#f2c477" stroke="#aa6337" stroke-width="3"/>'
    el.append(pan)
    pan.querySelectorAll('g path').forEach((p,i)=>p.animate([
     {opacity:0,transform:'translateY(10px)'},{opacity:.85},{opacity:0,transform:'translateY(-11px)'}
    ],{duration:670,iterations:2,delay:i*100}))
    setTimeout(()=>{if(pan.isConnected&&el.open)finish()},1100)
   })
  }
  menu(known?dishes[id][0]:'第一次试做',recipe(id)+(last?'\n会用掉最后一份鲜奶。':''),[...(available(d,id)?[[known?'做一份':'试做',prepare]]:[]),['回到厨房',kitchen]])
 }
 function pets(){
  const list=d.pets.map(p=>[p.name+(p.follow?' · 随行':' · 留车'),()=>care(p)])
  if(d.pets.length===2&&inside())list.push(['陪它们一起玩',()=>{s.playUntil=d.ranch.seconds+9;posture('kittenFloor',true);audio.playSfx('purr')}])
  menu('旅途伙伴 · '+d.pets.length+' / 2','留车休息也占名额。喂食和抚摸不占名额。',[...list,['返回日常',panel]])
 }
 function care(p){
  const action=(key,label)=>[label,()=>{
   tend(d,p,key)
   if(inside()){s.catHappyTimer=3;audio.playSfx('purr')}
   if(key==='pet')toast(p.name+'在你掌心蹭了蹭。')
   care(p)
  }]
  const choices=[action('follow',p.follow?'留在车里':'一起散步')]
  if(inside()||p.follow)choices.push(action('fed','喂食'),action('brushed','梳毛'),action('pet','摸摸它'))
  menu(p.name,[p.fed===d.day?'今天吃过了':'想吃一点东西',p.brushed===d.day?'毛梳好了':'伸了个懒腰',p.follow?'一起逛街':'在车里小憩'].join(' · '),[...choices,['返回伙伴',pets]])
 }
 return {open,panel,kitchen,inventory,pets,wash,closer}
}
