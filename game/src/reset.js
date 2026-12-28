import {clearPhotos} from './photos.js'

export const tripKey='slow-road.alpine.v1'

export async function clearTripStorage(){
 // An unavailable album must not silently strand photos after losing the index.
 const storage=window.localStorage
 await clearPhotos()
 for(const key of Object.keys(storage)){
  if(key.startsWith('slow-road.'))storage.removeItem(key)
 }
}
