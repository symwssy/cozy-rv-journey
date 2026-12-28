import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const pi = Math.PI
const loader = new GLTFLoader()
const resources = new Map()
function pattern(key,render){
  if(resources.has(key))return resources.get(key)
  const c=document.createElement('canvas'); c.width=c.height=512
  const g=c.getContext('2d')
  let seed=1327
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  render(g,random)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping
  map.anisotropy=8
  resources.set(key,map)
  return map
}
function weave(g,r){
  for(let j=0;j<2;j++){
    g.translate(512,0);g.rotate(pi/2)
    for(let i=0;i<512;i+=2){
      g.fillStyle=r()<.55?'#59271019':'#fff8c34a'
      g.fillRect(i,0,1,512)
    }
  }
  for(let i=0;i<10500;i++){
    g.fillStyle=r()<.55?'#5d361621':'#fffde657'
    g.fillRect(r()*512,r()*512,r()*3,1.7)
  }
}
function check(g,r){
  g.fillStyle='#fff3d9';g.fillRect(0,0,512,512)
  for(let i=0;i<2;i++){
    for(let j=0;j<4;j++){
      for(const [x,w,c] of [[0,22,'#3d5c88b8'],[29,3,'#3d5c88c0'],[66,29,'#b75546b5'],[99,4,'#ae5247c9'],[49,2,'#7c5b4060']]){
        g.fillStyle=c;g.fillRect(128*j+x,0,w,512)
      }
    }
    g.translate(512,0);g.rotate(pi/2)
  }
  weave(g,r)
}
function wood(g,r){
  g.fillStyle='#f9eddb';g.fillRect(0,0,512,512)
  for(let i=0;i<590;i++){
    const x=r()*780-240,y=r()*530-10,d=r()*404+21
    g.beginPath();g.moveTo(x,y)
    const b=14*Math.sin(y*.08+x*.004)
    g.bezierCurveTo(x+d*.33,y+b*.46,x+d*.62,y-b,x+d,y+2*r())
    g.strokeStyle=i%4===0?'#8e472545':i%4===1?'#fffedf96':'#78371518'
    g.lineWidth=r()**3*5+.37;g.stroke()
  }
  for(let i=0;i<3;i++)for(let j=0;j<8;j++){
    g.strokeStyle='#99592c33'
    g.lineWidth=r()*2;g.beginPath();g.ellipse([122,370,235][i],[314,407,86][i],7+4*j,1+j*.91,.034,0,2*pi);g.stroke()
  }
  for(let i=0;i<9000;i++){
    g.fillStyle=i%2?'#8e572515':'#fffde340'
    g.fillRect(r()*512,r()*512,r()*6,1.3)
  }
}
function plain(g,r){g.fillStyle='#fffdf2';g.fillRect(0,0,512,512);weave(g,r)}
const fabric=(color,key='linen',fn=plain)=>new T.MeshStandardMaterial({color,map:pattern(key,fn),roughness:.93,side:T.DoubleSide})
const solid=color=>new T.MeshStandardMaterial({color,roughness:.7})
const shine=color=>new T.MeshBasicMaterial({color,toneMapped:false})
function child(parent,x=0,y=0,z=0,action){
  const g=new T.Group()
  if(action)g.userData.action=action
  g.position.set(x,y,z);parent.add(g)
  return g
}
function object(parent,geometry,material,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,material)
  m.castShadow=!material.transparent&&!material.isMeshBasicMaterial
  m.receiveShadow=true
  m.position.set(x,y,z);parent.add(m)
  return m
}
function box(p,m,x,y,z,a,b,c,r=.012){
  return object(p,new RoundedBoxGeometry(a,b,c,2,r),m,x,y,z)
}
function path(p,m,r,...points){
  return object(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(e=>new T.Vector3(...e))),Math.max(12,points.length*2),r,8),m)
}
function lathe(p,m,x,y,z,pts){
  return object(p,new T.LatheGeometry(pts.map(a=>new T.Vector2(...a)),32),m,x,y,z)
}
function halo(p,x,y,z,r,opacity=.56){
  const map=pattern('halo',g=>{
    const f=g.createRadialGradient(256,256,0,256,256,256)
    f.addColorStop(0,'#fff3c5');f.addColorStop(.35,'#ffc15374');f.addColorStop(1,'#ffb15b00')
    g.fillStyle=f;g.fillRect(0,0,512,512)
  })
  const star=new T.Sprite(new T.SpriteMaterial({map,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  star.position.set(x,y,z);star.scale.set(r,r,r);p.add(star)
  return star
}
function grid(nx,ny,shape,scale=1){
  const geom=new T.PlaneGeometry(1,1,nx,ny)
  const {position,uv}=geom.attributes
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i),v=uv.getY(i)
    position.setXYZ(i,...shape(u,v))
    uv.setXY(i,u*scale,v*scale)
  }
  geom.computeVertexNormals()
  return geom
}
async function assembly(parent,name){
  const {scene}=await loader.loadAsync(import.meta.env.BASE_URL+'willow/'+name+'.glb')
  const mats={}
  scene.traverse(o=>{
    if(!o.isMesh)return
    const key=o.material.name
    if(['Amber','Maple','Bean','Nut'].includes(key))o.material.map=pattern('grain',wood)
    if(name==='salon'&&['Dune','Oat','Mist','Lake'].includes(key))o.material.map=pattern('linen',plain)
    if(key==='Mica')o.material.map=pattern('reflected',g=>{
      const grad=g.createLinearGradient(0,0,0,512)
      grad.addColorStop(0,'#91a6a6');grad.addColorStop(.53,'#fefede');grad.addColorStop(1,'#86c0f1')
      g.fillStyle=grad;g.fillRect(0,0,512,512)
      for(let i=0;i<6;i++){
        g.fillStyle='#ffffff36';g.beginPath();g.moveTo(i*110,0);g.lineTo(i*110+23,0)
        g.lineTo(i*110-203,512);g.lineTo(i*110-226,512);g.fill()
      }
    })
    mats[key]=o.material
    const action=o.name.split('_')[0]
    if(!['hull','exterior','shelf','interior'].includes(action))o.userData.action=action
    o.castShadow=true;o.receiveShadow=true
  })
  parent.add(scene)
  return mats
}
function pictureWindow(p,r,m,glass){
  const sash=r.sash=child(p,1.477,1.979,0,'window')
  const pane=(g,x,y,z,w,h,a)=>{
    const o=object(g,new T.PlaneGeometry(w,h),glass,x,y,z)
    o.rotation.y=a;o.userData.action='window';o.castShadow=false
  }
  pane(sash,0,-.535,0,3.052,1.07,-pi/2)
  sash.children[0].name='panorama-glass'
  for(const s of [-1,1]){
    pane(p,0,1.41,s*4.435,2.65,1.104,s<0?0:pi)
    pane(p,s*1.51,1.403,-3.595,1.356,1.05,-s*pi/2)
    pane(p,s*1.51,1.482,3.53,1.492,.89,-s*pi/2)
  }
  pane(p,-1.516,1.4,-1.635,1.861,.65,pi/2)
  // The tied shape interpolates into a second, full-width draped mesh.
  const flax=fabric('#ffe7c9')
  const fold=flax.clone()
  r.curtains=[];r.ties=[]
  for(const s of [-1,1]){
    const curtain=child(p,1.274,.942,s*1.633,'curtain')
    function drape(u,v,closed,plain=false){
      const a=pi*13*u+.26*Math.sin(v*6+u*8)
      const gather=plain?0:Math.sin(pi*v)**2
      const w=closed?1.65:plain?.513:.393-.247*gather
      const mid=closed?0:.014+.083*gather
      return [-.034*Math.sin(a)-.023*gather,1.193*v+.012*Math.sin(a)*(1-v),-s*(u*w+mid)]
    }
    const geo=grid(84,22,(u,v)=>drape(u,v,false))
    const end=grid(84,22,(u,v)=>drape(u,v,true))
    const grey=grid(84,22,(u,v)=>drape(u,v,false,true))
    geo.morphAttributes.position=[end.attributes.position,grey.attributes.position]
    geo.morphAttributes.normal=[end.attributes.normal,grey.attributes.normal]
    const cloth=object(curtain,geo,flax)
    cloth.frustumCulled=false
    r.curtains.push(cloth)
    r.ties.push(box(curtain,fold,-.029,.602,-s*.169,.111,.097,.189,.034))
  }
  r.setCurtain=function(openness){
    for(const cloth of r.curtains){
      cloth.morphTargetInfluences[0]=1-openness
      cloth.morphTargetInfluences[1]=this.looseDrapes?openness:0
    }
    for(const tie of r.ties)tie.visible=!this.looseDrapes&&openness>.91
  }
  r.rail=path(p,m.Brass.clone(),.014,[1.274,2.132,-1.731],[1.274,2.132,0],[1.274,2.132,1.731])
  // The switch controls power. Taking the strand down hides the cord as well.
  r.fairyFixture=child(p,0,0,0,'fairy')
  const lights=r.fairyLights=child(r.fairyFixture)
  r.fairyHalos=[]
  const cord=u=>[1.228,2.13-.078*Math.abs(Math.sin(4*pi*u)),2.798*(u-.5)]
  path(lights,m.Dune,.005,...Array.from({length:57},(_,i)=>cord(i/56)))
  const shape=new T.Shape()
  for(let i=0;i<10;i++){
    const a=i*pi/5;const n=i%2?.023:.046
    shape[i===0?'moveTo':'lineTo'](Math.sin(a)*n,Math.cos(a)*n)
  }
  shape.closePath()
  const star=new T.ExtrudeGeometry(shape,{depth:.015,bevelThickness:.004,bevelSize:.004,bevelSegments:2})
  const light=shine('#ffe591')
  for(let i=0;i<13;i++){
    const [x,y,z]=cord((i+.5)/13)
    path(lights,m.Brass,.004,[x,y,z],[x,y-.037,z])
    object(lights,star,light,x,y-.055,z).rotation.y=-pi/2
    r.fairyHalos.push(halo(lights,x-.017,y-.055,z,.256))
  }
}
function textiles(p,r,m){
  const rug=fabric('#fff3df','runner',(g,rand)=>{
    g.fillStyle='#b86646';g.fillRect(0,0,512,512)
    for(const a of [0,1]){
      for(const [x,w,c] of [[12,6,'#f2c894'],[22,16,'#3e7167'],[44,3,'#f2c894']]){
        g.fillStyle=c;g.fillRect(x,0,w,512)
      }
      for(let i=0;i<16;i++){
        g.save();g.translate(29,32*i);g.rotate(pi/4)
        g.fillStyle='#ffdb92';g.fillRect(-5,-5,10,10);g.restore()
      }
      g.translate(512,0);g.scale(-1,1)
    }
    for(let i=-1;i<5;i++)for(let j=-1;j<4;j++){
      g.save();g.translate(88+j*112,128*i+64*(j%2));g.rotate(pi/4)
      for(let k=0;k<3;k++){
        g.fillStyle=['#d88a58','#f4d099','#a9482a'][k]
        const w=[24,16,8][k];g.fillRect(-w,-w,2*w,2*w)
      }
      g.restore()
    }
    weave(g,rand)
  })
  rug.map.repeat.set(1,5)
  r.runner=object(p,new T.PlaneGeometry(.757,4.25),rug,-.233,.006,-.164);r.runner.rotation.x=-pi/2
  const plaid=fabric('#fff','plaid',check)
  r.pad=box(p,plaid,.899,.711,1.104,.659,.094,.763,.045)
  r.pad.userData.action='chair'
  const flora=fabric('#fff1d4','floral',(g,rand)=>{
    g.fillStyle='#fff9e7';g.fillRect(0,0,512,512)
    for(let i=0;i<4;i++){
      g.strokeStyle='#819667';g.lineWidth=4
      g.beginPath();g.moveTo(78+i*124,512);g.lineTo(44+i*124,32);g.stroke()
      for(let j=0;j<8;j++){
        const dir=(-1)**j
        g.beginPath();g.fillStyle=j%3?'#749468':'#99a67b'
        g.ellipse(47+j*3+i*124+dir*19,70+j*56,17,38,dir*.68,0,2*pi);g.fill()
      }
    }
    weave(g,rand)
  })
  r.cushion=box(p,flora,1.238,.917,1.119,.185,.397,.623,.089)
  r.cushion.rotation.z=-.195
  const g=child(p,0,0,0,'bed')
  const quilt=r.blanket=object(g,grid(94,42,(u,v)=>{
    const x=u*2-1
    return [x*1.428,.932-.363*Math.abs(x)**23-.346*(1-v)**21+.014*Math.cos(57*x+v*7)+.01*Math.sin(v*29+u*6),2.427+.795*v+.022*Math.sin(19*u)]
  },1.8),plaid)
  quilt.visible=false
  const wall=r.decors.tapestry=child(p,-1.368,1.549,1.964,'style')
  object(wall,new T.PlaneGeometry(.634,.739),flora).rotation.y=pi/2
  path(wall,m.Nut,.014,[.013,.374,-.377],[.013,.374,.377])
}
function personal(p,r,m){
  const vinyl=r.decors.vinyl=child(p,-1.196,.819,1.101,'radio')
  box(vinyl,m.Bean,0,.046,0,.431,.092,.521,.028)
  const disc=r.vinylDisc=child(vinyl,0,.094,0)
  object(disc,new T.CylinderGeometry(.188,.188,.009,48),m.Ink)
  object(disc,new T.CylinderGeometry(.062,.062,.007,36),m.Spice,0,.009,0)
  box(disc,m.Oat,.03,.014,.01,.018,.004,.033)
  path(vinyl,m.Brass,.009,[-.162,.082,.179],[-.151,.158,.189],[.068,.121,.124])
  const cubbies=r.decors.cubbies=child(p,1.313,1.513,2.135,'packing')
  box(cubbies,m.Nut,.047,0,0,.145,.939,.822,.021)
  for(let i=0;i<5;i++)for(let j=0;j<6;j++){
    box(cubbies,m.Maple,-.04,.177*(i-2),.128*(j-2.5),.087,.164,.121,.011)
  }
  const moon=r.decors.nightlight=child(p,1.112,1.062,2.175,'moon')
  box(moon,m.Amber,.086,0,0,.496,.053,.516,.017)
  object(moon,new T.CylinderGeometry(.076,.118,.076,36),m.Brass,0,.066,0)
  r.moon=object(moon,new T.SphereGeometry(.131,36,24),shine('#ffdc94'),0,.219,0)
  r.moonGlow=halo(moon,-.133,.217,0,.89)
  // Clear the deep window ledge while keeping the spout above the kettle.
  const faucet=child(p,-1.282,.898,-1.664,'brewSink')
  object(faucet,new T.CylinderGeometry(.035,.047,.023,28),m.Brass,0,.011,0)
  path(faucet,m.Brass,.013,[0,.018,0],[0,.261,0],[.012,.314,0],[.06,.333,0],[.108,.313,0],[.116,.261,0])
  object(faucet,new T.CylinderGeometry(.017,.019,.022,24),m.Brass,.116,.262,0)
  object(faucet,new T.CylinderGeometry(.014,.014,.002,24),m.Ink,.116,.251,0)
  for(const side of [-1,1]){
    object(faucet,new T.CylinderGeometry(.016,.023,.042,20),m.Brass,0,.021,side*.081)
    object(faucet,new T.CylinderGeometry(.022,.019,.027,20),m.Ink,0,.052,side*.081)
  }
  const kettle=child(p,-1.133,.926,-2.292,'tea')
  lathe(kettle,m.Lake,0,0,0,[[0,0],[.115,0],[.152,.047],[.145,.137],[.129,.175],[.083,.211],[.077,.222],[0,.222]])
  lathe(kettle,m.Brass,0,.222,0,[[0,0],[.079,0],[.071,.011],[.018,.026],[.028,.051],[0,.053]])
  path(kettle,m.Lake,.025,[.101,.047,0],[.179,.128,0],[.211,.186,0],[.242,.197,0])
  path(kettle,m.Bean,.016,[0,.113,-.128],[0,.299,-.136],[0,.359,0],[0,.299,.131],[0,.113,.128])
  const vine=child(r.accessories,1.188,1.927,-1.89,'plant')
  lathe(vine,m.Clay,0,0,0,[[0,0],[.069,0],[.091,.115],[.096,.118],[.096,.137],[0,.137]])
  const leaf=new T.SphereGeometry(1,12,8)
  for(let a=0;a<3;a++){
    path(vine,m.Grass,.004,[0,.122,0],[-.169,.096,.079*a],[-.212,-.273,.097*a],[-.208,-.511+.087*a,.099*a])
    for(let i=0;i<10-a;i++){
      const dir=(-1)**i
      const l=object(vine,leaf,i%2?m.Grass:m.Lake,-.215,-.058*i,.099*a+dir*.036)
      l.rotation.x=dir*.639;l.scale.set(.011,.053,.029)
    }
  }
  for(const [x,z] of [[0,-2.698],[0,2.623]]){
    const fill=new T.PointLight('#ffd9a5',1.57,4.71,1.61)
    fill.position.set(x,2.074,z);p.add(fill)
  }
}
export async function buildCabin(parent,glassMaterial){
  const m=await assembly(parent,'salon')
  m.Grass=solid("#93af49")
  m.Clay=solid("#d98550")
  const r={panel:m.Maple,decors:{},accessories:child(parent)}
  pictureWindow(parent,r,m,glassMaterial??new T.MeshBasicMaterial({color:'#d2efff',transparent:true,opacity:.026,depthWrite:false}))
  textiles(parent,r,m)
  personal(parent,r,m)
  livedIn(parent,r,m)
  return r
}
export async function buildCoach(parent){
  const shell=child(parent)
  await assembly(shell,'coach')
  paintedBadge(shell,-1.708,1.136,0,-pi/2,.757,.408,'outside')
  paintedBadge(shell,0,.684,-4.685,pi,.574,.133,'registration')
  paintedBadge(shell,0,.684,4.648,0,.574,.133,'registration')
  paintedBadge(shell,1.593,1.116,-.312,pi/2,1.273,.626,'outside')
  contact(shell,0,.011,0,5.761,12.23,.53)
  for(const x of [-1.538,1.538])for(const z of [-2.965,2.911])contact(shell,x,.014,z,.95,1.694,.8)
  return shell
}
function paintedBadge(p,x,y,z,angle,w,h,kind){
  const ink=pattern('willow-'+kind,(g,r)=>{
    if(kind==='registration'){
      g.fillStyle='#194d4f';g.fillRect(0,0,512,512)
      g.fillStyle='#f8e1ad';g.font='bold 117px Georgia';g.textAlign='center'
      g.scale(1,3.1);g.fillText(' 04 · 000 ',256,121,493)
      return
    }
    const fore=kind==='door'?'#945431':'#f2c987'
    g.strokeStyle=g.fillStyle=fore
    g.lineWidth=3
    g.beginPath();g.arc(256,132,74,0,pi*2);g.stroke()
    g.save()
    g.clip()
    g.beginPath();g.arc(294,110,28,0,pi*2);g.fill()
    g.beginPath();g.moveTo(175,199);g.lineTo(237,94);g.lineTo(266,145)
    g.lineTo(296,128);g.lineTo(345,199);g.closePath();g.fill()
    g.restore()
    for(const s of [-1,1])for(let i=0;i<5;i++){
      g.beginPath();g.ellipse(256+s*(103+21*i),176-i*13,11,23,s*(.12*i+.53),0,pi*2);g.fill()
    }
    g.scale(1,2);g.textAlign='center';g.font='italic bold 96px Georgia'
    g.fillText('Willow',256,195)
    g.font='bold 30px Georgia';g.fillText('S L O W    R O A D',256,229)
  })
  const paint=new T.MeshStandardMaterial({map:ink,transparent:true,alphaTest:.22,roughness:.71})
  const sign=object(p,new T.PlaneGeometry(w,h),paint,x,y,z)
  sign.rotation.y=angle
  sign.castShadow=false;sign.raycast=()=>{}
}
function contact(p,x,y,z,w,d,opacity=.6){
  const map=pattern('shade',g=>{
    const grad=g.createRadialGradient(256,256,0,256,256,256)
    grad.addColorStop(0,'#310f04');grad.addColorStop(.45,'#310f04d8');grad.addColorStop(1,'#310f0400')
    g.fillStyle=grad;g.fillRect(0,0,512,512)
  })
  const o=object(p,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity}),x,y,z)
  o.rotation.x=-pi/2;o.raycast=()=>{}
}
function livedIn(p,r,m){
  for(const s of [-1,1])contact(p,s*.757,.008,-3.175,1.128,1.277,.83)
  contact(p,.283,.011,0,.793,.803,.45)
  contact(p,1.217,.01,-.133,1.529,3.31,.49)
  contact(p,-1.172,.009,-1.647,1.551,3.556,.57)
  contact(p,-1.178,.01,1.644,1.268,2.654,.53)
  contact(p,0,.015,2.541,4.779,.997,.59)
  const sketch=child(r.accessories,1.14,.849,-2.121)
  box(sketch,m.Bean,0,.151,0,.046,.301,.39,.021)
  box(sketch,m.Dune,-.025,.151,0,.02,.262,.351,.009)
  paintedBadge(sketch,-.039,.154,0,-pi/2,.296,.226,'door')
  paintedBadge(r.accessories,-1.288,1.507,0,pi/2,.586,.479,'inside')
  // Cut-paper garland slung from the roof of the cockpit.
  const bunting=r.bunting=child(p)
  const line = u=>[(u-.5)*2.43,2.26-.159*Math.sin(u*pi),-2.841]
  path(bunting,m.Nut,.004,...Array.from({length:22},(_,i)=>line(i/21)))
  for(let i=1;i<=13;i++){
    const u=i/14
    const pts=[line(u-.029),line(u+.029),line(u)]
    pts[2][1]-=.155;pts[2][2]+=.009
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3))
    geom.setIndex([0,1,2]);geom.computeVertexNormals()
    const material=solid(['#b05d35','#587472','#eeb252','#90a095','#fef0d0'][i%5])
    material.side=T.DoubleSide
    object(bunting,geom,material)
  }
  // A small wooden wind pendant on the rear view mirror.
  path(r.accessories,m.Bean,.003,[0,1.991,-3.984],[0,1.912,-3.954],[.01,1.857,-3.934])
  object(r.accessories,new T.OctahedronGeometry(.041),m.Brass,.01,1.843,-3.934).scale.y=1.38
  // Edges of a striped runner hanging over the foot of the bed.
  const runner=fabric('#fff','cover',(g,random)=>{
    g.fillStyle='#b76440';g.fillRect(0,0,512,512)
    for(const x of [26,39,61,452,473,486]){
      g.fillStyle='#f5dcac';g.fillRect(x,0,5,512)
    }
    for(let j=0;j<6;j++)for(let i=0;i<4;i++){
      g.save();g.translate(128+i*83,42+j*85);g.rotate(pi/4)
      g.fillStyle='#f5cf8e';g.fillRect(-17,-17,34,34)
      g.fillStyle='#733e34';g.fillRect(-10,-10,20,20);g.restore()
    }
    weave(g,random)
  })
  const drape=grid(48,42,(u,v)=>[-1.056+.769*u,.919-.612*(1-v)**12+.017*Math.cos(27*u+v),2.316+.855*v+.015*Math.sin(11*u)])
  r.bedThrow=object(p,drape,runner);r.bedThrow.userData.action='bed'
}
