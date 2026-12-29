import {regions} from './regions'
import {decorSlot,workshopReady} from './progress'
import {sunCharm} from './willow/sunCharm'
import {group,block,disk,egg,cord,sheet,lettering,bronze,PI,light,batch} from './studio'
import {flowers,planterZ} from './keepsakes'
import {finishes} from './willow/finishes'
const editions=[
 ['牧场奶油白','蜂蜜原木漆','米白亚麻帘','暖黄星星灯','#fae5bf','#efbc78','#ffe9ce',60],
 ['暖麦杏黄','胡桃木护墙板','麦黄棉布帘','留声机','#e7a445','#ae704c','#f5bb75',80],
 ['海雾浅蓝','白橡海风木板','海蓝薄纱帘','玻璃风铃','#7fb6c8','#ede0c7','#b0dbdb',90],
 ['淡紫风信子','奶白碎花墙纸','碎花棉被','干花挂毯','#ac93b2','#fff0dc','#daa1a1',100],
 ['林间苔藓绿','手刨松木拼接板','松绿格子帘','月亮灯','#729269','#e4b97d','#91af8c',120]
]
const bins=['shell','wall','cloth','ornament']
const inventory=editions.flatMap((a,n)=>bins.map((slot,k)=>({
 key:n+'-'+slot,slot:decorSlot(slot,n),n,name:a[k],color:a[k+4],cost:k<2?a[7]:k===2?50+n*10:70+n*10
})))
const equipment=[
 ['grinder',true,45,'电动磨豆机','一份自动停机，也可继续手摇。'],
 ['coldStore',true,35,'分格冷藏柜','查看原料、成品与预备份数。'],
 ['coffee',2,120,'黄铜温控壶与蒸汽杆','可制作牧场拿铁，配有蒸汽杆'],
 ['coffee',3,280,'半自动意式咖啡机','可精细控制压粉与萃取'],
 ['scale',true,70,'电子秤与刻度杯','看清杯壁水位与理想刻度'],
 ['tea',2,110,'恒温茶炉与杠杆压汁器','茶饮售价增加 25%'],
 ['sink',true,90,'高压冲杯水槽','加快冲洗。铃溪镇可开启定量供水，接满一壶自动停。'],
 ['ice',true,240,'便携制冰气泡台','解锁花田冷泡果茶，冷饮售价增加 50%'],
 ['bar',2,140,'加长暖木延伸吧台','加装遮阳棚，留出更多等候位置'],
 ['bar',3,300,'露营咖啡吧','让三位客人一起坐坐'],
 ['gimbal',true,80,'全景防抖云台','窗边取景不再颠簸',1],
 ['tires',true,150,'静音胎与节油调校','降低引擎底噪，到站保留 10% 油量',2]
]
const phases=[
 ['暖木观景改装',220,'拆下遮板，装上原木窗框和三连花槽。'],
 ['田园精装客厅',380,'露营桌椅、暖光吊顶与木质吧台。'],
 ['星空梦想房车',550,'卧铺上方的星光天窗、车顶花箱与实木展柜。']
]
export function catalog({data:d,menu,event,toast,audio,save,updateHome,reflect}){
 const title=()=>regions[d.chapter].town+'　·　'+d.coins+' 旅币'
 const reached=()=>Math.max(d.chapter,d.returnTrip?.chapter??0)
 function buy(name,cost,apply,back,hard=false){
  if(d.coins<cost)return menu(name,'还差 '+(cost-d.coins)+' 旅币，可以去窗边招待几位客人。',[['返回目录',back]])
  menu(name,'花费 '+cost+' 旅币，余下 '+(d.coins-cost)+' 旅币。',[['确认'+(hard?'施工':'购买'),()=>{
    if(d.coins<cost)return back()
    d.coins-=cost;d.renovations++;apply()
    event((hard?'请工匠改造了房车，完成':'给房车添了')+name)
    updateHome();audio.playSfx('clack')
    if(hard)document.getElementById('canvas-container').animate([{filter:'brightness(1.8) blur(14px)'},{filter:'none'}],{duration:1500})
    if(d.chapter===3&&!d.joy){d.joy=true;reflect(3)}
    else back()
   }],['再想一想',back]])
 }
 function tools(){
  const entries=[]
  for(const [k,v,c,name,note,gate=0] of equipment){
   if(!d.chapter&&['tea','ice','tires','gimbal'].includes(k))continue
   if(d.chapter&&['grinder','coldStore'].includes(k))continue
   if(v===3&&d.upgrades[k]<2)continue
   const owned=d.upgrades[k]>=v,locked=!owned&&gate>reached()
   entries.push([(owned?'✓ ':locked?'◇ ':'')+name+(!owned?' · '+c:''),()=>menu(name,note+(locked?'\n从第 '+(gate+1)+' 章开放。':''),[
    ...(!owned&&!locked?[['选购 · '+c+' 旅币',()=>buy(name,c,()=>d.upgrades[k]=v,tools)]]:[]),['返回设备',tools]])])
  }
  menu('吧台与旅拍设备',title(),[...entries,['返回目录',open]])
 }
 function builder(){
  const next=phases[d.build],ready=d.mood>=d.build+2&&d.station
  const text=next?next[2]+'\n'+(!d.station?'请在驿站停靠后联系工匠。':!ready?'再走一程，工匠会备好下一批材料。':'施工费 '+next[1]+' 旅币'):'躺在床上抬头，天上的星子也住进了房车。'
  menu(next?.[0]||'改装完成',title()+'\n'+text,[...(next&&ready?[['委托工匠 · '+next[1],()=>buy(next[0],next[1],()=>d.build++,open,true)]]:[]),['返回目录',open]])
 }
 function decorate(){
  const list=inventory.filter(o=>d.decor.includes(o.key)||o.n===d.chapter)
  const entries=list.map(o=>{
   const owned=d.decor.includes(o.key),active=d.worn[o.slot]===o.n
   return [(active?'✓ ':owned?'换上 ':'')+o.name+(owned?'':' · '+o.cost),()=>{
    if(owned){
     if(active)delete d.worn[o.slot];else d.worn[o.slot]=o.n
     updateHome();save();decorate()
    }else if(d.decorOpen)buy(o.name,o.cost,()=>{d.decor.push(o.key);d.worn[o.slot]=o.n},decorate)
    else menu('装扮货架','在窗边攒到 40 旅币就能打开这排货架。',[['返回目录',open]])
   }]
  })
  menu('房车装扮角',title()+'\n已购款可以随时换上。再点一次取下。',[...entries,['返回目录',open]],el=>{
   const palette=document.createElement('div');palette.className='palette';el.append(palette)
   for(const c of editions[d.chapter].slice(4,7)){
    const swatch=document.createElement('i');swatch.style.background=c;palette.append(swatch)
   }
  })
 }
 function open(){
  const artisan=workshopReady(d)
  menu('改造目录',title()+'\n咖啡机 '+d.upgrades.coffee+' 级　·　延伸吧台 '+d.upgrades.bar+' 级'+(artisan?'　·　硬装 '+d.build+' / 3':''),[
   ['设备升级',tools],['涂料与软装',decorate],...(artisan?[['请工匠改装',builder]]:[]),
   ['制饮难度 · '+(d.relaxed?'轻松慢享':'标准'),()=>{d.relaxed=!d.relaxed;save();open()}]
  ])
 }
 open.builder=builder
 return open
}

// Build each furnishing once. Toggling an owned finish reuses its geometry.
export function furnishings(rv,refs){
 const book=group(rv,1.126,.778,.485,'style')
 book.rotation.y=-1.41
 block(book,'#704429',0,.016,0,.216,.032,.274,.009)
 block(book,'#ffd99c',0,.022,0,.205,.022,.264,.005)
 block(book,'#30665c',0,.036,0,.216,.007,.274)
 sheet(book,lettering('改造目录','#30665c','#ffedb5'),0,.041,0,.195,.055).rotation.x=-PI/2
 const wood=group(rv),salon=group(rv)
 for(const s of [-1,1]){
  block(wood,'#975530',1.38,1.419,s*1.51,.072,1.08,.057,.023)
  block(wood,'#c08a50',1.39,1.433+s*.54,0,.089,.067,3.02,.03)
  for(let j=0;j<9;j++)block(salon,'#925936',s*.92,2.422,j*.93-3.78,.088,.092,.069,.019)
  block(salon,'#ebc181',s*.92,2.466,0,.084,.08,8.8,.032)
  block(salon,light('#ffe4a1'),s*.92,2.412,0,.048,.014,8.6)
 }
 // Three recessed pots by the window and a projecting shelf on the cabinet.
 block(wood,'#995635',1.328,.926,planterZ,.188,.044,.695,.015).userData.action='plant'
 for(const x of [1.246,1.41])block(wood,'#c3884e',x,.961,planterZ,.024,.057,.695,.009)
 const shelf=group(wood,1.106,1.688,2.135,'packing')
 block(shelf,'#b77943',.033,-.019,0,.238,.038,.822,.01)
 for(const z of [-.376,.376]){
  block(shelf,'#7a482e',.076,-.088,z,.151,.032,.03,.009).rotation.z=-.68
  disk(shelf,bronze,-.072,.023,z,.006,.048)
 }
 disk(shelf,bronze,-.072,.045,0,.004,.765).rotation.x=PI/2
 batch(shelf)
 block(salon,'#975b34',-1.041,.854,-1.61,.487,.061,2.221,.021).userData.action='craft'
 const chime=group(rv,1.277,2.078,.79,'chime')
 const finish=finishes(rv,refs,wood,salon,chime)
 cord(chime,'#634431',.003,[[0,0,0],[.003,-.054,0],[0,-.232,0]])
 block(chime,'#6ca4ac',0,-.248,0,.008,.097,.039)
 const bloom=group(rv,1.101,.969,-.817,'succulent')
 cord(bloom,'#829c4c',.004,[[0,0,0],[-.02,.066,0],[.016,.15,-.02]])
 for(let i=0;i<6;i++)egg(bloom,'#ffbd31',.015+.019*Math.cos(i*PI/3),.15+.019*Math.sin(i*PI/3),-.019,.013,.013,.007)
 egg(bloom,'#e47724',.015,.15,-.015,.01)
 let coach,table,basket,charm,roof= [],canopy=[]
 function exterior(o){
  if(o!==coach){
   coach=o;charm=null;table=group(o,0,0,5.64);basket=group(o,0,3.51,1.1)
   for(let k=-2;k<=2;k++)block(table,'#c98852',0,.75,k*.161,1.25,.056,.155,.014)
   for(const side of [-1,1]){
    for(const s of [-1,1]){
     block(table,'#764523',side*.487,.376,s*.33,.056,.767,.056).rotation.x=.16*s
     block(table,'#654838',side*.95,.235,s*.16,.047,.564,.047).rotation.z=.64*s
    }
    block(table,'#c78f5f',side*.95,.468,0,.411,.051,.414,.022)
    block(table,'#508277',side*1.14,.659,0,.051,.439,.408,.024).rotation.z=-side*.16
   }
   block(basket,'#b27642',0,.039,0,1.89,.21,.552,.068)
   for(let k=-3;k<=3;k++)flowers(basket,k*.239,.089,0,regions[k+3>4?0:k+3].flower).scale.setScalar(1.82)
   batch(table)
   o.traverse(obj=>{
    if(!obj.name.startsWith('exterior_'))return
    const m=obj.material.name
    if(['Bean','Indigo','Spice','Mica'].includes(m)||m==='Cream'&&obj.geometry.boundingBox.min.y>3.25)roof.push(obj)
    if(m==='Lake'||m==='Cream'&&obj.geometry.boundingBox.min.y<=3.25)canopy.push(obj)
   })
  }
 }
 return (d,outside)=>{
  if(outside)exterior(outside)
  const {shell,wall,cloth,vinyl,tapestry,nightlight,bedding}=d.worn
  refs.panel.color.set(editions[wall]?.[5]||(d.build?'#edbd77':'#d5c8ac'))
  finish(d,editions[wall]?.[5]||(d.build?'#edbd77':'#ddd8ca'),editions[cloth]?.[6]||'#eae1d5')
  refs.decors.cubbies.visible=true
  refs.decors.vinyl.visible=vinyl===1
  refs.decors.tapestry.visible=tapestry===3
  refs.decors.nightlight.visible=nightlight===4
  refs.blanket.visible=bedding===3||d.goods.includes(0)
  wood.visible=d.build>0;salon.visible=d.build>1
  chime.visible=d.worn.chime===2||d.stars[2]===3
  bloom.visible=d.mood>=5
  if(coach){
   if(d.stars[0]===3&&!charm){
    charm=sunCharm(coach)
    coach.userData.swingCharm=t=>{
     if(charm.pin.visible)charm.doll.rotation.z=.065*Math.sin(t*2.4)+.024*Math.sin(t*4.2)
    }
   }
   if(charm)charm.pin.visible=d.stars[0]===3
   table.visible=d.build>=2;basket.visible=d.build>=3||d.stars[3]===3
   roof.forEach(o=>o.visible=d.build>=3)
   canopy.forEach(o=>o.visible=d.build>=2||d.upgrades.bar>1)
   coach.traverse(o=>{
    if(o.material?.name==='Ocean')o.material.color.set(editions[shell]?.[4]||(d.build?'#326e73':'#738b89'))
    if(o.material?.name==='Shell')o.material.color.set(shell==null&&!d.build?'#c5c9bf':'#faebcb')
   })
  }
 }
}
