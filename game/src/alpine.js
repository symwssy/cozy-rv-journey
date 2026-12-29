import {advanceTime,restDay,timeText,hour,periodsAt,late,bedtime,tend} from './daily'
import {friends,knock,offer,sendLetters} from './friends'
import {dailyUI} from './dailyUI'
import {pantryView} from './pantryView'
import {locals} from './pasture'
import {windowMemories} from './windowMemories'
import {windowShelf} from './windowShelf'
import {hudAccess} from './firstHud'
import {showMilestone} from './milestone'
import {fieldbook,inscription} from './fieldbook'
import {chapterSummary,uniquePhotos} from './postscript'
import {sources,accounts,collectGift} from './pastureIncome.js'
import {bellMap} from './bellMap'
import {bellLife} from './bellLife'
import {bellWorld} from './bellWorld'
import {fare,fareNote,pantry,areas,parking,zones,zoneOf,unlocked,exploration,dry} from './pasture.js'
import {newLeg,restore,requirements,progress,reward,met,periods,hydrated,quietAvailable,leaveQuietly,routeOpen,quietPass,souvenirs,seals,chapterPage,snapshot,enterChapter,bloomPots} from './progress'
import {catalog,furnishings} from './outfit'
import {walkingMap} from './walkingMap'
import {photoStore} from './photos'
import {tripKey as key,clearTripStorage,isCurrentTrip} from './reset'
import {group} from './studio'
import {crossing} from './crossing'
import {regions,numerals,points,icons} from './regions'
import {displayHome} from './keepsakes'
import {album,journal} from './pages'
import {drinks} from './drinks'
import {stall} from './stall'
import {townLife} from './townLife'
import {hiding} from './life/companion.js'

const $=id=>document.getElementById(id)
const pick=a=>a[Math.floor(Math.random()*a.length)]
const sky={clear:'晴',rain:'雨',snow:'雪',fog:'雾'}
export function drawPool(d){
 const pool=[],ids=[0,1,2,3,4,5]
 const unseen=ids.filter(i=>!d.found[i])
 if(unseen.length)pool.push(pick(unseen.filter(i=>d.miss[i]===Math.max(...unseen.map(j=>d.miss[j])))))
 while(pool.length<3){
  const left=ids.filter(i=>!pool.includes(i)),due=left.filter(i=>d.miss[i]>=2)
  pool.push(pick(due.length?due.filter(i=>d.miss[i]===Math.max(...due.map(j=>d.miss[j]))):left.flatMap(i=>Array(d.found[i]?1:3).fill(i))))
 }
 d.miss=ids.map(i=>pool.includes(i)?0:d.miss[i]+1)
 return pool
}
export function alpine({state:s,features:f,refs,rv,audio,sync,weather,toast,capture,posture,setSound}){
 let saved,resetting=false
 try{saved=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
 const d=restore(saved||{})
 const endpoint=()=>d.chapter?400*d.leg:800
 const region=()=>regions[d.chapter]
 let furnish,story,village,loading,ready=false,focus=-1,near=-1,warning=false,clock=0
 const dialog=document.createElement('dialog');dialog.id='trail';document.body.append(dialog)
 const bar=document.createElement('div');bar.id='stopbar';document.body.append(bar)
 const close=()=>dialog.close()
 function menu(title,desc,choices=[],custom,showClose=true){
  if(resetting)return
  f.closePanel()
  delete dialog.dataset.keepsake
  dialog.replaceChildren()
  function add(tag,t){const o=document.createElement(tag);o.textContent=t;dialog.append(o);return o}
  add('small',d.ending?'慢旅房车    /    故乡':'慢旅房车    /    0'+(d.chapter+1)+'     '+region().town)
  add('h2',title);add('p',desc)
  custom?.(dialog)
  const row=add('div','');row.className='choices'
  for(const [title,fn] of showClose?[...choices,['合上',close]]:choices){
   const b=document.createElement('button');b.textContent=title;b.onclick=()=>{close();fn();save()};row.append(b)
  }
  if(dialog.querySelector('.spread'))row.lastChild.textContent='收起'
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
 }
 function save(){
  if(resetting||!d.started||s.scene==='office')return
  counter?.remember()
  const stars=d.stars[0]
  const notices=progress(d)
  if(notices.length){
   if(!stars&&d.stars[0])showMilestone(notices,quietPass(d))
   else toast(notices.join('　·　'))
   audio.playSfx('chime');updateHome()
  }
  Object.assign(d,{fuel:s.fuel,day:s.day,drive:s.isDriving,out:s.scene==='meadow',weather:s.weather})
  try{if(!isCurrentTrip())return;localStorage.setItem(key,JSON.stringify({...d,photos:d.photos.map(p=>p.id?{id:p.id,run:p.run,chapter:p.chapter??0,place:p.place}:p)}))}catch{toast('本机储存空间不足，暂时无法存档。')}
 }
 window.addEventListener('pagehide',save)
 // A different tab can also start a fresh journey using the reset URL.
 window.addEventListener('storage',e=>{
  if(!resetting&&e.storageArea===localStorage&&e.key===key&&e.newValue===null){
   resetting=true
   location.replace(location.pathname)
  }
 })
 function resetEntry(back){
  const button=document.createElement('button')
  button.className='reset-trip'
  button.textContent='清除存档重开'
  button.onclick=()=>{
   menu('清除存档重开？','此浏览器中的旅程进度、旅币、收藏、手账和全部照片都会永久删除，无法恢复。确定要从写字楼的雨夜重新开始吗？',[['取消',back],['确认清除并重开',resetTrip]],null,false)
   dialog.querySelector('.choices button:last-child').className='danger'
   dialog.querySelector('.choices button').focus()
  }
  if(dialog.querySelector('.wm-area'))dialog.querySelector('.choices button:last-child').before(button)
  else dialog.append(button)
 }
 async function resetTrip(){
  if(resetting)return
  resetting=true
  // Block the menu's trailing save(), timed saves and pagehide synchronously.
  window.removeEventListener('pagehide',save)
  dialog.replaceChildren('正在清除旅程和相册…')
  dialog.oncancel=e=>e.preventDefault()
  if(!dialog.open)dialog.showModal()
  try{
   await clearTripStorage()
   location.replace(location.pathname)
  }catch{
   resetting=false
   window.addEventListener('pagehide',save)
   dialog.oncancel=null
   menu('未能完成清除','请检查浏览器的本地存储权限，再试一次。',[['重新尝试清除',resetTrip]])
  }
 }
 const event=t=>{if(!d.events.includes(t))d.events.push(t);save()}
 const driving=v=>{s.isDriving=v;sync();save()}
 const display=group(rv)
 function updateHome(){
  s.hasPet=!!d.cat
  displayHome(display,d,refs)
  furnish?.(d,village?.exterior)
 }
 const context={rv,refs,menu,toast,audio,save,event,data:d,state:s,posture,updateHome,reflect}
 const shop=catalog(context)
 context.shop=shop
 let kitchen,counter,daily,view
 const social=friends(context)
 const endStall=()=>{if(counter?.active)counter.close()}
 function use(id){
  if(!ready)return
  f.closePanel()
  if(!d.chapter&&d.station){
   if(id==='cook')return daily.kitchen()
   if(id.startsWith('store'))return daily.open(+id.slice(-1))
   if(bedtime(d)&&!id.startsWith('stall')&&!d.brew?.active&&!d.brew?.pending)return wrapUp()
  }
  if(id.startsWith('stall')){
   if(d.station&&!counter.active)takeOff()
   return counter.interact(id)
  }
  if(id.startsWith('brew'))return kitchen.interact(id)
  kitchen.open()
 }
 function prepare(){
  if(!loading)loading=(d.chapter?crossing():bellWorld({audio,away:()=>counter.away})).then(v=>{village=v;furnish?.(d,v.exterior);return v}).catch(e=>{
   loading=null;console.error(e);toast('驿站未载入，请重新下车')
   return null
  })
  return loading
 }
 function arrive(revisit=false){
  s.manual=false
  if(!kitchen.active)posture("full",true)
  if(!d.chapter){
   s.todayKm+=800-d.km;d.km=800;d.station=d.leg=1;s.fuel=100
   d.visit=Math.max(1,d.visit);d.pool=[0,1,2,3,4,5];d.taken=d.pool.filter(k=>d.found[k])
   if(!revisit){d.period=0;d.daily.time=7*hour;s.weather='clear';weather()}
   bloomPots(d);driving(false);updateHome();prepare()
   audio.pastureBell(318);toast('湖畔草地 · 跟牧铃走向石桥，或推窗摆摊。')
   return
  }
  if(!revisit){s.todayKm+=400*d.leg-d.km;d.km=400*d.leg;s.fuel=d.upgrades.tires?10:0;d.station=d.leg}
  d.period=d.station===2?2:1
  d.vouchers++
  if(d.station===2){s.weather='clear';weather()}
  d.harvested=false;d.visit++;d.pool=drawPool(d);d.taken=[];d.ticket=true;d.fed=false;d.hint=0
  d.secret=d.run>1&&!d.silk&&(d.leg===2||Math.random()<.5)
  bloomPots(d)
  focus=-1;driving(false);updateHome();prepare()
  audio.playSfx('chime')
  if(revisit)route()
  else toast('已停靠'+region().town+'。可以下车逛逛，也可以推窗摆摊。')
 }
 async function outside(resuming=false){
  if(!d.station)return
  if(bedtime(d)&&!resuming)return wrapUp()
  endStall();kitchen.reset();takeOff()
  if(!village){
   toast('正在驶入'+region().town+'…')
   if(!await prepare()||!d.station||s.scene!=='rv')return
   close()
  }
  if(!d.chapter){village.position(d);player=null}
  else {village.spawn.set(0,1.55,16);village.yaw=0;village.pitch=-.086}
  story.visit('meadow');save()
 }
 function home(){focus=-1;if(village)village.seat=null;story.visit('rv');updateHome();save()}
 const summaryIndex=()=>chapterPage(d)
 const book=(n=d.chapter)=>album(d,menu,n,sound,save)
 const atlas=fieldbook(context,detail,book)
 const pageAt=i=>journal(d,i,menu,sound,save)
 function depart(){
  if(!d.chapter)return review()
  endStall()
  if(s.fuel<100)return
  if(d.station===2)return summaryIndex()<0?finish():advance()
  d.period=1;d.leg=2;d.station=0;focus=-1;driving(true)
 }
 function finish(){
  if(summaryIndex()>=0)return pageAt(summaryIndex())
  if(!met(requirements(d)[0].slice(0,-1)))return goals()
  d.pages.push({...chapterSummary(d),made:d.made,maker:d.maker})
  save();pageAt(d.pages.length-1)
 }
 function changeChapter(n,mode='advance'){
  endStall()
  kitchen.reset()
  if(mode==='visit'&&!d.returnTrip){
   d.returnTrip={chapter:d.chapter,drive:s.isDriving,fuel:s.fuel,weather:s.weather,ending:d.ending}
  }
  snapshot(d)
  const back=mode==='return'?d.returnTrip:null
  village?.unboard();village=loading=null
  enterChapter(d,n);life=makeLife()
  if(d.station)prepare()
  s.chapter=n;s.fuel=back?.fuel??100;s.weather=back?.weather??'clear'
  s.manual=false;weather();focus=-1;village?.unboard()
  if(back){
   d.returnTrip=null;d.ending=!!back.ending
   home();driving(!d.station&&back.drive)
   toast('回到原来的旅程 · '+region().town)
  }else if(mode==='visit'){
   d.station=d.leg=n?2:1;d.km=800;home();arrive(true)
  }else{
   d.station=0;d.period=1;home();driving(true);toast('第'+numerals[n]+'章　'+region().name)
  }
 }
 function advance(){
  if(!d.station||s.fuel<100)return
  if(d.returnTrip)return changeChapter(d.returnTrip.chapter,'return')
  if(!d.chapter)return review()
  if(!routeOpen(d))return goals()
  if(d.chapter<4)return changeChapter(d.chapter+1)
  d.ending=true;d.station=2;d.period=2;d.pool=[];driving(false);outside()
 }
 function replay(){
  snapshot(d)
  const memories=regions.map((_,n)=>({...d.archives[n]?.found}))
  // Keep discoveries made after binding (including return visits) in their own volume.
  d.volumes??={}
  d.volumes[d.run]=regions.map((_,n)=>{
   const {found,events,posted}=d.archives[n]??newLeg()
   return {found,events,posted,made:d.archives[n]?.made,maker:d.archives[n]?.maker}
  })
  Object.assign(d,newLeg(),{run:d.run+1,chapter:0,mood:1,archives:{},ending:false,finished:false,prev:d.colors,
   brew:null,lastDrink:null,mugDrink:null,mugMemory:false,headphoneMemory:false,succulentWatered:false,drinks:{},drinkLots:{},returnTrip:null,stars:[0,0,0,0,0],found:memories[0],
   stallBook:{},stallOrder:null,joy:false})
  for(let n=1;n<5;n++)d.archives[n]={...newLeg(),found:memories[n]}
  village?.unboard();village=loading=null;life=makeLife()
  s.chapter=0;s.fuel=100;s.weather='clear';weather();home();driving(true)
 }
 function goals(){
  const n=d.chapter,stars=d.stars[n]
  const choices=[]
  if(s.scene==='rv'&&d.station)choices.push(['从侧门下车',outside],['窗边摆摊',()=>use('stall')])
  if(hudAccess(d).decor)choices.push(['改造目录',shop])
  choices.push(['路线册',route])
  const note=n===0?fareNote(d)+' · 消费不扣旅费，星章单独记录':stars?'可以安心启程':'点亮一星就能启程'
  menu(region().town+' · 驿站星章',d.coins+' 旅币　·　'+note,choices,el=>{
   const box=document.createElement('div');box.className='star-card'
   requirements(d).forEach((list,i)=>{
    const row=document.createElement('section');box.append(row)
    const h=document.createElement('b')
    h.textContent='★'.repeat(i+1)+'  '+[n?'安心启程':'初识铃溪','熟手咖啡车','满分驻留'][i]+'　'+(stars>i?'已领':i===2?souvenirs[n]:reward(n,i)+' 旅币'+(i?' · '+seals[n]:''))
    row.append(h)
    for(const [ok,line] of list){
     const p=document.createElement('div');p.textContent=(ok||stars>i?'✓　':'○　')+line
     if(ok||stars>i)p.className='done'
     row.append(p)
    }
   });el.append(box)
  })
 }
 function revisit(){
  const choices=[]
  if(d.returnTrip)choices.push(['回到主线 · '+regions[d.returnTrip.chapter].town,()=>changeChapter(d.returnTrip.chapter,'return')])
  for(const [i,r] of regions.entries()){
   if((routeOpen(d,i)||d.archives[i]?.legacyVisit)&&i!==d.chapter&&i!==d.returnTrip?.chapter)choices.push([r.town+'　'+('★'.repeat(d.stars[i])||'已到访'),()=>changeChapter(i,'visit')])
  }
  menu('沿途小镇','已启程的小镇可以免费回访。主线的泊位、里程和油量会替你留好。',choices.concat([['返回路线册',route]]))
 }
 function review(){
  if(!routeOpen(d))return goals()
  menu('准备出发',fareNote(d)+'。这次旅行的试玩到这里结束，随时可以回来。',[
   ['继续留镇',()=>{d.ranch.stayed??=d.ranch.seconds}],
   ['确认离开 · 看回顾',()=>{
    endStall();d.ranch.departed??=d.ranch.seconds
    sendLetters(d)
    if(summaryIndex()<0)leaveQuietly(d)
    save()
    menu('雪线下的牧场 · 800 km',chapterSummary(d).body+'\n\n'+fareNote(d)+' · 出杯 '+d.sales+' 杯 · 探索 '+exploration(d).score+'%',[
     ['旅途信箱',()=>social.mail(route)],['翻开旅行手账',book],['返回铃溪镇',home]
    ])
   }]
  ])
 }
 function stats(){
  const {rows,score}=exploration(d),r=d.ranch
  const summary=rows.map(([label,n,max,weight])=>label+'　'+n+' / '+max+'　·　'+weight+'%').join('\n')
  const actions=[['风物图鉴',()=>atlas()],['回到地图',route]]
  if(unlocked(d))actions.unshift(['老牧羊人的信',()=>menu('山上的来信','如果你还想再听一种铃声，顺着牧场后面那条路往上走。带件厚衣裳，山口风大。',[['现在去',()=>navigate(13)],['以后再去',route]])])
  menu('探索度 · '+score+'%',summary+'\n\n'+zones.map((name,i)=>(r.visits[i]?'✓ ':'○ ')+name).join('　')+'\n'+r.awards.join(' · '),actions)
 }
 function move(i){
  const [k,,,,,view,crowd]=parking[i]
  const here=d.ranch.park===i
  function confirm(){
   if(s.scene!=='rv')home()
   endStall();kitchen.leave();posture('drive',true)
   menu('驾驶座 · '+areas[k][0],'沿外环缓坡挪车。日程、库存与旅费都会保留。',[['确认移车',()=>{
    d.ranch.park=i;focus=-1;audio.pastureBell([318,515,734][i]);toast('已停靠 · '+areas[k][0]);save()
   }],['留在这里',route]])
  }
  menu('P　'+areas[k][0],view+'　·　'+crowd,[[here?'已停靠 · 下车':'回驾驶座',here?outside:confirm],['返回地图',route]])
 }
 async function navigate(i,direct=false){
  close()
  if(i>=12&&i!==14&&!unlocked(d))return
  if(s.scene!=='meadow')await outside()
  if(s.scene!=='meadow'||!village)return
  focus=i;village.follow(player||village.spawn,i,d,direct===true)
  if(direct===true)return
  toast('沿路步行中 · WASD 接手，走近按 E')
 }
 function ledger(){
  const r=accounts(d)
  menu('旅费账本',fareNote(d)+'\n\n'+sources.map((label,i)=>label+'　'+r.income[i]+' 旅币').join('\n')+'\n\n照料在牛场、羊栏接手。工坊收乳品和普通手作。绫姨和青禾也有小事相托。津贴、礼物和消费不影响旅费。',[['返回地图',route]])
 }
 function localMap(){
  const onFoot=s.scene==='meadow'
  const choices=onFoot?[['返回房车',home]]:[['下车',outside],['窗边摆摊',()=>use('stall')]]
  choices.push(['房车日常',daily.panel],['共享库存',daily.inventory])
  if(!onFoot&&d.ranch.invite!=null&&offer(d,d.ranch.invite))choices.push([locals[d.ranch.invite][0]+'在敲窗',()=>social.invitation(d.ranch.invite,route)])
  choices.push(['星章',goals],['旅行手账',book],['窗台与猫',care],['天气 · '+sky[s.weather],()=>{
   if(s.weather==='rain')d.ranch.afterRain=true
   s.weather={clear:'rain',rain:'fog',fog:'snow',snow:'clear'}[s.weather];d.weather=s.weather;weather();route()
  }],['全国图',national])
  if(!late(d)&&d.ranch.cowDay===d.day-1&&d.ranch.giftDay!==d.day)choices.push(['门边的鲜奶 · 卓叔的便签',()=>{
   if(collectGift(d))event('卓叔回赠一瓶鲜奶')
   menu('“昨天多亏你了。”','一瓶鲜奶放进了冷藏格。')
  }])
  if(d.returnTrip)choices.push(['返回原旅程',()=>changeChapter(d.returnTrip.chapter,'return')])
  else if(routeOpen(d))choices.unshift(['准备出发',review])
  menu('铃溪镇','',choices,el=>bellMap(el,{data:d,player:onFoot?player:null,walk:navigate,move,stats,focus,ledger}))
  resetEntry(route)
 }
 function national(){
  const choices=d.station?[['铃溪镇地图',route]]:[['抵达湖畔',()=>arrive()]]
  choices.push(['重温序章',()=>{endStall();takeOff();story.visit('office')}])
  menu('第一章 · 雪线下的牧场','城市　—　'+Math.floor(d.km)+' / 800 km　—　铃溪镇　⋯\n'+(d.station?fareNote(d):'沿着雪线向北。'),choices,el=>{
   const art=new Image();art.src=import.meta.env.BASE_URL+region().art;el.append(art)
  })
  resetEntry(national)
 }
 function route(){
  if(!d.chapter)return bedtime(d)?wrapUp():d.station?localMap():national()
  const at=d.station,n=d.chapter,r=region(),done=summaryIndex()>=0
  const access=hudAccess(d),open=routeOpen(d)
  const choices=[]
  const driveOn=n<4?'驶向'+regions[n+1].town:'驶入故乡'
  if(at){
   choices.push(['从侧门下车',outside],['窗边摆摊',()=>use('stall')])
   if(d.returnTrip)choices.push(['回到主线 · '+regions[d.returnTrip.chapter].town,()=>changeChapter(d.returnTrip.chapter,'return')])
   else if(!d.ending){
    if(s.fuel<100)choices.push(['立即加满',()=>{s.fuel=100;sync();route()}])
    else{
     if(open&&(n===0||at===2))choices.push([driveOn,advance])
     if(at===1)choices.push(['出发 · 后半程',depart])
     else if(quietAvailable(d))choices.push(['直接启程（安静看风景）',()=>{
      if(!leaveQuietly(d))return
      save()
      advance()
      toast('《雪线下的慢车》已自动收录。以后还可以回铃溪镇。')
     }])
     else if(!open&&n!==0)choices.push(['收好这一程',depart])
    }
   }
  }else choices.push(['前往下一站',()=>arrive()])
  if(done){
   choices.push(['翻开章末手账',()=>pageAt(summaryIndex())])
   if(!d.ending&&at)choices.push(['回访'+r.town+' · 新的发现',()=>arrive(true)])
  }
  if(access.station)choices.push(['驿站星章',goals],['归乡百物志',()=>atlas()])
  if(d.returnTrip||regions.some((_,i)=>i!==n&&routeOpen(d,i)))choices.push(['免费回访',revisit])
  if(d.finished&&!d.returnTrip)choices.push(['再走一次',()=>menu('再出发','带着图鉴、伙伴与手账重新出发。',[['确认再出发',replay]])])
  choices.push(['窗台与猫',care])
  if(access.journal)choices.push(['旅行手账',book])
  choices.push(['天气 · '+sky[s.weather],()=>{
   s.weather={clear:'rain',rain:'snow',snow:'clear'}[s.weather];weather();route()
  }],['重温序章',()=>{endStall();takeOff();story.visit('office')}])
  menu(d.ending?'故乡':r.name,(n*800+Math.floor(d.km))+' / 4000 km　 ·　'+(at?'第 '+at+' 站 · '+periods[d.period]:'下一站 '+Math.ceil(d.leg*400-d.km)+' km'),choices,el=>{
    const towns=document.createElement('div');towns.className='town-strip'
    for(const [i,t] of regions.entries()){
     const badge=document.createElement('span')
     badge.textContent=t.town+'\n'+('★'.repeat(d.stars[i])||(quietPass(d,i)?'已到访':'·'))
     if(n===i)badge.className='here'
     towns.append(badge)
    }
    el.append(towns)
    if(at){const fill=document.createElement('small');fill.id='fill-status';el.append(fill)}
    const ima=new Image();ima.src=import.meta.env.BASE_URL+r.art;ima.style.maxHeight='125px';el.append(ima)
    const task=document.createElement('div');task.className='next-step'
    task.textContent=(!n&&at&&!d.returnTrip?fareNote(d)+'　'+pantry(d)+'。':'')+advice(d);el.append(task)
  })
  resetEntry(route)
 }
 function advice(){
  if(d.ending)return '沿着石板路，推开家门。'
  if(d.returnTrip)return '正在回访 · 随时可以回到主线'
  if(!d.station)return d.leg===1?'到窗边坐一会儿，按 P 拍下第一张照片。':'再见到'+region().host+'时，天就快黑了。'
  if(d.stars[d.chapter])return '★ 已点亮 · '+(d.chapter<4?'下一站 '+regions[d.chapter+1].town:'准备回家')
  return '☆  '+(requirements(d)[0].find(([ok])=>!ok)?.[1]||'安心启程')
 }
 function reflect(n){
  const texts=[
   ['不用请假的日出','五点钟，我习惯性地伸手摸手机。工作群已经退出了。\n\n拉开窗帘的时候，雪线刚好被太阳染红。不用请假，也不用报备，我可以站在这里看天慢慢亮起来。'],
   null,
   ['风很大的海边','“今晚又通宵改第七版了。你现在在哪儿呢？”\n\n我敲下一句“其实我也挺迷茫的”，又慢慢删掉。橘色的海面一直铺到天边。'],
   ['只为了开心','以前买东西时，总要算算划不划算。刚刚站在车里，我只想了一件事。\n\n明天一睁眼，就能看到自己挑的颜色了。']
  ]
  if(!texts[n]||d.events.includes(texts[n][0]))return
  const [title,body]=texts[n]
  event(title)
  menu(title,body,n===2?[['拍下海面 · 我在海边，风很大',()=>{capture();event('我给前同事回了一张海边的照片')}]]:[])
 }
 function sleepOptions(){
  const a=d.daily
  if(d.chapter||!d.station)return
  $('sleep-title').textContent='第 '+d.day+' 天 · '+timeText(d)
  $('sleep-summary').textContent=a.time<20*hour?'小憩只跳到今天稍晚。20 点起可以过夜。':'今晚的事可以明天再做。睡到几点？'
  for(const b of document.querySelectorAll('[data-period]'))b.hidden=periodsAt[b.dataset.period]*hour<=a.time
  $('btn-wake-up').hidden=$('btn-alarm').hidden=a.time<20*hour
  $('btn-wake-up').textContent='睡到明早 07:00'
 }
 let promptedNight
 function wrapUp(){
  promptedNight=d.day
  const actions=[['直接回床',daily.closer]]
  if(s.scene!=='rv')actions.push(['沿路走回房车',()=>navigate(14)],['直接回房车',home])
  else if(d.ranch.orders?.length)actions.push(['处理已接订单',()=>use('stall')])
  else if(d.brew?.active||d.brew?.pending)actions.push(['完成手中饮品',()=>use('brewBoard')])
  if(routeOpen(d))actions.push(['准备出发',review])
  menu('凌晨一点 · 该休息了','工序和已经接下的订单会保留。睡一觉再继续吧。',actions)
 }
 function rest(p,alarm=7){
  if(s.isDriving||s.manual)return toast('先暂停巡航，停稳后再休息。')
  takeOff()
  if(!d.chapter&&d.station){
   if(!restDay(d,p,alarm))return toast('只能小憩到今天更晚的时间，20 点起可过夜。')
   if(!p){s.day=d.day;s.weather='clear';s.todayKm=0;weather();delete d.ranch.invite}
   else {d.ranch.herd=0;if(d.ranch.dryAt!=null)d.ranch.dryAt=d.ranch.seconds}
   if(s.weather==='rain')d.ranch.afterRain=true
  }
  else {
   if(!d.chapter)return toast('到铃溪镇驻车后再休息吧。')
   d.period=p
   if(p===0){s.day++;d.day=s.day;s.weather='clear';s.todayKm=0;weather()}
  }
  s.curtainsClosed=false;$('btn-curtain').classList.remove('active')
  bloomPots(d)
  $('day-label').textContent='第 '+s.day+' 天'
  posture('sit',true);sync();updateHome();audio.playSfx('chime');save()
  toast('第 '+s.day+' 天　·　'+periods[p])
  if(p===0)sunrise()
  if(d.station&&p===2&&d.chapter===2)reflect(2)
 }
 function sunrise(){
  if(d.station&&d.period===0&&d.chapter===0&&!d.ending&&!d.ranch.stories.dawn){
   d.ranch.stories.dawn=true
   event('清晨票根 · 不用请假的日出');reflect(0)
  }
 }
 function sound(n=d.chapter){
  if(!audio.masterEnabled){toast('声音已关闭，可回车后开启');return false}
  return audio.fieldRecording(n)
 }
 const {succulent,mug,listen,takeOff}=windowMemories(context,dialog,care,()=>use('tea'),setSound)
 const shelf=windowShelf(context,care)
 function pet(){
  if(!d.cat||s.scene!=='rv')return
  const shy=hiding(d)
  posture(shy?'kittenBed':'kitten',true)
  const feed=d.petFed===s.day,orange=d.pets.find(p=>p.id==='orange')
  const choices=[['挠挠下巴',()=>{
   tend(d,orange,'pet');s.catHappyTimer=3;audio.playSfx('purr');event('橘猫把下巴搁在了我的手心。')
  }]]
  if(!feed)choices.unshift(['添一小碗猫粮',()=>{
   tend(d,orange,'fed');d.petFed=s.day
   posture('kittenFloor',true);s.catHappyTimer=5.1;audio.playSfx('purr')
   event('橘猫吃完饭，走过来蹭了蹭我的裤脚。')
   toast('它吃得很慢，最后一粒也没剩下。')
  }])
  choices.push(['回到车厢',()=>posture('full',true)])
  menu(d.cat,shy?'它从被角后探出小半张脸，悄悄打量着新家。':feed?'小碗已经见底。它挨着你的脚，呼噜呼噜。':'它把窗台上最暖和的一块地方留给了自己。',choices)
 }
 function care(){
  const choices=[['工位上的多肉',succulent],['旧粗陶马克杯',mug],['旧耳机',listen]]
  if(!d.chapter&&d.ranch.village.reward)choices.push(['回听 · 牦牛铃',()=>audio.pastureBell([278,443,687][d.ranch.village.recording??d.ranch.village.choice])])
  if(d.cat&&s.scene==='rv')choices.unshift(['看看'+d.cat+' · 喂食与抚摸',pet])
  choices.push([d.build?'窗台三连花槽':'窗台种花',shelf.garden],['布置车厢',shelf.display])
  choices.push(['旅途伙伴',daily.pets])
  const orange=d.pets.find(p=>p.id==='orange')
  if(d.cat)choices.push(['梳毛',()=>{tend(d,orange,'brushed');s.catHappyTimer=4;audio.playSfx('purr');event('给橘猫梳了毛')}],[d.follow?'让它留车':'带它散步',()=>{tend(d,orange,'follow');care()}],['保存昵称',()=>{d.cat=$('petname').value.trim().slice(0,10)||d.cat;orange.name=d.cat;care()}])
  if(d.bookmark)choices.push(['把书签挂在窗边',()=>{d.hanging=true;updateHome()}])
  regions.forEach((r,i)=>{
   if((i===d.chapter?d:d.archives[i])?.found[3])choices.push(['回听 · '+r.items[3],()=>sound(i)])
  })
  menu('窗台日常',(d.cat?'橘猫 · '+d.cat:'棚下的小猫会等你。')+'\n'+(d.pots.some(p=>p?.stage===3)?'窗台上的花开了。':d.found[2]?'种子已留好。':'在花箱边寻找'+region().items[2]+'种。'),choices,el=>{
   if(d.cat){const input=document.createElement('input');input.id='petname';input.value=d.cat;el.append(input)}
  })
 }

 function detail(i,n=d.chapter){
  const a=n===d.chapter?d:d.archives[n],code=n*6+i,name=regions[n].items[i]
  const options=a.given.includes(i)?[]:[['布置车厢',()=>shelf.arrange(code,()=>detail(i,n))]]
  if(i===3)options.push(['听一听',()=>sound(n)])
  if(i===2)options.push(['窗台种花',shelf.garden])
  menu(icons[i]+' '+name,a.found[i]+(a.given.includes(i)?' · 已赠出':''),options.concat([['返回图鉴',()=>atlas(n)]]),el=>inscription(el,n,i))
 }
 function collect(i,source){
  if(!left().includes(i))return
  d.taken.push(i);focus=-1;d.hint=0
  d.found[i]??='第 '+d.run+' 程 · 第 '+d.visit+' 次停靠 · '+source+' · '+sky[s.weather]
  if(i===3&&audio.unlockStation('tape_folk'))event('第一次收下旅途的声音，车载电台多了一盘磁带')
  if(Object.keys(d.found).length>=3)d.prize=true
  event(source+' · 留下了'+region().items[i]);audio.playSfx('chime');updateHome();detail(i)
 }
 function left(){return d.pool.filter(i=>!d.taken.includes(i))}
 function go(i){
  focus=i;village.approach(i)
  story.visit('meadow')
 }
 function goal(i){focus=i}
 const town=townLife({...context,left,collect,go,goal,home,care,book,sound,capture,updateHome,region,
  sit(){s.targetYaw=s.targetPitch=0;village.sit()},
  feed:()=>village.feed(),
  offer:host=>village.offer(host),
  showPage:i=>{
   const page=d.pages.findIndex(p=>(p.run??1)===d.run&&(p.chapter??0)===i)
   if(page>=0)pageAt(page);else book()
 }})
 function makeLife(){return bellLife({...context,walk:navigate,home,collect,capture,away:()=>counter.away,sit:()=>{village.sit();s.targetYaw=s.targetPitch=0}})}
 let life=makeLife()
 function interact(i=near,id){
  if(dialog.open)return
  if(village?.seat){village.seat=null;s.targetYaw=s.targetPitch=0;return}
  if(bedtime(d))return wrapUp()
  if(!d.chapter)return i>=0?life.interact(i):toast('走近路牌后按 E')
  if(id?.startsWith('point')){
   const target=Number(id.slice(5))
   if(!town.visible(target)||village.distance(target,player||village.spawn)>2.65&&target!==near)return toast('走近一点再调查')
   i=target
  }
  if(id==='postman'||id==='elder'){
   const target=id==='postman'?11:12
   if(!player||village.distance(target,player)>2.8)return toast('走近一点打个招呼')
   i=target
  }
  if(i>=0)town.interact(i)
 }
 function guide(){
  if(!d.chapter)return route()
  menu(d.ending?'故乡':'步行图 · '+region().town,'选择地点走近，按 E 互动。还可走到邮差和老人身边聊天。',[['回车',home],['百物志',()=>atlas()],['旅行手账',book]],el=>walkingMap(el,{data:d,player,near,focus,go:i=>{close();go(i)},name:town.name,visible:town.visible}))
  resetEntry(guide)
 }
 function label(node,value){
  const text=String(value)
  if(node.textContent!==text)node.textContent=text
 }
 function tick(dt){
  if(resetting||!d.started||s.scene==='office')return
  if(!d.chapter&&d.station){
   const r=d.ranch
   const idle=!dialog.open&&!f.activePanel&&!kitchen.active&&s.camMode!=='sleep'&&$('polaroid-preview').classList.contains('hidden')
   if(idle&&!bedtime(d)){
    r.seconds+=dt
    const old=d.period
    const notices=advanceTime(d,dt,s.lampOn||s.fairyOn||s.moonOn)
    if(d.period===old)r.herd+=dt
    if(notices.length){
     toast(notices.join('　'))
     if(notices.some(note=>note.includes('咕噜')))audio.playSfx('stomach')
     else audio.pastureBell(225)
     save()
    }
    if(!d.daily.power){s.lampOn=false;if(refs.fairyLights)refs.fairyLights.visible=false}
    else if(refs.fairyLights)refs.fairyLights.visible=s.fairyOn
    if(s.scene==='rv'&&!counter.active&&!s.zenMode&&r.seconds>5){
     const i=knock(d)
     if(i!=null){audio.playSfx('clack');toast(locals[i][0]+'在敲窗。打开地图听听看。');save()}
    }
   }
   if(idle&&bedtime(d)&&!counter.active&&promptedNight!==d.day)wrapUp()
   label($('day-label'),'第 '+d.day+' 天 · '+timeText(d))
   if(s.weather==='rain'){r.afterRain=true;r.rainPending=true}
   if(s.weather==='clear'&&r.rainPending){
    r.rainPending=false;r.rainbowUntil=r.seconds+28
   }
   if(dry(d))toast('晾架上的羊毛干了，可以去纺线了。')
  }
  document.body.classList.toggle('selling',!!counter.active)
  label($('coins-readout'),d.coins)
  let stars=(d.stars[d.chapter]?'★'.repeat(d.stars[d.chapter]):'☆')+' '+region().town+(d.station?' · '+periods[d.period]:'')
  if(!d.chapter&&d.station&&!d.returnTrip)stars+=' · 路费 '+d.fareEarned+'/'+fare
  label($('stars'),stars)
  if(d.station){
   const fill=$('fill-status')
   if(fill)fill.textContent=s.fuel===100?'已加满 · 可继续探索':'免费加油　'+Math.floor(s.fuel)+'%'
   if(s.fuel<100){
    s.fuel=Math.min(100,s.fuel+dt*100/45)
    if(s.fuel===100){audio.playSfx('chime');sync();save();if(fill&&dialog.open)route()}
   }
  }else if(!d.cruise){
   if(s.isDriving&&!dialog.open){
    const before=d.introKm
    d.introKm=Math.min(12,before+s.currentSpeedKmh*dt/180)
    if(before<5.9&&d.introKm>=5.9)toast('明早的闹钟……好像可以关掉了。')
   }
   if(d.introKm>=12)unlock()
  }else if(s.isDriving&&!dialog.open){
   const old=d.km
   d.km=Math.min(endpoint(),d.km+s.currentSpeedKmh*dt/19.2)
   s.todayKm+=d.km-old
   if(!d.chapter)d.daily.power=Math.min(100,d.daily.power+(d.km-old)*.12)
   s.fuel=100-(d.chapter?(d.km-400*(d.leg-1))/4:d.km/8)*(d.upgrades.tires?.9:1)
   if(endpoint()-d.km<=60&&!warning){warning=true;prepare();toast('快到'+region().town+'了，路边已经能看见指示牌。')}
   if(endpoint()-d.km>60)warning=false
   if(d.km>=endpoint())arrive()
   else if(Math.floor(old/160)!==Math.floor(d.km/160)){
    const stretch=Math.floor(d.km/160)
    s.weather=d.chapter===0&&stretch===3?'snow':[1,4].includes(stretch)?'rain':'clear'
    weather()
   }
  }
  clock+=dt
  if(clock>1){clock=0;save()}
  const km=Math.floor(d.km)
  $('journey').classList.toggle('approach',d.cruise&&!d.station&&endpoint()-d.km<=60)
  if(d.station&&s.scene==='rv')$('btn-drive-toggle').textContent=!d.chapter?(routeOpen(d)?'准备出发':'铃溪镇地图'):s.fuel<100?'加油 '+Math.floor(s.fuel)+'%':d.leg===1?'准备出发':'路线册'
  $('odometer').textContent=(d.chapter*800+km)+' km';$('fuel-readout').textContent=Math.floor(s.fuel)+'%'
  $('distance').textContent=km+' / 800 km';$('progress').value=km
  label($('chapter'),d.ending?'故乡':'第'+numerals[d.chapter]+'章 · '+region().name)
  label($('chapter-line'),!d.chapter&&d.station?areas[parking[d.ranch.park][0]][0]+' · '+fareNote(d):d.station?'第 '+d.station+' 站　·　'+(s.fuel<100?'免费加油 '+Math.floor(s.fuel)+'%':'已加满，随时可以出发'):'前方 '+(endpoint()-km)+' km　·　'+region().town)
  label($('arrive'),d.station?'下车探索  ›':'前往下一站  ›')
  $('arrive').classList.remove('hidden')
  $('btn-stall').hidden=!d.station
  label($('btn-stall'),counter.active?'照看摊位':'窗边摆摊')
  bar.hidden=s.scene!=='meadow'
  $('daily-panel').hidden=!!d.chapter||!d.station
  label($('daily-panel'),d.ranch.invite!=null&&offer(d,d.ranch.invite)?locals[d.ranch.invite][0]+'在敲窗':'房车日常')
  if(!bar.hidden)bar.firstChild.textContent=!d.chapter?'铃溪镇地图 · M':'步行图　·　油量 '+Math.floor(s.fuel)+'%'
 }
 let player,north=false
 function bellWalk(pos,camera){
  const r=d.ranch,marker=$('target')
  north=camera.getWorldDirection(camera.position.clone()).z<-.73
  let best=4.6;near=-1
  for(let i=0;i<15;i++){
   if(i===12||i===13&&!unlocked(d))continue
   const dist=village.distance(i,pos,d)
   if(i<12&&dist<4.6&&!r.visits[zoneOf[i]]){r.visits[zoneOf[i]]=true;save()}
   if(dist<best&&(i!==14||dist<2.2)){near=i;best=dist}
  }
  if(near===14&&village.distance(parking[r.park][0],pos,d)<4.6)near=parking[r.park][0]
  if(near===focus&&!village.following)focus=-1
  const name=i=>areas[i]?.[0]||(i===14?'房车侧门':'雾铃村')
  marker.hidden=dialog.open||near<0&&!village.seat
  marker.classList.add('near');marker.style.left='50%';marker.style.top='72%'
  label(marker,village.seat?'E　起身':near<0?'':'E　'+name(near))
  label($('task'),focus>=0?name(focus)+' · '+Math.round(village.distance(focus,pos,d)*village.gridPitch)+' 米　'+(village.following?'沿路步行 · WASD 接手':'M 继续导航'):bedtime(d)?'凌晨一点 · M 选回程或直接回床':pos.z< -104?'循着铃声走进山雾':'西边过桥看羊 · 东边跟奶车　/　M 地图')
 }
 function walk(t,camera,pos){
  player=pos
  village.draw(t,pos,camera,d,focus,dialog.open)
  if(!d.chapter)return bellWalk(pos,camera)
  let best=2.16;near=-1
  for(let i=0;i<points.length;i++){
   if(!town.visible(i))continue
   const dist=village.distance(i,pos)
   const rank=focus===i&&dist<2.15?-1:dist
   if(rank<best){best=rank;near=i}
  }
  const marker=$('target')
  if(village.seat){
   marker.hidden=dialog.open;marker.style.left='50%';marker.textContent='E　从长椅起身'
   $('task').textContent='树荫下歇一会儿　·　拖动环顾，按 P 拍照'
   return
  }
  marker.hidden=near<0||dialog.open;marker.classList.toggle('near',near>=0)
  marker.style.left='50%';marker.textContent=near>=0?'E　'+town.name(near):''
  if(focus>=0&&!town.visible(focus))focus=-1
  $('task').textContent=focus>=0?town.name(focus)+'　'+Math.round(village.distance(focus,pos))+' 米':d.ending?'沿着石板路，推开家门。':'自由散步　·　'+left().length+' 处发现等待调查'
 }
 async function init(api){
  story=api
  if(d.cruise)audio.unlockStation('tape_city')
  if([d,...Object.values(d.archives)].some(a=>a?.found?.[3]))audio.unlockStation('tape_folk')
  furnish=furnishings(rv,refs)
  $('stars').onclick=goals
  view=pantryView(rv)
  daily=dailyUI({...context,view,home,dialog,shelf,use})
  $('daily-panel').onclick=()=>bedtime(d)?wrapUp():daily.panel()
  kitchen=drinks(context)
  counter=stall({...context,brew:name=>kitchen.open(name),leaveKitchen:()=>kitchen.leave()})
  ready=true
  bar.innerHTML='<button>步行图</button><button>拍照</button><button>返回房车</button>'
  bar.firstChild.onclick=guide;bar.lastChild.onclick=home;bar.children[1].onclick=capture;bar.hidden=true
  $('arrive').onclick=()=>{if(s.scene==='rv')d.station?outside():arrive()}
  $('progress').max=800
  s.chapter=d.chapter
  if(!d.started)return story.visit('office')
  $('journal-count').textContent=uniquePhotos(d.photos).length
  s.fuel=d.fuel;s.day=d.day;s.weather=d.weather||'clear';weather()
  $('day-label').textContent='第 '+s.day+' 天'
  s.isDriving=!d.station&&d.drive
  s.scene='rv';sync();updateHome()
  if(d.station)await prepare()
  if(d.out&&d.station&&village)await outside(true);else home()
 }
 function photo(url){
  if(resetting)return
  const id=crypto.randomUUID?.()||Date.now()+'-'+Math.random()
  const record={url,id,run:d.run,chapter:d.chapter,place:s.scene==='meadow'?region().town:region().name}
  d.photos.push(record)
  if(!isCurrentTrip())return
  photoStore(id,url).then(()=>{delete record.url}).catch(()=>toast('照片未能写入相册，请检查本机储存空间'))
  event('在'+(s.scene==='meadow'?region().town:'车窗边')+'拍了照片')
  $('journal-count').textContent=uniquePhotos(d.photos).length;save()
 }
 function manual(enable=true){
  if(d.station)return route()
  if(!d.cruise&&!enable)return
  s.manual=enable
  s.targetSpeedKmh=enable?(d.cruise?Math.max(15,s.currentSpeedKmh):0):32
  if(!d.cruise)s.currentSpeedKmh=0
  s.isDriving=!!s.targetSpeedKmh
  $('speed-slider').value=s.targetSpeedKmh
  posture(enable?'drive':'full',true)
  sync();save()
 }
 function unlock(){
  d.cruise=true;d.mood=1
  d.km=0;delete d.introKm
  s.todayKm=0;s.fuel=100
  audio.prologue('clear')
  audio.unlockStation('tape_city');updateHome()
  s.weather='clear';s.targetSpeedKmh=32;s.isDriving=true
  weather();manual(false)
  event('开出隧道，第一次看见雪线上的蓝天')
  audio.playSfx('chime')
  menu('驶离城市 · 已解锁自动驾驶','我把手从方向盘上松开了。雪线那边，天蓝得像刚洗过一样。\n\n房车会自己沿公路向前开。纸箱里的三件旧物已经安放在窗边，按 Tab 可回驾驶座。',[['到窗边坐坐',()=>posture('sit',true)],['在车里走走',()=>posture('full',true)]])
 }
 return {init,route,rest,shop,goals,manual,care,succulent,mug,listen,takeOff,walk,tick,photo,interact,atlas,book,save,event,home,outside,guide,dialog,use,endStall,
  sunrise,pet,sleepOptions,garden:shelf.garden,
  get kitchen(){return kitchen},get counter(){return counter},
  get data(){return d},get village(){return village},get parked(){return !!d.station},get selling(){return !!counter?.active},get ending(){return d.ending},get meters(){return 1000*(d.chapter*800+d.km)},get evening(){return d.period===2},get period(){return d.period},
  get intro(){return !d.cruise},get km(){return d.cruise?d.km:d.introKm},get upgrades(){return d.upgrades},
  get nearTown(){return !d.station&&endpoint()-d.km<=60},
  sunset(){if(d.station&&d.chapter===2&&d.period===2)reflect(2)},
  get watered(){return hydrated(d)},get stage(){return d.mood},get build(){return d.build},
  render(dt,t,scene){
   if(d.station)village?.board(scene,d,t)
   else village?.unboard()
   const inspecting=dialog.open&&dialog.dataset.keepsake
   view.update(!d.chapter&&d.station&&!kitchen.active,inspecting?.startsWith?.('store')?+inspecting.slice(-1):-1)
   if(s.camMode.startsWith('store')&&!inspecting)posture('full',true)
   refs.animateDecor?.(t,d,s.weather)
   kitchen.update(dt,t)
   if(!dialog.open&&!f.activePanel&&!document.hidden&&$('polaroid-preview').classList.contains('hidden'))counter.update(dt,t)
  },
  begin(){
   if(!d.started){d.started=true;event('带上旧杯、多肉和耳机离开了写字楼')}
   if(!d.cruise){s.weather='rain';s.manual=true;weather()}
   updateHome()
  },
  panel(id){const fn={style:shop,map:route,packing:()=>atlas(),guest:care,journal:book,craft:()=>use('craft')}[id];if(fn){fn();return true}},
  weather,stamp(){
   if(!d.chapter){
    if(s.scene==='meadow'&&player&&d.period===0&&s.weather==='clear'&&north&&[4,8].some(i=>village.distance(i,player,d)<4.6))collect(5,'清晨向北拍下雪峰')
    return
   }
   if(s.scene==='meadow'&&!d.ending&&player&&village.distance(5,player)<=2.16&&left().includes(5))collect(5,points[5][2])
  }}
}
