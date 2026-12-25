"""The campaign's room: plaster of one colour, an arch, and one slanting shaft of golden light. Everything in it is modelled."""
import bpy,math,sys,numpy as np
from mathutils import Vector as V,Matrix,Euler
from math import sin,cos,pi,radians as rad
def lin(h):
    h=h.lstrip('#');return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/3294 for i in(0,2,4))+(1,)
def reset(W,H,sp):
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=sp;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.max_bounces=14;c.transmission_bounces=12;c.glossy_bounces=6;c.diffuse_bounces=4;c.caustics_refractive=False;c.caustics_reflective=False;c.sample_clamp_indirect=6;c.use_adaptive_sampling=True;c.adaptive_threshold=.02
    s.render.resolution_x=W;s.render.resolution_y=H;s.render.resolution_percentage=100;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=.35;s.render.image_settings.file_format='PNG'
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;return s
def mat(name,col,rough=.5,metal=0,trans=0,ior=1.5,bump=0,scale=14,coat=0,spec=.5,sheen=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;b=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=col;b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;b.inputs['Transmission Weight'].default_value=trans;b.inputs['IOR'].default_value=ior;b.inputs['Coat Weight'].default_value=coat;b.inputs['Specular IOR Level'].default_value=spec;b.inputs['Sheen Weight'].default_value=sheen
    if bump:
        t=n.new('ShaderNodeTexCoord');a=n.new('ShaderNodeTexNoise');a.inputs['Scale'].default_value=scale;a.inputs['Detail'].default_value=9;a.inputs['Roughness'].default_value=.62;d=n.new('ShaderNodeBump');d.inputs['Strength'].default_value=bump;d.inputs['Distance'].default_value=.04
        a2=n.new('ShaderNodeTexNoise');a2.inputs['Scale'].default_value=1.4;a2.inputs['Detail'].default_value=4;r=n.new('ShaderNodeMapRange');r.inputs[3].default_value=.82;r.inputs[4].default_value=1.16;mx=n.new('ShaderNodeVectorMath');mx.operation='SCALE';mx.inputs[0].default_value=col[:3]
        l.new(t.outputs['Object'],a.inputs[0]);l.new(t.outputs['Object'],a2.inputs[0]);l.new(a.outputs[0],d.inputs['Height']);l.new(d.outputs[0],b.inputs['Normal']);l.new(a2.outputs[0],r.inputs[0]);l.new(r.outputs[0],mx.inputs['Scale']);l.new(mx.outputs[0],b.inputs['Base Color'])
    return m
GOLD=lambda r=.17:mat('gold',(1,.66,.27,1),r,1);SILVER=lambda r=.12:mat('silver',(.90,.90,.92,1),r,1)
def add(o,m=None,smooth=True):
    if m:o.data.materials.clear();o.data.materials.append(m)
    if smooth and o.type=='MESH':
        for p in o.data.polygons:p.use_smooth=True
    return o
def mesh(verts,faces,m,smooth=True):
    d=bpy.data.meshes.new('m');d.from_pydata([tuple(v) for v in verts],[],faces);d.update();o=bpy.data.objects.new('m',d);bpy.context.collection.objects.link(o);return add(o,m,smooth)
def prim(f,m,smooth=True,bevel=0,**k):
    getattr(bpy.ops.mesh,'primitive_'+f+'_add')(**k);o=bpy.context.object;add(o,m,smooth)
    if bevel:
        b=o.modifiers.new('b','BEVEL');b.width=bevel;b.segments=4;b.limit_method='ANGLE'
        if smooth:o.data.shade_smooth();e=o.modifiers.new('e','EDGE_SPLIT');e.split_angle=rad(50)
    return o
def box(loc,size,m,bevel=.02,rot=0):
    o=prim('cube',m,False,bevel,size=1,location=loc,rotation=(0,0,rot));o.scale=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return o
def cyl(r,h,loc,m,bevel=.02,n=160,rot=(0,0,0)): return prim('cylinder',m,True,bevel,radius=r,depth=h,location=loc,vertices=n,rotation=rot)
def torus(R,r,loc,m,rot=(0,0,0),n=160): return prim('torus',m,major_radius=R,minor_radius=r,location=loc,rotation=rot,major_segments=n,minor_segments=28)
def tube(pts,r,m,closed=False,radii=None):
    c=bpy.data.curves.new('c','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=8;c.use_fill_caps=True;s=c.splines.new('POLY');s.points.add(len(pts)-1)
    for i,p in enumerate(pts):s.points[i].co=(*p,1);s.points[i].radius=radii[i] if radii else 1
    s.use_cyclic_u=closed;s.use_smooth=True;o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);c.materials.append(m);return o
def group(objs,loc=(0,0,0),rot=(0,0,0),k=1,floor=None):
    """moves a set of things as one; with `floor`, it is lowered until it stands on that height"""
    bpy.context.view_layer.update();M=Matrix.Translation(V(loc))@Euler(rot).to_matrix().to_4x4()@Matrix.Scale(k,4)
    for o in objs:o.matrix_world=M@o.matrix_world
    bpy.context.view_layer.update()
    if floor is not None:
        dg=bpy.context.evaluated_depsgraph_get();lo=1e9
        for o in objs:
            e=o.evaluated_get(dg);me=e.to_mesh();a=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',a);a=a.reshape(-1,3)@np.array(e.matrix_world)[:3,:3].T+np.array(e.matrix_world)[:3,3];lo=min(lo,a[:,2].min());e.to_mesh_clear()
        for o in objs:o.matrix_world=Matrix.Translation(V((0,0,floor-lo)))@o.matrix_world
        bpy.context.view_layer.update()
    return objs
def room(col,arch=1.55,top=2.6,wall=2.1,deep=1.1):
    m=mat('plaster',lin(col),.88,bump=.24,spec=.25);prim('plane',m,size=60,location=(0,0,0)).visible_glossy=False
    w=box((0,wall+deep/2,6),(40,deep,14),m,0)
    # one cutter for the whole arch, so that no seam shows where the curve starts
    o=[(-arch,-1)]+[(-arch,top*i/12) for i in range(12)]+[(-arch*cos(pi*i/160),top+arch*sin(pi*i/160)) for i in range(161)]+[(arch,top*i/12) for i in range(11,-1,-1)]+[(arch,-1)];n=len(o)
    h=mesh([(x,wall-deep,z) for x,z in o]+[(x,wall+deep*2,z) for x,z in o],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],m)
    bpy.context.view_layer.objects.active=h;h.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');h.select_set(False)
    b=w.modifiers.new('h','BOOLEAN');b.object=h;b.operation='DIFFERENCE';b.solver='EXACT';h.hide_render=True;h.display_type='WIRE'
    b=w.modifiers.new('v','BEVEL');b.width=.03;b.segments=3;b.limit_method='ANGLE';b=w.modifiers.new('n','WEIGHTED_NORMAL');b.keep_sharp=True
    prim('plane',m,size=60,location=(0,wall+deep+.35,0),rotation=(pi/2,0,0));return m
def light(at,width=1.6,power=7.5,D=(.62,.68,-.50),u=(.64,0,-.77),shift=0,tone=(1,.88,.76),glow=1.25,see=1.,soft=.7):
    D=V(D).normalized();u=V(u).normalized();n=D.cross(u).normalized();b=bpy.data.lights.new('sun','SUN');b.energy=power*.42;b.angle=rad(soft);b.color=tone;o=bpy.data.objects.new('sun',b);bpy.context.collection.objects.link(o);o.rotation_mode='QUATERNION';o.rotation_quaternion=(-D).to_track_quat('Z','Y')
    k=mat('k',(0,0,0,1));c=V(at)-D*9+n*shift
    for s in(1,-1):
        q=c+n*s*(width/2);A=[q-u*40,q+u*40,q+u*40+n*s*60,q-u*40+n*s*60];p=mesh(A,[(0,1,2,3)],k,False);p.visible_camera=p.visible_diffuse=p.visible_glossy=p.visible_transmission=False
    # what is not in the shaft is filled by a dim warm room; metal and stones see a brighter one, as they would with a photographer's cards round them
    t=bpy.context.scene.world.node_tree;N=t.nodes;L=t.links;bg=next(x for x in N if x.type=='BACKGROUND');lp=N.new('ShaderNodeLightPath');tc=N.new('ShaderNodeTexCoord');sx=N.new('ShaderNodeSeparateXYZ');L.new(tc.outputs['Generated'],sx.inputs[0]);mr=N.new('ShaderNodeMapRange');mr.inputs[1].default_value=-1;mr.inputs[2].default_value=1;L.new(sx.outputs['Z'],mr.inputs[0])
    r=N.new('ShaderNodeValToRGB');r.color_ramp.interpolation='EASE';e=r.color_ramp.elements;e[0].position=0;e[0].color=(.05,.03,.02,1);e[1].position=1;e[1].color=(.25,.20,.15,1)
    for p_,v in((.45,.12),(.56,.55),(.66,1.5),(.76,.9),(.86,.22)):x=e.new(p_);x.color=(v,v*.90,v*.76,1)
    L.new(mr.outputs[0],r.inputs[0]);L.new(r.outputs[0],bg.inputs[0]);mx=N.new('ShaderNodeMath');mx.operation='MAXIMUM';L.new(lp.outputs['Is Glossy Ray'],mx.inputs[0]);L.new(lp.outputs['Is Transmission Ray'],mx.inputs[1]);m2=N.new('ShaderNodeMapRange');m2.inputs[3].default_value=glow;m2.inputs[4].default_value=see;L.new(mx.outputs[0],m2.inputs[0]);L.new(m2.outputs[0],bg.inputs[1])
def soft(loc,to,w,h,p,col=(1,.9,.78),see=True):
    b=bpy.data.lights.new('a','AREA');b.shape='RECTANGLE';b.size=w;b.size_y=h;b.energy=p;b.color=col;o=bpy.data.objects.new('a',b);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_mode='QUATERNION';o.rotation_quaternion=(V(loc)-V(to)).to_track_quat('Z','Y');o.visible_camera=False;o.visible_diffuse=see;return o
def camera(loc,to,lens=85,f=0,focus=None):
    c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_mode='QUATERNION';o.rotation_quaternion=(V(loc)-V(to)).to_track_quat('Z','Y');c.lens=lens;c.sensor_fit='VERTICAL';c.sensor_height=36
    if f:c.dof.use_dof=True;c.dof.aperture_fstop=f;c.dof.focus_distance=(V(focus or to)-V(loc)).length
    bpy.context.scene.camera=o;return o
def shoot(path): bpy.context.scene.render.filepath=path;bpy.ops.render.render(write_still=True)
# ---- jewellery
def outline(a,b,p,n,k=1,turn=0): return [(k*a*abs(cos(t))**(2/p)*(1 if cos(t)>=0 else -1),k*b*abs(sin(t))**(2/p)*(1 if sin(t)>=0 else -1)) for t in((i+turn)*2*pi/n for i in range(n))]
def gem(a,b,m,p=2.0,n=16,loc=(0,0,0)):
    h=a*.34;d=a*.82;R=[(outline(a,b,p,n,.56),h),(outline(a,b,p,n,.80,.5),h*.62),(outline(a,b,p,n),.03*a),(outline(a,b,p,n),-.03*a),(outline(a,b,p,n,.60,.5),-d*.48)];v=[(x,y,z) for r,z in R for x,y in r];v.append((0,0,-d));f=[tuple(range(n))]
    def tri(i,j,flip):
        for k in range(n):
            q=(k+1)%n
            if flip:f.append((i*n+k,j*n+k,i*n+q));f.append((i*n+q,j*n+k,j*n+q))
            else:f.append((i*n+k,j*n+k,i*n+q)) ;f.append((i*n+q,j*n+k,j*n+q))
    tri(0,1,0)
    for k in range(n):q=(k-1)%n;f.append((n+q,2*n+k,n+k));f.append((n+k,2*n+k,2*n+(k+1)%n))
    for k in range(n):q=(k+1)%n;f.append((2*n+k,3*n+k,3*n+q,2*n+q))
    for k in range(n):q=(k+1)%n;f.append((3*n+k,4*n+k,3*n+q));f.append((3*n+q,4*n+k,4*n+q)) 
    for k in range(n):q=(k+1)%n;f.append((4*n+k,5*n,4*n+q))
    o=mesh([(x+loc[0],y+loc[1],z+loc[2]) for x,y,z in v],f,m,False);bpy.context.view_layer.objects.active=o
    import bmesh;B=bmesh.new();B.from_mesh(o.data);bmesh.ops.recalc_face_normals(B,faces=B.faces);B.to_mesh(o.data);B.free();return o
def stone(col,ior=2.1): return mat('stone',col,0,trans=1,ior=ior,spec=.5)
def link(m,L=.10,w=.06,r=.013,n=48):
    pts=[]
    for i in range(n):
        t=2*pi*i/n;x=(w/2)*cos(t);y=(w/2)*sin(t);y+=(L-w)/2*(1 if sin(t)>=0 else -1);pts.append((x,y,0))
    o=tube(pts,r,m,True);return o
def chain(path,m,L=.10,w=.06,r=.013,up=(0,1,0),flat=0):
    """links along a path, each a quarter turn from the last"""
    P=[V(p) for p in path];S=[0]
    for a,b in zip(P,P[1:]):S.append(S[-1]+(b-a).length)
    pitch=(L-2.3*r)*1.0;base=link(m,L,w,r);out=[];n=int(S[-1]/pitch);j=0
    for i in range(n+1):
        s=i*pitch
        while j<len(S)-2 and S[j+1]<s:j+=1
        t=(s-S[j])/max(1e-9,S[j+1]-S[j]);p=P[j].lerp(P[j+1],min(1,t));d=(P[min(j+1,len(P)-1)]-P[j]).normalized();z=V(up);x=d.cross(z).normalized();z=x.cross(d).normalized();M=Matrix((x,d,z)).transposed().to_4x4();ang=(flat if i%2 else flat+pi/2);o=bpy.data.objects.new('l',base.data);bpy.context.collection.objects.link(o);o.matrix_world=Matrix.Translation(p)@M@Matrix.Rotation(ang,4,'Y');out.append(o)
    bpy.data.objects.remove(base);return out
def hang(x0,x1,z,drop,y,n=200):
    """a chain's own curve between two points"""
    c=(x0+x1)/2;h=(x1-x0)/2;lo,hi=.02,60
    for _ in range(60):
        k=(lo+hi)/2
        if (math.cosh(h*k)-1)/k>drop:hi=k
        else:lo=k
    return [(c+h*t,y,z-drop+(math.cosh(h*t*k)-1)/k) for t in np.linspace(-1,1,n)]
