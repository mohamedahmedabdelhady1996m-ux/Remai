import numpy as np,pickle,base64,gzip
from scipy.spatial import cKDTree,Delaunay
from scipy import ndimage as nd,sparse as sp
from scipy.sparse.linalg import cg
from PIL import Image,ImageDraw
from skimage.morphology import skeletonize
from skimage.measure import points_in_poly
O=pickle.load(open('/tmp/remai-mark/outline.pkl','rb'))
RING=[0,1.6,3.4,5.2,6.4,7.4,8.6,10.5,13];TOL=.07
def slope(d):   # how steep the metal is at a distance d from its edge: a chamfer that turns over into the face
    return 1.25*(1-np.clip((d-5.4)/2.6,0,1)**2*(3-2*np.clip((d-5.4)/2.6,0,1)))+.25*np.exp(-(d/1.3)**2)
dd=np.linspace(0,400,40001);HH=np.r_[0,np.cumsum((slope(dd[1:])+slope(dd[:-1]))/2*np.diff(dd))]
LIFT={8:9}
VS=[];NS=[];TS=[];base=0
def resample(p,cr):
    c=np.r_[p,p[:1]];s=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))];L=s[-1];m=int(L/.25);t=np.arange(m)*L/m;q=np.stack([np.interp(t,s,c[:,j]) for j in(0,1)],1);k=[int(round(s[i]/L*m))%m for i in cr];
    for i,a in zip(k,cr): q[i]=p[a]
    return q,sorted(k)
for si,loops in enumerate(O,1):
    loops=sorted(loops,key=lambda l:-np.ptp(l[0],0).prod());Q=[resample(p,c) for p,c in loops]
    lo=loops[0][0].min(0)-4;sz=np.ceil(loops[0][0].max(0)-lo+4).astype(int);K=2
    im=Image.new('L',tuple(int(v) for v in sz*K));dr=ImageDraw.Draw(im)
    for i,(q,_) in enumerate(Q): dr.polygon([tuple(x) for x in (q-lo)*K],fill=0 if i else 1)
    M=np.asarray(im)>0;D=nd.distance_transform_edt(M)/K
    # dome: the shape blown up like a soap film
    M1=M[::K,::K];idx=-np.ones(M1.shape,int);idx[M1]=np.arange(M1.sum());ys,xs=np.nonzero(M1);r=[];c=[]
    for dy,dx in((0,1),(1,0),(0,-1),(-1,0)):
        j=idx[np.clip(ys+dy,0,M1.shape[0]-1),np.clip(xs+dx,0,M1.shape[1]-1)];k=j>=0;r+=[np.nonzero(k)[0]];c+=[j[k]]
    N=len(ys);A=sp.diags(np.full(N,4.))-sp.csr_matrix((np.ones(sum(map(len,r))),(np.concatenate(r),np.concatenate(c))),(N,N));u,_=cg(A,np.ones(N),rtol=1e-5,maxiter=5000)
    amp=.62 if si==8 else .30
    Zp=np.zeros(M1.shape);Zp[M1]=np.sqrt(np.maximum(u,0)*2+36)-6;Zp=nd.gaussian_filter(Zp,2.2)*amp*(1.0);gy,gx=np.gradient(Zp)
    at=lambda F,p:nd.map_coordinates(F,[(p[:,1]-lo[1]),(p[:,0]-lo[0])],order=1,mode='nearest')
    dense=np.concatenate([q for q,_ in Q]);tree=cKDTree(dense)
    inside=lambda p:sum(points_in_poly(p,q[::4]).astype(int)*(1 if i==0 else -1) for i,(q,_) in enumerate(Q))>0
    pts=[];wall=[]
    KS=5;im2=Image.new('L',tuple(int(v) for v in sz*KS));dr=ImageDraw.Draw(im2)
    for i,(q,_) in enumerate(Q): dr.polygon([tuple(x) for x in (q-lo)*KS],fill=0 if i else 1)
    M2=np.asarray(im2)>0;D2=nd.distance_transform_edt(M2)/KS;sk=skeletonize(M2)&(D2<15)&(D2>.25);sy,sx=np.nonzero(sk);SK=np.stack([sx,sy],1)/KS+lo;skT=cKDTree(SK) if len(SK) else None;SD=D2[sy,sx]
    for li,(q,cor) in enumerate(Q):
        m=len(q);area=np.sum(q[:,0]*np.roll(q[:,1],-1)-q[:,1]*np.roll(q[:,0],-1));sgn=1 if (area>0)==(li==0) else -1
        h=10;tg=np.roll(q,-h,0)-np.roll(q,h,0);tg/=np.hypot(*tg.T)[:,None]+1e-9;nr=np.stack([-tg[:,1],tg[:,0]],1)*sgn
        a=np.roll(tg,-h,0);b=np.roll(tg,h,0);cv=np.abs(np.arctan2(b[:,0]*a[:,1]-b[:,1]*a[:,0],(a*b).sum(1)))/(2*h*.25);cv=nd.gaussian_filter1d(cv,6,mode='wrap')
        sp_=np.clip(np.sqrt(8*TOL/np.maximum(cv,1e-5)),1.6,13)
        if skT: dist,ii=skT.query(q);w=SD[ii]+dist;sp_=np.minimum(sp_,np.maximum(w*.6,.45))
        sp_=nd.minimum_filter1d(sp_,17,mode='wrap')
        stops=cor or [0];keep=[]
        for a0,b0 in zip(stops,stops[1:]+[stops[0]+m]):
            f=np.r_[0,np.cumsum(.25/sp_[np.arange(a0,b0)%m])];n=max(2,int(np.ceil(f[-1])));keep+=[int(v)%m for v in np.interp(np.arange(n)*f[-1]/n,f,np.arange(a0,b0+1))]
        keep=np.array(keep);wall.append((q[keep],nr[keep]))
        for d in RING:
            p=q[keep]+nr[keep]*d
            if d: dt,_=tree.query(p);p=p[(np.abs(dt-d)<.12)&inside(p)]
            pts.append(p)
    if len(SK):
        o=np.argsort(-SD);pick=[];got=np.zeros(len(SK),bool)
        for i in o:
            if got[i]: continue
            pick.append(i);got[skT.query_ball_point(SK[i],max(.45,min(3,SD[i]*.6)))]=1
        P=SK[pick];pts.append(P)
        gg=np.stack(np.meshgrid(np.arange(lo[0],lo[0]+sz[0],2.6),np.arange(lo[1],lo[1]+sz[1],2.6)),-1).reshape(-1,2);dk,_=skT.query(gg);gg=gg[(dk<5.5)&(dk>1.3)];gg=gg[inside(gg)];pts.append(gg[tree.query(gg)[0]>2])
    G=7.5;gx0,gy0=np.meshgrid(np.arange(lo[0],lo[0]+sz[0],G),np.arange(lo[1],lo[1]+sz[1],G*.87));gx0[1::2]+=G/2;g=np.stack([gx0.ravel(),gy0.ravel()],1);g=g[inside(g)];g=g[tree.query(g)[0]>16];pts.append(g)
    if si==8:
        ta=np.linspace(0,2*np.pi,72,endpoint=False);kk=np.concatenate([np.stack([726+28*f*np.cos(ta[::e]),680+30*f*np.sin(ta[::e])],1) for f,e in((1.1,1),(1.04,1),(1.,1),(.96,1),(.9,1),(.8,2),(.65,2),(.45,3),(.2,6))]);pts=[p[((p-[726,680])**2/np.array([784.,900])).sum(1)>1.3] if len(p) and k%len(RING) else p for k,p in enumerate(pts)];pts.append(kk[inside(kk)])
    P=np.concatenate(pts);nb=sum(len(w[0]) for w in wall)
    # the outline is kept whole: wherever the triangles would cut across it, it gets another point
    WP=[list(w[0]) for w in wall];inner=np.concatenate([pts[li*len(RING)+k] for li in range(len(Q)) for k in range(1,len(RING))]+pts[len(Q)*len(RING):])
    dn=[cKDTree(q) for q,_ in Q]
    def near(P,A,B):   # distance to the straight pieces of the outline
        t=cKDTree((A+B)/2);k=min(12,len(A));_,ii=t.query(P,k=k);a=A[ii];b=B[ii]-a;u=np.clip(((P[:,None]-a)*b).sum(2)/np.maximum((b*b).sum(2),1e-9),0,1);return np.hypot(*np.moveaxis(P[:,None]-a-b*u[...,None],2,0)).min(1)
    for it in range(14):
        A=np.concatenate([np.array(w) for w in WP]);Bn=np.concatenate([np.roll(np.array(w),-1,0) for w in WP]);n0=len(A)
        poly=lambda p:sum(points_in_poly(p,np.array(w)).astype(int)*(1 if k==0 else -1) for k,w in enumerate(WP))>0
        I=inner[poly(inner)];I=I[near(I,A,Bn)>.16]
        kill=np.zeros(len(I),bool)
        for a,b in cKDTree(I).query_pairs(.36,output_type='ndarray'):
            if not kill[a] and not kill[b]: kill[b]=1
        I=I[~kill];P=np.concatenate([A,I]);T=Delaunay(P).simplices
        E=np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1);es=set(map(tuple,E.tolist()));c0=0;miss=0
        for k,w in enumerate(WP):
            m=len(w);new=[]
            for a in range(m):
                new.append(w[a]);e=tuple(sorted((c0+a,c0+(a+1)%m)))
                if e not in es:
                    miss+=1;mid=(np.array(w[a])+np.array(w[(a+1)%m]))/2;new.append(mid)
            c0+=m
            WP[k]=new
        if not miss: break
    WP=[np.array(w) for w in WP];n0=sum(map(len,WP));bound=np.zeros(len(P),bool);bound[:n0]=1
    ce=P[T].mean(1);ok=poly(ce);a=P[T];ar=np.cross(np.c_[a[:,1]-a[:,0],np.zeros(len(a))],np.c_[a[:,2]-a[:,0],np.zeros(len(a))])[:,2];ok&=np.abs(ar)>1e-5;T=T[ok];ar=ar[ok];T[ar<0]=T[ar<0][:,::-1];print('missing',miss,'after',it)
    # the outline's own directions, for its points and for the wall below them
    nw=[]
    for (w0,n0_),w in zip(wall,WP): v=n0_[cKDTree(w0).query(w)[1]];nw.append((w,v))
    wall=nw
    d,i=tree.query(P);d[bound]=0;g=P-dense[i];g/=np.maximum(np.hypot(*g.T),1e-6)[:,None]
    # on the outline itself the direction is the outline's own normal
    WQ=np.concatenate([w[0] for w in wall]);WN=np.concatenate([w[1] for w in wall]);bi=np.nonzero(bound)[0];g[bi]=WN[cKDTree(WQ).query(P[bi])[1]]
    # one continuous surface: its height at every point of a fine grid, smoothed, and its slope read from that
    KG=4;pad=14;im3=Image.new('L',tuple(int(v) for v in (sz+2*pad)*KG));dr=ImageDraw.Draw(im3)
    for i,(q,_) in enumerate(Q): dr.polygon([tuple(x) for x in (q-lo+pad)*KG],fill=0 if i else 1)
    M3=np.asarray(im3)>0;SDF=(nd.distance_transform_edt(M3)-nd.distance_transform_edt(~M3))/KG;SDF=nd.gaussian_filter(SDF,.45*KG)
    HG=np.where(SDF>0,np.interp(SDF,dd,HH),SDF*1.5)
    yy,xx=np.mgrid[0:HG.shape[0],0:HG.shape[1]];X3=xx/KG+lo[0]-pad;Y3=yy/KG+lo[1]-pad
    HG=HG+nd.map_coordinates(Zp,[Y3-lo[1],X3-lo[0]],order=1,mode='constant')
    if si==8:
        r2=((X3-726)/28)**2+((Y3-680)/30)**2;kn=6+27*np.sqrt(np.maximum(0,1-r2)+1e-6);kn[r2>=1]=-50;HG=np.maximum(HG,kn)
    HS=nd.gaussian_filter(HG,.95*KG)
    if len(SK):   # where the metal is thin its ridge is rounded over, wide enough for the light to roll
        q_=np.ones(HG.shape,bool);q_[np.clip(((SK[:,1]-lo[1]+pad)*KG).astype(int),0,HG.shape[0]-1),np.clip(((SK[:,0]-lo[0]+pad)*KG).astype(int),0,HG.shape[1]-1)]=0;far=nd.distance_transform_edt(q_)/KG;wt=nd.gaussian_filter(np.clip((9-far)/5,0,1),2*KG);HS=HS*(1-wt)+nd.gaussian_filter(HG,2.7*KG)*wt
    GY,GX=np.gradient(HS,1/KG);rd=lambda F:nd.map_coordinates(F,[(P[:,1]-lo[1]+pad)*KG,(P[:,0]-lo[0]+pad)*KG],order=1)
    z=rd(HS);z=np.where(bound,0,np.maximum(z,0));n=np.stack([-rd(GX),-rd(GY),np.ones(len(P))],1)
    n/=np.linalg.norm(n,axis=1)[:,None];z+=LIFT.get(si,0)
    VS.append(np.c_[P,z]);NS.append(n);TS.append(T+base);base+=len(P)
    for w,nn in wall:
        k=len(w);z0=LIFT.get(si,0);VS.append(np.r_[np.c_[w,np.full(k,z0)],np.c_[w,np.full(k,z0-16.)]]);nn=np.c_[-nn,np.zeros(k)];NS.append(np.r_[nn,nn]);i=np.arange(k);j=(i+1)%k
        TS.append(np.r_[np.c_[i,j,i+k],np.c_[j,j+k,i+k]]+base);base+=2*k
    print(si,len(P),len(T),'max z',round(z.max(),1))
V=np.concatenate(VS);N=np.concatenate(NS);T=np.concatenate(TS)
# y up, centred on the drawing
V[:,0]-=750;V[:,1]=549-V[:,1];N[:,1]*=-1
np.savez('/tmp/remai-mark/mark.npz',V=V,N=N,T=T);print('verts',len(V),'tris',len(T))
