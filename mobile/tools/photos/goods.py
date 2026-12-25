import sys;sys.path.insert(0,'/tmp/s2')
from set import *
which,W,H,SP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]);s=reset(W,H,SP);out=sys.argv[5] if len(sys.argv)>5 else f'/tmp/s/r-{which}.png';tall=H/W>1.5
def cam(z=1.2,dist=9.5,lens=110,up=.5,f=0,to=None): camera((0,-dist,z+up),(0,0,z) if not to else to,lens*(.80 if tall else 1),f)
def ringset(m,gemcol,cushion=True,silver=False):
    clear=stone((1,1,1,1),2.0);c=stone(gemcol,1.95 if not silver else 2.2);R,r=.62,.052;o=[]
    N=140;pts=[(R*sin(t),0,R*cos(t)) for t in np.linspace(.26,2*pi-.26,N)];rad_=[1.0+.35*max(0,1-abs(i-N/2)/(N/2)*1.6)*0+(.25 if silver else 0) for i in range(N)]
    if silver:
        for y in(-1,1):o.append(tube([(x,y*.10*max(0,cos(t))**1.2,z) for (x,_,z),t in zip(pts,np.linspace(.26,2*pi-.26,N))],r*.72,m))
    else:o.append(tube(pts,r,m))
    a,b,p=(.30,.27,2.5) if cushion else (.27,.27,2.0);top=R+.20
    o.append(gem(a,b,c,p,20 if cushion else 16,(0,0,top)))
    for k,z,w in((.80,-.10,.020),(.45,-.20,.018)):o.append(tube([(x,y,top+z) for x,y in outline(a,b,p,90,k)],w,m,True))
    for sx in(1,-1):
        for sy in(1,-1):
            f=.80 if cushion else .74;o.append(tube([(sx*a*f*.45,sy*b*f*.45,top-.24),(sx*a*f*1.03,sy*b*f*1.03,top-.03),(sx*a*f*1.03,sy*b*f*1.03,top+.03),(sx*a*f*.95,sy*b*f*.95,top+.055)],.017,m))
    n=26 if cushion else 22;q=outline(a+.062,b+.062,p,400);q=np.array(q+[q[0]]);d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]
    for i in range(n):
        s_=d[-1]*i/n;x,y=np.interp(s_,d,q[:,0]),np.interp(s_,d,q[:,1]);g=.036;o.append(gem(g,g,clear,2,8,(x,y,top-.012)));o.append(torus(g+.004,.0085,(x,y,top-.016),m,n=24))
    for sgn in(1,-1):
        for i in range(8):
            t=sgn*(.34+i*.105);g=.030
            for y in((-1,1) if silver else (0,)):
                yy=y*.10*max(0,cos(t))**1.2;e=[gem(g,g,clear,2,8),torus(g+.004,.008,(0,0,-.004),m,n=20)];group(e,((R+r*.95)*sin(t),yy,(R+r*.95)*cos(t)),(0,t,0));o+=e
    return o
if which=='ring':
    p=room('#F0C3C8');box((0,0,.45),(1.5,1.2,.9),p,.025,.2);o=ringset(GOLD(.13),(1,.30,.46,1));group(o,(0,0,0),(rad(38),0,rad(24)),1,.9);light((0,0,1.6),1.5,see=1.7);soft((2.5,-4,4),(0,0,1.6),2,2,60);cam(1.52,9,128,1.0)
if which=='solitaire':
    p=room('#C9D3E6');box((0,0,.45),(1.5,1.2,.9),p,.025,-.25);o=ringset(SILVER(),(1,1,1,1),False,True);group(o,(0,0,0),(rad(38),0,rad(-26)),1,.9);light((0,0,1.6),1.5,see=1.7);soft((2.5,-4,4),(0,0,1.6),2,2,60);cam(1.52,9,128,1.0)
if which=='bangles':
    p=room('#EBC9BC');cyl(.62,3.4,(0,0,1.7),p,.03);G=GOLD(.14);clear=stone((1,1,1,1),2.0);z=.95;import random;random.seed(4)
    for i,(r,kind) in enumerate([(.05,0),(.036,1),(.085,2),(.036,3),(.05,0),(.030,1),(.036,3)]):
        z+=r+.075;t=(rad(random.uniform(-3.5,3.5)),rad(random.uniform(-3.5,3.5)),0);R=.75
        if kind==2:
            N=300;o=[tube([(R*cos(a),R*sin(a),0) for a in np.linspace(0,2*pi,N,endpoint=False)],r,G,True)]
        elif kind==1:o=[tube([((R+.018*cos(40*a+q))*cos(a),(R+.018*cos(40*a+q))*sin(a),.018*sin(40*a+q)) for a in np.linspace(0,2*pi,1400,endpoint=False)],.019,G,True) for q in(0,pi)]
        elif kind==3:
            o=[torus(R,r*.8,(0,0,0),G)]
            for k in range(64):
                a=2*pi*k/64;e=[gem(.026,.026,clear,2,8)];group(e,((R+r*.75)*cos(a),(R+r*.75)*sin(a),0),(0,pi/2,a));o+=e
        else:o=[torus(R,r,(0,0,0),G)]
        group(o,(random.uniform(-.04,.04),-.06,z),t);z+=r+.04
    light((0,0,1.6),1.7);soft((2.5,-4,3),(0,0,1.6),2,3,70);cam(1.6,9,100,.7)
if which in('pearl','layers'):
    p=room('#F3DAD2' if which=='pearl' else '#E9C5C4',arch=1.9,top=3.2);G=GOLD(.15);y=1.95 if False else 0;w=box((0,.25,1.9),(3.0,.3,3.8),p,.06);y=.06
    if which=='pearl':
        q=hang(-.95,.95,4.4,3.0,y);chain(q,G,.062,.036,.0075);P=mat('pearl',(.93,.86,.78,1),.16,coat=1,spec=.7,sheen=.3);prim('uv_sphere',P,radius=.17,location=(0,y-.10,1.4-.24),segments=96,ring_count=64);torus(.035,.009,(0,y-.05,1.4-.03),G,(pi/2,0,0),40);cyl(.045,.05,(0,y-.10,1.4-.075),G,.012,48)
        light((0,0,1.7),1.5);cam(1.75,9,105,.15)
    else:
        chain(hang(-.75,.75,4.3,2.0,y),G,.075,.045,.009);chain(hang(-1.0,1.0,4.5,2.75,y-.03),G,.20,.115,.024);chain(hang(-1.05,1.05,4.6,3.35,y),G,.062,.036,.0075);z=4.6-3.35-.30
        m=[cyl(.26,.05,(0,0,0),G,.015,120,(pi/2,0,0)),torus(.26,.022,(0,0,0),G,(pi/2,0,0)),torus(.19,.010,(0,-.028,0),G,(pi/2,0,0))]
        for k in range(24):a=2*pi*k/24;m.append(prim('uv_sphere',G,radius=.014,location=(.225*cos(a),-.03,.225*sin(a)),segments=20,ring_count=12))
        for k in range(8):
            a=2*pi*k/8;L=.15 if k%2==0 else .09;m.append(tube([(0,-.03,0),(L*cos(a),-.03,L*sin(a))],.014,G,radii=[1.4,.05]))
        m.append(torus(.045,.012,(0,0,.30),G,(0,pi/2,0),40));group(m,(0,y-.06,z));light((0,0,1.7),1.6);cam(1.8,9,100,.15)
if which=='chain':
    p=room('#DCC9E3');box((0,0,.4),(2.2,1.7,.8),p,.03,.12);G=GOLD(.13);q=[(.80*cos(t),.52*sin(t)*(1+.10*sin(2*t)),.8+.055) for t in np.linspace(.12,2*pi-.12,400)];c=chain(q,G,.23,.145,.031,up=(0,0,1),flat=rad(24));a=(.80*cos(.12),.52*sin(.12),.85);b=(a[0],-a[1],.85);tube([a,((a[0]+.10),0,.86),b],.026,G);torus(.075,.018,(.87,-.02,.86),G,(.3,0,0),60)
    light((0,0,.9),1.7);soft((2,-4,4),(0,0,1),2,2,60);cam(.98,9,112,3.4)
if which=='crescent':
    p=room('#E8CDD6');G=GOLD(.13);box((0,.35,.5),(2.4,.9,1.0),p,.03);tube([(-1.0,0,2.75),(1.0,0,2.75)],.022,G);[tube([(x,0,2.75),(x,0,1.0)],.022,G) for x in(-1.0,1.0)]
    for x,ry in((-.42,.16),(.42,-.16)):
        N=120;ts=np.linspace(-2.35,2.35,N);R=.34;pts=[(R*sin(t+.0),0,-R*cos(t)) for t in ts];rr=[max(.04,cos(t/2.35*pi/2)**.8) for t in ts];o=[tube(pts,.105,G,radii=rr)];o.append(torus(.055,.013,(0,0,.62),G,(0,pi/2,0),40));o.append(tube([(0,0,.57),(0,0,.36),(0,0,.30)],.009,G));st=gem(.07,.07,stone((1,1,1,1),2.1),2,12);group([st],(0,0,0),(pi/2,0,0));group([st],(0,-.02,.02));o+=[st,torus(.074,.012,(0,-.01,.02),G,(pi/2,0,0),50),tube([(0,0,.30),(0,-.01,.09)],.008,G)]
        group(o,(x,0,2.68-.62),(0,0,ry))
    light((0,0,2),1.6);soft((2.5,-4,3),(0,0,2),2,3,60);cam(1.9,9,108,.35)
def lip(col,x,y,ry=0,h=.62,cap=True,base=0,case='#120C0A'):
    K=mat('case',lin(case),.22,coat=1);G=GOLD(.14);o=[cyl(.21,.72,(0,0,.36),K,.02),cyl(.213,.05,(0,0,.70),G,.008),cyl(.165,.34,(0,0,.88),G,.012)];r=.135;B=mat('bullet',col,.34,spec=.45,coat=.15);n=96;v=[];f=[];rings=[]
    z0=1.0;sl=.17
    for z,k,t in((0,1,0),(h*.28,1,0),(h*.8,1,1),(h*.8+.02,.985,1),(h*.8+.034,.95,1),(h*.8+.042,.88,1),(h*.8+.05,.6,1),(h*.8+.054,.3,1),(h*.8+.055,.02,1)):
        rings.append([(r*k*cos(a),r*k*sin(a),z0+z+t*sl*k*cos(a-.9)) for a in np.linspace(0,2*pi,n,endpoint=False)])
    v=[q for R in rings for q in R]
    for i in range(len(rings)-1):
        for k in range(n):f.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
    o.append(mesh(v,f,B));group(o,(x,y,base),(0,0,ry));return o
def cap(x,y,base,rot=0,lying=False,case='#120C0A'):
    K=mat('case',lin(case),.22,coat=1);G=GOLD(.14);o=[cyl(.215,.80,(0,0,.40),K,.02),cyl(.218,.045,(0,0,.05),G,.008)];group(o,(x,y,base),(0,pi/2,rot) if lying else (0,0,rot),1,base);return o
if which=='lipstick':
    p=room('#EDB9BE');box((0,0,.35),(2.0,1.5,.7),p,.03,.15);lip(lin('#C4566A'),.28,0,0,base=.7);cap(-.45,-.15,.7,.5,True);light((0,0,1.5),1.4);soft((2.5,-4,3),(0,0,1.5),1.4,3,70);cam(1.45,9,115,.9)
if which=='makeup':
    p=room('#F0C9BE');box((0,.35,.45),(2.6,1.0,.9),p,.03);box((0,-.55,.2),(2.6,1.0,.4),p,.03);C='#D9B08C'
    for x,c,h in((-.75,'#A8323E',.62),(-.15,'#C4566A',.50),(.45,'#8A3B34',.62)):lip(lin(c),x,.3,x*3,h,base=.9)
    G=GOLD(.12);o=[cyl(.46,.09,(0,0,.045),G,.02),cyl(.40,.02,(0,0,.092),mat('powder',lin('#D99A86'),.9),.004)];group(o,(.55,-.6,.4),(0,0,0));o=[cyl(.46,.07,(0,0,0),G,.02,rot=(pi/2,0,0)),cyl(.40,.01,(0,-.037,0),mat('mirror',(.9,.9,.9,1),.02,1),.002,rot=(pi/2,0,0))];group(o,(.55,-.12,.4),(rad(-14),0,0),1,.44);cap(-.55,-.6,.4,.35,True)
    light((0,0,1.2),2.0);soft((2.5,-4,3),(0,0,1.2),2,3,70);cam(1.25,9.5,105,1.5)
if which=='sunglasses':
    p=room('#D3DDC8');box((0,0,.45),(2.5,1.5,.9),p,.03,-.12);G=GOLD(.13);L=mat('lens',(.02,.10,.055,1),.02,trans=.55,ior=1.45,coat=1,spec=.9);o=[]
    for x in(-.47,.47):
        o.append(torus(.38,.018,(x,0,0),G,(pi/2,0,0)));o.append(prim('uv_sphere',L,radius=1,location=(x,.0,0),segments=96,ring_count=48));o[-1].scale=(.375,.018,.375)
        q=1 if x>0 else -1;o.append(tube([(x+q*.36,0,.14),(x+q*.42,.0,.16),(x+q*.44,.05,.16)],.017,G));o.append(tube([(x+q*.44,.05,.16),(x+q*.45,.7,.15),(x+q*.44,1.15,.12),(x+q*.43,1.40,.02),(x+q*.42,1.55,-.16)],.015,G));o.append(tube([(x-q*.30,.0,-.12),(x-q*.24,.09,-.10),(x-q*.24,.12,-.04)],.008,G))
    o.append(tube([(.11*t,.0-.03*(1-t*t),.10+.05*(1-t*t)) for t in np.linspace(-1,1,40)],.018,G));group(o,(0,-.25,0),(rad(-4),0,rad(32)),1,.9);light((0,0,1.4),1.6);soft((2.5,-4,3),(0,0,1.3),2,3,60);cam(1.2,9,110,1.9)
shoot(out)
