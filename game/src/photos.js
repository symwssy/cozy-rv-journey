// Store large images separately. A failed photo write must not prevent route saves.
const database=new Promise((resolve,reject)=>{
 const req=indexedDB.open('slow-road.album',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('images')
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>reject(req.error)
}).catch(()=>null)
async function images(mode,request){
 const db=await database
 if(!db)throw Error('Album unavailable')
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('images',mode)
  const req=request(tx.objectStore('images'))
  tx.oncomplete=()=>resolve(req.result)
  tx.onabort=()=>reject(tx.error)
 })
}
export function photoStore(id,url){
 return images(url?'readwrite':'readonly',store=>url?store.put(url,id):store.get(id))
}
// Resolve on transaction commit, not just the clear request's success.
export async function clearPhotos(){
 await images('readwrite',store=>store.clear())
}
