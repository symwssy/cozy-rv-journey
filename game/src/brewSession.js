import {book,recipeFor,pastureLatte} from './recipes.js'

// Each saved stage carries its own step names. A parked apple press can be
// resumed elsewhere, even if the other town has an extra step for ice.
const original={
 手冲咖啡:['load','grind','filter','water','heat','brew','serve'],
 花茶:['flowers','water','heat','infuse','serve'],
 果汁:['slice','press','strain','serve'],
 柠檬汽水:['slice','press','ice','soda','serve']
}
export function freshStage(d,name){
 const recipe=recipeFor(d,name)
 return {step:0,progress:0,marks:[],readings:{},mods:[],actions:recipe.steps,fruit:recipe.fruit??null}
}
export function prepareBrew(d){
 d.drinks??={}
 const brew=d.brew??={}
 const stages=brew.stages??={}
 for(const [name,s] of Object.entries(stages)){
  if(!Object.hasOwn(book,name)||!s){delete stages[name];continue}
  const next=freshStage(d,name)
  const old=s.actions??(!s.marks&&original[name]||book[name].steps)
  const action=old[s.step]
  if(!Number.isInteger(s.step)||!action){stages[name]=next;continue}
  let target=action
  if(name===pastureLatte&&d.chapter===0){
   if(action==='tamp'&&!next.actions.includes('tamp'))target='extract'
   if(action==='serve')target='art'
  }
  if(!s.actions&&name==='花茶'&&d.chapter===0&&target==='flowers')target='water'
  if(!s.actions&&!s.marks&&name==='手冲咖啡'&&target==='filter')target='water'
  if(target==='ice'&&!next.actions.includes('ice'))target='serve'
  const step=next.actions.indexOf(target)
  if(step<0){stages[name]=next;continue}
  const updated={...next,...s,step,actions:next.actions}
  if(name===pastureLatte&&d.chapter===0){
   if(!(d.stars?.[0]>=2))delete updated.pattern
   if(action==='serve'&&updated.readings.art!=null){
    // The old cup had an extra pour after the foam. Re-grade the replacement art step once.
    updated.readings={...updated.readings}
    delete updated.readings.art
    updated.marks=updated.marks.slice(0,-1)
   }
  }
  updated.progress=target===action&&Number.isFinite(s.progress)?Math.min(1,Math.max(0,s.progress)):0
  if(name==='果汁'&&d.chapter===0&&!s.actions)updated.fruit=next.fruit
  // A flower already in the pot should not be charged a second time.
  if(name==='花茶'&&d.chapter===0&&!s.actions&&['water','heat'].includes(action))updated.prepped=true
  stages[name]=updated
 }
 if(!Object.hasOwn(stages,brew.active))brew.active=null
 if(!Object.hasOwn(stages,brew.spill?.name))delete brew.spill
 if(!Object.hasOwn(book,brew.pending?.name))delete brew.pending
 return brew
}

export const toolFor={
 warm:'brewKettle',sieve:'brewCarafe',whip:'brewPitcher',cap:'brewCup',
 load:'brewBoard',grind:'brewGrinder',water:'brewSink',heat:'brewKettle',
 filter:'brewCarafe',bloom:'brewCarafe',brew:'brewKettle',serve:'brewCup',
 flowers:'brewBoard',infuse:'brewCarafe',slice:'brewBoard',press:'brewCarafe',
 strain:'brewCarafe',extract:'brewEspresso',tamp:'brewEspresso',steam:'brewEspresso',
 milk:'brewPitcher',art:'brewCup'
}
export const prepFor={filter:'顺手装粉',flowers:'投入干花',milk:'顺手添奶'}
export const washing=['倒进废水槽','冲洗器具','擦干台面']
export const clamp=n=>Math.max(0,Math.min(1,n))
export const ease=t=>t*t*(3-2*t)
