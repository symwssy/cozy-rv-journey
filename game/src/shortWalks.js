import './shortWalks.css'
import {learnRecipe} from './recipes.js'

const orchard=[
 ['红苹果','#d64930','#ffac57','冷夜里留住的甜，连果梗闻起来都像蜂蜜。'],
 ['蜜橙','#ec831a','#ffd560','掐破一点橙皮，香味能在手掌上留整整一天。'],
 ['香柠檬','#e9ad20','#fff57a','海风把叶片吹得发白，酸香藏在薄薄一层皮里。'],
 ['油桃','#d64641','#ffc185','背阳的那一面还有点儿黄，桃尖已经红透了。'],
 ['秋梨','#bf9a36','#f3e684','有雀斑的最甜。拿在手里沉甸甸，轻轻一咬就全是汁。']
]
export const fruitColors=orchard.map(a=>a.slice(1,3))
const creek=[
 ['虹鳟','银滩上的斑点连成了一条粉红的细线。'],
 ['麦穗鱼','贴着浅滩游，背鳍很像一粒快要落下的麦子。'],
 ['花鲈','它从入海口游来，背上点着几颗墨色的星星。'],
 ['红鳍鲌','水面花瓣一晃，红尾巴也跟着一晃。'],
 ['溪哥','迎着水游，身上的青纹在树影底下忽明忽暗。']
]
const letters=[
 ['第二次没考上研究生，我买了张硬座票往西坐。今天在桥头看了半小时羊群过坡。最后一只慢了好远，也走到了那边。','雪山下的风很清，祝下一位路过的人睡个好觉。','要是不急，跟最后一只羊一起慢慢走吧。'],
 ['在南方开了三年的小店关门了。刚在这里喝了碗热南瓜粥，风吹过麦田，手心终于暖了。','我也在麦风里站了一会儿。愿你今天吃顿热饭。','刚才有一粒麦子钻进我袖口。把它留给你。'],
 ['分手以后，一个人开到海边。以为会哭一场，结果对着橘色的海发了两个小时呆。什么也没想。','我也想停下来看看海。等潮水退了再出发。','寄给你一小片傍晚，只有风声，没有人催。'],
 ['三十岁，辞了不喜欢的工作，还没敢告诉家里。今天买了一小束雏菊。明天想好好跟爸妈打个电话。','你把第一束花送给了自己，真好。','打完电话去看花吧。花院的门一直开着。'],
 ['一路走过好多地方，在这片绿荫下站定，才发现自己已经很久没叹气了。准备回家啦。','三个月前的我，抱稳纸箱。我们会看到好大的雪山，开着那辆旧车，一路回到家。','写给雨夜里的我。那晚你带走的杯子、耳机和小多肉，我都好好带回来了。']
]

function node(parent,tag,style,text){
 const n=document.createElement(tag)
 n.className=style
 if(text)n.textContent=text
 parent.append(n)
 return n
}

export function fishArt(i){
 const [fin,skin]=[['#ac5041','#f4af65'],['#cd9142','#e8d099'],['#387277','#8ad5c1']][i]
 return `<svg viewBox="0 0 120 58" aria-hidden="true">
 <path d="M34 28L5 9Q12 29 4 48L34 34M37 29Q51 1 67 6L75 19M44 35Q60 53 73 49L62 35Z" fill="${fin}"/>
 <path d="M20 30Q46 23 62 14Q91 5 115 28Q94 51 63 44Q41 34 20 30" fill="${skin}"/>
 <path d="M38 24Q73 0 98 16Q54 18 38 24M55 35Q73 30 89 43Q67 53 55 35" fill="${fin}"/>
 <path d="M31 28Q62 21 90 24M86 20Q77 30 88 39" stroke="#fff5c3" stroke-width="2.4" opacity=".75" fill="none"/>
 <circle cx="98" cy="23" r="5" fill="#243d35"/><circle cx="99" cy="21" r="1.8" fill="white"/>
 ${Array.from({length:7},(_,j)=>`<circle fill="#362d2a" opacity=".48" cx="${45+j*5}" cy="${25+j%3*3}" r="1.6"/>`).join('')}
 </svg>`
}

function fruitArt(ch,i){
 const [,skin,sun]=orchard[ch]
 const path=ch===4?'M62 21C73 26 71 37 86 52C117 90 83 113 58 111C31 112 5 85 33 51C49 38 44 20 62 21Z':
  !ch||ch===3?'M59 31C96 10 117 50 101 82C84 117 70 102 59 105C33 112 24 101 14 70C4 34 42 17 59 31Z':'M57 24C113 18 124 101 64 108C5 114 0 29 57 24Z'
 return `<svg aria-hidden="true" viewBox="0 0 120 120">
 <defs><radialGradient id="sw-fruit-${i}" cx=".27" cy=".29" r=".77"><stop stop-color="${sun}"/><stop offset=".81" stop-color="${skin}"/><stop offset="1" stop-color="${skin}" stop-opacity=".65"/></radialGradient></defs>
 <path d="${path}" fill="#91371e"/><path d="${path}" fill="url(#sw-fruit-${i})"/>
 <path d="M59 31Q58 19 64 4" fill="none" stroke="#744428" stroke-width="6" stroke-linecap="round"/>
 <path d="M63 16Q82 -8 109 17Q80 31 63 16" fill="#568031"/>
 <path d="M66 17L97 13M28 57Q29 42 40 39" fill="none" stroke="#fff7c2" stroke-linecap="round" opacity=".69" stroke-width="4"/>
 ${Array.from({length:13},(_,j)=>`<circle fill="#b44928" opacity=".35" cx="${42+j*27%39}" cy="${48+j*7%44}" r="1.4"/>`).join('')}
 </svg>`
}
function scene(el,kind){
 const frame=node(el,'div','sw-land '+kind)
 const tag=node(el,'div','sw-note')
 tag.setAttribute('aria-live','polite')
 return {frame,tag}
}
export function shortWalks({data:d,region,menu,event,go,audio,capture,home,save},memory,report){
 function bank(){
  const local=[['红尾鱼','甩了一下尾巴，石头底下冒出一串小泡。'],['银鲫','从浮标底下慢慢穿过去，一片银白的肚皮翻了出来。'],creek[d.chapter]]
  menu('水车溪岸','水车一圈一圈转。点一点游过的鱼影，看看它们的花纹。',[
   ['拍下溪边',capture],['去溪桥散步',()=>go(5)]
  ],el=>{
   const {frame,tag}=scene(el,'sw-water')
   frame.innerHTML=`<svg viewBox="0 0 600 270" aria-hidden="true" class="sw-back">
   ${Array.from({length:40},(_,j)=>`<path d="M${j*113%612-25} ${j*89%268}q17 -5 45 0t31 0" fill="none" stroke="#fff4bc" stroke-opacity="${.12+.13*(j%3)}" stroke-width="${j%3+1}"/>`).join('')}
   ${Array.from({length:17},(_,j)=>`<ellipse rx="${21+j%3*11}" ry="${14+j%5*4}" cx="${j*61%632-14}" cy="${j%2?265+j%4:-7+j%6}" fill="${['#86a38b','#57796e','#55796e','#8f9573'][j%4]}"/>`).join('')}
   <path d="M310 142Q301 78 360 -10" fill="none" stroke="#fffced" stroke-width="1.6"/>
   <g class="sw-cork"><ellipse cx="311" cy="163" fill="none" stroke="#f5f7da" stroke-width="3" rx="38" ry="10"/><ellipse cx="311" cy="151" rx="10" ry="18" fill="#fff4d5"/><path d="M301 147C302 127 320 126 321 147Z" fill="#c44e30"/><path d="M311 115V136" stroke="#93442e" stroke-width="4"/></g>
   </svg>`
   function description(i){
    tag.textContent=d.fish.length+' / 3　'+(i==null?'这一小段溪水里有三种鱼。':local[i].join('　'))
   }
   description(d.fish.at(-1))
   for(let i=0;i<3;i++){
    const b=node(frame,'button','sw-fish sw-swim'+i)
    b.innerHTML=fishArt(i);b.type='button'
    const seen=()=>{b.setAttribute('aria-label',d.fish.includes(i)?local[i][0]:'观察鱼影 '+(i+1));b.classList.toggle('sw-spotted',d.fish.includes(i))}
    seen()
    b.onclick=()=>{
     const fish=local[i][0]
     if(!d.fish.includes(i)){
      d.fish.push(i);seen()
      event('在水车旁认出了'+fish)
      if(d.fish.length===3){
       audio.playSfx('chime')
       if(d.chapter===0)event('在水车边画下三种鱼的尾巴，红尾鱼、银鲫和'+local[2][0]+'。银鲫游得最慢。')
      }
      if(d.fish.length===1)report()
     }
     description(i)
    }
   }
  })
 }

 function mailDesk(showReply=false){
  const ch=d.chapter
  const [body,first,second]=letters[ch]
  const reply=ch===2&&d.events.some(t=>/前同事|我在海边/.test(t))?'我在海边，风很大。原来这句话，写出来也没那么难。':first
  const to=ch===4?'三个月前的我':'下一位路过的人'
  const choices=[]
  function write(text){
   if(d.posted)return
   d.posted=text
   event('在'+region().town+'寄给'+to+'的明信片写着「'+text+'」')
   audio.playSfx('clack')
   mailDesk(true)
  }
  if(d.posted)choices.push([showReply?'再读陌生人的信':'看看我留下的明信片',()=>mailDesk(!showReply)])
  else choices.push(['留一句给'+to,()=>menu('寄给'+to,'挑一句喜欢的话，落下今天的邮戳。',[
   [reply,()=>write(reply)],[second,()=>write(second)],['再想一想',()=>mailDesk()]
  ],el=>node(el,'div','sw-letter-options'))])
  choices.push(['去柜台看看',()=>go(9)])
  if(!memory().letterRead){memory().letterRead=true;event('在'+region().town+'的旅人邮箱读到一张陌生人的明信片');report()}
  menu('旅人邮箱',showReply?'明信片已投进信箱，落款处盖着今天的邮戳。':'柜台后有一张小桌，铜片压着一张没有署名的明信片。',choices,el=>{
   const card=node(el,'article','sw-letter')
   const side=node(card,'div','sw-address')
   const photo=node(side,'img','')
   photo.src=import.meta.env.BASE_URL+region().art
   photo.alt=region().name
   node(side,'span','sw-stamp',region().town+'\n旅人邮局')
   const text=node(card,'div','')
   node(text,'b','',showReply?'致　'+to:'致　经过这里的陌生人')
   node(text,'div','sw-lines',showReply?d.posted:body)
   node(text,'div','sw-signed',showReply?'我的第 '+(ch+1)+' 段旅程':'一位过客')
  })
 }

 function harvest(){
  const m=memory(),ch=d.chapter
  const [fruit,,,note]=orchard[ch]
  if(m.orchardVisit!==d.visit){m.orchardVisit=d.visit;m.picked=[]}
  d.orchardFruits??=[]
  menu('果树园 · '+fruit,note,[['回到房车',home],['看看花院',()=>go(2)]],el=>{
   const {frame,tag}=scene(el,'sw-tree')
   frame.innerHTML=`<svg viewBox="0 0 600 270" aria-hidden="true" class="sw-back"><path d="M-11 140 Q183 27 333 75 T615 16M236 58Q297 102 347 157M66 109T91 28M428 86Q512 132 548 138" stroke="#6b4325" stroke-width="23" fill="none" stroke-linecap="round"/>
   ${Array.from({length:58},(_,j)=>{
    const x=j*103%648-25,y=j*47%111+(j%7===3?129:0)
    return `<g transform="translate(${x},${y}) rotate(${j*71%360})"><path fill="${['#4c7738','#9aaf44','#a7be49','#2e7444','#639143'][j%5]}" d="M-45 0Q-6 -41 44 0Q-12 48 -45 0Z"/><path d="M-44 0L27 -2" stroke="#d6de7c" stroke-width="1.8" stroke-opacity=".66"/></g>`
   }).join('')}</svg>`
   const update=()=>tag.textContent=d.harvested?'小篮装满了。下次停靠时，会有新一批果子成熟。':'轻点树上熟透的果子。可以留给邻居，也可以带回车上榨汁。　'+m.picked.length+' / 3'
   update()
   if(d.harvested)return
   const fruitButtons=[]
   for(const [i,x,y] of [[0,7,42],[1,26,22],[2,47,54],[3,63,30],[4,80,51]]){
    if(m.picked.includes(i))continue
    const b=node(frame,'button','sw-fruit')
    b.style.left=x+'%';b.style.top=y+'%'
    b.innerHTML=fruitArt(ch,i)
    b.setAttribute('aria-label','摘下'+fruit+' '+(i+1))
    b.type='button';fruitButtons.push(b)
    b.onclick=()=>{
     if(d.harvested||m.picked.includes(i))return
     d.orchardFruits.push(fruit)
     const learnedJuice=ch===0&&learnRecipe(d,'果汁')
     m.picked.push(i)
     m.pickedBefore=true
     b.disabled=true
     b.classList.add('sw-picked')
     d.harvested=m.picked.length>=3
     if(d.harvested){
      for(const other of fruitButtons)other.disabled=true
      event('摘了三枚'+fruit+'，装进随车的小篮子')
     }else if(m.picked.length===1)event('在果树园摘到'+fruit)
     audio.playSfx(d.harvested?'chime':'clack')
     update()
     if(learnedJuice)tag.textContent='鲜榨果汁已收入菜单。车上有红苹果时，会优先榨苹果汁。　1 / 3'
     if(m.picked.length===1)report()
     else if(m.picked.length===2)save()
    }
   }
  })
 }
 return {bank,mailDesk,harvest}
}
