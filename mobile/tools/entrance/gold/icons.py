from PIL import Image,ImageFilter
import numpy as np
f=Image.open('/tmp/r/q-full.png').convert('RGB');a=Image.open('/tmp/r/q-alpha.png').split()[3];f.putalpha(a);m=f.crop((192,128,2292,1707));m=m.crop(m.getbbox());A='assets/';P='public/'
def fit(w):return m.resize((w,round(w*m.height/m.width)),Image.LANCZOS)
fit(330).save(A+'mark-small.webp',quality=92,method=6);fit(720).save(A+'mark.webp',quality=90,method=6)
def tile(n,k,bg=True):
    y,x=np.mgrid[0:n,0:n]/n-.5;r=np.sqrt(x*x+(y+.08)**2);g=np.clip(1-r*1.5,0,1)[...,None]**1.6;im=np.array([9,7,6])+g*np.array([44,33,22])+np.random.default_rng(1).normal(0,.6,(n,n,1));o=Image.fromarray(np.clip(im,0,255).astype('u1')).convert('RGBA') if bg else Image.new('RGBA',(n,n),(0,0,0,0))
    q=fit(int(n*k));x0,y0=(n-q.width)//2,(n-q.height)//2
    if bg:
        sh=Image.new('L',(n,n),0);sh.paste(q.getchannel('A'),(x0+n//90,y0+n//50));o.paste((0,0,0),(0,0),sh.filter(ImageFilter.GaussianBlur(n/60)).point(lambda v:int(v*.8)))
    o.alpha_composite(q,(x0,y0));return o
b=tile(1024,.80).convert('RGB');b.save(A+'icon.png');[b.resize((n,n),Image.LANCZOS).save(P+f'icon-{n}.png') for n in(180,512)];tile(1024,.72).convert('RGB').resize((512,512),Image.LANCZOS).save(P+'icon-512.png');b.resize((192,192),Image.LANCZOS).save(P+'icon-192.png');b.resize((96,96),Image.LANCZOS).save(A+'favicon.png')
tile(1024,.56,False).save(A+'adaptive.png');tile(640,.98,False).save(A+'splash.png')
# the picture an installed copy shows while it opens: the gold alone, with nothing behind it, so that no square is seen
tile(512,.94,False).save(P+'icon-mark.png')
