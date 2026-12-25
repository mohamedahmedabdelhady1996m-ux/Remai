# The logo's outlines as true curves (cubic Beziers), fitted between its corners.
import numpy as np,pickle,json
def bez(c,t): t=t[:,None];return (1-t)**3*c[0]+3*(1-t)**2*t*c[1]+3*(1-t)*t*t*c[2]+t**3*c[3]
def unit(v): return v/(np.hypot(*v)+1e-9)
def fit(p,t1,t2,tol,out,depth=0):
    n=len(p);L=np.hypot(*(p[-1]-p[0]))
    if n<4: out.append(np.array([p[0],p[0]+t1*L/3,p[-1]+t2*L/3,p[-1]]));return
    u=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];u/=u[-1]
    for it in range(12):
        b0,b1,b2,b3=(1-u)**3,3*u*(1-u)**2,3*u*u*(1-u),u**3
        A1,A2=b1[:,None]*t1,b2[:,None]*t2;C=np.array([[(A1*A1).sum(),(A1*A2).sum()],[(A1*A2).sum(),(A2*A2).sum()]])
        r=p-((b0+b1)[:,None]*p[0]+(b2+b3)[:,None]*p[-1]);X=np.array([(A1*r).sum(),(A2*r).sum()])
        try:a=np.linalg.solve(C,X)
        except Exception:a=np.array([L/3,L/3])
        if a.min()<L*.02:a=np.array([L/3,L/3])
        c=np.array([p[0],p[0]+t1*a[0],p[-1]+t2*a[1],p[-1]]);q=bez(c,u);e=np.hypot(*(q-p).T)
        if e.max()<tol: out.append(c);return
        d1=3*((1-u)**2)[:,None]*(c[1]-c[0])+6*(u*(1-u))[:,None]*(c[2]-c[1])+3*(u*u)[:,None]*(c[3]-c[2]);d2=6*(1-u)[:,None]*(c[2]-2*c[1]+c[0])+6*u[:,None]*(c[3]-2*c[2]+c[1])
        num=((q-p)*d1).sum(1);den=(d1*d1).sum(1)+((q-p)*d2).sum(1);u=np.clip(u-num/np.where(abs(den)<1e-9,1,den),0,1);u[0]=0;u[-1]=1
    i=int(np.clip(e.argmax(),2,n-3));k=min(i,n-1-i,max(3,n//12));t=unit(p[i-k]-p[i+k])
    fit(p[:i+1],t1,t,tol,out);fit(p[i:],-t,t2,tol,out)
def loop(p,c,tol):
    p=np.asarray(p,float);N=len(p);segs=[]
    if not c: 
        c=[0];t=unit(p[2]-p[-2])
        fit(np.r_[p,p[:1]],t,-t,tol,segs)
    else:
        for a,b in zip(c,list(c[1:])+[c[0]+N]):
            q=p[np.arange(a,b+1)%N];k=min(6,max(1,len(q)//8));fit(q,unit(q[k]-q[0]),unit(q[-1-k]-q[-1]),tol,segs)
    f=lambda v:' '.join(f'{x:.1f}'.rstrip('0').rstrip('.') for x in v)
    return f'M{f(segs[0][0])}'+''.join(f'C{f(s[1])} {f(s[2])} {f(s[3])}' for s in segs)+'Z',len(segs)
if __name__=='__main__':
    res={}
    for k,tol in(('outline',.9),('name',1.1)):
        d=pickle.load(open(k+'.pkl','rb'));res[k]=[]
        for i,l in enumerate(d):
            a=[loop(p,c,tol) for p,c in l];b=np.concatenate([np.asarray(p) for p,_ in l]);res[k].append(''.join(x[0] for x in a));print(k,i,[x[1] for x in a],b.min(0).round(),b.max(0).round())
    json.dump(res,open('paths.json','w'));print(sum(map(len,sum(res.values(),[]))))
