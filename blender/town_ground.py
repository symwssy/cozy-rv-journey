"""Bake a single colour wash for the grass, cobbled lanes and dirt paths."""
import random
import numpy as np
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
out=Path(__file__).resolve().parent.parent/'game/public/town';R=random.Random(19)
U=R.uniform
N=2048;S=N/64
def xy(x,z):return (int(N/2+x*S),int(N/2+z*S))
def noise(n):
 return np.asarray(Image.fromarray(rng.integers(0,256,(n,n),dtype=np.uint8)).resize((N,N),Image.Resampling.BICUBIC),dtype='float32')/128-1
rng=np.random.default_rng(1424)
routes=Image.new('L',(N,N));p=ImageDraw.Draw(routes)
for w,pts in [
 (5,[(-33,19),(33,19)]),(5.2,[(0,19),(-1,14),(1.4,10),(2.6,8),(5.7,6.2),(9,5.7),(13,5.7),(15.9,4.2),(16,1.4),(15.8,-1.3)]),
 (3.1,[(16,4),(18,-1),(18.6,-5.6),(16,-9),(11,-10.5),(7,-10.8),(3,-10.5),(-5,-8),(-15,-8),(-19,-7),(-26,-3)]),
 (2.85,[(0,12),(-3,11),(-4.2,9.6),(-5,5),(-4.2,.6),(-5,-4),(-5,-9),(-3,-14),(-3,-24)]),
 (2.2,[(-4,3),(1,5),(4,6)]),(2.5,[(4.2,8),(6,10),(7.5,12.8)]),
 (2.6,[(-14,-7),(-13,-4),(-13,3),(-15,4),(-16,9),(-15,15),(-14,19)]),
 (2,[(5,-11),(5,-17)]),(3.46,[(8.5,3),(8.5,6)])]:
 pts=[xy(*v) for v in pts]
 p.line(pts,fill=255,width=int(w*S),joint='curve')
 for u,v in pts:
  t=int(w*S*.495);p.ellipse((u-t,v-t,u+t,v+t),fill=255)
for x,z,a,b in [(8.5,2.9,11,4.7),(-4.6,15.8,4.7,3.38),(16,-3.7,5,3),(0,16.5,10,3)]:
 p.rectangle([xy(x-a/2,z-b/2),xy(x+a/2,z+b/2)],fill=255)
m=np.array(routes.filter(ImageFilter.GaussianBlur(10)),dtype='float32')/255
low,mid,small,grain=noise(20),noise(150),noise(700),noise(2048)
dirt=np.clip((m+mid*.076+small*.109-.31)*2.7,0,1)
brush=low*16+mid*15+small*13+grain*5
gleam=brush+np.clip(1-np.abs(m-.7)*8,0,1)*-22
rgb=[(a+brush)*(1-dirt)+(b+gleam)*dirt for a,b in zip([146,173,69],[217,183,134])]
tex=Image.fromarray(np.stack(rgb,axis=-1).clip(0,255).astype('uint8'))
p=ImageDraw.Draw(tex,'RGBA')
for j in range(78000):
 x,z=R.randrange(N),R.randrange(N);r=U(1,4)
 if dirt[z,x]>.54:
  color=R.choice([(122,78,42,46),(253,244,185,80),(137,101,70,82)])
  p.ellipse((x-r,z-r*.53,x+r,z+r*.56),fill=color)
 else:
  p.line((x,z,x+U(-3,3),z-r),fill=R.choice([(63,113,56,104),(242,234,128,138)]),width=2)
for x,z,nx,nz in [(8.5,3.4,18,7),(-4.75,15.665,8,9),(0,16.266,6,3),(16,-3.33,8,6)]:
 for j in range(nz):
  for i in range(nx):
   u,v=xy(x+(i-nx/2+j%2*.34)*.611,z+(j-nz/2)*.397)
   t=R.randint(-12,16)
   p.rounded_rectangle((u,v,u+18,v+11),radius=2,fill=(192+t,164+t,130+t,207),outline=(251,234,201,125))
ao=Image.new('L',(N,N));p=ImageDraw.Draw(ao)
for x,z,w,d in [(8.5,-1.5,10.6,7.8),(6,3.77,2.68,.7),(11,3.77,2.68,.7),(-16,-1,8,7.1),(19.95,6.76,6,6.6),(5.6,-15.96,7,6),(-19.83,12.87,6,7.2),(7.1,12.21,3.25,1.7),(-1.1,7.7,2.6,.65),(-4.7,16.28,2.8,.81),(16,-3.8,3.25,.75),(-9,0,4.85,55)]:
 p.rectangle([xy(x-w/2,z-d/2),xy(x+w/2,z+d/2)],fill=117)
for x,z,r in [(-1.13,6.32,2.05),(12.5,10,2.3),(-5.2,-4,1.77),(-13.82,-5.5,2.2),(1,-14,2)]:
 p.ellipse([xy(x-r,z-r),xy(x+r,z+r)],fill=85)
tex=Image.composite(Image.new('RGB',(N,N),(37,35,24)),tex,ao.filter(ImageFilter.GaussianBlur(12)))
tex.save(out/'lane.jpg',quality=90,optimize=True)
# Fine tileable wood grain.
board=Image.new('RGB',(512,512),(245,235,211));p=ImageDraw.Draw(board,'RGBA')
for i in range(380):
 y=U(-5,517);w=R.randrange(1,5)
 p.line([(j,y+np.sin((j+y)*np.pi/256)*2.7+np.sin(j*np.pi/128)*1.8) for j in range(0,513,12)],fill=R.choice([(111,56,27,38),(203,127,45,31),(255,246,211,83)]),width=w)
board.save(out/'grain.jpg',quality=91)

