"""The room the gold logo stands in, lit by one lamp at a time: python room.py <tall|wide> <left|right|shaft> <pixels across> <samples>"""
import sys;sys.path.insert(0,'/tmp/r')
from render import *
from mathutils import Vector as Vc
shape,which,W,SP=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);UW,UH=(26,47) if shape=='tall' else (64,27.4);H=round(W*UH/UW)
s=reset(W,H,SP);s.view_settings.view_transform='Standard';s.render.image_settings.color_depth='16';s.cycles.use_denoising=True
bg=next(n for n in s.world.node_tree.nodes if n.type=='BACKGROUND');bg.inputs[0].default_value=(0,0,0,1);load()
for o_ in list(bpy.data.objects):
    if o_.type=='MESH':o_.visible_camera=False
M,b=bsdf('onyx',Base_Color=(.30,.27,.25,1),Roughness=.62,Specular_IOR_Level=.4);n=M.node_tree.nodes;l=M.node_tree.links;t=n.new('ShaderNodeTexCoord');a=n.new('ShaderNodeTexNoise');a.inputs['Scale'].default_value=.9;a.inputs['Detail'].default_value=11;a.inputs['Roughness'].default_value=.62;d=n.new('ShaderNodeBump');d.inputs['Strength'].default_value=.26;d.inputs['Distance'].default_value=.35;l.new(t.outputs['Object'],a.inputs[0]);l.new(a.outputs[0],d.inputs['Height']);l.new(d.outputs[0],b.inputs['Normal'])
F,fb=bsdf('floor',Base_Color=(.10,.09,.085,1),Roughness=.16,Specular_IOR_Level=.7)
R,SY,FY,Z0,Z1=8.8,3.6,-10.3,-1.6,-6.2;q=90;A=np.linspace(0,np.pi,181);arc=[(R*np.cos(x),SY+R*np.sin(x)) for x in A];edge=[(R,FY)]+arc+[(-R,FY)]
out=[(q,FY)]+[(q*np.cos(x) if abs(np.cos(x))>.02 else 0.,max(SY,SY+q*np.sin(x))) for x in A]+[(-q,FY)];N=len(edge)
V=[(x,y,Z0) for x,y in edge]+[(x,y,Z0) for x,y in out]+[(x*.985,y if y==FY else SY+(y-SY)*.985,Z0) for x,y in edge]+[(x*.985,y if y==FY else SY+(y-SY)*.985,Z1) for x,y in edge]
f=[(i,N+i,N+i+1,i+1) for i in range(N-1)]+[(2*N+i,3*N+i,3*N+i+1,2*N+i+1) for i in range(N-1)]+[(i,2*N+i,2*N+i+1,i+1) for i in range(N-1)]
def m(nm,v,f,mt):
    e=bpy.data.meshes.new(nm);e.from_pydata([tuple(map(float,x)) for x in v],[],f);e.update();o=bpy.data.objects.new(nm,e);bpy.context.collection.objects.link(o);e.materials.append(mt);return o
m('wall',V,f,M);m('back',[(-q,FY,Z1),(q,FY,Z1),(q,60,Z1),(-q,60,Z1)],[(0,1,2,3)],M);m('floor',[(-q,FY,Z1-1),(-q,FY,70),(q,FY,70),(q,FY,Z1-1)],[(0,1,2,3)],F)
if which=='left': strip(-46,40,30,5,14,9000,(1,1,1),(0,1,-3))
if which=='right': strip(50,30,30,4,14,8000,(1,1,1),(0,0,-3))
if which=='shaft':
    D=Vc((.40,-.52,-.75)).normalized();u=Vc((.643,-.766,0));n_=D.cross(u).normalized();b_=bpy.data.lights.new('s','SUN');b_.energy=5;b_.angle=.012;o=bpy.data.objects.new('s',b_);bpy.context.collection.objects.link(o);o.rotation_mode='QUATERNION';o.rotation_quaternion=(-D).to_track_quat('Z','Y')
    K,_=bsdf('k',Base_Color=(0,0,0,1));c=Vc((.08,1.1,Z1+0))-D*150+n_*0
    for g in(1,-1):
        e=c+n_*g*2.6;p=m('k',[e-u*400,e+u*400,e+u*400+n_*g*400,e-u*400+n_*g*400],[(0,1,2,3)],K);p.visible_camera=p.visible_glossy=p.visible_diffuse=False
c=camera((0,0,60),(0,0,0),80);c.data.sensor_fit='HORIZONTAL' if W>H else 'VERTICAL';c.data.angle=2*math.atan(max(UW,UH)/2/60);c.data.clip_end=500
s.render.filepath=f'/tmp/r/w-{shape}-{which}.png';s.render.image_settings.color_mode='BW';bpy.ops.render.render(write_still=True)
