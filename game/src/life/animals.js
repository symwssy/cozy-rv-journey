import {pi,cos,sin,sides,joint,mix,ball,stroke,form,actor,models,clamp,paintedCoat} from './sculpt.js'

const marmalade=0xff9b36,ginger=0xc45122,bib=0xffefc9,ink=0x44282b,blush=0xf87863
function cat(sleep){
 const root=joint(null,0,0,0,'cat')
 const body=joint(root,0,0,0,'body')
 const tail=joint(root,sleep?.147:0,sleep?.077:.212,sleep?-.012:-.188,'tail')
 // The rings wrap around the tail in its own arc-length coordinate.
 const rings=t=>t>.83?bib:mix(marmalade,ginger,(sin(t*38+.5)-.11)*4)
 if(sleep){
  const stripes=(x,y,z)=>{
   const band=sin(13*x+2.7*z+1.5*sin(3*z)+sin(5*y)+.13*sin(43*y+4*x))
   return mix(mix(marmalade,ginger,3*(band-.3)-3*clamp(-y)),bib,-y*6-2.2)
  }
  ball(body,stripes,0,.105,-.04,.226,.112,.145,[0,0,.05],88)
  ball(body,(x,y,z)=>mix(marmalade,ginger,4*(sin(15*y+x*5+3*z)-.5)),.122,.101,.011,.11,.105,.114,null,36)
  stroke(tail,rings,t=>.041-.005*t-.036*clamp((t-.94)*16),[[0,0,0],[.058,.009,.067],[.039,-.009,.124],[-.05,-.02,.161],[-.135,-.019,.168],[-.188,-.005,.139]],13,62)
  ball(root,bib,-.164,.026,.123,.053,.027,.078,[0,.22,0])
  ball(root,bib,-.096,.029,.135,.044,.03,.073)
 }else{
  ball(body,(x,y,z)=>mix(mix(marmalade,ginger,4*(sin(z*15+x*x*5+2*sin(y*3))-.5)),bib,-y*5-1.28),0,.191,-.011,.09,.102,.207,null,46)
  ball(body,bib,0,.213,.129,.08,.097,.082)
  for(const s of sides)for(const j of sides){
   const g=joint(root,.053*s,.193,.124*j,'foot'+s+'/'+j)
   if(j<0)ball(g,marmalade,.009*s,-.028,0,.042,.08,.061)
   form(g,(x,y)=>mix(marmalade,bib,-50*(y+.116)),[[-.175,.021,.02,.009],[-.132,.024,.021,j<0?-.026:0],[-.095,.026,.028,j<0?-.029:0],[-.04,.031,.036],[0,.034,.043]])
   ball(g,bib,0,-.17,.022,.031,.023,.045)
  }
  stroke(tail,rings,t=>.021-.003*t-.017*clamp((t-.94)*17),[[0,0,0],[-.055,.046,-.08],[-.114,.154,-.096],[-.058,.208,-.101],[.014,.176,-.111]],11,54)
 }
 const head=joint(root,sleep?-.118:0,sleep?.104:.294,sleep?.074:.149,'head')
 const face=(x,y,z)=>{
  const stripe=sin(x*17+1.57-1.55*y+.16*sin(35*y+sin(17*z)))
  const cheek=clamp((Math.abs(x)-.55)*6)*clamp((.09-y)*8)
  let c=mix(marmalade,ginger,clamp((y-.16)*7)*clamp((stripe-.35)*5)+cheek*clamp(sin(y*26+x*x*4)*4))
  c=mix(c,bib,clamp(-5*y-1.04)+clamp((.128-.47*y-Math.abs(x))*12)*clamp(6*z))
  return mix(c,blush,.67*clamp(1-((Math.abs(x)-.57)**2+(y+.188)**2)*27)*clamp(z*2))
 }
 ball(head,face,0,0,0,.107,.092,.09,null,84)
 const eyes=joint(head,0,-.005,0,'eyes')
 for(const s of sides){
  const ear=joint(head,.062*s,.049,.001,'ear'+s)
  // Cat ears are tapered, concave at the front and set out from the crown.
  form(ear,(x,y,z)=>z>.004&&Math.abs(x)<(.032-y*.45)&&y>.014?0xef8867:marmalade,
    [[-.018,.05,.026],[.012,.043,.024],[.036,.033,.019],[.061,.019,.011],[.08,.006,.004],[.081,.001,.001]],26)
  ear.rotation.z=-s*.29
  for(let i=0;i<4;i++){
   stroke(ear,bib,t=>.0016*(1-t)+.0001,[[-.029*s,.016+i*.006,.021],[-.02*s,.022+i*.006,.023],[s*(-.004+i*.001),.025+i*.006,.022]])
  }
  if(sleep)stroke(eyes,ink,t=>.0033*sin(pi*t)**.4,[[s*.018,.001,.089],[s*.036,.008,.086],[s*.054,.008,.079],[s*.066,.003,.072]])
  else{
   ball(eyes,ink,.043*s,.006,.08,.016,.019,.007,[0,.35*s,0])
   ball(eyes,0x8a652c,.043*s,.002,.083,.013,.013,.006,[0,.35*s,0])
   ball(eyes,0x281824,.042*s,.007,.087,.009,.015,.004)
   ball(eyes,0xfff9e4,.042*s-.004,.015,.091,.004)
   ball(eyes,bib,.042*s+.005,.001,.091,.0017)
  }
  ball(head,bib,s*.018,-.026,.079,.026,.019,.018)
  stroke(head,ink,.0014,[[0,-.024,.097],[.005*s,-.032,.096],[.012*s,-.033,.095],[.018*s,-.029,.097]])
  for(let j=-1;j<=1;j++){
   ball(head,0xc97943,.024*s,-.025+j*.004,.097,.0011)
   stroke(head,0xfff2ce,t=>.0009*(1-t*.94),[[s*.033,-.026+j*.006,.095],[s*.078,-.023+j*.014,.104],[s*.129,-.029+j*.022,.103]],5)
  }
 }
 form(head,blush,[[-.027,.001,.002,.097],[-.019,.009,.005,.098],[-.016,.008,.004,.098],[-.015,.003,.002,.098]],12)
 head.rotation.set(sleep?.23:0,sleep?.38:0,sleep?.21:0)
 return root
}

const hide=0x303239, milk=0xfff3d6, caramel=0xebaf76,shoe=0x4a3530
function cattle(cow){
 const root=joint(null,0,0,0,cow?'cow':'sheep')
 const body=joint(root,0,0,0,'body')
 const neck=joint(body,0,cow?1.062:.647,cow?.605:.34,'neck')
 const head=joint(neck,0,cow?.05:.019,cow?.35:.195,'head')
 const tail=joint(root,0,cow?1.154:.678,cow?-.803:-.379,'tail')
 const wool=0xfff0cd
 if(cow){
  const spots=(x,y,z)=>{
   const dapples=sin(z*8+y*4)+cos(y*5+z)+.5*sin(z*13-y*10)+.4*cos(12*x)
   const wash=mix(0x18181f,0x414248,.47+.34*y+.13*sin(7*z+x*2))
   return mix(milk,wash,3.7*(dapples+.092*sin(35*z+27*y)-.11))
  }
  ball(body,spots,0,.928,-.051,.386,.414,.855,null,64)
  ball(neck,hide,0,-.003,.034,.223,.244,.534,[.12,0,0],19)
  ball(body,0xf8c5a0,0,.537,-.432,.175,.125,.196)
  for(const s of sides){
   ball(body,0xf79d86,.069*s,.419,-.426,.025,.052,.023)
   stroke(head,0xe9d7a8,t=>.045*(1-t)+.001,[[.114*s,.167,-.105],[.203*s,.196,-.119],[.253*s,.274,-.057]],9)
  }
  ball(head,(x,y,z)=>Math.abs(x)<.21+.25*Math.sin(y*4+.3)**2&&z>0?milk:hide,0,.017,.007,.177,.232,.173,[-.35,0,0],36)
  ball(head,0xf4b4a1,0,-.145,.183,.166,.104,.136,null,18)
  for(const s of sides)ball(head,shoe,.082*s,-.135,.296,.028,.012,.011,[0,.39*s,.21*s])
  stroke(head,0x804136,.006,[[-.12,-.185,.265],[0,-.203,.295],[.12,-.185,.265]])
  stroke(tail,hide,.02,[[0,0,0],[.065,-.241,-.116],[.028,-.535,-.091]])
  ball(tail,shoe,.032,-.585,-.09,.041,.116,.044)
 }else{
  const wave=(x,y,z)=>mix(wool,0xd99b4b,.32*clamp(.36+sin(18*x+y*4)*cos(16*z+y*9)-y))
  ball(body,wave,0,.562,-.036,.236,.266,.483,null,32)
  for(let i=0;i<66;i++){
   const a=2.4*i,z=i/32.5-1,k=Math.sqrt(1-z*z)
   ball(body,mix(wool,0xc59256,.23-.2*sin(a)),.177*k*cos(a),.576+.208*k*sin(a),-.038+.407*z,.082,.082,.106,null,8)
  }
  ball(tail,wool,0,-.035,-.13,.072,.084,.089)
  ball(neck,wool,0,-.034,-.036,.162,.192,.335)
  ball(head,caramel,0,-.018,.018,.103,.132,.127,[.19,0,0],16)
  ball(head,0xe3b582,0,-.083,.105,.083,.064,.08)
  ball(head,0x603e35,0,-.07,.181,.028,.015,.011)
  stroke(head,0x6c412c,.003,[[-.032,-.113,.173],[0,-.107,.18],[.032,-.113,.173]])
  for(let i=-2;i<=2;i++)ball(head,wool,i*.039,.104-i*i*.006,.037,.049,.054,.067)
 }
 for(const s of sides){
  const a=cow?.129:.074,b=cow?.049:.008,d=cow?.104:.092
  ball(head,ink,s*a,b,d,cow?.028:.017,cow?.032:.02,cow?.026:.015)
  ball(head,milk,s*a,b+.008,d+(cow?.026:.015),cow?.007:.004)
  const e=joint(head,(cow?.202:.129)*s,cow?.117:.05,-.034,'ear'+s)
  ball(e,cow?hide:caramel,0,0,0,cow?.127:.081,cow?.065:.044,cow?.048:.026)
  ball(e,0xc17863,0,0,cow?.033:.018,cow?.092:.063,cow?.036:.022,.011)
  for(const j of sides){
   const y=cow?.757:.465
   const leg=joint(root,(cow?.223:.128)*s,y,(cow?.531:.273)*j-.033,'foot'+s+'/'+j)
   const h=cow?.091:.058
   form(leg,(x,v)=>v<-.67*y?milk:cow?hide:caramel,[[-y+.035,h*.59,h*.64],[-y*.725,h*.55,h*.53,j*.024],[-y*.481,h*.69,h*.72,-j*.056],[-y*.34,h,h,-j*.05],[0,h*1.4,h*1.62],[.097,h*1.43,h*1.87],[.17,h*.81,h*1.1],[.195,.01,.013]],12)
   ball(leg,shoe,0,h*.59-y,h*.23,h*.73,h*.59,h*.99,null,9)
  }
 }
 // Woven collar on the grazing animal, with a small flared bell.
 const k=cow?1.46:1.02
 const cord=joint(neck,0,-.022,cow?.112:.068,'collar')
 cord.scale.set(k,cow?1.24:.856,k)
 cord.rotation.x=.058
 stroke(cord,0x317572,.019,[[-.144,.09,0],[-.143,-.09,0],[0,-.219,.027],[.142,-.09,0],[.144,.09,0],[0,.156,0],[-.144,.09,0]],8,25)
 form(cord,0xe0a23f,[[-.303,.047,.047,.034],[-.293,.044,.044,.034],[-.244,.029,.029,.034],[-.224,.016,.016,.034]],12)
 ball(cord,shoe,0,-.308,.034,.013)
 return root
}

const specimen=models(key=>key.startsWith('cat')?cat(key==='cat-sleep'):cattle(key==='cow'))
export function createAnimal(species='cat',pose='stand'){
 const kitten=species==='cat',asleep=kitten&&pose==='sleep'
 const root=specimen(kitten?'cat-'+pose:species)
 paintedCoat(root,species)
 const get=name=>root.getObjectByName(name)
 const head=get('head'),body=get('body'),tail=get('tail'),eyes=get('eyes'),neck=get('neck')
 const ears=sides.map(s=>get('ear'+s))
 const feet=asleep?[]:sides.flatMap(s=>sides.map(j=>get('foot'+s+'/'+j)))
 const stride=kitten?9:species==='cow'?3.8:5
 let step=0,motion=0
 return actor(root,(dt,t,mode)=>{
  const walking=mode==='walk'
  motion+=(+walking-motion)*(1-Math.exp(-dt*10))
  step+=dt*stride
  const pulse=sin(t*2.45)
  body.scale.y=1+.014*pulse
  if(asleep){
   head.position.y=.104+.002*pulse
   tail.rotation.y=.023*sin(t*1.3)
  }else{
   feet.forEach((leg,i)=>{
    const angle=step+([0,pi,pi*.86,pi*1.86][i])
    leg.rotation.x=.285*sin(angle)*motion
    leg.position.y=(kitten?.193:species==='cow'?.757:.465)+motion*(kitten?.021:.052)*Math.max(0,cos(angle))
   })
   if(kitten){
    eyes.scale.y=1-.97*Math.pow(.5+.5*sin(t*1.84),190)
    head.rotation.set(.063*sin(t*2.44)-.09,.26*sin(t*1.71)*(1-motion),.08*sin(t))
    tail.rotation.y=.43*sin(t*2.48)
   }else{
    const graze=clamp(.38+sin(t*.78))*(1-motion)
    // The shoulder stays fixed while a grazing animal extends the neck.
    // Otherwise the chin vanishes into the front legs as the head dips.
    const cow=species==='cow'
    neck.position.z=(cow?.605:.34)+(cow?.343:.195)*graze
    neck.position.y=(cow?1.062:.647)-(cow?.461:.276)*graze
    neck.rotation.x=.035+.695*graze
    head.rotation.set(.09+.074*graze,.16*sin(t),.025*sin(2*t))
    tail.rotation.z=.2*sin(t*2)
   }
  }
  ears.forEach((ear,i)=>{
   const flick=.3*Math.pow(.5+.5*sin(t*2.29+i),32)
   ear.rotation.z=sides[i]*(kitten?-.29-flick:-.34+flick)
  })
 })
}
