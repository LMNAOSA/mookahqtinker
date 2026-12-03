#!/usr/bin/env python3
"""One-off fixes to the yard master, applied 2026-11-25. Kept for the record: do not rerun on the patched master.

    python3 scripts/patch-yard-master-2026-11-25.py <unpatched master.jpg> <out.jpg>

1. The HQ gable letter: the generated M (and its cast shadow) is taken out of the cladding and the real
   Mooka Boys mark (media-originals/brand/mooka-m-mask.png, from Lee's merch deck) is set in its place as a
   rusted steel letter standing off the boards, lit from the left like the rest of the yard.
2. The boxing bag stand: the stand outside the Shed had no arm while the bag hung from the Shed ceiling. The
   post is carried up, an arm and a brace added, and the bag's swivel hangs from the arm tip.
After running it, run scripts/bake-yard-overlays.py (sky mask, windmill, night glow for the new M) and
scripts/prepare-compound-scene.mjs.
"""
import sys
import cv2, numpy as np

src, dst = sys.argv[1], sys.argv[2]
im = cv2.imread(src).astype(np.float32); H, W = im.shape[:2]

# 1. The M
# old M (traced outline) and its cast shadow, generously
MP=[(38,85),(75,85),(115,150),(158,85),(195,82),(193,230),(163,230),(163,130),(118,182),(68,130),(68,230),(38,230)]
MP=np.float32([(1348.5+x/2,445.4+y/2) for x,y in MP])
old=np.zeros((H,W),np.uint8); cv2.fillPoly(old,[np.int32(np.round(MP))],255)
hole=old.copy()
for dx in range(0,9):
    for dy in range(0,7):
        hole=np.maximum(hole,np.roll(np.roll(old,dy,0),dx,1))
hole=cv2.dilate(hole,np.ones((5,5),np.uint8))
ys,xs=np.where(hole>0); y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max()
print('hole',x0,x1,y0,y1)
out=im.copy()
for x in range(x0,x1+1):
    col=np.where(hole[:,x]>0)[0]
    if len(col)==0: continue
    t,b=col.min(),col.max()
    mt=np.median(im[t-5:t-1,x],0); mb=np.median(im[b+2:b+5,x],0)
    for y in range(t,b+1):
        f=(y-t+1)/(b-t+2)
        out[y,x]=mt*(1-f)+mb*f
# soften the fill seams a touch horizontally to keep ribs but lose stripe noise
fill=cv2.GaussianBlur(out,(0,0),sigmaX=0.4,sigmaY=1.0)+np.random.default_rng(3).standard_normal(out.shape).astype(np.float32)*2.5
hm=cv2.GaussianBlur(hole.astype(np.float32)/255,(0,0),1.2)[...,None]
out=im*(1-hm)+fill*hm
# the real mark, from Lee's merch deck
mk=cv2.imread('media-originals/brand/mooka-m-mask.png',cv2.IMREAD_GRAYSCALE).astype(np.float32)/255
mh=80.0; mw=mh*mk.shape[1]/mk.shape[0]
cx,top_y=1406.0,482.5
S=4
big=cv2.resize(mk,(int(round(mw*S)),int(round(mh*S))),interpolation=cv2.INTER_AREA)
canvas=np.zeros((H*0+200*S,200*S),np.float32)  # local canvas origin at (cx-100, top_y-60)
ox,oy=int(round((cx-mw/2-(cx-100))*S)),int(round((top_y-(top_y-60))*S))
canvas[oy:oy+big.shape[0],ox:ox+big.shape[1]]=big
def down(a): return cv2.resize(a,(200,200),interpolation=cv2.INTER_AREA)
face=down(canvas)
shift=lambda a,dx,dy: cv2.warpAffine(a,np.float32([[1,0,dx],[0,1,dy]]),(a.shape[1],a.shape[0]))
side=np.clip(down(np.maximum.reduce([shift(canvas,k,k*0.8) for k in range(1,13)]))-face,0,1)   # 2 px extrusion, down-right
shadow=cv2.GaussianBlur(down(shift(canvas,22,16)),(0,0),1.8)
LX,LY=int(cx-100),int(top_y-60)
reg=out[LY:LY+200,LX:LX+200]
reg*=1-0.5*shadow[...,None]*(1-face[...,None])
# rusted steel face: old M's palette, mottled, lit from the left
rng=np.random.default_rng(7)
n=cv2.GaussianBlur(rng.standard_normal((200,200)).astype(np.float32),(0,0),1.3)*0.5+cv2.GaussianBlur(rng.standard_normal((200,200)).astype(np.float32),(0,0),4)*1.5
base=np.array([27,51,117],np.float32)  # BGR median of the old letter
yy=np.linspace(1.12,0.92,200)[:,None,None]
facecol=base[None,None,:]*(1.05+0.12*n[...,None])*yy
# bevel: left/top edges catch the sun
gx=cv2.Sobel(face,cv2.CV_32F,1,0,ksize=3); gy=cv2.Sobel(face,cv2.CV_32F,0,1,ksize=3)
lit=np.clip((gx+gy)*0.3,0,1); dark=np.clip(-(gx+gy)*0.3,0,1)
facecol=facecol*(1+0.7*lit[...,None]-0.35*dark[...,None])
sidecol=base[None,None,:]*0.42
reg[:]=reg*(1-side[...,None])+sidecol*side[...,None]
reg[:]=reg*(1-face[...,None])+facecol*face[...,None]
out[LY:LY+200,LX:LX+200]=reg

# 2. The boxing bag stand
im = out
S=8; X0,Y0,WW,HH=2530,690,110,140   # local window
def P(x,y): return (int(round((x-X0)*S)),int(round((y-Y0)*S)))
lit=np.array([66,98,148],np.float32); mid=np.array([44,64,98],np.float32); dark=np.array([16,24,38],np.float32)
layers=[]  # (mask, colour)
def bar(a,b,w,litside):
    # a square tube from a to b, width w px: lit half and dark half split along its length
    a=np.float32(a); b=np.float32(b); d=b-a; n=np.float32([-d[1],d[0]])/np.linalg.norm(d)
    if litside=='left' and n[0]>0: n=-n
    if litside=='top' and n[1]>0: n=-n
    h=w/2
    q1=[a+n*h,b+n*h,b,a]; q2=[a,b,b-n*h,a-n*h]; edge=[a+n*h*1.0,b+n*h*1.0,b+n*h*0.55,a+n*h*0.55]
    edge=[a+n*h*1.0,b+n*h*1.0,b+n*h*0.72,a+n*h*0.72]
    for q,c in ((q2,dark),(q1,mid),(edge,lit)):
        m=np.zeros((HH*S,WW*S),np.uint8)
        cv2.fillPoly(m,[np.int32([P(*p) for p in q])],255,lineType=cv2.LINE_AA)
        layers.append((m,c))
# post: continue the existing one up from y 808 to the arm (lit face to the left)
bar((2614.6,812),(2614.0,722),6.0,'left')
# arm: rises toward the bag, lit on top
bar((2618,726),(2552,707),5.0,'top')
# brace from the post to the arm
bar((2614.5,772),(2589,717),3.2,'left')
# hook and chain from the arm tip to the bag's swivel
bar((2557,709),(2557,722),1.6,'left')
cmp=im[Y0:Y0+HH,X0:X0+WW].copy()
# the old ceiling chain above the swivel: paint it out from the wall either side
for y in range(699-Y0,708-Y0):
    l=cmp[y,2551-X0].copy(); r=cmp[y,2563-X0].copy()
    for x in range(2552-X0,2563-X0):
        f=(x-(2551-X0))/12; cmp[y,x]=l*(1-f)+r*f
for m,c in layers:
    a=cv2.resize(m.astype(np.float32)/255,(WW,HH),interpolation=cv2.INTER_AREA)
    a=cv2.GaussianBlur(a,(0,0),0.45)
    cmp=cmp*(1-a[...,None])+c*a[...,None]
out=im.copy(); out[Y0:Y0+HH,X0:X0+WW]=cmp

cv2.imwrite(dst, np.clip(out, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
