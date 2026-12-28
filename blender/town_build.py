"""Bellbrook — shared handcrafted village, in metres. Run with Blender -b -P town_build.py."""
import bpy, random
from pathlib import Path
from math import sin,cos,pi,atan2,hypot,sqrt
from mathutils import Vector as V
from contextlib import contextmanager
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
root=Path(__file__).resolve().parent
out=root.parent/'game/public/town'
rng=random.Random(43)
U,C=rng.uniform,rng.choice
# Exported UVs measure wood, stone and paint in metres. Tints are baked in linear RGB.
palette={'h':'ba7443','d':'6a3a2b','f':'9a5934','w':'E19B56','g':'507553','b':'43635c','i':'424649',
 's':'c0ac91','n':'e6cf9b','o':'c56e43','r':'c44732','l':'ffe09c','p':'fff2c7','a':'80a348','j':'6a8279','t':'789bb0','k':'7b7163','q':'f0b35c'}
types={'h':'timber','d':'timber','f':'timber','w':'timber','o':'tile','s':'stone','n':'plaster','g':'canvas','l':'light'}
data={}
colors={}
origin=V((0,0,0)); co=1;si=0; layer='Village'
def place(v):
 x,y,z=v;return origin+V((co*x+si*z,y,co*z-si*x))
@contextmanager
def at(x,y,z,turn=0,name=None):
 global origin,co,si,layer
 old=origin,co,si,layer
 origin=place((x,y,z));co,si=co*cos(turn)-si*sin(turn),si*cos(turn)+co*sin(turn)
 if name:layer=name
 try:
  yield
 finally:
  origin,co,si,layer=old
def add(c,verts,faces,shade=1,coords=None):
 vs,fs,cs,uvs=data.setdefault((layer,types.get(c,'details')),([],[],[],[]))
 if c not in colors:colors[c]=tuple((a/255)**2.2 for a in bytes.fromhex(palette.get(c,c)))
 k=len(vs)
 col=colors[c];shade*=U(.83,1.12)
 for i,v in enumerate(verts):
  x,y,z=place(v);vs.append((x,-z,y))
  a=shade*(.72+.28*min(1,max(0,y*1.9)))
  cs.append(tuple(min(1,t*a) for t in col)+(1,))
  uvs.append(coords[i] if coords else ((x+z)*.63,y*.92))
 fs.extend(tuple(k+i for i in f) for f in faces)
def span(c,start,end,w,d=None,ch=0,val=1):
 """Beam with physically chamfered edges. Long axis follows start/end."""
 A=V(start);B=V(end);L=B-A;ln=L.length
 if ln<.001:return
 L.normalize()
 X=V((1,0,0)) if abs(L.x)<.999 else V((0,0,-1))
 X=(X-L*X.dot(L)).normalized();Z=X.cross(L)
 x=w/2;z=(d or w)/2;q=min(ch,x*.7,z*.7)
 pts=[(-x+q,-z),(x-q,-z),(x,-z+q),(x,z-q),(x-q,z),(-x+q,z),(-x,z-q),(-x,-z+q)] if q else [(-x,-z),(x,-z),(x,z),(-x,z)]
 N=len(pts);off=U(0,1)
 verts=[a+X*u+Z*v for a in [A,B] for u,v in pts]
 sides=[(i,N+i,N+(i+1)%N,(i+1)%N) for i in range(N)]
 add(c,verts,sides+[tuple(range(N)),tuple(reversed(range(N,2*N)))],val,[(s*.4+off,(u+v)*.82+off) for s in [0,ln] for u,v in pts])
def b(c,x,y,z,w,h,d,ch=0,val=1):
 if h>=max(w,d):span(c,(x,y-h/2,z),(x,y+h/2,z),w,d,ch,val)
 elif d>=w:span(c,(x,y,z-d/2),(x,y,z+d/2),w,h,ch,val)
 else:span(c,(x-w/2,y,z),(x+w/2,y,z),d,h,ch,val)
def disc(c,x,y,z,r,d,axis='z',r2=None,N=14):
 pts=[];r2=r if r2 is None else r2
 for l,rad in [(-d/2,r),(d/2,r2)]:
  for j in range(N):
   u=rad*cos(j*2*pi/N);v=rad*sin(j*2*pi/N)
   a,t,s={'x':(l,u,v),'y':(v,l,u),'z':(u,v,l)}[axis];pts.append((x+a,y+t,z+s))
 add(c,pts,[tuple(reversed(range(N))),tuple(range(N,2*N))]+[(i,(i+1)%N,N+(i+1)%N,N+i) for i in range(N)])
def rad(c,x,y,z,r,d,N=12):
 disc(c,x,y,z,r,d,'y',N=N)
def stones(x,y,z,w,h,rows):
 dy=h/rows
 for j in range(rows):
  X=x-w/2
  while X<x+w/2-.01:
   l=U(.42,.85);remaining=x+w/2-X
   if remaining-l<.25:l=remaining
   b('s',X+l/2,y+dy*(j+.5),z+U(-.03,.03),l-.012,dy-.016,.29,.038)
   X+=l
def roof(x,y,z,width,depth,rise,fine=True):
 # A capped ceramic ridge, individually overlapping staggered courses and fascia boards.
 with at(x,y,z):
  length=hypot(depth/2,rise);rows=max(3,round(length/(.43 if fine else .65)))
  for side in [-1,1]:
   def slope(a,t,h=0):
    return (a,(1-t)*rise+h,side*t*depth/2)
   span('d',slope(0,0,-.093),slope(0,1,-.093),width,.124)
   for j in range(rows):
    a=-width/2;step=width/(round(width/(.43 if fine else .65))+.5*(j%2))
    while a<width/2-.03:
     dx=min(step,width/2-a)
     t0=j/rows;t1=(j+1)/rows
     end=t1+U(.002,.009);h=U(.012,.033)
     span('o',slope(a+dx/2,t0-.003,h),slope(a+dx/2,end,h+.04),dx-.009,.096,.023 if fine else 0,1.04)
     a+=dx
   for s in [-1,1]:
    span('h',slope(s*width/2,-.035),slope(s*width/2,1.036),.177,.237,.029)
    span('w',slope(s*width/2,-.018,.128),slope(s*width/2,1.036,.128),.19,.05,.013)
   b('f',0,-.15,side*(depth/2-.067),width,.22,.145,.02)
   for i in range(round(width/.66)):
    xx=-width/2+.38+i*.66
    span('h',slope(xx,.69,-.21),slope(xx,1,-.21),.13,.15,.017)
  disc('o',0,rise+.109,0,.152,width+.27,'x')
def window(x,y,z,w,h,openair=False,shutters=False):
 with at(x,y,z):
  if not openair:
   b('b',0,0,0,w+.09,h+.1,.075)
   b('t' if y>3 else 'l',0,.017,.046,w-.09,h-.13,.046)
  for s in [-1,1]:
   b('f',s*w/2,0,.086,.129,h+.25,.167,.014)
   b('h',0,s*h/2,.09,w+.294,.118,.189,.014)
   if shutters:
    b('b',s*(w/2+.295),0,.048,.439,h,.134,.01)
    for j in range(9):b('g',s*(w/2+.295),-.409*h+j*h*.102,.136,.372,.069,.07)
  b('d',0,0,.114,.059,h,.08)
  b('d',0,.081,.114,w,.055,.08)
  b('w',0,-h/2-.047,.23,w+.29,.115,.315,.018)
def gable(w,d,h,rise):
 for s in [-1,1]:
  add('n',[(s*w/2,h,-d/2),(s*w/2,h,d/2),(s*w/2,h+rise,0)],[(0,2,1) if s==1 else (0,1,2)])
  with at(s*(w/2+.024),h,0,s*pi/2):
   b('d',0,.065,0,d,.2,.17)
   for j in [-1,1]:span('f',(0,rise,0),(j*d/2,0,0),.14,.19)
   if rise>1.54:window(0,.777,0,1.05,.91)
   b('f',0,rise*.76,0,.151,rise*.47,.14)
def lantern(x,y,z):
 with at(x,y,z):
  b('i',0,.392,.18,.061,.061,.45)
  rad('i',0,.31,.35,.032,.226)
  disc('i',0,.184,.35,.188,.153,'y',.046,6)
  disc('l',0,-.022,.35,.115,.27,'y',.154,6)
  disc('i',0,-.175,.35,.083,.067,'y',.148,6)
  for i in range(6):
   a=i*pi/3
   span('i',(.119*cos(a),-.15,.35+.119*sin(a)),(.155*cos(a),.115,.35+.155*sin(a)),.017)
def chimney(x,y,z):
 b('s',x,y,z,.855,2.72,.925,.046)
 b('k',x,y+1.158,z,.987,.121,1.063,.026)
 b('s',x,y+1.329,z,1.034,.23,1.087,.033)
 for i in [-1,1]:disc('o',x+.221*i,y+1.594,z,.182,.365,'y',.139)
def house(x,z,w,d,h,turn):
 with at(x,0,z,turn,'Mill' if z==-1 else 'Shed' if z<0 else 'East' if x>0 else 'West'):
  H=h-.22
  b('n',0,H/2,0,w,H,d)
  gable(w,d,H,d*.366)
  roof(0,H-.467,0,w+1.22,d+1.36,(d+1.36)*.366,False)
  chimney(w*.267,H+d*.266,-.47)
  for s in [-1,1]:
   with at(0,0,s*d/2,0 if s==1 else pi):
    stones(0,0,0,w,.795,3)
    for i in [-1,1]:
     window(i*w*.302,1.742,.036,1.24,1.291,False,True)
     if H>4:window(i*w*.27,3.94,.034,1.373,1.13)
     b('f',i*(w/2-.077),H/2,0,.226,H,.211,.023)
     b('h',i*.777,1.173,.04,.173,2.35,.225)
    b('d',0,1.128,.076,1.478,2.26,.118)
    for i in range(7):b('g',(i-3)*.185,1.077,.154,.182,2.149,.063)
    b('h',0,2.308,.152,1.929,.186,.245)
    disc('q',.488,1.016,.207,.076,.082)
    lantern(-1.09,2.16,.055)
    b('f',0,2.712,.073,w,.171,.184,.018)
   with at(w/2*s,0,0,s*pi/2):
    stones(0,0,0,d,.795,3)
    for i in [-1,1]:
     window(i*d*.237,1.762,.034,1.332,1.31)
     if H>4:window(i*d*.237,3.954,.034,1.332,1.18)
    b('f',0,2.712,.073,d,.171,.184,.018)
house(-16.15,-1,7.49,6.61,5.28,0)
house(5.6,-15.96,6.5,5.36,3.62,0)
house(19.95,6.76,6,5.57,5.19,-pi/2)
house(-19.83,12.87,6.61,5.46,4.85,pi/2)


def basket(x,y,z,r):
 disc('f',x,y+r*.54,z,r*.774,r*1.08,'y',r)
 for j in range(6):disc('w' if j%3==0 else 'h',x,y+r*(.12+j*.181),z,r*(.83+.041*j),r*.157,'y',N=14)
 disc('d',x,y+r*1.074,z,r*.909,.019,'y')
def crate(x,z,y=0,w=.92,full=False):
 b('d',x,y+.041,z,w,.08,.729)
 for s in [-1,1]:
  for j in [-1,1]:b('f',x+s*(w/2-.064),y+.284,z+j*.301,.102,.576,.102)
  for j in range(3):
   b('h',x,y+.139+j*.167,z+s*.338,w,.141,.05,.009)
   b('h',x+s*w/2,y+.139+j*.167,z,.05,.141,.698,.009)
 if full:
  for j in range(5):b('w',x,y+.581,z+(j-2)*.145,w,.054,.142)
def awning(x,y,z,w):
 n=round(w/.422);step=w/n
 for i in range(n):
  a=x+(i+.5)*step-w*.5
  c='g' if i%2==0 else 'p'
  span(c,(a,y,z),(a,y-.5,z+2.47),step,.064)
  b(c,a,y-.56,z+2.45,step,.18,.076)
  disc(c,a,y-.605,z+2.455,step/2,.079,'z')
 for s in [-1,1]:
  b('h',x+s*(w/2-.057),1.386,z+2.369,.123,2.772,.129,.017)
  span('d',(x+s*(w/2-.057),y-.117,z),(x+s*(w/2-.057),y-.63,z+2.381),.118,.113)
 b('f',x,y-.54,z+2.355,w,.144,.114)
# The general store. The street and mill-facing walls have true openings.
with at(8.5,0,-1.5,0,'Shopfront'):
 b('n',0,4.38,0,10,2.68,7)
 b('n',4.86,1.52,0,.28,3.04,7)
 b('n',0,1.52,-3.377,10,3.04,.246)
 for x,delta in [(-1,1),(1,1)]:
  b('n',x*2.935,1.517,3.375,4.13,3.034,.25)
  stones(x*2.941,0,3.494,4.151,.781,3)
  for j in [-1,1]:b('f',x*(2.935+j*1.943),1.55,3.5,.219,3.1,.265,.024)
  window(x*2.781,1.716,3.51,1.73,1.25)
  window(x*3.059,4.409,3.513,1.383,1.525,False,True)
  span('f',(x*4.931,4.321,3.566),(x*4.005,5.465,3.566),.162,.185)
  b('f',x*4.873,4.427,3.57,.222,2.812,.223)
  with at(x*4.987,0,0,x*pi/2):
   window(-1.699,4.448,.055,1.636,1.342,False,True)
   window(1.699,4.448,.055,1.636,1.342,False,True)
   b('h',0,2.976,.06,7.26,.267,.24,.03)
   if x<0:
    b('n',0,.496,-.123,7,.993,.25)
    b('n',0,2.726,-.123,7,.652,.25)
    for i in [-1,1]:b('n',i*2.512,1.69,-.123,1.976,1.446,.25)
    window(0,1.695,0,3.024,1.44,True)
   else:
    window(0,1.79,0,1.75,1.443)
   stones(0,0,0,7,.755,3)
  for i in [0,1]:span('h',(x*1.52,3.12,3.62+i*.43),(x*.02,3.12,3.62+i*.43),.173,.159)
  span('f',(x*.913,2.173,3.56),(x*.913,3.05,4.219),.178,.175)
  lantern(x*1.046,2.385,3.59)
  awning(x*2.62,3.24,3.636,3.319)
 b('n',0,2.819,3.377,1.823,.546,.256)
 b('d',0,2.641,3.566,2.041,.224,.267,.031)
 b('h',0,3.066,3.566,10.28,.228,.248,.03)
 b('w',0,3.227,3.64,10.33,.093,.13)
 b('h',0,3.095,-3.539,10.21,.238,.202)
 b('f',0,3.06,0,9.6,.17,6.67)
 for j in range(25):b('h',0,.009,(j-12)*.26,9.5,.032,.256)
 for x in [-4,-2,0,2,4]:b('d',x,2.864,0,.192,.253,6.5,.02)
 # ribbons of warm stock, counter, shelves, packages
 for x in [-3.2,0,3.2]:
  b('f',x,1.392,-3.071,2.93,2.718,.124)
  for X in [-1.45,1.45]:b('h',x+X,1.361,-2.874,.132,2.71,.493)
  for j in range(5):
   y=.251+.501*j;b('w',x,y,-2.817,2.96,.095,.554)
   for k in range(7):
    xx=x+(k-3)*.378;h=U(.19,.401);c=C(['g','o','p','n','b'])
    if (j+k)%3:
     b(c,xx,y+.05+h*.5,-2.753,.316,h,.29,.017)
     b('p',xx,y+.05+h*.55,-2.6,.207,h*.378,.017)
     b('d',xx,y+.046+h,-2.753,.044,.015,.302)
    else:
     disc(c,xx,y+.205,-2.737,.136,.315,'y',.124)
     rad('q',xx,y+.37,-2.737,.135,.032)
  lantern(x,2.39,-2.404)
 b('b',.37,.439,-.224,5.45,.87,.794,.042)
 b('h',.37,.891,-.224,5.648,.103,.92,.03)
 for i in range(3):basket(i*1.171-.88,.951,-.162,.264)
 # shop facade dormer
 roof(0,5.246,0,11.34,8.46,3.203)
 gable(10,7,5.721,2.701)
 with at(0,3.273,3.13,-pi/2):
  b('n',0,1.189,0,2.635,2.378,3.009)
  gable(2.635,3.009,2.379,1.306)
  roof(0,2.119,0,3.526,3.825,1.687)
 window(0,4.504,4.475,1.433,1.36)
 chimney(3.298,7.981,-.89)
 # portico and open door
 with at(0,0,4.052,pi/2):roof(0,3.106,0,1.897,2.957,.782)
 with at(.792,0,3.247,1.42):
  b('b',.707,1.255,0,1.415,2.511,.104,.017)
  window(.707,1.739,.038,1.06,.973)
# Independent outdoor stalls with a free work surface
for x in [6,11]:
 b('f',x,.386,3.72,2.457,.771,.566,.024)
 for j in range(13):b('g' if x==6 else 'h',x+(j-6)*.186,.445,4.023,.18,.681,.039,.007)
 b('h',x,.825,3.72,2.54,.13,.68,.035)
 b('w',x,.72,4.065,2.5,.061,.054,.009)
 for s in [-1,1]:b('d',x+s*1.155,.388,4.037,.112,.764,.076,.014)
 basket(x-.965,.893,3.697,.186)
for x in [4.042,12.977]:crate(x,3.364)
# Scale, paper and brass bell
rad('q',11.922,.937,3.774,.138,.081);rad('i',11.922,1.081,3.774,.045,.29)
disc('q',11.922,1.237,3.774,.065,.083,'y',.236)
for j in range(5):b('p',6.817,.909+.021*j,3.755,.431,.015,.269)
# The wheel is a separate mesh, pivoting about X.
with at(-11.313,1.426,-1,0,'Waterwheel'):
 disc('d',0,0,0,.178,3.71,'x')
 for i in range(24):
  a=i*pi/12;B=a+pi/12
  for X in [-.557,.557]:
   span('f',(X,1.861*sin(a),1.861*cos(a)),(X,1.861*sin(B),1.861*cos(B)),.154,.273,.023)
   span('w',(X*1.105,1.791*sin(a),1.791*cos(a)),(X*1.105,1.791*sin(B),1.791*cos(B)),.086,.08)
   if i%2==0:
    span('h',(X,0,0),(X,1.845*sin(a),1.845*cos(a)),.177,.169,.019)
    disc('i',X*1.197,1.867*sin(a),1.867*cos(a),.049,.098,'x')
  span('h',(0,1.679*sin(a),1.679*cos(a)),(0,2.04*sin(a),2.04*cos(a)),1.254,.122,.018)
 disc('h',0,0,0,.379,1.596,'x')
 disc('i',0,0,0,.279,1.704,'x')
# Creek footbridge
for i in range(27):
 x=-12.9+i*.3
 b('h',x,-.013,-8,.292,.098,3.66,.012)
 for z in [-6.564,-9.436]:rad('i',x,.043,z,.025,.018,6)
for z in [-6.337,-9.663]:
 b('d',-9,-.236,z,8.172,.387,.209,.03)
 for x in [-12.88,-10.94,-9,-7.06,-5.12]:
  b('f',x,.255,z,.233,1.653,.236,.034)
  b('w',x,1.085,z,.274,.074,.27,.016)
  b('i',x,.979,z,.261,.073,.262)
 b('h',-9,.9,z,7.806,.147,.171,.023)
 b('f',-9,.377,z,7.806,.131,.115,.019)


# Gas station. Glazed red housings and dial bezels.
with at(-4.751,0,15.77,0,'Pumps'):
 roof(0,3.071,0,4.724,3.656,1.137)
 for x in [-1.748,1.748]:
  for z in [-1.237,1.237]:
   b('h',x,1.461,z,.227,2.922,.228,.033)
   for i in range(3):b('s',x,.124+i*.256,z,.477,.248,.479,.028)
   span('f',(x,2.181,z),(.54*x,2.91,z),.181,.167,.019)
  b('h',x,2.846,0,.223,.214,3.014,.022)
 for z in [-1.237,1.237]:b('f',0,2.838,z,3.877,.215,.217,.017)
 for x in [-.847,.616]:
  b('i',x,.12,.532,.767,.231,.638,.072)
  b('r',x,.843,.532,.694,1.441,.585,.09)
  b('r',x,1.587,.532,.72,.192,.592,.077)
  for s in [-1,1]:
   b('q',x,1.25,.532+s*.302,.551,.396,.054,.021)
   b('p',x,1.25,.532+s*.334,.485,.34,.034,.014)
   b('b',x,1.217,.532+s*.351,.352,.125,.014)
   b('q',x,.849,.532+s*.32,.233,.149,.05)
  rad('i',x,1.766,.532,.087,.204)
  disc('q',x,2.049,.532,.278,.142)
  disc('p',x,2.049,.532,.243,.177)
  disc('r',x,2.049,.532,.102,.188)
  prev=(x+.24,1.376,.58)
  for step in range(17):
   a=step/16*pi*1.74-.36
   P=(x+.493-.179*cos(a),.839+.563*sin(a),.537)
   span('i',prev,P,.039);prev=P
  span('i',(x+.347,1.237,.48),(x+.493,1.426,.48),.081)
 lantern(1.729,2.414,-1.377)
# Trading accessories, bench & shelter
with at(-1.185,0,7.701):
 for s in [-1,1]:
  b('i',s*.887,.222,0,.112,.444,.484,.024)
  span('i',(s*.887,.314,-.231),(s*.887,1.084,-.32),.074)
 for i in range(4):b('h',0,.489,-.216+i*.144,2.49,.079,.139,.016)
 for i in range(3):b('w',0,.689+i*.157,-.241-i*.016,2.49,.149,.068,.018)
with at(7.1,0,12.14):
 b('f',0,.725,-.632,3.116,1.45,.113)
 span('h',(0,1.692,-.778),(0,1.413,1.017),3.54,.11,.029)
 for s in [-1,1]:
  b('h',1.462*s,.757,.785,.14,1.514,.14,.01)
  b('h',1.462*s,.757,-.609,.14,1.514,.14,.01)
 basket(-.931,.01,-.082,.411)
 disc('j',.636,.082,.627,.135,.161,'y',.201)
 rad('t',.636,.165,.627,.151,.016)
 b('p',0,.039,.296,.889,.071,.79,.024)
for i in range(4):crate(3.177+i*.955,-12.593,0,.879,i%2==0)
crate(3.441,-12.586,.631,.75)
for x in [4.407,6.773]:basket(x,0,-12.291,.39)
with at(16,0,-3.833):
 b('d',0,.318,0,3.17,.636,.647)
 for i in range(4):b('f',0,.161*i+.118,.327,3.274,.142,.14,.016)
 b('w',0,.711,0,3.41,.103,.883,.031)
 b('d',0,.765,0,3.169,.022,.677)
for x in [14.711,16,17.289]:
 disc('o',x,.323,-5.682,.294,.646,'y',.443)
 rad('h',x,.629,-5.682,.469,.114)
 rad('d',x,.697,-5.682,.412,.024)
def fence(x,z,turn,L):
 with at(x,0,z,turn):
  count=round(L/2.136)
  for j in range(count+1):
   xx=L*j/count
   b('f',xx,.521,0,.19,1.041,.187,.03)
   b('h',xx,1.058,0,.216,.119,.212,.019)
  for y in [.393,.854]:b('h',L/2,y,0,L,.134,.109,.021)
for X in [-6.72,-11.94]:
 fence(X,18,pi/2,23.44) if X>-10 else fence(X,19,pi/2,15.84)
 fence(X,-10.39,pi/2,8.63)
fence(14.97,11.72,0,7.973);fence(17.753,-9.46,0,5.326)
fence(-4.234,-18.763,0,6.133)
for x,z in [(-4.855,8.29),(1.994,-5.413),(14.411,5.554),(-13.183,-11.687)]:
 disc('i',x,1.587,z,.093,3.169,'y',.055)
 for y,r,h in [(.244,.182,.488),(.538,.147,.104),(2.464,.097,.108),(3.134,.118,.129)]:rad('i',x,y,z,r,h)
 span('i',(x,2.591,z),(x+.406,3.168,z),.054)
 b('i',x+.29,3.169,z,.758,.079,.073)
 with at(x+.54,2.556,z-.436):lantern(0,.187,0)

layer='Village'
# Iron door hardware, draped window panels and hanging mugs at hand height.
with at(9.292,0,1.747,1.42):
 for x in [.147,1.273]:
  b('h',x,1.201,-.071,.105,2.403,.045)
 for y in [.147,1.024,2.38]:
  b('h',.707,y,-.074,1.12,.099,.047)
 for s in [-1,1]:
  b('q',1.261,.978,s*.082,.08,.212,.044,.01)
  disc('q',1.261,1.006,s*.135,.048,.083)
for x in [6,11]:
 for s in [-1,1]:
  for j in range(3):
   b('h',x+s*1.146,.196+j*.202,4.087,.122,.141,.05)
   disc('q',x+s*1.146,.196+j*.202,4.116,.025,.013,'z',N=8)
 for j in [-1,0,1]:
  b('d',x+j*.472,2.401,2.231,.039,.126,.053)
  b('g',x+j*.472,2.557,2.229,.172,.192,.067)
  b('q',x+j*.472,2.521,2.269,.104,.038,.019)
 # Rolled edge at the window and scalloped cloth
 b('w',x,2.394,2.186,1.78,.121,.182,.012)
 for j in range(11):
  dx=j*.144-.72
  b('p',x+dx,2.242,2.241,.144,.214,.06)
  disc('p',x+dx,2.144,2.244,.073,.062,'z',N=8)
 for i in range(3):
  for s in [-1,1]:
   b('p',x+s*(.771-.046*i),1.685,2.237+.012*i,.055,1.042,.069)
 # shop stamp plates
 for dx in [-1.1,1.1]:disc('q',x+dx,.752,4.099,.027,.032,'z',N=8)
# Tiled clock with an hour hand tucked beneath the shop lintel.
disc('d',8.5,3.747,3.341,.368,.152)
disc('q',8.5,3.747,3.426,.339,.042)
disc('p',8.5,3.747,3.452,.313,.023)
for j in range(12):
 a=j*pi/6
 span('f',(8.5+.244*sin(a),3.747+.244*cos(a),3.468),(8.5+.292*sin(a),3.747+.292*cos(a),3.468),.019,.012)
for j,size in [(2,.227),(10,.165)]:
 a=j*pi/6
 span('i',(8.5,3.747,3.471),(8.5+size*sin(a),3.747+size*cos(a),3.471),.028,.012)
disc('q',8.5,3.747,3.485,.032,.019)
# Gauge faces, knobs, meter bank and nozzle holster
for x in [-5.598,-4.135]:
 z=16.302
 for s in [-1,1]:
  b('p',x,1.326,z+s*.368,.279,.025,.012)
  for side in [-1,1]:
   disc('q',x+side*.259,.469,z+s*.309,.035,.034,'z',N=8)
   disc('i',x+.191*side,.944,z+.327*s,.067,.052,'z',N=10)
   disc('q',x+.191*side,.944,z+.354*s,.049,.02,'z',N=10)
  for j in range(3):b('d',x,.524+.066*j,z+s*.31,.405,.024,.031)
  for j in range(9):
   a=pi*j/8
   span('r',(x+.174*cos(a),2.049+.174*sin(a),z+s*.098),(x+.214*cos(a),2.049+.214*sin(a),z+s*.098),.014,.01)
  b('r',x,1.91,z+s*.098,.176,.028,.015)
 disc('q',x,2.049,z,.061,.217,'z',N=12)
 b('d',x+.381,1.271,z,.076,.158,.263,.023)
 span('q',(x+.356,1.308,z-.068),(x+.464,1.449,z-.068),.037)
 span('b',(x+.464,1.449,z-.068),(x+.572,1.279,z-.068),.052)
# Bench hardware and a daubed coat of paint worn to the timber.
for x in [-2.072,-.298]:
 for j in range(3):disc('i',x,.689+j*.157,7.496-j*.016,.025,.017,'z',N=8)
 for j in range(4):rad('i',x,.531,7.485+j*.144,.019,.016,8)
# Tool shed. Stone step, pegboard, hand-cart wheel and a deep lean-to roof.
with at(5.2,0,-12.974):
 span('h',(0,2.74,-.49),(0,2.349,1.49),6.72,.152,.024)
 for x in [-3.1,3.1]:
  b('f',x,1.165,1.237,.18,2.33,.181,.022)
  span('h',(x,1.69,1.218),(x*.814,2.306,1.221),.11)
 for i in range(9):span('d',((i-4)*.722,2.643,-.491),((i-4)*.722,2.232,1.485),.113,.135)
 b('f',0,2.194,1.353,6.553,.171,.169)
 for i in range(8):
  x=-2.61+i*.637
  span('i',(x,1.791,.21),(x,1.43,.596),.038,.032)
  b('w',x,1.459,.616,.33,.134,.027)
  b('d',x,1.467,.636,.157,.024,.021)
 with at(2.293,.523,.775,.083):
  disc('f',0,0,0,.116,.193,'z',N=10)
  for i in range(16):
   a=i*pi/8;t=a+pi/8
   span('d',(.472*sin(a),.472*cos(a),0),(.472*sin(t),.472*cos(t),0),.072,.076)
   if i%2==0:span('h',(0,0,0),(.472*sin(a),.472*cos(a),0),.041)
# Garden tools and the little animal shelter.
for x in [14.516,17.484]:
 b('f',x,.386,-3.385,.115,.769,.117,.012)
 disc('q',x,.582,-3.317,.025,.021,'z',N=8)
for x in [5.64,8.56]:
 span('f',(x,.756,12.934),(x,1.469,12.548),.095)
for j in range(14):b('w',5.649+j*.221,.721,11.628,.216,1.433,.124)
for i in range(5):b('g',7.1,.078,12.103+i*.034,.817,.01,.017)

scene=bpy.context.scene
mats={}
for (section,kind),(vs,fs,cs,uvs) in data.items():
 if kind not in mats:
  mat=bpy.data.materials.new(kind);mat.use_nodes=True
  node=mat.node_tree.nodes.get('Principled BSDF')
  node.inputs['Roughness'].default_value=.86
  vcol=mat.node_tree.nodes.new('ShaderNodeVertexColor');vcol.layer_name='Wash'
  mat.node_tree.links.new(vcol.outputs['Color'],node.inputs['Base Color'])
  mats[kind]=mat
 m=bpy.data.meshes.new(kind);m.from_pydata(vs,[],fs);m.update()
 mesh=bpy.data.objects.new(section+'_'+kind,m);scene.collection.objects.link(mesh);m.materials.append(mats[kind])
 if kind=='timber':
  uv=m.uv_layers.new()
  for i,lp in enumerate(m.loops):uv.data[i].uv=uvs[lp.vertex_index]
 attr=m.color_attributes.new(name='Wash',type='BYTE_COLOR',domain='POINT')
 attr.data.foreach_set('color',[n for c in cs for n in c])
bpy.ops.wm.save_as_mainfile(filepath=str(root/'town.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'town.glb'),export_vertex_color='MATERIAL',export_yup=True)




