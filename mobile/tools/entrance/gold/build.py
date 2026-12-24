# the logo as solid gold: every stroke gets a polished rim, a fine groove and a softly swelling face
import numpy as np,pickle
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from scipy.spatial import cKDTree
mark=pickle.load(open('/tmp/g/outline.pkl','rb'));name=pickle.load(open('name.pkl','rb'))[1:]
def dense(p,s=.12):
    p=np.asarray(p,float);q=np.r_[p,p[:1]];d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];t=np.arange(0,d[-1],s);return np.stack([np.interp(t,d,q[:,j]) for j in(0,1)],1)
def smooth01(x): x=np.clip(x,0,1);return x*x*(3-2*x)
def solid(loops,step,big,lift,seed):
    loops=[np.asarray(l[0]) for l in loops];loops.sort(key=lambda p:-np.ptp(p,0).prod())
    lo=loops[0].min(0)-3*step;n=np.ceil((loops[0].max(0)+3*step-lo)/step).astype(int)+1
    S=6;im=Image.new('L',(n[0]*S,n[1]*S));dr=ImageDraw.Draw(im)
    for i,p in enumerate(loops): dr.polygon([tuple(v) for v in ((p-lo)/step*S+S/2)],fill=0 if i else 255)
    ins=np.asarray(im)[S//2::S,S//2::S]>127
    X=lo[0]+np.arange(n[0])*step;Y=lo[1]+np.arange(n[1])*step;P=np.stack(np.meshgrid(X,Y),-1)
    C=np.concatenate([dense(p) for p in loops]);T=cKDTree(C)
    near=nd.binary_dilation(ins,iterations=2);d=np.zeros(ins.shape);w,ix=T.query(P[near]);d[near]=w;hit=np.zeros(P.shape);hit[near]=C[ix]
    q=ins[:-1,:-1]|ins[1:,:-1]|ins[1:,1:]|ins[:-1,1:]                       # cells touched by the shape
    use=np.zeros(ins.shape,bool);use[:-1,:-1]|=q;use[1:,:-1]|=q;use[1:,1:]|=q;use[:-1,1:]|=q
    out=use&~ins;P=P.copy();P[out]=hit[out];d=np.where(ins,d,0)            # what lies outside is drawn in to the outline
    ds=nd.gaussian_filter(d,1.1/step)/np.maximum(nd.gaussian_filter(ins.astype(float),1.1/step),.35);dm=np.where(d<3*big,d,d+(ds-d)*smooth01((d-3*big)/(3*big)))
    r=2.5*big;bead=np.where(d<r,np.sqrt(np.maximum(0,1-(1-d/r)**2)),np.sqrt(np.maximum(0,1-((d-r)/(r*.95))**2)))*2.6*big
    f=np.maximum(0,dm-r*1.55);face=.35*big+8.5*big*(1-np.exp(-f/(13*big)))
    bw=lambda q,s_:nd.gaussian_filter(np.where(ins,q,0),s_/step)/np.maximum(nd.gaussian_filter(ins.astype(float),s_/step),.25)
    ws=smooth01((f-1.2*big)/(7*big));face=face*(1-ws)+(bw(face,4.2*big)+.35*big)*ws
    rng=np.random.default_rng(seed);a=rng.uniform(0,6.28,3);x,y=P[...,0],P[...,1]
    roll=5.2*np.sin((x*.62+y*.78)*.0262+a[0])+2.6*np.sin((x*.9-y*.42)*.041+a[1]) if big>.8 else 0*x
    z=np.maximum(bead,face)+roll*smooth01(f/(9*big))*(1 if big>.8 else .5)
    k=.5*big;z=np.where((d>r)&(f<4*big),np.log(np.exp(bead/k)+np.exp(np.maximum(face,0)/k))*k-k*.69*0,z) if 0 else z
    z=np.maximum(z,.0)
    idx=-np.ones(ins.shape,int);idx[use]=np.arange(use.sum());V=np.c_[P[use],z[use]+lift]
    F=np.stack([idx[:-1,:-1],idx[1:,:-1],idx[1:,1:],idx[:-1,1:]],-1)[q]
    # a wall down to the ground, so it has thickness
    e=np.concatenate([F[:,[i,(i+1)%4]] for i in range(4)]);key=np.sort(e,1);_,inv,ct=np.unique(key[:,0]*len(V)+key[:,1],return_inverse=True,return_counts=True);b=e[ct[inv]==1]
    u=np.unique(b);m=-np.ones(len(V),int);m[u]=len(V)+np.arange(len(u));W=V[u].copy();W[:,2]=lift-7*big;V=np.r_[V,W];F=np.r_[F,np.c_[b[:,1],b[:,0],m[b[:,0]],m[b[:,1]]]]
    return V,F
def ribbon(A,B,z0,curl,notch=0,rim=2.0,n=420,m=90,sag=None,ph=0):
    """a band of ribbon between two edges, given in the drawing's own pixels"""
    def sp(p):
        p=np.asarray(p,float)*.3+np.array([480,555]);d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];d/=d[-1]
        from scipy.interpolate import CubicSpline,PchipInterpolator
        from scipy.interpolate import splprep,splev
        t,_=splprep(p.T,u=d,s=len(p)*.35,k=3);return lambda k:np.stack(splev(k,t),-1)
    a,b=sp(A),sp(B);t=np.linspace(0,1,n);s=np.linspace(0,1,m);s=.5-.5*np.cos(np.pi*s);T,S=np.meshgrid(t,s,indexing='ij')
    if notch: T=T*(1-notch*(1-np.abs(2*S-1)))
    p=a(T.ravel()).reshape(n,m,2)*(1-S[...,None])+b(T.ravel()).reshape(n,m,2)*S[...,None]
    w=np.linalg.norm(a(t)-b(t),axis=1)[:,None]
    e=np.minimum(S,1-S)*w;r=np.minimum(rim,w*.22+.05);bead=np.sqrt(np.maximum(0,1-(1-np.minimum(e/r,1.))**2))*r*1.1*(1-smooth01((e-r)/(r*.9)))
    fold=np.sin(S*np.pi)*curl*np.minimum(1,w/30)
    pleat=np.exp(-T/.22)*1.9*np.sin(S*np.pi*3.2+ph)*np.minimum(1,w/12)                # gathered where the knot holds it
    z=z0(T,S)+bead+(fold+pleat)*smooth01(e/(r*2+1e-6))
    V=np.c_[p.reshape(-1,2),z.ravel()];I=np.arange(n*m).reshape(n,m);F=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4)
    u=np.r_[I[:,0],I[-1,1:],I[-2::-1,-1],I[0,-2:0:-1]];W=V[u].copy();W[:,2]-=2.2;k=len(V)+np.arange(len(u));V=np.r_[V,W]
    F=np.r_[F,np.c_[u,np.roll(u,-1),np.roll(k,-1),k]];return V,F
parts=[]
# one ribbon runs under the knot: the two halves the drawing shows are joined there
from shapely.geometry import Polygon
from shapely.ops import unary_union
bp=lambda q:np.asarray(q,float)*.3+np.array([480,555])
g=unary_union([Polygon(mark[4][0][0]).buffer(0),Polygon(mark[8][0][0]).buffer(0),Polygon(bp([(805,215),(768,300),(752,400),(742,520),(722,610),(884,640),(888,540),(888,420),(897,310),(950,215)])).buffer(0)]).buffer(7).buffer(-8.5).buffer(1.5)
if g.geom_type!='Polygon': g=max(g.geoms,key=lambda q:q.area)
mark[4]=[(np.asarray(g.exterior.coords)[:-1],[])]
lift={0:0,1:10,2:9,3:-4,4:14,5:-4,6:3,8:16,9:10}
for i,l in enumerate(mark):
    if i in(7,8): continue
    star=i in(1,9);V,F=solid(l,.5,.55 if star else 1.,lift[i],i);parts.append((V,F))
for i,l in enumerate(name):
    small=np.asarray(l[0][0])[:,1].min()>395;V,F=solid(l,.22 if small else .5,.3 if small else .95,0,40+i)
    V[:,0]-=30;V[:,1]+=1080;parts.append((V,F))
# the bow, in ribbon that really turns
wv=np.sin
LO=[(735,372),(690,300),(620,222),(520,148),(400,96),(290,80),(205,110),(162,185),(168,290),(178,400),(210,470),(268,517)]
LI=[(735,396),(680,362),(600,322),(500,284),(400,264),(320,276),(255,318),(216,375),(207,420),(218,462),(238,494),(268,517)]
RO=[(910,372),(960,300),(1030,222),(1125,148),(1250,92),(1365,75),(1450,102),(1500,180),(1496,290),(1484,395),(1452,470),(1395,522)]
RI=[(910,398),(960,370),(1045,326),(1160,282),(1270,260),(1355,272),(1418,312),(1452,372),(1460,418),(1448,464),(1428,496),(1395,522)]
over=lambda T,S:26+16*np.sin(np.pi*np.minimum(1,T*1.15))-14*smooth01((T-.62)/.38)
parts.append(ribbon([(182,262),(222,308),(300,366),(360,394),(450,402),(560,398),(735,411)][::-1],[(198,425),(222,474),(262,510),(330,530),(420,530),(540,500),(735,438)][::-1],lambda T,S:11+3*np.sin(np.pi*T)-9*smooth01((T-.55)/.45),-5,ph=1))
parts.append(ribbon([(1484,262),(1442,312),(1372,366),(1310,394),(1210,404),(1090,398),(910,411)][::-1],[(1468,420),(1444,474),(1400,515),(1330,540),(1235,540),(1110,504),(910,438)][::-1],lambda T,S:11+3*np.sin(np.pi*T)-9*smooth01((T-.55)/.45),-5,ph=2))
parts.append(ribbon(LO,LI,over,7,ph=.4));parts.append(ribbon(RO,RI,over,7,ph=2.4))
tail=lambda T,S:20-6*T+7*np.sin(T*5.2+.4)
parts.append(ribbon([(760,462),(690,506),(600,566),(480,662),(320,776),(190,846),(65,885)],[(775,480),(715,560),(650,650),(560,765),(450,905),(340,1040),(235,1155)],tail,5,notch=.23,ph=.8))
parts.append(ribbon([(880,462),(960,508),(1040,566),(1150,664),(1290,780),(1420,860),(1542,908)],[(868,482),(925,562),(985,660),(1065,790),(1165,945),(1285,1080),(1428,1188)],tail,5,notch=.23,ph=2.))
# the knot
n,m=300,200;u=np.linspace(0,2*np.pi,n,endpoint=False);v=np.linspace(.02,1.62,m);U,T=np.meshgrid(u,v,indexing='ij');rx,ry,rz=29.5,31,24
sq=lambda a,e:np.sign(a)*np.abs(a)**e
x=rx*sq(np.sin(T),.86)*sq(np.cos(U),.9);y=ry*sq(np.sin(T),.86)*sq(np.sin(U),.9);z=rz*np.cos(T)
c=lambda q,w:np.exp(-(q/w)**2);z+=-3.6*c(x-3+.16*y+4*np.sin(y*.08),2.6)+1.5*np.sin(x*.42+.05*y)-1.8*c(x+14-.1*y,2.)-1.4*c(x-17-.12*y,2.)
V=np.c_[(x+822*.3+480).ravel(),(y+414*.3+555).ravel(),(z+34).ravel()];I=np.arange(n*m).reshape(n,m);J=np.roll(I,-1,0);F=np.stack([I[:,:-1],J[:,:-1],J[:,1:],I[:,1:]],-1).reshape(-1,4);parts.append((V,F))
np.savez('logo.npz',**{f'V{i}':p[0].astype('f4') for i,p in enumerate(parts)},**{f'F{i}':p[1].astype('i4') for i,p in enumerate(parts)},n=len(parts))
print(len(parts),sum(len(p[0]) for p in parts))
