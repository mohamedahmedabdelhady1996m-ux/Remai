"""photographs for the shop: large at 88, small ones 600 wide. A closer second photograph is cut no narrower than 860, so that it is never stretched much"""
from PIL import Image,ImageFilter
import os,sys
O='/home/user/remai/mobile/demo/photos/';D='/tmp/s2/hi/'
def put(i,n,q=88):
    i=i.convert('RGB');i.save(O+n+'.webp',quality=q,method=6);s=i.resize((600,round(600*i.height/i.width)),Image.LANCZOS).filter(ImageFilter.UnsharpMask(.6,50,2));s.save(O+n+'_s.webp',quality=84,method=6);print(n,i.size,os.path.getsize(O+n+'.webp')//1024,os.path.getsize(O+n+'_s.webp')//1024)
def crop(i,cx,cy,w):  # a closer second photograph, 3:4
    w=max(w,860);h=w*4/3;x=min(max(0,cx*i.width-w/2),i.width-w);y=min(max(0,cy*i.height-h/2),i.height-h);return i.crop((int(x),int(y),int(x+w),int(y+h))).resize((1080,1440),Image.LANCZOS)
J={'gown':('gown-tall',(.50,.42,640)),'abaya':('abaya-tall',(.5,.40,560)),'ring':('ring-tall','ring'),'teal':('teal-tall',(.5,.40,640)),'heels':('pump-tall',(.45,.56,700)),'bag':('bag-tall',(.5,.52,620)),'layers':('layers',(.5,.68,620)),'pearl':('pearl',(.5,.66,620)),'bag-teal':('tealbag',None),'abaya-black':('abayab',(.5,.33,620)),'velvet':('cord',None),'scarf':('scarf',None),'bangles':('bangles',(.5,.5,660)),'crescent':('crescent',(.36,.55,560)),'shirt':('shirt',None),'lipstick':('lipstick',None),'makeup':('makeup',None),'sunglasses':('sunglasses',None),'solitaire':('solitaire',None),'chain':('chain',(.62,.55,640)),'poncho':('poncho',(.5,.72,620)),'floral':('floral',None)}
for n,(f,c) in J.items():
    if len(sys.argv)>1 and n not in sys.argv[1:]:continue
    f=f if f[0]=='/' else D+f+'.png'
    if not os.path.exists(f):print('-',n);continue
    i=Image.open(f).convert('RGB');put(i,'c-'+n)
    if isinstance(c,str):put(Image.open(D+c+'.png'),'c-'+n+'-2')
    elif c:put(crop(i,*c),'c-'+n+'-2')
