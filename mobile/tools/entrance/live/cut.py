import sys
import numpy as np,pickle
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS=None
im=Image.open(sys.argv[1]).convert('RGB')
X0,Y0,X1,Y1=600,340,5560,5640;W=2480;k=W/(X1-X0);H=round((Y1-Y0)*k);c=im.crop((X0,Y0,X1,Y1)).resize((W,H),Image.LANCZOS)
O=pickle.load(open('/tmp/remai-mark/outline.pkl','rb'))
S=2;m=np.zeros((H*S,W*S),bool)
for l in O:
    l=sorted(l,key=lambda q:-np.ptp(q[0],0).prod());a=Image.new('L',(W*S,H*S));d=ImageDraw.Draw(a)
    for i,(p,_) in enumerate(l): d.polygon([tuple(v) for v in ((np.asarray(p)*5000/1500+[700-X0,300-Y0])*k*S)],fill=0 if i else 255)
    m|=np.asarray(a)>0
mark=Image.fromarray((m*255).astype('uint8')).resize((W,H),Image.BOX)
a=np.asarray(c).max(2).astype('f4')/255;cut=round((3950-Y0)*k)
s=nd.gaussian_filter(a,1.2)>.2;s[:cut]=0;s=nd.binary_closing(s,iterations=4)
lab,n=nd.label(~s);sz=nd.sum(~s,lab,range(1,n+1))
for i,v in enumerate(sz,1):
    if v<500: s[lab==i]=1
lab,n=nd.label(s);sz=nd.sum(s,lab,range(1,n+1))
for i,v in enumerate(sz,1):
    if v<200: s[lab==i]=0
g=nd.gaussian_filter(s.astype('f4'),1.3);name=Image.fromarray((np.clip((g-.5)*1.8+.5,0,1)*255).astype('uint8'))
out={}
for nm,al in(('mark',mark),('name',name)):
    r=c.copy();r.putalpha(al);out[nm]=r
D='/home/user/remai/mobile/apps/buyer/public/'
for nm,r in out.items():
    for t,w in(('-s',800),('',1240),('-l',2100)):
        q=r.resize((w,round(H*w/W)),Image.LANCZOS);f=D+'logo-'+nm+t+'.webp';q.save(f,quality=84,method=6,alpha_quality=95)
# the same gold with the light right on it
b=np.asarray(c).astype('f4')/255;L=b.max(2,keepdims=True);b=1-(1-b)*(1-b*np.array([1,.93,.72])*(.35+.9*L**2));b=np.clip(b*1.12,0,1)
al=np.maximum(np.asarray(mark),np.asarray(name));r=Image.fromarray(np.dstack([(b*255).astype('uint8'),al]),'RGBA');r.resize((760,round(H*760/W)),Image.LANCZOS).save(D+'logo-lit.webp',quality=72,method=6)
bb=out['mark'].getchannel('A').getbbox();print('mark box in crop',[v/W for v in bb],'crop h/w',H/W)
t=out['mark'].crop(bb);t=t.resize((264,round(264*t.height/t.width)),Image.LANCZOS);print(t.size);t.save('/tmp/remai-mark/mark-small.webp',quality=92,method=6)
bg=Image.new('RGB',(W,H),(110,8,30))
for r in out.values(): bg.paste(r,(0,0),r)
bg.resize((1000,round(H*1000/W)),Image.LANCZOS).save('/tmp/remai-mark/p.jpg',quality=90);bg.crop((700,900,1700,1500)).save('/tmp/remai-mark/p2.jpg',quality=92)
