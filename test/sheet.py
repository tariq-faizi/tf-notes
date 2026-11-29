import sys,glob
from PIL import Image
files=sys.argv[2:]; out=sys.argv[1]
ims=[Image.open(f).convert('RGB') for f in files]
w=300; ims=[i.resize((w,int(i.height*w/i.width))) for i in ims]
h=max(i.height for i in ims); sheet=Image.new('RGB',(w*len(ims)+10*(len(ims)-1),h),'#888')
for k,i in enumerate(ims): sheet.paste(i,(k*(w+10),0))
sheet.save(out,quality=85)
