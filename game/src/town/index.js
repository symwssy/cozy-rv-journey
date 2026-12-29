import * as T from 'three'
import {cottageDetails} from './details.js'
import {townSurfaces,paintStreet} from './painting.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const path = import.meta.env.BASE_URL + 'town/'
const V=(x,y,z)=>new T.Vector3(x,y,z)
const PI=Math.PI
const greens=[
 ['#ffffff','#ffffff'],['#ffdb81','#ffeea2'],['#ffefde','#b0ebec'],
 ['#ecf8bf','#b1ebc0'],['#b2ce8d','#a1cb8d'],['#cbd3a2','#dfda9a']
]
export async function buildTown(scene){
 const tex=new T.TextureLoader()
 const [{scene:village},road,wood]=await Promise.all([
  new GLTFLoader().loadAsync(path+'town.glb'),tex.loadAsync(path+'lane.jpg'),tex.loadAsync(path+'grain.jpg')
 ])
 const {trunk,flower,shrub:leafCard,textureWalls,breeze}=townSurfaces()
 road.image=paintStreet(road.image)
 road.needsUpdate=true
 const wheel=new T.Group()
 wheel.position.set(-11.313,1.426,-1)
 scene.add(village,wheel)
 let seed=0x41aca1
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const rr=(a,b)=>a+(b-a)*rand()
 const pick=arr=>arr[Math.floor(rand()*arr.length)]
 const type={},lanterns=[]
 // Replace the base pigment while preserving Blender's baked per-vertex brush variations.
 const pigments={tile:'#c56e43',plaster:'#e6cf9b',stone:'#c0ac91',canvas:'#507553'}
 const targets=[
  ['#c66c3e','#efd5a6','#bfae99','#5c824d'],['#bc6c34','#d9b77d','#b09874','#b46e3f'],
  ['#3a7794','#ffedce','#b2b6a9','#317793'],['#efc9a6','#dbbdbd','#b59c98','#875778'],
  ['#476340','#b37b4e','#837664','#577259'],['#4b6873','#eddbb6','#ab9981','#a25c37']
 ]
 for(const m of [road,wood]){
  m.colorSpace=T.SRGBColorSpace
  m.anisotropy=8;m.wrapS=m.wrapT=T.RepeatWrapping
 }
 for(const o of [...village.children]){
  if(!o.isMesh)continue
  o.castShadow=o.receiveShadow=true
  const m=o.material
  type[m.name]=m
  textureWalls(o)
  if(m.name==='timber')m.map=wood
  if(pigments[m.name]){
   const colors=o.geometry.attributes.color
   const rgb=new T.Color(pigments[m.name])
   for(let i=0;i<colors.count;i++){
    const grey=Math.min(1,(colors.getX(i)+colors.getY(i)+colors.getZ(i))/(rgb.r+rgb.g+rgb.b)*.9)
    colors.setXYZ(i,grey,grey,grey)
   }
   colors.needsUpdate=true
  }
  if(m.name==='light'){
   o.material=m.clone()
   o.material.emissive.set(0xffa643);o.material.emissiveIntensity=0
   lanterns.push(o.material)
  }
  if(o.name.startsWith('Waterwheel'))wheel.attach(o)
 }
 const mesh=(geo,mat,x=0,y=0,z=0)=>{
  const o=new T.Mesh(geo,mat)
  scene.add(o);o.position.set(x,y,z);o.receiveShadow=true
  return o
 }
 const turf=new T.MeshLambertMaterial({map:road})
 function ground(left,right){
  const g=new T.PlaneGeometry(right-left,64)
  const uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setX(i,(left+32+(right-left)*uv.getX(i))/64)
  mesh(g,turf,(left+right)/2,-.008,0).rotation.x=-PI/2
 }
 ground(-32,-11.57);ground(-6.51,32)
 const waterMat=new T.ShaderMaterial({
  uniforms:{clock:{value:0}},
  vertexShader:`varying vec2 p; void main(){
   vec4 wp=modelMatrix*vec4(position,1.);p=wp.xz;
   gl_Position=projectionMatrix*viewMatrix*wp;
  }`,
  fragmentShader:`varying vec2 p;uniform float clock;
  void main(){
   float x=p.x+9.;float t=p.y-clock*.48;
   float a=sin(t*15.+1.13*sin(x*3.7+sin(p.y)))+sin(28.*t+x*3.+clock)+sin(9.*x+21.*t);
   float rim=smoothstep(1.36,2.56,abs(x)+a*.053);
   vec3 c=mix(vec3(.044,.412,.554),vec3(.209,.72,.584),rim);
   c+=.022*a+smoothstep(2.31,2.89,a)*.64;
   c+=.075*sin(p.x*4.+.6*sin(p.y*2.)+.26*clock)+.043*sin(p.y*3.+clock);
   c+=vec3(.61,.69,.64)*smoothstep(1.9,2.41,abs(x)+a*.18);
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`})
 mesh(new T.PlaneGeometry(7,64),waterMat,-9,-.396,0).rotation.x=-PI/2
 for(const x of [-6.35,-11.73])mesh(new T.BoxGeometry(.4,1,64),new T.MeshLambertMaterial({color:0x776048}),x,-.53,0)
 // A handful of batched shapes form the tree branches, blossom beds and riverbank.
 const skin=new T.MeshLambertMaterial(),leaves=skin.clone(), flowerMat=skin.clone()
 const batch=new Map(),dummy=new T.Object3D()
 const rock=new T.IcosahedronGeometry(1,0),ball=new T.IcosahedronGeometry(1,1)
 const stem=new T.CylinderGeometry(.71,1,1,10)
 const straw=new T.CylinderGeometry(.76,1,1,3,1,true)
 const up=V(0,1,0)
 function add(geo,mat,col,x,y,z,w,h,d,q){
  dummy.position.set(x,y,z)
  if(q?.isQuaternion)dummy.quaternion.copy(q)
  else dummy.rotation.set(rr(-.26,.26),rr(-PI,PI),rr(-.28,.28))
  dummy.scale.set(w,h,d);dummy.updateMatrix()
  // Coarse cells let frustum culling discard off-axis gardens and entire stands of trees.
  const zone=(x<-10?0:x<7?1:2)+(z<-6?0:z<9?3:6)
  const key=geo.id+'-'+mat.id+'-'+zone
  if(!batch.has(key))batch.set(key,{geo,mat,list:[]})
  batch.get(key).list.push([dummy.matrix.clone(),new T.Color(col)])
 }
 function branch(a,b,r,c){
  const diff=b.clone().sub(a),len=diff.length()
  add(r<.021?straw:stem,r<.021?skin:trunk,c,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,r,len,r,new T.Quaternion().setFromUnitVectors(up,diff.normalize()))
 }
 const stones=[0x999880,0x817766,0x999a82,0xb7ad9b,0x8a9068]
 for(const s of [-1,1])for(let i=0;i<126;i++){
  const x=-9+s*rr(2.03,2.69), z=i*.489-31,r=rr(.16,.66)
  if(Math.abs(z+8)<2.1)continue
  add(rock,skin,pick(stones),x,rr(-.39,-.22),z,r,r*rr(.63,1.46),r*1.13)
 }
 const blade=new T.PlaneGeometry(1,1)
 const tau=2*PI
 function spray(where,size,color,count=2){
  const phi=rr(0,PI)
  for(let i=0;i<count;i++){
   const q=new T.Quaternion().setFromEuler(new T.Euler(
    i===2?-1.26:rr(-.37,.39),phi+i*PI*.49,rr(-.31,.36),'YXZ'))
   add(blade,leafCard,color,where.x,where.y,where.z,size*rr(.98,1.29),size*rr(.77,1.12),1,q)
  }
 }
 const bushes=[0x8caf51,0x8aab69,0x9eb54e,0x7ca255,0xa7bf61,0x96b55a]
 function hedge(x,z,size,h=0){
  for(let j=0;j<3;j++){
   const r=size*rr(.41,.81),X=x+rr(-.61,.61)*size,Z=z+rr(-.46,.46)*size
   if(j===0)add(rock,leaves,0x567738,X,h+r*.43,Z,r*.32,r*.41,r*.31)
   spray(V(X,h+r*.77,Z),r*2.78,pick([0xfffdc2,0xbeca8b,0xd3e693]),2)
  }
 }
 // Small planters, stacked apples and woven cloth behind the counter.
 const planter=new T.BoxGeometry(1,1,1),straight=new T.Quaternion()
 for(const [x,y,z] of [[5.46,3.647,2.38],[11.46,3.647,2.38],[13.45,3.452,2.33],[3.42,3.559,2.31],[-13.885,3.236,2.538]]){
  add(planter,skin,0x995531,x,y,z,1.46,.34,.465,straight)
  add(planter,skin,0xd48c53,x,y+.163,z,1.526,.087,.49,straight)
  add(planter,skin,0x72412a,x,y-.148,z,1.492,.05,.478,straight)
  for(const dx of [-.416,.416])add(planter,skin,0x543824,x+dx,y-.226,z-.112,.125,.227,.305,straight)
 }
 for(const [x,z,y] of [[10.031,3.69,1.071],[5.029,3.69,1.071],[4.05,3.36,.478],[12.977,3.364,.475],[7.61,-1.662,1.204],[8.78,-1.662,1.203],[9.95,-1.664,1.205]]){
  const r=z<0?.076:z<3.5?.097:.055
  const c=pick([0xe95731,0xe7a339,0xe29919,0xb7c82b])
  for(let j=0;j<14;j++){
   const radius=j<9?r*2.14:r*.971
   add(ball,flowerMat,c,x+Math.cos(j*.707)*radius,y+(j<9?0:r*.984),z+Math.sin(j*.707)*radius,r*1.039,r,r)
  }
 }
 const obstacles=[]
 function solid(x,z,w,d){
  const X=w/2+.28,Z=d/2+.28
  obstacles.push([x-X,x+X,z-Z,z+Z])
 }
 // Store footprint leaves a door, the display counters and the open vestibule accessible.
 for(const bounds of [[9.374,1.03,.24,1.52],[8.5,-4.82,9.96,.39],[13.38,-1.61,.29,7],[3.62,-1.61,.29,7],
 [5.58,2.04,4.06,.43],[11.51,2.04,4.06,.43],[8.89,-1.717,5.68,.97],[8.5,-4.19,9.5,.62],
 [6,3.732,3.71,.88],[11,3.732,3.71,.88],[16,-3.84,3.41,.89],[16,-5.68,3.57,.91],
 [5.26,-12.59,5.34,.8],[-1.191,7.7,2.49,.641],[-4.9,16.291,2.66,.831],
 [-16.15,-1,7.74,6.86],[5.6,-15.96,6.86,5.65],[19.95,6.76,5.87,6.36],[-19.83,12.87,5.79,7],
 [-9,-14.96,5.83,11.37],[-9,6.84,5.83,27.05],[18.96,11.72,8,.273],[20.4,-9.46,5.33,.235],
 [7.1,11.51,3.236,.176],[-4.855,8.29,.35,.35],[1.994,-5.413,.35,.35],[14.411,5.554,.35,.35],[-13.183,-11.687,.35,.35]])solid(...bounds)
 for(const s of [-1,1]){
  for(const k of [-1,1])solid(-4.751+s*1.748,15.77+k*1.237,.48,.48)
  solid(7.1+s*1.462,12.925,.13,.13)
 }
 function tree(x,z,h){
  const close=Math.hypot(x,z)<24,hero=close&&x>-16&&x<16
  const foot=V(x,-.09,z),base=V(x+.095,.57,z-.061)
  const mid=V(x+rr(-.35,.29),h*.307,z+rr(-.32,.24)),crown=V(x+rr(-.57,.57),h*.618,z)
  branch(foot,base,h*.073,0xd1ab86)
  branch(base.clone().add(V(0,-.13,0)),mid,h*.057,0xc19c7d)
  branch(mid.clone().lerp(foot,.072),crown,h*.043,0xd3ac7a)
  if(Math.abs(x)<23&&Math.abs(z)<19)solid(x,z,h*.133,h*.133)
  const count=close?8:4
  for(let i=0;i<count;i++){
   const a=tau*(i+rand()*.39)/count
   const v=V(Math.cos(a),0,Math.sin(a)),root=mid.clone().lerp(crown,i/(count*1.67))
   if(close)branch(foot.clone().lerp(mid,.213),foot.clone().addScaledVector(v,h*rr(.082,.144)),h*.025,0xc69d75)
   const tip=crown.clone().addScaledVector(v,h*rr(.185,.301))
   tip.y=h*rr(.569,.764)
   const joint=root.clone().lerp(tip,.49).add(V(.093,-h*.042,-.176))
   branch(root,joint,h*.026,0xe5ad80)
   branch(joint.clone().lerp(root,.072),tip,h*.017,0xe3b77c)
   if(close){
    const offshoot=joint.clone().lerp(tip,.82).add(V(-v.z*h*.14,h*.031,v.x*h*.103))
    branch(joint,offshoot,h*.014,0xd69868)
    spray(offshoot,h*.228,0xb0bd93,2)
   }
   const lobe=h*rr(.335,.492)
   // The inner mass stays tucked behind hand-painted sprays. Each fork carries
   // several smaller crossed groups to give the crown depth when viewed from below.
   if(close)add(ball,leaves,0x48793f,tip.x,tip.y+.04,tip.z,lobe*.153,lobe*.118,lobe*.158)
   spray(tip,lobe,close?0xd1dda9:0xcfdea5,3)
   if(hero){
    for(let j=0;j<6;j++){
     const phi=a+j*2.4,p=rr(-.7,.86)
     const node=tip.clone().add(V(.322*lobe*Math.cos(phi),p*lobe*.377,.332*lobe*Math.sin(phi)))
     const tint=p>.11?pick([0xfff7b3,0xfff9cf,0xf0ffad]):pick([0x9aba93,0x92b184,0x98aa80])
     spray(node,lobe*rr(.373,.644),tint,2)
    }
   }
  }
  for(let i=0;i<(close?6:3);i++){
   const top=V(x+rr(-.146,.147)*h,h*rr(.778,.91),z+rr(-.138,.132)*h)
   spray(top,h*.425,0xfff3ae,3)
  }
 }
 for(const a of [[-1.13,6.32,7.98],[12.51,10.16,7.11],[-5.72,-3.82,6.07],[-14.08,-5.59,6],[.1,-14.83,7.74],
 [1.72,-3.122,4.85],[19.39,-6.48,6.9],[-21.99,4.91,6.6],[17.77,14.173,8.53],[10.93,-15.31,6.72],[-19.823,-12.18,7.241]])tree(...a)
 for(let j=0;j<20;j++){
  const a=j*.3141
  if(Math.sin(a)>0||Math.abs(Math.cos(a)*29+9)>7)tree(Math.cos(a)*29,Math.sin(a)*28,rr(4,8.5))
 }
 for(let j=0;j<82;j++){
  const a=rr(-PI,PI),m=rr(27,35),w=rr(2,7)
  const x=Math.cos(a)*m,z=Math.sin(a)*m
  if(z<0&&Math.abs(x+9)<8.8)continue
  add(ball,leaves,pick(bushes),x,-1,z,w,w*.41,w)
 }
 for(let i=0;i<57;i++){
  const z=rr(-17,17)
  if(z<-10||z>-5.5&&z<13.85)hedge(-6.17,z,rr(.29,.655))
 }
 for(let i=0;i<23;i++){
  hedge(6+i*.496,10.644,rr(.405,.687))
  if(i<7||i>9)hedge(14.135,-9.4+i*.724,rr(.311,.605))
 }
 const blossoms=[0xfff6db,0xffca55,0xff7b8e,0xff6683,0xfff7da,0xffea9d,0xb9b7ff]
 const tinyPetal=new T.PlaneGeometry(1,1)
 function bloom(x,y,z,h,c){
  const r=h*.18,top=V(x+rr(-r,r),y+h,z+rr(-r,r))
  branch(V(x,y,z),top,h*.023,0x608432)
  const rotation=new T.Quaternion().setFromEuler(new T.Euler(rr(-1.38,-.44),rr(-.9,.9),rr(-1,1),'YXZ'))
  add(tinyPetal,flower,c,top.x,top.y,top.z,r*2.4,r*2.4,1,rotation)
  add(rock,flowerMat,0xe4a128,top.x,top.y+r*.062,top.z+r*.059,r*.327,r*.257,r*.327)
  for(const s of [-1,1]){
   const k=V(x,y,z).lerp(top,s===1?.65:.376)
   add(rock,leaves,s===1?0x659644:0x81aa48,k.x+s*r*.53,k.y,k.z,r*.91,r*.192,r*.327,new T.Quaternion().setFromEuler(new T.Euler(.12,rr(-.45,.46),s*.47)))
  }
 }
 for(let i=0;i<520;i++){
  const j=pick([[-3.3,6.28,1.4,1.25],[2.64,3.382,.46,1.8],[-5.805,2.731,.54,5.61],[5.04,8.92,.64,.77],[11,11.11,2.75,1.41],[16.9,-7.2,2.25,.8],[-2.916,-3.019,1.6,2.5],[-12.84,5.821,.73,2.86]])
  bloom(j[0]+rr(-1,1)*j[2],0,j[1]+rr(-1,1)*j[3],rr(.13,.51),pick(blossoms))
 }
 for(let i=0;i<63;i++)bloom(16+rr(-1.44,1.44),.764,-3.8+rr(-.25,.25),rr(.18,.48),pick(blossoms))
 for(const x of [14.711,16,17.289]){
  hedge(x,-5.68,.414,.664)
  for(let j=0;j<16;j++)bloom(x+rr(-.29,.29),.697,-5.68+rr(-.23,.23),rr(.23,.68),pick(blossoms))
 }
 for(const [x,y,z] of [[5.46,3.94,2.4],[11.46,3.94,2.4],[13.45,3.66,2.35],[3.42,3.8,2.31],[-13.885,3.448,2.538]]){
  for(let j=0;j<22;j++){
   const dx=rr(-.68,.68),dy=rr(-.094,.153)
   add(rock,leaves,pick(bushes),x+dx,y+dy,z,.187,.172,.185)
   add(tinyPetal,flower,pick(blossoms),x+dx,y+dy+.151,z+.137,.232,.232,1,new T.Quaternion().setFromEuler(new T.Euler(.55,rr(-.57,.57),rr(-.86,.86))))
   if(Math.abs(dx)>.479)add(blade,leafCard,0x90b54f,x+dx,y+dy-.218,z,.327,.496,.51)
  }
 }
 const grass=new T.ConeGeometry(.11,1,3,1,true)
 for(let i=0;i<2160;i++){
  const a=pick([[-5.8,1,.45,6],[1.75,3,1.51,1.1],[-2.9,6,1.4,1.32],[5.34,8.79,.95,1.088],[11,10.89,2.87,1.698],[16.9,-7.2,2.25,.8],[-2.916,-3.019,1.6,2.5],[-12.84,5.821,.73,2.86],[1,-8,2,1]])
  const h=rr(.092,.309)
  add(grass,leaves,pick([0x91b345,0x88a52a,0xbccd44,0x5e952b]),a[0]+a[2]*rr(-1,1),h*.397,a[1]+a[3]*rr(-1,1),h*1.49,h,h)
 }
 // Soft dappled contact shade under the large trees, visible on reduced shadow settings.
 // An upstream row of ledges breaks up the creek before it disappears behind the low bank.
 for(let i=0;i<46;i++){
  const x=rr(-12.3,-5.93),z=rr(-25,-20.21),r=rr(.29,.927)
  add(rock,skin,pick(stones),x,rr(-.4,.1),z,r,r*.73,r)
 }
 for(let j=0;j<141;j++){
  const s=pick([-1,1]),x=-9+s*rr(1.92,2.6),z=rr(-20,-10.6)
  const h=rr(.33,.883)
  add(grass,leaves,pick(bushes),x,h*.43-.29,z,.72,h,.8)
 }
 for(let i=0;i<22;i++){
  const x=pick([-6.4,-11.85])+rr(-.39,.41)
  hedge(x,rr(-24,-13),rr(.29,.8))
 }
 for(const s of [-1,1])solid(5.2+s*3.1,-11.737,.18,.18)
 solid(5.6,-12.109,4.07,.441)
 // A guarded floor area keeps the camera outside the low hay shed.
 solid(7.1,12.312,3.386,1.664)
 const gaugeCanvas=document.createElement('canvas')
 gaugeCanvas.width=512;gaugeCanvas.height=176
 const d=gaugeCanvas.getContext('2d')
 d.fillStyle='#213732';d.fillRect(0,0,512,176);d.fillStyle='#f8e4ac';d.font='bold 83px monospace';d.textAlign='center'
 d.fillText(' 0 6 8.5 ',256,97)
 d.fillStyle='#e9b35a'
 for(let i=0;i<=30;i++)d.fillRect(21+15.65*i,121,3,i%5===0?34:17)
 const dial=new T.CanvasTexture(gaugeCanvas)
 dial.colorSpace=T.SRGBColorSpace;dial.anisotropy=4
 const readout=new T.MeshBasicMaterial({map:dial})
 for(const x of [-5.598,-4.135]){
  mesh(new T.PlaneGeometry(.355,.122),readout,x,1.217,15.942).rotation.y=PI
  mesh(new T.PlaneGeometry(.355,.122),readout,x,1.217,16.662)
 }
 cottageDetails({add,branch,bloom,rr,pick,skin,leaves,flower,blade,planter,rock,spray})
 const shadeTex=document.createElement('canvas');shadeTex.width=shadeTex.height=128
 const g=shadeTex.getContext('2d')
 const grad=g.createRadialGradient(64,64,1,64,64,64)
 grad.addColorStop(0,'#29230ba8');grad.addColorStop(.43,'#242c1937');grad.addColorStop(1,'#242c1900')
 g.fillStyle=grad;g.fillRect(0,0,128,128)
 for(let i=0;i<270;i++){
  const a=rr(0,PI*2),r=rr(9,57)
  g.fillStyle='rgba(43,52,25,.076)';g.beginPath()
  g.ellipse(64+r*Math.sin(a),64+r*Math.cos(a),rr(2,7),rr(1,6),a,0,PI*2);g.fill()
 }
 const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeTex),transparent:true,depthWrite:false,opacity:.91})
 for(const [x,z,d] of [[-1.14,6.39,7.51],[12.51,10.16,7.11],[-5.72,-3.82,5.627],[-14.08,-5.59,5.7],[1.72,-3.122,5.26],[19.39,-6.48,6.9]]){
  const shadow=mesh(new T.PlaneGeometry(d,d),shade,x-.37,.004,z-.4)
  shadow.rotation.x=-PI*.5;shadow.raycast=()=>{}
 }
 for(const {geo,mat,list} of batch.values()){
  const obj=new T.InstancedMesh(geo,mat,list.length)
  list.forEach(([m,c],i)=>{obj.setMatrixAt(i,m);obj.setColorAt(i,c)})
  obj.castShadow=mat===trunk||geo===planter||geo===ball&&mat===leaves
  obj.receiveShadow=mat!==leafCard&&geo!==grass&&geo!==straw
  scene.add(obj)
 }
 const dry=new Map()
 function setTheme(index){
  const colors=greens[index]||greens[0]
  leafCard.color.set(colors[1])
  const rgb=targets[index]||targets[0]
  ;[type.tile,type.plaster,type.stone,type.canvas].forEach((mat,i)=>mat?.color.set(rgb[i]))
  for(const mat of [type.tile,type.stone,type.canvas])dry.set(mat,mat.color.clone())
  turf.color.set(colors[0]);leaves.color.set(colors[1])
 }
 setTheme(0)
 // Use the painted street itself as a mask. The wet seams should catch
 // more sky towards the horizon, while the grass stays matte.
 const film={value:0},glint={value:0}
 turf.onBeforeCompile=shader=>{
  shader.uniforms.laneWet=film
  shader.uniforms.lampGlow=glint
  shader.fragmentShader='uniform float laneWet;uniform float lampGlow;\n'+shader.fragmentShader.replace(
   '#include <opaque_fragment>',`
    vec3 albedo=diffuseColor.rgb;
    float road=smoothstep(-.025,.08,albedo.r-albedo.g)*smoothstep(.07,.31,albedo.r);
    float sky=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
    float seams=1.-smoothstep(.22,.48,albedo.r);
    vec3 reflection=mix(vec3(.17,.218,.26),vec3(.07,.055,.033),lampGlow);
    outgoingLight=mix(outgoingLight*(1.-.18*laneWet*road),reflection,laneWet*road*(.01+.19*sky+.068*seams));
    #include <opaque_fragment>`)
 }
 return {obstacles,setTheme,update(dt,t,d){
  film.value=T.MathUtils.damp(film.value,d.weather==='rain'?1:0,2.5,dt)
  const dusk=[.23,0,.72,1][d.period]??0
  glint.value=T.MathUtils.damp(glint.value,dusk,2.9,dt)
  lanterns.forEach((m,i)=>m.emissiveIntensity=1.16*T.MathUtils.smoothstep(glint.value,.04+i*.021,.69+i*.026))
  for(const [mat,base] of dry){
   mat.color.copy(base).multiplyScalar(1-film.value*(mat===type.stone?.17:.34))
   mat.roughness=.92-film.value*(mat===type.canvas?.11:.63)
  }
  wheel.rotation.x+=dt*.313
  waterMat.uniforms.clock.value=t
  breeze.value=t
 }}
}
