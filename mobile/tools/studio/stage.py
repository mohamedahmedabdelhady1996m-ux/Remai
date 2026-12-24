"""The store's room, photographed empty and in parts, for the owner's app to put any product in: what the dim room gives (a), what the shaft gives (s),
and where the shaft crosses the place of the product (m). Colour is given later, on the phone.   stage.py full|bust|obj a|s|m"""
import sys;sys.path.insert(0,'/tmp/s')
from set import *
k,w=sys.argv[1:3];s=reset(960,1280,48);s.view_settings.view_transform='Raw' if False else 'Standard';s.view_settings.look='None';s.render.image_settings.color_depth='16';s.render.image_settings.color_mode='RGB'
hgt,base={'full':(3.4,0),'bust':(2.6,1.1),'obj':(1.35,.75)}[k];wd={'full':.62,'bust':.5,'obj':.55}[k]
p=room('#bcbcbc',arch=1.5,top=2.9)
if k=='obj':box((0,0,base/2),(2.6,1.3,base),p,.03,.06)
c=base+hgt*(.60 if k!='obj' else .5);light((0,0,c),1.6 if k!='obj' else 1.7,D=(.42,.80,-.42),power=0 if w=='a' else 3.0,tone=(1,1,1),glow=0. if w!='a' else .62)
if w!='a':
    for n in s.world.node_tree.nodes:
        if n.type=='BACKGROUND':n.inputs[1].default_value=0
        if n.type=='MAP_RANGE' and abs(n.inputs[4].default_value-1)<1e-6 and n.inputs[1].default_value==0:n.inputs[4].default_value=0
if w=='m':
    mm=mat('card',(.7,.7,.7,1),1,spec=0);o=mesh([(-6,-.02,0 if k!='obj' else base),(6,-.02,0 if k!='obj' else base),(6,-.02,9),(-6,-.02,9)],[(0,1,2,3)],mm,False)
f=2.9 if k=='obj' else hgt*1.25 if k=='bust' else hgt*1.32;z=base+hgt*.5;d=11
if k=='bust':z=base+f*.5+hgt*.02
camera((0,-d,z+(.05 if k=='bust' else .25)),(0,0,z+(.10 if k=='full' else 0)),36*d/f);shoot(f'/tmp/s/st-{k}-{w}.png')
from bpy_extras.object_utils import world_to_camera_view as wc
if w=='m':
    q=[wc(s,bpy.context.scene.camera,V(v)) for v in((0,0,base),(0,0,base+hgt),(0,2.1,base),(1,0,base))];print('AT',k,[(round(a.x,4),round(1-a.y,4)) for a in q])
