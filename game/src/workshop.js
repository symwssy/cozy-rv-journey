import './workshop.css'
import {regions} from './regions.js'

// All coordinates, pointer input and hit areas use the same logical worktop.
const W=960,H=416
const {cos,sin,PI}=Math
const tau=2*PI
const dyes=[
 ['松绿','#276656'],['落日','#c65334'],['姜黄','#e6a33e'],
 ['湖蓝','#467c99'],['莓红','#943f58'],['雪白','#fff2d0']
]
const crops=['玉米','南瓜','新麦']
const stems=['雏菊','薰衣草','向日葵','秋英','蓝雪花']
const flora=['#fffbea','#9b78ba','#ffbd38','#ef827e','#7badd7']
const signs=['叶脉','车轮','屋檐']
const products=['手编织带','丰收籽粒包','平安结','田野花束','木钥匙牌']
const paper='#fff2cf',walnut='#673e2a',pine='#285c4b',cherry='#b5452e',gold='#e9ab46'
const titles=['在织架上挑两色','把收成分进筐','在海风里打个结','为班车扎一束花','打磨回家的钥匙牌']
const praise=[
 '“把带子举高一点。隔着半个坡都能认出这两种颜色了。”',
 '“分得正好！每样给你留一点，装在这只小布袋里。”',
 '“两头都拉紧了，这一扣就能跟你走到家。”',
 '“花茎我帮你剪齐了。把花放到靠窗的位置吧。”',
 '“用拇指沿边摸一圈，已经找不到毛刺了。”'
]
const id=(x,y)=>({x,y})
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<=r
const dye=i=>dyes[i]?.[1]||'#d6bd96'

function brush(g){
 function at(x,y,a,paint){
  g.save();g.translate(x,y);g.rotate(a);paint();g.restore()
 }
 function path(c,w,pts){
  g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
  g.lineJoin=g.lineCap='round';g.strokeStyle=c;g.lineWidth=w;g.stroke()
 }
 function oval(x,y,rx,ry,c,a=0){
  g.beginPath();g.ellipse(x,y,rx,ry,a,0,tau);g.fillStyle=c;g.fill()
 }
 function rect(x,y,w,h,r,c){
  g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()
 }
 function text(t,x,y,c=walnut,size=25){
  g.fillStyle=c;g.font='bold '+size+'px "Microsoft YaHei",sans-serif'
  g.textBaseline='middle';g.textAlign='center';g.fillText(t,x,y)
 }
 function tag(t,x,y,chosen=false){
  const r=t.length*13+17
  rect(x-r,y-21,r*2,42,18,chosen?pine:'#fff5dd')
  text(t,x,y+1,chosen?paper:walnut,23)
 }
 function pin(x,y,highlight){
  oval(x,y+3,12,12,'#56342666')
  oval(x,y,12,12,highlight?gold:'#c98747')
  oval(x-2,y-4,5,4,'#ffdf93')
 }
 function rope(pts,c){
  path('#432f2370',22,pts)
  path(c,17,pts)
  path('#fff2c870',3,pts.map(([x,y])=>[x-2,y-4]))
 }
 function spool(x,y,i,selected){
  if(selected)oval(x,y,56,56,paper)
  oval(x,y+4,49,49,'#6b341d66')
  oval(x,y,48,48,dye(i))
  for(let k=-3;k<=3;k++){
   oval(x+k*3,y+k*1.4,25,6,'#401a151c',i*.72+.39*k)
   path('#ffffed55',2,Array.from({length:25},(_,j)=>{
    const a=j*.1+.32*k+.7*i
    return [x+(38-2*k)*cos(a),y+(38-2*k)*sin(a)]
   }))
  }
  if(selected){
   oval(x+29,y-29,17,17,pine)
   text(String(selected),x+29,y-28,paper,22)
  }
 }
 function vegetable(i,x,y,k){
  at(x,y,0,()=>{
   g.scale(k,k)
   if(i===1){
    path('#547139',13,[[0,-19],[1,-37],[9,-46]])
    for(let j=-2;j<=2;j++)oval(j*15,4,26,40-2*Math.abs(j),['#c75328','#db6928','#fb8a2e','#ea7724','#d36324'][2+j],.11*j)
    oval(-9,-14,5,13,'#ffcb7199',.26)
   }else if(i===0){
    g.rotate(.42)
    oval(0,0,25,51,'#c88625')
    for(let j=-4;j<=4;j++)for(let l=-1;l<=1;l++)oval(l*(14-.22*j*j),j*10,6.8,4.6,l<0?'#ffe08a':l?'#eea52c':'#ffcb48')
    oval(-16,24,12,39,'#76943d',-.45);oval(13,27,10,35,'#98ad51',.37)
   }else{
    for(let s=-1;s<=1;s++){
     at(0,52,s*.26,()=>{
      path('#bf832a',4,[[0,0],[0,-96]])
      for(let j=0;j<6;j++){
       for(const side of [-1,1])oval(5*side,-53-9*j,4,9,j%2?'#ffe0a2':'#ffc858',side*.58)
      }
     })
    }
    rect(-18,15,36,12,5,cherry)
   }
  })
 }
 function flower(i,x,y,r){
  if(i===1){
   for(let j=0;j<6;j++)for(const s of [-1,1])oval(x+s*(13-j*1.6),y+28-j*12,9-j*.5,14,j%2?'#a685c6':'#8661ac',s*.44)
   return
  }
  const n=[12,8,17,8,6][i]
  for(let j=0;j<n;j++){
   const a=tau*j/n
   oval(x+.62*r*cos(a),y+.62*r*sin(a),r*(i===2?.14:.24),r*.47,flora[i],a+PI/2)
   oval(x+.45*r*cos(a),y+.45*r*sin(a),r*.07,r*.3,'#b67b4d27',a+PI/2)
  }
  oval(x,y,r*.4,r*.4,i===2?'#754222':'#f7a328')
  for(let j=0;j<10;j++)oval(x+.28*r*cos(j*2.4),y+.24*r*sin(j*2.4),1.8,1.8,'#ffdc82')
 }
 function mark(i,x,y,k,color){
  at(x,y,0,()=>{
   g.scale(k,k)
   function line(points){path(color,5,points)}
   if(i===0){
    line([[-35,34],[26,-31]])
    line([[-24,22],[-30,0],[-25,-17],[-11,-28],[35,-37],[28,-7],[23,9],[7,23],[-24,22]])
    line([[-3,1],[15,1]]);line([[-4,1],[-4,-15]])
   }else if(i===1){
    line(Array.from({length:41},(_,j)=>[34*cos(j*PI/20),34*sin(j*PI/20)]))
    for(let j=0;j<4;j++)line([[-34*cos(j*PI/4),-34*sin(j*PI/4)],[34*cos(j*PI/4),34*sin(j*PI/4)]])
    oval(0,0,8,8,color)
   }else{
    line([[-43,-3],[0,-36],[43,-3]])
    line([[-31,-12],[-31,29],[30,29],[30,-12]])
    line([[-9,28],[-9,2],[8,2],[8,28]])
   }
  })
 }
 return {g,at,path,oval,rect,text,tag,pin,spool,vegetable,flower,rope,mark}
}

function background(){
 const canvas=document.createElement('canvas')
 canvas.width=W;canvas.height=H
 const c=canvas.getContext('2d')
 const {rect,path}=brush(c)
 let seed=983
 const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
 for(let j=0;j<4;j++){
  rect(0,j*104,W,106,0,['#c88956','#d29862','#c68957','#cf9158'][j])
  path('#81411b70',2,[[0,j*104],[W,j*104]])
 }
 for(let j=0;j<2500;j++){
  const x=random()*W,y=random()*H,w=random()*128
  path(j%2?'#532c111a':'#fff6db2b',random()*2,[[x-w,y],[x,y+random()*5],[x+w,y]])
 }
 const shade=c.createRadialGradient(480,190,170,480,190,530)
 shade.addColorStop(0,'#ffedaf28');shade.addColorStop(1,'#471a133d')
 rect(0,0,W,H,0,shade)
 return canvas
}

function weave(b,p,drag){
 const {g,rect,path,tag,pin,spool,oval}=b
 const [a,c]=p.palette
 rect(54,24,852,215,22,'#824927')
 rect(73,38,814,177,13,'#ac6634')
 rect(103,48,754,157,9,'#61341f')
 const start=p.rows%2?813:147,end=960-start
 const x=drag?Math.max(146,Math.min(814,drag.x)):start
 for(let j=0;j<29;j++){
  const u=144+j*24
  path('#482a1b',14,[[u,42],[u,210]])
  path(dye(a),11,[[u,42],[u,210]])
  path('#fff3ca65',2,[[u-2,46],[u-2,207]])
 }
 for(let row=0;row<3;row++){
  const y=75+row*48
  if(row<p.rows||row===p.rows&&drag){
   g.save()
   if(row===p.rows){
    g.beginPath();g.rect(Math.min(x,start)-1,44,Math.abs(x-start)+2,167);g.clip()
   }
   for(let j=0;j<14;j++){
    const dx=121+j*52
    rect(dx,y-22,54,45,4,dye(c))
    path(dye(a),14,[[dx,y],[dx+26,y+(j%2?14:-14)],[dx+52,y]])
    oval(dx+25,y,4,4,paper)
    for(let a=-1;a<=1;a++)path('#fffce965',1.4,[[dx,y+a*14],[dx+52,y+a*14]])
   }
   g.restore()
  }else if(row===p.rows){
   path('#f6d599',4,[[start,y],[end,y]])
  }
 }
 for(const x of [88,872])for(const y of [60,181])pin(x,y,false)
 if(a!==undefined&&c!==undefined&&p.rows<3){
  const y=75+p.rows*48
  oval(end,y,20,20,paper)
  path(pine,5,[[end+(start-end)*.01,y-8],[end-(start-end)*.01,y],[end+(start-end)*.01,y+8]])
  oval(x,y+4,55,21,'#42180e55')
  oval(x,y,55,20,'#ffdc90')
  rect(x-30,y-12,60,24,12,dye(c))
 }
 for(let i=0;i<6;i++){
  const x=104+i*150
  const selected=p.palette.indexOf(i)+1
  spool(x,305,i,selected)
  tag(dyes[i][0],x,382,!!selected)
 }
}

function sort(b,p,drag){
 const {oval,rect,tag,path,vegetable}=b
 for(let j=0;j<3;j++){
  const x=173+j*307
  oval(x,307,126,40,'#622b205e')
  rect(x-103,241,206,95,38,'#8b532d')
  for(let i=0;i<6;i++){
   path('#e1ac5f',8,[[x-97+i*3,250+i*11],[x,267+i*11],[x+97-i*3,250+i*11]])
  }
  oval(x,236,115,41,'#ebc379')
  oval(x,236,102,30,'#805131')
  const i=[2,0,1][j]
  if(p.sorted.includes(i))vegetable(i,x,218,.93)
  tag(crops[i],x,374,p.sorted.includes(i))
 }
 for(let i=0;i<3;i++){
  const x=173+i*307
  oval(x,90,112,74,'#74432260')
  oval(x,84,112,74,p.selected===i?'#34644d':'#fff2d4')
  if(!p.sorted.includes(i)&&drag?.item!==i)vegetable(i,x,84,1.16)
  else if(p.sorted.includes(i))path(pine,7,[[x-20,90],[x-7,103],[x+21,70]])
 }
 if(drag)vegetable(drag.item,drag.x,drag.y,1.05)
}

const knots=[
 [121,253],[326,127],[489,302],[690,122],[809,301],[483,181],[288,293],[113,157]
]
function ropework(b,p,drag){
 const {oval,rect,path,rope,text}=b
 rect(39,42,882,335,22,'#32685f')
 for(let i=0;i<107;i++){
  const x=i*9
  path('#c8f5be14',2,[[x,59],[x+28,360]])
 }
 const ready=p.loops===knots.length-1
 rope([[80,202],[261,189],[458,220],[627,218],[769,194],[883,179]],'#edc478')
 for(const s of [0,1]){
  oval(274+396*s,209,73,69,'#1b4339')
  oval(274+396*s,203,69,69,'#d4995b')
  oval(274+396*s,200,56,56,'#9a592e')
  oval(274+396*s,198,51,51,'#dcb879')
 }
 const line=knots.slice(0,p.loops+1)
 if(drag)line.push([drag.x,drag.y])
 if(line.length>1)rope(line,'#e86739')
 if(p.loops>4)rope([[439,216],[474,219],[512,220]],'#edc478')
 if(!ready){
  const [sx,sy]=knots[p.loops],[x,y]=knots[p.loops+1]
  for(let i=0;i<=13;i++)oval(sx+(x-sx)*i/13,sy+(y-sy)*i/13,4,4,paper)
  oval(sx,sy,26,26,'#d64c31');oval(sx,sy,14,14,paper)
  oval(x,y,30,30,'#ffe695');text('◎',x,y,pine,34)
 }else{
  rect(400,323,161,39,18,paper);text('已经拉紧',481,343,pine)
 }
}
function bouquet(b,p,drag,colors){
 const {path,oval,rect,tag,flower}=b
 rect(454,25,477,365,19,'#f5dfac')
 for(let i=0;i<5;i++){
  const x=76+i*80
  path('#52783b',6,[[x,251],[x-3,168],[x,88]])
  oval(x-13,142,11,32,'#7a9c4e',-.6)
  oval(x+11,177,11,30,'#467741',.51)
  flower(i,x,84,39)
  if(p.flowers.includes(i))oval(x,227,14,14,gold)
  rect(x-28,245,56,70,11,p.flowers.includes(i)?pine:'#dbe2bc')
  tag(stems[i],x,354,p.flowers.includes(i))
 }
 if(!p.flowers.length)tag('放花的位置',691,198)
 const t=p.angle
 const order=p.flowers.map((v,i)=>({v,a:t+tau*i/3})).sort((a,b)=>cos(a.a)-cos(b.a))
 for(const {v,a} of order){
  const x=684+107*sin(a),y=128+49*cos(a)
  path('#516e32',9,[[x,y],[684,272],[681-29*sin(a),355]])
  oval((684+x)/2+24,207,19,42,'#6b9448',.62)
  flower(v,x,y,50+12*cos(a))
 }
 if(p.flowers.length){
  for(let i=0;i<2;i++){
   const col=p.ribbon?colors[i]:'#a36030'
   rect(650,260+i*13,69,14,5,col)
   path(col,10,[[687,273],[684+(i?44:-54),311],[684+(i?47:-73),321]])
  }
 }
 if(drag?.item!=null)flower(drag.item,drag.x,drag.y,41)
}

function polish(b,p,drag){
 const {g,rect,path,tag,mark,oval}=b
 for(let i=0;i<3;i++){
  const y=83+i*123
  rect(42,y-51,238,103,14,p.design===i?pine:'#fce3b1')
  mark(i,101,y,.92,p.design===i?paper:walnut)
  tag(signs[i],202,y,p.design===i)
 }
 const r=[15,43,83][p.strokes]
 rect(351,94,551,251,r,walnut)
 rect(345,78,551,249,r,'#ffdf9f')
 g.save();g.clip()
 for(let i=0;i<47;i++){
  const y=68+i*6
  path(i%2?'#c1783a72':'#bb6e394a',i%2?2:4,Array.from({length:60},(_,j)=>[340+j*12,y+12*sin(i*.4+j*.147)]))
 }
 g.restore()
 oval(416,205,32,32,'#ba6a34');oval(416,205,25,25,walnut);oval(416,205,19,19,'#c18a54')
 if(p.design!==null)mark(p.design,632,202,2.17,p.strokes===2?walnut:'#91471c88')
 if(p.strokes<2&&p.design!==null){
  const x=drag?Math.max(412,Math.min(819,drag.x)):p.strokes?818:418
  rect(x-62,144,124,136,14,'#774527')
  rect(x-61,129,122,134,12,'#b6a78a')
  for(let i=0;i<111;i++)oval(x-53+Math.abs(sin(i*5))*106,141+Math.abs(cos(i*2.3))*109,2,2,'#5b4c3659')
  tag(p.strokes?'←':'→',x,195,true)
 }
 tag(['沿木纹推过去','再磨回来','边角都磨圆了'][p.strokes],626,371,true)
}

const fresh=chapter=>({chapter,palette:[],rows:0,sorted:[],selected:null,loops:0,flowers:[],ribbon:false,angle:0,design:null,strokes:0})
const totals=[5,3,knots.length-1,3,3]
const stage=p=>[p.rows+p.palette.length,p.sorted.length,p.loops,p.flowers.length,p.strokes+(p.design!==null?1:0)][p.chapter]
const hints=[
 p=>p.palette.length<2?'先挑两种颜色，再把梭子从木架的一端拉到另一端。':'沿亮线拖动梭子，来回织三次。也可以点另一头的箭头。',
 p=>p.selected==null?'把每样收成拖进写着它名字的筐里，也可以先点收成再点筐。':'拿着'+crops[p.selected]+'呢，找一找属于它的筐。',
 p=>['把绳头从红点沿虚线拖到金圈，先绕过左木桩。','绕过右边的木桩，留一个小圈。','绳子穿回来，往左边拉紧。'][Math.min(2,Math.floor(p.loops/2.5))]+'也可以逐个点金圈。',
 p=>'把三枝不同的花拖到右边，也可以轻点挑选。拖动花束可以转一转。',
 p=>p.design===null?'在左边挑个图案，顺着木纹来回打磨两次。':'把砂纸沿着木纹推到另一端。也可以点一下木牌的另一端。'
]

export function workshop({data:d,menu,save,event,audio,toast,updateHome},finish){
 const ch=d.chapter||0,host=regions[ch].host
 const p=d.project?.chapter===ch?d.project:fresh(ch)
 d.project=p
 let canvas,note,meter,options,done,drag=null,pointer=null,settled=false
 const ready=()=>stage(p)>=totals[ch]
 const paint=background()
 const colors=d.colors||['#a74e32','#326152']
 const ownsRibbon=()=>d.goods?.includes(2)
 const current=()=>!settled&&d.project===p&&(d.chapter||0)===ch
 function complete(byHand){
  if(!current()||byHand&&!ready())return
  const notes=[]
  if(ch===0){
   const selected=p.palette.slice()
   for(const i of [0,1])if(selected.length<2&&!selected.includes(i))selected.push(i)
   d.colors=selected.map(dye)
   notes.push(selected.map(i=>dyes[i][0]).join('和'))
  }
  if(ch===1)d.sorted=true
  if(ch===3){
   if(byHand&&p.ribbon&&ownsRibbon()){
    d.goods.splice(d.goods.indexOf(2),1)
    notes.push('用牧场织带扎好')
   }else notes.push('用花店麻绳扎好')
   if(p.flowers.length)notes.push(p.flowers.map(i=>stems[i]).join('、'))
  }
  if(ch===4)notes.push(signs[p.design??0]+'图案')
  settled=true
  d.stage=totals[ch];d.made=products[ch];d.maker=byHand?'player':'host'
  d.project=null
  const log=byHand?'在'+host+'的摊上亲手做了':'请'+host+'代做了'
  event(log+d.made+(notes.length?'（'+notes.join('，')+'）':''))
  save();updateHome();audio.playSfx('chime')
  toast((byHand?'收好亲手做的':host+'递来了')+d.made)
  finish()
 }
 function redraw(){
  const g=canvas.getContext('2d')
  g.setTransform(1.5,0,0,1.5,0,0);g.drawImage(paint,0,0)
  const b=brush(g)
  ;[weave,sort,ropework,bouquet,polish][ch](b,p,drag,colors)
 }
 function changed(message,initial=false){
  drag=null
  d.stage=stage(p)
  meter.textContent=d.stage+' / '+totals[ch]
  note.textContent=message||(ready()?praise[ch]:hints[ch](p))
  done.hidden=!ready()
  options.replaceChildren()
  function tool(label,fn,disabled=false){
   const btn=document.createElement('button')
   btn.type='button';btn.disabled=disabled
   btn.textContent=label
   btn.onclick=()=>{if(current()){fn();changed()}}
   options.append(btn)
  }
  if(ch===0&&p.palette.length===2)tool('交换经纬',()=>p.palette.reverse())
  if(ch===3&&p.flowers.length){
   tool('转动花束',()=>{p.angle+=PI/3})
   if(ownsRibbon())tool(p.ribbon?'换回麻绳':'用牧场织带试扎',()=>{p.ribbon=!p.ribbon})
   if(p.ribbon){
    const info=document.createElement('span')
    info.textContent='收下时会用掉一条织带。'
    options.append(info)
   }
  }
  if(d.stage||p.selected!==null)tool('重新来过',()=>Object.assign(p,fresh(ch)))
  redraw();save()
  if(!initial)audio.playSfx('clack')
 }
 function loop(pt){
  if(ready())return
  if(near(pt,id(...knots[p.loops+1]),49)){
   p.loops++
   changed()
   return true
  }
 }
 function begin(pt){
  const {x,y}=pt
  if(ch===0){
   if(y>=244){
    const i=Math.round((x-104)/150)
    if(i<0||i>5)return
    if(p.palette.includes(i))p.palette.splice(p.palette.indexOf(i),1)
    else if(p.palette.length===2)p.palette[1]=i
    else p.palette.push(i)
    p.rows=0;changed()
   }else if(p.palette.length===2&&!ready()){
    drag={...pt}
   }
  }else if(ch===1){
   const i=Math.round((x-173)/307)
   if(y<=166&&i>=0&&i<3&&!p.sorted.includes(i)){
    p.selected=i
    changed()
    drag={...pt,item:i}
   }else if(p.selected!==null)drag={...pt,item:p.selected}
  }else if(ch===2){
   if(!loop(pt)&&!ready())drag={...pt}
  }else if(ch===3){
   const item=Math.floor((x-36)/80)
   if(item>=0&&item<5)drag={...pt,item}
   else if(x>=454)drag={...pt,originX:x,angle:p.angle}
  }else if(x<300){
   const design=Math.round((y-83)/123)
   if(design>=0&&design<=2&&p.design!==design){
    p.design=design;p.strokes=0;changed()
   }
  }else if(p.design!==null&&!ready())drag={...pt}
 }
 function move(pt){
  if(ch===2){if(!loop(pt)&&!ready())drag={...pt}}
  else if(drag){
   Object.assign(drag,pt)
   if(drag.angle!=null)p.angle=drag.angle+(drag.x-drag.originX)/87
  }
  redraw()
 }
 function release({x,y}){
  if(!drag)return
  const {item}=drag
  if(ch===0){
   if(p.rows%2?x<235:x>725)p.rows++
  }else if(ch===1&&y>176){
   const basket=[2,0,1][Math.round((x-173)/307)]
   if(basket!==item)return changed('“这份是'+crops[item]+'，再看看筐上的字。”')
   p.sorted.push(item)
   p.selected=null
  }else if(ch===3&&item!=null){
   if(p.flowers.includes(item))p.flowers.splice(p.flowers.indexOf(item),1)
   else if(p.flowers.length<3)p.flowers.push(item)
   else return changed('先点一枝选好的花放回去，再换一枝。')
  }else if(ch===4&&(p.strokes?x<501:x>736))p.strokes++
  changed()
 }
 function point(e){
  const box=canvas.getBoundingClientRect()
  return id((e.clientX-box.left)*W/box.width,(e.clientY-box.top)*H/box.height)
 }
 function build(dialog){
  const panel=document.createElement('div')
  panel.className='workshop'
  const strip=document.createElement('div')
  strip.className='ws-strip'
  note=document.createElement('span');note.setAttribute('aria-live','polite')
  meter=document.createElement('strong')
  strip.append(note,meter)
  canvas=document.createElement('canvas')
  canvas.width=W*1.5;canvas.height=H*1.5
  canvas.setAttribute('aria-label',titles[ch])
  options=document.createElement('div');options.className='ws-tools'
  done=document.createElement('button')
  done.className='ws-keep'
  done.textContent='收下'+products[ch]
  done.onclick=()=>{if(current()&&ready()){dialog.close();complete(true)}}
  panel.append(strip,canvas,options,done);dialog.append(panel)
  canvas.onpointerdown=e=>{
   if(!current()||pointer!==null||e.button!==0)return
   e.preventDefault()
   pointer=e.pointerId
   canvas.setPointerCapture(pointer)
   begin(point(e));redraw()
  }
  canvas.onpointermove=e=>{if(current()&&e.pointerId===pointer)move(point(e))}
  canvas.onpointerup=e=>{
   if(current()&&e.pointerId===pointer){
    pointer=null
    release(point(e));redraw()
   }
  }
  canvas.onpointercancel=()=>{pointer=null;changed()}
  changed('',true)
 }
 menu(titles[ch],host+' · '+regions[ch].work,[
  ['先歇一会儿',()=>{save();finish()}],['请'+host+'代做',()=>complete(false)]
 ],build)
}

