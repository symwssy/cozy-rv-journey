// Store large images separately. A failed photo write must not prevent route saves.
const database=new Promise((resolve,reject)=>{
 const req=indexedDB.open('slow-road.album',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('images')
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>reject(req.error)
}).catch(()=>null)
export async function photoStore(id,url){
 const db=await database
 if(!db)throw Error('Album unavailable')
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('images',url?'readwrite':'readonly')
  const store=tx.objectStore('images')
  const req=url?store.put(url,id):store.get(id)
  tx.oncomplete=()=>resolve(req.result)
  tx.onabort=()=>reject(tx.error)
 })
}
