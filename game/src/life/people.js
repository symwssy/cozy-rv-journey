import {Quaternion,Vector3} from 'three'
import {pi,cos,sin,sides,joint,mix,ball,stroke,form,block,arc,actor,models,clamp} from './sculpt.js'

const golden=0xefab47,cream=0xffefd0,braid=0x46292a,dusk=0x293242,ink=0x361f22,russet=0xbb4b2e,leather=0x8c4b2f
// Height, complexion, hair, shirt, trousers, bib or jacket, trim, width.
const wardrobe={
 reed:[1.68,0xf4b886,braid,0xb67448,dusk,0x79523c,cream,1.05],
 trail:[1.57,0xe9ab78,0x65392a,0x467d8c,0x354259,0x833c35,golden,.94],
 baker:[1.63,0xf8b586,0x552b27,0x993c41,0x45354a,0xe8c797,cream,1.09],
 painter:[1.71,0xd79868,0xd9d2cb,0x455462,dusk,0x654931,0xc68a4a,.97],
 picker:[1.56,0xffc690,0x8c5032,0xd97366,dusk,0x607744,cream,.96],
 rider:[1.78,0xd69967,0x383336,0xc6933a,0x38556a,0x405074,cream,.93],
 dyer:[1.69,0xedb185,ink,0x6695aa,dusk,0x42456d,cream,.98],
 knitter:[1.53,0xe6b48b,0xa9a1a2,0x90688b,dusk,0x7d4938,cream,1.06],
 shepherd:[1.61,0xfbb985,braid,0x69834c,0x41485b,0x537548,russet,.94],
 shopkeeper:[1.572,0xf3b789,0x857771,0xe3a061,0x57433c,0x334c66,0x60aaa2,1.04],
 shopkeeper2:[1.664,0xedb084,0x48312a,0x92a558,dusk,0x8e5834,0xfce4ab,.98],
 shopkeeper3:[1.596,0xe5a379,0x4c3944,0xead4b1,dusk,0x327c8a,0x38435b,1.02],
 shopkeeper4:[1.65,0xffc89c,0x81382a,0xf2c96e,0x5a7082,0x934559,0x6d834f,.98],
 shopkeeper5:[1.616,0xe5a782,0x6d5044,0x77926d,dusk,0x395c52,0xdc7c41,.96],
 postman:[1.739,0xe8a579,0x39252a,0x3f687f,0x344759,0x305364,0xe2a954,.98],
 postman2:[1.612,0xf0ad7a,0x472529,0xda9e47,0x514337,0x755538,0xf0cc79,.94],
 postman3:[1.765,0xd58c62,0x2f283c,0x5aabb3,0x384469,0x315775,0xeb8038,1.05],
 postman4:[1.661,0xffbf88,0x874536,0xbb7565,0x573443,0x84404d,0xffca59,.961],
 postman5:[1.694,0xe49d72,0x594535,0x638653,0x564436,0x304d41,0xec9c53,1.09],
 elder:[1.622,0xe5a67a,0xbab1a2,0x9a7353,0x665347,0x79513c,0x828341,1.05],
 elder2:[1.658,0xd89563,0xb19880,0x685e46,0x584044,0x344852,0xea9a4d,1.14],
 elder3:[1.557,0xf4b888,0xd4c8b7,0x87697e,0x454660,0x346371,0xeeb65c,.963],
 elder4:[1.581,0xefad7b,0xaca69d,0xa5534f,0x694545,0x594765,0xeec079,1.086],
 elder5:[1.705,0xd4936c,0xead7bf,0x536551,0x56453a,0x714631,0xbb7633,1.015],
 mirror:[1.691,0xf1b789,0x3a2f32,0xbed5ea,0x354251,0x38435a,0x5c6b86,.974],
 farmer:[1.714,0xd58856,0x5b4439,0x923f30,dusk,0x485c70,0xf1ce81,1.1],
 fisher:[1.778,0xd88353,0x352738,0x40537f,0x374455,0xb25826,0x50898a,1.09],
 florist:[1.637,0xf4b991,0x6a3e31,0xd4938c,dusk,0x768653,0x9d4635,.97],
 carpenter:[1.681,0xdf9f72,0xc2b4a3,0x346261,dusk,0x7d4127,0xd49b5a,1.08]
}
function rosette(p,x,y,z,c){
 for(let i=0;i<6;i++){
  const a=pi*i/3
  ball(p,c,x+.009*sin(a),y+.009*cos(a),z,.005,.008,.004,[0,0,-a],8)
 }
 ball(p,golden,x,y,z+.004,.005)
}
function face(torso,role,style){
 const {skin,hair,trim,lady,old}=style
 const g=joint(torso,0,1.334,.023,'head')
 // A broad cheek and a short taper into the jaw. Warm paint goes on the
 // cheekbones and nose, cool shadow under the fringe and around the eye.
 function portrait(x,y,z){
  const dx=Math.abs(x)-.063
  const cheek=clamp(1-dx*dx*670-(y-.083)**2*1900)*clamp(z*12)
  const brow=clamp(1-dx*dx*900-(y-.139)**2*2900)*clamp(z*12)
  return mix(mix(skin,0xee6a5a,.55*cheek),0x914338,.24*brow+.33*clamp((y-.16)*15))
 }
 form(g,portrait,[
  [.003,.027,.032,.038],[.011,.047,.059,.036],[.022,.061,.071,.031],[.039,.078,.084,.023],
  [.059,.093,.093,.017],[.072,.099,.099,.012],[.087,.103,.102,.009],[.098,.106,.103,.005],
  [.109,.108,.102,.003],[.122,.109,.102,.002],[.136,.11,.102,.002],[.146,.112,.105,.002],
  [.159,.114,.11],[.18,.113,.113],[.209,.104,.107],[.239,.079,.082],[.257,.042,.045],[.26,.009,.011]
 ],56)
 const eyes=joint(g,0,.117,0,'eyes')
 const mouth=joint(g,0,.052,.111,'mouth')
 for(const s of sides){
  ball(g,skin,.104*s,.093,-.004,.02,.034,.023,[.33,0,-.14*s])
  ball(g,mix(skin,russet,.55),s*.116,.093,.011,.009,.019,.011)
  if(lady){
   ball(g,golden,s*.115,.067,.013,.006)
   ball(g,trim,s*.115,.057,.014,.005,.008,.005)
  }
  const eye=joint(eyes,s*.046,0,.094)
  eye.rotation.y=s*.412
  const h=(old?.009:lady?.014:.011)
  ball(eye,0xffeedb,0,0,.0005,.02,h,.005,null,16)
  ball(eye,ink,0,.001,.004,.012,h*1.1,.004)
  ball(eye,0x783b22,0,-h*.12,.006,.01,h*.8,.003)
  ball(eye,0x301f23,0,h*.14,.007,.007,h*.74,.003)
  ball(eye,0xfffdf2,-.0035,h*.45,.01,.0034)
  ball(eye,0xffc56c,.004,-.005,.01,.0019)
  stroke(eye,ink,t=>.003*sin(t*pi)**.35,[[-.021*s,.001,.002],[-.012*s,h*.92,.004],[.005*s,h*1.1,.004],[.018*s,h*.55,.003],[.024*s,h*.59,.002]])
  stroke(g,hair,t=>(lady?.0037:.006)*sin(pi*t)**.32,[[.023*s,.147,.104],[.043*s,.152,.098],[.06*s,.15,.091],[.077*s,.144,.077]])
  if(old)stroke(g,0xb76f4c,t=>.0014*sin(t*pi),[[.062*s,.104,.089],[.074*s,.101,.081],[.082*s,.105,.072]])
  if(role==='shepherd'||role==='postman')for(let j=0;j<3;j++)ball(g,0xb66143,s*(.045+.008*j),.09+.006*sin(j*2),.101-.005*j,.0015)
  if(role==='shopkeeper'||role==='elder'){
   arc(g,0x704937,s*.047,.113,.108,.038,.031,.0022,-s*.011)
   stroke(g,0x704937,.002,[[s*.084,.116,.097],[s*.113,.116,.042],[s*.109,.118,-.015]])
   if(s===1)stroke(g,0x704937,.002,[[.01,.116,.119],[0,.119,.123],[-.01,.116,.119]])
  }
 }
 const rose=mix(skin,0xe27454,.4)
 form(g,(x,y)=>y<.081?rose:skin,[[.075,.006,.004,.111],[.08,.012,.006,.111],[.085,.012,.008,.113],[.093,.01,.008,.108],[.116,.007,.005,.101],[.133,.003,.002,.098]],14)
 stroke(mouth,0x8d4136,t=>.0021*sin(t*pi)**.4,[[-.022,.004,-.004],[-.012,0,-.001],[0,-.001,.001],[.012,0,-.001],[.022,.005,-.004]])
 ball(mouth,0x973d35,0,-.001,.0001,.01,.0015,.0013)
 if(old&&!lady||role==='farmer')for(const s of sides){
  stroke(g,hair,t=>.011*sin(pi*t)**.52,[[0,.067,.114],[s*.017,.067,.114],[s*.028,.061,.108],[s*.042,.058,.101]])
 }
 // Swept fringe, layered temples and separate braid, bun, or windblown curls.
 const hi=mix(hair,0xffc99d,.047)
 ball(g,hair,0,.157,-.034,.124,.123,.115,null,28)
 ball(g,hair,0,.199,-.006,.115,.08,.119,null,24)
 const part=role==='florist'?-.026:.036
 for(const s of sides){
  ball(g,hair,s*.1,.154,-.031,.025,.071,.076,null,16)
  for(let i=0;i<4;i++){
   const cropped=['elder','postman','fisher'].includes(role)
   const z=(cropped?.052:.079)-i*.031,x=s*(.087+i*.009),y=(cropped?.171:.186)-i*.004
   stroke(g,i%2?hair:hi,t=>.024*(1-t**3)+.001,[[x*.4,.235,z*.9],[x,y+.017,z],[x*1.14,.143,z*.78],[x*1.09,.092-.008*i,z*.73]],10,12)
  }
  for(let i=0;i<3;i++){
   if(role==='fisher'||role==='elder'||role==='postman')continue
   const pts=[[part*.88,.246,.048],[part+s*.014,.225+i*.007,.091],[s*.057,.189+i*.012,.1],[s*.093,.172+i*.016,.07],[s*.108,.117+i*.023,.058]]
   stroke(g,i===1?hi:hair,t=>.027*(1-t**2)+.001,pts,13)
   stroke(g,mix(hi,0xeeb893,.11),t=>.001*sin(pi*t)+.0001,pts.map(([x,y,z],j)=>[x,y+.008,z+.027*(1-(j/4)**2)]),5)
  }
 }
 if(role==='shepherd'||role==='postman'&&lady){
  const lock=joint(g,0,.087,-.117)
  lock.rotation.x=.29
  for(let i=0;i<9;i++)ball(lock,i%2?hair:hi,.014*(-1)**i,-.021*i,0,.037-i*.0017,.036,.032,[0,0,.7*(-1)**i])
  ball(lock,russet,0,-.19,0,.031,.011,.033)
  ball(lock,braid,0,-.218,0,.029,.035,.029)
  rosette(g,.091,.169,.078,cream)
 }else if(role==='florist'||role==='shopkeeper5'||role==='elder'&&lady){
  ball(g,hair,.026,.22,-.135,.076,.074,.071)
  stroke(g,trim,.006,[[-.058,.185,-.172],[.125,.275,-.129]])
  rosette(g,.11,.263,-.112,0xffe293)
 }
 if(role==='postman'||role==='elder'&&!lady){
  const cap=style.bib
  form(g,cap,[[.176,.146,.146],[.197,.15,.148],[.207,.154,.151,.004],[.225,.155,.154,.009],[.247,.15,.148,.011],[.268,.136,.131,.011],[.287,.098,.09],[.295,.058,.05],[.298,.012,.013]],40)
  form(g,mix(cap,ink,.32),[[.18,.149,.148],[.196,.152,.151]],40)
  ball(g,cap,0,.296,0,.016,.008,.016)
  for(const k of [-1,1])stroke(g,mix(cap,cream,.108),.0016,[[k*.072,.209,.139],[k*.064,.255,.135],[k*.046,.283,.096],[0,.298,0]])
  ball(g,cap,0,.183,.135,.114,.008,.079,[.105,0,0],28)
  if(role==='postman'){
   block(g,cream,0,.232,.157,.047,.028,.005)
   stroke(g,golden,.002,[[-.021,.243,.162],[0,.231,.162],[.021,.243,.162]])
  }
 }else if(role==='fisher'){
  form(g,0xc96132,[[.169,.145,.146],[.207,.144,.146],[.226,.125,.126],[.271,.103,.096],[.298,.081,.064],[.315,.012,.014]],30)
  for(let i=0;i<35;i++){
   const a=i*2*pi/35
   stroke(g,0xd87539,.003,[[ .145*sin(a),.17,.146*cos(a)],[.145*sin(a),.206,.146*cos(a)]],5)
  }
 }else if(role==='farmer'){
  form(g,0xd9a04b,[[.189,.223,.223],[.201,.23,.23],[.216,.146,.146],[.256,.134,.134],[.296,.104,.104],[.301,.022,.022]],50,(x,y,z,a,i)=>[x,y+(i<2?.016*sin(3*a):0),z])
  form(g,russet,[[.213,.15,.15],[.242,.143,.143]],32)
 }
}

function clothes(torso,role,style){
 const {shirt,bib,trim,skin}=style
 const isApron=role.startsWith('shopkeeper')||['florist','fisher','carpenter'].includes(role)
 form(torso,skin,[[1.267,.067,.057],[1.354,.053,.054],[1.407,.053,.054]])
 const grid=(x,y,z)=>{
  const tx=cos(x*108),ty=sin(y*87)
  return mix(shirt,cream,.22*(clamp(4*(tx-.59))+clamp(4*(ty-.65))))
 }
 form(torso,role==='farmer'?grid:shirt,[
  [.748,.206,.151],[.76,.206,.151],[.82,.198,.145],[.858,.188,.128],
  [.913,.16,.11],[.963,.163,.119],[.984,.159,.116],[1.073,.174,.127,.006],
  [1.135,.188,.139,.008],[1.2,.196,.133,.003],[1.243,.205,.121],
  [1.267,.19,.107],[1.283,.152,.096],[1.306,.085,.074]],role==='farmer'?64:30,
  (x,y,z,a,i)=>[x,y+(i===6?.021*sin(a*3+.5):.005*sin(a*3)),z+.003*sin(9*a)])
 if(isApron){
  form(torso,bib,[[.592,.237,.191,.015],[.604,.233,.191,.016],[.749,.225,.173,.004],[.82,.217,.161],[.914,.18,.128],[.968,.172,.126]],32,
    (x,y,z,a)=>[x,y,z+.004*sin(a*12)])
  form(torso,trim,[[.931,.179,.133],[.96,.177,.132]])
  block(torso,bib,0,1.074,.151,.24,.246,.035,[-.125,0,0],.016)
  for(const s of sides){
   stroke(torso,bib,.021,[[s*.095,1.143,.154],[s*.116,1.239,.103],[s*.111,1.3,.009],[s*.096,1.263,-.097],[s*.047,.954,-.128]])
   ball(torso,golden,.099*s,1.171,.178,.009,.009,.005)
  }
  block(torso,mix(bib,cream,.086),.035,.786,.178,.161,.144,.025,[-.15,.165,-.087])
  for(let i=0;i<10;i++)ball(torso,cream,-.023+i*.014,.851-.001*i,.187-i*.002,.003,.001,.001,null,6)
  if(role==='florist'){
   for(const s of sides){
    arc(torso,golden,.038+s*.017,.874,.186,.017,.023,.004)
    stroke(torso,0xb6b3ae,.004,[[.038+s*.017,.85,.186],[.038-s*.018,.796,.18]])
   }
   rosette(torso,-.042,1.093,.171,0xffd3bc)
  }
  if(role==='carpenter')for(const s of sides)stroke(torso,0xe9b676,.004,[[.063,.809,.163],[.062+s*.023,.915,.157]])
 }else if(role==='mirror'){
  form(torso,style.trousers,[[.721,.202,.148],[.815,.206,.162],[.851,.194,.15]])
  form(torso,leather,[[.839,.2,.155],[.868,.192,.147]])
  for(const s of sides)ball(torso,0xf4f5ee,.053*s,1.245,.12,.047,.078,.013,[.214,0,-s*.56])
  block(torso,0x8ba2b2,.08,1.124,.144,.082,.091,.007,[.016,.29,.038])
  for(let j=0;j<5;j++)ball(torso,0xe5e3da,0,.91+j*.064,.126+.032*sin(j*.44),.007,.007,.005)
 }else{
  form(torso,bib,[[.832,.204,.157],[.881,.195,.143],[.933,.177,.125],[.986,.174,.127],[1.127,.192,.146,.01],[1.217,.207,.14],[1.264,.206,.119],[1.285,.147,.094],[1.299,.079,.079]],30)
  for(const s of sides){
   stroke(torso,trim,.0038,[[s*.148,.887,.083],[s*.104,.901,.111],[s*.064,.913,.122]])
   if(role==='postman'||role==='farmer')ball(torso,cream,.061*s,1.244,.127,.042,.078,.012,[.18,0,-s*.51])
  }
  for(let i=0;i<5;i++)ball(torso,golden,0,.91+i*.062,.134+.021*sin(i*.42),.008,.008,.006)
  if(role==='postman'){
   stroke(torso,leather,.024,[[-.122,1.283,0],[-.099,1.243,.122],[-.03,1.129,.164],[.115,.936,.124],[.19,.88,.082]])
   block(torso,leather,.19,.778,.15,.174,.192,.124,[0,.331,-.093],.021)
   block(torso,0xc47a37,.208,.809,.205,.185,.105,.031,[0,.331,-.093],.013)
   ball(torso,golden,.217,.794,.223,.015,.015,.007)
  }
 }
 const scarf=role==='shepherd'||role==='elder'||role==='shopkeeper4'
 if(scarf){
  form(torso,trim,[[1.212,.085,.069,.067],[1.237,.132,.096,.054],[1.266,.146,.123,.023],[1.307,.126,.118,.015],[1.328,.099,.1]],32,
  (x,y,z,a)=>[x,y+.009*sin(a*3)+.006*cos(a*2),z])
  for(let k=0;k<3;k++){
   stroke(torso,mix(trim,leather,.16+.11*k),.005,[[.083,1.233+k*.016,.14],[-.009,1.211+k*.017,.145],[-.072,1.241+k*.02,.142],[-.126,1.26+k*.019,.068]])
  }
  ball(torso,trim,.08,1.234,.14,.038,.035,.027)
  stroke(torso,trim,t=>.027-.01*t,[[.071,1.23,.134],[.056,1.176,.16],[.087,1.098,.152]])
  for(let i=0;i<5;i++)stroke(torso,golden,.002,[[.076+i*.006,1.101,.151],[.08+i*.006,1.081,.15]])
 }
}
function arms(torso,role,style,s){
 const {shirt,skin,trim}=style
 const upper=joint(torso,.206*s,1.214,0,'arm'+s)
 const fore=joint(upper,0,-.25,0,'fore'+s)
 form(upper,shirt,[[-.264,.048,.053],[-.247,.071,.072],[-.215,.063,.066],[-.171,.068,.073],[-.13,.065,.072],[-.058,.075,.082],[.008,.077,.09],[.05,.062,.064],[.073,.039,.041],[.085,.005,.006]],16,
 (x,y,z,a,j)=>[x,y+((j===3||j===5)?.013*sin(a*2):0),z])
 const folded=role==='florist'||role==='fisher'||role==='carpenter'||(role==='farmer'&&s>0)
 form(fore,folded?skin:shirt,[[-.238,.037,.036],[-.202,.042,.043],[-.18,.048,.051],[-.149,.046,.047],[-.118,.051,.057],[-.064,.058,.061],[-.021,.058,.066],[.027,.047,.044],[.047,.01,.01]],18)
 const y=folded?-.076:-.209, w=folded?.064:.048
 form(fore,folded?cream:trim,[[y-.029,w*.96,w],[y-.019,w,w*1.07],[y+.026,w,w*1.09],[y+.036,w*.94,w]],18)
 if(role==='shepherd')for(let i=0;i<11;i++){
  const a=i*2*pi/11
  stroke(fore,golden,.0018,[[.049*cos(a),y-.013,.052*sin(a)],[.05*cos(a+.085),y+.007,.054*sin(a+.085)]],5)
 }
 const hand=joint(fore,0,-.264,0,'hand'+s)
 ball(hand,skin,0,0,0,.039,.053,.029)
 ball(hand,skin,-s*.033,-.013,.022,.015,.033,.015,[-.16,0,-s*.29])
 ball(hand,mix(skin,cream,.39),-s*.043,-.034,.034,.006,.009,.003,[-.16,0,-s*.29])
 for(let i=0;i<4;i++){
  const x=(i-1.5)*.0175
  const bandage=i===0&&role==='fisher'&&s===1
  const length=.031-.004*Math.abs(i-1)
  ball(hand,bandage?cream:skin,x,-.047,0,.0096,length,.012,[.28,0,-x*1.2],11)
  ball(hand,skin,x,-.042,.005,.0097,.013,.01)
  ball(hand,mix(skin,cream,.33),x,-.039-length,0,.005,.008,.003,[.39,0,-x*1.2])
 }
 const tool=joint(hand,0,0,0,'tool'+s)
 if(role==='shepherd'){
  if(s>0){
   stroke(tool,leather,.004,[[0,-.025,-.063],[0,-.025,.097]])
   stroke(tool,trim,.002,[[0,-.026,.087],[0,.006,.083],[-.025,.01,.073],[-.033,-.024,.061]])
  }else{
   ball(tool,trim,.032,-.032,.022,.053,.05,.051)
   for(let i=0;i<6;i++)arc(tool,golden,.035,-.04,.032,.045,.041,.0012,.017-.009*i)
  }
 }else if(role==='fisher'){
  arc(tool,cream,0,-.044,.01,.035,.088,.005)
 }else if(role==='florist'&&s<0){
  for(let i=0;i<4;i++){
   stroke(tool,0x4f772f,.002,[[0,-.068,-.076],[0,-.025,0],[(i-2)*.023,-.04,.132+.022*i]])
   rosette(tool,(i-2)*.023,-.04,.132+.022*i,i%2?cream:golden)
  }
 }else if(role==='carpenter'&&s===1){
  block(tool,leather,0,-.022,.017,.038,.084,.163)
 }else if(role==='farmer'&&s===1){
  ball(tool,0xe6af48,0,-.021,.006,.038,.11,.041)
  ball(tool,0x718c49,.021,-.019,-.022,.021,.109,.018,[.33,.53,.19])
 }else if(role.startsWith('shopkeeper')&&s===1){
  block(tool,0xd89d63,-.046,-.026,.016,.093,.053,.148)
  stroke(tool,cream,.002,[[0,-.023,.015],[-.044,-.054,.015],[-.095,-.022,.015]])
 }
 tool.visible=false
}
function legs(root,trousers,s){
 const thigh=joint(root,s*.092,.789,0,'thigh'+s)
 const shin=joint(thigh,0,-.366,0,'shin'+s)
 form(thigh,trousers,[[-.403,.069,.067],[-.356,.072,.086],[-.315,.081,.091],[-.239,.078,.087],[-.098,.092,.104],[.027,.091,.106],[.068,.07,.09]],18)
 form(shin,trousers,[[-.305,.055,.059],[-.237,.064,.064],[-.204,.072,.079],[-.17,.074,.077],[-.136,.068,.072],[-.074,.071,.075],[-.042,.064,.07],[.003,.071,.071],[.029,.059,.066]],18,
 (x,y,z,a,j)=>[x,y+.009*sin(2*a+j),z])
 form(shin,leather,[[-.37,.064,.085,.014],[-.309,.063,.077],[-.265,.062,.071],[-.203,.07,.075],[-.188,.066,.073]])
 form(shin,0xca8247,[[-.215,.074,.078],[-.192,.074,.079]])
 ball(shin,leather,0,-.352,.05,.074,.059,.14,[-.078,0,0])
 ball(shin,0x493337,0,-.398,.051,.078,.025,.146)
 for(let i=0;i<3;i++)stroke(shin,0xc99b6c,.0035,[[-.033,-.305,.096-i*.012],[0,-.292,.09-i*.012],[.033,-.305,.084-i*.012]])
}
function make(key){
 const role=({reed:'farmer',trail:'postman',baker:'shopkeeper',painter:'elder',picker:'florist',rider:'mirror',dyer:'shopkeeper3',knitter:'elder'})[key]||key.replace(/^(elder|postman)\d$/,'$1')
 const [height,skin,hair,shirt,trousers,bib,trim,width]=wardrobe[key]
 const style={skin,hair,shirt,trousers,bib,trim,lady:['picker','knitter','elder3','elder4','postman2','postman4','shepherd','florist'].includes(key)||role.startsWith('shopkeeper'),old:role==='elder'||role==='carpenter'}
 const root=joint(null,0,0,0,role)
 const figure=joint(root,0,0,0,'figure')
 figure.scale.set(width,height/1.62,width)
 const torso=joint(figure,0,0,0,'torso')
 clothes(torso,role,style)
 face(torso,role,style)
 for(const s of sides){
  arms(torso,role,style,s)
  legs(figure,trousers,s)
 }
 return root
}

// Resting forearms sit at different heights and forward of the coat. Blend
// from the normal rig instead of snapping when the older walker stops.
function crossed(side){
 const down=new Vector3(0,-1,0)
 const elbow=new Vector3(.023*side,-.179+.034*side,.176+.03*side).normalize()
 const across=new Vector3(-.274*side,.01+.011*side,.049-.027*side).normalize()
 const arm=new Quaternion().setFromUnitVectors(down,elbow)
 const fore=new Quaternion().setFromUnitVectors(down,across.applyQuaternion(arm.clone().invert()))
 return {arm,fore}
}
const resident=models(make)
export function createPerson(role='shepherd',chapter=0){
 const id=chapter>0&&['elder','postman'].includes(role)?role+(chapter+1):role
 const root=resident(wardrobe[id]?id:wardrobe[role]?role:'shepherd')
 const get=name=>root.getObjectByName(name)
 const apron=role.startsWith('shopkeeper')||['carpenter','fisher','florist'].includes(role)
 const torso=get('torso'),head=get('head'),eyes=get('eyes'),mouth=get('mouth')
 const limbs=sides.map(s=>['thigh','shin','arm','fore','tool'].map(n=>get(n+s)))
 const folded=role==='elder'?sides.map(crossed):null
 let stride=0,walk=0,work=0,talk=0,rest=0
 return actor(root,(dt,t,mode)=>{
  const f=1-Math.exp(-dt*8)
  rest+=(+(mode==='idle')-rest)*f
  walk+=(+(mode==='walk')-walk)*f
  work+=(+(mode==='work')-work)*f
  talk+=(+(mode==='talk')-talk)*f
  stride+=dt*5.6
  torso.position.y=.006*sin(t*2)-.017*walk*Math.abs(cos(stride))
  torso.rotation.y=.073*sin(stride)*walk+.046*sin(t*2.8)*work
  head.rotation.set(.018*sin(t*2.08)+work*(.348+.081*sin(t*2.8))+talk*.052*cos(t*4.3),
    .158*sin(t*1.33)*(1-.77*talk),.029*sin(t*1.8))
  eyes.scale.y=1-.96*(.5+.5*sin(t*2.2))**117
  eyes.position.x=.0015*sin(t*2)
  mouth.scale.y=1+talk*2.29*(.5+.5*sin(t*17.1))
  const compare=role==='shepherd'?work*Math.pow(.5+.5*sin(t*.892),8):0
  head.rotation.x-=.49*compare
  head.rotation.y-=.34*compare
  limbs.forEach(([leg,shin,arm,fore,tool],i)=>{
   const s=sides[i],a=stride+i*pi
   const beat=sin(4.07*t+i*1.17)
   leg.rotation.x=(apron?.271:.354)*walk*cos(a)
   shin.rotation.x=walk*(.055+.532*Math.max(0,sin(a)))
   arm.rotation.y=0;fore.rotation.z=0
   arm.rotation.z=s*((role==='postman'&&s>0?.319:.122)+.021*sin(t*2)+work*.033)
   arm.rotation.x=-.313*walk*cos(a)-.106-work*(.281+.076*beat)
   fore.rotation.order='YXZ'
   fore.rotation.x=-.157-(1.248+.137*beat)*work-talk*(i?.503+.26*sin(4.5*t):.226)
   fore.rotation.y=-s*(work*(.479+.121*sin(4.07*t))+talk*.27)
   if(s<0&&compare>0){
    arm.rotation.x-=.965*compare
    fore.rotation.x-=.16*compare
    fore.rotation.y+=.11*compare
   }
   if(folded){
    arm.quaternion.slerp(folded[i].arm,rest)
    fore.quaternion.slerp(folded[i].fore,rest)
   }
   tool.visible=work>.86
  })
 })
}
