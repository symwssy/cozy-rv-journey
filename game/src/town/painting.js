import * as T from 'three'

// Small hand-painted textures shared by every tree. The typed coordinates on
// the lane are measured in town metres so the shade stays fixed to its source.
const tau=2*Math.PI
function seeded(start){
 return (a=0,b=1)=>a+(b-a)*((start=(Math.imul(start,1664525)+1013904223)>>>0)/4294967296)
}
function paper(size){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 return canvas.getContext('2d')
}
function finish(g,tile=false){
 const map=new T.CanvasTexture(g.canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 if(tile)map.wrapS=map.wrapT=T.RepeatWrapping
 return map
}
function ellipse(g,x,y,a,b,angle,color){
 g.beginPath();g.ellipse(x,y,a,b,angle,0,tau);g.fillStyle=color;g.fill()
}
function leaf(g,x,y,d,a,color,edge){
 g.save()
 g.translate(x,y);g.rotate(a)
 g.beginPath();g.moveTo(-d*.36,0)
 g.bezierCurveTo(-d*.13,-d*.35,d*.51,-d*.38,d*.83,-d*.035)
 g.quadraticCurveTo(d*.15,d*.446,-d*.36,0)
 g.fillStyle=color;g.fill()
 if(edge){
  g.fillStyle=edge;g.beginPath()
  g.moveTo(-d*.36,0);g.bezierCurveTo(-d*.13,-d*.35,d*.51,-d*.38,d*.83,-d*.035)
  g.quadraticCurveTo(d*.5,-d*.22,-d*.36,0);g.fill()
 }
 g.restore()
}
function brushCanopy(){
 const g=paper(512),rand=seeded(34)
 // Separate layers of cool recesses, warm upper sprays and the fine backlit fringe.
 const swatches=['#355f49','#376846','#447944','#579040','#6e9b3f','#8db43d','#a4be44','#bfce52','#d0db66','#ebea89']
 const lobes=[]
 for(let i=0;i<48;i++){
  const a=tau*(i*.618),radius=Math.sqrt(i/47)*184
  const x=255+Math.cos(a)*radius,y=255+Math.sin(a)*radius*.93
  lobes.push([x,y,rand(41,65),Math.floor(4.9+(245-y)/57+rand(-1.45,1.36))])
 }
 lobes.sort((a,b)=>b[1]-a[1])
 for(const [x,y,r,c] of lobes){
  ellipse(g,x,y,r*.85,r*.72,rand(-.54,.54),swatches[Math.max(0,c-3)])
  for(let j=0;j<81;j++){
   const a=rand(0,tau),d=r*Math.sqrt(rand(.05,1.08))
   const u=x+Math.cos(a)*d,v=y+Math.sin(a)*d*.75
   const index=Math.min(9,Math.max(0,Math.floor(c+rand(-1.6,1.46)+(y-v)/r*2.7)))
   leaf(g,u,v,rand(12,30),a+rand(-.96,.96),swatches[index],j%3===0?'#fff5989d':null)
  }
 }
 return finish(g)
}
function bark(){
 const g=paper(384),rand=seeded(82)
 g.fillStyle='#b99a7b';g.fillRect(0,0,384,384)
 for(let j=0;j<255;j++){
  const x=rand(-10,394),y=rand(-140,369)
  g.beginPath();g.moveTo(x,y)
  g.bezierCurveTo(x-8,y+47,x+rand(-16,10),y+78,x+3,y+rand(98,201))
  g.lineWidth=rand(.74,9);g.lineCap='round'
  g.strokeStyle=j%3?'#553b3030':'#f2d19734';g.stroke()
 }
 for(let i=0;i<8;i++){
  const x=rand(12,372),y=rand(45,346)
  for(let j=3;j>0;j--)ellipse(g,x,y,4*j,10*j,.046,j%2?'#6244385c':'#b68e6588')
 }
 return finish(g,true)
}
function flowers(){
 const g=paper(192),rand=seeded(41)
 for(let i=0;i<11;i++){
  const a=(i+rand(-.2,.2))*tau/11
  const x=96+Math.cos(a)*47,y=96+Math.sin(a)*47
  const c=Math.floor(rand(215,255))
  ellipse(g,x,y,rand(34,46),rand(13,22),a,'rgb('+c+','+c+','+c+')')
  ellipse(g,x+Math.sin(a)*4,y-Math.cos(a)*4,27,3.26,a,'#ffffffb3')
  ellipse(g,x,y,29,1.56,a,'#8055315f')
 }
 ellipse(g,96,96,24,24,0,'#f7cd72')
 return finish(g)
}
function plaster(){
 const rand=seeded(924),g=paper(512)
 g.fillStyle='#fcf9ee';g.fillRect(0,0,512,512)
 for(let j=0;j<9500;j++){
  const x=rand(0,512),y=rand(0,512),big=j<1400
  ellipse(g,x,y,rand(1,big?31:3.6),rand(.5,big?10:1.7),rand(-.35,.36),j%3?'#8062340d':'#fffbdf48')
 }
 // Occasional flecks of old limewash show through, leaving the plaster mostly quiet.
 for(let j=0;j<34;j++){
  const x=rand(12,487),y=rand(13,486)
  g.fillStyle='#bd874635';g.fillRect(x,y,rand(14,46),rand(5,11))
  g.fillStyle='#bd874659';g.fillRect(x-3,y+10,rand(5,26),rand(4,7))
 }
 return finish(g,true)
}

export function townSurfaces(){
 const barkMap=bark(),spray=brushCanopy(),stucco=plaster()
 const shrub=new T.MeshLambertMaterial({map:spray,alphaTest:.5,side:T.DoubleSide})
 shrub.emissive.set('#4a5431')
 shrub.emissiveMap=spray
 const trunk=new T.MeshLambertMaterial({map:barkMap})
 const flower=new T.MeshLambertMaterial({map:flowers(),alphaTest:.48,side:T.DoubleSide})
 function textureWalls(o){
  if(!['stone','plaster','tile','canvas'].includes(o.material.name))return
  const g=o.geometry,{position:p,normal:n}=g.attributes
  const uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
  const scale=o.material.name==='plaster'?.32:.63
  for(let i=0;i<p.count;i++){
   const horizontal=Math.abs(n.getY(i))>.66
   uv.setXY(i,(Math.abs(n.getX(i))>.65?p.getZ(i):p.getX(i))*scale,(horizontal?p.getZ(i):p.getY(i))*scale)
  }
  g.setAttribute('uv',uv);o.material.map=stucco
 }
 // A small rustle runs along each spray's edge, leaving the woody base fixed.
 const breeze={value:0}
 if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  shrub.onBeforeCompile=shader=>{
   shader.uniforms.leafTime=breeze
   shader.vertexShader='uniform float leafTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    #ifdef USE_INSTANCING
     float phase=instanceMatrix[3].x*.84+instanceMatrix[3].z*.67;
     transformed.x+=sin(leafTime*1.25+phase+uv.y*1.65)*.012*uv.y;
     transformed.y+=cos(leafTime*1.68+phase+uv.x*2.2)*.006*uv.y;
    #endif`)
  }
 }
 return {shrub,trunk,flower,textureWalls,breeze}
}

export function paintStreet(image){
 const g=paper(2048),rand=seeded(329)
 g.drawImage(image,0,0,2048,2048)
 g.translate(1024,1024);g.scale(32,32)
 // Uneven flagstones beneath the wheels, stepping stones leading to the store.
 function pave(x,z,w,h,a,c){
  g.save()
  g.translate(x,z);g.rotate(a)
  const b=rand(.055,.123)
  g.beginPath();g.moveTo(-w*.5+b,-h*.5)
  g.lineTo(w*.5-b,-h*.5);g.lineTo(w*.5,-h*.5+b)
  g.lineTo(w*.5-b*.35,h*.5-b);g.lineTo(w*.5-b*1.5,h*.49)
  g.lineTo(-w*.5+b,h*.5);g.lineTo(-w*.5,h*.5-b)
  g.lineTo(-w*.5,-h*.5+b);g.closePath()
  g.lineWidth=.037;g.strokeStyle='#865d3b98';g.stroke()
  g.fillStyle=c;g.fill()
  g.beginPath();g.moveTo(-w*.5+b,-h*.5+.027);g.lineTo(w*.5-b,-h*.5+.027)
  g.lineWidth=.034;g.strokeStyle='#ffefd498';g.stroke()
  g.restore()
 }
 const paving=['#e2c294bf','#ddc294a8','#d4b280ba','#bfa586aa','#e9d2afae','#c4af95bd']
 for(let j=0;j<14;j++){
  const z=16.66-j*.436,x=Math.max(0,j-6)*.41
  for(let i=-5;i<=5;i++){
   if(rand()<.13+Math.abs(i)*.05+j*.029)continue
   const X=x+i*.726+j%2*.341+rand(-.08,.08)
   pave(X,z+rand(-.039,.039),rand(.56,.742),rand(.312,.434),rand(-.12,.11),paving[Math.floor(rand(0,6))])
  }
 }
 for(let i=0;i<21;i++){
  const x=2.61+i*.548
  pave(x,5.19+rand(-.047,.047),.531,.365,rand(-.06,.05),'#d2b48ca3')
 }
 for(let i=0;i<2050;i++){
  const x=rand(-5.5,15.5),z=rand(4,17.5)
  ellipse(g,x,z,rand(.022,.116),rand(.017,.05),rand(-2,2),i%2?'#573e2542':'#ffe9b894')
 }
 function penumbra(x,z,w,h,strength){
  g.save();g.translate(x,z);g.scale(w,h)
  const grad=g.createRadialGradient(0,0,.045,0,0,1)
  grad.addColorStop(0,'rgba(42,41,34,'+strength+')')
  grad.addColorStop(.62,'rgba(39,42,34,'+strength*.6+')')
  grad.addColorStop(1,'rgba(49,41,28,0)')
  g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore()
 }
 // Contact wash is independent of dynamic shadow quality. All other shadows
 // track the sun via Three's directional map.
 for(const [x,z,w,h] of [
  [3.252,3.286,.73,.692],[13.624,3.241,.731,.77],[14.417,-4.67,.718,.672],[-1.22,7.68,1.92,.89],[6,3.65,2.32,.96],[11,3.65,2.32,.96],[7.1,12.34,1.95,1.29],
  [16,-3.8,2.3,.95],[-4.75,16.2,2.36,.97],[8.5,2.2,5.75,2.36],[-4.85,8.3,.57,.58],
  [0,18.72,6.85,3.57],[5.27,-12.52,3.55,1.56],[-1.13,6.32,1.65,1.48],[12.5,10.16,1.56,1.54]
 ])penumbra(x,z,w,h,.63)
 // Watercoloured leaf shadow clusters softly cross the entrance stones.
 for(const [x,z,w,h] of [[-3.1,6,4.52,2.91],[9.91,8.05,3.67,2.26],[-1.22,14.3,3.81,1.54],[1.625,9.69,3.31,1.74],[-5.28,-4.86,2.66,2.5],[15.62,-6.94,3.78,2.53]]){
  penumbra(x,z,w,h,.312)
  for(let j=0;j<36;j++){
   const a=rand(0,tau),r=Math.sqrt(rand(.01,1))
   const u=x+Math.cos(a)*r*w,v=z+Math.sin(a)*r*h
   for(let k=0;k<25;k++){
    const xx=u+rand(-.83,.83),zz=v+rand(-.55,.57)
    ellipse(g,xx,zz,rand(.079,.32),rand(.046,.144),rand(-.77,.5),k%5?'#2e463c2f':'#fff0ab51')
   }
  }
 }
 for(let i=0;i<133;i++){
  const a=rand(0,tau),r=rand(.26,3.75)
  leaf(g,-1.16+Math.cos(a)*r,6.45+Math.sin(a)*r,rand(.084,.2),a,i%2?'#bc722270':'#9e793674','#eec37975')
 }
 return g.canvas
}
