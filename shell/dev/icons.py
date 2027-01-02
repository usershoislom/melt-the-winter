"""Puts together the icons of the site and of Android from shell/dev/fox.png (node shell/dev/icons.js). Run: python shell/dev/icons.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import math
S=1024
def back():
    im=Image.new('RGB',(S,S)); d=ImageDraw.Draw(im)
    for y in range(S):
        t=y/S; d.line([(0,y),(S,y)],fill=tuple(int(a+(b-a)*t) for a,b in zip((58,158,224),(150,214,246))))
    big=Image.new('RGBA',(S*2,S*2),(0,0,0,0)); g=ImageDraw.Draw(big)
    def hexa(x,y,r,top,side,h):
        pts=[(x+r*math.cos(math.pi/3*i),y+r*.62*math.sin(math.pi/3*i)) for i in range(6)]
        low=[(a,b+h) for a,b in pts]; g.polygon([pts[0],pts[1],pts[2],pts[3],low[3],low[2],low[1],low[0]],fill=side); g.polygon(pts,fill=top)
    r=190; rows=[]
    for row in range(6):
        for col in range(-1,8):
            x=col*r*1.5+30; y=1390+row*r*1.09+(r*.545 if col%2 else 0); rows.append((y,x,col))
    for y,x,col in sorted(rows):
        green = 2<=col<=4 and y>1500 or (col==3 and y>1380)
        hexa(x,y+(60 if green else 0),r*.985,(118,200,84) if green else (250,253,255),(74,150,60) if green else (196,220,238),400)
    im.paste(big.resize((S,S),Image.LANCZOS),(0,0),big.resize((S,S),Image.LANCZOS)); return im
def shade(fig):
    a=fig.split()[3].filter(ImageFilter.GaussianBlur(18)).point(lambda v:int(v*.28)); s=Image.new('RGBA',fig.size,(16,50,80,0)); s.putalpha(a); o=Image.new('RGBA',fig.size,(0,0,0,0)); o.alpha_composite(s,(0,14)); o.alpha_composite(fig); return o
bust=Image.open(Path(__file__).with_name('fox.png')).convert('RGBA'); box=bust.getbbox(); bust=bust.crop(box)
def place(w,cy_bottom,k):  # figure width k of the picture, its lower edge at cy_bottom
    f=bust.resize((int(w*k),int(w*k*bust.height/bust.width)),Image.LANCZOS); o=Image.new('RGBA',(w,w),(0,0,0,0)); o.alpha_composite(f,((w-f.width)//2+int(w*.03),int(cy_bottom*w)-f.height) if int(cy_bottom*w)-f.height>=0 else (0,0)); return shade(o)
b=back()
full=b.convert('RGBA'); full.alpha_composite(place(S,1.0,.86)); full=full.convert('RGB'); 
front=place(S,.86,.60); 
R=str(Path(__file__).resolve().parents[2])+'/'
for n in (48,180,192,512): full.resize((n,n),Image.LANCZOS).save(R+f'shell/icons/icon-{n}.png',optimize=True)
m=b.convert('RGBA'); m.alpha_composite(front); m.convert('RGB').resize((512,512),Image.LANCZOS).save(R+'shell/icons/icon-maskable-512.png',optimize=True)
for name,k in {'mdpi':1,'hdpi':1.5,'xhdpi':2,'xxhdpi':3,'xxxhdpi':4}.items():
    n=int(108*k); d=R+f'android/app/src/main/res/mipmap-{name}/'; front.resize((n,n),Image.LANCZOS).save(d+'ic_front.png',optimize=True); b.resize((n,n),Image.LANCZOS).save(d+'ic_back.png',optimize=True)
