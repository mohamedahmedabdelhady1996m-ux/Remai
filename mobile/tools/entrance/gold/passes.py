import sys;sys.path.insert(0,'/tmp/r')
from render import *
which,W,SP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);H=round(W*1.07)
s=reset(W,H,SP);s.view_settings.view_transform='AgX';s.view_settings.look='AgX - High Contrast';s.render.image_settings.color_depth='16'
bg=next(n for n in s.world.node_tree.nodes if n.type=='BACKGROUND');bg.inputs[0].default_value=(0,0,0,1)
load()
if which=='alpha': s.render.film_transparent=True;s.cycles.use_denoising=False;s.cycles.max_bounces=0
else:
    s.render.film_transparent=False
    P,b=bsdf('floor',Base_Color=(.004,.003,.003,1),Roughness=.34,Specular_IOR_Level=.42);q=60;mesh('f',np.array([[-q,-q,-.14],[q,-q,-.14],[q,q,-.14],[-q,q,-.14]]),np.array([[0,1,2,3]]),P,False)
if which=='full': dome(s)
if which in('full','left'): strip(-38,34,14,3.2,16,1500,(1,.93,.84))
if which in('full','right'): strip(46,22,14,1.6,18,900 if which=='full' else 1500,(1,.90,.78))
if which=='full': strip(4,70,13,14,3,900,(1,.95,.88));strip(-20,-55,14,12,2,320,(1,.75,.55))
if which in('full','rim'):
    k=1 if which=='full' else 1.5;strip(-80,5,13,2,16,700*k,(1,.9,.8));strip(82,-8,13,2,16,600*k,(1,.85,.7))
    if k>1: strip(0,82,13,16,2,700,(1,.92,.82))
c=camera((0,0,40),(0,0,0),80);c.data.type='ORTHO';c.data.ortho_scale=16.4
s.render.filepath=f'/tmp/r/p-{which}.png';s.render.image_settings.color_mode='RGBA' if which=='alpha' else 'RGB';bpy.ops.render.render(write_still=True)
