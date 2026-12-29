import {group,block,egg,disk,PI} from './studio'
const wood='#a3613d',gold='#ddaa5a',paper='#fff2d1',pine='#28665b'
export const places=['冰箱','厨房吊柜','床底储物箱','纪念品展示柜']
export const fixtures=[[-.81,.46,-1.97],[-1.03,1.78,-1.45],[0,.42,2.43]]
function model(root,id){
 if(['milk','bottle','cream'].includes(id)){
  disk(root,paper,0,.063,0,.045,.126)
  disk(root,paper,0,.142,0,.045,.034,.023)
  disk(root,'#a7422f',0,.169,0,.026,.021)
  disk(root,pine,0,.07,0,.046,.037)
  egg(root,paper,0,.07,.046,.013)
 }else if(id==='egg'){
  egg(root,'#e9b68a',0,.054,0,.042,.056,.04)
  disk(root,paper,0,.014,0,.038,.028,.046)
 }else if(['beans','flowers','toast'].includes(id)){
  block(root,id==='flowers'?'#a76775':id==='toast'?gold:wood,0,.075,0,.1,.15,.08,.018)
  block(root,gold,0,.15,0,.104,.018,.04)
  block(root,paper,0,.073,.04,.072,.072,.008)
  egg(root,pine,0,.073,.045,.018,.025,.005)
 }else if(['spun','plain','wool','raw','wet','yarn'].includes(id)){
  for(let i=-3;i<=3;i++)egg(root,id==='spun'?pine:paper,i*.015,.065,0,.034,.066-.002*i*i,.051)
  block(root,wood,0,.065,0,.033,.135,.107,.01)
 }else if(id==='cup'){
  disk(root,pine,0,.061,0,.04,.122,.053);disk(root,paper,0,.124,0,.055,.018)
 }else{
  block(root,id==='butter'?'#ffdc70':paper,0,.045,0,.114,.085,.11,.014)
  block(root,id==='food'?pine:gold,0,.089,0,.121,.019,.115,.006)
 }
}
export function pantryView(rv){
 const doors=fixtures.map(([x,y,z],i)=>{
  const g=group(rv,x,y,z)
  g.rotation.y=i===2?PI:PI/2
  g.userData.action='store'+i
  const shade=i===0?'#cfddd2':wood
  block(g,i===0?'#719695':'#532f22',0,0,0,.84,.61,.03)
  for(const s of [-1,1])block(g,shade,s*.416,0,.104,.03,.64,.235)
  for(const j of [-1,0,1])block(g,shade,0,j*.307,.104,.85,.023,.235)
  if(i!==1)block(g,'#423a2c',0,-.386,.09,.79,.158,.19,.012)
  else for(const x of [-.35,.35])block(g,wood,x,.385,.094,.055,.18,.16)
  const door=group(g,-.425,0,.23)
  block(door,i===0?'#86bcb0':'#c48c56',.425,0,0,.86,.65,.048,.017)
  block(door,gold,.759,.088,.035,.024,.24,.041,.008)
  const contents=group(g)
  return {g,door,contents}
 })
 const stove=group(rv,-1.09,.922,-2.53)
 stove.userData.action='cook'
 disk(stove,'#343635',0,0,0,.136,.035)
 disk(stove,'#b75838',0,.024,0,.11,.045,.133)
 disk(stove,'#493938',0,.047,0,.12,.006)
 block(stove,wood,.188,.042,0,.21,.032,.048,.013)
 const cache=new Map()
 return {
  show(i,rows){
   const slot=doors[i]
   if(!slot)return
   slot.contents.clear()
   let k=0
   for(const row of rows)for(let j=0;j<row.n&&k<10;j++,k++){
    const id=row.id+'-'+k
    if(!cache.has(id)){const item=group(slot.contents);model(item,row.id);cache.set(id,item)}
    const obj=cache.get(id)
    slot.contents.add(obj)
    obj.position.set((k%5-2)*.155,k>=5?-.29:.013,.122)
   }
   slot.contents.userData.units=k
  },
  update(show,index){
   stove.visible=show
   doors.forEach(({g,door,contents},i)=>{
    g.visible=show
    door.rotation.y=i===index?-1.72:0
    contents.visible=i===index
   })
  }
 }
}
