import numpy as np,gzip,base64
d=np.load('/tmp/remai-mark/mark.npz');V,N,T=d['V'],d['N'],d['T'];n=len(V)
# neighbours in the list are neighbours on the metal: that is what makes it pack small
key=np.argsort((np.round((V[:,1]+600)/24)*4000+np.where(np.round((V[:,1]+600)/24)%2,V[:,0],-V[:,0])),kind='stable');inv=np.empty(n,int);inv[key]=np.arange(n);V=V[key];N=N[key];T=inv[T]
r=T.argmin(1);T=np.stack([T[np.arange(len(T)),(r+k)%3] for k in range(3)],1);T=T[np.lexsort((T[:,1],T[:,0]))]
P=np.round(V*[20,20,40]).astype(np.int32);O=np.round(N[:,:2]*8191).astype(np.int32)
def zz(a): return np.where(a<0,-2*a-1,2*a).astype(np.uint32)
def split(a): a=zz(a);assert a.max()<65536;return np.concatenate([(a&255).astype(np.uint8),(a>>8).astype(np.uint8)])
dl=lambda a:np.diff(a,prepend=0)
parts=[split(dl(P[:,0])),split(dl(P[:,1])),split(dl(P[:,2])),split(dl(O[:,0])),split(dl(O[:,1])),split(dl(T[:,0])),split(T[:,1]-T[:,0]),split(T[:,2]-T[:,0])]
b=np.uint32([n,len(T)]).tobytes()+b''.join(p.tobytes() for p in parts);open('/tmp/remai-mark/mark.bin','wb').write(b);import zlib;print(n,len(T),len(b),'gz',len(gzip.compress(b,9)))
for p in parts: print(len(p),len(gzip.compress(p.tobytes(),9)))
# the shadow the mark throws on the silk
from PIL import Image,ImageDraw,ImageFilter
im=Image.new('L',(1700,1300));dr=ImageDraw.Draw(im)
for t in T: dr.polygon([(V[i,0]+850,650-V[i,1]) for i in t],fill=255)
im.filter(ImageFilter.GaussianBlur(20)).resize((256,196)).save('/tmp/remai-mark/shade.webp',quality=70)
