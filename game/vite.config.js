import {validCaption} from './src/postscript.js'
import {defineConfig,loadEnv} from 'vite'

// Optional server-side provider. Only fixed in-game event descriptions cross this boundary.
export function journalService(env,request=fetch){
 return async function handler(req,res){
  const {JOURNAL_ENDPOINT,JOURNAL_MODEL,JOURNAL_API_KEY}=env
  if(!JOURNAL_ENDPOINT||!JOURNAL_MODEL||!JOURNAL_API_KEY){res.statusCode=503;res.end();return}
  if(req.method!=='POST'||req.headers['x-journal']!=='1'||req.headers['sec-fetch-site']!=='same-origin'||!['::1','127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)){
   res.statusCode=403;res.end();return
  }
  try{
   let input=''
   req.setEncoding('utf8')
   for await(const chunk of req){input+=chunk;if(input.length>8192)throw Error()}
   const {chapter,photoCount,placedItems,myActions,moodStage}=JSON.parse(input)
   if(!Number.isInteger(chapter)||chapter<0||chapter>4||!Number.isSafeInteger(photoCount)||photoCount<0)throw Error()
   if(!Array.isArray(myActions)||!myActions.length||myActions.length>48||myActions.some(e=>typeof e!=='string'||e.length>100))throw Error()
   if(!/^S[1-5]$/.test(moodStage)||!Array.isArray(placedItems)||placedItems.length>3||
    placedItems.some(o=>typeof o.name!=='string'||typeof o.source!=='string'||o.name.length>20||o.source.length>110))throw Error()
   const result=await request(JOURNAL_ENDPOINT,{
    method:'POST',signal:AbortSignal.timeout(18000),redirect:'error',
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+JOURNAL_API_KEY},
    body:JSON.stringify({model:JOURNAL_MODEL,response_format:{type:'json_object'},messages:[
     {role:'system',content:'你在写自己的归乡旅行手账。chapter 从 0 开始，photoCount 只表示照片数量，不能据此虚构画面。placedItems 是自动收录的风物，只可描述清单上的收藏及来源。myActions 是按时间记录的亲历事件，选两三件写成自然的第一人称短文。我是摊主，饮品是我做给镇民的，不能写成镇民递给我。moodStage 从 S1 拘谨到 S5 明亮。不得虚构相遇、对话、领养或天气，不写统计或任务。只输出 JSON，title 为 4 至 12 字标题，body 为 40 至 110 字纪行，refs 为所用 myActions 事件从零开始的索引数组。'},
     {role:'user',content:JSON.stringify({chapter,photoCount,placedItems,myActions,moodStage})}
    ]})
   })
   if(!result.ok)throw Error()
   const {title,body,refs}=JSON.parse((await result.json()).choices[0].message.content)
   if(!validCaption({title,body,refs},myActions))throw Error()
   res.setHeader('Content-Type','application/json');res.end(JSON.stringify({title,body,refs}))
  }catch{res.statusCode=503;res.end()}
 }
}
export default defineConfig(({mode,command})=>{
 const env=loadEnv(mode,process.cwd(),'JOURNAL_')
 const enabled=command==='serve'&&Boolean(env.JOURNAL_ENDPOINT&&env.JOURNAL_MODEL&&env.JOURNAL_API_KEY)
 const setup=server=>{server.middlewares.use('/api/travel-page',journalService(env))}
 return {base:'./',server:{host:true,port:5173},define:{'import.meta.env.VITE_JOURNAL_ENABLED':JSON.stringify(enabled)},
  plugins:[{name:'travel-page',configureServer:setup,configurePreviewServer:setup}]}
})