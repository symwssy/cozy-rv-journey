import {letterArt} from './letterArt.js'
import {locals,meet,identity} from './pasture.js'
import {late} from './daily.js'

const names=['看看新生的小羊','给试烘豆取名','给牛犊量身高','尝尝两碟黄油','一起补旧坐垫','学一声短哨']
const callbacks=['还认得照片里那只小羊吗？跟我去找找它。','试烘的那袋豆还留着呢。','门框上又添了一道刻痕。','上回你挑的那种，我给你留了一碟。','你补的坐垫在廊下晒太阳呢。','它还认得你的短哨。']
const letters=['寄给你一张羊群近照。最前头那只，铃带很亮。','新烘的一锅豆子，还用咱们取的名字。','门框上两道刻痕，已经差了一掌。','新一批黄油打好了。还是上回那一味。','天晴了，我坐在咱们补的垫子上纺线。','你的哨声一响，它就知道是朋友来了。']
export function memory(d,i,key){
 const m=meet(d,i)
 if(!m.events.includes(key))m.events.push(key)
 return m
}
export function rank(d,i){
 const m=d.ranch.people[i]
 if(!m)return 0
 const e=new Set((m.events||[]).filter(k=>!k.startsWith('收到')))
 const familiar=e.size>=2
 if(i===0){
  if(m.hut&&(m.reunion||m.reply))return 4
  if(familiar&&m.story&&(m.shared||e.has('一起收羊')))return 3
 }else if(m.shared)return m.reunion||m.reply?4:3
 return familiar?2:1
}
export function offer(d,i){
 const m=d.ranch.people[i]
 if(!m||late(d))return ''
 if(!i&&rank(d,i)>=3&&!m.hut&&d.period===2)return '去牧羊人小屋喝热奶'
 return !m.shared&&rank(d,i)>=2?names[i]:''
}
export function knock(d){
 const r=d.ranch
 if(!d.station||d.drive||d.chapter||r.visitDay===d.day||late(d))return
 const i=locals.findIndex((_,k)=>offer(d,k)&&!r.people[k].declined)
 if(i<0)return
 r.visitDay=d.day;r.invite=i;r.knockedAt=r.seconds
 return i
}
export function sendLetters(d){
 for(const [i,[name]] of locals.entries()){
  const m=d.ranch.people[i]
  if(rank(d,i)<3||m.letter||!i&&!m.hut)continue
  m.letter=letters[i]
  d.events.push('来信 · '+name+' · '+m.letter)
 }
}
export function recollect(d,i){
 const m=meet(d,i)
 if(m.shared||m.hut)m.reunion=true
 if(!i&&rank(d,i)===4&&!d.ranch.enamel){d.ranch.enamel=true;d.events.push('门边的搪瓷杯 · 朵央')}
 if(m.reply)return '读到你写的「'+m.reply+'」了。'+callbacks[i]
 if(i===0&&m.hut)return m.letter?callbacks[0]:'门边的搪瓷杯，给你留的。'
 if(m.shared)return i===0?'那只小羊又来找你了。':i===1?'我还管那袋豆子叫「'+m.choice+'」。':i===3?'特地留了'+m.choice+'。':callbacks[i]
 const last=d.stallBook?.regulars?.[identity(i)]
 return last?'我认得你的房车。上次那杯'+(last.title||last.drink)+'，我还记得。':''
}
export function friends(ctx){
 const {data:d,menu,event,audio,updateHome}=ctx
 function visit(i,back){
  const title=offer(d,i)
  if(!title)return back()
  const m=meet(d,i),r=d.ranch
  delete r.invite
  const hut=!i&&title.includes('小屋')
  const prompts=['它还站不稳。帮我把铃带拨到一边。','我在柜台下藏了袋刚烘好的豆子，闻闻，叫什么好？','请帮我扶住尺子。去年那一道，才到你膝盖。','两小碟都抹上面包，哪种更合口味？','这截边角线，够把廊下的旧垫子补好。','吹一声短哨。它忙起来会摇尾巴回应。']
  const opts=[['扶着小羊站稳'],['雪线晨光','湖边晚风'],['在门框上刻一道线'],['微咸黄油','甜奶黄油'],['把旧垫子缝好'],['吹一声短哨']]
  const complete=choice=>{
   m.declined=false
   if(hut)m.hut=true
   else {m.shared=true;m.choice=choice}
   memory(d,i,title)
   if(i===1&&!m.beans){m.beans=true;d.supplies.beans++}
   if(i===5){r.whistleAt=r.seconds;audio.pastureBell(935)}
   event('和'+locals[i][0]+'一起'+title+' · '+choice)
   updateHome()
   menu(locals[i][0],hut?'下次来，给你留一只杯子。':['它站住了。明天来认认它吧。','就叫「'+choice+'」！下次再来闻闻。','看，两道刻痕。','我会记得给你留'+choice+'。','坐下试试，像新的一样。','它听见了。'][i],[['回去看看',back]])
  }
  const note=hut?'炉上的奶冒着热气。朵央摊开去年磨破的铃带。“羊早就回来了。我还躲在坡后，怕进门，怕他们问我怎么把它弄丢的。”\n'+(d.maker==='player'&&r.threads?'她摸摸你亲手织的'+r.threads.join('和')+'线。':r.pattern?'“还记得那天咱们挑的线吗？”':'屋外响起旧铃声。'):prompts[i]
  menu(title,note,(hut?['把热奶推到她手边']:opts[i]).map(label=>[label,()=>complete(label)]))
 }
 function invitation(i,back){
  const title=offer(d,i)
  if(!title)return back()
  const m=meet(d,i)
  const decline=flag=>{delete d.ranch.invite;m.declined=flag;back()}
  menu(locals[i][0]+'来敲窗','“有空吗？一起'+title+'吧。”\n改天见面也可以再约。',[
   ['现在去',()=>visit(i,back)],['改天去',()=>decline(false)],['婉拒',()=>decline(true)]])
 }
 function mail(back){
  const list=[]
  for(const [i,[name]] of locals.entries()){
   const m=d.ranch.people[i]
   if(!m?.letter)continue
   list.push([(m.reply?'已回复':m.read?'已读':'未读')+' · '+name,()=>{
    m.read=true
    const replies=m.reply?[]:['我还记得那天','下次见面再聊'].map(reply=>[reply,()=>{
     m.reply=reply;event('给'+name+'回信 · '+reply);mail(back)
    }])
    menu(name+'的信',m.letter+(m.reply?'\n我的回信 · '+m.reply:''),[...replies,['留作纪念',()=>mail(back)]],el=>{
     const card=document.createElement('div')
     card.style.cssText='width:min(220px,60vw);margin:12px auto;transform:rotate(-3deg);filter:drop-shadow(1px 4px 4px #80522533)'
     card.innerHTML=letterArt(i===0)
     el.append(card)
    })
   }])
  }
  menu('旅途信箱',list.length?'收到的信都可以贴进旅行手账。':'信箱还空着。',[...list,['返回',back]])
 }
 return {visit,invitation,mail}
}
