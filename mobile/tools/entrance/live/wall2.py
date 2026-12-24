import sys;sys.path.insert(0,'/tmp/b')
from scene import *
from scipy import ndimage as nd
W,H,SP,out=*map(int,sys.argv[1:4]),sys.argv[4]
s=reset(W,H,SP);s.view_settings.look='AgX - Very High Contrast';s.render.film_transparent=False
vw,vh=(16,9) if W>H else (9*W/H,9);nx,ny=(1500,900) if W>H else (620,1300)
x=np.linspace(-vw*.53,vw*.53,nx);y=np.linspace(vh*.53,-vh*.53,ny);X,Y=np.meshgrid(x,y)
if W<H: X=X+1.1
# heavy satin: long folds that fall on a slant, bend round one another and open out
a=-.42;U=X*np.cos(a)+Y*np.sin(a);V=-X*np.sin(a)+Y*np.cos(a)
b=U+1.05*np.sin(V*.33+.6)+.42*np.sin(V*.74+U*.35+2.1)+.16*np.sin(V*1.5-U*.8)
def fold(p,k): s_=np.sin(p);return np.sign(s_)*np.abs(s_)**k
m=.62+.38*np.sin(V*.41+U*.23+1.)
Z=.62*fold(b*1.18+.5*np.sin(V*.5),.82)+.30*m*np.sin(b*2.45+.9*np.sin(V*.62+1.4)+.7)+.125*(1.25-m)*np.sin(b*5.1+1.5*np.sin(V*.9)+U*.4)+.035*np.sin(b*11+2*np.sin(V*1.3))*(1.4-m)
Z+=.05*nd.gaussian_filter(np.random.default_rng(3).normal(size=Z.shape),26)*60*.35
P=np.stack([X-(1.1 if W<H else 0)+.18*np.cos(b*1.18),Y,Z],-1)
I=np.arange(nx*ny).reshape(ny,nx);F=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4)
M,bb=bsdf('satin',Base_Color=(.36,.005,.055,1),Roughness=.43,Anisotropic=.55,Sheen_Weight=.10,Sheen_Roughness=.35,Specular_IOR_Level=.62);bb.inputs['Specular Tint'].default_value=(1,.42,.45,1);bb.inputs['Sheen Tint'].default_value=(1,.3,.4,1)
mesh('a',P.reshape(-1,3),F,M);studio(s.world,.035)
area((-6,6.5,5.5),(-1,0,0),2.6,1000,(1,.80,.72),4.5)
area((8.5,-1,3.2),(2,-.5,0),1.8,230,(1,.42,.46),6)
area((0,-8,4),(0,0,0),3,160,(1,.35,.45))
c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=max(vw,vh);o=bpy.data.objects.new('c',c);o.location=(0,0,12);bpy.context.collection.objects.link(o);s.camera=o
s.render.filepath=out;bpy.ops.render.render(write_still=True)
