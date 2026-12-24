import numpy as np,pickle
from PIL import Image,ImageDraw; Image.MAX_IMAGE_PIXELS=None
from scipy import ndimage as nd
from scipy.interpolate import splprep,splev
from skimage import measure
im=Image.open('/mnt/project-files/uploads/hearth/e9ecae98-12c6-4ddd-9773-9bc29efe7cc0').convert('RGB').crop((700,300,5700,3960))
K=2;W=1500*K;im=im.resize((W,1098*K),Image.LANCZOS);a=np.asarray(im).astype(np.float32).max(2)/255
s=nd.gaussian_filter(a,1.2)>.20
s=nd.binary_closing(np.pad(s,20),nd.generate_binary_structure(2,1),iterations=2*K)[20:-20,20:-20]
lab,n=nd.label(~s);sz=nd.sum(~s,lab,range(1,n+1))
for i,v in enumerate(sz,1):
    if v<260*K*K: s[lab==i]=1
lab,n=nd.label(s);sz=nd.sum(s,lab,range(1,n+1))
for i,v in enumerate(sz,1):
    if v<300*K*K: s[lab==i]=0
lab,n=nd.label(s);print('shapes',n)
out=[]
def smooth(c):
    # c closed polyline in px. Corners are kept, everything between them is one smooth curve.
    c=c[:-1];d=np.r_[0,np.cumsum(np.hypot(*np.diff(np.r_[c,c[:1]],axis=0).T))];L=d[-1];m=int(L/1.0);t=np.linspace(0,L,m,endpoint=False);q=np.stack([np.interp(t,d,np.r_[c[:,j],c[0,j]]) for j in(0,1)],1)
    q=nd.gaussian_filter1d(q,1.5,axis=0,mode='wrap');h=int(11*K);u=np.roll(q,-h,0)-q;v=q-np.roll(q,h,0);ang=np.abs(np.arctan2(u[:,0]*v[:,1]-u[:,1]*v[:,0],(u*v).sum(1)))
    mx=nd.maximum_filter1d(ang,2*h+1,mode='wrap');cor=[i for i in np.nonzero((ang==mx)&(ang>.95))[0]]
    co=[]
    for i in cor:
        if not co or i-co[-1]>h: co.append(int(i))
    segs=[]
    if not co: 
        r=np.r_[q,q[:1]];tck,_=splprep(r.T,s=len(r)*.22,per=1);k=np.linspace(0,1,max(200,m//2),endpoint=False);return np.stack(splev(k,tck),1),[]
    for a0,b0 in zip(co,co[1:]+[co[0]+m]):
        r=q[np.arange(a0,b0+1)%m];w=np.ones(len(r));e=min(h//2,len(r)//4)
        # near a corner the traced line is rounded off: leave that part out and let the curve run on to a true point
        keep=np.ones(len(r),bool);keep[1:e]=0;keep[-e:-1]=0 if e>1 else 1
        r0=r.copy();r=r[keep];w=w[keep];w[0]=w[-1]=.02
        tck,uu=splprep(r.T,w=w,s=len(r)*.25,k=3);k=np.linspace(0,1,max(24,len(r0)//2));segs.append(np.stack(splev(k,tck),1))
    P=[];C=[]
    for i,g in enumerate(segs): 
        # the point: where two curves meet, taken outwards as far as the drawing goes
        nx=segs[(i+1)%len(segs)];j=(g[-1]+nx[0])/2;g[-1]=j;nx[0]=j
    for g in segs: C.append(sum(map(len,P)));P.append(g[:-1])
    return np.concatenate(P),C
for i in range(1,n+1):
    f=nd.gaussian_filter((lab==i).astype(np.float32),1.3*K/2);loops=[]
    for c in measure.find_contours(np.pad(f,3),.5):
        c=c[:,::-1]-3
        if len(c)<60*K: continue
        p,cr=smooth(c);loops.append((p/K,[int(x) for x in cr]))
    out.append(loops);print(i,[(len(p),len(c)) for p,c in loops],np.round(loops[0][0].mean(0)))
pickle.dump(out,open('/tmp/remai-mark/outline.pkl','wb'))
Z=3;m=Image.new('L',(1500*Z,1098*Z));dr=ImageDraw.Draw(m)
for loops in out:
    for p,c in sorted(loops,key=lambda l:-np.ptp(l[0],0).prod()):
        first=p is max(loops,key=lambda l:np.ptp(l[0],0).prod())[0];dr.polygon([tuple(x) for x in p*Z],fill=255 if first else 0)
m.save('/tmp/remai-mark/m.png');src=im.resize((1500*Z,1098*Z)).convert('L');Image.merge('RGB',(m,src,src)).resize((1500,1098),Image.LANCZOS).save('/tmp/remai-mark/cmp.png')
Image.merge('RGB',(m,src,src)).crop((1000*1,1100,2600,2900)).save('/tmp/remai-mark/cmp2.png')
