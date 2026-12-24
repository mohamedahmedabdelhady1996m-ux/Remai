import subprocess,sys
from PIL import Image
P='/home/user/remai/mobile/apps/buyer/public/'
def rd(n,mode):  # ffmpeg brings the 16-bit down to 8 with dither
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'p-{n}.png','-sws_dither','ed','-pix_fmt',mode,f'q-{n}.png'],check=True);return Image.open(f'q-{n}.png')
f=rd('full','rgb24');a=rd('alpha','rgba').split()[3]
for w,s in((1440,''),(980,'-s')):
    h=round(w*1.07);i=f.resize((w,h),Image.LANCZOS);i.putalpha(a.resize((w,h),Image.LANCZOS));i.save(P+f'gold-full{s}.webp',quality=86,method=5,exact=True,alpha_quality=95)
for n in('rim','left','right'):
    i=rd(n,'rgb24').resize((900,963),Image.LANCZOS);i.save(P+f'gold-{n}.webp',quality=78,method=5)
# the mark for the head of the page
m=f.copy();m.putalpha(a);b=(int(2400*.08),int(2568*.05),int(2400*.955),int(2568*.665));m=m.crop(b);print(m.size)
m.resize((372,round(372*m.size[1]/m.size[0])),Image.LANCZOS).save('mark.webp',quality=90,exact=False,method=6)
import os
for n in os.listdir(P):
    if n.startswith('gold'):print(n,os.path.getsize(P+n))
