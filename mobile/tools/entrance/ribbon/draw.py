# The monogram drawn afresh: its corners placed by hand, straight stems really straight, long curves through as few points as they need.
import pickle,json,numpy as np
from fit import fit,unit
S=1600/1560;U=lambda x,y:np.array([x/S-60,y/S-40])
O=[np.asarray(l[0][0],float) for l in pickle.load(open('outline.pkl','rb'))]
f=lambda v:' '.join(f'{x:.1f}'.rstrip('0').rstrip('.') for x in v)
def near(P,q): return int(np.hypot(*(P-q).T).argmin())
def arc(P,a,b,trim=16):
    i,j=near(P,a),near(P,b);n=len(P);r=P[np.arange(i,j+1 if j>=i else j+n+1)%n]
    k=(np.hypot(*(r-a).T)>trim)&(np.hypot(*(r-b).T)>trim);r=r[k];return r
def curve(a,r,b,tol=2.2,ta=None,tb=None):
    # one even curve from a to b through the drawing's own points
    from scipy.interpolate import splprep,splev
    q=np.r_[[a],r,[b]];d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];m=int(d[-1]/3);t=np.linspace(0,d[-1],m);q=np.stack([np.interp(t,d,q[:,j]) for j in(0,1)],1)
    w=np.ones(m);w[0]=w[-1]=60;tck,_=splprep(q.T,w=w,s=m*1.6,k=3);q=np.stack(splev(np.linspace(0,1,m),tck),1);q[0]=a;q[-1]=b
    k=min(5,m//6);out=[];fit(q,ta if ta is not None else unit(q[k]-q[0]),tb if tb is not None else unit(q[-1-k]-q[-1]),tol,out);return out
def shape(P,steps):
    # steps: (kind, corner) - 'L' a straight line to it, 'C' a curve along the drawing to it
    at=steps[0][1];s='M'+f(at);n=0
    for kind,to,*o in steps[1:]:
        if kind=='L': s+='L'+f(to)
        else:
            for c in curve(at,arc(P,at,to,*o),to): s+=f'C{f(c[1])} {f(c[2])} {f(c[3])}';n+=1
        at=to
    print(n,'curves');return s+'Z'
def way(P,a,b): # the drawing may run either way round
    return P
rev=lambda P:P[::-1]
area=lambda P:np.sum(P[:,0]*np.roll(P[:,1],-1)-np.roll(P[:,0],-1)*P[:,1])
P=[p if area(p)>0 else p[::-1] for p in O]   # clockwise on the screen
M=shape(P[0],[('M',U(600,62)),('L',U(761,421)),('L',U(939,62)),('L',U(1084,62)),('L',U(1084,66.5)),('C',U(1019,150),6),('L',U(1019,324)),('C',U(928,341),4),('L',U(928,150)),('L',U(735,600)),('L',U(539.5,160)),('C',U(246,546.5)),('C',U(426,310.5)),('C',U(600,62),8)])
R=shape(P[2],[('M',U(812,415)),('C',U(1036,789),18),('C',U(1553,1035)),('C',U(954,782)),('C',U(812,415))])
s1=f'M{f(U(928,387))}Q{f(U(970,380.5))} {f(U(1019,379))}L{f(U(1019,423.5))}Q{f(U(975,439))} {f(U(928,468))}Z'
s2=shape(P[5],[('M',U(1019,466)),('C',U(1114,613.5),6),('L',U(1114,618)),('L',U(906,618)),('C',U(1019,466),6)])
a,b=P[4],P[8];T1,T2=U(1107,414),U(451,827.5)
right=np.r_[arc(a,T1,U(860,670)),arc(b,U(829,790),T2,8)[2:]];left=np.r_[arc(b,T2,U(770,815)),arc(a,U(786,690),T1)]
D='M'+f(T1)+''.join(f'C{f(c[1])} {f(c[2])} {f(c[3])}' for r,x,y in((right,T1,T2),(left,T2,T1)) for c in curve(x,r,y,2.6))+'Z'
C=shape(P[6],[('M',U(678,477)),('C',U(655,799.5)),('C',U(669,470.5),6),('L',U(678,477))])
def star(cx,cy,w,h,k=.13):
    c=U(cx,cy);w/=S;h/=S;p=[(0,-h),(w,0),(0,h),(-w,0)];s='M'+f(c+p[0])
    for i in range(4):
        q=np.array(p[(i+1)%4]);o=np.array(p[i]);s+=f'C{f(c+o*(1-.62)+q*.03)} {f(c+q*(1-.62)+o*.03)} {f(c+q)}'
    return s+'Z'
mark={'M':M,'s1':s1,'s2':s2,'R':R,'D':D,'C':C,'t1':star(1183,226,88,98),'t2':star(1359,889,83,95)}
old=json.load(open('paths.json'));nm=old['name'][1:];nm[-2]='M17 457L322 451.5Q328 457 322 462.5Z';nm[-1]='M1449 457L1144 451.5Q1138 457 1144 462.5Z'
json.dump({'mark':mark,'name':nm},open('logo.json','w'));print(sum(map(len,mark.values())))
o=''.join(f'<path d="{p}"/>' for p in mark.values());n=''.join(f'<path d="{p}"/>' for p in old['name'][1:]);g=''.join(f'<path d="{p}"/>' for i,p in enumerate(old['outline']) if i!=7)
open('see.html','w').write(f'<body style="margin:0;background:#EFC9CB"><svg width="1600" height="1754" viewBox="-60 -40 1560 1710" fill="#2A0E18" fill-rule="evenodd">{o}<g fill="none" stroke="#f0f" stroke-width=".8">{g}</g><g transform="translate(-30 1080)">{n}</g></svg>')
