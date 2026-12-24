import sys;sys.path.insert(0,'/tmp/b')
import scene;from scene import *
def world(z): z.node_tree.nodes
def load(rough=.205):
    d=np.load('/tmp/r/logo.npz');K=.01
    M,b=bsdf('gold',Base_Color=(1.0,.655,.245,1),Metallic=1.,Roughness=rough);b.inputs['Coat Weight'].default_value=0
    for i in range(int(d['n'])):
        V=d[f'V{i}'].astype('f8');V=np.c_[(V[:,0]-718)*K,-(V[:,1]-800)*K,V[:,2]*K];F=d[f'F{i}']
        a,b_,c=V[F[:200,0]],V[F[:200,1]],V[F[:200,2]];nz=np.cross(b_-a,c-a)[:,2].sum()
        if nz<0:F=F[:,::-1]
        mesh(f'g{i}',V,F,M)
    return M
def strip(ang,el,dist,w,h,p,col=(1,1,1),to=(0,0,0)):
    a,e=math.radians(ang),math.radians(el);loc=(to[0]+dist*math.sin(a)*math.cos(e),to[1]+dist*math.sin(e),to[2]+dist*math.cos(a)*math.cos(e));return area(loc,to,w,p,col,h)
def dome(s,front=.34,up=.75,down=.10,col=(1,.90,.74)):
    """what the gold sees where there is no lamp: a room that is brighter above than below, with soft edges to it"""
    nt=s.world.node_tree;L=nt.links;N=nt.nodes;bg=next(n for n in N if n.type=='BACKGROUND');tc=N.new('ShaderNodeTexCoord');sx=N.new('ShaderNodeSeparateXYZ');L.new(tc.outputs['Generated'],sx.inputs[0])
    r=N.new('ShaderNodeValToRGB');r.color_ramp.interpolation='EASE';m=N.new('ShaderNodeMapRange');m.inputs[1].default_value=-1;m.inputs[2].default_value=1;L.new(sx.outputs['Y'],m.inputs[0]);L.new(m.outputs[0],r.inputs[0])
    e=r.color_ramp.elements;g=lambda v:(col[0]*v,col[1]*v,col[2]*v,1);e[0].position=.05;e[0].color=g(down);e[1].position=.95;e[1].color=g(up*.5)
    for p,v in((.36,down*1.3),(.47,front*.75),(.53,front),(.62,up),(.70,up*.45)): k=r.color_ramp.elements.new(p);k.color=g(v)
    L.new(r.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=1
