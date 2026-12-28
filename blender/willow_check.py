from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel="chrome",headless=True,args=['--enable-unsafe-swiftshader'])
 page=browser.new_page(viewport={'width':960,'height':540})
 page.on('pageerror',lambda e:print(e,e.stack))
 page.on('console',lambda e:print(e.text[:300]))
 page.route('**/testwillow',lambda route:route.fulfill(status=200,body="""<body style='margin:0'><script type="module">
 import * as T from '/node_modules/three/build/three.module.js'
 import {buildCabin,buildCoach} from '/src/willow/index.js'
 let scene=new T.Scene(),cam=new T.PerspectiveCamera(55,960/540,.012,160),renderer=new T.WebGLRenderer({antialias:true})
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.setSize(960,540);document.body.appendChild(renderer.domElement)
 scene.background=new T.Color('#8fd2eb')
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13
 const sun=new T.DirectionalLight('#ffedce',2.6)
 sun.position.set(12,10,-6);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.01,far:60})
 sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.01;sun.shadow.bias=-.0004
 scene.add(sun,new T.HemisphereLight('#fff8ea','#ba9d7b',1.73))
 let cabin=new T.Group(),coach=new T.Group();scene.add(cabin,coach)
 const ground=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshStandardMaterial({color:'#9aab67'}))
 ground.receiveShadow=true;ground.rotation.x=-Math.PI/2;ground.position.y=-.008;scene.add(ground)
 let refs=await buildCabin(cabin)
 await buildCoach(coach)
 window.shot=(inside,x,y,z,x2,y2,z2,fov)=>{
  coach.visible=!inside;cabin.visible=!!inside
  sun.position.x=inside?12:-12
  cam.position.set(x,y,z);cam.lookAt(x2,y2,z2);cam.fov=fov;cam.updateProjectionMatrix()
  renderer.render(scene,cam)
  console.log(JSON.stringify(renderer.info.render))
 }
 </script>""",content_type='text/html'))
 page.goto('http://127.0.0.1:5173/testwillow')
 page.wait_for_function('!!window.shot',timeout=15000)
 for n,v in [('wide',[1,-.51,1.57,2.16,.29,1.12,-.71,68]),('desk',[1,-.225,1.335,.026,1.43,1.23,.026,58]),('cab',[1,-.04,1.58,-1.65,-.471,1.11,-3.667,65]),('bed',[1,-.103,1.51,-1.821,-.08,1.14,2.525,68]),('coach',[0,-7.8,2.12,-8.55,0,1.63,0,42]),('door',[0,-6.857,1.55,.211,0,1.63,0,51]),('port',[0,7.83,3.3,7.723,0,1.63,0,42])]:
  page.evaluate('v=>shot(...v)',v)
  page.screenshot(path='blender/willow-'+n+'.jpg',quality=87)
 browser.close()

