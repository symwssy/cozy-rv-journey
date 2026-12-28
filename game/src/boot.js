import {clearTripStorage} from './reset.js'

async function start(){
 const url=new URL(location.href)
 if(url.searchParams.get('reset')==='1'){
  const label=document.getElementById('loading-text')
  label.textContent='正在清除旅程和相册…'
  try{
   await clearTripStorage()
  }catch{
   label.textContent='未能清除存档，请检查浏览器的本地存储权限。'
   const retry=document.createElement('button')
   retry.textContent='重新尝试'
   retry.onclick=()=>location.reload()
   label.after(retry)
   return
  }
  url.searchParams.delete('reset')
  history.replaceState(history.state,'',url)
 }
 // Loading the game constructs alpine() and reads the save immediately.
 try{
  await import('./main.js')
 }catch(error){
  console.error(error)
  document.getElementById('loading-text').textContent='游戏未载入，点击重试'
  document.getElementById('loading-screen').onclick=()=>location.reload()
 }
}
start()
