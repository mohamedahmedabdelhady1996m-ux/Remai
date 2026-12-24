import numpy as np,colorsys
from PIL import Image,ImageFilter,ImageDraw
def trim(i):return i.crop(i.getchannel('A').point(lambda v:255*(v>20)).getbbox())
def sv(i,n):i=trim(i);j=Image.new('RGBA',(i.width+16,i.height+16),(0,0,0,0));j.paste(i,(8,8));j.save(f'c-{n}.png');print(n,j.size)
def turn(i,a):return i.rotate(a,Image.BICUBIC,expand=True)
b=Image.open('c-look-bag-2.png');sv(turn(trim(b),13.2),'bag')
h=Image.open('c-look-heels-2.png');sv(turn(trim(h),-9),'pump')
t=Image.open('c-bag-teal.png').convert('RGBA');a=np.array(t);H=np.array(t.convert('RGB').convert('HSV')).astype(int)
print(H.shape);np.save('t.npy',a)
p=Image.open('c-pumps.png');a=np.array(p);a[:, :,3][:560]*=0;
yy,xx=np.mgrid[:a.shape[0],:a.shape[1]];a[...,3][(yy<560)|((yy<700)&(xx>440))]=0;sv(Image.fromarray(a),'floral')
P=[(154,800),(172,740),(230,640),(296,510),(335,455),(362,462),(400,415),(480,470),(480,500),(545,455),(560,420),(700,330),(830,380),(900,600),(900,840),(645,1160),(530,1078),(420,998),(300,926),(206,870),(162,840)]
m=Image.new('L',t.size,0);ImageDraw.Draw(m).polygon(P,fill=255);m=m.filter(ImageFilter.GaussianBlur(1));q=np.array(t);q[...,3]=(q[...,3].astype(int)*np.array(m)//255).astype('u1');sv(turn(trim(Image.fromarray(q)),31),'tealbag')
