import {points,regions} from './regions.js'
import './walkingMap.css'

// North is -Z. Keep the diagram aligned with the metre coordinates used by the town.
// The illustrated buildings project a little above their footprints.
const W=840,H=584
const xy=(x,z)=>[420+14.4*x,280+13.6*z]
const palette=[
 ['#d6e3ad','#c27143','#528777','#8aa752','#ffe289'],
 ['#f0dda4','#c46b39','#b57c3d','#9baf59','#ffe097'],
 ['#dce8c2','#598aaa','#4a7a8c','#75a184','#f7aa77'],
 ['#e4e5bb','#c1887c','#976091','#839d6b','#f595a6'],
 ['#c9dba8','#466e53','#896548','#658f4a','#f1d576'],
 ['#dadfb8','#6a7877','#a65c44','#91a765','#ffc496']
]
const pinOffset=[[-48,5],[42,-9],[42,-13],[-48,12],[-47,-3],[-59,-35],[-52,-13],[76,20],[7,58],[56,-11],[-72,-41],null,null,[-48,-10],[0,-48],[43,13],[44,10],[44,10]]
const compact=['长椅','工具棚','花院','站棚','手作摊','溪桥','橘猫','房车','留言簿','杂货铺','家门','邮差','老人','水车','寄信桌','果园','工匠','牧栏']
function el(parent,tag,cls,value){
 const node=document.createElement(tag)
 if(cls)node.className=cls
 if(value!=null)node.textContent=value
 parent.append(node)
 return node
}
function villageArt(c,ending,showCat,artisan){
 const [grass,roof,awning,green,flower]=palette[ending?5:c]||palette[0]
 const use=(name,x,y,s=1,angle=0)=>`<use href="#wm-${name}" transform="translate(${x} ${y}) rotate(${angle}) scale(${s})"/>`
 const range=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
 const windowAt=(x,y)=>`<g transform="translate(${x} ${y})">
 <rect x="-8" y="-10" width="16" height="19" rx="1.8" fill="#f9ce76" stroke="#72452f" stroke-width="2.8"/>
 <path d="M0 -10V9M-7 -2H8" stroke="#955b3a" stroke-width="1.8"/>
 <path d="M-10 9H10" stroke="#6f4d33" stroke-width="3"/></g>`
 const path=(d,w)=>`<path d="${d}" stroke="#baa87d" stroke-width="${w+4}" opacity=".53"/><path d="${d}" stroke="#f6e7bd" stroke-width="${w}"/>`
 const row=(x,z,leg=0)=>`<g transform="translate(${x} ${z})">
  <path d="M0 3H28M0 9H28" stroke="#93623b" stroke-width="2.4"/>
  <path d="M0 0V13M28 0V13" stroke="#7d5435" stroke-width="4"/></g>`
 const woods=[
 [15,93,1.4],[51,65,.78],[76,120,1.12],[109,79,.91],[147,99,.83],
 [184,31,.82],[45,313,.72],[65,346,.86],[122,348,1.22],[32,378,.91],
 [248,74,.86],[246,145,.7],[226,166,1.24],[226,342,.63],[235,391,.95],[133,543,1.16],[173,568,.8],
 [377,69,1.07],[390,125,.71],[421,75,1.45],[419,99,.77],[375,202,.91],
 [398,372,1.32],[454,239,.98],[492,45,.79],[563,97,1.16],[580,71,.82],
 [589,424,1.27],[701,190,1.22],[755,159,.79],[782,131,1.32],[756,97,.88],[822,89,1.19],
 [788,300,1.12],[809,333,.78],[717,470,1.42],[786,481,1.12],[823,453,1.26],[627,524,.95]
 ]
 // Repeated forms are defined once. The small overlays retain their ink outlines at any zoom.
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" aria-hidden="true" class="wm-picture">
 <defs>
 <pattern id="wm-tile" width="9" height="6" patternUnits="userSpaceOnUse"><path d="M0 0V5Q4 7 9 5V0" fill="none" stroke="#754636" stroke-opacity=".49" stroke-width=".86"/></pattern>
 <pattern id="wm-river" width="28" height="45" patternUnits="userSpaceOnUse"><path d="M3 0q4 4 0 11t-1 12M14 19v6m4 9q-2 5 1 8" fill="none" stroke="#d7fff0" stroke-opacity=".72" stroke-width="1.5" stroke-linecap="round"/></pattern>
 <pattern id="wm-paper" width="101" height="93" patternUnits="userSpaceOnUse">
 <path d="M14 12l-3 -5m3 5l3 -8M75 33l-2 -6m2 6l4 -4M45 62l2 -7m-2 7l-4 -4" stroke="#6a8042" stroke-width="1.5" opacity=".3" stroke-linecap="round"/>
 <g fill="#fcf1be" opacity=".55"><circle cx="37" cy="28" r="2.5"/><circle cx="42" cy="25" r="1"/><circle cx="92" cy="78" r="2"/></g></pattern>
 <linearGradient id="wm-hill" x2="0" y2="1"><stop stop-color="#7b9e6d"/><stop offset="1" stop-color="#bed28c"/></linearGradient>
 <linearGradient id="wm-trees" x2=".28" y2="1"><stop stop-color="#cad965"/><stop offset=".51" stop-color="${green}"/><stop offset="1" stop-color="#4d8050"/></linearGradient>
 <g id="wm-tree">
  <ellipse cy="0" rx="23" ry="7.5" fill="#657634" opacity=".28"/>
  <path d="M-5 1L-1 -22L-13 -39L2 -29L16 -43L4 -23L5 1Z" fill="#885b38"/>
  <path d="M-8 -12Q-24 -10 -22 -23Q-32 -37 -16 -44Q-12 -61 2 -55Q18 -59 19 -44Q31 -40 25 -28Q27 -14 13 -15Q8 -4 -8 -12Z" stroke="#61854d" stroke-width="1.5" fill="url(#wm-trees)"/>
  <path d="M-17 -40q4 -5 9 -2q-1 -10 9 -8M-13 -25l5 -3M5 -35l5 -3" fill="none" stroke="#e3ed93" stroke-linecap="round" stroke-width="3.2" opacity=".7"/>
 </g>
 <g id="wm-daisy"><circle r="4.6" fill="${flower}" stroke="#c9934e" stroke-width=".7"/><circle r="1.7" fill="#a47433"/><path d="M7 5l3 -6m-1 7l6 -4" stroke="#6b8b44" stroke-width="2" stroke-linecap="round"/></g>
 <g id="wm-house">
  <ellipse cx="4" cy="-1" rx="56" ry="10" fill="#646732" opacity=".25"/>
  <path d="M-44 -39H44V0H-44Z" fill="#fbddae" stroke="#704735" stroke-width="2.5"/>
  <path d="M-40 -39V-1M40 -39V-1M-42 -31H42" stroke="#ab6335" stroke-width="3"/>
  <path d="M-43 0H43" stroke="#a18562" stroke-width="6"/>
  <path d="M-10 2V-20Q0 -33 10 -20V2" fill="${awning}" stroke="#714a35" stroke-width="2.5"/>
  ${windowAt(-26,-17)}${windowAt(26,-17)}
  <path d="M22 -51V-75H32V-49" fill="#a27d5b" stroke="#755239" stroke-width="2"/>
  <path d="M20 -76H35" stroke="#815840" stroke-width="4"/>
  <path d="M-33 -64H33L52 -35H-52Z" fill="${roof}" stroke="#81513a" stroke-width="3"/>
  <path d="M-33 -64H33L52 -35H-52Z" fill="url(#wm-tile)"/>
  <path d="M-33 -64H33" stroke="#ffca77" stroke-width="2"/>
  <path d="M-14 -35V-47L0 -60L14 -47V-35Z" fill="#fbdfb9" stroke="#795235" stroke-width="2"/>
  <path d="M-18 -45L0 -62L18 -45" fill="none" stroke="#714430" stroke-width="4"/>
  <path d="M-6 -37V-48H6V-37Z" fill="#7fa4a0" stroke="#785239" stroke-width="2"/>
 </g>
 <g id="wm-wheel">
  <circle r="27" fill="#976037" stroke="#643e29" stroke-width="3"/>
  <circle r="21" fill="#85ac99" stroke="#e9b676" stroke-width="2"/>
  ${range(10,i=>`<path d="M0 -3V-22" stroke="#8c5934" stroke-width="3.3" transform="rotate(${i*36})"/>`)}
  <circle r="5" fill="#e8a252" stroke="#694832" stroke-width="2"/>
 </g>
 <g id="wm-person">
  <ellipse cy="1" rx="10" ry="3.3" fill="#675a28" opacity=".28"/>
  <path d="M-6 0L-4 -15H5L7 0Z" fill="currentColor" stroke="#5b4438" stroke-width="1.8"/>
  <circle cy="-20" r="7.4" fill="#ffd89c" stroke="#664938" stroke-width="1.7"/>
  <path d="M-9 -22Q-8 -34 0 -30Q10 -31 8 -17L2 -23L-5 -20L-7 -16Z" fill="#543923"/>
  <path d="M-9 -9L-6 -12M9 -9L6 -12" stroke="#bd896c" stroke-width="4" stroke-linecap="round"/>
 </g>
 </defs>
 <rect width="840" height="584" fill="${grass}"/>
 <path d="M0 86Q50 18 119 50Q177 -5 262 32Q354 1 452 43Q602 -40 689 23Q773 -2 840 20V0H0Z" fill="#acc9b5"/>
 <path d="M0 88Q57 24 169 65Q280 22 413 66Q451 38 531 51Q625 15 740 48Q802 11 840 30V0H0Z" fill="#628c72" opacity=".33"/>
 <path d="M0 119Q107 8 258 65L306 41Q405 20 464 73Q530 8 665 49Q813 48 840 72V157Q775 87 699 121Q584 63 480 101Q375 66 298 94Q178 42 0 157Z" fill="url(#wm-hill)" opacity=".7"/>
 <path d="M0 233Q113 166 236 246L239 429Q143 360 0 431ZM354 31Q480 124 432 329Q374 397 344 481Z" fill="#80a968" opacity=".27"/>
 <path d="M840 162Q759 202 745 339Q834 349 840 437ZM809 579Q764 488 654 460Q747 479 817 428L839 575Z" fill="#97b55f" opacity=".5"/>
 <rect width="840" height="584" fill="url(#wm-paper)"/>
 <g stroke-linecap="round" stroke-linejoin="round" fill="none">
 ${path('M-14 537Q199 528 411 544T858 536',47)}
 ${path('M420 526C410 432 418 413 500 373Q540 355 629 356T680 261C669 136 620 127 545 128Q490 126 401 173Q297 175 150 178Q71 177 1 209',42)}
 ${path('M413 449Q371 422 361 377T361 259Q369 201 354 158L374 1',21)}
 ${path('M467 382L369 327M488 405L520 458M197 169Q234 254 199 338Q179 390 212 453L228 531',20)}
 <path d="M245 -22C348 74 251 132 291 244Q317 299 281 370T286 615" stroke="#93a964" stroke-width="86"/>
 <path d="M245 -22C348 74 251 132 291 244Q317 299 281 370T286 615" stroke="#f5e0a4" stroke-width="74"/>
 <path d="M245 -22C348 74 251 132 291 244Q317 299 281 370T286 615" stroke="#71babb" stroke-width="63"/>
 <path d="M245 -22C348 74 251 132 291 244Q317 299 281 370T286 615" stroke="url(#wm-river)" stroke-width="55"/>
 <path d="M-12 533Q195 525 404 544T862 536" stroke="#ccae75" stroke-width="2.7" stroke-dasharray="14 12"/>
 </g>
 ${woods.map(a=>use('tree',...a)).join('')}
 ${range(76,i=>use('daisy',18+(i*151)%809,60+(i*79)%461,.55+(i%4)*.095,i*64%180))}
 ${range(8,i=>row(562+i*28,425))}${range(5,i=>row(38+i*28,333))}
 ${use('house',133,437,1.07,-5)}${use('house',717,387,1.08,4)}
 ${use('house',169,276,1.3)}${use('wheel',246,266)}
 <g transform="translate(291 171)">
 <rect x="-58" y="-21" width="116" height="42" rx="4" fill="#c5915a" stroke="#6c4b2e" stroke-width="3"/>
 ${range(13,i=>`<path d="M${i*8-48} -19v38" stroke="#805636" stroke-width="1.3"/>`)}
 <path d="M-57 -16Q0 -25 57 -16 M-57 18Q0 10 57 18" stroke="#815636" stroke-width="5" fill="none"/>
 </g>
 ${use('house',496,109,.98)}
 <g transform="translate(492 124)">
 <rect x="-41" y="-18" width="82" height="26" fill="#815738" stroke="#684127" stroke-width="2"/>
 <path d="M-44 -29H45L42 -13H-45Z" fill="${roof}" stroke="#764932" stroke-width="2.2"/>
 ${range(4,i=>`<rect x="${i*17-37}" y="-8" width="16" height="15" fill="#d39452" stroke="#70451f" stroke-width="2"/>`)}
 ${use('wheel',27,-1,.46)}
 </g>
 ${use('house',541,287,1.52)}
 <g transform="translate(541 286)">
 <path d="M-61 0H61V27H-61Z" fill="#f6dfb2" stroke="#8b593d" stroke-width="2"/>
 <rect x="-11" width="22" height="27" rx="2" fill="#775037"/>
 ${range(2,i=>`<g transform="translate(${i?16:-65} -5)">
 <rect x="3" width="45" height="35" fill="#72452c"/>
 ${range(6,j=>`<rect x="${8*j}" y="-2" rx="3" width="8" height="13" fill="${j%2?'#fff5cd':awning}"/>`)}
 <rect x="1" y="27" width="47" height="10" rx="2" fill="#b47648" stroke="#683e23"/>
 </g>`)}
 </g>
 <g opacity="${ending?0:1}" color="#547450">${use('person',505,333,1.08)}</g>
 <g opacity="${ending?0:1}" color="#465b79">${use('person',582,333,1.08)}</g>
 <g transform="translate(655 229)">
 <path d="M-33 -9H29V10H-33Z" fill="#c38953" stroke="#86603b" stroke-width="2"/>
 ${range(9,i=>use('daisy',i*7-28,-9-6*(i%2),1.17,i*38))}
 </g>
 <g transform="translate(400 393)">
 <rect x="-19" y="-8" width="38" height="18" rx="2" fill="#c7884d" stroke="#774429" stroke-width="2"/>
 <path stroke="#89542a" stroke-width="2.1" d="M-19 -1H19M-19 4H19M-15 10v4M15 10v4"/>
 </g>
 <g transform="translate(672 421)">
 ${range(3,i=>`<g transform="translate(${i*29-33} ${i%2?-8:2})">
 <path d="M0 3v-24" stroke="#865633" stroke-width="6"/>
 <circle cy="-21" r="19" fill="${i%2?'#63864b':'#89a255'}" stroke="#596d39" stroke-width="2"/>
 ${range(5,j=>`<circle cx="${12*Math.cos(j*2.4)}" cy="${-20+11*Math.sin(j*2.4)}" r="4" fill="${c===0?'#d23e2a':'#f6a136'}" stroke="#923e20"/>`)}
 </g>`)}
 <path d="M-23 0H13V15H-23Z" fill="#c08a4d" stroke="#865633" stroke-width="2"/>
 </g>
 ${c===0&&!ending?`<g transform="translate(520 408)" stroke="#96623a" stroke-width="2.5">
 <path d="M-32 4V-26H45V4Z" fill="#a9b765"/>
 <path d="M-32 -21H45M-32 -10H45M-14 -27V5M27 -27V5"/>
 <ellipse cx="-13" cy="-7" rx="16" ry="11" fill="#fff3d7"/>
 <circle cx="-23" cy="-10" r="8" fill="#b47e50"/><circle cx="-26" cy="-12" r="1" stroke="#41352b"/>
 </g>`:''}
 ${artisan?'<path d="M459 466v13m-11-14h22v-16h-22Z" fill="#457766" stroke="#754831" stroke-width="3"/>':''}
 <g transform="translate(353 455)">
 <path d="M-25 -17H25V4H-25Z" stroke="#80502b" stroke-width="2" fill="#ba814a"/>
 <path d="M-29 -17L-20 -30H20L29 -17Z" fill="${roof}" stroke="#724f35" stroke-width="2"/>
 <g opacity="${showCat?1:0}"><path d="M-11 -14L-10 1Q0 9 10 1L11 -14L4 -8H-4Z" fill="#ffc15b" stroke="#93562d" stroke-width="1.7"/>
 <circle cx="-4" cy="-1" r="1"/><circle cx="4" cy="-1" r="1"/></g>
 </g>
 <g transform="translate(352 497)">
 <path d="M-29 0V-39H29V0" fill="none" stroke="#905630" stroke-width="6"/>
 <path d="M-38 -36L-25 -54H25L38 -36Z" fill="${roof}" stroke="#884a2a" stroke-width="2"/>
 ${range(2,i=>`<g transform="translate(${i?11:-11} 1)"><rect x="-6" y="-21" width="12" height="21" rx="3" fill="#bb4a32" stroke="#81351d"/><rect x="-4" y="-17" width="8" height="5" fill="#fff6dc"/><circle cy="-26" r="5.3" fill="#ffeacf" stroke="#ad5a38" stroke-width="2"/></g>`)}
 </g>
 <g transform="translate(421 543)">
 <ellipse rx="75" ry="8" fill="#694929" opacity=".22"/>
 <path d="M-66 -2V-37Q-66 -47 -54 -47H36Q46 -47 52 -34L67 -18V-4Z" fill="#fff3d3" stroke="#664836" stroke-width="3"/>
 <path d="M-66 -17H66V-3H-66Z" fill="#45877c"/>
 <path d="M-54 -36H-3V-20H-54ZM33 -36H44L56 -20H33Z" fill="#7da4a0" stroke="#75624b" stroke-width="2"/>
 <path d="M-25 -36V-20" stroke="#efe5c7" stroke-width="2"/>
 <rect x="7" y="-35" width="16" height="29" rx="3" fill="#527977" stroke="#eedeb3" stroke-width="2"/>
 ${range(2,i=>`<circle cx="${i?42:-43}" cy="-2" r="10" fill="#594b3a"/><circle cx="${i?42:-43}" cy="-2" r="5" fill="#e2c78b"/>`)}
 </g>
 <g transform="translate(762 71)">
 <circle r="31" stroke="#6d815d" fill="#fff6d9" fill-opacity=".82" stroke-width="1.6"/>
 <path d="M0 -29L-8 7L0 3L8 7Z" fill="#ae4f36"/><path d="M0 25L-7 6L0 3L7 6Z" fill="#396857"/>
 <text x="0" y="-36" text-anchor="middle" font-size="17" font-weight="bold" fill="#385341">北</text>
 </g>
 </svg>`
}


/** Draw an interactive directory. Destination clicks use the game's normal approach routine. */
export function walkingMap(host,{data,player,near,focus,go,name,visible}){
 const c=data.chapter??0,region=regions[c]||regions[0]
 const root=el(host,'div','wm-area')
 const art=el(root,'div','wm-town')
 art.innerHTML=villageArt(c,data.ending,visible(6),visible(16))
 const info=el(root,'nav','wm-index')
 info.setAttribute('aria-label','步行地点')
 const head=el(info,'div','wm-head')
 el(head,'b','','沿途去处')
 const current=player||{x:0,z:16}
 const position=xy(current.x,current.z)
 const targets=points.map((_,i)=>i).filter(i=>i!==11&&i!==12&&visible(i))
 const ready=i=>i<6&&data.pool?.includes(i)&&!data.taken?.includes(i)
 const total=targets.filter(ready).length
 const currentName=near>=0&&visible(near)?name(near):null
 el(head,'span','',currentName?'在'+currentName+'附近':data.ending?'故乡':'第 '+(data.station||1)+' 站')
 const dots=el(art,'div','wm-dots')
 const directory=el(info,'div','wm-places')
 const buttons=[]
 function highlight(i){
  for(const p of buttons){
   p.pin.classList.toggle('wm-hover',p.i===i)
   p.row.classList.toggle('wm-hover',p.i===i)
  }
 }
 function act(node,i,title){
  node.type='button'
  node.setAttribute('aria-label',title+(ready(i)?'，本次线索':'')+(near===i?'，当前位置':''))
  node.title=title
  node.onclick=()=>go(i)
  node.onpointerenter=node.onfocus=()=>highlight(i)
  node.onpointerleave=node.onblur=()=>highlight(-1)
 }
 for(const [order,i] of targets.entries()){
  const [x,z]=points[i],[cx,cy]=xy(x,z),[sx,sy]=pinOffset[i]
  const title=name(i),num=String(order+1).padStart(2,'0')
  const cls=(near===i?' wm-near':'')+(focus===i?' wm-focus':'')+(ready(i)?' wm-clue':'')
  const pin=el(dots,'button','wm-pin'+cls)
  pin.style.left=(cx+sx)*100/W+'%';pin.style.top=(cy+sy)*100/H+'%'
  const line=el(pin,'i','wm-line')
  line.style.width=Math.hypot(sx,sy)*100/W+'cqw'
  line.style.transform='rotate('+Math.atan2(-sy,-sx)+'rad)'
  const small=el(pin,'span','wm-name',i===4?region.host:i===9?region.clerk:compact[i])
  if([0,3,4,5,10].includes(i))small.classList.add('wm-before')
  el(pin,'b','wm-num',num)
  const row=el(directory,'button','wm-place'+cls)
  el(row,'b','wm-num',num)
  el(row,'span','wm-label',title)
  const meters=Math.round(Math.hypot(x-current.x,z-current.z))
  el(row,'span','wm-meters',near===i?'附近':focus===i?'目标':meters+' m')
  if(near===i)row.setAttribute('aria-current','location')
  act(row,i,title);act(pin,i,title)
  buttons.push({i,pin,row})
 }
 const here=el(dots,'div','wm-here')
 here.style.left=position[0]*100/W+'%';here.style.top=position[1]*100/H+'%'
 here.setAttribute('aria-label','你的位置')
 const key=el(info,'div','wm-key')
 el(key,'span','wm-current-key','我的位置')
 if(!data.ending)el(key,'span','wm-find-key',total?'本次线索 '+total+' 处':'本次已找齐')
 if(focus>=0&&targets.includes(focus))el(key,'span','wm-goal-key','已标出')
}
