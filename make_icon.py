#!/usr/bin/env python3
"""TF Notes launcher icon: rose-magenta gradient, white notepad with lines, check marks and a pencil, white TF pill.
Uses the shared helpers of ~/workspace/app-icons/make_icons_v2.py (base, finish, pill, shadow, L)."""
import os
from PIL import Image, ImageDraw
src=open(os.path.expanduser('~/workspace/app-icons/make_icons_v2.py')).read()
exec(src[:src.index('def calc')])
HERE=os.path.dirname(os.path.abspath(__file__))
def notes():
    img=base((255,120,170),(232,40,120),(150,20,110),(255,205,225))
    l,d=L(); R=(225,40,115,255); P=(255,200,220,255); A=(255,190,60,255)
    # back sheet
    b=Image.new("RGBA",(S,S),(0,0,0,0)); ImageDraw.Draw(b).rounded_rectangle([280,160,740,770],radius=54,fill=(255,255,255,150))
    l.alpha_composite(b.rotate(8,resample=Image.BICUBIC,center=(512,460)))
    x0,y0,x1,y1=262,130,742,780
    d.rounded_rectangle([x0,y0,x1,y1],radius=56,fill=W)
    # header band + spiral rings
    d.rounded_rectangle([x0,y0,x1,y0+120],radius=56,fill=(255,225,236,255)); d.rectangle([x0,y0+70,x1,y0+120],fill=(255,225,236,255))
    for i in range(5):
        cx=x0+72+i*84
        d.rounded_rectangle([cx-13,y0-34,cx+13,y0+52],radius=13,fill=R)
        d.ellipse([cx-20,y0+34,cx+20,y0+74],fill=(255,255,255,255)); d.ellipse([cx-10,y0+44,cx+10,y0+64],fill=R)
    # checklist lines
    for i,w in enumerate([300,230,300,180]):
        y=y0+190+i*104
        on=i<2
        d.rounded_rectangle([x1-110,y-6,x1-50,y+54],radius=16,fill=R if on else W,outline=R,width=10)
        if on: d.line([(x1-98,y+24),(x1-84,y+38),(x1-62,y+10)],fill=W,width=12,joint="curve")
        d.rounded_rectangle([x1-150-w,y+10,x1-150,y+38],radius=14,fill=P if on else R)
    # pencil, diagonal, bottom-left
    pen=Image.new("RGBA",(S,S),(0,0,0,0)); pd=ImageDraw.Draw(pen)
    pd.rounded_rectangle([S/2-40,150,S/2+40,560],radius=20,fill=A)
    pd.rectangle([S/2-40,150,S/2+40,215],fill=(255,120,150,255)); pd.rounded_rectangle([S/2-40,130,S/2+40,190],radius=22,fill=(255,120,150,255))
    pd.rectangle([S/2-40,215,S/2+40,245],fill=(235,235,240,255))
    pd.polygon([(S/2-40,560),(S/2+40,560),(S/2,670)],fill=(255,232,200,255))
    pd.polygon([(S/2-15,628),(S/2+15,628),(S/2,670)],fill=(90,30,70,255))
    pen=pen.rotate(38,resample=Image.BICUBIC,center=(S/2,400)).transform((S,S),Image.AFFINE,(1,0,150,0,1,-190))
    l.alpha_composite(shadow(pen,12,12,90)); l.alpha_composite(pen)
    return finish(img,l,(215,35,110,255))
im=notes(); im.save(os.path.join(HERE,'icon-1024.png'))
for name,px in [('ldpi',36),('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    dd=os.path.join(HERE,'app/res/mipmap-'+name); os.makedirs(dd,exist_ok=True)
    im.resize((px,px),Image.LANCZOS).save(os.path.join(dd,'ic_launcher.png'))
print('icon done')
