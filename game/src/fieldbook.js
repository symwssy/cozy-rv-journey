import {regions,icons} from './regions.js'
import {chapters} from './progress.js'
import './fieldbook.css'

const voices=[
 ['石头上那道乳白的纹路，和远处的雪线一样弯。','铜皮磨得发亮。轻轻一碰，整个山坡都在响。','花茎弯了腰，花面还在迎着光。','先是零散的两声，接着羊群一齐下了坡。','一根线从另一根线底下穿过，交叉处刚好藏住了结。','最先亮的是雪顶。太阳出来以后，草地才慢慢有了颜色。'],
 ['同一根细秆上，两穗麦子往不同的方向垂。','掌心多了点分量，底下刻着一个歪歪的“壹”字。','一小点蓝，藏在一整片金色里面。','风从田埂走到耳边，要经过那么多穗麦子。','煮粥的火要小。这行字旁边，蹭了一小块南瓜黄。','低处的麦穗一伏一起，浪头一直涌到地平线。'],
 ['边角被海水磨圆了。对着太阳看，是浅浅的一汪蓝。','翻到背面，有两道针线留下的细痕。','像一小团海雾，走近了才看清每一瓣花。','风铃陪着涨潮的声音，时远时近。','阿海在纸角画了一条小船，船头朝着家的方向。','那道橘色薄得像纸，转眼就被海收走了。'],
 ['花瓣有一点卷边，脉络一直伸到最浅的地方。','木头的字迹快磨平了，还能认出一个“春”字。','淡黄的花心，白花瓣一圈圈地挨在一起。','靠近花田才听得见，退两步就又安静了。','三种颜色挨在一起，连那块没涂满的小角落都好看。','一条粉，一条白，再往远处，是很淡的紫。'],
 ['小帽子没掉。滚到手心里，刚好卡在指头中间。','松鳞一层压一层，缝里还留着树脂的气味。','小铃铛一串串垂着。风吹过来，只有叶子在响。','溪水碰到石头上，碎成一片很小的声音。','拓印的年轮里，有一道细小的歪弯。树也没急着长直。','光从树叶之间漏下来，照着回家的那段路。']
]
const accent=['#bd724a','#b9802d','#458581','#bb687c','#657740']
const stroke=c=>'stroke="'+c+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
const draw=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const path=(d,c='none',s='#714732')=>'<path d="'+d+'" fill="'+c+'" '+stroke(s)+'/>'
const oval=(x,y,w,h,c,r=0)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" transform="rotate('+r+' '+x+' '+y+')" fill="'+c+'"/>'
function blossom(c,x,y,size,petals=8){
 return '<g transform="translate('+x+' '+y+') scale('+size+')">'+draw(petals,i=>'<g transform="rotate('+i*360/petals+')">'+oval(0,-12,5,11,c)+oval(0,-8,1,7,'#cc795a66')+'</g>')+oval(0,0,6,6,'#efab3e')+'</g>'
}
function sketch(n,i){
 const tone=accent[n],gold='#edbd54',linen='#fff5d4'
 if(i===0)return [
  path('M17 56Q20 19 57 29Q78 34 83 62Q79 76 34 75Q12 73 17 56Z','#7c9086')+path('M20 55Q42 51 56 30L62 33Q47 56 17 61Z',linen,'#f6edce')+oval(63,50,9,4,'#b0b6a1',-24),
  draw(2,k=>'<g transform="rotate('+(k?19:-14)+' 52 85)">'+path('M52 83L51 16','none','#b08335')+draw(10,j=>oval(51+(-1)**j*6,20+j*4,4,8,j%2?gold:'#d3973e',(-1)**j*40))+'</g>'),
  path('M19 37Q25 18 48 23L79 51Q86 68 67 74L37 77Q16 74 19 37Z','#66bab2','#31676a')+path('M28 39L47 29L70 52L49 56L32 69Z','#99d1c2','#d7f3d9')+oval(45,40,6,3,linen,-22),
  blossom('#de8992',39,47,1.13,5)+oval(62,67,11,17,'#be515d',48)+oval(69,30,9,16,'#f4b8a7',21),
  path('M47 36Q45 21 57 15')+path('M29 39Q26 69 49 81Q73 73 72 38Z','#ba723b')+path('M25 44Q30 18 57 26Q77 29 75 45Z','#855136')+oval(40,58,4,11,'#ebae5c',-18)+oval(66,20,14,5,'#648355',-23)
 ][n]
 if(i===1)return [
  oval(49,27,12,13,'#78472b')+oval(49,26,7,8,linen)+oval(50,72,8,9,'#8c4929')+path('M19 66Q30 63 32 41Q36 24 51 28Q67 26 69 48Q72 64 81 66L79 72H19Z','#e6a23d')+path('M40 39L34 57M24 65H75','none',linen),
  path('M49 41Q36 16 53 14Q73 15 53 32L53 48','none','#6f6956')+path('M33 40Q45 30 65 39L79 73Q54 84 20 73Z','#596463')+path('M36 47L30 67M26 72Q51 79 72 70','none','#dbc290'),
  path('M39 75C26 64 3 44 23 30Q49 9 77 31Q93 44 60 75Z','#f2c99c')+draw(5,k=>path('M49 70L'+(25+12*k)+' '+(25+2*(k-2)**2),'none','#c68758'))+oval(44,60,3,3,'#704832')+oval(54,60,3,3,'#704832'),
  path('M20 40L32 18L72 41L62 60L51 54L36 84L28 81L44 50Z','#d09a65')+path('M32 30L56 44M33 37L47 45','none','#805339')+blossom('#ffe9cd',64,30,.62),
  oval(50,50,23,33,'#895433')+draw(6,j=>draw(j<2||j>3?3:4,k=>oval(50+(k-(j<2||j>3?1:1.5))*12,25+j*10,6,9,k%2?'#be8154':'#a76540',12*(k-1))))+path('M49 18L46 10')
 ][n]
 if(i===2)return path('M44 84Q44 48 55 25','none','#53743e')+oval(35,63,7,19,'#749257',-42)+oval(57,69,6,18,'#95a859',40)+(
  n===4?draw(4,j=>path('M48 '+(21+j*10)+'q15 -5 21 7l-13 2q2 -5 -8 -9','#fffef2','#b7b791')):
  n===2?draw(6,j=>blossom(j%2?'#649dc0':'#abd0df',53+16*Math.cos(j),33+15*Math.sin(j),.57,4)):blossom(regions[n].flower,54,33,1.18,n===1?13:9))
 if(i===3)return path('M14 25H86V73H14Z','#4d5348')+path('M19 30H81V62H19Z',tone)+path('M29 73L35 64H68L73 73Z','#ad8257')+path('M29 38H71','none',linen)+draw(2,k=>oval(33+34*k,50,9,9,linen)+oval(33+34*k,50,5,5,'#414844'))
 if(i===4)return path('M17 26L76 17L84 73L26 82Z',linen)+path('M26 33L70 26M44 70L72 65','none',tone)+[
  draw(5,j=>path('M29 '+(42+j*5)+'l9 -5l9 2l9 -5l9 2l8 -5','none',j%2?tone:'#557b62')),
  path('M32 48Q45 81 70 42Z','#d6a052')+oval(51,44,18,5,'#e8d6ac',-9),
  path('M28 54Q38 45 47 51Q56 56 64 46L73 46','none','#408b97')+oval(48,40,6,6,gold),
  draw(3,k=>oval(35+15*k,52-k*2,6,12,[gold,tone,'#738562'][k],2)),
  draw(5,k=>'<ellipse cx="49" cy="49" rx="'+(3+4*k)+'" ry="'+(3+3*k)+'" fill="none" '+stroke(tone)+'/>')
 ][n]
 return path('M12 19H88V80H12Z',linen)+path('M18 25H82V68H18Z','#91bdcb','#f7edcc')+oval(61,39,10,10,gold)+path('M18 57L36 34L52 50L65 42L82 53V68H18Z',tone,tone)+path('M18 62Q48 51 82 60','none',linen)
}
export function sticker(n,i){
 return '<svg aria-hidden="true" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">'+oval(50,81,31,4,'#91643122')+sketch(n,i)+'</svg>'
}
const categories=['拾取','寻物','花种','声音','留物','旅拍']
export function fieldbook({data:d,menu},open,book){
 return function show(n=d.chapter){
  const a=chapters(d,n),r=regions[n],found=a?.found||{}
  const compact=d.chapter===0&&!d.returnTrip
  const count=Object.keys(found).length
  const total=regions.reduce((sum,_,j)=>sum+Object.keys(chapters(d,j)?.found||{}).length,0)
  const perk=a?.silk?['袖珍织锦','麦穗信笺','瓶中信','蝶翼压花','两次旅程的叠影明信片'][n]:count===6?'已集齐本地六件风物':'问问'+r.clerk+'，也许能找到线索。'
  menu('归乡百物志',r.town+'　'+count+' / 6　·　'+perk,[...(compact?[]:[['上一章',()=>show((n+4)%5)],['下一章',()=>show((n+1)%5)]]),['翻阅手账',()=>book(n)]],dialog=>{
   const deck=document.createElement('div');deck.className='fg-deck';dialog.append(deck)
   r.items.forEach((name,i)=>{
    const card=fieldCard(deck,n,i,found[i])
    if(found[i])card.onclick=()=>open(i,n)
   })
   if(compact)return
   const bottom=document.createElement('div');bottom.className='fg-total';bottom.textContent='沿途收藏　'+total+' / 30';dialog.append(bottom)
   const track=document.createElement('progress');track.max=30;track.value=total;track.setAttribute('aria-label','总收集进度');bottom.prepend(track)
  })
 }
}
export function fieldCard(deck,n,i,found){
 const card=document.createElement('button')
 card.type='button';deck.append(card)
 card.className=found?'fg-card lit':'fg-card locked'
 card.disabled=!found
 card.setAttribute('aria-label',found?regions[n].items[i]:categories[i]+' · 未发现')
 card.innerHTML=found?sticker(n,i)+'<span>'+regions[n].items[i]+'</span>':'<strong>?</strong><span aria-hidden="true">'+icons[i]+'</span>'
 return card
}
export function inscription(el,n,i){
 const frame=document.createElement('div');frame.className='fg-sketch'
 frame.innerHTML=sticker(n,i)
 const verse=document.createElement('p');verse.textContent=voices[n][i]
 frame.append(verse);el.append(frame)
}