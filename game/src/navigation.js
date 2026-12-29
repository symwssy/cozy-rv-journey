import * as T from 'three'
import {V} from './studio.js'

export function navigation({canvas,camera,state,postures,story,features,actions,trigger,rvGroup,posture,zen,capture,drive,trip}){
  const keys=new Set(), walker=V()
  const hint=document.getElementById('hover-hint')
  const ray=new T.Raycaster(), pointer=new T.Vector2()
  const cabin={
    bounds:[-1.17,1.17,-3.55,2.22],
    obstacles:[[-1.6,-.61,-2.79,-.41],[-1.6,-.83,.46,2.6],[.281,1.6,-1.416,1.78],[-.062,.667,-.406,.406],[.811,1.6,-2.8,-1.41],[-1.6,-.21,-4.6,-2.62],[.21,1.6,-4.6,-2.62]]
  }
  const targetRotation=new T.Quaternion(), base=new T.Euler(0,0,0,'YXZ')
  let drag=null,phase=0
  const atBench=()=>trip.selling||trip.kitchen?.active
  canvas.style.touchAction='none'
  function reset(place){
    keys.clear()
    drag=null
    hint.classList.add('hidden')
    state.lookYaw=state.lookPitch=state.targetYaw=state.targetPitch=state.fovOffset=state.targetFovOffset=0
    walker.copy(place?.spawn||postures.full.pos)
    camera.position.copy(walker)
    if(place?.gridPitch){camera.position.x*=place.gridPitch;camera.position.z*=place.gridPitch}
    moveCamera(1,0,0)
  }
  function moveCamera(dt,t,bob){
    const place=story.place, walking=!!place||state.camMode==='full'
    const pose=postures[state.camMode]
    if(place)base.set(place.seat?.pitch??place.pitch,place.seat?.yaw??place.yaw,0,'YXZ')
    else{
      const d=pose.look.clone().sub(pose.pos)
      base.set(Math.atan2(d.y,Math.hypot(d.x,d.z)),Math.atan2(-d.x,-d.z),pose.roll,'YXZ')
    }
    const damp=(a,b,k=12)=>T.MathUtils.damp(a,b,k,dt)
    state.lookYaw=damp(state.lookYaw,state.targetYaw)
    state.targetPitch=T.MathUtils.clamp(state.targetPitch,-1.49-base.x,1.49-base.x)
    state.lookPitch=damp(state.lookPitch,state.targetPitch)
    base.y+=state.lookYaw
    base.x=T.MathUtils.clamp(base.x+state.lookPitch,-1.5,1.5)
    targetRotation.setFromEuler(base)
    const x=+keys.has('KeyD')-keys.has('KeyA'),z=+keys.has('KeyS')-keys.has('KeyW')
    const moving=walking&&(x||z)&&!story.modal()&&!features.activePanel
    if(moving){
      if(place?.seat){place.seat=null;state.targetYaw=state.targetPitch=0;return}
      const {bounds:[xmin,xmax,zmin,zmax],obstacles}=place||cabin
      const delta=V(x,0,z).normalize().applyAxisAngle(V(0,1,0),base.y).multiplyScalar((place?(keys.has("ShiftLeft")?4.6:2.56):1.34)*dt/(place?.gridPitch||1))
      const allowed=(x,z)=>!obstacles.some(([l,r,b,f])=>x>l&&x<r&&z>b&&z<f)
      const nx=T.MathUtils.clamp(walker.x+delta.x,xmin,xmax)
      const nz=T.MathUtils.clamp(walker.z+delta.z,zmin,zmax)
      if(allowed(nx,walker.z))walker.x=nx
      if(allowed(walker.x,nz))walker.z=nz
      phase+=dt*10
    }
    if(place?.step&&!story.modal())place.step(walker,dt,moving,state)
    const pos=(place?.seat?.eye||(walking?walker:pose.pos)).clone()
    if(place?.gridPitch){pos.x*=place.gridPitch;pos.z*=place.gridPitch}
    pos.y+=bob+(moving?Math.sin(phase)*.018:0)
    if(place?.snap){camera.position.copy(pos);place.snap=false}
    camera.position.lerp(pos,1-Math.exp(-dt*(place?.seat?5:walking?15:atBench()?12:6)))
    camera.quaternion.slerp(targetRotation,1-Math.exp(-dt*(place?.seat?5:13)))
    camera.fov=damp(camera.fov,T.MathUtils.clamp((place?64:pose.fov)+state.targetFovOffset,19,88),7)
    // Keep the object in the unobscured portion of a close-up, on phones too.
    const inspect=trip.dialog.open&&trip.dialog.dataset.keepsake
    const side=innerWidth>740
    const dx=inspect&&side?Math.min(204,innerWidth*.2):0
    const dy=inspect&&!side?innerHeight*.19:0
    if(inspect)camera.setViewOffset(innerWidth,innerHeight,dx,dy,innerWidth,innerHeight)
    else if(camera.view?.enabled)camera.clearViewOffset()
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  function hit(x,y){
    pointer.set(2*x/innerWidth-1,1-2*y/innerHeight)
    ray.setFromCamera(pointer,camera)
    const root=story.place?.scene||rvGroup
    const hits=ray.intersectObject(root,true)
    let glass=null
    outer:for(const {object} of hits){
      if(!object.isMesh)continue
      let action=null
      for(let o=object;o;o=o.parent){
        if(!o.visible)continue outer
        action??=o.userData.action
      }
      if(action==='window'){glass=action;continue}
      if(action)return action
      if(!object.material.transparent)break
    }
    return glass
  }
  function interact(x,y){
    if(state.manual&&trip.intro)return
    const id=hit(x,y)
    if(!id)return
    if(atBench()&&!/^(brew|stall)/.test(id))return
    if(state.manual&&id!=='drive')return
    if(story.place)story.act(id)
    else trigger(id,x,y)
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||story.modal())return
    canvas.setPointerCapture(e.pointerId)
    hint.classList.add('hidden')
    if(atBench()&&state.zenMode)return
    const x=e.clientX,y=e.clientY
    if(trip.kitchen?.active){
      drag={id:e.pointerId,kind:'brew'}
      trip.kitchen.pointer(e,hit(x,y),camera)
      return
    }
    drag={id:e.pointerId,x,y,moved:0,kind:trip.selling&&trip.counter.dragStart(x,y,camera)?'cup':'view'}
  })
  canvas.addEventListener('pointermove',e=>{
    const x=e.clientX,y=e.clientY
    if(drag){
      if(drag.id!==e.pointerId||drag.kind==='brew')return
      if(drag.kind==='cup')return trip.counter.dragMove(x,y,camera)
      const dx=x-drag.x,dy=y-drag.y
      drag.moved+=Math.hypot(dx,dy)
      drag.x=x;drag.y=y
      if(atBench())return
      state.targetYaw-=dx*.0043
      state.targetPitch-=dy*.0036
      return
    }
    if(state.zenMode||story.modal()||state.manual)return
    const id=hit(x,y)
    canvas.style.cursor=id?'pointer':'grab'
    hint.classList.toggle('hidden',!id||atBench())
    if(!id||atBench())return
    hint.textContent=actions[id]||"互动"
    hint.style.left=T.MathUtils.clamp(x,92,innerWidth-92)+'px'
    hint.style.top=Math.max(50,y)+'px'
  })
  canvas.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return
    if(drag.kind==='brew')trip.kitchen.up(e.pointerId)
    else if(drag.kind==='cup')trip.counter.dragEnd(e.clientX,e.clientY,camera,false)
    else if(drag.moved<7)interact(e.clientX,e.clientY)
    drag=null
  })
  function cancelDrag(){
    if(drag?.kind==='cup')trip.counter.dragEnd(0,0,camera,true)
    if(drag?.kind==='brew')trip.kitchen.pause()
    drag=null
  }
  canvas.addEventListener('pointercancel',cancelDrag)
  canvas.addEventListener('lostpointercapture',cancelDrag)
  canvas.addEventListener('pointerleave',()=>hint.classList.add('hidden'))
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    if(atBench())return
    state.targetFovOffset=T.MathUtils.clamp(state.targetFovOffset+e.deltaY*.019,-24,20)
  },{passive:false})
  window.addEventListener('blur',()=>{keys.clear();cancelDrag()})
  window.addEventListener('keyup',e=>{
    keys.delete(e.code)
    if(trip.kitchen?.active)trip.kitchen.up(e.code)
  })
  window.addEventListener('keydown',e=>{
    if(story.modal()||e.ctrlKey||e.metaKey||e.altKey)return
    if(atBench()){
      if(e.target.matches?.('select,input')&&e.code!=='Escape')return
      if(['Space','ArrowUp','Tab','Escape','KeyE','KeyQ'].includes(e.code))e.preventDefault()
      if(e.repeat)return
      if(e.code==='KeyH'||state.zenMode&&e.code==='Escape'){cancelDrag();zen();return}
      if(state.zenMode)return
      if(e.code==='KeyP'||e.code==='KeyC')return capture()
      if(trip.kitchen.active)return trip.kitchen.key(e.code)
      return trip.counter.key(e.code)
    }
    if(e.code==='Space'&&!story.place)e.preventDefault()
    if(e.repeat)return
    if(e.code==='Escape'&&features.activePanel)return
    if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft'].includes(e.code)){
      if(features.activePanel)return
      if(state.scene==='office'&&story.target==='rise'&&e.code!=='ShiftLeft')return story.act('rise')
      if(!state.manual&&!story.place&&state.camMode!=='full')posture('full',true)
      keys.add(e.code)
    }
    if(state.scene==='rv'&&state.manual){
      if(!trip.intro&&['Tab','Escape'].includes(e.code)){e.preventDefault();trip.manual(false)}
      return
    }
    if(e.code==='KeyE'){
      if(story.place)story.act()
      else interact(innerWidth/2,innerHeight/2)
    }
    if(state.scene==='office')return
    if(e.code==='KeyH')zen()
    if(e.code==='KeyC'||e.code==='KeyP')capture()
    if(e.code==='KeyM')return story.place?trip.guide():trip.route()
    if(e.code==='KeyB')return trip.atlas()
    if(e.code==='KeyJ')return trip.book()
    if(e.code==='KeyU')return trip.shop()
    if(story.place)return
    if(state.camMode==='sleep')return
    if(e.code==='KeyF')return trip.use(trip.parked?'stall':'brewBoard')
    if(e.code==='Tab'){e.preventDefault();if(!trip.selling)trip.manual(true);return}
    if(e.code==='Space'){e.preventDefault();drive()}
    if(e.code==='Escape'){
      if(state.zenMode)zen()
      else if(state.camMode!=='full')posture('full',true)
    }
  },true)
  return {reset,keys,walker,moveCamera}
}
