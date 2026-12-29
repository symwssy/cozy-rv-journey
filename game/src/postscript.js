import {regions} from './regions.js'

// Only the workshop writes this prefix. Stall sales also include “亲手做了”.
const byHand=t=>t.includes('的摊上亲手做了')||t.includes('亲手做了手编织带')
const ribbon=t=>byHand(t)&&t.includes('手编织带')

// Keep the original array intact. Older chapter summaries refer to its indexes.
export function uniquePhotos(photos){
 const seen=new Set()
 return photos.filter(p=>{
  const key=p.id||(p.url?.startsWith('data:image/')?p.url:p)
  if(seen.has(key))return false
  seen.add(key)
  return true
 })
}

// Keep a complete, immutable local page even with no network or provider.
export function chapterSummary(d){
 const c=d.chapter,r=regions[c]
 const events=d.events.filter(t=>!t.includes('离开了写字楼'))
 const shots=uniquePhotos(d.photos.filter(p=>(p.run??1)===d.run&&(p.chapter??0)===c))
 const sentences=[
  ['驶过雨夜的高架，我把车停在铃溪镇。','明天醒来，想再看一眼窗外的雪山。'],
  ['穗仓镇外的麦子黄了。','原来一杯饮料洒出几滴，天也没有塌下来。'],
  ['海就在公路尽头。','下一次有人问起近况，我想先说说这里的风。'],
  ['在风信镇，路旁开满了花。','明天还要赶路，不过今晚，我想多看一会儿。'],
  ['木溪镇的树影落进车窗。','再往前，就到家了。']
 ][c]
 const moments=[]
 if(d.mirrorServed)moments.push('我递给那个刚辞职的年轻人一杯热饮，和他讲了一路的雪山和麦浪。')
 const made=events.findLast(t=>byHand(t)||/代做了|织成|打磨了/.test(t))
 if(made)moments.push('我'+made+'。')
 if(events.includes('收养了橘猫'))moments.push('棚下那只小橘猫，今天起要和我一起回家了。')
 if(d.posted)moments.push(c===4?'我给三个月前的自己寄了一张明信片。':'我在小镇的邮箱里，给下一位旅人留了一句话。')
 const keepsake=Object.keys(d.found).find(i=>String(d.found[i]).startsWith('第 '+d.run+' 程'))
 if(keepsake!==undefined)moments.push('这一程的'+r.items[keepsake]+'，我也好好记下了。')
 const served=events.map(t=>t.match(/我亲手做了一杯([^，]+)，从房车窗边递给([^，。]+)/)).find(Boolean)
 if(served)moments.push('我从车窗递给'+served[2]+'一杯刚做好的'+served[1]+'。')
 else if(d.met)moments.push('我在'+r.town+'认识了'+r.host+'。')
 if(shots.length)moments.push('我按下快门，把路上的风景夹进了这本手账。')
 if(c===1&&!events.some(t=>t.includes('洒了两滴')))sentences[1]='到这里，离家又近了八百公里。'
 const body=sentences[0]+moments.slice(0,2).join('')+sentences[1]
 const distance=Math.floor(d.km)
 return {distance,found:{...d.found},chapter:c,run:d.run,memories:['走过'+r.name+(distance?' '+distance+' 公里':''),...events],events,
  letter:c===4&&typeof d.posted==='string'?d.posted:'',mood:d.mood,body,title:r.title,
  photoCount:shots.length,photo:shots.length?d.photos.lastIndexOf(shots.at(-1)):-1,
  stickers:Object.keys(d.found).filter(i=>d.found[i]).slice(0,3).map(i=>({i:+i}))}
}
export function payload(page){
 const chapter=page.chapter??0
 const photoCount=Number.isInteger(page.photoCount)&&page.photoCount>=0?page.photoCount:(page.photo>=0?1:0)
 const placedItems=(page.stickers||[]).map(({i})=>({name:regions[chapter].items[i],source:page.found?.[i]||'沿途收集'}))
 const actions=page.memories.slice(0,48)
 const craft=page.memories.findLast(ribbon)
 if(craft&&!actions.includes(craft))actions[47]=craft
 const myActions=actions.map(t=>t.slice(0,100))
 return {chapter,photoCount,placedItems,myActions,moodStage:'S'+(page.mood??1)}
}
export function validCaption(result,actions,placed=[]){
 const {title,body,refs}=result
 if(typeof title!=='string'||title.length<4||title.length>12||typeof body!=='string'||body.length<40||body.length>110)return false
 if(!Array.isArray(refs)||!refs.length||!refs.every(i=>Number.isInteger(i)&&actions[i]))return false
 // A provider may omit a keepsake. In that case keep the faithful local page.
 if(actions.some(ribbon)&&(!refs.some(i=>ribbon(actions[i]))||!body.includes('织带')||/代做|朵央(替我|帮我)?织/.test(body)))return false
 if(placed.length&&!placed.some(item=>body.includes(item.name)))return false
 // Reject an inverted transaction. The travellers only receive drinks at this window.
 if(/(递给我|卖给我|为我冲|给我做|给我端|请我喝|给我倒).{0,12}(咖啡|茶|汽水|果汁|拿铁|摩卡|饮料)/.test(body))return false
 const prose=title+body
 if(/(橘猫|小猫|猫咪)/.test(prose)&&!actions.some(t=>t.includes('收养了橘猫')))return false
 for(const name of ['朵央','绫姨','卓叔','阿梨','青禾','洛桑']){
  if(prose.includes(name)&&!actions.some(t=>t.includes(name)))return false
 }
 if(/织带|编织/.test(prose)&&!actions.some(ribbon)&&(!actions.some(t=>t.includes('代做'))||!/代做|代织|帮我织/.test(prose)||/亲手|我织/.test(prose)))return false
 return true
}
