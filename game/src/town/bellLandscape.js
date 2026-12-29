import * as T from 'three'
import {PI,group,mesh,patch,disk,block,egg,paint,ink,lettering,sheet,bronze,seeded,batch,paper} from '../studio'
import {areas,parking} from '../pasture'
import {pitch,tracks,altitude,deck} from '../pasturePaths'

const timber=ink('#ffffff',{map:paint(512,96,(g,w,h)=>{
 const rand=seeded(335)
 g.fillStyle='#865136';g.fillRect(0,0,w,h)
 for(let i=0;i<260;i++){
  const x=rand()*w,y=rand()*h
  g.strokeStyle=i%2?'#e9b77536':'#371b0b30';g.lineWidth=rand()*1.6
  g.beginPath();g.moveTo(x-160,y);g.quadraticCurveTo(x,y+rand()*9-4,x+170,y);g.stroke()
 }
})})
const pine='#235e52',tile='#b54b32',stone='#baab91'
export const houses=[
 [-82,27,'站棚 · 犬舍',pine],[-2,55,'绫姨杂货铺',tile],[10,55,'车匠 · 寄信桌','#d18a3d'],
 [-10,19,'07 · 住宅',tile],[-68,-69,'羊毛工坊',tile],[81,31,'挤奶棚',tile],[45,7,'乳品工坊','#d68735']
]
function grass(){
 const random=seeded(738)
 return paint(2048,2048,(g,w)=>{
  const step=w/300
  g.translate(w/2,w*.55);g.scale(step,step)
  const gradient=g.createLinearGradient(0,-125,14,85)
  ;['#567254','#90aa4c','#bfc359','#a9ba63','#8eaa58'].forEach((c,i)=>gradient.addColorStop(i/4,c))
  g.fillStyle=gradient;g.fillRect(-150,-165,300,300)
  for(let i=0;i<2300;i++){
   g.fillStyle=i%2?'#ffde5c10':'#2e69200e'
   g.beginPath();g.ellipse(random()*300-150,random()*300-165,1+random()*10,random()*4,0,0,PI*2);g.fill()
  }
  g.lineJoin=g.lineCap='round'
  const lines=[...tracks,[[-55,64],[-17,70],[8,29],[56,60],[93,24],[93,-67],[70,-79]],...houses.map(([x,z],i)=>[[x,z],areas[[1,2,2,3,6,10,11][i]][1],areas[[1,2,2,3,6,10,11][i]][2]]).map(([a,x,z])=>[a,[x,z]])]
  for(const [width,color] of [[5.1,'#b1a462'],[4.4,'#dab780'],[3.65,'#e4c794']]){
   g.strokeStyle=color
   lines.forEach((line,i)=>{
    g.lineWidth=width*(i===tracks.length?1.7:1)
    g.beginPath()
    for(const [x,z] of line)g.lineTo(x,z)
    g.stroke()
   })
  }
  g.fillStyle='#d0b999';g.beginPath();g.arc(0,24,14,0,PI*2);g.fill()
  for(let i=0;i<165000;i++){
   g.fillStyle=['#2e552634','#faf2ac48','#fff0b32d','#55733628'][i%4]
   g.fillRect(random()*300-150,random()*300-165,.09+random()*.25,.11)
  }
 })
}
function house(root,boxes,x,z,name,color,lit,cabin=false){
 const y=altitude(x,z),g=group(root,x,y,z)
 const width=cabin?1:1.28
 g.scale.set(width,1,1.18)
 const wall=cabin?'#bc9771':name==='挤奶棚'?'#b5543e':'#f4d9a6'
 function solid(m,a,b,c,w,h,d){
  block(g,m,a,b,c,w,h,d)
  boxes.push([x+(a-w/2)*width-.32,x+(a+w/2)*width+.32,z+(c-d/2)*1.18-.32,z+(c+d/2)*1.18+.32])
 }
 block(g,timber,0,-.37,0,8,.82,6)
 for(let j=0;j<12;j++)block(g,j%2?timber:'#97643e',0,.047,j*.5-2.75,7.96,.064,.492)
 block(g,'#935239',0,.09,1.04,2.38,.02,2.91)
 for(const s of [-1,1])block(g,'#eac58b',s*1.04,.103,1.04,.054,.012,2.82)
 solid(wall,0,1.6,-3,8,3.2,.26)
 const light=ink('#94c3c8',{emissive:'#ffac39',emissiveIntensity:0})
 lit.push(light)
 for(const side of [-1,1]){
  solid(wall,side*3.9,1.6,0,.24,3.2,6)
  solid(wall,side*2.52,1.6,3,2.96,3.2,.25)
  for(const i of [1.05,3.91])block(g,timber,side*i,1.62,3.15,.19,3.3,.19)
  const a=side*2.52
  block(g,timber,a,1.7,3.14,1.65,1.69,.16)
  block(g,light,a,1.7,3.24,1.44,1.47,.05)
  block(g,paper,a,1.7,3.29,1.51,.07,.09);block(g,paper,a,1.7,3.29,.07,1.52,.09)
  block(g,timber,a,.84,3.33,1.94,.2,.51)
  block(g,pine,a,.99,3.38,1.7,.23,.24)
  for(let k=-3;k<=3;k++)egg(g,k%2?'#ffe1ae':'#e57661',a+k*.23,1.11,3.48,.122)
  for(let i=0;i<9;i++)block(g,i%2?color:tile,side*2.19,4.06,i*.89-3.55,5,.24,.92).rotation.z=-side*.462
  block(g,timber,side*2.18,3.95,4,5,.29,.2).rotation.z=-side*.462
  for(let k=0;k<6;k++)block(g,timber,side*3.65,.29+k*.42,-1.6,.41,.13,2.6)
 }
 for(let j=0;j<10;j++)block(g,wall,0,3.14+j*.193,0,8-j*.8,.21,6.05)
 block(g,timber,0,3.12,3.17,8.33,.24,.2)
 block(g,stone,2.8,4.2,-.86,.77,2.54,.72)
 block(g,timber,2.8,5.52,-.86,.95,.21,.89)
 block(g,timber,0,2.83,3.29,3.05,.69,.13)
 sheet(g,lettering(name,pine,paper),0,2.83,3.38,2.93,.59)
 // A lit glass globe under the awning and a brass foot on the doorpost.
 block(g,timber,-1.13,2.31,3.43,.11,.09,.57)
 disk(g,bronze,-1.13,2.2,3.64,.13,.15,.04)
 egg(g,light,-1.13,2.04,3.64,.11,.14,.11)
 disk(g,bronze,-1.13,1.9,3.64,.12,.045)
 for(let j=-5;j<=5;j++){
  block(g,j%2?color:paper,j*.603,2.72,3.96,.607,.115,1.34).rotation.x=.28
  block(g,j%2?color:paper,j*.603,2.43,4.59,.609,.26,.12)
 }
 solid(timber,0,.52,-1.73,5,1,1)
 block(g,'#be8251',0,1.04,-1.73,5.27,.11,1.18)
 sheet(g,lettering(name,pine,paper),0,2.13,-2.84,2.9,.66)
 for(let i=-2;i<=2;i++){
  if(name.includes('毛'))egg(g,[tile,pine,paper,'#d99736','#7280af'][i+2],i*.75,1.34,-1.72,.32,.26,.26)
  else can(g,i*.75,1.1,-1.72,i+5)
 }
 batch(g)
}
function can(g,x,y,z,i){
 disk(g,'#c5d6d1',x,y+.34,z,.225,.65,.21)
 disk(g,'#688382',x,y+.67,z,.24,.12,.14)
 disk(g,timber,x,y+.76,z,.17,.08)
 sheet(g,lettering('0'+i,'#f8e1b5','#663423',160,90),x,y+.38,z+.224,.28,.16)
}
export function landscape(root,boxes){
 const rng=seeded(327),lit=[],staticGroup=group(root),village=group(root)
 const ground=patch(root,ink('#ffffff',{map:grass()}),220,220,(u,v)=>{
  const x=300*u-150,z=135-300*v
  let y=altitude(x,z)
  if((x<=-36&&Math.abs(z)<4)||(x<=-72&&z>=44)||z>85)y=-1.03
  return [x,y,z]
 })
 ground.castShadow=false
 const water=ink('#599fae',{roughness:.31,metalness:.16})
 block(root,water,0,-.35,0,295,.08,262)
 for(let j=0;j<125;j++){
  const x=-98+rng()*61,z=(j%2?1:-1)*(3.67+rng()*.97)
  if(Math.abs(x+66)>3)egg(staticGroup,j%3?stone:'#9c9889',x,-.03,z,.18+rng()*.54,.13+rng()*.28,.29+rng()*.39)
 }
 for(let j=0;j<280;j++){
  const x=-99+rng()*62,z=-3.5+rng()*7
  block(staticGroup,j%2?'#77b9b7':'#c0dad0',x,-.295,z,.24+rng()*1.6,.018,.054)
 }
 // A stone vault over the stream with voussoirs on both exposed faces.
 for(const s of [-1,1]){
  for(let k=0;k<19;k++){
   const a=(k-9)*.099
   block(staticGroup,k%2?'#b6a084':'#c7b697',-66+s*2.09,-3.18+3.65*Math.cos(a),4.72*Math.sin(a),.62,.61,.49,.028).rotation.x=a
  }
 }
 for(let i=-6;i<=6;i++){
  const y=deck(-66,i)
  block(staticGroup,stone,-66,y-.19,i,5,.48,1.11).rotation.x=.042*i
  for(const s of [-1,1])block(staticGroup,'#cdbc9c',-66+s*2.27,y+.35,i,.48,.94,1.01,.06)
 }
 for(const h of houses)house(root,boxes,...h,lit)
 for(const [x,z] of [[-42,-140],[-30,-143],[-21,-135],[-47,-130]])house(village,boxes,x,z,'雾铃村',timber,lit,true)
 for(let i=0;i<100;i++){
  const x=-100+rng()*200,z=-94+rng()*170
  if(Math.abs(x)<93&&Math.abs(z)<80&&Math.abs(x+72)>3)continue
  const y=altitude(x,z),h=2.1+3*rng()
  disk(staticGroup,timber,x,y+1,z,.19,2)
  for(let k=0;k<3;k++)disk(staticGroup,['#3c6950','#528057','#658b4b'][k],x,y+h*(.53+k*.19),z,h*(.37-k*.053),h*.66,.04,8)
 }
 const fence=(x,z,dx,dz,n)=>{
  const endX=x+dx*(n-1),endZ=z+dz*(n-1)
  boxes.push([Math.min(x,endX)-.31,Math.max(x,endX)+.31,Math.min(z,endZ)-.31,Math.max(z,endZ)+.31])
  for(let i=0;i<n;i++){
   const a=x+dx*i,b=z+dz*i,y=altitude(a,b)
   block(staticGroup,timber,a,y+.59,b,.14,1.29,.15)
   if(i===0)continue
   const prev=altitude(a-dx,b-dz)
   for(const level of [.45,.91]){
    const beam=block(staticGroup,'#a97445',a-dx/2,(y+prev)/2+level,b-dz/2,.1,.14,Math.hypot(dx,dz,y-prev)+.13)
    beam.lookAt(a,y+level,b)
   }
  }
 }
 fence(-53,52,2.1,0,8);fence(-54,45,2.2,0,8)
 fence(-70,57,0,-2.2,8);fence(-47,66,2.2,0,10)
 for(const side of [-1,1]){
  fence(side*30,-7,side*2.5,0,12);fence(side*73,-7,side*2.5,0,10)
  fence(side*22,-34,0,-2.5,12);fence(side*91,-26,0,-2.5,17)
  fence(side*50,-92,side*2.5,0,15)
 }
 // One vertex-colour mesh for fine pasture blades, broken up along the paths.
 const blades=[],pigment=[]
 const tones=['#83a342','#82a344','#b0be51','#869649','#c1cb6c','#829c34'].map(c=>new T.Color(c))
 const roads=tracks.flatMap(line=>line.slice(1).map(([x,z],j)=>{
  const [a,b]=line[j],u=x-a,v=z-b
  return [a,b,u,v,1/(u*u+v*v)]
 }))
 for(let i=0;i<19000;i++){
  const x=rng()*196-98,z=rng()*178-100
  if(houses.some(([a,b])=>Math.abs(a-x)<4.9&&Math.abs(b-z)<4.1)||z< -100)continue
  if(Math.abs(z)<4&&x< -34||x< -72&&z>44||x*x+(z-24)**2<205)continue
  if(roads.some(([a,b,u,v,inv])=>{
   const k=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)*inv))
   return (x-a-u*k)**2+(z-b-v*k)**2<5.8
  }))continue
  const h=.06+rng()*.23,y=altitude(x,z)-.035
  for(let j=0;j<5;j++){
   const a=x+rng()*.41,b=z+rng()*.41,q=tones[(rng()*tones.length)|0]
   blades.push(a-.045,y,b,a+.045,y,b+.036,a+rng()*.24-.105,y+h+rng()*.09,b+.07)
   for(const n of [.66,.72,1.32])pigment.push(q.r*n,q.g*n,q.b*n)
  }
 }
 const tuft=new T.BufferGeometry()
 tuft.setAttribute('position',new T.Float32BufferAttribute(blades,3))
 tuft.setAttribute('color',new T.Float32BufferAttribute(pigment,3))
 tuft.computeVertexNormals()
 const field=mesh(root,tuft,ink('#ffffff',{vertexColors:true,side:T.DoubleSide}))
 field.castShadow=false
 for(let i=0;i<620;i++){
  const x=rng()*180-90,z=rng()*146-83
  if(Math.abs(z)<6||Math.abs(x)<17||houses.some(([a,b])=>Math.abs(a-x)<5&&Math.abs(b-z)<4))continue
  const y=altitude(x,z)
  for(let j=0;j<3;j++)block(staticGroup,'#79913b',x+.06*j,y+.12,z,.017,.27,.015).rotation.z=j*.31-.33
  if(i%6===0)egg(staticGroup,i%12?'#fff1b1':'#d46c91',x,y+.27,z,.09,.065,.083)
 }
 // Bell tower, benches, observation platform, telescope and dye rack.
 const tower=group(root,0,0,17)
 boxes.push([-1.7,1.7,15.3,18.7])
 block(tower,'#dfbd8e',0,3,0,3,6,3)
 for(const s of [-1,1])for(const q of [-1,1])block(tower,timber,s*1.34,7,q*1.34,.22,2.4,.22)
 disk(tower,tile,0,9.4,0,3,2.7,.18,4).rotation.y=PI/4
 disk(tower,bronze,0,6.97,0,.82,1.31,.38)
 disk(tower,timber,0,4.53,1.52,1.02,.2).rotation.x=PI/2
 disk(tower,paper,0,4.53,1.66,.91,.12).rotation.x=PI/2
 block(tower,timber,0,4.84,1.76,.08,.68,.09)
 block(tower,timber,.26,4.53,1.76,.59,.09,.09)
 for(const [x,z] of [[-60,59],[4,25],[66,-84]]){
  const y=altitude(x,z)
  for(let k=0;k<3;k++)block(staticGroup,timber,x,y+.52,z+k*.18,2.8,.1,.17)
  for(const s of [-1,1])block(staticGroup,pine,x+s,y+.29,z+.2,.11,.58,.48)
  block(staticGroup,timber,x,y+.96,z+.59,2.8,.37,.09)
 }
 const scope=group(root,64,altitude(64,-85),-85)
 for(const s of [-1,1])block(scope,timber,s*.29,.69,0,.09,1.56,.09).rotation.z=s*.42
 disk(scope,bronze,0,1.54,0,.18,1.4,.09).rotation.x=1.34
 const rack=group(root,-72,altitude(-72,-65),-65)
 for(const x of [-2,2])block(rack,timber,x,.98,0,.15,2,.15)
 block(rack,timber,0,1.85,0,4.2,.12,.12)
 for(let j=0;j<6;j++)block(rack,[paper,'#f0c384',tile][j%3],j*.61-1.5,1.25,0,.52,1.28,.26,.08)
 const yarn=egg(rack,'#407ba4',1.6,1.36,.19,.31,.47,.27)
 const milkCart=group(root)
 block(milkCart,timber,0,.53,0,1.58,.29,2.76)
 for(const s of [-1,1])for(const q of [-1,1]){
  disk(milkCart,'#313941',s*.79,.35,q*.84,.35,.13).rotation.z=PI/2
  can(milkCart,s*.38,.67,q*.59,7)
 }
 block(milkCart,pine,0,1.24,1.06,1.58,1.32,.61)
 for(const [x,z] of [[-73,34],[-47,41],[-44,44],[-59,34],[-37,45],[14,32],[15,24],[-16,27],[17,50],[-54,26],[-68,54],[-70,37]]){
  const g=group(root,x,altitude(x,z),z)
  disk(g,timber,0,1.95,0,.245,4,.139,9)
  for(let j=0;j<13;j++)egg(g,['#527d39','#779542','#9eac43'][j%3],Math.sin(j*3)*1.09,3.45+rng()*1.5,Math.cos(j*3)*1.12,1.37,1.24,1.17)
  batch(g)
 }
 for(const [x,z] of [[-66,56],[-73,38],[4,21],[-7,38],[9,51],[36,12],[77,41]]){
  boxes.push([x-.94,x+2.58,z-.85,z+.85])
  const g=group(root,x,0,z)
  for(let j=0;j<3;j++){
   const a=j===2?.8:j*1.64,y=j===2?2.12:.74
   disk(g,'#dbab52',a,y,0,.74,1.59,.74,24).rotation.z=PI/2
   for(const s of [-1,1])disk(g,timber,a+.42*s,y,0,.755,.042).rotation.z=PI/2
  }
  batch(g)
 }
 // A few pairs of hoof marks and loose fleece remain when the flock has passed.
 for(let j=0;j<16;j++){
  const z=j*.57-4,x=-66+.32*Math.sin(j*.88)
  for(const s of [-1,1])egg(staticGroup,'#926942',x+s*.05,deck(x,z)+.065,z,.035,.018,.086)
 }
 for(let j=0;j<9;j++)egg(staticGroup,paper,-64.1+Math.sin(j)*.04,deck(-64,4)+.14,4+j*.037,.096)
 const poles=[]
 for(const [i,x,z] of parking){
  const a=group(root,x-5.3/pitch,altitude(x-5.3/pitch,z),z)
  a.scale.set(1/pitch,1,1/pitch)
  block(a,timber,0,1,0,.13,2,.13)
  sheet(a,lettering('P','#236151',paper,148,148),0,2,.1,.94,.94)
 }
 for(const [i,[name,x,z]] of areas.entries()){
  const a=group(root,x+2.4,deck(x+2.4,z),z)
  block(a,timber,0,.86,0,.12,1.74,.12)
  a.scale.set(1/pitch,1,1/pitch)
  const sign=sheet(a,lettering(name,pine,paper),0,1.7,.12,2.2,.57)
  sign.material.side=T.DoubleSide
  poles.push(a)
 }
 batch(staticGroup)
 return {village,milkCart,rack,yarn,lit,poles}
}
