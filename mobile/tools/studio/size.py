import onnx,sys,numpy as np
from onnx import numpy_helper as H
s=int(sys.argv[1]);m=onnx.load('cut.onnx');g=m.graph;C={n.output[0]:n for n in g.node if n.op_type=='Constant'};I={i.name:i for i in g.initializer};k=0;seen=set()
for n in g.node:
    if n.op_type!='Concat':continue
    for x in n.input:
        if x in seen:continue
        a=H.to_array(C[x].attribute[0].t) if x in C else H.to_array(I[x]) if x in I else None
        if a is None or a.dtype!=np.int64 or a.size!=2 or a.min()<8:continue
        seen.add(x);b=H.from_array((a*s//1024).astype('i8'));k+=1
        if x in C:C[x].attribute[0].t.CopyFrom(b)
        else:b.name=x;I[x].CopyFrom(b)
for t in(g.input[0],g.output[0]):
    for i,d in enumerate(t.type.tensor_type.shape.dim):
        if i>1:d.dim_value=s
del g.value_info[:];onnx.save(m,f'cut-{s}.onnx');print(s,k)
