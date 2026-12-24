import sys
from rembg import new_session,remove
from PIL import Image
ss=new_session('birefnet-general-lite')
for n in sys.argv[1:]:
    i=Image.open(f'/home/user/remai/mobile/demo/photos/{n}.webp').convert('RGB');o=remove(i,session=ss,post_process_mask=False);o.save(f'/tmp/s/c-{n}.png');print(n,o.getbbox())
