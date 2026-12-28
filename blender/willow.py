"""The Willow. Build from an empty file using Blender 5.x's bundled Python.
Coordinate convention for blueprint dimensions: right, up, aft, in metres.
"""
import math
import bpy
import bmesh
from math import sin, cos, pi, sqrt
from pathlib import Path
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
base=Path(__file__).resolve().parent
out=base.parent / 'game/public/willow'
out.mkdir(parents=True,exist_ok=True)
palette={
 'Amber':'d7914d','Maple':'edbd77','Nut':'a35e38','Bean':'693f30',
 'Dune':'f5dead','Oat':'fff0d3','Mist':'abd2bd','Lake':'488d83','Pine':'245558',
 'Spice':'c0633f','Indigo':'4e657c','Navy':'283b4e','Ink':'272930','Coffee':'382421',
 'Sky':'85bdce','Grass':'8aa443','Clay':'d98550','Butter':'ffcf61','Nickel':'a7b9a6',
 'Brass':'db9b47','Flame':'ffcc7b','Almond':'fff4d8','Cherry':'a73428','Cream':'ffe6b1',
 'Ocean':'326e73','Juniper':'255356','Hearth':'ed9e4c','Steel':'35444d','Glow':'ffe68d',
 'Mica':'506e77','Shell':'f6e6c4','Shadow':'273c41','Rubber':'282734','Cap':'ffdfa6',
 'Rose':'be5c50','Melon':'f1a852','Paper':'fff7de','Pink':'dc8470'}
mats={}
for n,hexcode in palette.items():
  color=tuple((k/255)**2.2 for k in bytes.fromhex(hexcode))+(1,)
  m=bpy.data.materials.new(n);m.diffuse_color=color
  m.use_nodes=True;surf=m.node_tree.nodes.get('Principled BSDF').inputs
  surf['Base Color'].default_value=color
  surf['Roughness'].default_value=.39 if n in ('Brass','Ocean','Nickel','Cap','Mica') else .75
  if n in ('Brass','Nickel'):surf['Metallic'].default_value=.52
  if n in ('Glow','Flame'):surf['Emission Color'].default_value=color;surf['Emission Strength'].default_value=1.4
  mats[n]=m

def section(name):
 global data,root
 root=bpy.data.collections.new(name)
 bpy.context.scene.collection.children.link(root)
 data={}
def part(name):
 global group
 group=name
def add(m,pts,faces,bevel=0):
 v,f=data.setdefault((group,m,bevel),([],[]));k=len(v)
 v.extend((x,-z,y) for x,y,z in pts)
 f.extend([i+k for i in face] for face in faces)
def mapped(axis,p,q,h):
 return {'x':(h,q,p),'y':(p,h,q),'z':(p,q,h)}[axis]
def rectangle(w,h,r,n=7):
 r=min(r,w/2-.0001,h/2-.0001)
 return [(sx*(w/2-r)+r*cos((i+j/n)*pi/2),sy*(h/2-r)+r*sin((i+j/n)*pi/2)) for i,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]) for j in range(n+1)]
def extrude(m,loops,bevel=0,closed=False):
 n=len(loops[0]);pts=sum(loops,[])
 faces=[(i+j,i+(j+1)%n,(i+n+(j+1)%n)%len(pts),(i+n+j)%len(pts)) for i in range(0,len(pts)-(0 if closed else n),n) for j in range(n)]
 if not closed:faces.extend([list(range(n)),list(range(len(pts)-n,len(pts)))])
 add(m,pts,faces,bevel)
def slab(m,axis,x,y,z,width,height,thick,r,b=.0,tilt=0,n=7):
 def pt(u,v,h):
  a,e,t=mapped(axis,u,v,h)
  return (x+a,y+e*cos(tilt)-t*sin(tilt),z+t*cos(tilt)+e*sin(tilt))
 extrude(m,[[pt(u,v,thick*k) for u,v in rectangle(width,height,r,n)]for k in [-.5,.5]],b)
def trim(m,axis,x,y,z,width,height,thick,r,border,b=.0,inner=None):
 hole=inner or (width-2*border,height-2*border,max(.003,r-border))
 outer=rectangle(width,height,r);inside=rectangle(*hole)
 rings=[]
 for k,path in [(-.5,outer),(.5,outer),(.5,inside),(-.5,inside)]:
  rings.append([(x+a,y+v,z+t) for a,v,t in [mapped(axis,u,e,k*thick) for u,e in path]])
 extrude(m,rings,b,True)
def box(m,x,y,z,w,h,d,b=0,tilt=0):
 pts=[]
 for j in [-.5,.5]:
  pts.append([(x+u*w,y+v*h*cos(tilt)-j*d*sin(tilt),z+j*d*cos(tilt)+v*h*sin(tilt))for u,v in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]])
 extrude(m,pts,b)
def roundel(m,x,y,z,r,l,axis='y',w=0,n=24):
 extrude(m,[[(x+a,y+e,z+t)for i in range(n)for a,e,t in [mapped(axis,r*cos(i*2*pi/n),r*sin(i*2*pi/n),l*k)]]for k in(-.5,.5)],w)
def line(m,p,q,r,n=10):
 p=Vector(p);q=Vector(q);d=(q-p).normalized()
 a=d.orthogonal().normalized()*r;b=d.cross(a)
 extrude(m,[[tuple(c+a*cos(i*2*pi/n)+b*sin(i*2*pi/n))for i in range(n)]for c in [p,q]])
def outline(m,axis,x,y,z,w,h,r,t=.005):
 pts=[(x+a,y+e,z+k) for a,e,k in [mapped(axis,u,v,0)for u,v in rectangle(w,h,r,5)]]
 for i,p in enumerate(pts):line(m,p,pts[i-1],t,6)
def pillow(m,axis,x,y,z,w,h,length,r,tilt=0):
 rings=[]
 for i in range(-6,7):
  a=i*pi/13;f=cos(a)**.38
  pts=[]
  for u,v in rectangle(w*f,h*f,r*f):
   e,t,k=mapped(axis,u,v,(length/2)*(1 if i>=0 else -1)*abs(sin(a))**.66)
   pts.append((x+e,y+t*cos(tilt)-k*sin(tilt),z+k*cos(tilt)+t*sin(tilt)))
  rings.append(pts)
 extrude(m,rings)
def save(name):
 bpy.ops.object.select_all(action='DESELECT')
 for (g,m,r),(verts,faces) in data.items():
  mesh=bpy.data.meshes.new(m)
  mesh.from_pydata(verts,[],faces);mesh.update()
  bm=bmesh.new();bm.from_mesh(mesh)
  bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
  bm.to_mesh(mesh);bm.free()
  obj=bpy.data.objects.new(g+'_'+m,mesh);root.objects.link(obj)
  mesh.materials.append(mats[m]);obj.select_set(True)
  uv=mesh.uv_layers.new()
  for f in mesh.polygons:
   ax=max(range(3),key=lambda j:abs(f.normal[j]))
   a,d=[(1,2),(0,2),(1,0)][ax]
   for k in f.loop_indices:
    x=mesh.vertices[mesh.loops[k].vertex_index].co
    uv.data[k].uv=(x[a]/1.73,x[d]/.82)
  if r:
   mod=obj.modifiers.new('Soft highlights','BEVEL');mod.width=r;mod.segments=2
   mod.harden_normals=True;mod.use_clamp_overlap=False
   obj.modifiers.new('Planar normals','WEIGHTED_NORMAL')
 bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),use_selection=True,export_apply=True)

section('Living quarters')
part('interior')
# Shell: floorboards, barrel ceiling and shaped timber ribs.
box('Bean',0,-.075,0,3.12,.08,8.92)
for i in range(17):
 x=.179*(i-8)
 z=-4.45
 for j in range(4):
  end=4.45 if j==3 else (j*2.27-2.78+.41*(i%3))
  box(['Maple','Amber','Amber','Nut','Amber'][((i*7+j*3)%5)],x,-.019,(z+end)/2,.1789,.038,end-z-.001,.003)
  z=end
def lid(x):return 2.57-.42*(abs(x)/1.56)**3
def beam(m,x0,x1,y,h,z,length,b):
 xs=[x0+(x1-x0)*i/28 for i in range(29)]
 curve=[(x,lid(x)+y)for x in xs]+[(x,lid(x)+y+h)for x in reversed(xs)]
 extrude(m,[[(x,t,z+k*length)for x,t in curve]for k in [-.5,.5]],b)
beam('Dune',-1.54,1.54,0,.054,0,8.97,0)
for i in range(-7,8):
 x=i*.191
 box('Maple',x,lid(x)-.001,0,.015,.025,8.91,.006)
for z in (-4.31,-2.739,-1.566,0,1.566,2.62,4.31):
 beam('Amber',-1.51,1.51,-.073,.082,z,.134,.012)
for z in(-3.51,-.77,.77,3.49):
 for x in(-.58,.58):
  roundel('Brass',x,lid(x)-.024,z,.093,.064,'y',.015)
  roundel('Flame',x,lid(x)-.058,z,.074,.019,'y',.009)
for s in(-1,1):
 x=s*1.504
 parts=[(-4.45,-2.74,.885,1.926),(-2.74,-1.65,0,0),(-1.65,1.65,.919,1.97),(1.65,2.61,0,0),(2.61,4.45,1.046,1.917)] if s>0 else [(-4.45,-2.74,.885,1.926),(-2.74,-.53,1.085,1.708),(-.53,.53,0,0),(.53,2.61,0,0),(2.61,4.45,1.046,1.917)]
 for l,h,lo,hi in parts:
  c=(l+h)/2;wid=h-l
  if lo:
   w=3.02 if c==0 else wid-.36
   rad=.195 if c==0 else .126
   for a,t in [(0,lo-.106),(hi+.106,2.225)]:
    box('Maple',x,(a+t)/2,c,.092,t-a,wid)
   trim('Maple','x',x,(hi+lo)/2,c,wid,hi-lo+.212,.092,.002,.11,0,(w,hi-lo,rad))
   trim('Nut','x',s*1.433,(hi+lo)/2,c,w+.195,hi-lo+.195,.102,rad+.092,.096,.013)
   trim('Amber','x',s*1.386,(hi+lo)/2,c,w+.134,hi-lo+.134,.052,rad+.058,.048,.009)
   trim('Bean','x',s*1.453,(hi+lo)/2,c,w+.038,hi-lo+.038,.085,rad+.021,.028,.005)
   if c!=0:
    box('Bean',s*1.45,(lo+hi)/2,c,.061,hi-lo,.04,.014)
    box('Amber',s*1.374,lo-.032,c,.156,.061,w+.2,.017)
  else:box('Maple',x,1.11,c,.092,2.22,wid)
  box('Amber',s*1.444,1.126,l,.083,2.25,.096,.017)
 for y in [.096,.702,2.144]:box('Nut',s*1.42,y,0,.107,.104,8.94,.023)
 for i in range(1,5):box('Amber',s*1.455,.165*i+.021,0,.044,.158,8.93,.005)
for s in [-1,1]:
 z=s*4.445
 trim('Maple','z',0,1.41,z,3.066,1.749,.09,.003,.118,0,(2.637,1.095,.161))
 trim('Nut','z',0,1.41,s*4.381,2.814,1.258,.116,.248,.09,.017)
 box('Amber',0,.27,z,3.06,.534,.09)
 box('Nut',0,2.401,z,2.99,.333,.09,.03)
 if s>0:box('Amber',0,1.41,4.388,.056,1.186,.069,.011)
part('door')
trim('Bean','x',-1.381,1.031,0,1.109,2.13,.076,.143,.074,.009)
slab('Lake','x',-1.358,1.036,0,.973,2.016,.074,.077,.016)
trim('Oat','x',-1.318,1.49,0,.815,.835,.044,.116,.049,.008)
slab('Mica','x',-1.317,1.49,0,.742,.753,.03,.081)
for dz in [-.225,0,.225]:
 slab('Pine','x',-1.316,.504,dz,.193,.722,.039,.059,.007)
slab('Bean','x',-1.296,1.005,.341,.097,.216,.048,.04,.01)
roundel('Brass',-1.251,1.021,.341,.034,.087,'x',.005)
box('Brass',-1.224,1.021,.268,.046,.041,.199,.016)
for y in [.236,1.012,1.863]:roundel('Brass',-1.315,y,-.477,.022,.117)
part('chair')
slab('Bean','y',.942,.712,-.265,.905,1.908,.071,.133,.014)
slab('Amber','y',.942,.749,-.265,.905,1.91,.05,.128,.015)
slab('Maple','y',1.337,.874,-.353,.248,2.478,.066,.045,.009)
for z in [-1.049,.526]:
 box('Nut',1.216,.353,z,.108,.686,.118,.016)
 line('Nut',(1.216,.117,z),(.639,.689,z),.039)
 box('Brass',1.216,.093,z,.117,.089,.126,.021)
# Bentwood stool
roundel('Bean',.283,.446,0,.234,.063,'y',.012,44)
pillow('Lake','y',.283,.503,0,.445,.445,.095,.219)
for i in range(4):
 a=pi*(i+.5)/2
 line('Nut',(.283+.245*cos(a),.011,.245*sin(a)),(.283+.163*cos(a),.435,.163*sin(a)),.022)
outline('Brass','y',.283,.177,0,.419,.419,.206,.009)
slab('Pine','y',1.027,.267,1.128,.78,.852,.521,.142,.042)
pillow('Mist','y',.993,.565,1.127,.841,.88,.212,.148)
pillow('Mist','x',1.41,.824,1.228,.66,.654,.143,.155)
part('drive')
# Sculpted teak dashboard, visors, console.
slab('Pine','y',0,.602,-4.092,2.797,.592,.532,.173,.05)
slab('Bean','y',0,.827,-4.096,2.854,.617,.131,.169,.039)
slab('Amber','y',0,.874,-4.097,2.849,.613,.063,.169,.021)
slab('Steel','z',-.745,.898,-3.815,.799,.332,.256,.132,.021)
slab('Brass','z',-.745,.898,-3.676,.746,.273,.019,.117,.004)
slab('Ink','z',-.745,.898,-3.663,.704,.248,.018,.109,.004)
for j in range(-2,3):
 x=-.745+j*.13
 r=.082 if not j else .045
 roundel('Brass',x,.91,-3.647,r,.021,'z',.006)
 roundel('Pine',x,.91,-3.634,r*.879,.012,'z')
 line('Glow',(x,.91,-3.625),(x+.62*r*sin(j*.67),.91+.67*r*cos(j*.67),-3.625),.004)
roundel('Steel',-.745,.863,-3.709,.063,.556,'z')
outline('Bean','z',-.745,.869,-3.456,.418,.418,.208,.024)
for i in range(3):
 a=i*pi*2/3
 line('Nickel',(-.745,.869,-3.466),(-.745+.201*sin(a),.869-.201*cos(a),-3.455),.015)
roundel('Nut',-.745,.869,-3.437,.07,.053,'z',.016)
roundel('Brass',-.745,.869,-3.407,.039,.018,'z',.004)
for i in range(-2,3):roundel('Nickel',i*.083,.657,-3.772,.028,.065,'z',.007)
for s in (-1,1):
 x=.757*s
 roundel('Steel',x,.18,-3.174,.136,.36)
 roundel('Shadow',x,.043,-3.174,.236,.069,'y',.019)
 pillow('Pine','y',x,.464,-3.242,.673,.701,.204,.158)
 pillow('Lake','y',x,.522,-3.242,.656,.654,.165,.147)
 pillow('Pine','z',x,.911,-2.994,.687,.911,.243,.183,.156)
 pillow('Lake','z',x,.928,-3.068,.609,.767,.192,.152,.156)
 pillow('Lake','z',x,1.053,-2.865,.514,.422,.105,.121,.156)
 slab('Nut','z',x,.764,-2.87,.524,.235,.042,.062,.009,.13)
 trim('Maple','z',x,.772,-2.842,.493,.194,.027,.053,.015,.003)
 for i in range(3):
  box('Dune',x-.145+i*.133,.881,-2.851,.13,.09,.016,.005,.156)
 box('Maple',x,.744,-2.82,.308,.02,.034,.009)
 for j in [-1,1]:
  roundel('Nickel',x+j*.111,1.382,-2.934,.013,.235)
  slab('Pine','z',x+j*.344,.726,-3.241,.086,.114,.481,.035,.018)
 pillow('Pine','z',x,1.517,-2.916,.446,.261,.238,.108,.071)
 pillow('Lake','z',x,1.525,-2.941,.446,.216,.221,.086,.071)
 slab('Nut','z',x,2.091,-4.116,.826,.232,.064,.056,.012,.196)
# Mirror, overhead console
roundel('Bean',0,2.161,-4.018,.022,.24)
slab('Steel','z',0,2.049,-4.014,.425,.151,.061,.065,.012)
slab('Mica','z',0,2.049,-3.977,.391,.119,.031,.051,.009)

part('craft')
# Split stone countertop with recessed porcelain basin
box('Pine',-1.19,.406,-1.652,.52,.8,2.109,.032)
for i in range(3):
 z=-.968-.688*i
 for y,h in [(.328,.466),(.687,.207)]:
  slab('Lake','x',-.905,y,z,.674,h,.057,.043,.009)
  trim('Mist','x',-.872,y,z,.621,h-.055,.021,.027,.016,.004)
  for s in [-1,1]:roundel('Brass',-.846,y+.016,z+.097*s,.017,.083,'x')
  line('Brass',(-.806,y+.016,z-.114),(-.806,y+.016,z+.114),.013)
for a,b in [(-2.715,-1.932),(-1.397,-.581)]:
 box('Almond',-1.153,.851,(a+b)/2,.689,.078,b-a,.013)
for s in [-1,1]:
 box('Almond',-1.153+.28*s,.851,-1.6645,.129,.078,.535,.006)
 box('Oat',-1.153+.215*s,.812,-1.6645,.023,.148,.534,.006)
 box('Oat',-1.153,.812,-1.6645+.26*s,.415,.148,.019,.008)
box('Oat',-1.153,.754,-1.665,.437,.036,.523,.012)
roundel('Nickel',-1.153,.776,-1.665,.045,.013)
slab('Steel','y',-1.13,.9,-2.301,.509,.581,.02,.071,.008)
roundel('Ink',-1.13,.911,-2.301,.218,.018,'y',.007)
for i in range(3):
 z=-.947-i*.713
 box('Bean',-1.27,1.989,z,.362,.489,.711,.032)
 slab('Lake','x',-1.062,1.989,z,.703,.472,.069,.049,.009)
 trim('Mist','x',-1.021,1.989,z,.59,.384,.019,.087,.018,.003)
 roundel('Brass',-.99,1.848,z,.036,.054,'x',.01)
box('Flame',-1.076,1.754,-1.654,.049,.035,2.037,.01)
# Library and specimen drawers on the passage side
part('style')
for y in [.159,.755,1.349,1.885,2.18]:
 slab('Amber','y',1.244,y,-2.139,.448,.904,.059,.081,.01)
for z in [-2.577,-1.701]:
 box('Nut',1.261,1.136,z,.394,2.071,.062,.015)
for i in range(10):
 z=-2.482+.077*i
 h=.28+.102*sin(i*3.884)
 box(['Indigo','Spice','Pine','Mist','Nut'][i%5],1.225,1.38+h/2,z,.281,h,.066,.012)
 for y in [1.409,1.373+h-.043]:box('Brass',1.083,y,z,.012,.009,.058,.002)
for i in range(3):
 x=[.999,1.011,1.031][i]
 slab('Lake','x',x,.275+i*.173,-2.14,.785,.165,.079,.042,.013)
 roundel('Brass',x-.069,.266+i*.173,-2.14,.031,.089,'x',.008)
part('shelf')
slab('Pine','y',-1.243,.386,1.562,.446,1.773,.756,.053,.021)
slab('Amber','y',-1.213,.788,1.562,.514,1.808,.058,.082,.015)
for i in range(3):
 z=.984+.578*i
 slab('Maple','x',-1.002,.428,z,.567,.645,.059,.058,.01)
 trim('Nut','x',-.972,.428,z,.49,.546,.026,.053,.016,.004)
 roundel('Brass',-.929,.604,z,.029,.094,'x',.006)
part('bed')
slab('Nut','y',0,.253,3.468,2.791,1.84,.496,.108,.036)
for x in [-.89,0,.89]:
 slab('Maple','z',x,.267,2.535,.863,.359,.056,.071,.012)
 slab('Bean','z',x,.314,2.504,.252,.079,.046,.034,.011)
 box('Brass',x,.314,2.465,.172,.026,.069,.012)
pillow('Oat','y',0,.598,3.438,2.808,1.884,.261,.201)
pillow('Mist','y',0,.755,3.202,2.83,1.49,.24,.216)
pillow('Pine','y',0,.833,3.668,2.846,.356,.173,.124)
for x in [-.637,.637]:
 pillow('Oat','z',x,1.024,4.043,1.117,.55,.376,.195,.348)
 pillow('Dune','z',x,1.004,3.927,.984,.503,.329,.192,.364)
# Over-bed storage rail, shallow enough to leave the back window clear
part('packing')
box('Nut',0,2.162,4.13,2.694,.357,.5,.046)
for i in range(6):
 x=(i-2.5)*.438
 slab('Lake','z',x,2.163,3.873,.431,.343,.055,.071,.011)
 roundel('Brass',x,2.094,3.817,.026,.074,'z',.008)
save('salon')

section('Coachwork')
part('hull')
# Build changing sections through the nose and soft cap of the coach
def pod(m,stations):
 extrude(m,[[(x,y+a,z)for x,a in rectangle(w,h,r,12)]for z,y,w,h,r in stations])
pod('Shell',[(-4.408,1.55,2.47,1.729,.26),(-4.382,1.622,2.704,1.917,.32),(-4.307,1.726,2.929,2.192,.39),(-4.11,1.857,3.042,2.51,.398),(-3.778,1.937,3.089,2.696,.37),(-3.332,1.973,3.1,2.769,.295),(3.943,1.973,3.10,2.769,.295),(4.277,1.971,3.026,2.689,.309),(4.389,1.942,2.863,2.544,.311),(4.431,1.888,2.694,2.4,.339)])
pod('Ocean',[(-4.469,1.146,2.453,1.115,.246),(-4.421,1.146,2.819,1.115,.241),(-4.213,1.142,3.046,1.136,.197),(-3.953,1.132,3.142,1.153,.104),(4.02,1.132,3.142,1.153,.104),(4.337,1.124,3.007,1.126,.19),(4.472,1.121,2.739,1.095,.263)])
box('Shadow',0,.532,0,2.729,.231,8.613,.089)
for s in [-1,1]:
 for y,w,m in [(.72,.068,'Juniper'),(1.539,.043,'Melon'),(1.614,.022,'Cap'),(1.689,.052,'Brass'),(2.997,.043,'Hearth')]:
  box(m,1.572*s,y,0,.032,w,7.989,.009)
 for z in [-2.965,2.911]:
  # Wheels with shadow well, narrow ivory bead, and pressed metal hub.
  roundel('Shadow',1.544*s,.574,z,.615,.196,'x',.023,44)
  roundel('Rubber',1.518*s,.491,z,.492,.36,'x',.051,56)
  roundel('Cream',s*1.691,.491,z,.368,.034,'x',.012,52)
  roundel('Ocean',s*1.71,.491,z,.305,.061,'x',.019,52)
  roundel('Nickel',s*1.735,.491,z,.219,.104,'x',.037,42)
  roundel('Cap',s*1.788,.491,z,.113,.033,'x',.011,32)
  for j in range(8):
   a=pi*j/4;roundel('Steel',s*1.739,.491+.26*sin(a),z+.26*cos(a),.026,.019,'x')
  for i in range(20):
   a=i*pi/20;b=(i+1)*pi/20
   line('Ocean',(1.63*s,.555+.651*sin(a),z+.651*cos(a)),(1.63*s,.555+.651*sin(b),z+.651*cos(b)),.046)
 for z,w,h in ([(-3.274,1.23,1.055),(3.271,1.294,.906)]+([(.0,3.12,1.139)]if s>0 else [(-1.586,1.663,.81),(1.529,1.397,.934)])):
  for x,col,bord in [(1.556,'Juniper',0),(1.589,'Cap',.059),(1.614,'Steel',.092),(1.627,'Mica',.138)]:
   slab(col,'x',s*x,2.314,z,w-bord,h-bord,.052,.19-bord*.48,.01)
  for sign in [-1,1]:
   slab('Dune','x',1.659*s,2.31,z+sign*(w/2-.202),.17,h-.22,.021,.062,.007)
  if abs(z)>.1:box('Shadow',s*1.658,2.31,z,.046,h-.149,.044,.01)
  for j in range(3):box('Sky',s*1.655,2.314+h*.224-.052*j,z,.013,.019,w*.491-.104*j,.004)
 # Mirrors and marker lights
 for y in [1.77,2.39]:line('Steel',(s*1.492,y,-3.922),(s*1.931,2.108+(y-2.09)*.548,-3.845),.023)
 slab('Ocean','z',1.927*s,2.101,-3.888,.235,.488,.137,.101,.025)
 slab('Mica','z',1.927*s,2.101,-3.811,.194,.432,.029,.096,.009)
 for z in [-3.767,1.79,3.863]:slab('Hearth','x',s*1.603,.789,z,.192,.071,.04,.035,.008)
 # Half glass separated by a painted mullion
 slab('Steel','z',s*.665,2.237,-4.413,1.302,1.097,.241,.179,.039,.089)
 slab('Mica','z',s*.665,2.247,-4.538,1.217,1.021,.051,.151,.019,.089)
 line('Steel',(s*.369,1.759,-4.626),(s*.842,1.954,-4.61),.016)
 line('Ink',(s*.603,1.937,-4.614),(s*1.202,1.973,-4.611),.021)
 for m,z,r in [('Steel',-4.43,.232),('Cap',-4.513,.195),('Glow',-4.549,.166)]:
  roundel(m,s*1.024,1.245,z,r,.12,'z',.024,36)
 roundel('Hearth',1.217*s,.933,-4.435,.074,.143,'z',.015)
 slab('Steel','z',s*.671,2.271,4.452,1.191,.956,.119,.189,.034)
 slab('Mica','z',s*.671,2.273,4.505,1.106,.862,.048,.176,.015)
 slab('Shadow','z',1.222*s,1.199,4.462,.185,.547,.104,.087,.021)
 for i,c in enumerate(['Oat','Cherry','Hearth']):roundel(c,1.222*s,1.046+i*.154,4.524,.063,.043,'z',.009)
 slab('Steel','z',0,.671,s*4.439,2.949,.183,.274,.083,.038)
 slab('Cap','z',0,.688,s*4.569,2.791,.091,.055,.045,.016)
for i in range(6):
 slab('Shadow','z',0,.928+i*.068,-4.476,1.419-.057*i,.047,.046,.022,.006)
roundel('Ocean',0,1.405,-4.498,.139,.086,'z',.016)
outline('Cap','z',0,1.405,-4.531,.252,.252,.123,.009)
# Side door with segmented glazing, rubber seal, hand rail and two treads
part('service')
for s in [-1,1]:
 slab('Juniper','x',s*1.586,1.046,1.419,.935,.582,.039,.089,.008)
 slab('Ocean','x',s*1.604,1.046,1.419,.879,.545,.041,.074,.009)
 for i in range(5):
  slab('Juniper','x',s*1.631,1.202-.066*i,1.359,.549,.036,.034,.016,.005)
 roundel('Brass',s*1.64,1.03,1.782,.034,.044,'x',.007)
 roundel('Juniper',s*1.588,1.082,-2.02,.131,.053,'x',.011)
 roundel('Nickel',s*1.621,1.082,-2.02,.098,.045,'x',.012)
 line('Shadow',(s*1.646,1.061,-2.047),(s*1.646,1.098,-1.995),.011)
for z in [-4.653,4.615]:
 slab('Ink','z',0,.684,z,.623,.166,.031,.044,.006)
 slab('Cream','z',0,.684,z*1.004,.579,.135,.018,.032,.004)
part('door')
slab('Juniper','x',-1.589,1.721,0,1.194,2.363,.118,.17,.014)
slab('Shell','x',-1.651,1.734,0,1.126,2.294,.042,.151,.013)
slab('Ocean','x',-1.681,1.167,0,1.051,1.063,.042,.112,.012)
slab('Steel','x',-1.684,2.229,0,.845,.819,.051,.169,.013)
slab('Mica','x',-1.71,2.225,0,.747,.735,.039,.145,.012)
for z in [-.188,.188]:box('Sky',-1.732,2.228,z,.018,.68,.019,.003)
for y in [.848,1.702,2.679]:roundel('Brass',-1.682,y,-.529,.029,.147)
box('Brass',-1.765,1.608,.338,.094,.058,.267,.023)
for y in [1.066,1.618]:line('Brass',(-1.561,y,.659),(-1.777,y,.659),.025)
line('Brass',(-1.777,1.066,.659),(-1.777,1.618,.659),.025)
for j in range(2):
 slab('Juniper','y',-1.712-j*.287,.452-j*.217,0,.373,1.107,.096,.083,.016)
 for k in range(5):box('Nut',-1.856-j*.287+.071*k,.501-j*.217,0,.063,.024,.982,.009)
for z in [-.411,.411]:line('Steel',(-1.498,.493,z),(-2.014,.151,z),.037)
part('exterior')
for j in range(19):
 z=-2.291+.254*j
 slab('Lake' if j%2 else 'Cream','x',-1.916,2.911,z,.253,.176,.057,.079,.009)
 box('Lake' if j%2 else 'Cream',-1.736,3.015,z,.393,.066,.254,.019)
for z in [-2.423,2.416]:line('Nickel',(-1.57,2.754,z),(-1.913,3.001,z),.017)
for z in [-4.166,4.36]:
 for x in [-.79,0,.79]:slab('Hearth','z',x,3.029,z,.179,.067,.136,.031,.012)
# Baggage rails and skylight
for z in [.611,3.492]:
 for x in [-1.03,1.03]:roundel('Steel',x,3.411,z,.048,.163)
 box('Nut',0,3.507,z,2.413,.094,.103,.019)
for x in range(-5,6):box('Amber',x*.21,3.59,2.05,.183,.06,3.185,.018)
for x in [-1.171,1.171]:
 for z in [.516,1.896,3.575]:roundel('Nickel',x,3.664,z,.025,.391)
 line('Nickel',(x,3.857,.502),(x,3.857,3.596),.025)
for i in range(2):
 x=-.631+i*.791
 slab('Spice' if not i else 'Indigo','z',x,3.879,2.961,.725,.511,.753,.096,.032)
 for dx in [-.232,.232]:trim('Bean','x',x+dx,3.879,2.961,.791,.544,.046,.118,.026,.005)
slab('Cream','y',0,3.388,-1.511,1.487,1.812,.144,.173,.027)
slab('Mica','y',0,3.468,-1.511,1.323,1.668,.059,.139,.021)
for x in [.621,1.054]:
 line('Nickel',(x,.679,4.678),(x,3.479,4.678),.024)
 for y in [.919,2.973]:line('Nickel',(x,y,4.312),(x,y,4.678),.024)
for i in range(10):line('Nickel',(.621,.847+.286*i,4.678),(1.054,.847+.286*i,4.678),.021)
save('coach')
for obj in root.objects:
 obj.hide_set(True);obj.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=str(base/'willow.blend'),compress=True)

