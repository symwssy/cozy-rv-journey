import {group,block,egg,disk,cord,pottery,sheet,ink,paint,PI,bronze,coal,paper,hide,batch} from './studio.js'
import {regions} from './regions.js'
import {Vector3} from 'three'

const red='#b64d31',green='#427765',leaf='#789836',oak='#cf8640',indigo='#3e6380'
const dyes=[green,'#db9737','#378a9b','#b65c76','#547645']
const prints=new Map()
function printed(ch,i){
 const id=ch*6+i
 if(prints.has(id))return prints.get(id)
 const tx=paint(384,256,g=>{
  g.fillStyle='#fff2cc';g.fillRect(0,0,384,256)
  g.strokeStyle=dyes[ch];g.lineWidth=4;g.strokeRect(9,9,366,238)
  g.fillStyle=dyes[ch];g.fillRect(18,18,348,66)
  g.textAlign='center';g.textBaseline='middle'
  g.font='bold 36px Microsoft YaHei';g.fillStyle='#fffaf1'
  g.fillText(regions[ch].items[i],192,50)
  if(i===3){
   g.fillStyle='#fffbf1';g.fillRect(101,119,182,72)
   for(let x=18;x<367;x+=8){
    const w=Math.sin(x*.288)*Math.sin(x*.041)*46
    g.fillStyle=dyes[ch];g.fillRect(x,156-w,5,2*w)
   }
  }else if(ch===0||ch===3){
   for(let j=0;j<6;j++){
    g.save();g.translate(59+53*j,156);g.rotate(PI/4)
    g.fillStyle=[red,green,'#eeb34e',indigo][(j+ch)%4];g.fillRect(-24,-24,48,48)
    g.fillStyle=paper;g.fillRect(-9,-9,18,18);g.restore()
   }
  }else if(ch===1){
   g.strokeStyle='#87442b'
   for(let j=0;j<5;j++){
    g.beginPath();g.moveTo(44,115+j*24)
    for(let x=44;x<307+34*Math.cos(j);x+=5)g.lineTo(x,115+j*24+Math.sin(x*.33+j)*5)
    g.stroke()
   }
  }else if(ch===2){
   for(let j=0;j<3;j++){
    g.beginPath();g.moveTo(18,143+j*25)
    for(let x=18;x<=366;x+=6)g.lineTo(x,143+j*25+Math.cos(x*.048+j)*29)
    g.stroke()
   }
  }else{
   for(let n=1;n<9;n++){
    g.beginPath();g.ellipse(192,166,n*16,n*8,.093,0,PI*2);g.stroke()
   }
  }
 })
 const mat=ink('#ffffff',{map:tx})
 prints.set(id,mat);return mat
}
function bloom(p,x,y,z,color,n=6){
 for(let k=0;k<n;k++){
  const t=2*k*PI/n
  egg(p,k%2?color:paper,x+.018*Math.cos(t),y+.018*Math.sin(t),z,.016,.01,.007).rotation.z=t
 }
 egg(p,'#fbae2b',x,y,z+.005,.011,.011,.009)
}
function flowers(p,ch){
 pottery(p,dyes[ch],0,0,0,[[0,0],[.031,0],[.044,.041],[.042,.066],[.024,.094],[.024,.103],[.019,.103],[.018,.076]])
 disk(p,bronze,0,.093,0,.026,.007)
 for(let i=-1;i<=1;i++){
  const h=i?.178:.207
  cord(p,green,.0025,[[0,.07,0],[i*.018,.134,-.005],[i*.053,h,0]])
  egg(p,i?leaf:green,i*.032-.015,.135,-.002,.013,.034,.005).rotation.z=.887
  if(ch===4){
   for(let j=0;j<3;j++){
    const x=i*.053+.017*(j-1)
    disk(p,paper,x,h-.012*j,0,.011,.016,.006,9)
    egg(p,paper,x,h+.007-.012*j,0,.006)
   }
  }else if(ch===2){
   for(let j=0;j<8;j++)egg(p,j%2?'#b0cce8':'#7098df',i*.05+.021*Math.cos(j*.91),h+.019*Math.sin(j*.91),.005*(j%3),.014)
   egg(p,'#91a7e3',i*.05,h,.019,.019)
  }else bloom(p,i*.053,h,0,regions[ch].flower,ch===1?10:7)
 }
}
function grain(p,x,y,z,s){
 cord(p,oak,.002,[[x,y,z],[x+s*.018,y+.091,z],[x+s*.043,y+.208,z]])
 for(let j=0;j<12;j++){
  const d=j%2?1:-1,t=y+.119+j*.007
  egg(p,j%2?'#eda834':'#ffcf64',x+s*(.024+.0015*j)+d*.009,t,z,.006,.015,.006).rotation.z=-.524*d
 }
 egg(p,'#cf9a41',x-s*.015,y+.061,z,.009,.052,.004).rotation.z=s*.59
}
function natural(p,ch,i){
 if(ch===0&&i===0){
  egg(p,'#697980',0,.041,0,.091,.042,.06)
  cord(p,paper,.004,[[-.075,.052,.031],[-.031,.073,.026],[-.008,.08,.017],[.016,.075,.025],[.053,.069,.024],[.069,.046,.041]])
 }else if(ch===0){
  pottery(p,bronze,0,.019,0,[[.059,0],[.063,.011],[.052,.019],[.033,.106],[.014,.119],[0,.119]])
  egg(p,hide,0,.018,0,.018)
  cord(p,hide,.006,[[-.014,.135,0],[-.023,.165,0],[0,.179,0],[.023,.165,0],[.014,.135,0]])
  disk(p,hide,0,.056,0,.05,.004)
 }else if(ch===1&&i===0){
  grain(p,0,0,0,-1);grain(p,0,0,.006,1)
  disk(p,red,0,.039,0,.017,.018)
 }else if(ch===1){
  pottery(p,coal,0,0,0,[[0,0],[.053,0],[.059,.012],[.034,.088],[.023,.091],[.023,.105],[0,.105]])
  cord(p,bronze,.007,[[-.013,.1,0],[-.021,.128,0],[0,.137,0],[.021,.128,0],[.013,.1,0]])
  disk(p,bronze,0,.015,0,.059,.007)
 }else if(ch===2&&i===0){
  block(p,'#589eac',0,.046,0,.119,.073,.06,.024).rotation.set(.073,-.203,.227)
  egg(p,'#b1e9de',-.022,.065,.03,.022,.005,.003).rotation.z=.24
 }else if(ch===2){
  for(let j=-4;j<=4;j++){
   const a=j*.252
   egg(p,j%2?'#edb489':paper,.045*Math.sin(a),.021+.042*Math.cos(a),0,.013,.051,.019).rotation.z=-a
  }
  for(const d of [-1,1])egg(p,hide,.009*d,.033,.019,.005)
 }else if(ch===3&&i===0){
  for(let j=0;j<5;j++)egg(p,j%2?'#f7b49c':'#db7486',.042*Math.cos(j*2),.012+.004*j,.03*Math.sin(j*2),.035,.009,.02).rotation.y=j*2
 }else if(ch===3){
  block(p,oak,0,.085,0,.022,.17,.009,.004)
  block(p,'#deb478',0,.14,0,.132,.088,.017,.009)
  bloom(p,0,.139,.013,'#f78978')
 }else if(!i){
  egg(p,oak,0,.058,0,.047,.061,.045)
  egg(p,hide,0,.096,0,.053,.032,.052)
  cord(p,green,.004,[[0,.115,0],[.009,.132,0],[.018,.145,0]])
  egg(p,leaf,.041,.125,.015,.015,.041,.006).rotation.z=.807
 }else{
  egg(p,hide,0,.067,0,.04,.068,.04)
  for(let j=0;j<5;j++)for(let k=0;k<7;k++){
   const t=(j*.5+k)*2*PI/7,r=.022+.019*Math.sin(j*.82)
   const a=egg(p,j%2?oak:'#a15d36',r*Math.sin(t),.023+j*.022,r*Math.cos(t),.015,.027,.013)
   a.rotation.set(.53*Math.cos(t),0,-.53*Math.sin(t))
  }
 }
}
export function souvenir(p,index,i){
 const item=group(p)
 item.name=regions[index].items[i]
 if(i<2)natural(item,index,i)
 if(i===2)flowers(item,index)
 if(i===3){
  block(item,coal,0,.056,0,.179,.112,.028,.009)
  sheet(item,printed(index,i),0,.061,.0148,.159,.093)
  for(const d of [-1,1]){
   disk(item,coal,.047*d,.048,.015,.017,.004).rotation.x=PI/2
   disk(item,paper,.047*d,.048,.018,.008,.004,.008,8).rotation.x=PI/2
  }
 }else if(i===4){
  block(item,hide,0,.07,0,.199,.14,.024,.006)
  sheet(item,printed(index,i),0,.07,.0126,.188,.129)
 }else if(i===5){
  block(item,dyes[index],0,.009,0,.133,.018,.102,.004)
  block(item,oak,0,.041,0,.144,.048,.114,.01)
  pottery(item,hide,0,.063,0,[[0,0],[.043,0],[.028,.026],[.025,.065],[.051,.102],[.047,.118],[0,.118]])
  disk(item,bronze,0,.078,0,.038,.011)
  disk(item,dyes[index],0,.182,0,.039,.005)
  sheet(item,printed(index,i),0,.043,.0578,.106,.036)
 }
 batch(item)
 // Ground in local coordinates, independent of how the display is oriented.
 const vertex=new Vector3()
 let floor=Infinity
 for(const part of item.children){
  part.updateMatrix()
  const vertices=part.geometry.attributes.position
  for(let j=0;j<vertices.count;j++)floor=Math.min(floor,vertex.fromBufferAttribute(vertices,j).applyMatrix4(part.matrix).y)
 }
 for(const part of item.children)part.position.y-=floor
 return item
}

function pumpkin(g,x,y,z){
 for(let i=0;i<8;i++){
  const t=i*PI/4
  egg(g,i%2?'#de7321':'#f58c21',x+.088*Math.sin(t),y+.108,z+.088*Math.cos(t),.071,.108,.071)
 }
 cord(g,green,.018,[[x,y+.177,z],[x,y+.231,z],[x+.043,y+.274,z]])
}
function woven(g,x,y,z){
 block(g,hide,x,y+.024,z,.629,.047,.557,.012)
 for(const d of [-1,1]){
  block(g,oak,x+d*.303,y+.086,z,.031,.153,.573,.006)
  for(const i of [0,1])block(g,oak,x,y+.054+.064*i,z+d*.269,.63,.052,.019,.006)
  for(const k of [-1,1])disk(g,bronze,x+d*.273,y+.115,z+k*.283,.009,.014).rotation.x=PI/2
 }
}
function fish(g,x,y,z,s){
 egg(g,s?indigo:'#728478',x,y,z,.173,.057,.047)
 egg(g,paper,x,y-.023,z+.009,.132,.039,.043)
 for(const d of [-1,1])egg(g,indigo,x+.161,y+.023*d,z,.057,.018,.024).rotation.z=d*.64
 egg(g,coal,x-.106,y+.011,z+.037,.009)
 for(let j=0;j<4;j++)egg(g,'#d9c99f',x-.053+j*.033,y+.018,z+.041,.005,.019,.005).rotation.z=.31
}
function reel(g,x,z,h,color){
 disk(g,oak,x,.021,z,.093,.04)
 disk(g,color,x,.036+h*.5,z,.077,h)
 for(let i=0;i<12;i++)disk(g,color,x,.043+i*h/12,z,.08,.006)
 disk(g,oak,x,h+.054,z,.093,.032)
 disk(g,hide,x,h+.072,z,.026,.005)
}
function shepherd(g){
 const colors=[red,green,'#eeae54',indigo]
 for(let j=0;j<4;j++){
  const y=.064+j*.11
  block(g,colors[j],-1.243,y,-.007,.733,.122,.561,.054)
  for(const x of [-1.505,-1.46,-1.036,-.987]){
   block(g,paper,x,y,-.008,.019,.124,.564,.009)
  }
  for(let k=0;k<10;k++){
   const x=-1.435+k*.045
   block(g,paper,x,y,.277,.026,.026,.006).rotation.z=PI/4
  }
 }
 for(let i=0;i<4;i++){
  const x=-.72+.192*(i%2),z=-.17+.238*Math.floor(i/2)
  reel(g,x,z,.248-.028*i,colors[i])
 }
 for(let j=0;j<2;j++)for(let k=0;k<3;k++){
  const x=.57+k*.22,z=.118-j*.288
  disk(g,colors[j+k],x,.031,z,.097,.062)
  disk(g,paper,x,.064,z,.084,.006)
  disk(g,colors[j+k],x,.07,z,.063,.009)
 }
 for(const d of [-1,1]){
  block(g,hide,1.387+.207*d,.047,0,.047,.093,.544,.009)
  block(g,oak,1.387,.081,.238*d,.461,.062,.052,.009)
 }
 for(let i=0;i<12;i++){
  const x=1.227+i*.029
  cord(g,colors[i%4],.007,[[x,.078,-.248],[x,.118,-.207],[x,.118,.207],[x,.078,.248]])
 }
 for(let i=0;i<9;i++)block(g,i%2?red:paper,1.388,.119,-.19+i*.023,.355,.013,.017,.005)
}
function farm(g){
 woven(g,-1.266,0,0)
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
  const x=-1.458+.193*i,z=-.165+.167*j
  egg(g,(i+j)%2?red:'#d7622d',x,.126,z,.087,.086,.084)
  egg(g,green,x+.023,.213,z,.032,.012,.019)
 }
 pumpkin(g,-.669,0,.131)
 pumpkin(g,-.561,0,-.172)
 woven(g,1.312,0,0)
 for(let j=0;j<4;j++){
  egg(g,'#f4be41',1.305,.13,-.191+.131*j,.224,.065,.061)
  for(let k=0;k<8;k++)disk(g,'#ffcf58',1.188+.033*k,.133,-.191+.131*j,.064,.018).rotation.z=PI/2
  egg(g,leaf,1.491,.167,-.191+.131*j,.102,.018,.042).rotation.z=.21
 }
 pottery(g,'#b76041',.68,0,0,[[0,0],[.133,0],[.144,.124],[.089,.205],[.094,.226],[.072,.226],[.066,.166]])
 for(let i=0;i<8;i++){
  const a=group(g,.65+.016*i,.156,-.115+.03*i)
  a.scale.setScalar(1.7);a.rotation.z=Math.sin(i*2)*.442
  grain(a,0,0,0,i%2?1:-1);batch(a)
 }
}
function fishery(g){
 for(const x of [-1.34,-.676]){
  woven(g,x,0,0)
  for(let i=0;i<4;i++)fish(g,x,.142,-.204+.126*i,x< -1)
 }
 for(let i=0;i<7;i++)disk(g,i%2?hide:oak,.694,.016+.033*i,0,.216,.036,.209)
 disk(g,coal,.694,.232,0,.092,.007)
 for(let k=0;k<3;k++){
  const x=1.061+k*.225
  const color=[red,green,indigo][k]
  cord(g,color,.013,[[x,.435,-.06],[x+.067,.275,-.037],[x-.067,.234,0],[x,.368,.029],[x+.067,.234,0],[x-.065,.275,-.037],[x,.435,-.06]])
  egg(g,bronze,x,.198,0,.023)
  for(let j=-2;j<=2;j++)cord(g,color,.006,[[x,.19,0],[x+j*.009,.153,0],[x+j*.018,.046,0]])
 }
 for(const x of [.957,1.603])block(g,hide,x,.22,-.092,.035,.442,.036,.005)
 block(g,oak,1.289,.43,-.092,.756,.04,.04,.005)
 block(g,oak,1.291,.021,-.09,.718,.042,.186,.01)
}
function florist(g){
 for(const [i,x,z] of [[0,-1.418,-.095],[1,-.63,-.103],[2,-1.043,.068],[3,1.362,-.051]]){
  const pos=group(g,x,0,z)
  pos.scale.setScalar(2.893-i*.137)
  flowers(pos,i);batch(pos)
 }
 for(let k=0;k<4;k++){
  const x=.492+k*.156
  block(g,k%2?'#9c80b3':'#ab93cc',x,.091,.023,.15,.163,.172,.061)
  block(g,'#ac88c5',x,.185,.02,.108,.089,.098,.038)
  disk(g,paper,x,.159,.024,.069,.025)
  bloom(g,x,.086,.109,'#f2e5c6')
 }
}
function joiner(g){
 for(let i=0;i<3;i++){
  const x=.602+i*.357
  boxDeer(g,x,-.104+i*.083)
 }
 woven(g,-1.261,0,0)
 for(let j=0;j<4;j++){
  const x=-1.479+j*.145
  block(g,oak,x,.155,-.015,.037,.03,.427,.014)
  egg(g,hide,x,.171,.122,.061,.026,.098)
  egg(g,oak,x,.175,.122,.052,.024,.089)
 }
 for(let k=0;k<4;k++){
  const z=-.238+k*.156
  block(g,oak,-.661,.019,z,.317,.038,.116,.018)
  block(g,green,-.691,.039,z,.167,.004,.046).rotation.y=.129
  disk(g,bronze,-.534,.041,z,.027,.008)
 }
}
function boxDeer(g,x,z){
 egg(g,oak,x,.195,z,.096,.083,.153)
 for(const a of [-1,1])for(const d of [-1,1])disk(g,hide,x+.047*a,.076,z+.088*d,.016,.152,.024)
 egg(g,oak,x,.284,z+.075,.048,.118,.051)
 egg(g,oak,x,.37,z+.112,.073,.061,.081)
 egg(g,coal,x,.351,z+.188,.019)
 for(const d of [-1,1]){
  egg(g,coal,x+d*.042,.376,z+.173,.008)
  egg(g,hide,x+d*.059,.409,z+.096,.036,.016,.019).rotation.z=.373*d
  cord(g,hide,.009,[[x+.031*d,.407,z+.081],[x+.083*d,.478,z+.083],[x+.098*d,.545,z+.092]])
  cord(g,hide,.007,[[x+.076*d,.465,z+.083],[x+.04*d,.507,z+.083]])
 }
}
export function market(p,index){
 const g=group(p)
 g.name=regions[index].work
 ;[shepherd,farm,fishery,florist,joiner][index](g)
 return batch(g)
}
