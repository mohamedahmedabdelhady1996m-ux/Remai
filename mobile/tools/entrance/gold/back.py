# the quiet room behind the pages: the entrance's own photograph of it, dim, with a trace of the shaft
from PIL import Image
import numpy as np
P='/home/user/remai/mobile/apps/buyer/'
for n,box,end in(('tall',(50,137,850,1562),''),('wide',(120,20,1480,685),'-wide')):
    a=np.asarray(Image.open(P+f'public/gold-room-{n}.webp').convert('RGB').crop(box),float)/255
    a=a*a;h,w=a.shape[:2]
    c=(a[...,0]*.85+a[...,1]*.45)[...,None]*np.array([.150,.106,.070])*.62+a[...,2][...,None]*np.array([1,.66,.34])*.040+np.array([.0030,.0026,.0022])
    c*=1-.30*np.linspace(0,1,h)[:,None,None]
    o=np.clip(c,0,1)**.5*255+np.random.rand(h,w,1)*1.6-.8
    Image.fromarray(np.clip(o,0,255).astype('uint8')).save(P+f'assets/room{end}.webp',quality=88,method=6)
