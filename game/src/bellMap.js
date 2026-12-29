import {areas,parking,exploration,unlocked,zoneOf,zones,fareNote,pantry} from './pasture'
import {icons,regions} from './regions'
import './bellMap.css'

// The labels in the supplied illustration are offset from the ground under them.
// Interpolate nearby anchors so a walk remains continuous between landmarks.
export function mapPosition(x,z){
 const anchors=areas.map(([,a,b,u,v])=>[a,b,u,v])
 anchors[0][2]=324
 let sx=0,sy=0,total=0
 for(const [a,b,u,v] of anchors){
  const weight=1/(1+(x-a)**2+(z-b)**2)**1.5
  sx+=(u+(x-a)*7.4)*weight;sy+=(v+(z-b)*4.15)*weight;total+=weight
 }
 return [Math.max(24,Math.min(1560,sx/total)),Math.max(40,Math.min(955,sy/total))]
}
function add(parent,tag,cls,label,click){
 const el=document.createElement(tag);el.className=cls;el.textContent=label||''
 if(click)el.onclick=click
 parent.append(el);return el
}
let direct=false
export function bellMap(el,{data:d,player,walk,move,stats,focus,ledger}){
 const root=add(el,'section','bc-map')
 const frame=add(root,'div','bc-frame'),paper=add(frame,'div','bc-paper')
 const img=add(paper,'img','bc-art');img.src=import.meta.env.BASE_URL+'bell-creek.png';img.draggable=false
 const point=(cls,x,y,name,fn)=>{
  const node=add(paper,fn?'button':'span',cls,name,fn)
  node.style.left=x/15.86+'%';node.style.top=y/9.92+'%'
  return node
 }
 // Opaque patches stay attached to the paper while panning and zooming.
 const patch=add(paper,'div','bc-ink')
 patch.innerHTML=`<svg viewBox="0 0 1586 992" width="100%" height="100%">
 <path fill="#e6c887" stroke="#924c2e" stroke-width="5" d="M198 803Q189 757 271 758L294 718 351 726 366 765Q429 761 430 824L411 882 235 890Q190 885 198 803Z"/>
 <path fill="#ffedc1" d="M208 810Q198 767 277 765L298 726 344 732 361 772Q420 766 420 824L403 875 238 882Q199 876 208 810Z"/>
 <path d="M237 850L284 775 314 825 340 791 384 850Z" fill="#648780" stroke="#7e5430" stroke-width="4"/>
 <path d="M264 806L284 775 303 806 284 800Z" fill="white"/>
 <text x="310" y="872" fill="#613514" font-weight="bold" font-size="22" text-anchor="middle">湖畔营地</text>
 <path d="M246 561Q277 494 180 450T163 268M815 662Q944 587 1077 599T1421 676M826 729Q846 810 785 849" stroke="#83501f" opacity=".45" stroke-width="3" stroke-dasharray="7 8" fill="none"/>
 </svg>`
 for(const [x,y] of [[368,281],[1430,744]])point('bc-step',x,y,'步')
 if(!unlocked(d))add(paper,'div','bc-cloud')
 else point('bc-label bc-village',725,93,'雾铃村 ↑',()=>walk(13,direct))
 for(const [i,[name,,,x,y]] of areas.entries()){
  const pin=point('bc-label',x,y,name,()=>walk(i,direct))
  pin.title=zones[zoneOf[i]]+' · 设置步行路标'
  pin.classList.toggle('seen',!!d.ranch.visits[zoneOf[i]])
  if(focus===i)pin.classList.add('chosen')
 }
 for(const [i,[,,,x,y]] of parking.entries()){
  const p=point('bc-park',x,y,'P',()=>move(i))
  p.title='泊位 · '+areas[parking[i][0]][0]
  if(i===d.ranch.park){p.classList.add('here');point('bc-rv',x-19,y+43,'房车',()=>walk(14,direct))}
 }
 const [,x,z]=parking[d.ranch.park]
 point('bc-you',...mapPosition(player?.x??x,player?.z??z),'我')
 const {score}=exploration(d)
 point('bc-score',1412,932,'探索度　'+score+'%',stats).style.setProperty('--score',score+'%')
 let scale=1,dx=0,dy=0,drag
 function zoom(k=0){
  scale=Math.min(3,Math.max(1,scale+k))
  if(k===null)scale=1
  const limit=(n,w)=>Math.max(-w*(scale-1)/2,Math.min(n,w*(scale-1)/2))
  dx=limit(dx,frame.clientWidth);dy=limit(dy,frame.clientHeight)
  paper.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')'
 }
 frame.onwheel=e=>{e.preventDefault();zoom(-Math.sign(e.deltaY)*.25)}
 frame.onpointerdown=e=>{
  if(e.target.closest('button'))return
  frame.setPointerCapture(e.pointerId);drag=[e.clientX-dx,e.clientY-dy]
 }
 frame.onpointermove=e=>{if(drag){dx=e.clientX-drag[0];dy=e.clientY-drag[1];zoom()}}
 frame.onpointerup=frame.onpointercancel=()=>drag=null
 const tools=add(frame,'div','bc-tools')
 for(const [name,k] of [['−',-.5],['回正',null],['＋',.5]])add(tools,'button','',name,()=>zoom(k))
 const mode=add(tools,'button','','',()=>{direct=!direct;showMode()})
 function showMode(){
  mode.textContent=direct?'点地标 · 直接到达':'点地标 · 沿路步行'
  mode.setAttribute('aria-pressed',String(direct))
 }
 showMode()
 const notes=add(root,'div','bc-notes')
 add(notes,'button','bc-ledger',fareNote(d),ledger)
 add(notes,'span','',pantry(d))
 add(notes,'button','',icons.map((icon,i)=>icon+(d.found[i]?regions[0].items[i]:'？')).join(' '),stats)
}
