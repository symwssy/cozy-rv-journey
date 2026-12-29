import * as T from 'three'
import {PI,photo,seeded,mesh} from './studio'
import {regions} from './regions'

export function daylight(scene,town=false){
 scene.background=new T.Color('#97c6ee')
 scene.fog=new T.FogExp2('#bfdeef',town?.012:.009)
 const horizon={value:new T.Color('#97c6ee')}
 const skyMat=new T.MeshBasicMaterial({toneMapped:false,side:T.BackSide,fog:false,depthWrite:false})
 // Fade the last vertical strip of each illustration into the zenith.
 skyMat.onBeforeCompile=shader=>{
  shader.uniforms.horizon=horizon
  shader.fragmentShader='uniform vec3 horizon;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   #ifdef USE_MAP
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
 sun.shadow.mapSize.setScalar(town?2048:1536)
 sun.shadow.bias=-.00024;sun.shadow.normalBias=town?.021:.004
 scene.add(hemisphere,sun)
 const rand=seeded(543),coords=[]
 for(let j=0;j<2600;j++){
  const a=rand()*2*PI,r=2.6+rand()*13
  coords.push(Math.cos(a)*r,rand()*11-4,Math.sin(a)*r)
 }
 const pos=new T.Float32BufferAttribute(coords,3)
 const particles=new T.BufferGeometry()
 particles.setAttribute('position',pos)
 const drops=new T.Points(particles,new T.PointsMaterial({transparent:true,color:'#f1fbff',depthWrite:false}))
 scene.add(drops)
 let last=''
 return (dt,cam,index,weather,evening,period=1,city=false)=>{
  const key=[index,weather,evening,period,city].join()
  if(key!==last){
   last=key
   const night=period===3||city,dawn=period===0,wet=weather==='rain',snow=weather==='snow'
   const img=city?'city-night.jpg':wet&&!town&&index===0?'textures/rainy_rest_area.jpg':snow&&index===0?'textures/alpine_snowfield.jpg':regions[index]?.art||'textures/alpine_golden_valley.jpg'
   const map=photo(img)
   map.wrapS=T.MirroredRepeatWrapping;if(map.image)map.needsUpdate=true
   scene.background.set(night?'#20304c':dawn?'#febcaa':wet?'#556882':evening?'#bc9594':snow?'#bbc7dd':'#69ace3')
   horizon.value.copy(scene.background)
   skyMat.map=map;skyMat.needsUpdate=true
   skyMat.color.set(night?(city?'#aeaac3':'#39436d'):dawn?'#ffd8cf':evening?'#ffc495':wet&&town?'#92a9bc':'#ffffff')
   sun.intensity=night?.38:dawn?1.76:wet?.42:evening?1.86:town?2.25:2.52
   sun.color.set(night?'#a3baff':dawn?'#ffb488':evening?'#ffbf72':snow?'#e6f5ff':'#fff1ce')
   hemisphere.intensity=(town?1.8:1.42)*(wet?.7:evening?.88:1)
   hemisphere.color.set(wet?'#adbfdd':evening?'#ffdfba':town?'#fffbec':'#fff5e5')
   scene.fog.color.set(wet?'#9baabd':evening?'#f7d7ba':'#bedfea')
   drops.visible=wet||snow
   drops.material.size=wet?.022:.055;drops.material.opacity=wet?.51:.88
   sun.position.set(...(evening?[18,7,13]:dawn?[19,8,-14]:town?[13,25,16]:[17,9,-9]))
   if(night){
    hemisphere.intensity=.86
    hemisphere.color.set('#8b9eca')
    scene.fog.color.set('#253454')
   }
   if(dawn)scene.fog.color.set('#ffd9cf')
   sun.shadow.needsUpdate=true
  }
  sky.position.copy(cam.position)
  if(!town)sky.position.y-=2.37
  if(!drops.visible)return
  drops.position.copy(town?cam.position:scene.position)
  for(let j=0;j<pos.count;j++){
   const v=pos.getY(j)-dt*(weather==='rain'?9:.8)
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
  p.y+=clock*(.21+hash(vec2(floor(p.x),3.))*.36);
  vec2 id=floor(p);
  vec2 q=fract(p)-.14-.72*vec2(hash(id),hash(id+3.));
  q.x+=.018*sin(clock*2.+id.y);
  float r=length(q*vec2(1.,.78));
  float crest=1.-smoothstep(.008,.022,abs(r-.065));
  float a=wet*(.05+(.1+.63*crest)*step(.55,hash(id+8.))*(1.-smoothstep(.074,.086,r)));
  gl_FragColor=vec4(mix(vec3(.16,.29,.38),vec3(.97,.98,1.),smoothstep(-.05,.04,q.y)),a);
 }`
 })
 return glass
}
