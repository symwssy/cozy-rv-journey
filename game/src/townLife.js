import {points,regions} from './regions'
import {workshop} from './workshop'
import {book as drinks,takeDrink,peekDrink,recipeFor,learnRecipe,townRecipes} from './recipes'
import {stories} from './neighbourStories'
import {shortWalks} from './shortWalks'
import {sticker} from './fieldbook'
import {workshopReady} from './progress'

const days=[
 ['羊群过了桥，草坡上会留下许多小小的月牙。','最老的那只羊，听见门闩的声音就会自己回去。','灰毛的羊不爱跟队伍走，倒爱跟着橘猫。'],
 ['刚收下来的麦子，握在手里还是暖的。','我从前不爱吃粥，后来知道秘诀是往里搁一把新麦。','仓库外那排麻袋，天黑前得翻个面。'],
 ['海风从西边来。今天的潮声会比平时远一点。','从椅子下头捡的玻璃，迎着光看像一滴水。','我们在灯塔上等船，先看到的是一群跟船的海鸟。'],
 ['花箱里那丛白的，是去年从一张明信片里抖出来的种子。','花院的水沿着瓦沟慢慢流，落到盆里刚好半碗。','明早第一班车要来，花枝得剪得短一些。'],
 ['树皮散出来的气味，比门牌号还容易认。','小时候躲在木屑堆里，回家时头上还挂着小卷儿。','门框上最浅的那一道，是等你长高了再刻的。']
]
const clues=['看看树下长椅的前脚边，雨后石板会反光。','过花院往北走，工具棚的箱子底下还落着东西。','花箱南边靠着留种袋，别碰掉上面的花粉。','到房车西侧的站棚里，停下听一会儿。','旅人的工作台就在我隔壁，留言簿里也有一份。','越过大树往西北走，走到溪桥正中间往北看。']
const crafts=['选两种织带颜色','帮忙分装收成','学打平安结','挑三枝花','打磨钥匙牌']
export function townLife(ctx){
 const {data:d,menu,region,event,save,audio,toast,capture,care,book,goal,go,left,collect,updateHome,sound}=ctx
 const selected=i=>left().includes(i)
 const memory=()=>d.townMemory??={}
 const story=()=>stories[d.chapter]
 const vouchers=()=>d.vouchers||(d.ticket?1:0)
 const local=host=>['邮差','老人'].includes(host)?region().town+host:host
 const known=host=>!!d.friendship?.[local(host)]
 function greeting(host){
  const r=region(),gift=memory().given?.[host]
  if(gift)return '上回你送来的'+gift+'，我还记得。'
  const role=host===r.host?r.role:host===r.clerk?'shopkeeper'+(d.chapter?d.chapter+1:''):host==='老人'?'elder':'postman'
  const last=d.stallBook?.regulars?.[r.town+'·'+role]
  if(last?.drink)return '上回在你窗边喝的那杯'+(last.title||recipeFor(d,last.drink,last)?.title||last.drink)+'，我还惦记着呢。'
  return ''
 }
 function report(){
  if(d.storyBeat===2&&story().check(d)&&!memory().reported){
   memory().reported=true
   goal(4)
   toast('可以回去告诉'+region().host+'了。')
  }
  save()
 }
 const {bank,mailDesk,harvest}=shortWalks(ctx,memory,report)
 function visible(i){
  if(d.ending)return i===7||i===10
  if(i===10)return false
  if(i===16)return d.chapter===0&&workshopReady(d)
  if(i===17)return d.chapter===0
  return i!==6||(!d.cat&&d.chapter===0)
 }
 function name(i){
  if(i===4)return (d.chapter===0?'牧民的':'')+region().work+' · '+region().host
  if(i===9)return region().clerk+' · 杂货铺'
  if(i===11)return local('邮差')
  if(i===12)return d.weather==='rain'?'读报的老人':local('老人')
  return points[i]?.[2]||''
 }
 function hint(){
  const i=left()[0]
  if(i==null)return menu('镇上的故事',d.chapter===0?'每年第一只小羊出生，桥边就会多挂一只铜铃。春天风大，隔着两条街都听得见。':story().clerk,[['再聊两句',clerk]])
  d.hint=Math.min(3,(d.hint||0)+1)
  if(d.hint>=2)goal(i)
  menu('打听线索',clues[i]+(d.hint>1?'\n'+name(i)+' 已在步行图上标出。':''),
    [[d.hint===1?'标出位置':d.hint===2?'精确导航':'带我过去',d.hint<3?hint:()=>go(i)],['自己找找',()=>{}]])
 }
 function give(host,back){
  const choices=[]
  function sent(item){
   const id=local(host)
   d.friendship??={};d.friendship[id]=(d.friendship[id]||0)+1
   const gifts=memory().given??={}
   gifts[host]=item
   event('把'+item+'送给了'+host);updateHome()
   audio.playSfx('chime')
   const line=host===region().host?story().gift:host===region().clerk?'瞧我，还攥着找零的零钱。今天柜台后头也有人送礼物了。':host==='邮差'?'我平常尽给别人送东西，今天也轮到我收一份了。':'你再来的时候，长椅靠树那一边，给你留着。'
   menu(host+'收下了'+item,'“'+line+'”',[['接着聊',back]],el=>{
    if(d.chapter===0&&ctx.offer?.(host))el.dataset.keepsake='gift'
   })
  }
  for(const [key,n] of Object.entries(d.drinks))if(n>0){
   const title=recipeFor(d,key,peekDrink(d,key))?.title||key
   choices.push([title+' × '+n,()=>{if(takeDrink(d,key))sent(title)}])
  }
  for(const array of [d.gifts,d.orchardFruits||[],d.purchases,d.goods]){
   for(const value of new Set(array)){
    const title=array===d.goods?regions[0].goods[value]:value
    choices.push([title,()=>{
     const index=array.indexOf(value)
     if(index>=0){
      array.splice(index,1)
      if(array===d.gifts&&!array.includes(value))d.slots=d.slots.map(v=>v===value?null:v)
      sent(title)
     }
    }])
   }
  }
  if(d.bookmark)choices.push(['压花书签',()=>{d.bookmark=d.hanging=false;sent('压花书签')}])
  for(let ch=0;ch<regions.length;ch++){
   const record=d.chapter===ch?d:d.archives[ch]
   if(!record)continue
   for(const i of Object.keys(record.found).map(Number).filter(i=>!record.given.includes(i))){
    const title=regions[ch].items[i]
    choices.push([title,()=>{
     record.given.push(i);d.slots=d.slots.map(v=>v===ch*6+i?null:v);sent(title)
    }])
   }
  }
  menu('给'+host+'带点什么',choices.length?'送出的是实物，手账里的记录会一直保留。':'车上可以做饮料，果树园里也能摘果子。',choices.concat([['返回',back]]))
 }
 function ticket(back){
  if(!vouchers())return []
  return region().goods.map((item,i)=>['兑换 · '+item,()=>{
   if(!vouchers())return
   d.vouchers=vouchers()-1;d.ticket=d.vouchers>0
   if(!d.chapter){
    d.goods.push(i)
    if(i===2&&!d.colors)d.colors=['#a74e32','#326152']
   }else d.purchases.push(item)
   updateHome();event('在'+region().town+'换了'+item);audio.playSfx('chime');back()
  }])
 }
 function talk(){
  const r=region(),s=story(),actions=[]
  if(!d.storyBeat){
   d.storyBeat=1
   event('听'+r.host+'说起「'+s.title+'」')
  }
  if(d.storyBeat===1){
   actions.push(['接着听',()=>{d.storyBeat=2;talk()}])
   return menu(s.title,'“'+s.opening+'”',actions)
  }
  if(d.storyBeat===2){
   if(s.check(d))actions.push([s.report,()=>{
    d.storyBeat=3;goal(-1)
    d.friendship??={};d.friendship[r.host]=(d.friendship[r.host]||0)+1
    event('回到'+r.host+'身边，听完了「'+s.title+'」')
    audio.playSfx('chime')
    menu(r.host,'“'+s.done+'”',[['再聊两句',shop]])
   }])
   else actions.push([s.act,()=>go(s.site)],['在步行图上标出来',()=>goal(s.site)])
   return menu(s.title,'“'+s.next+'”',actions)
  }
  menu(s.title,'“'+s.opening+'”\n\n“'+s.done+'”',[['再聊两句',shop]])
 }
 function shop(){
  const r=region(),intro=!d.met
  const visit=Math.max(d.visit,d.station)
  const returning=!intro&&visit>1&&memory().hostVisit!==visit
  if(memory().hostVisit!==visit){
   memory().hostVisit=visit
   if(!intro)save()
  }
  const taught=d.chapter===0&&learnRecipe(d,'花茶')
  if(intro){d.met=true;event('在'+r.town+'认识了'+r.host)}
  else if(taught)event('在'+r.town+'学会了舒缓花茶')
  const s=story(),familiar=known(r.host)
  const request=[s.ask,'接着听 · '+s.title,s.check(d)?'回来说说 · '+s.title:s.act,'重温 · '+s.title][d.storyBeat]
  const choices=[[request,d.storyBeat===2&&!s.check(d)?()=>go(s.site):talk],[d.project?'接着做 · '+crafts[d.chapter]:d.made?'再做一份 · '+crafts[d.chapter]:crafts[d.chapter],()=>workshop(ctx,shop)]]
  if(selected(4))choices.push(['收下'+r.items[4],()=>collect(4,'与'+r.host+'聊天')])
  if(familiar)choices.push(['听听私房故事',()=>{
   event('听'+r.host+'说起私房故事')
   menu(r.host,'“'+s.private+'”',[['接着聊',shop]])
  }])
  choices.push(['送一件东西',()=>give(r.host,shop)],['打听线索',hint],...ticket(shop))
  if(d.secret&&!d.silk)choices.push(['看看旧物',()=>{
   d.silk=true
   const prize=['袖珍织锦','麦穗信笺','瓶中信','蝶翼压花','两次旅程的叠影明信片'][d.chapter]
   event('发现了'+prize);menu(prize,'一件藏在第二趟旅途里的小礼物。')
  }])
  const recent=greeting(r.host)
  // The shepherd recalls a colour the player chose and the fisher recalls
  // their knot. Neither memory is true after a skipped or delegated craft.
  const recallsCraft=d.chapter===0||d.chapter===2
  const again=recallsCraft&&!(d.made&&d.maker==='player')?
   (d.chapter===0?'又见面了。那只总落在最后的羊，今天跑到队伍最前面去了。':'又来啦。今天的网刚收上来，船还拴在岸边。'):r.again
  let line=days[d.chapter][0]
  if(intro)line=recent&&d.chapter===0?recent+'还没好好介绍自己吧？我叫朵央。'+r.line:recent||r.line
  else if(d.project)line='上回没做完的东西，还在原来那儿。'
  else if(returning)line=recent+again
  else if(d.storyBeat===2)line='那件小事，要是顺路再去就好。'
  else if(recent)line=recent
  else if(d.made)line=d.maker==='player'?s.hand:'我给你做的'+d.made+'，记得收好，路上颠。'
  else if(d.storyBeat===3)line=s.after
  let recipe=''
  if(d.chapter===0&&(intro||taught))recipe='\n舒缓花茶已收入菜单。'
  if(d.chapter>0&&intro&&!d.clerkMet)recipe='\n'+r.host+'把当地的做法教给了我。'+townRecipes(d.chapter).map(k=>drinks[k].title).join('、')+'已收入菜单。'
  menu(r.work+' · '+r.host,'“'+line+'”'+recipe+(vouchers()?'\n当地兑换券 · '+vouchers()+' 张':''),choices)
 }
 function clerk(){
  const r=region(),intro=!d.clerkMet
  const taught=d.chapter===0&&learnRecipe(d,'牧场鲜奶拿铁')
  if(intro){d.clerkMet=true;event('在柜台边认识了'+r.clerk)}
  else if(taught)event('在'+r.town+'学会了牧场鲜奶拿铁')
  const choices=[[left().length?'打听线索':'听听镇上的故事',hint],['翻留言簿',letters],['去铺内寄信桌',()=>go(14)],['送一件东西',()=>give(r.clerk,clerk)],...ticket(clerk)]
  if(ctx.shop)choices.unshift(['装扮货架 · 改造房车',ctx.shop])
  if(!d.delivery)choices.push(['打听邮差的去向',()=>go(11)])
  choices.push(['找散步的老人',()=>go(12)])
  if(known(r.clerk))choices.push(['听听店里的事',()=>menu(r.clerk,'“'+story().clerk+'”',[['继续聊',clerk]])])
  if(d.delivery===1)choices.unshift(['交给店主那封信',()=>{
   d.delivery=2;event('替邮差把信带给了'+r.clerk);clerk()
  }])
  if(d.delivery===2)choices.unshift(['带着回信去找邮差',()=>go(11)])
  const line=d.delivery===2?story().reply+' 劳你把回信带给那位挎包的年轻人。':greeting(r.clerk)||(vouchers()?'本地的东西都能用兑换券换。你要找什么，我也认得路。':days[d.chapter][1])
  const recipe=d.chapter===0&&(intro||taught)?'\n牧场鲜奶拿铁已收入菜单（添置咖啡机 Lv.2 即可制作）。':''
  menu(r.clerk+'的杂货铺','“'+line+'”'+recipe+(vouchers()?'\n当地兑换券 · '+vouchers()+' 张':''),choices)
 }
 function letters(){
  if(d.chapter===0&&selected(4)){
   const title=region().items[4]
   return menu('驿站留言簿','朵央留了一张'+title+'。点卡片翻到背面，看看她写了什么。',[
    ['取走'+title,()=>collect(4,'留言簿拾得')]
   ],el=>{
    const card=document.createElement('button')
    card.className='weaver-card'
    card.setAttribute('aria-label','翻看织纹样卡背面')
    card.innerHTML='<span>'+sticker(0,4)+'格桑花与雪线</span><span>编错了一行，就让它变成一条小路。<br>留给下一位过桥的人。<br>—— 朵央</span>'
    card.onclick=()=>{
     const back=card.classList.toggle('turned')
     card.setAttribute('aria-label','翻看织纹样卡'+(back?'正面':'背面'))
    }
    el.append(card)
   })
  }
  menu('驿站留言簿',selected(4)?'“留一份'+region().items[4]+'给路过的旅人。”\n—— '+region().host:'这一页夹着一片干叶。背面有铅笔写的小字。\n“'+days[d.chapter][2]+'”',
   selected(4)?[['取走'+region().items[4],()=>collect(4,'留言簿拾得')]]:[['打听线索',hint]])
 }
 function mail(){
  const choices=[]
  if(!d.delivery)choices.push(['顺路帮忙',()=>{d.delivery=1;goal(9);event('从邮差手里接过一封信');save()}])
  if(d.delivery===1)choices.push(['店主在哪儿',()=>goal(9)])
  if(d.delivery===2)choices.push(['递出回信',()=>{
   d.delivery=3;d.vouchers=vouchers()+1;d.ticket=true;goal(-1);event('把回信交还邮差，收下了一张兑换券');audio.playSfx('chime');mail()
  }])
  if(known('邮差')||d.delivery===3)choices.push(['听听送信路上的事',()=>menu(local('邮差'),'“'+story().post+'”',[['再聊两句',mail]])])
  const line=[greeting('邮差')+story().letter+' 你往'+region().clerk+'那边去吗？','门口挂着一块木牌，掌柜就在柜台后头。','这么快就有回信了？',greeting('邮差')||'路上慢些。拿好兑换券，去镇上换一件喜欢的东西吧。'][d.delivery]
  menu(local('邮差'),'“'+line+'”',choices.concat([['送杯饮料或礼物',()=>give('邮差',mail)]]))
 }
 function elder(){
  const r=region()
  const hearts=d.friendship?.[local('老人')]||0
  const opts=[['坐一会儿听故事',()=>{event('听老人说起'+r.town+'的往事');menu(r.town+'的往事','“'+story().elder+'”',[['去溪桥看看',()=>goal(5)],['再聊两句',elder]])}],['一起拍张照片',()=>capture()],['赠送',()=>give('老人',elder)]]
  if(hearts&&d.chapter===0)opts.push(['听一段桥边的往事',()=>{
   event('老人说起了铃溪的第一架水车')
   menu('桥边的旧照片',hearts>=2?'“照片最右边挽着裤腿的那个就是我。水车装好的那天，整个镇子的孩子都跑来帮忙。也没帮上什么，倒是把鞋全弄湿了。”':'“桥边那架水车还没装好的时候，我每天都去数轮子上多了几根木条。下回给你看看老照片。”',[['再聊两句',elder]])
  }])
  const welcome=greeting('老人')||(d.weather==='rain'?'这张报纸里，夹着一张老照片。':days[d.chapter][0])
  menu(name(12),'“'+welcome+'”',opts)
 }
 function cat(){
  if(d.cat)return care()
  const line=d.visit>1?'棚下一只胖乎乎的橘猫翻了个身。水碟洗得干干净净，镇上的人一直照顾着它。':(d.weather==='rain'?'雨水顺着檐角往下滴，一只小橘猫缩在干草里，耳尖还沾着水。':'棚下的干草晒得松松软软，两只橘色的耳朵从里面探出来。')+'水碟边还放着一小包猫粮。'
  menu('棚下的橘猫',d.fed?'它舔了舔爪子，尾巴轻轻绕过我的鞋边。\n我刚丢了工作，真的能照顾好它吗？它靠近了一点，呼噜声从鞋尖一路传了上来。':line,d.fed?[['带它回车',()=>{d.cat='橘子';d.petDay=d.day;event('收养了橘猫');updateHome();goal(-1);care()}],...(left().length?[['跟上它',()=>goal(left()[0])]]:[]),['让它留在镇上',()=>{d.fed=false;toast('店主换了干草垫，它窝进去，安心地伸了个懒腰。')}]]:[['给它一点食物',()=>{d.fed=true;event('喂过棚下的猫');cat()}]])
 }
 function doorstep(){
  const items=['开花的小多肉',...d.purchases,...d.gifts,...d.goods.map(i=>regions[0].goods[i]),...d.orchardFruits||[]]
  for(let n=0;n<5;n++){
   const a=n===d.chapter?d:d.archives[n]
   if(!a)continue
   if(a.made)items.push(a.made)
   for(const i of Object.keys(a.found))if(!a.given.includes(+i))items.push(regions[n].items[i])
  }
  function knock(item){
   if(!d.finished){
    d.finished=true;event(item?'带着'+item+'推开家门':'推开了家门');audio.playSfx('clack')
   }
   menu('“路上好玩吗？”','门里传来椅脚挪动的声音。走过四千公里，五页手账都在这里。想先讲哪一段？',regions.map((r,i)=>[r.title,()=>ctx.showPage(i)]).concat([['慢慢翻看',book],['回车看路线册',ctx.home]]))
  }
  if(d.finished)return knock()
  menu('推开家门','旧门槛磨浅了一块。想带哪一件东西进门？',[...new Set(items)].map(item=>[item,()=>knock(item)]).concat([['空手回家',()=>knock()]]))
 }
 function interact(i){
  if(i===16)return ctx.shop.builder()
  if(i===17)return menu('铃溪牧栏',d.made?'领头羊抬起下巴，脖子上的织带从毛里露出一角。':'小羊把鼻子伸出木栏。一旁的奶牛不紧不慢地嚼着草。',[
   ['递一把嫩草',()=>{ctx.feed();event('在铃溪牧栏给小羊喂了一把草');audio.playSfx('chime');toast('掌心痒痒的，草叶只剩下一小截。')}],
   ['拍下牛羊',capture],['去朵央的摊位',()=>go(4)]])
  const fn={4:shop,6:cat,7:ctx.home,8:letters,9:clerk,10:doorstep,11:mail,12:elder,13:bank,14:mailDesk,15:harvest}[i]
  if(fn)return fn()
  const r=region(),item=r.items[i],choices=[]
  if(i===3)sound()
  if(selected(i))choices.push([[ '捡起','拿起','留种 · ','保存环境声 · ','','拍摄 · '][i]+item,()=>{
   if(i===5)capture()
   collect(i,name(i))
  }])
  if(i===0)choices.push(['在树下歇一会儿',()=>{ctx.sit();event('坐在树下看了一会儿行人');toast('晚点再走也没关系。')}])
  if(i===1)choices.push(['帮忙整理工具',()=>{
   if(!d.toolsSorted){d.toolsSorted=true;d.gifts.push('一捆细麻绳');event('帮忙收拾了工具棚，得到一捆细麻绳')}
   toast('绳子挂好了，工具箱也合上了。');report()
  }])
  if(i===2)choices.push(['浇花',()=>{d.watered=true;event('替'+r.clerk+'浇了花');audio.playSfx('pour');toast('水珠落在叶背上。');report()}])
  if(i===3)choices.push(['再听一遍',sound])
  if(i===5)choices.push(['拍一张照片',capture])
  menu(name(i),selected(i)?'你发现了'+item+'。':([days[d.chapter][0],'沿着木箱的边缘能看见一道道刻痕。','陶盆下的雨水顺着沟槽滴回石缝。','棚下有一块雨淋不到的长凳。','','从桥头，正好能看见这一程的风景。'][i]),choices)
 }
 return {name,visible,interact}
}
