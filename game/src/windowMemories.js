import {regions} from './regions'
import {hot} from './recipes'
import {hydrated} from './progress'
import {inscription} from './fieldbook'

// Personal items have their own camera views. Garden flowers, recipes and
// recorded tapes keep their usual progress independent of the keepsakes.
export function windowMemories({data:d,state:s,audio,posture,menu,event,toast},dialog,care,brew,setSound){
 function inspect(mode,title,text,choices,content){
  posture(mode,true)
  menu(title,text,[...choices,['再看看窗边',care]],el=>{
   el.dataset.keepsake=mode
   el.querySelector('small').textContent='窗边　 /　 从工位带来的东西'
   content?.(el)
  })
 }
 function succulent(){
  if(s.watering)return
  const metZhou=(d.chapter===1?d:d.archives[1])?.storyBeat===3
  const metMisheng=(d.chapter===3?d:d.archives[3])?.storyBeat===3
  const text=hydrated(d)?[
   '叶尖发黄，盆土干得裂开了。',
   '水渗下去了。那片原来贴在盆沿的叶子，也朝着窗外了。',
   metZhou?'周伯说多肉怕闷，我特地留了一条窗缝。':'窗边透气，叶片比刚上车时挺些了。',
   '叶心的绿色比前几天浓了，冒出两片小芽。',
   metMisheng?'弥生分给我的那勺新土里，长出了圆滚滚的嫩芽。':'窗台上多了一颗圆滚滚的新芽。',
   '花剑顶上开了一朵暖黄的小花。原来格子间里根本没有太阳。'
  ][d.mood]:'叶尖黄了，土里裂开几道小缝。上次给它浇水是什么时候？'
  const action=hydrated(d)?['轻轻碰一碰',()=>{
   s.leafTouch=1.3
   toast('叶尖凉丝丝的，在指腹上轻轻晃了一下。')
  }]:['浇一点清水',()=>{
   if(hydrated(d))return
   d.succulentWatered=true
   s.watering=3.6
   event('在雪山下的车窗边，给从工位带来的小多肉浇了清水')
  }]
  if(hydrated(d))event(text)
  inspect('plant','窗台上的老朋友',text,[action])
 }
 function mug(){
  const text=d.mugMemory?'以前总拿它装速溶，熬过一个又一个晚上。现在捧着自己慢慢冲出来的'+(d.mugDrink||'热饮')+'，手心里这么暖。':'杯底的那圈茶渍，刷了好多次都还在。后来加班，常常撕开一包速溶，连水凉了都没察觉。'
  const choices=[[d.mugMemory?'去吧台续一杯':'去吧台泡一杯热饮',brew]]
  if(hot(d.mugDrink))choices.unshift(['抿一口热饮',()=>{
   s.sip=1.9
   audio.playSfx('clack')
   toast('抿了一小口，热气扑到鼻尖上。')
  }])
  inspect('mug','旧粗陶马克杯',text,choices)
 }
 let wearing=false,temporary=false
 function release(){
  temporary=false
  audio.setHeadphones(wearing)
 }
 function takeOff(){
  wearing=false
  audio.stopRecording()
  release()
 }
 dialog.addEventListener('close',()=>{
  if(temporary&&(!dialog.open||dialog.dataset.keepsake!=='phones'))release()
 })
 function listen(){
  const tapes=regions.flatMap((r,i)=>(i===d.chapter?d:d.archives[i])?.found[3]?[[i,r.items[3]]]:[])
  const memory=tapes.length?'以前戴它，是想让身边静下来。现在倒想再听听路上那些声音。':'以前在地铁和格子间，我常常戴着它。歌都没放，只想把外面的声音隔远一点。\n\n下次经过小镇站棚，录一段那里的声音吧。'
  const text=memory+'\n\n已收录 '+tapes.length+' / 5 段旅途声音'
  const toggle=audio.masterEnabled?[wearing?'摘下耳机':'戴上降噪',()=>{
   if(wearing)takeOff()
   else{wearing=true;release()}
   listen()
  }]:['开启旅途声音',()=>{setSound(true);listen()}]
  const recordings=tapes.map(([n,name])=>['回听 · '+name,()=>{
   if(!audio.masterEnabled)setSound(true)
   temporary=!wearing
   audio.setHeadphones(true)
   let audioStatus
   if(!audio.fieldRecording(n,()=>{release();audioStatus?.()})){release();return listen()}
   if(!d.headphoneMemory){
    d.headphoneMemory=true
    event('第一次戴着旧耳机回听「'+name+'」。这一次，我想把外面的声音留下来。')
   }
   inspect('phones',name,'正在回听　·　'+regions[n].town,[['返回旧耳机',listen]],el=>{
    inscription(el,n,3)
    const status=el.querySelector('p')
    status.setAttribute('aria-live','polite')
    audioStatus=()=>{status.textContent='回听结束　·　'+regions[n].town}
   })
  }])
  inspect('phones','旧耳机',text,[toggle,...recordings])
 }
 return {succulent,mug,listen,takeOff}
}
