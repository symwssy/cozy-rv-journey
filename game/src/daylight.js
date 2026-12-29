import * as T from 'three'
import {PI,photo,seeded,mesh,paint} from './studio'
import {regions} from './regions'

export function daylight(scene,town=false){
 scene.background=new T.Color('#97c6ee')
 scene.fog=new T.FogExp2('#bfdeef',town?.012:.009)
 const horizon={value:new T.Color('#97c6ee')}
 const oldSky={value:null},blend={value:1}
 const skyMat=new T.MeshBasicMaterial({toneMapped:false,side:T.BackSide,fog:false,depthWrite:false})
 // Fade the last vertical strip of each illustration into the zenith.
 skyMat.onBeforeCompile=shader=>{
  shader.uniforms.horizon=horizon
  shader.uniforms.oldSky=oldSky
  shader.uniforms.skyBlend=blend
  shader.fragmentShader='uniform vec3 horizon; uniform sampler2D oldSky; uniform float skyBlend;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   #ifdef USE_MAP
    if(skyBlend<1.0){
     diffuseColor.rgb=mix(diffuse*texture2D(oldSky,vMapUv).rgb,diffuseColor.rgb,smoothstep(0.,1.,skyBlend));
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,horizon,smoothstep(.936,1.026,vMapUv.y));
   #endif`)
 }
 const sky=mesh(scene,new T.CylinderGeometry(94,94,158,144,1,true),skyMat)
 sky.renderOrder=-100
 const uv=sky.geometry.attributes.uv
 for(let j=0;j<uv.count;j++){
  uv.setX(j,uv.getX(j)*4+.5)
  const y=sky.geometry.attributes.position.getY(j)
  uv.setY(j,(y+46.5)/(town?93.5:86.5))
 }
 const hemisphere=new T.HemisphereLight('#fff9ed',town?'#a4a788':'#d8aa87',1.8)
 const sun=new T.DirectionalLight('#fff1ce',2.25)
 sun.position.set(...(town?[13,25,16]:[17,9,-9]))
 sun.castShadow=true
 const extent=town?26:5
 Object.assign(sun.shadow.camera,{left:-extent,right:extent,bottom:-extent,top:extent,near:.1,far:town?77:46})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.setScalar(town?1024:1536)
 let shadowAge=0
 if(town)sun.shadow.autoUpdate=false
 sun.shadow.bias=-.00024;sun.shadow.normalBias=town?.021:.004
 scene.add(hemisphere,sun)
 if(town)scene.add(sun.target)
 const rand=seeded(543),coords=[]
 for(let j=0;j<2600;j++){
  const a=rand()*2*PI
  // Keep falling particles outside the whole cabin, including both windshields.
  const edge=town?0:Math.min(1.69/Math.abs(Math.cos(a)),4.68/Math.abs(Math.sin(a)))
  const r=Math.max(edge,2.6+rand()*13)
  coords.push(Math.cos(a)*r,rand()*11-4,Math.sin(a)*r)
 }
 const pos=new T.Float32BufferAttribute(coords,3)
 const particles=new T.BufferGeometry()
 particles.setAttribute('position',pos)
 function softDrop(rain){
  return paint(48,48,g=>{
   g.translate(24,24)
   if(rain){g.rotate(.13);g.scale(.24,1)}
   const grad=g.createRadialGradient(0,0,0,0,0,22)
   grad.addColorStop(0,'white')
   grad.addColorStop(.48,rain?'#ffffff88':'#ffffffde')
   grad.addColorStop(1,'#ffffff00')
   g.fillStyle=grad;g.fillRect(-24,-24,48,48)
  })
 }
 const streak=softDrop(true),flake=softDrop(false)
 const drops=new T.Points(particles,new T.PointsMaterial({map:streak,transparent:true,color:'#f1fbff',depthWrite:false}))
 scene.add(drops)
 const daylightColor=new T.Color(),ambientColor=new T.Color(),skyTint=new T.Color()
 const fogColor=new T.Color(),skyColor=new T.Color()
 let last='',previousCity,sunStrength,ambientStrength
 return (dt,cam,index,weather,evening,period=1,city=false)=>{
  const key=[index,weather,evening,period,city].join()
  // Preserve the scripted tunnel blackout and first frame on a restored save.
  const instant=!last||city||city!==previousCity
  const mix=instant?1:1-Math.exp(-Math.max(0,dt)*1.25)
  const wet=weather==='rain',snow=weather==='snow'
  if(key!==last){
   last=key;previousCity=city
   const night=period===3||city,dawn=period===0
   const img=city?'city-night.jpg':wet&&!town&&index===0?'textures/rainy_rest_area.jpg':snow&&index===0?'textures/alpine_snowfield.jpg':regions[index]?.art||'textures/alpine_golden_valley.jpg'
   const map=photo(img)
   if(skyMat.map!==map){
    if(map.wrapS!==T.MirroredRepeatWrapping){map.wrapS=T.MirroredRepeatWrapping;if(map.image)map.needsUpdate=true}
    if(blend.value>.5)oldSky.value=skyMat.map
    blend.value=instant||!oldSky.value?.image||oldSky.value===map?1:0
    skyMat.map=map
   }
   skyColor.set(night?'#20304c':dawn?'#febcaa':wet?'#556882':evening?'#bc9594':snow?'#bbc7dd':'#69ace3')
   skyTint.set(night?(city?'#aeaac3':'#39436d'):dawn?'#ffd8cf':evening?'#ffc495':wet&&town?'#92a9bc':'#ffffff')
   sunStrength=night?.38:dawn?1.76:wet?.42:snow?1.12:evening?1.86:town?2.25:2.52
   daylightColor.set(night?'#a3baff':dawn?'#ffb488':evening?'#ffbf72':snow?'#e6f5ff':'#fff1ce')
   ambientStrength=night?.86:(town?1.8:1.42)*(wet?.7:evening?.88:1)
   ambientColor.set(night?'#8b9eca':wet?'#adbfdd':snow?'#dfecff':evening?'#ffdfba':town?'#fffbec':'#fff5e5')
   fogColor.set(night?'#253454':dawn?'#ffd9cf':wet?'#9baabd':snow?'#dce6ef':evening?'#f7d7ba':'#bedfea')
   if(town)sun.target.position.set(0,0,0)
   sun.position.set(...(evening?[18,7,13]:dawn?[19,8,-14]:town?[13,25,16]:[17,9,-9]))
   sun.shadow.needsUpdate=true
  }
  if(town){
   shadowAge+=dt
   if(shadowAge>=.1||sun.target.position.distanceToSquared(cam.position)>9){
    sun.shadow.needsUpdate=true;shadowAge=0
   }
   // Keep the shadow texels on nearby animals and buildings as the player walks.
   sun.position.sub(sun.target.position)
   sun.target.position.set(Math.round(cam.position.x),Math.round(cam.position.y)-1,Math.round(cam.position.z))
   sun.position.add(sun.target.position)
  }
  if(blend.value<1&&skyMat.map.image)blend.value=Math.min(1,blend.value+dt/3)
  scene.background.lerp(skyColor,mix)
  horizon.value.copy(scene.background)
  skyMat.color.lerp(skyTint,mix)
  sun.color.lerp(daylightColor,mix)
  hemisphere.color.lerp(ambientColor,mix)
  sun.intensity=T.MathUtils.lerp(sun.intensity,sunStrength,mix)
  hemisphere.intensity=T.MathUtils.lerp(hemisphere.intensity,ambientStrength,mix)
  scene.fog.color.lerp(fogColor,mix)
  scene.fog.density=T.MathUtils.lerp(scene.fog.density,snow?.017:town?.012:.009,mix)
  sky.position.copy(cam.position)
  if(!town)sky.position.y-=2.37
  const target=wet?streak:flake
  if(instant||drops.material.opacity<.025||!drops.visible)drops.material.map=target
  const opacity=drops.material.map===target?(wet?.46:snow?.88:0):0
  drops.material.opacity=T.MathUtils.lerp(drops.material.opacity,opacity,mix)
  drops.visible=drops.material.opacity>.008
  if(!drops.visible)return
  const raining=drops.material.map===streak
  drops.material.size=raining?.087:.068
  drops.position.copy(town?cam.position:scene.position)
  for(let j=0;j<pos.count;j++){
   const v=pos.getY(j)-dt*(raining?9:.8)
   pos.setY(j,v < -4?v+11:v)
  }
  pos.needsUpdate=true
 }
}
export function rainGlass(){
 const glass=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
 uniforms:{clock:{value:0},wet:{value:0}},
 vertexShader:`varying vec2 st;
 void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 st;uniform float clock, wet;
 float hash(vec2 p){return fract(sin(dot(p,vec2(27.51,78.33)))*6537.17);}
 void main(){
  vec2 p=st*vec2(43.,18.);
  // Estimate the pixel footprint before applying the per-column time offset.
  float aa=clamp(.55*length(fwidth(p)),.007,.052);
  p.y+=clock*(.21+hash(vec2(floor(p.x),3.))*.36);
  vec2 id=floor(p);
  vec2 q=fract(p)-.19-.62*vec2(hash(id),hash(id+3.));
  q.x+=.018*sin(clock*2.+id.y);
  float radius=.043+.048*hash(id+5.);
  float r=length(q*vec2(1.+.9*q.y,.78));
  float mask=1.-smoothstep(radius-aa,radius+aa,r);
  float crest=1.-smoothstep(.002,.014+aa,abs(r-.78*radius));
  float glint=1.-smoothstep(.0,.017+aa,length(q-radius*vec2(-.39,.56)));
  // The highlight is local to a bead. Never tint the rest of its UV cell.
  float a=wet*(.08+.41*crest+.38*glint)*step(.55,hash(id+8.))*mask;
  vec3 bead=mix(vec3(.16,.29,.38),vec3(.97,.98,1.),smoothstep(-.05,.04,q.y));
  gl_FragColor=vec4(bead,a);
 }`
 })
 return glass
}
