import subprocess,sys,os
from PIL import Image
import numpy as np
P='/home/user/remai/mobile/apps/buyer/public/'
for sh in('tall','wide'):
    if not os.path.exists(f'w-{sh}-shaft.png'):continue
    C=[]
    for w in('left','right','shaft'):
        r=subprocess.run(['ffmpeg','-v','error','-i',f'w-{sh}-{w}.png','-f','rawvideo','-pix_fmt','gray16le','-'],capture_output=True,check=True).stdout
        from struct import unpack
        im=Image.open(f'w-{sh}-{w}.png');a=np.frombuffer(r,'<u2').reshape(im.height,im.width)/65535.;L=np.where(a>.04045,((a+.055)/1.055)**2.4,a/12.92);k=np.percentile(L,99.3);print(sh,w,round(k,3));C.append(np.sqrt(np.clip(L/k,0,1)))
    i=Image.fromarray((np.dstack(C)*255+.5).astype('u1'));i.save(P+f'gold-room-{sh}.webp',quality=82,method=6);print(i.size,os.path.getsize(P+f'gold-room-{sh}.webp')//1024,'KB')
