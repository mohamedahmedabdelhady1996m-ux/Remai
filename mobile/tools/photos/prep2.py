from PIL import Image,ImageDraw,ImageFilter
import numpy as np
i=Image.open('c-abaya-black.png').convert('RGBA');a=np.array(i);S=1.5556
def poly(p,b=.8):m=Image.new('L',i.size,0);ImageDraw.Draw(m).polygon([(450+u/S,350+v/S) for u,v in p],fill=255);return np.array(m.filter(ImageFilter.GaussianBlur(b)))/255.
f=poly([(112,380),(150,360),(156,385),(178,560),(181,600),(176,1088),(108,1106)]);n=np.random.default_rng(0).normal(0,1.2,a.shape[:2])
for k,v in enumerate((11,9,13)):a[...,k]=(a[...,k]*(1-f)+(v+n)*f).clip(0,255)
cut=np.maximum.reduce([poly([(108,1104),(178,1086),(180,1330),(100,1330)]),poly([(158,372),(236,288),(300,214),(330,184),(384,182),(384,214),(330,280),(182,440),(177,560)]),poly([(388,126),(470,40),(540,-20),(600,-20),(600,20),(424,164),(416,140),(400,124)])])
a[...,3]=(a[...,3]*(1-cut));a[...,3]=np.maximum(a[...,3],(f*255*(1-cut))).astype('u1')
Image.fromarray(a).save('c-abayab.png')
