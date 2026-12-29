import {setup} from './daily.js'
import {fare,supplies,newRanch,settleTown,discover,milkMenu} from './pasture.js'
import {chapterSummary,uniquePhotos} from './postscript.js'
import {regions} from './regions.js'
import {learnRecipe,learnRecipes,mastered,hot} from './recipes.js'

export const periods=['清晨','午后','黄昏','夜晚']
export const moods=['雨夜','初见天光','手心回暖','吹风透气','眼中有光','元气归家']
export const souvenirs=['牧场编织晴天娃娃','金穗挂饰','海湾贝壳风铃','车顶花篮','归乡封面印章']
// Purchase IDs also key chapter requirements. Only the mounting point changes.
const fixtures=['ornament','vinyl','chime','tapestry','nightlight']
export function decorSlot(kind,n){
 if(kind==='ornament')return fixtures[n]??kind
 return kind==='cloth'&&n===3?'bedding':kind
}
export const seals=['牧场花纹','麦穗烫金','海浪印记','干花压纹','树叶印记']
export const chapters=(d,i)=>d.chapter===i?d:d.archives[i]
export const chapterPage=(d,i=d.chapter)=>d.pages.findIndex(p=>(p.chapter??0)===i&&(p.run??1)===d.run)
// Chapter five starts at S4. The last change belongs to binding its page.
const afterChapter=[2,3,4,4,5]
// Let first-time visitors finish their first stop before opening the workshop.
export const workshopReady=d=>d.build>0||d.chapter>0||d.returnTrip?.chapter>0||
 (d.mood>=2&&(d.station>0||d.visit>1))
export const quietPass=(d,n=0)=>n===0&&!!d.pages[chapterPage(d,n)]?.quiet
export const routeOpen=(d,n=d.chapter)=>n===0?chapters(d,0)?.fareEarned>=fare:d.stars[n]>0
export const quietAvailable=d=>d.chapter===0&&d.cruise&&d.station>0&&!d.returnTrip&&routeOpen(d)&&chapterPage(d)<0
const canBindPasture=d=>d.chapter===0&&d.cruise&&d.station>0&&chapterPage(d)<0
function pasturePage(d,quiet,km=d.km){
 return {...chapterSummary({...d,km}),eventCount:d.events.length,quiet,made:d.made,maker:d.maker,automatic:true}
}
function bindPasture(d,quiet){
 d.mood=Math.max(d.mood,afterChapter[0])
 const page=pasturePage(d,quiet)
 if(quiet){
  page.title='雪线下的慢车'
  page.body='在铃溪镇歇脚，窗外的山影一点点拉长。'+(page.photoCount?'我拍下了路上的风景。':'')+'我在车里安静地看了一会儿。走过八百公里，才发觉今天没看过几次表。'
 }
 d.pages.push(page)
}
// A first-stop page can precede a workshop visit or a photo. Preserve the
// milestone distance and replace the object so a slow caption can't overwrite it.
function updatePasturePage(d){
 if(d.chapter!==0||d.returnTrip)return
 const index=chapterPage(d),page=d.pages[index]
 if(!page?.automatic||page.quiet)return
 if(page.made!==d.made||page.maker!==d.maker||page.eventCount!==d.events.length||
    Object.keys(page.found??{}).length!==Object.keys(d.found).length||
    page.photoCount!==uniquePhotos(d.photos.filter(p=>(p.run??1)===d.run&&(p.chapter??0)===0)).length){
  d.pages[index]=pasturePage(d,false,page.distance)
 }
}
export function leaveQuietly(d){
 if(!quietAvailable(d)||!canBindPasture(d))return false
 bindPasture(d,true)
 return true
}
function restoredMood(d){
 if(!d.cruise)return 0
 const home=d.finished||d.ending||d.returnTrip?.ending||d.stars[4]>0||chapterPage(d,4)>=0
 if(home)return 5
 // Old saves promoted players to S5 at the fourth star. Keep earlier
 // milestones when visiting a previous town, but repair that early bloom.
 const reached=Math.max(d.chapter,d.returnTrip?.chapter??0)
 const earned=d.stars.reduce((m,stars,n)=>stars||quietPass(d,n)?Math.max(m,afterChapter[n]):m,1)
 const previous=d.run>1&&d.mood===5?1:d.mood
 return Math.min(4,Math.max(previous,reached+1,earned))
}
export const newLeg=()=>({
 km:0,leg:1,station:0,pool:[],taken:[],found:{},miss:Array(6).fill(0),given:[],events:[],visit:0,
 ticket:false,vouchers:0,met:false,made:'',stage:0,project:null,maker:'',clerkMet:false,sorted:false,watered:false,
 posted:false,harvested:false,fish:[],storyBeat:0,fed:false,delivery:0,hint:0,secret:false,silk:false,
 ranch:newRanch(),friendship:{},fareEarned:0,supplies:supplies(),townMemory:{},toolsSorted:false,period:1,sales:0,salesS:0,newSales:0,customSales:0,advancedS:0,mirrorServed:false
})
export const hydrated=d=>Boolean(d.succulentWatered||d.mood>=2||d.chapter>=1||d.stars?.[0]>0)
export function restore(saved={}){
 const migrate=obj=>({ ...newLeg(),period:obj.station===2?2:1,vouchers:obj.ticket?1:0,...obj })
 const d={...migrate(saved),chapter:0,archives:{},run:1,goods:[],slots:[],pages:[],photos:[],follow:true,day:1,
  drinks:{},gifts:[],purchases:[],fuel:100,drive:true,coins:0,build:0,decor:[],worn:{},recipes:[],mood:0,stars:[0,0,0,0,0],
  relaxed:false,renovations:0,cruise:!!saved.started,...saved}
 d.archives={...d.archives}
 d.upgrades={bar:1,coffee:1,tea:1,ice:false,scale:false,sink:false,...saved.upgrades}
 d.pots??=d.growth?[{chapter:d.chapter,stage:d.growth}]:[]
 delete d.growth
 d.worn={...saved.worn}
 for(const kind of ['ornament','cloth']){
  const n=d.worn[kind],slot=decorSlot(kind,n)
  if(slot!==kind){
   d.worn[slot]??=n
   delete d.worn[kind]
  }
 }
 for(const [i,old] of Object.entries(d.archives))d.archives[i]=migrate(old)
 if(d.archives[0]&&saved.archives[0].fareEarned==null&&d.chapter>0)d.archives[0].legacyVisit=true
 // Separate the old shared relationship table by home town.
 if(saved.friendship&&saved.fareEarned==null){
  for(const [i,r] of regions.entries()){
   const leg=chapters(d,i)
   if(!leg)continue
   leg.friendship={...Object.fromEntries(Object.entries(saved.friendship).filter(([id])=>id===r.host||id===r.clerk||id.startsWith(r.town))),...leg.friendship}
  }
 }
 // Keep previously bound volumes and road progress unlocked on legacy saves.
 for(let i=0;i<5;i++){
  if(!saved.stars&&!quietPass(d,i)&&(chapterPage(d,i)>=0||i<d.chapter))d.stars[i]=1
  const town=chapters(d,i)
  if((i>0||!Array.isArray(saved.recipes))&&(town?.met||town?.clerkMet))learnRecipes(d,i)
 }
 const pasture=chapters(d,0)
 settleTown(pasture)
 setup(d)
 if(pasture){
  for(const [i,role] of ['shepherd','shopkeeper'].entries()){
   const key='铃溪镇·'+['朵央','绫姨'][i],old=d.stallBook?.regulars?.['铃溪镇·'+role]
   if(old)d.stallBook.regulars[key]??=old
   const value=pasture.friendship[key.slice(4)]
   if(value!=null)pasture.friendship[key]??=value
  }
 }
 if(pasture?.townMemory?.pickedBefore||pasture?.harvested||d.orchardFruits?.includes('红苹果'))learnRecipe(d,'果汁')
 // Saves from the original tutorial counted the city viaduct as pasture mileage.
 if(!d.started)d.hudVersion=1
 if(!d.cruise){
  d.introKm=Math.max(0,Math.min(12,d.introKm??d.km))
  d.km=0;d.fuel=100
 }
 d.mood=restoredMood(d)
 d.succulentWatered=hydrated(d)
 if(d.mugMemory&&!d.mugDrink&&hot(d.lastDrink))d.mugDrink=d.lastDrink
 return d
}
export function bloomPots(d){
 for(const pot of d.pots){
  if(pot?.stage!==2)continue
  pot.stage=3
  const note='窗台上开了'+regions[pot.chapter].items[2]
  if(!d.events.includes(note))d.events.push(note)
 }
}
export function requirements(d,n=d.chapter){
 const a=chapters(d,n)??newLeg(),u=d.upgrades,r=regions[n]
 const amount=Object.keys(a.found).length
 const orders=[2,2,3,3,1][n],perfect=[2,3,3,4,4][n]
 const owns=k=>d.decor.includes(n+'-'+k)
 const basic=[
  [a.met||(n!==4&&amount>=2),'和'+r.host+'说说话'+(n===4?'':'，或点亮 2 件风物')],
  n===4?[a.mirrorServed,'在窗边为过路的年轻人递一杯热饮']:[a.sales>=orders,'窗边售出 '+Math.min(orders,a.sales)+' / '+orders+' 杯饮品']
 ]
 if(n===1)basic.push([a.newSales>0,'卖出一杯穗仓镇新饮品'],[d.renovations>0,'添置一件设备或装修房车'])
 if(n===2)basic.push([a.customSales>0,'接待一单定制饮品'])
 if(n===3)basic.push([d.build>=1,'请工匠完成一次硬装'])
 basic.push([chapterPage(d,n)>=0,n===0?'达成后自动收录章末手账':'第二站收好本章手账'])
 if(!n){
  const b=a.ranch
  const expert=[[b.work.milk&&b.work.cream,'挤奶并分离奶油'],[b.work.shear&&b.work.spin&&b.handmade,'剪毛、纺线并织带'],[milkMenu.filter(k=>b.receipts[k]).length>=2,'售出两种当地奶饮']]
  const collector=[[b.ending,'完成《第一声牧铃》'],[b.handmade,'亲手织带'],[d.slots.some(k=>Number.isInteger(k)&&k>=0&&k<6||['老奶瓶','旧铜铃挂件','牧场奶糖',...b.awards].includes(k))||d.goods.includes(2),'陈列一件本地纪念物']]
  return [basic,expert,collector]
 }
 const expert=[
  [a.salesS>=perfect&&(n!==4||a.advancedS>0),'售出 '+Math.min(a.salesS,perfect)+' / '+perfect+' 杯 S 级饮品'+(n===4?'，含拿铁或摩卡':'')],
  [[d.decor.some(id=>!id.endsWith('-ornament')),d.build>=1,u.coffee>=2||u.ice||u.tea>=2,u.bar>=2,u.coffee>=3][n],
   ['添置一款涂料或软装','完成暖木观景改装','升级咖啡机或冷饮吧台','升级延伸吧台','装上三级咖啡机'][n]]
 ]
 if(n!==4)expert.unshift([mastered(d,n),'学会本镇菜单'])
 const collector=[
  [amount===6,'点亮 '+amount+' / 6 件风物'],
  [[!!a.made,owns('shell')&&owns('wall')&&owns('ornament'),owns('shell')&&owns('ornament'),owns('cloth')&&owns('ornament'),d.build>=3][n],
    ['完成朵央的织带','集齐暖麦杏黄、胡桃木护墙板和留声机','收下海雾浅蓝和玻璃风铃','收下碎花棉被和干花挂毯','完成星空梦想房车'][n]]
 ]
 return [basic,expert,collector]
}
export const reward=(n,i)=>[40+n*20,[60,80,100,120,150][n],0][i]
export const met=checks=>checks.every(([ok])=>ok)
export function progress(d){
 const notices=[]
 if(!d.chapter&&d.station)discover(d,notices)
 // In the pasture the two hosts teach separate recipes during their own introductions.
 if(d.chapter>0&&(d.met||d.clerkMet)){
  const names=learnRecipes(d)
  if(names.length){
   const line='在'+regions[d.chapter].town+'学会了'+names.join('和')
   d.events.push(line);notices.push(line)
  }
 }
 // Create the page and award the star in one save, whichever of the
 // conversation, discoveries or sales supplied the final requirement.
 if(canBindPasture(d)&&(d.stars[0]>0||met(requirements(d,0)[0].slice(0,-1))))bindPasture(d,false)
 else updatePasturePage(d)
 for(let n=0;n<5;n++){
  const a=chapters(d,n)
  if(!a)continue
  const tasks=requirements(d,n)
  while(d.stars[n]<3&&met(tasks[d.stars[n]])){
   const i=d.stars[n]++,grant=reward(n,i)
   d.coins+=grant
   if(!i)d.mood=Math.max(d.mood,afterChapter[n])
   const message=regions[n].town+'  '+'★'.repeat(i+1)+(grant?'　+'+grant+' 旅币':'')+(i?' · '+(i===1?seals:souvenirs)[n]:'')
   notices.push(message)
  }
 }
 if(d.coins>=40||d.stars[0])d.decorOpen=true
 return notices
}
export function snapshot(d){
 const copy={}
 for(const k of Object.keys(newLeg()))copy[k]=d[k]
 d.archives[d.chapter]=copy
}
export function enterChapter(d,n){
 Object.assign(d,newLeg(),d.archives[n]||{},{chapter:n,ending:false})
 delete d.archives[n]
}
