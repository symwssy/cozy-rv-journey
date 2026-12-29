import {clearPhotos} from './photos.js'

export const tripKey='slow-road.alpine.v2'
export const saveVersion=2
let generation
const locked=fn=>navigator.locks?navigator.locks.request(tripKey,fn):fn()
export function isCurrentTrip(){
 return JSON.parse(localStorage.getItem(tripKey)||'null')?.generation===generation
}

async function fresh(){
 // Keep the index until the album transaction commits. A failed clear can be retried.
 await clearPhotos()
 for(const store of [localStorage,sessionStorage]){
  for(const key of Object.keys(store))if(key.startsWith('slow-road.'))store.removeItem(key)
 }
 generation=crypto.randomUUID?.()||Date.now()+'-'+Math.random()
 localStorage.setItem(tripKey,JSON.stringify({saveVersion,generation}))
}
export const clearTripStorage=()=>locked(fresh)
export const prepareStorage=()=>locked(async()=>{
 let data
 try{data=JSON.parse(localStorage.getItem(tripKey))}catch{}
 if(data?.saveVersion!==saveVersion||!data.generation)return fresh()
 generation=data.generation
 // An old tab can still flush its v1 key. Never purge the new album again.
 localStorage.removeItem('slow-road.alpine.v1')
})
