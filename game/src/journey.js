import {regions,numerals} from './regions'
import {office} from './office.js'
import './office.css'
const byId=id=>document.getElementById(id)
const steps=[
  ['rise','起身环顾','晚上九点四十。整层楼只剩我头顶这盏灯还亮着。'],
  ['notice','阅读裁员通知书','键盘前面，那张纸还摊着。'],
  ['cup','收起马克杯','一到加班，就用它冲一袋速溶。杯底那圈印子，怎么也洗不掉。'],
  ['leaves','收起小多肉','连一盆最耐活的多肉，我都差点养死了。'],
  ['phones','收起旧耳机','有时连歌都没放。只是戴着，想让四周安静一点。'],
  ['badge','留下工牌','把工牌放在通知书上。'],
  ['carton','抱起搬家纸箱','三年零四个月的东西，一个纸箱就装完了。'],
  ['exit','推门离开','抱稳纸箱，从右边的过道走到玻璃门前。']
]
export function journey({trip,audio,state,features,world,time,changeRoute,onChange,toast}){
  const places={},marker=byId('target'),paper=byId('paper'),reading=byId('reading')
  let place=null,step=0,near=false,leaving=false,lookAtTarget=null
  const current=()=>steps[step]
  const modal=()=>trip.dialog.open||!reading.classList.contains('hidden')||(state.scene==='office'&&(leaving||place?.busy))
  function visit(id){
    // The office can only be left by completing the final door interaction.
    if(state.scene==='office' && id!=='office' && !(id==='rv' && leaving && current()[0]==='exit'))return
    if(!['office','rv','meadow'].includes(id))return
    lookAtTarget=null
    reading.classList.add('hidden')
    features.closePanel()
    state.scene=id
    document.body.dataset.scene=id
    step=0;near=false;leaving=false
    marker.hidden=true
    if(id==='rv'){
      place=null
      trip.begin()
    }else if(id==='meadow'){
      place=trip.village
      byId('act').textContent=trip.ending?'终章  /  故乡':'第'+numerals[state.chapter]+'章  /  '+regions[state.chapter].town
      byId('scene-title').textContent=trip.ending?'推开家门':regions[state.chapter].name

    }else{
      place=places[id]??=office()
      place.reset()
      byId('act').textContent='序 章　 /　 21 : 40'
      byId('scene-title').textContent='工位上的最后一个雨夜'
      byId('task').textContent=current()[2]
    }
    onChange(place)
    byId('canvas-container').animate([{opacity:.04},{opacity:1}],{duration:860})
  }
  function readNotice(){
    reading.classList.remove('hidden')
    paper.innerHTML=`<small>人力资源部　 /　 人事通知 <span>No. 0317</span></small>
      <h2>解除劳动合同通知书</h2>
      <p>因公司业务调整，您所在的岗位将被撤销。请于今日完成工作交接，将工牌留在桌面。</p>
      <p>感谢您过去三年零四个月的付出。</p>
      <p class="signature">人力资源部 <span aria-hidden="true">人事专用</span></p>
      <hr>
      <p class="reflection">三年零四个月。HR 说“不是你不够努力，只是业务调整”——可我还是忍不住想，是不是我真的不够好。</p>
      <button>放回桌上，收拾东西　→</button>`
    paper.scrollTop=0
    paper.querySelector('button').onclick=next
    paper.animate([{opacity:0,transform:'rotateX(30deg) translateY(54px)'},{opacity:1,transform:'none'}],{duration:410})
  }
  window.addEventListener('keydown',e=>{
    if(state.scene!=='office'||reading.classList.contains('hidden')||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
    if(e.code!=='KeyE'&&e.code!=='Enter')return
    e.preventDefault();e.stopImmediatePropagation()
    next()
  },true)
  function next(){
    reading.classList.add('hidden')
    near=false
    step++
    byId('task').textContent=current()[2]
  }
  function depart(){
    const fade=document.createElement('div')
    fade.id='departure'
    fade.textContent='楼下，那辆二手房车还停在雨里。'
    document.body.append(fade)
    setTimeout(()=>{if(leaving){audio.playSfx('clack');visit('rv')}},1650)
    setTimeout(()=>fade.remove(),3350)
  }
  function act(id=current()[0]){
    if(!place||modal())return
    if(state.scene==='meadow')return trip.interact(undefined,id)
    if(id!==current()[0])return toast('先'+current()[1]+'。')
    if(id!=='rise'){
      if(lookAtTarget)return lookAtTarget()
      if(!near)return toast(id==='exit'?'按 WASD 移动，沿右侧绿灯走到玻璃门前，再按 E 推门。':'再靠近一点。')
    }
    marker.hidden=true
    byId('hover-hint').classList.add('hidden')
    if(id==='notice')return readNotice()
    if(['rise','carton','exit'].includes(id))state.targetYaw=state.targetPitch=state.targetFovOffset=0
    if(id==='carton')audio.playSfx('pack')
    if(id==='exit'){
      leaving=true
      byId('task').textContent='门外的雨，一点也没小。'
      audio.prologue('door')
    }
    place.act(id,()=>{
      audio.playSfx('clack')
      byId('task').textContent='以后不用再刷卡了。也好，反正明天也没地方可去。'
    })
  }
  function update(dt,t,camera,pos){
    if(state.scene==='meadow')return trip.walk(t,camera,pos)
    const done=place.update(dt,t,pos,camera)
    if(done==='exit')return depart()
    if(done)next()
    if(modal())return
    const [id,title]=current(),anchor=place.anchors[id]
    const projected=anchor.clone().project(camera)
    const off=projected.z>1||Math.abs(projected.x)>.91||Math.abs(projected.y)>.83
    const atDoor=id==='exit'&&Math.abs(pos.x-anchor.x)<.86&&Math.abs(pos.z-anchor.z)<1.97
    near=id==='rise'||(id==='exit'?atDoor:pos.distanceTo(anchor)<1.85&&!off)
    if(id==='exit'){
      const text=atDoor?'推开门吧。':Math.abs(pos.x-anchor.x)<.48?'沿着过道，按 W 往玻璃门走。':
       pos.x>anchor.x?'往左走一点，回到亮着绿灯的过道。':'按 D 往右走，绕过工位隔板。'
      if(byId('task').textContent!==text)byId('task').textContent=text
    }
    lookAtTarget=off&&!near?()=>{
      const d=anchor.clone().sub(pos)
      const yaw=Math.atan2(-d.x,-d.z)-place.yaw
      state.targetYaw+=Math.atan2(Math.sin(yaw-state.targetYaw),Math.cos(yaw-state.targetYaw))
      state.targetPitch=Math.atan2(d.y,Math.hypot(d.x,d.z))-place.pitch
    }:null
    const text=lookAtTarget?'点击转向 · '+title:(near?'E　':'走近 · ')+title
    if(marker.textContent!==text)marker.textContent=text
    if(marker.dataset.step!==id)marker.dataset.step=id
    marker.hidden=false
    marker.classList.toggle('near',near)
    marker.style.left=off?'50%':Math.min(innerWidth-99,Math.max(99,(projected.x+1)*innerWidth/2))+'px'
    marker.style.top=off?'23%':Math.min(innerHeight-124,Math.max(86,(1-projected.y)*innerHeight/2))+'px'
  }
  marker.onclick=()=>act()
  return {visit,act,modal,update,get place(){return place},get target(){return current()[0]}}
}
