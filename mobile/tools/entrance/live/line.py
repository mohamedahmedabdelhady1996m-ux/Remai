import pickle,numpy as np
O=pickle.load(open('/tmp/remai-mark/outline.pkl','rb'))
def rdp(P,e):
    if len(P)<3:return P
    a,b=P[0],P[-1];d=b-a;L=np.hypot(*d)
    D=np.abs(d[0]*(P[:,1]-a[1])-d[1]*(P[:,0]-a[0]))/L if L>1e-6 else np.hypot(*(P-a).T)
    i=int(D.argmax())
    if D[i]<e:return np.array([a,b])
    return np.concatenate([rdp(P[:i+1],e)[:-1],rdp(P[i:],e)])
al=np.concatenate([p for l in O for p,c in l]);print(al.min(0),al.max(0))
out='';n=0
for l in O:
    for p,c in l:
        p=np.asarray(p,float);h=len(p)//2;q=np.concatenate([rdp(p[:h+1],.45)[:-1],rdp(np.concatenate([p[h:],p[:1]]),.45)[:-1]])
        q=np.round(q).astype(int);n+=len(q);out+='M%d %d'%tuple(q[0])+'l'+' '.join('%d %d'%tuple(x) for x in np.diff(q,axis=0)).replace(' -','-')+'z'
open('line.txt','w').write(out);print(n,len(out))
