import * as THREE from 'three'
import {driver} from './drive'
import './journey.css'
import {hudAccess} from './firstHud.js'
import {navigation} from './navigation'
import {journey} from './journey'
import {alpine} from './alpine'
import {CozyAudio} from './audio'
import {CozyFeaturesUI} from './features'
import {buildCabin} from './willow'
import {preloadLife} from './life'
import {companion} from './life/companion'
import {desktop,planterZ} from './keepsakes'
import {daylight,rainGlass} from './daylight'
import {roadside} from './roadside'
import {V,group,PI} from './studio'
import {points,regions} from './regions'
const $=id=>document.getElementById(id)
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
renderer.setSize(innerWidth,innerHeight)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=THREE.PCFSoftShadowMap
renderer.toneMapping=THREE.ACESFilmicToneMapping
renderer.toneMappingExposure=1.16
$('canvas-container').append(renderer.domElement)
const worldScene=new THREE.Scene()
const worldCamera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.016,172)
const BASE=.68
const rvGroup=group(worldScene,0,BASE,0)
const road=group(worldScene)
const backdrop=daylight(worldScene)
const glass=rainGlass()
const world={distanceMeters:0}
const rvRefs={decors:{}}
let roadMotion,desktopMotion,cat,updateDrive
function shot(x,y,z,a,b,c,fov,roll=0){
 return {pos:V(x,BASE+y,z),look:V(a,BASE+b,c),fov,roll}
}
const CAM_POSTURES={
 store0:shot(.34,.53,-1.97,-.52,.48,-1.97,52),
 store1:shot(.05,1.71,-1.45,-.94,1.78,-1.45,49),
 store2:shot(0,.49,1.44,0,.42,2.33,51),
 kitten:shot(-.43,1.21,1.06,.88,.973,1.112,41),
 kittenBed:shot(-.31,1.45,1.75,.735,1.099,2.74,42),
 kittenFloor:shot(.26,.817,1.92,-.23,.12,1.071,49),
 plant:shot(.742,1.166,-.662,1.101,.925,-.817,40),
 mug:shot(.615,1.092,-.359,.99,.841,-.254,32),
 phones:shot(.717,1.162,.078,1.121,.825,.044,36),
 drive:shot(-.738,1.324,-3.136,-.738,.825,-6.09,75),
 full:shot(-.51,1.57,2.16,.29,1.12,-.71,68),
 sit:shot(-.515,1.313,.007,1.43,1.212,.007,55),
 sketch:shot(.492,1.31,.065,.736,.806,.065,42),
 close:shot(1.199,1.42,.46,3,1.439,.46,48),
 sleep:shot(0,1.24,3.9,.29,1.26,-.4,67,-.036),
 stallLook:shot(-.19,1.57,.015,1.75,1.02,.015,58),
 stallWork:shot(-.025,1.60,.015,.84,1.124,.015,56),
 galleyWork:shot(-.32,1.59,-1.17,-1.1,1.048,-1.17,55)
}
// Preserve the physical width of the bench as the viewport narrows. Keep
// both hands and the faucet in reach without rotating the room or the rig.
function frameBench(multipleGuests=document.querySelectorAll('.stall-ticket').length>1){
 const k=THREE.MathUtils.clamp((1.32-innerWidth/innerHeight)/.9,0,1)
 CAM_POSTURES.stallLook=shot(-.19-.78*k,1.57,.015,1.75,1.02,.015,58+23*k)
 CAM_POSTURES.stallWork=shot(-.025-.63*k,1.60+.08*k,.015,.84,multipleGuests?1.166:1.124,.015,56+28*k)
 CAM_POSTURES.galleyWork=shot(-.32+.66*k,1.59+.11*k,-1.17,-1.1,1.048,-1.17,55+29*k)
}
frameBench()
function frameShelves(){
 // Look past the lampshade, lifting the eye over the pots on narrow screens.
 const k=THREE.MathUtils.clamp((1.65-innerWidth/innerHeight)/1.18,0,1)
 CAM_POSTURES.pots=shot(1.04,1.486+.506*k,planterZ,1.33,1.041,planterZ,68+16*k)
 CAM_POSTURES.ledge=shot(.61-.47*k,1.265+.27*k,-.052,1.34,1.008,-.052,46+36*k)
 CAM_POSTURES.cabinet=shot(.28-.27*k,1.8,2.105,1.117,1.735,2.135,46+35*k)
}
frameShelves()
const state = {
  day: 1,
  route: 'rainy_rest',
  weather: 'clear',
  chapter:0,scene: 'office', followStory: true, endless: false, moonOn: true,
  camMode: 'full',
  manual: false, isDriving: true,
  targetSpeedKmh: 32,
  currentSpeedKmh: 32,
  fuel: 100,
  todayKm: 0,
  windowOpen: false,
  curtainsClosed: false,
  fairyOn: true,
  lampOn: true,

  hasPet: false,
  catHappyTimer: 0,
  coffeePourTimer: 0,
  watering: 0, sip: 0, leafTouch: 0,
  zenMode: false,
  lookYaw: 0,
  lookPitch: 0,
  targetYaw: 0,
  targetPitch: 0,
  fovOffset: 0,
  targetFovOffset: 0,
};

const audio = new CozyAudio();

let toastTimer = null;
const toastEl = document.getElementById('toast');
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 3200);
}

const fxLayer = document.getElementById('fx-layer');
function spawnFloatingFx(xPx, yPx, emojis) {
  emojis.forEach((em, idx) => {
    const el = document.createElement('div');
    el.className = 'float-fx';
    el.textContent = em;
    el.style.left = `${xPx + (Math.random() - 0.5) * 44}px`;
    el.style.top = `${yPx - 12}px`;
    el.style.animationDelay = `${idx * 0.08}s`;
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 1400);
  });
}

// ==========================================================
// CAMERA POSTURE SWITCHING
// ==========================================================
const sleepOverlay = document.getElementById('sleep-overlay');

function canRest(){
  if(trip.intro || state.manual || state.scene!=='rv')return false
  if(!trip.parked&&!trip.data.chapter){showToast('先安全停靠铃溪镇，再上床休息。');return false}
  if(!state.isDriving || trip.parked)return true
  showToast('房车还在行驶，请先暂停巡航或到站后再休息。')
  return false
}

function setCameraPosture(mode, silent = false) {
  if(mode==='stallWork')frameBench()

  if(mode==='sleep'&&!canRest())return false
  if(state.manual&&mode!=='drive'&&state.scene==='rv'&&trip.intro)mode='drive'
  if(mode==='drive'||mode==='sleep')features.closePanel()
  if(mode==='drive'&&state.zenMode)toggleZen()
  state.camMode = mode;
  keys.clear();
  if(mode==='full')walker.copy(CAM_POSTURES.full.pos);
  state.targetYaw = 0;
  state.targetPitch = 0;
  state.targetFovOffset = 0;

  document.querySelectorAll('[data-cam]').forEach((b) => {
    b.classList.toggle('active', b.dataset.cam === mode);
  });

  if (mode === 'sleep') {
    trip.endStall()
    trip.takeOff()
    state.curtainsClosed = true;
    document.getElementById('btn-curtain').classList.add('active');
    syncDriveButton();
    $('sleep-title').textContent = '第 '+state.day+' 天 · 小憩一会儿'
    $('sleep-summary').textContent = '今天开了 '+Math.floor(state.todayKm)+' 公里。想什么时候醒来？'
    trip.sleepOptions();sleepOverlay.classList.remove('hidden');
    audio.playSfx('chime');
    return true
  } else {
    sleepOverlay.classList.add('hidden');
    if(mode==='sit'&&!silent)trip.sunset()
    if (!silent) {
      const msgs = {
        full: 'WASD 在车内走动，拖动鼠标环顾，滚轮缩放。',
        sit: '拖动环顾窗外，按 P 留下一张照片。',
        sketch: '翻开手账，看看山谷的速写。',
        close: '按 H 隐藏界面，拖动环顾窗外。',
      };
      showToast(msgs[mode]);
    }
  }
}

// ==========================================================
// 3D OBJECT INTERACTION
// ==========================================================
const actions = {
  ...Object.fromEntries(points.map((v,i)=>['point'+i,v[2]])),
  cook:'车内灶台',store0:'冰箱',store1:'厨房吊柜',store2:'床底储物箱',postman:'和邮差聊聊',elder:'和老人聊聊',stall:'窗边饮品摊',brewGrinder:'手摇磨豆',brewKettle:'接水与烧水',brewCarafe:'冲泡饮品',brewCup:'倒入杯子',brewBoard:'饮品制作',
  map:'路线册 · M',camera:'拍照 · P',chime:'拨动玻璃风铃',
  lamp:'开关黄铜台灯', coffee:'手冲咖啡',
  tea:'续热茶', radio:'切换电台', chair:'坐在窗边', bed:'上床休息', plant:'照料花草',succulent:'工位上的多肉',
  door:'房车侧门',listen:'戴上旧耳机',oldCup:'工位带来的旧马克杯',cat:'摸摸小橘猫',
  get window(){return trip.parked&&!state.isDriving?'推窗摆摊 · F':'贴窗赏景'},
  brewSink:'接水与清洗',brewRag:'收拾台面',
  curtain:'拉动窗帘', fairy:'开关串灯', drive:'切换手动驾驶 · Tab', moon:'开关月灯',
  craft:'咖啡与手工', journal:'翻开手账 · J', style:'改造目录 · U', packing:'收集图鉴 · B',
  rise:'起身环顾',notice:'阅读通知书', cup:'马克杯', leaves:'盆栽', phones:'耳机', badge:'工牌', carton:'抱起搬家纸箱',
  exit:'推开玻璃门', home:'轻叩木门'
};

function trigger3DInteraction(type, screenX, screenY) {
  const fxX = screenX || window.innerWidth * 0.5;
  const fxY = screenY || window.innerHeight * 0.5;

  if(type==='cook'||type.startsWith('store')||type.startsWith('brew')||type.startsWith('stall')||['coffee','tea','craft'].includes(type))return trip.use(type)
  switch (type) {
    case 'map':return trip.route()
    case 'camera':return capturePolaroid()
    case 'door':return trip.parked?trip.outside():showToast('驶入驿站后才能下车')
    case 'listen':return trip.listen()
    case 'oldCup':return trip.mug()
    case 'chime':return audio.playSfx('chime')

    case 'moon': state.moonOn=!state.moonOn;break;
    case 'window':
      if(trip.parked&&!state.isDriving)return trip.use('stall')
      setCameraPosture('close');break;

    case 'drive': return trip.manual(!state.manual)

    case 'fairy': document.getElementById('btn-fairy').click();break;
    case 'packing': case 'style': case 'craft': features.openPanel(type);break;
    case 'chair':
      audio.playSfx('clack');
      setCameraPosture('sit');
      spawnFloatingFx(fxX, fxY, ['🪑', '✨']);
      break;
    case 'bed':
      if(!setCameraPosture('sleep'))break
      audio.playSfx('clack');
      spawnFloatingFx(fxX, fxY, ['🌙', '💤']);
      break;
    case 'cat':
      if (!state.hasPet) {
        showToast('🐾 车里还没有宠物哦，驻车停靠后可以邂逅并收养一只小动物！');
        break;
      }
      return trip.pet()
    case 'lamp':
      if(!trip.data.daily.power)return showToast('生活电池已空，夜灯仍可用。')
      state.lampOn = !state.lampOn;
      audio.playSfx('clack');
      spawnFloatingFx(fxX, fxY, [state.lampOn ? '💡' : '🌙']);
      showToast(state.lampOn ? '💡 已点亮 3D 复古黄铜台灯，暖光照亮木桌' : '🌙 已关闭台灯，享受窗外自然光');
      break;
    case 'radio': {
      const st = tuneRadio();
      spawnFloatingFx(fxX, fxY, ['🎵', '📻', '🎶']);
      if(features.activePanel!=='mixer')showToast(`📻 调频至 ${st.name}`);
      break;
    }
    case 'curtain':
      trip.endStall()
      state.curtainsClosed = !state.curtainsClosed;
      document.getElementById('btn-curtain').classList.toggle('active', state.curtainsClosed);
      audio.playSfx('clack');
      showToast(state.curtainsClosed ? '拉上了窗帘。' : '窗帘拉开了，光又落到桌上。');
      if(!state.curtainsClosed)trip.sunrise()
      break;
    case 'plant':return trip.garden()
    case 'succulent':return trip.succulent()
    case 'journal':
      features.openPanel('journal');
      break;
  }
}

// ==========================================================
// FEATURES UI
// ==========================================================
const features = new CozyFeaturesUI({
  audio,
  setSound,
  tuneRadio,
  world,
  state,
  visit: id=>story.visit(id),
  trip:()=>trip,
  setWeather: w => {state.weather = w},
});


function applyAtmosphere(){
 audio.setChannel('rain',state.weather==='rain'?.65:0,false)
 features.syncMixer()
}
function capturePolaroid() {
  audio.playSfx('shutter');
  const flash = document.getElementById('camera-flash');
  flash.classList.add('flash');
  setTimeout(() => flash.classList.remove('flash'), 90);

  renderFrame()
  const dataUrl = renderer.domElement.toDataURL('image/jpeg', 0.88);
  const rName = regions[state.chapter||0].town;
  trip.photo(dataUrl)
  trip.stamp()
  const prev = document.getElementById('polaroid-preview');
  document.getElementById('polaroid-img').src = dataUrl;
  $('polaroid-place').textContent=rName
  $('polaroid-meta').textContent='第 '+state.day+' 天　·　'+$('odometer').textContent
  prev.classList.remove('hidden');
  setTimeout(() => prev.classList.add('hidden'), 2400);

  showToast('照片已收入旅行手账。')
}

// ==========================================================
// 3D RAYCASTER HOVER, CLICK & DRAG LOOK-AROUND
// ==========================================================
const trip=alpine({state,features,refs:rvRefs,rv:rvGroup,posture:setCameraPosture,audio,setSound,sync:syncDriveButton,weather:applyAtmosphere,toast:showToast,capture:capturePolaroid})
const story=journey({trip,audio,
  state,features,world,toast:showToast,
  onChange(place){
    if(state.zenMode)toggleZen();
    toastEl.classList.add('hidden');

    setCameraPosture('full',true);

    if(state.scene==='office')audio.prologue('office')
    else if(!place&&trip.intro)trip.manual(true)
    else audio.prologue('off')
    reset(place);
    if(!place&&!trip.intro)showToast('WASD 走动 · 拖动环顾 · 按 M 翻开路线册');
  },
});
const {reset,keys,walker,moveCamera}=navigation({
  canvas:renderer.domElement,camera:worldCamera,state,postures:CAM_POSTURES,
  story,features,actions,trip,trigger:trigger3DInteraction,rvGroup,posture:setCameraPosture,
  zen:toggleZen,capture:capturePolaroid,drive:()=>driveToggleBtn.click(),
});

// HUD WIRING
// ==========================================================
document.querySelectorAll('[data-cam]').forEach((btn) => {
  btn.addEventListener('click', () => setCameraPosture(btn.dataset.cam));
});

const driveToggleBtn = document.getElementById('btn-drive-toggle');
const speedSlider = document.getElementById('speed-slider');
// The dock wraps differently as memories, stop actions and upgrades appear.
new ResizeObserver(([entry])=>{
  const height=entry.borderBoxSize?.[0]?.blockSize??entry.target.offsetHeight
  document.body.style.setProperty('--dock-height',height+'px')
}).observe($('control-dock'))

function syncHud(){
  const {station,journal,decor}=hudAccess(trip.data)
  document.body.classList.toggle('before-stop',!station)
  document.body.classList.toggle('before-memory',!journal)
  document.body.classList.toggle('before-decor',!decor)
}

function syncDriveButton() {
  if(state.isDriving&&state.camMode==='sleep')setCameraPosture('full',true)
  speedSlider.hidden=trip.parked
  if(!state.isDriving)state.currentSpeedKmh=0;
  else if(!state.targetSpeedKmh){speedSlider.value='32';state.targetSpeedKmh=32}
  driveToggleBtn.classList.toggle('active', state.isDriving);
  driveToggleBtn.textContent = state.isDriving ? '暂停巡航' : '继续巡航';
}

driveToggleBtn.addEventListener('click', () => {
  if(trip.parked||state.fuel<=0)return trip.route();
  state.isDriving = !state.isDriving;
  if (state.isDriving && Number(speedSlider.value) === 0) {
    speedSlider.value = '32';
    state.targetSpeedKmh = 32;
  }
  syncDriveButton();
});

speedSlider.addEventListener('input', () => {
  if(trip.parked)return;
  state.targetSpeedKmh = Number(speedSlider.value);
  state.isDriving = state.targetSpeedKmh > 0 && state.fuel > 0;
  syncDriveButton();
});

document.getElementById('btn-stay-bed').addEventListener('click', () => {
  sleepOverlay.classList.add('hidden');
  showToast(trip.build>=3?'向上拖动视角看天窗，按 W 起身。':'按 W 起身，或再点一次床铺选择醒来的时间。');
});

function rest(period){
  if(canRest()&&state.camMode==='sleep')trip.rest(period)
}
$('btn-wake-up').onclick=()=>rest(0)
$('btn-alarm').onclick=()=>{if(canRest()&&state.camMode==='sleep')trip.rest(0,5)}
document.querySelectorAll('[data-period]').forEach(b=>b.onclick=()=>rest(Number(b.dataset.period)))
$('more').onclick=()=>{
 const active=document.body.classList.toggle('expanded')
 $('more').setAttribute('aria-expanded',String(active))
 $('more').textContent=active?'收起选项':'车内选项'
}
document.getElementById('btn-window-open').addEventListener('click', () => {
  if(trip.parked&&!state.isDriving&&!trip.selling)return trip.use('stall')
  trip.endStall();state.windowOpen = !state.windowOpen;
  audio.setWindowOpen(state.windowOpen);
  const b = document.getElementById('btn-window-open');
  b.classList.toggle('active', state.windowOpen);
  b.textContent = state.windowOpen ? '🌬️ 已开窗' : '💨 开窗透气';
  showToast(state.windowOpen ? '🌬️ 推开了车窗，窗外风声与雨声更清透了' : '🪟 已关上车窗，室内暖意融融');
});

document.getElementById('btn-curtain').addEventListener('click', () => trigger3DInteraction('curtain'));

document.getElementById('btn-fairy').addEventListener('click', () => {
  state.fairyOn = !state.fairyOn;
  document.getElementById('btn-fairy').classList.toggle('active', state.fairyOn);
  if (rvRefs.fairyLights) rvRefs.fairyLights.visible = state.fairyOn;
  audio.playSfx('clack');
});

const prologueSound=$('prologue-sound')
let soundChosen=false
function syncAudioControls(){
  soundChosen=true
  const on=audio.masterEnabled
  audio.setWindowOpen(state.windowOpen)
  const btn=$('btn-audio')
  btn.textContent=on?'🔊':'🔇'
  btn.title=on?'关闭旅途声音':'开启旅途声音'
  btn.classList.toggle('active',on)
  for(const b of [btn,prologueSound])b.setAttribute('aria-pressed',String(on))
  prologueSound.textContent=on?'声音开':'声音关'
  features.syncMixer()
}
function setSound(on){
  audio.enableMaster(on)
  syncAudioControls()
}
function tuneRadio(){
  const station=audio.nextStation()
  syncAudioControls()
  return station
}
$('btn-audio').onclick=()=>{
  setSound(!audio.masterEnabled)
  if(features.activePanel!=='mixer')showToast(audio.masterEnabled?'已开启旅途声音':'已静音')
}
prologueSound.onclick=()=>setSound(!audio.masterEnabled)
// Chrome may suspend Web Audio until an actual gesture. A manual mute wins.
function firstGesture(e){
  if(soundChosen||(!trip.intro&&state.scene!=='office')||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.target===prologueSound&&(e.type==='pointerdown'||['Enter','Space'].includes(e.code)))return
  if(e.type==='keydown'&&!['KeyW','KeyA','KeyS','KeyD','KeyE','Enter','Space'].includes(e.code))return
  if(e.type==='pointerdown'&&e.button!==0)return
  setSound(true)
}
window.addEventListener('pointerdown',firstGesture,true)
window.addEventListener('keydown',firstGesture,true)

document.getElementById('btn-polaroid').addEventListener('click', capturePolaroid);
$('btn-stall').onclick=()=>trip.use('stall');

function toggleZen() {
  features.closePanel();
  trip.kitchen?.pause()
  state.zenMode = !state.zenMode;
  document.body.classList.toggle('zen-mode', state.zenMode);
  document.getElementById('zen-exit').classList.toggle('hidden', !state.zenMode);
}
document.getElementById('btn-zen').addEventListener('click', toggleZen);
document.getElementById('bench-zen').addEventListener('click', toggleZen);
document.getElementById('zen-exit').addEventListener('click', toggleZen);

window.addEventListener('resize', () => {
  frameBench()
  frameShelves()
  worldCamera.aspect = window.innerWidth / window.innerHeight;
  worldCamera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ==========================================================
// MAIN 3D ANIMATION LOOP
// ==========================================================
function renderFrame() {
  townResolution()
  renderer.clear();
  renderer.render(story.place?.scene || worldScene, worldCamera);
}


// Limit the town drawing buffer on high-DPI screens without changing HUD resolution.
const cabinRatio=renderer.getPixelRatio()
function townResolution(){
 const pixels=innerWidth*innerHeight
 const ratio=state.scene==='meadow'?Math.min(cabinRatio,Math.max(.65,Math.sqrt(1650000/pixels))):cabinRatio
 if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
}
const clock=new THREE.Clock()
let curtain=1,lastChapter=-1
function animate(){
 const frame=clock.getDelta(),t=clock.elapsedTime,dt=Math.min(.095,frame)
 const s=state,r=rvRefs
 if(!document.hidden)trip.tick(Math.min(frame,.5))
 if(s.scene==='rv')syncHud()
 const inOffice=s.scene==='office'
 const overcast=inOffice||trip.intro&&trip.km<10.85
 document.body.classList.toggle('overcast',overcast)
 prologueSound.hidden=!trip.intro&&!inOffice
 $('btn-fairy').hidden=!r.hasFairy
 if(story.place){
  moveCamera(dt,t,0)
  story.update(dt,t,worldCamera,walker)
 }else{
  updateDrive(dt,t)
  const speed=s.isDriving&&!story.modal()?s.targetSpeedKmh:0
  s.currentSpeedKmh=THREE.MathUtils.damp(s.currentSpeedKmh,speed,3,dt)
  audio.setSpeedFactor(s.currentSpeedKmh/(trip.upgrades.tires?115:70))
  const bob=(trip.upgrades.gimbal?0:.004)*Math.sin(4*t)*speed/32
  rvGroup.position.y=BASE+bob
  moveCamera(dt,t,bob)
  if(s.chapter!==lastChapter){
   roadMotion.setTheme(s.chapter);lastChapter=s.chapter
   actions.point4=regions[s.chapter].work
  }
  world.distanceMeters=trip.meters
  if(road.visible)roadMotion.update(dt,t,s.currentSpeedKmh/3.6)
  trip.render(dt,t,worldScene)
  const tunnel=trip.intro&&trip.km>=7.4
  if(trip.intro)audio.prologue(tunnel?'tunnel':'road')
  backdrop(dt,worldCamera,s.chapter,tunnel?'clear':s.weather,trip.evening,trip.period,trip.intro&&trip.km<10.85)
  glass.uniforms.clock.value=t
  const wet=s.weather==='rain'&&!tunnel?1:0
  glass.uniforms.wet.value=trip.intro?wet:THREE.MathUtils.damp(glass.uniforms.wet.value,wet,1.5,dt)
  curtain=THREE.MathUtils.damp(curtain,s.curtainsClosed?0:1,7,dt)
  r.setCurtain(curtain)
  if(!trip.selling)r.sash.rotation.z=THREE.MathUtils.damp(r.sash.rotation.z,s.windowOpen?.47:0,8,dt)
  r.moonGlow.visible=s.moonOn
  r.moon.material.color.set(s.moonOn?'#ffd98e':'#574b44')
  r.fairyHalos.forEach((h,i)=>h.material.opacity=.54+.13*Math.cos(1.51*t+i*1.65))
  if(r.decors.vinyl.visible)r.vinylDisc.rotation.y+=dt*1.52
  cat.update(dt,t,s,trip.data)
  s.catHappyTimer=Math.max(0,s.catHappyTimer-dt)
  if(s.catListening>0)s.catListening-=dt
  s.coffeePourTimer=Math.max(0,s.coffeePourTimer-dt)
  if(s.watering>0){
   const previous=s.watering
   s.watering=Math.max(0,previous-dt)
   if(previous>2.26&&s.watering<=2.26)audio.playSfx('pour')
   if(!s.watering&&s.camMode==='plant')showToast('水慢慢渗进土里。靠窗的那两片叶子，抬起了一点。')
  }
  document.body.classList.toggle('watering',s.watering>0&&s.camMode==='plant')
  desktopMotion(s,dt,t,trip.stage,trip.watered,trip)
 }
 renderFrame()
 requestAnimationFrame(animate)
}
async function start(){
 const fill=$('loading-fill')
 fill.style.width='27%'
 const [cabin]=await Promise.all([buildCabin(rvGroup,glass),preloadLife()])
 Object.assign(rvRefs,cabin)
 desktopMotion=desktop(rvGroup)
 cat=companion(rvGroup)
 rvRefs.cat=cat.root;cat.root.visible=false
 roadMotion=roadside(road)
 updateDrive=driver({worldScene,road,rv:rvGroup,keys,trip,state,audio,sync:syncDriveButton})
 fill.style.width='73%'
 await trip.init(story)
 animate()
 fill.style.width='100%'
 $('loading-screen').classList.add('fade-out')
}
start().catch(error=>{
 console.error(error)
 $('loading-text').textContent='场景未载入，点击重试'
 $('loading-screen').onclick=()=>location.reload()
})
