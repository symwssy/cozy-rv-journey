import * as T from 'three'
import {group,block,disk,paint,sheet,bronze,coal,PI,pool} from './studio'
import {regions} from './regions'

// Each leg starts at a multiple of 400. Round a partial kilometre up, as on
// the route panel, so that the last few metres never read as an arrival.
export const distanceToStop=trip=>trip.parked?0:400-trip.km%400

function readout(parent,x,z,width,height,w,h,draw){
 const map=paint(w,h,()=>{})
 const ctx=map.image.getContext('2d')
 sheet(parent,new T.MeshBasicMaterial({map,toneMapped:false}),x,0,z,width,height)
 let lastChapter,lastKm
 return (chapter,trip)=>{
  const km=Math.ceil(distanceToStop(trip))
  if(lastChapter===chapter&&lastKm===km)return
  lastChapter=chapter;lastKm=km
  draw(ctx,regions[chapter].town,km,trip.nearTown)
  map.needsUpdate=true
 }
}

function drawRoute(c,town,km,near){
 c.fillStyle=near?'#f6d38b':'#254548'
 c.fillRect(0,0,480,224)
 // A little river and the bend in the road on the left half of the dial.
 c.save()
 c.beginPath();c.rect(0,0,210,224);c.clip()
 c.fillStyle=near?'#f9e6b3':'#74938a';c.fillRect(0,0,210,224)
 for(const [x,y,r] of [[20,50,82],[125,193,49],[180,163,62],[184,37,40]]){
  c.fillStyle=near?'#bbce89':'#648377'
  c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()
 }
 c.beginPath();c.moveTo(-10,10);c.bezierCurveTo(48,148,102,18,223,199)
 c.lineWidth=24;c.strokeStyle=near?'#77bac0':'#50878c';c.stroke()
 c.beginPath();c.moveTo(60,227);c.bezierCurveTo(60,145,184,180,140,81)
 c.lineWidth=22;c.strokeStyle='#fff5d7';c.stroke()
 c.lineWidth=9;c.strokeStyle=near?'#b04b27':'#ad7056';c.stroke()
 c.beginPath();c.moveTo(140,98);c.bezierCurveTo(13,-33,267,-33,140,98)
 c.fillStyle=near?'#c44925':'#2a5051';c.fill()
 c.beginPath();c.arc(140,42,16,0,PI*2);c.fillStyle='#fff3cf';c.fill()
 c.beginPath();c.moveTo(132,134);c.lineTo(87,151);c.lineTo(98,156);c.lineTo(100,173);c.closePath()
 c.strokeStyle='#fff7dc';c.lineWidth=9;c.stroke();c.fillStyle='#215150';c.fill()
 c.restore()
 c.textAlign='center';c.textBaseline='middle'
 c.fillStyle=near?'#422b1f':'#fcf1ca'
 c.font='bold 68px "Microsoft YaHei",sans-serif';c.fillText(town,345,68,238)
 c.font='bold 57px "Microsoft YaHei",sans-serif'
 c.fillStyle=near?'#9e331c':'#cfddcd'
 c.fillText(km?km+' km':'已停靠',345,160,238)
}

export function dashboard(rv){
 const deck=group(rv,-.092,.905,-3.935,'map')
 deck.name='dashboard-map'
 deck.rotation.y=-.61
 pool(deck,0,.001,0,.41,.19)
 block(deck,coal,0,.011,0,.223,.022,.095,.01)
 block(deck,bronze,0,.03,0,.105,.052,.031,.009)
 const face=group(deck,0,.121,0)
 face.rotation.x=-.27
 block(face,'#884b31',0,0,0,.349,.184,.051,.022)
 block(face,bronze,0,0,.022,.331,.166,.019,.013)
 block(face,coal,0,0,.031,.322,.157,.014,.009)
 const led=disk(face,coal,.153,0,.039,.004,.002)
 led.rotation.x=PI/2
 const update=readout(face,-.005,.039,.293,.137,480,224,drawRoute)
 const lamp=new T.MeshBasicMaterial({color:'#ffc753',toneMapped:false})
 const off=led.material
 return (chapter,trip)=>{
  deck.visible=!trip.intro
  if(!deck.visible)return
  led.material=trip.nearTown?lamp:off
  update(chapter,trip)
 }
}

// A brass clip holds a small paper destination flag above the numbered fold.
export function mapFlag(atlas,stops){
 const tag=group(atlas)
 tag.visible=false
 const card=group(tag,0,.081,-.101)
 card.rotation.x=-.32
 block(card,bronze,0,0,0,.24,.066,.004,.002)
 const update=readout(card,0,.0024,.235,.06,560,144,(c,town,km)=>{
  c.fillStyle='#ffe1a0';c.fillRect(0,0,560,144)
  c.font='bold 88px "Microsoft YaHei",sans-serif';c.textBaseline='middle'
  c.fillStyle='#344d3b';c.fillText(town,20,78,257)
  c.fillStyle='#a33c23';c.fillText(km+' km',300,78,241)
 })
 const pin=group(tag)
 disk(pin,bronze,0,.02,0,.0025,.04)
 disk(pin,new T.MeshBasicMaterial({color:'#ffd45a',toneMapped:false}),0,.043,0,.02,.007)
 disk(pin,'#bc4422',0,.05,0,.011,.01)
 return (chapter,trip)=>{
  tag.visible=!!trip?.nearTown&&!trip.intro
  if(!tag.visible)return
  const [x,y]=stops[chapter]
  const u=x/840
  pin.position.set((u-.5)*.425,.003+.032*(1-Math.abs(u*6%2-1)),(y/530-.5)*.304)
  const offset=T.MathUtils.clamp(pin.position.x,-.086,.086)
  card.position.set(offset,pin.position.y+.081,pin.position.z-.009)
  update(chapter,trip)
 }
}
