import {regions} from './regions'
import {chapters} from './progress'

// The cabinet is a physical display. Moving a keepsake here never edits a page.
export function windowShelf({data:d,state:s,menu,posture,event,updateHome,audio},care){
 const indoors=()=>s.scene==='rv'
 const preview=mode=>el=>{
  if(!indoors())return
  el.dataset.keepsake=mode
  posture(mode,true)
 }
 const leave=['回到窗台日常',()=>{if(indoors())posture('sit',true);care()}]
 const seeds=()=>regions.map((_,i)=>i).filter(i=>chapters(d,i)?.found?.[2])
 const flower=i=>regions[i].items[2]
 function garden(){
  const choices=[],species=seeds()
  for(let i=0;i<(d.build?3:1);i++){
   const title=['一号盆','二号盆','三号盆'][i]+' · ',pot=d.pots[i]
   function sow(chapter){
    d.pots[i]={chapter,stage:1}
    updateHome();audio.playSfx('clack');garden()
   }
   if(!pot){
    if(species.length===1)choices.push([title+'播种'+flower(species[0]),()=>sow(species[0])])
    else if(species.length)choices.push([title+'选一包花种',()=>menu('留存的种子','挑一种喜欢的花。',[
     ...species.map(c=>[flower(c),()=>sow(c)]),['返回花槽',garden]
    ],preview('pots'))])
    continue
   }
   const name=flower(pot.chapter)
   if(pot.stage===1)choices.push([title+'给'+name+'浇水',()=>{
    pot.stage=2;audio.playSfx('pour');updateHome();garden()
   }])
   if(pot.stage===3)choices.push([title+'压花做书签',()=>{
    d.bookmark=true;pot.stage=2
    event('压了一枚'+name+'书签');audio.playSfx('chime');updateHome();garden()
   }])
  }
  const notes=Array.from({length:d.build?3:1},(_,i)=>{
   const pot=d.pots[i]
   return pot?flower(pot.chapter)+' · '+['','等水','新芽','盛开'][pot.stage]:'空盆'
  })
  const tip=!species.length&&!d.pots.some(Boolean)?'去镇上的花箱找一包种子吧。':
   d.pots.some(p=>p?.stage===2)?'下次停靠或在车里休息后，新芽就会开花。':'摘一朵压成书签，母株还会再开。'
  menu(d.build?'窗台三连花槽':'窗台种花',notes.join('　/　')+'\n'+tip,[...choices,leave],preview('pots'))
 }
 const itemName=code=>typeof code==='string'?code:regions[Math.floor(code/6)].items[code%6]
 function arrange(code,back){
  const here=d.slots.indexOf(code),name=itemName(code)
  const places=Array.from({length:d.build?6:3},(_,i)=>{
   const old=d.slots[i],label=(i<3?'窗边 ':'壁架 ')+(i%3+1)
   return [(here===i?'✓ ':'摆在')+label+(old!=null&&here!==i?' · 收起'+itemName(old):''),()=>{
    if(here!==i){
     if(here>=0)d.slots[here]=null
     d.slots[i]=code
     event('把'+name+'放在'+label);audio.playSfx('clack');updateHome()
    }
    arrange(code,back)
   }]
  })
  if(here>=0)places.push(['转动 45°',()=>{
   d.angles??={};d.angles[code]=((d.angles[code]||0)+1)%8
   updateHome();arrange(code,back)
  }],['收回柜中',()=>{d.slots[here]=null;updateHome();back()}])
  menu(name,'换下的物件会收好，随时可以再摆出来。',[...places,['返回',back]],preview(here>=3?'cabinet':'ledge'))
 }
 function display(){
  const items=[]
  for(let n=0;n<regions.length;n++){
   const record=chapters(d,n)
   if(!record)continue
   for(const i of Object.keys(record.found).map(Number))if(!record.given.includes(i))items.push(n*6+i)
  }
  const a=chapters(d,0)?.ranch
  if(a?.enamel)items.push('搪瓷杯')
  if(a?.stories.bottle)items.push('老奶瓶')
  if(a?.village.reward)items.push('旧铜铃挂件')
  if(a)items.push(...a.awards)
  if(d.gifts.includes('牧场奶糖'))items.push('牧场奶糖')
  const choices=items.map(code=>[(d.slots.includes(code)?'✓ ':'')+itemName(code),()=>arrange(code,display)])
  menu('布置车厢',items.length?'选一件纪念品，找个喜欢的位置。':'把旅途中的发现带回车里，就能摆在窗边。',[...choices,leave])
 }
 return {garden,arrange,display}
}
