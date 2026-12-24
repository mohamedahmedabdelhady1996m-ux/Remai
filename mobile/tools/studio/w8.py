# keeps the network as it is and only stores its weights in 8 bits (a quarter of the size): the arithmetic stays in floating point, so the cut-out does too
import onnx,numpy as np
from onnx import numpy_helper as H,helper as h
m=onnx.load('p.onnx');g=m.graph;I={i.name:i for i in g.initializer};new=[];n8=0
for n in list(g.node):
    if n.op_type!='Conv' or n.input[1] not in I:continue
    w=H.to_array(I[n.input[1]]);
    if w.size<2000:continue
    a=np.abs(w.reshape(w.shape[0],-1)).max(1)/127;a[a==0]=1e-8;q=np.clip(np.round(w/a[:,None,None,None]),-127,127).astype('i1');k=n.input[1];g.initializer.remove(I[k])
    g.initializer.extend([H.from_array(q,k+'_q'),H.from_array(a.astype('f4'),k+'_s'),H.from_array(np.zeros(len(a),'i1'),k+'_z')]);new.append(h.make_node('DequantizeLinear',[k+'_q',k+'_s',k+'_z'],[k],axis=0));n8+=1
old=list(g.node);del g.node[:];g.node.extend(new+old)
del g.output[1:]
onnx.checker.check_model(m);onnx.save(m,'cut.onnx');print(n8,len(m.SerializeToString())//2**20,'MB')
