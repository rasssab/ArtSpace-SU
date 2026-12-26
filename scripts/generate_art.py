"""Original generative digital artworks; run with Pillow and NumPy if regenerating."""
from pathlib import Path
from PIL import Image, ImageDraw
import math, random
import numpy as np
OUT=Path(__file__).parent.parent/'client'/'assets'
W,H=700,850
rng=random.Random(2026)
def rgb(c): return tuple(int(c[i:i+2],16) for i in (0,2,4))
def canvas(c):
    im=Image.new('RGB',(W,H),rgb(c));return im,ImageDraw.Draw(im)
def color(c): return rgb(c)
def save(im,name,grain=7):
    a=np.array(im).astype(np.int16)
    nr=np.random.default_rng(sum(map(ord,name)))
    noise=nr.normal(0,grain,(H,W,1))
    a=np.clip(a+noise,0,255).astype(np.uint8)
    Image.fromarray(a).save(OUT/(name+'.jpg'),quality=87,optimize=True)
def poly(d,pts,c):d.polygon(pts,fill=color(c))
def circle(d,x,y,r,c):d.ellipse((x-r,y-r,x+r,y+r),fill=color(c))
def line(d,pts,c,width=2):d.line(pts,fill=color(c),width=width,joint='curve')
# Desert waves, layered painted paper
im,d=canvas('e8a96c')
circle(d,488,210,132,'f7d794')
layers=[('d17748',340,54,.008),('a5402b',420,65,.007),('f0bf7e',525,74,.006),('a95b39',630,70,.008),('4b3635',731,58,.009)]
for n,(c,y,amp,f) in enumerate(layers):
    pts=[(x,y+math.sin(x*f+n*.62)*amp+math.sin(x*.014+n)*15) for x in range(-5,W+6,3)]
    poly(d,pts+[(W,H),(0,H)],c)
    for off in [12,23,35]:
        line(d,[(x,yy+off) for x,yy in pts],['dca270','a76a51','e7ad70','bd8058','775b51'][n],1)
save(im,'dune-echo',9)
# Blue architecture
im,d=canvas('d7d9cf')
d.rectangle((0,0,700,535),fill=color('c0c9c4'))
d.rectangle((0,535,700,850),fill=color('929c91'))
poly(d,[(0,205),(227,135),(227,708),(0,780)],'234b68')
poly(d,[(227,135),(536,225),(536,708),(227,708)],'3d7496')
poly(d,[(536,225),(700,159),(700,781),(536,708)],'153343')
# arch aperture, geometric sunlight
d.rectangle((309,421,450,708),fill=color('102c3c'));d.ellipse((309,343,450,485),fill=color('102c3c'))
poly(d,[(450,708),(536,708),(700,810),(560,850)],'d7b88a')
circle(d,535,120,64,'c78b53')
for i in range(10):line(d,[(18+i*19,244-i*5),(18+i*19,756-i*5)],'315c75',1)
save(im,'blue-pavilion',5)
# Botanical signal in graphic black/cream
im,d=canvas('242c28')
for i in range(12):
    x=80+i*48
    y=650-int(120*math.sin(i*.39))
    pts=[(350,760),(x,y),(x+23,180+int(55*math.cos(i*.6)))]
    line(d,pts,'b1a98c',3)
    for j in range(6):
        t=.16+j*.125; xx=350+(x-350)*t;yy=760+(y-760)*t
        side=(-1)**j
        poly(d,[(xx,yy),(xx+side*85,yy-40),(xx+side*40,yy-71)],'a5aa80' if j%2 else '71896f')
    circle(d,x+23,180+int(55*math.cos(i*.6)),12+(i%3)*5,'e4a978')
circle(d,548,117,72,'c76d55')
save(im,'botanical-signal',8)
# luminous color field with moon and water
im,d=canvas('23263e')
for y in range(H):
    t=y/H;a=rgb('292e50');b=rgb('a48185');v=tuple(int(a[i]*(1-t)+b[i]*t) for i in range(3))
    d.line((0,y,W,y),fill=v)
circle(d,370,285,124,'f0c2a5')
poly(d,[(0,517),(120,370),(240,523),(351,442),(445,505),(604,340),(700,493),(700,850),(0,850)],'30384a')
d.rectangle((0,548,700,850),fill=rgb('3b465b'))
for i in range(64):
    y=rng.randint(553,845);x=rng.randint(0,W);w=rng.randint(15,150)
    c=rng.choice(['5d6675','7e7783','a08080','d3a49a','414e63'])
    if x<245 or x>490:c=rng.choice(['51596e','667084','3a485c'])
    line(d,[(x,y),(min(W,x+w),y)],c,rng.randint(1,4))
save(im,'nocturne',6)
# Soft geometry: balanced contemporary print
im,d=canvas('eee4ce')
d.rectangle((66,79,633,770),fill=rgb('dfd3b9'))
d.rectangle((99,120,378,698),fill=rgb('cb7859'))
d.ellipse((248,120,620,490),fill=rgb('2d5551'))
d.rectangle((378,490,602,698),fill=rgb('d3a54f'))
d.pieslice((98,421,378,700),180,360,fill=rgb('eadac0'))
d.arc((178,218,586,627),20,310,fill=rgb('312e2c'),width=8)
circle(d,456,328,47,'e4c485')
save(im,'soft-geometry',6)
# Red topographic print
im,d=canvas('a73d33')
for i in range(22):
    r=25+i*17
    pts=[(365+math.cos(t)*r*(1+.11*math.sin(t*5+i*.1)),429+math.sin(t)*r*(1.35+.09*math.cos(t*3))) for t in np.linspace(0,2*math.pi,210)]
    line(d,pts,['f1c397','da8e68','702e36','d27052'][i%4],2+i%3)
circle(d,365,430,29,'edc6a1')
save(im,'red-contours',7)
# Olive ridge and cloud
im,d=canvas('c7c5a4')
circle(d,145,190,103,'edddbc')
for i in range(175):
    x=rng.randint(0,W);y=rng.randint(30,330)
    line(d,[(x,y),(x+rng.randrange(10,70),y)],'d8d5b9',1)
for idx,(base,cl) in enumerate([(366,'a0a087'),(442,'778c72'),(535,'647864'),(650,'405848'),(745,'263f35')]):
    pts=[(x,base-60*math.sin(x*.006+idx*.37)-42*math.sin(x*.012+idx*.72)) for x in range(-5,706,5)]
    poly(d,pts+[(W,H),(0,H)],cl)
    for k in range(35):
        x=rng.randrange(0,W);y=int(base-60*math.sin(x*.006+idx*.37)-42*math.sin(x*.012+idx*.72)+rng.randint(5,80))
        line(d,[(x,y),(x+12,y+15)],['aaa88e','8e9b80','768671','526850','3b5041'][idx],2)
save(im,'olive-ridge',9)
# Ochre still life
im,d=canvas('b7a180')
d.rectangle((0,572,W,H),fill=rgb('735948'))
poly(d,[(40,594),(560,540),(700,610),(700,850),(0,850)],'9f7a59')
d.ellipse((102,650,616,744),fill=rgb('544a3e'))
d.ellipse((220,318,476,682),fill=rgb('cfb58e'))
d.rectangle((280,276,410,426),fill=rgb('cfb58e'))
d.ellipse((280,257,410,300),fill=rgb('71624f'))
for i in range(13):
    xx=350+int(108*math.cos(i*.47)); yy=145+int(82*math.sin(i*.72))
    line(d,[(345,283),(xx,yy)],'495f45',4)
    for j in [-1,1]:
        d.ellipse((xx+j*21-19,yy-20,xx+j*21+19,yy+20),fill=rgb('647b51'))
circle(d,525,652,62,'d07b47')
circle(d,145,680,42,'dc9f56')
save(im,'still-life',8)
# abstract lavender orbital
im,d=canvas('302b49')
for i in range(230):
    x=rng.randrange(W);y=rng.randrange(H);circle(d,x,y,rng.choice([1,1,2]),'9f9bb4')
for i in range(14):
    pts=[]
    for t in np.linspace(0,math.pi*2,240):
        x=350+(235-i*8)*math.cos(t);y=425+(186+i*7)*math.sin(t)
        ang=.35+i*.085
        pts.append((350+(x-350)*math.cos(ang)-(y-425)*math.sin(ang),425+(x-350)*math.sin(ang)+(y-425)*math.cos(ang)))
    line(d,pts,['cea2b8','ac9cca','6a729c','e5c5b3'][i%4],2)
circle(d,350,425,87,'d6abbd');circle(d,329,405,55,'e4bdc8')
save(im,'orbital',5)
