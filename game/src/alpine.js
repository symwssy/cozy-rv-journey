import {windowMemories} from './windowMemories'
import {hudAccess} from './firstHud'
import {showMilestone} from './milestone'
import {fieldbook,inscription} from './fieldbook'
import {chapterSummary} from './postscript'
import {newLeg,restore,requirements,progress,reward,met,periods,hydrated,quietAvailable,leaveQuietly,routeOpen,quietPass,souvenirs,seals,chapterPage,snapshot,enterChapter} from './progress'
import {catalog,furnishings} from './outfit'
import {walkingMap} from './walkingMap'
import {photoStore} from './photos'
import {tripKey as key,clearTripStorage} from './reset'
import {group} from './studio'
import {crossing} from './crossing'
import {regions,numerals,points,icons} from './regions'
import {displayHome} from './keepsakes'
import {album,journal,compose} from './pages'
import {drinks} from './drinks'
import {stall} from './stall'
import {townLife} from './townLife'
import {hiding} from './life/companion.js'

const $=id=>document.getElementById(id)
const pick=a=>a[Math.floor(Math.random()*a.length)]
const sky={clear:'晴',rain:'雨',snow:'雪'}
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
  const before=d.pages.length,stars=d.stars[0]
  const notices=progress(d)
  const fresh=d.pages[before]
  if(fresh&&!fresh.quiet)compose(fresh,save)
  if(notices.length){
   if(!stars&&d.stars[0])showMilestone(notices,quietPass(d))
   else toast(notices.join('　·　'))
   audio.playSfx('chime');updateHome()
  }
  Object.assign(d,{fuel:s.fuel,day:s.day,drive:s.isDriving,out:s.scene==='meadow',weather:s.weather})
  try{localStorage.setItem(key,JSON.stringify({...d,photos:d.photos.map(p=>p.id?{id:p.id,run:p.run,chapter:p.chapter??0,place:p.place}:p)}))}catch{toast('本机储存空间不足，暂时无法存档。')}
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
 let kitchen,counter
 const endStall=()=>{if(counter?.active)counter.close()}
 function use(id){
  if(!ready)return
  f.closePanel()
  if(id.startsWith('stall')){
   if(d.station&&!counter.active)takeOff()
   return counter.interact(id)
  }
  if(id.startsWith('brew'))return kitchen.interact(id)
  kitchen.open()
 }
 function prepare(){
  if(!loading)loading=crossing().then(v=>{village=v;furnish?.(d,v.exterior);return v}).catch(e=>{
   loading=null;console.error(e);toast('驿站未载入，请重新下车')
   return null
  })
  return loading
 }
 function arrive(revisit=false){
  s.manual=false
  if(!kitchen.active)posture("full",true)
  if(!revisit){s.todayKm+=400*d.leg-d.km;d.km=400*d.leg;s.fuel=d.upgrades.tires?10:0;d.station=d.leg}
  d.period=d.station===2?2:1
  d.vouchers++
  if(d.station===2){s.weather='clear';weather()}
  d.harvested=false;d.visit++;d.pool=drawPool(d);d.taken=[];d.ticket=true;d.fed=false;d.hint=0
  d.secret=d.run>1&&!d.silk&&(d.leg===2||Math.random()<.5)
  if(d.growth===2)d.growth=3
  focus=-1;driving(false);updateHome();prepare()
  audio.playSfx('chime')
  if(revisit)route()
  else toast('已停靠'+region().town+'。可以下车逛逛，也可以推窗摆摊。')
 }
 async function outside(){
  if(!d.station)return
  endStall();kitchen.reset();takeOff()
  if(!village){
   toast('正在驶入'+region().town+'…')
   if(!await prepare()||!d.station||s.scene!=='rv')return
   close()
  }
  village.spawn.set(0,1.55,16);village.yaw=0;village.pitch=-.086
  story.visit('meadow');save()
 }
 function home(){focus=-1;if(village)village.seat=null;story.visit('rv');updateHome();save()}
 const summaryIndex=()=>chapterPage(d)
 const book=(n=d.chapter)=>album(d,menu,n,sound)
 const atlas=fieldbook(context,detail,book)
 const pageAt=i=>journal(d,i,menu,sound)
 function depart(){
  endStall()
  if(s.fuel<100)return
  if(d.station===2)return summaryIndex()<0?finish():advance()
  d.period=1;d.leg=2;d.station=0;focus=-1;driving(true)
 }
 function finish(){
  if(summaryIndex()>=0)return pageAt(summaryIndex())
  if(!met(requirements(d)[0].slice(0,-1)))return goals()
  const photoCount=d.photos.filter(p=>(p.run??1)===d.run&&(p.chapter??0)===d.chapter).length
  d.pages.push({...chapterSummary(d),photoCount,made:d.made,maker:d.maker})
  save();pageAt(d.pages.length-1);compose(d.pages.at(-1),save)
 }
 function changeChapter(n,mode='advance'){
  endStall()
  kitchen.reset()
  if(mode==='visit'&&!d.returnTrip){
   d.returnTrip={chapter:d.chapter,drive:s.isDriving,fuel:s.fuel,weather:s.weather,ending:d.ending}
  }
  snapshot(d)
  const back=mode==='return'?d.returnTrip:null
  enterChapter(d,n)
  s.chapter=n;s.fuel=back?.fuel??100;s.weather=back?.weather??'clear'
  s.manual=false;weather();focus=-1;village?.unboard()
  if(back){
   d.returnTrip=null;d.ending=!!back.ending
   home();driving(!d.station&&back.drive)
   toast('回到原来的旅程 · '+region().town)
  }else if(mode==='visit'){
   d.station=d.leg=2;d.km=800;home();arrive(true)
  }else{
   d.station=0;d.period=1;home();driving(true);toast('第'+numerals[n]+'章　'+region().name)
  }
 }
 function advance(){
  if(!d.station||s.fuel<100)return
  if(d.returnTrip)return changeChapter(d.returnTrip.chapter,'return')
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
  s.chapter=0;s.fuel=100;s.weather='clear';weather();home();driving(true)
 }
 function goals(){
  const n=d.chapter,stars=d.stars[n]
  const choices=[]
  if(s.scene==='rv'&&d.station)choices.push(['从侧门下车',outside],['窗边摆摊',()=>use('stall')])
  if(hudAccess(d).decor)choices.push(['改造目录',shop])
  choices.push(['路线册',route])
  const note=stars?'可以安心启程':n===0?'点亮一星可提前启程，走完 800 公里也能出发。':'点亮一星就能启程'
  menu(region().town+' · 驿站星章',d.coins+' 旅币　·　'+note,choices,el=>{
   const box=document.createElement('div');box.className='star-card'
   requirements(d).forEach((list,i)=>{
    const row=document.createElement('section');box.append(row)
    const h=document.createElement('b')
    h.textContent='★'.repeat(i+1)+'  '+['安心启程','熟手咖啡车','满分驻留'][i]+'　'+(stars>i?'已领':i===2?souvenirs[n]:reward(n,i)+' 旅币'+(i?' · '+seals[n]:''))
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
   if(routeOpen(d,i)&&i!==d.chapter&&i!==d.returnTrip?.chapter)choices.push([r.town+'　'+('★'.repeat(d.stars[i])||'已到访'),()=>changeChapter(i,'visit')])
  }
  menu('沿途小镇','已启程的小镇可以免费回访。主线的泊位、里程和油量会替你留好。',choices.concat([['返回路线册',route]]))
 }
 function route(){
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
    task.textContent=advice(d);el.append(task)
  })
  resetEntry(route)
 }
 function advice(){
  if(d.ending)return '沿着石板路，推开家门。'
  if(d.returnTrip)return '正在回访 · 随时可以回到主线'
  if(!d.station)return d.leg===1?'到窗边坐一会儿，按 P 拍下第一张照片。':'再见到'+region().host+'时，天就快黑了。'
  if(d.chapter===0){
   if(routeOpen(d))return '章末手记已收录。'+(d.station===1?'可以直接去穗仓镇，也可以再走 400 公里，黄昏时回来。':'收好行李，随时可以出发。')
   if(quietAvailable(d))return '已经走完 800 公里，可以安静地启程。手记会自动收录，日后回访还能补领星章和津贴。'
   return '和朵央聊聊或找到两件风物，再卖出两杯饮品，就能提前启程。只想看风景的话，走完后半程也能出发。'
  }
  if(d.stars[d.chapter])return '★ 已点亮 · '+(d.chapter<4?'下一站 '+regions[d.chapter+1].town:'准备回家')
  return '☆  '+(requirements(d)[0].find(([ok])=>!ok)?.[1]||'安心启程')
 }
 function reflect(n){
  const texts=[
   ['不用请假的日出','五点钟，我习惯性地伸手摸手机。屏幕上一条消息也没有。\n\n拉开窗帘的时候，雪线刚好被太阳染红。不用请假，也不用报备，我可以站在这里看天慢慢亮起来。'],
   null,
   ['风很大的海边','“今晚又通宵改第七版了。你现在在哪儿呢？”\n\n我敲下一句“其实我也挺迷茫的”，又慢慢删掉。橘色的海面一直铺到天边。'],
   ['只为了开心','以前买东西时，总要算算划不划算。刚刚站在车里，我只想了一件事。\n\n明天一睁眼，就能看到自己挑的颜色了。']
  ]
  if(!texts[n]||d.events.includes(texts[n][0]))return
  const [title,body]=texts[n]
  event(title)
  menu(title,body,n===2?[['拍下海面 · 我在海边，风很大',()=>{capture();event('我给前同事回了一张海边的照片')}]]:[])
 }
 function rest(p){
  if(s.isDriving||s.manual)return toast('先暂停巡航，停稳后再休息。')
  takeOff()
  d.period=p
  if(p===0){s.day++;s.weather='clear';s.todayKm=0;weather()}
  s.curtainsClosed=false;$('btn-curtain').classList.remove('active')
  if(d.growth===2)d.growth=3
  $('day-label').textContent='第 '+s.day+' 天'
  posture('sit',true);sync();updateHome();audio.playSfx('chime');save()
  toast('第 '+s.day+' 天　·　'+periods[p])
  if(p===0)sunrise()
  if(d.station&&p===2&&d.chapter===2)reflect(2)
 }
 function sunrise(){
  if(d.station&&d.period===0&&d.chapter===0&&!d.ending)reflect(0)
 }
 function sound(n=d.chapter){
  if(!audio.masterEnabled){toast('声音已关闭，可回车后开启');return false}
  return audio.fieldRecording(n)
 }
 const {succulent,mug,listen,takeOff}=windowMemories(context,dialog,care,()=>use('tea'),setSound)
 function pet(){
  if(!d.cat||s.scene!=='rv')return
  const shy=hiding(d)
  posture(shy?'kittenBed':'kitten',true)
  const feed=d.petFed===s.day
  const choices=[['挠挠下巴',()=>{
   s.catHappyTimer=3;audio.playSfx('purr');event('橘猫把下巴搁在了我的手心。')
  }]]
  if(!feed)choices.unshift(['添一小碗猫粮',()=>{
   d.petFed=s.day
   posture('kittenFloor',true);s.catHappyTimer=5.1;audio.playSfx('purr')
   event('橘猫吃完饭，走过来蹭了蹭我的裤脚。')
   toast('它吃得很慢，最后一粒也没剩下。')
  }])
  choices.push(['回到车厢',()=>posture('full',true)])
  menu(d.cat,shy?'它从被角后探出小半张脸，悄悄打量着新家。':feed?'小碗已经见底。它挨着你的脚，呼噜呼噜。':'它把窗台上最暖和的一块地方留给了自己。',choices)
 }
 function care(){
  const choices=[['工位上的多肉',succulent],['旧粗陶马克杯',mug],['旧耳机',listen]]
  if(d.cat&&s.scene==='rv')choices.unshift(['看看'+d.cat+' · 喂食与抚摸',pet])
  if(d.found[2]||d.growth)choices.push([['播种' + region().items[2] + '','给花浇水','休息一会儿','压花做书签'][d.growth],()=>{
   if(d.growth===3){d.bookmark=true;d.growth=2;event('压了一枚' + region().items[2] + '书签')}
   else d.growth++
   updateHome();care()
  }])
  if(d.cat)choices.push(['梳毛',()=>{s.catHappyTimer=4;audio.playSfx('purr');event('给橘猫梳了毛')}],[d.follow?'让它留车':'带它散步',()=>{d.follow=!d.follow;care()}],['保存昵称',()=>{d.cat=$('petname').value.trim().slice(0,10)||d.cat;care()}])
  if(d.bookmark)choices.push(['把书签挂在窗边',()=>{d.hanging=true;updateHome()}])
  regions.forEach((r,i)=>{
   if((i===d.chapter?d:d.archives[i])?.found[3])choices.push(['回听 · '+r.items[3],()=>sound(i)])
  })
  menu('窗台日常',(d.cat?'橘猫 · '+d.cat:'棚下的小猫会等你。')+'\n'+(d.found[2]?['种子已留好','新芽等着浇水','下一站就会开花','' + region().items[2] + '开了'][d.growth]:'在花箱边寻找' + region().items[2] + '种。'),choices,el=>{
   if(d.cat){const input=document.createElement('input');input.id='petname';input.value=d.cat;el.append(input)}
  })
 }

 function detail(i,n=d.chapter){
  const a=n===d.chapter?d:d.archives[n],code=n*6+i,name=regions[n].items[i]
  const options=a.given.includes(i)?[]:[0,1,2].map(k=>['摆在窗边 '+(k+1),()=>{
   d.slots=d.slots.map(v=>v===code?null:v);d.slots[k]=code;updateHome();event('把'+name+'放在窗边')
  }])
  if(i===3)options.push(['听一听',()=>sound(n)])
  if(i===2&&n===d.chapter)options.push(['窗台种花',care])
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
 function interact(i=near,id){
  if(dialog.open)return
  if(village?.seat){village.seat=null;s.targetYaw=s.targetPitch=0;return}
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
  menu(d.ending?'故乡':'步行图 · '+region().town,'选择地点走近，按 E 互动。还可走到邮差和老人身边聊天。',[['回车',home],['百物志',()=>atlas()],['旅行手账',book]],el=>walkingMap(el,{data:d,player,near,focus,go:i=>{close();go(i)},name:town.name,visible:town.visible}))
  resetEntry(guide)
 }
 function tick(dt){
  if(resetting||!d.started||s.scene==='office')return
  document.body.classList.toggle('selling',!!counter.active)
  $('coins-readout').textContent=d.coins
  $('stars').textContent=(d.stars[d.chapter]?'★'.repeat(d.stars[d.chapter]):'☆')+' '+region().town+(d.station?' · '+periods[d.period]:'')
  if(d.station){
   const fill=$('fill-status')
   if(fill)fill.textContent=s.fuel===100?'已加满 · 可继续探索':'免费加油　'+Math.floor(s.fuel)+'%'
   if(s.fuel<100){
    s.fuel=Math.min(100,s.fuel+dt*100/45)
    if(s.fuel===100){audio.playSfx('chime');sync();save();if(fill&&dialog.open)route()}
   }
  }else if(!d.cruise){
   if(s.isDriving&&!dialog.open)d.introKm=Math.min(12,d.introKm+s.currentSpeedKmh*dt/180)
   if(d.introKm>=12)unlock()
  }else if(s.isDriving&&!dialog.open){
   const old=d.km
   d.km=Math.min(400*d.leg,d.km+s.currentSpeedKmh*dt/19.2)
   s.todayKm+=d.km-old
   s.fuel=100-(d.km-400*(d.leg-1))/4*(d.upgrades.tires?.9:1)
   if(400*d.leg-d.km<=60&&!warning){warning=true;prepare();toast('快到'+region().town+'了，路边已经能看见指示牌。')}
   if(400*d.leg-d.km>60)warning=false
   if(d.km>=400*d.leg)arrive()
   else if(Math.floor(old/160)!==Math.floor(d.km/160)){s.weather=[1,4].includes(Math.floor(d.km/160))?'rain':'clear';weather()}
  }
  clock+=dt
  if(clock>1){clock=0;save()}
  const km=Math.floor(d.km)
  $('journey').classList.toggle('approach',d.cruise&&!d.station&&400*d.leg-d.km<=60)
  if(d.station&&s.scene==='rv')$('btn-drive-toggle').textContent=s.fuel<100?'加油 '+Math.floor(s.fuel)+'%':d.leg===1?'准备出发':'路线册'
  $('odometer').textContent=(d.chapter*800+km)+' km';$('fuel-readout').textContent=Math.floor(s.fuel)+'%'
  $('distance').textContent=km+' / 800 km';$('progress').value=km
  $('chapter').textContent=d.ending?'故乡':'第'+numerals[d.chapter]+'章 · '+region().name
  $('chapter-line').textContent=d.station?'第 '+d.station+' 站　·　'+(s.fuel<100?'免费加油 '+Math.floor(s.fuel)+'%':'已加满，随时可以出发'):'前方 '+(400*d.leg-km)+' km　·　'+region().town
  $('arrive').textContent=d.station?'下车探索  ›':'前往下一站  ›'
  $('arrive').classList.remove('hidden')
  $('btn-stall').hidden=!d.station
  $('btn-stall').textContent=counter.active?'照看摊位':'窗边摆摊'
  bar.hidden=s.scene!=='meadow'
  if(!bar.hidden)bar.firstChild.textContent='步行图　·　油量 '+Math.floor(s.fuel)+'%'
 }
 let player
 function walk(t,camera,pos){
  player=pos
  village.draw(t,pos,camera,d,focus,dialog.open)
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
  kitchen=drinks(context)
  counter=stall({...context,brew:name=>kitchen.open(name),leaveKitchen:()=>kitchen.leave()})
  ready=true
  bar.innerHTML='<button>步行图</button><button>拍照</button><button>返回房车</button>'
  bar.firstChild.onclick=guide;bar.lastChild.onclick=home;bar.children[1].onclick=capture;bar.hidden=true
  $('arrive').onclick=()=>{if(s.scene==='rv')d.station?outside():arrive()}
  $('progress').max=800
  s.chapter=d.chapter
  if(!d.started)return story.visit('office')
  $('journal-count').textContent=d.photos.length
  s.fuel=d.fuel;s.day=d.day;s.weather=d.weather||'clear';weather()
  $('day-label').textContent='第 '+s.day+' 天'
  s.isDriving=!d.station&&d.drive
  s.scene='rv';sync();updateHome()
  if(d.station)await prepare()
  if(d.out&&d.station&&village)await outside();else home()
 }
 function photo(url){
  if(resetting)return
  const id=crypto.randomUUID?.()||Date.now()+'-'+Math.random()
  const record={url,id,run:d.run,chapter:d.chapter,place:s.scene==='meadow'?region().town:region().name}
  d.photos.push(record)
  photoStore(id,url).then(()=>{delete record.url}).catch(()=>toast('照片未能写入相册，请检查本机储存空间'))
  event('在'+(s.scene==='meadow'?region().town:'车窗边')+'拍了照片')
  $('journal-count').textContent=d.photos.length;save()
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
  sunrise,pet,
  get kitchen(){return kitchen},get counter(){return counter},
  get data(){return d},get village(){return village},get parked(){return !!d.station},get selling(){return !!counter?.active},get ending(){return d.ending},get meters(){return 1000*(d.chapter*800+d.km)},get evening(){return d.period===2},get period(){return d.period},
  get intro(){return !d.cruise},get km(){return d.cruise?d.km:d.introKm},get upgrades(){return d.upgrades},
  get nearTown(){return !d.station&&d.leg*400-d.km<=60},
  sunset(){if(d.station&&d.chapter===2&&d.period===2)reflect(2)},
  get watered(){return hydrated(d)},get stage(){return d.mood},get build(){return d.build},
  render(dt,t,scene){
   if(d.station)village?.board(scene,d,t)
   else village?.unboard()
   refs.animateDecor?.(t,d,s.weather)
   kitchen.update(dt,t);counter.update(dt,t)
  },
  begin(){
   if(!d.started){d.started=true;event('带上旧杯、多肉和耳机离开了写字楼')}
   if(!d.cruise){s.weather='rain';s.manual=true;weather()}
   updateHome()
  },
  panel(id){const fn={style:shop,map:route,packing:()=>atlas(),guest:care,journal:book,craft:()=>use('craft')}[id];if(fn){fn();return true}},
  weather,stamp(){
   if(s.scene==='meadow'&&!d.ending&&player&&village.distance(5,player)<=2.16&&left().includes(5))collect(5,points[5][2])
  }}
}
