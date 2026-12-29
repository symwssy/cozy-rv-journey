import {friends,memory,offer,recollect} from './friends.js'
import {late,adopt,labour,useMilk} from './daily.js'
import {areas,locals,identity,locationOf,meet,pantry,colors,milkStep,unlocked} from './pasture.js'
import {learnRecipe} from './recipes.js'
import {order,handIn,accounts,trades,collectGift} from './pastureIncome.js'
import {fareNote} from './pasture.js'

const clues=['湖畔长椅脚边，石头上有雪线。','桥头石缝里露出一点铜色。','高山草甸的小路旁，有一朵格桑花。','在高山草甸收一段过坡的声音。','到羊毛工坊翻翻纹样册。','晴天清晨在石桥上朝北拍雪峰，或去观景台盖章。']
const words=['贴着雪，白的就看不清了。你也来看看？','只留栗色的，黑焦豆挑出来。','07 号愿意跟人走。我给你扶桶。','奶油浮上来，才好分层。','湿毛留在这儿，我替你看着。','伸出手背，等它先过来闻。']
const bells=[278,443,687]
export function bellLife(ctx){
 const {data:d,menu,save,event,audio,toast,walk,collect,capture,home,shop,updateHome,away}=ctx
 const r=accounts(d),s=d.supplies,w=r.work,b=r.stories
 let site
 const jobs=r.jobs
 const social=friends(ctx)
 function pay(kind){
  const ticket=order(d,kind)
  if(!ticket)return toast('这笔已交接，或材料还没准备好。')
  const {name,amount,source}=ticket
  const label=source===2||source===3?'交出 1 份':'完成 1 轮'
  menu(name,label+' · 实收 '+amount+' 旅币。确认后结算。',[
   ['确认交接',()=>{
    if(!handIn(d,ticket))return back()
    labour(d)
    event('第 '+r.serial+' 笔 · '+name+' +'+amount)
    menu('收据 · '+name,'实收 +'+amount+' 旅币\n'+fareNote(d),[['继续',back]])
   }],['再想想',back]
  ])
 }
 function care(kind){
  if(jobs[kind]==='ready')return pay(kind)
  const cow=kind==='cow'
  const resident=cow?2:5
  const part=Number(jobs[kind])||0
  const step=()=>{
   sound()
   if(part<2){jobs[kind]=part+1;return care(kind)}
   jobs[kind]='ready'
   memory(d,resident,trades[kind][2])
   if(!cow&&r.people[0])memory(d,0,'一起收羊')
   pay(kind)
  }
  const n=cow?[7,3,5][part]:[4,3,2][part]
  const choices=[n,n+1,n-1].sort((a,b)=>(a*7+part)%5-(b*7+part)%5).map(k=>[
   cow?'引到 0'+k+' 栏':k+' 只',()=>k===n?step():(toast('再看一眼，慢慢来。'),care(kind))
  ])
  menu(trades[kind][2]+' · '+(part+1)+' / 3',(cow?'卓叔扶着栏门，认一认耳标 0'+n+'。':'跟洛桑清点这一队。\n'+'🐑 '.repeat(n))+'\n完成三组 · 现金 18 旅币，可重复。',choices)
 }
 function commission(kind){
  if(jobs[kind]==='ready')return pay(kind)
  if(kind==='can'){
   jobs.can='carrying'
   return menu('绫姨 · 空奶罐','送到乳品工坊，再当面回话。现金 16 旅币。',[['提上奶罐去工坊',()=>walk(11)]])
  }
  if(jobs.rack==='move'){
   memory(d,4,'挪晾架');jobs.rack='ready';b.rack=true;event('青禾把蓝线挂在了架上')
   return menu('廊下的羊毛','雨水再也淋不到了。',[['当面交给青禾',()=>pay('rack')]])
  }
  jobs.rack='move'
  menu('青禾 · 一团没干的毛','帮我把晾架挪进廊下吧。现金 16 旅币。',[['把晾架搬进廊下',()=>commission('rack')]])
 }
 function delivery(list,keys){
  for(const k of keys){
   const ticket=order(d,k)
   if(ticket)list.push(['交售'+ticket.name+' × 1 · '+ticket.amount,()=>pay(k)])
  }
 }
 const back=()=>interact(site)
 const sound=()=>audio.playSfx('clack')
 function done(note,fn=back){
  event(note);audio.playSfx('chime')
  menu(note,pantry(d)+'\n羊毛 '+s.wool+' · 自纺线 '+s.spun+' · 借线 '+s.yarn+' · 普通织带 '+s.plain,[['继续',fn],['回到房车',home]])
 }
 function gift(i){
  const key=identity(i)
  const spare=[...new Set(d.gifts)]
  function give(g,displayed){
   if(!d.gifts.includes(g))return
   if(displayed){d.slots[d.slots.indexOf(g)]=null;updateHome()}
   r.giftSources?.[g]?.shift()
   d.gifts.splice(d.gifts.indexOf(g),1)
   meet(d,i).gifts.push(g)
   d.friendship[key]=(d.friendship[key]||0)+1
   memory(d,i,'收到'+g)
   event('送给'+locals[i][0]+'一份'+g)
   menu(locals[i][0],['我把糖纸织进下一条带子。','给青禾也留一半吧。','巡栏路上正好垫肚子。','这奶香，我能尝出是哪一罐。','糖纸的颜色适合染线。','等犬睡着再拆，免得它馋。'][i],[['接着聊',()=>talk(i)]])
  }
  menu('送给'+locals[i][0],spare.length?'挑一份随身的小礼物。':'下次带上客人回赠的糖果吧。',spare.map(g=>{
   const displayed=d.slots.includes(g)&&d.gifts.filter(item=>item===g).length===1
   return [g+(displayed?' · 已陈列':''),()=>displayed?menu('从展柜撤下？','赠出后同步撤下，手账素材仍保留。',[['确认赠出',()=>give(g,true)],['取消',()=>gift(i)]]):give(g,false)]
  }))
 }
 function talk(i){
  if(away().includes(i))return toast('去房车窗边了')
  const name=locals[i][0],memory=meet(d,i),greeting=recollect(d,i)
  if(!memory.events.includes('初次谈话'))memory.events.push('初次谈话')
  memory.talks++
  let line=words[i]
  const choices=[]
  if(!i){
   if(learnRecipe(d,'花茶'))line+=' 教你一杯舒缓花茶，干花在街上买。'
   if(r.handmade&&r.threads)line='我记得你的配色，'+r.threads.join('和')+'。'
   if(!r.heard)choices.push(['去桥上听两种铃声',()=>walk(4)])
   else choices.push(['第一声牧铃',mainStory])
  }
  if(i===1){
   learnRecipe(d,'牧场鲜奶拿铁')
   if(memory.talks>1&&!memory.reserve){memory.reserve=true;s.beans++;line='上次的豆子喝完了吗？这袋深烘留给你，加奶正好。'}
   choices.push(['打听风物',hint])
   if(!late(d)||['carrying','ready'].includes(jobs.can))choices.push(['送回空奶罐 · 16 旅币',()=>commission('can')])
   if(d.weather==='rain')line+=' 青禾是我外甥女，伞给她搁门边了。'
  }
  if(i===2&&w.milk)line='这回自己认耳标吧。小牛跟在妈妈后头，给它俩多放点草。'
  if(i===3){
   learnRecipe(d,'云顶奶盖咖啡')
   line=(b.bottle?'空瓶收到啦。':'')+'奶油浮起时撇出来，打发后沿杯背铺在咖啡上。奶盖配方收好了。'
   if(!b.bottle&&!r.bottle)choices.push(['最后一个空瓶 · 查奶罐编号',()=>{r.bottle=1;done('07 号奶罐 · 去广场住宅找空瓶')}])
  }
  if(i===4&&(!late(d)||['ready','move'].includes(jobs.rack)))choices.push(['晾架委托 · 16 旅币',()=>commission('rack')])
  if((i===2||i===5)&&(!late(d)||[1,2,'ready'].includes(jobs[i===2?'cow':'sheep'])))choices.push(['一起照料 · 18 旅币',()=>care(i===2?'cow':'sheep')])
  if(memory.talks>1)line+=' '+memory.relation+' '+memory.avoid+'。'
  if(i===4&&r.dryAt!=null)line='你的那束还在架上。再晾 '+Math.ceil(r.dryAt-r.seconds)+' 秒就好。'
  if(i===5&&r.calm)line='上次你让它闻过手背。这回先吹声口哨吧。'
  if(offer(d,i))choices.unshift(['再约 · '+offer(d,i),()=>social.visit(i,back)])
  if(i===5&&memory.shared)choices.push(['吹短哨',()=>{audio.pastureBell(935);r.whistleAt=r.seconds}])
  if(!i&&r.heard&&!memory.events.includes('看羊过桥'))choices.push(['陪她看羊过桥',()=>{memory.events.push('看羊过桥');done('和朵央一起看羊过桥')}])
  if(!i&&d.maker==='host'&&r.pattern)line='那天咱们挑的线，远远就能认出来。'
  choices.push(['送礼物',()=>gift(i)],['回到这里',back])
  event('和'+name+'交谈')
  menu(name,(greeting?greeting+'\n':'')+line,choices)
 }
 function hint(){
  const ids=clues.map((_,i)=>i).filter(i=>!d.found[i])
  if(!ids.length)return done('六件风物都已收好')
  const i=ids[0]
  menu('绫姨 · 风物线索',d.hint===i+1?clues[i]:'先去'+areas[[0,4,7,7,6,8][i]][0]+'走走。',[
   ['再说细一点',()=>{d.hint=i+1;hint()}],['带路',()=>walk([0,4,7,7,6,8][i])]
  ])
 }
 function beans(){
  menu('绫姨的分豆袋','把焦豆拣出来，留下烘得均匀的豆子。免费劳动 · 豆 +3',[
   ['装袋 · 栗色豆',()=>{s.beans+=3;if(r.people[1])memory(d,1,'一起分豆');done('分好咖啡豆 · 豆 +3')}],
   ['装袋 · 黑焦豆',()=>{toast('这些发苦，再挑一次。');beans()}]
  ])
 }
 function store(){
  const goods=[['beans','豆',5],['milk','鲜奶',6],['flowers','干花',4],['toast','吐司',3],['egg','鸡蛋',4]]
  menu('牧场街 · 杂货铺',d.coins+' 旅币\n'+pantry(d),[['帮忙分豆 · 免费 +3',beans],...goods.map(([k,name,price])=>[name+' +1 · '+price+' 旅币',()=>{
   if(d.coins>=price){d.coins-=price;s[k]++;if(r.people[1])memory(d,1,'在店里采购');sound()}
   else toast('旅币不足，可以先帮忙分豆。')
   store()
  }]),['改装铺',shop],['寄信桌',()=>{
   menu('写给下一位旅人','写一句想留下的话。',[['寄出',()=>{d.posted=document.getElementById('post-note').value.trim()||true;done('在牧场街寄出明信片')}]],el=>{
    const note=document.createElement('textarea');note.id='post-note';note.maxLength=120;el.append(note)
   })
  }]])
 }
 function feed(){
  menu('07 · 放草','奶牛正看着你，牛犊在妈妈身后。把新草放在身前，等它低头。',[['放下新草',()=>{
   r.fedCow=true;r.cowAtBarn=site===10
   menu('07 · 草香','等它慢慢靠近。',[],el=>{
    const bar=document.createElement('progress');el.append(bar)
    const begin=performance.now()
    function wait(t){
     if(!el.open||!bar.isConnected)return
     bar.value=(t-begin)/1600
     if(bar.value<1)return requestAnimationFrame(wait)
     r.readyCow=true;save()
     menu('07 号低下头来','去红顶挤奶棚洗手，卓叔备好了奶桶。',[[site===10?'开始挤奶':'沿石路去挤奶棚',()=>site===10?milk():walk(10)]])
    }
    requestAnimationFrame(wait)
   })
  }]])
 }
 function milk(){
  if(!r.readyCow)return menu('卓叔的早晚班','先放草，等 07 号低头。棚边也留有一份新草。',[['棚下放草',feed],['去草场认耳标',()=>walk(9)]])
  r.cowAtBarn=true
  if(!r.washed)return menu('棚下 · 一桶奶 → 鲜奶 2 瓶','清水洗手，轻拍牛背，再把奶桶对准。',[['洗手 · 轻拍安抚',()=>{r.washed=true;milk()}]])
  if(r.presses==null)return menu('奶桶放在哪里？','让 07 号安心站着。',[['前蹄旁',milk],['后腹下方',()=>{r.presses=0;milk()}]])
  if(r.presses>=6)return menu('液流慢下来','松开手，把奶装进干净的瓶子里。',[['封瓶 · 鲜奶 +2',()=>{
   labour(d);if(r.people[2])memory(d,2,'挤奶');w.milk=true;s.milk+=2;r.cowAtBarn=r.fedCow=r.readyCow=r.washed=false;delete r.presses
   event('奶瓶签 · 07 号的鲜奶');done('在挤奶棚封好两瓶鲜奶')
  }]])
  const press=i=>{
   if(milkStep(r,i))audio.playSfx('pour')
   else toast('停流了，换另一只手轻压。')
   milk()
  }
  menu('交替轻压 · '+r.presses+' / 6','下一次用'+(r.presses%2?'右':'左')+'手。节奏乱了歇一会儿就好。',[['左手轻压',()=>press(0)],['右手轻压',()=>press(1)]])
 }
 function wheel(title,key,finish){
  r[key]??=0
  menu(title,'顺时针拨动轮缘，转满一圈。中途可以回来接着做。',[],el=>{
   const row=document.createElement('div');row.className='pasture-controls';el.append(row)
   const spin=document.createElement('button');spin.className='wheel';spin.textContent='☸';row.append(spin)
   const count=document.createElement('span');row.append(count)
   function show(){spin.style.transform='rotate('+r[key]*60+'deg)';count.textContent=r[key]+' / 6 · 点按转动'}
   spin.onclick=()=>{
    sound();r[key]++;show()
    if(r[key]===6){delete r[key];finish()}
    save()
   }
   show()
  })
 }
 function dairy(){
  const choices=[]
  delivery(choices,['cream','butter'])
  if(jobs.can==='carrying')choices.push(['放下绫姨的空奶罐',()=>{jobs.can='ready';memory(d,1,'送回空奶罐');done('空奶罐交到了 · 回绫姨身边领报酬')}])
  if(s.milk)choices.push(['鲜奶 1 → 奶油 1',()=>wheel('分离器 · 看奶油浮起来','separator',()=>{
   useMilk(d);if(r.people[3])memory(d,3,'分离奶油');s.cream++;w.cream=true;learnRecipe(d,'云顶奶盖咖啡');done('分离出一份奶油 · 学会云顶奶盖咖啡',dairy)
  })])
  if(s.cream)choices.push(['奶油 1 → 黄油 1',()=>wheel('搅打黄油','churn',()=>{s.cream--;s.butter++;done('打出一块黄油',dairy)})],['留给奶盖 · 回车',home])
  if(r.bottle===2)choices.push(['归还 07 号瓶',()=>{b.bottle=true;r.bottle=3;done('最后一个空瓶 · 收到可摆放的老奶瓶')}])
  choices.push(['去挤奶棚',()=>walk(10)])
  menu('乳品工坊',pantry(d),choices)
 }
 function shear(){
  if(!r.marked)return menu('剪毛期 · 看背上的标记','只剪带有砖红记号的成年羊。',[['没有记号的小羊',shear],['背上有红记号的羊',()=>{r.marked=true;shear()}]])
  if(!r.sniff)return menu('让羊闻一闻','剪具先放下，手背靠近它的鼻尖。',[['伸手等候',()=>{r.sniff=r.calm=true;shear()}]])
  r.cut??=0
  menu('顺着毛流 · 取一束毛','沿箭头向右划动剪具，也可以逐段轻点。偏离时自动抬剪。',[],el=>{
   const row=document.createElement('div');row.className='pasture-controls';el.append(row)
   const touch=i=>{
    if(i!==r.cut)return
    sound();row.children[i].classList.add('done');row.children[i].textContent='✓'
    if(++r.cut===6){
     r.cut=0;r.raw=(r.raw||0)+1;r.marked=r.sniff=false;w.shear=true;labour(d);if(r.people[5])memory(d,5,'安抚羊群')
     done('剪下一束羊毛 · 去西北工坊洗晾')
    }
    save()
   }
   for(let i=0;i<6;i++){
    const button=document.createElement('button');row.append(button)
    button.className='flock'+(i<r.cut?' done':'');button.textContent=i<r.cut?'✓':'➜'
    button.onpointerenter=e=>{if(e.buttons)touch(i)}
    button.onpointerdown=button.onclick=()=>touch(i)
   }
  })
 }
 function wool(){
  const choices=[]
  delivery(choices,['spun','plain'])
  if(s.spun)choices.push(['自纺毛线 1 → 普通织带 1',()=>wheel('穿梭 · 普通织带','loom',()=>{
   s.spun--;s.plain++;done('另织好一条普通织带',wool)
  })])
  if(r.raw&&!r.wet)choices.push(['羊毛 1 → 洗去草屑',()=>{r.raw--;r.wet=true;wool()}])
  if(r.wet&&r.dryAt==null)choices.push(['摊开晾毛 · 30 秒',()=>{r.wet=false;r.dryAt=r.seconds+30;wool()}])
  if(s.wool)choices.push(['干毛 1 → 毛线 1',()=>wheel('转纺轮','spin',()=>{s.wool--;s.spun++;if(r.people[4])memory(d,4,'纺线');w.spin=true;done('纺好一束毛线',wool)})])
  if(!r.borrowed)choices.push(['先借青禾的线',()=>{r.borrowed=true;s.yarn++;wool()}])
  if(s.yarn||s.spun)choices.push(['选两色试织 · 毛线 1',()=>weave()])
  if(!b.rack&&!late(d)||['ready','move'].includes(jobs.rack))choices.push(['一团没干的毛 · 青禾委托 16 旅币',()=>commission('rack')])
  else if(d.weather==='clear'&&r.dryAt!=null)choices.push(['帮忙翻毛',()=>{r.dryAt=Math.max(r.seconds,r.dryAt-10);wool()}])
  choices.push(['去绵羊栏',()=>walk(5)])
  menu('青禾的晾架','原毛 '+(r.raw||0)+' · 干毛 '+s.wool+' · 自纺线 '+s.spun+' · 借线 '+s.yarn+' · 普通织带 '+s.plain+(r.dryAt!=null?'\n还要晾 '+Math.ceil(r.dryAt-r.seconds)+' 秒。可以先去别处。':''),choices)
 }
 function weave(pick=[],delegate=false){
  if(delegate&&r.weave!=null){r.weave=null;delete r.pending}
  if(!delegate&&!s.yarn&&!s.spun)return wool()
  if(r.weave==null&&pick.length<2)return menu('对着远坡比色 · '+(pick.join(' / ')||'第一根线'),'选两种不同的颜色。',Object.keys(colors).filter(c=>!pick.includes(c)).map(c=>[c,()=>weave([...pick,c],delegate)]))
  if(r.weave==null){r.pending=pick;r.weave=0}
  function finish(hand){
   if(hand){if(s.yarn)s.yarn--;else s.spun--;r.handmade=true;r.threads=r.pending}
   if(r.people[0])memory(d,0,'挑线比色')
   d.colors=r.pending.map(k=>colors[k]);r.pattern=r.pending.join(' × ')
   d.made='手编织带';d.maker=hand?'player':'host';r.ribbon=true
   delete r.weave;delete r.pending
   event((hand?'在朵央的摊上亲手做了':'请朵央代做了')+'手编织带 · '+r.pattern)
   menu('织纹拓印 · '+r.pattern,hand?'最后一针收紧了。':'朵央替你织好了这条带子。',[
    ...(r.mainStarted&&!r.ending?[['交给朵央',()=>ending('give')]]:[]),
    ['挂在车里',()=>{if(r.mainStarted&&!r.ending)ending('keep');else hang()}]
   ])
  }
  if(delegate)return finish(false)
  const cross=n=>{if(r.weave%2===n){sound();r.weave++}else toast('换一根线穿过去。');r.weave===4?finish(true):weave()}
  menu('上下交织 · '+r.weave+' / 4','下一针穿入'+r.pending[r.weave%2]+'线。',[[r.pending[0],()=>cross(0)],[r.pending[1],()=>cross(1)],['请朵央收尾',()=>finish(false)]],el=>{
   const strip=document.createElement('div');strip.style.cssText='height:38px;border-radius:6px;background:repeating-linear-gradient(45deg,'+colors[r.pending[0]]+' 0 9px,'+colors[r.pending[1]]+' 9px 18px)'
   el.append(strip)
  })
 }
 function hang(){if(!d.goods.includes(2))d.goods.push(2);updateHome();done('把织带挂在了车里')}
 function ending(choice){
  r.ending=choice;r.ribbonDay=d.day;r.givenColors=[...(d.colors||[])];r.ribbon=false
  if(choice==='keep')return hang()
  d.goods=d.goods.filter(k=>k!==2);updateHome()
  done('把'+(r.pattern||'新')+'织带交给朵央 · 明天再看领头羊')
 }
 function mainStory(){
  r.mainStarted=true;memory(d,0,'听完第一声牧铃').story=true
  const choices=[['陪她走一段 · 去羊栏',()=>{r.accompany=true;walk(5)}]]
  if(r.ribbon)choices.push(['把织带交给朵央',()=>ending('give')],['留作纪念',()=>ending('keep')])
  choices.push(['去工坊亲手织带',()=>walk(6)],['请她代做一条',()=>weave([],true)])
  menu('第一声牧铃',r.ending?'朵央收好线筐。明天远远看着，你也能认出它。':'朵央把两段线举向雪坡。“白的就看不清了。去年冬天我弄丢了领头羊，它都回栏了，我还躲在坡后不敢进门。”\n她收完最后一针。“换一条远远就能看清的吧。”',r.ending?[]:choices)
 }
 function listen(){
  audio.pastureBell(268);setTimeout(()=>audio.pastureBell(618),650)
  r.heard=true;event('在石桥听见两种牧铃')
  const i=locationOf(d,0)
  menu('第一声牧铃','低的一声从溪对岸传来，高的一声却在坡上。桥边挂着一点羊毛。',[[i===site?'问问朵央':'去'+areas[i][0]+'找朵央',()=>i===site?talk(0):walk(i)]])
 }
 function clock(){
  menu('夜里的报时钟','等最后一道余音落下。',[],el=>{
   const note=document.createElement('p');el.append(note)
   let count=0
   function strike(){
    if(!note.isConnected||!el.open)return
    if(count===4){r.special.clock=true;done('在夜间广场听完了整点钟声');return}
    audio.pastureBell(233);note.textContent='◯ '.repeat(++count);setTimeout(strike,1050)
   }
   setTimeout(strike,100)
  })
 }
 function mountain(){
  const v=r.village
  const who=['老牧羊人','织毯婆婆','放牛少年']
  const choices=who.map((name,i)=>[name,()=>{
   v[i]=(v[i]||0)+1
   if(!i)return tune()
   menu(name,(v[i]>1?'你又来了。':'')+(i===1?'长毛羊的毛，挡得住山风。':'牦牛走得慢，选枚沉一点的铃吧。'),[['回去听铃',tune]])
  }])
  menu('雾铃村','雾贴着石墙流过去。三只旧铃摆在一头小牦牛身旁。',choices.concat([['走回草甸',()=>walk(7)]]))
 }
 function tune(){
  const v=r.village
  v.heard??={}
  const choices=bells.map((hz,i)=>[['低 · ◯','中 · ◎','高 · ◉'][i],()=>{audio.pastureBell(hz);v.heard[i]=true;v.choice=i;tune()}])
  if(Object.keys(v.heard).length===3&&!v.reward)choices.push(['轻敲第 '+(v.choice+1)+' 只铃舌',()=>{
   audio.pastureBell(bells[v.choice]);menu('试戴','皮带留两指宽。',[['调节皮带，松开手',()=>{
    v.walk=r.seconds;v.reward=true;v.recording=v.choice;event('录下雾铃村的牦牛铃');done('收到旧铜铃挂件和铃声采样',mountain)
   }]])
  }])
  menu('听三只旧铃',v.reward?'山雾里还留着它的脚步声。':'听过三枚，最后点选喜欢的一枚。已听 '+Object.keys(v.heard).length+' / 3',choices)
 }
 function interact(i){
  site=i
  if(!late(d)&&(i===14||i===[0,3,8][r.park])&&r.cowDay===d.day-1&&r.giftDay!==d.day){
   return menu('门口的小纸条','“昨天多亏你了。——卓叔”',[['收下鲜奶',()=>{if(collectGift(d))event('卓叔回赠一瓶鲜奶');back()}],['过会儿再拿',home]])
  }
  if(i===14)return home()
  if(i>=12)return unlocked(d)&&mountain()
  const choices=[]
  let line=''
  const add=(title,fn)=>choices.push([title,fn])
  const find=k=>{if(!d.found[k])add('？ · '+['摸摸石头','检查石缝','看看路边','录下铃声','翻纹样册','盖一枚印章'][k],()=>collect(k,areas[i][0]))}
  if(i===0){add('在长椅坐下',ctx.sit);find(0);add('回车整理',home)}
  if(i===1){
   line='牧羊犬会先过石桥。雨天羊群改走低处的棚道。'
   add(d.period===3?'敲值班窗 · 免费分豆':'绫姨的分豆袋',beans)
   if(!b.lamb)add('听铃回家 · 接过口哨',()=>{r.whistle=true;audio.pastureBell(935);walk(4)})
   if(!late(d)&&!d.cat&&(b.cat==='stay'||r.afterRain||d.weather==='rain'))add('站棚下的小客人 · 喂橘猫',()=>{
    const leave=['托洛桑照看',()=>{b.cat='stay';done('把小猫托给洛桑照看')}]
    const adoptCat=['确认领养',()=>{if(!adopt(d,'orange','橘子'))return back();b.cat='ride';updateHome();done('收养了橘猫')}]
    menu('橘猫舔干净了碗底','已领养 '+d.pets.length+' / 2。沿途还有机会认识其他伙伴。可以先留在镇上，日后再决定。',[
     ...(d.pets.length<2?[['邀请上车',()=>menu('领养橘猫？','已用 '+d.pets.length+' / 2。留在房车也占一个名额。',[adoptCat,leave])]]:[]),leave,['摸摸猫',()=>{audio.playSfx('purr');b.cat='stay'}]])
   })
  }
  if(i===2){add('杂货铺 · 分豆与采购',store);add('改装铺',shop)}
  if(i===3){
   line='奶车会在这里交接。07 号住户就在钟楼西边。'
   if(d.period===3)add('听整点钟声',clock)
   if(r.bottle===1)add('敲开 07 号的门',()=>{r.bottle=2;done('取到最后一个空瓶 · 送去乳品工坊')})
   add('看换班告示',()=>menu('下一班 · '+['午后','黄昏','夜晚','清晨'][d.period],locals.map(([n],k)=>n+'　'+areas[locationOf({...d,period:(d.period+1)%4},k)][0]).join('\n')+'\n下雨时卓叔回挤奶棚，青禾在廊下。'))
  }
  if(i===4){
   add('听桥上的两种铃声',listen);find(1);add('对着雪峰取景',capture)
   if(r.whistle&&!b.lamb)add('沿着蹄印吹口哨',()=>menu('躲雨的小羊','犬停在一旁。正面靠近，小羊会往后退。',[['从侧面慢慢引回',()=>{b.lamb=true;r.lambDay=d.day;done('听铃回家 · 明天看队尾')}]]))
  }
  if(i===5){add('认羊 · 安抚与剪毛',shear);add('跟到羊毛工坊',()=>walk(6));if(r.accompany&&!r.ending)add('陪朵央看旧带子',mainStory)}
  if(i===6){add('洗晾 · 纺线 · 织带',wool);find(4)}
  if(i===7){find(2);find(3);add('去观景台',()=>walk(8));if(unlocked(d))add('沿北边山路进村',()=>walk(13))}
  if(i===8){line='清晨日照雪峰。下一次放晴 · 明早。傍晚沿西坡看羊群归栏。';if(d.period===0&&d.weather==='clear')find(5);add('拍下山色',capture)}
  if(i===9){add('认耳标 · 放草',feed);add('去红顶挤奶棚',()=>walk(10))}
  if(i===10){add('挤奶 · 免费得两瓶',milk);add('沿路去乳品工坊',()=>walk(11))}
  if(i===11)add('分离奶油 · 打黄油 · 还瓶',dairy)
  locals.forEach(([name],k)=>{
   if(locationOf(d,k)!==site)return
   if(away().includes(k))line+='\n'+name+' · 去车窗了'
   else add('和'+name+'聊聊',()=>talk(k))
  })
  menu(areas[i][0],line||'脚下的石板还留着太阳的暖意。',choices)
 }
 return {interact}
}
