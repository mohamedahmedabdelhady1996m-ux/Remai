import sys;sys.path.insert(0,'/tmp/s2')
from set import *
# a cut-out photograph stands in the room as a card, so that the same light falls on it and it throws its own shadow
which,col,hgt,W,H,SP,out=sys.argv[1],sys.argv[2],float(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]),int(sys.argv[6]),sys.argv[7];mode=sys.argv[8] if len(sys.argv)>8 else '';lying=mode=='obj';bust=mode=='bust';hung=mode=='hang';gain=float(sys.argv[9]) if len(sys.argv)>9 else .62
s=reset(W,H,SP);p=room(col,arch=1.5,top=2.9)
im=bpy.data.images.load(f'/tmp/s2/c-{which}.png');iw,ih=im.size;A=np.empty(iw*ih*4,'f4');im.pixels.foreach_get(A);A=A.reshape(ih,iw,4)[...,3];ys=np.where(A.max(1)>.5)[0];xs=np.where(A.max(0)>.5)[0];y0,y1=ys[0],ys[-1];x0,x1=xs[0],xs[-1];k=hgt/(y1-y0);cx=(x0+x1)/2
base=.75 if lying else 1.1 if bust else .9 if hung else 0
if hung:G=GOLD(.14);tube([(-2.4,0,base+hgt-.035),(2.4,0,base+hgt-.035)],.03,G)
if lying:box((0,0,base/2),(2.6,1.3,base),p,.03,.06)
z0=base-y0*k;L=-cx*k;m=bpy.data.materials.new('card');m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;b=next(x for x in n if x.type=='BSDF_PRINCIPLED');t=n.new('ShaderNodeTexImage');t.image=im;t.extension='CLIP';b.inputs['Roughness'].default_value=.6;b.inputs['Specular IOR Level'].default_value=.15;g=n.new('ShaderNodeVectorMath');g.operation='SCALE';g.inputs['Scale'].default_value=gain;l.new(t.outputs[0],g.inputs[0]);l.new(g.outputs[0],b.inputs['Base Color']);l.new(t.outputs[1],b.inputs['Alpha'])
em=.10;b.inputs['Emission Strength'].default_value=em;l.new(t.outputs[0],b.inputs['Emission Color'])
o=mesh([(L,0,z0),(L+iw*k,0,z0),(L+iw*k,0,z0+ih*k),(L,0,z0+ih*k)],[(0,1,2,3)],m,False);u=o.data.uv_layers.new();[setattr(u.data[i],'uv',q) for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)])]
c=base+hgt*(.60 if not lying else .5);light((0,0,c),1.6 if not lying else 1.7,D=(.42,.80,-.42),power=9);soft((2,-6,3.5),(0,0,c),3,3,170 if not lying else 90)
z=base+hgt*.5;tall=H/W>1.5;f=(2.9 if not tall else 3.9) if lying else hgt*1.25 if bust else hgt*(1.32 if not tall else 1.55);d=11
if bust:z=base+f*.5+hgt*.02
camera((0,-d,z+(.05 if bust else .25)),(0,0,z+(.0 if lying or bust else .10)),36*d/f);shoot(out)
