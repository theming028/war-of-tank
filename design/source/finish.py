from PIL import Image,ImageEnhance,ImageFilter,ImageDraw,ImageFont,ImageChops
import numpy as np, os,random,math
out=os.environ.get('OUT','.')
def grade(path,v=.30):
 im=Image.open(path).convert('RGB');a=np.array(im).astype('float32')/255;h,w=a.shape[:2];y,x=np.ogrid[-1:1:complex(h),-1:1:complex(w)];lum=a.mean(axis=2);m=1-v*(x*x+y*y)*.57; a=a*(m[:,:,None]+.085*lum[:,:,None])*[.91,.992,1.037]+[0,.008,.022];a=np.clip(a,0,1);bright=np.maximum(a.max(axis=2)-.75,0)*3.55;g=Image.fromarray(np.clip(a*bright[:,:,None]*255,0,255).astype('uint8'));im=Image.fromarray(np.clip(255*a,0,255).astype('uint8'));im=ImageChops.screen(im,ImageEnhance.Brightness(g.filter(ImageFilter.GaussianBlur(16))).enhance(.52));return im.filter(ImageFilter.UnsharpMask(radius=1.7,percent=75,threshold=4))
i=grade('portrait.png',.56);i.save('hero.jpg',quality=96,subsampling=0);i.save(out+'/铁甲夜班-抢修车近景.png');i=grade('board.png',.54);i.resize((1050,700)).save('minifield.png')
from PIL import ImageOps
w,h=i.size
def lay():return Image.new('RGBA',i.size,(0,0,0,0))
def compose(layer):i.paste(layer,(0,0),layer)
a=lay();d=ImageDraw.Draw(a)
for y in range(160):
 d.line((0,y,w,y),(5,15,25,int(220*(1-y/160)**1.4)));d.line((0,h-y-1,w,h-y-1),(4,14,23,int(220*(1-y/160)**1.5)))
for x in [685,1234,411,1417]:d.line((x-27,638,x+27,638),(0,0,0,0))
compose(a);a=lay();d=ImageDraw.Draw(a);gold='#FFBC47';aqua='#66FFE5';white='#FFF6DD';red='#FF6351';bg='#0A1A25'
def t(x,y,st,n,c=white,ac='lm',latin=False):
 name='DIN-BlackAlternate.otf' if latin else 'Source_Han_Sans_SC_Bold.otf';font=ImageFont.truetype('fonts/'+name,n);d.text((x,y),st,font=font,anchor=ac,fill=c,stroke_width=2,stroke_fill='#10202B')
def p(x,y,c):d.polygon([(x-15,y-10),(x+15,y-10),(x,y+6)],c,outline=bg,width=2)
for x,y in [(684,316),(1233,532),(411,668),(1416,233)]:p(x,y,red)
for x,y,c,st in [(775,740,gold,'1P'),(1234,911,aqua,'2P')]:
 d.rounded_rectangle((x-27,y-21,x+27,y+13),radius=6,fill=bg,outline=c,width=2);t(x,y-4,st,23,c,'mm',True);p(x,y+24,c)
for x in [686,1234]:
 y=551
 if x<900:
  d.rounded_rectangle((x-30,y-12,x+30,y+12),radius=7,fill=bg);d.line((x-19,y,x+19,y),red,6)
 else:
  for j in [489,505]:d.line((x-15,j,x,j+7,x+15,j),aqua,5)
for k in [0,1]:
 x=65 if k==0 else 1636;c=gold if k==0 else aqua;t(x,1215,str(k+1)+'P',36,c,'lm',True)
 for j in range(2):
  u=x+74+j*65;d.rounded_rectangle((u,1200,u+41,1231),4,fill=c);d.rectangle((u+8,1202,u+34,1229),bg);d.rectangle((u+11,1205,u+30,1225),c);d.rectangle((u+18,1190,u+23,1218),c)
t(60,55,'06',48,gold,'lm',True);t(139,55,'双闸口',34);t(298,55,'第 2 波 / 共 3 波',23,'#DDE9EA');t(1848,56,'剩余敌车    10',30,white,'rm');t(960,1240,'信号正常',24,aqua,'mm');d.line((865,1239,886,1239),aqua,4);d.line((1034,1239,1055,1239),aqua,4)
x,y=1234,721;d.rounded_rectangle((x-33,y-33,x+33,y+33),12,fill=bg,outline=aqua,width=3);d.polygon([(x-21,y),(x+21,y),(x+11,y+14),(x-12,y+14)],aqua);d.rectangle((x-9,y-13,x+9,y-5),aqua);d.line((x-23,y+21,x+22,y+21),white,2)
for x,y in [(960,1151)]:
 d.polygon([(x,y-30),(x+19,y-22),(x+17,y-4),(x,y+12),(x-17,y-4),(x-19,y-22)],bg,outline=white,width=3);d.ellipse((x-6,y-16,x+6,y-4),aqua)
compose(a)
random.seed(27)
for x,y,dx,dy,c in [(902,806,1,0,'#FFAF30'),(1234,821,0,-1,'#75E5FF'),(1234,658,0,1,'#FF5826')]:
 a=lay();d=ImageDraw.Draw(a);d.line((x-42*dx,y-42*dy,x,y),c,9);d.ellipse((x-10,y-10,x+10,y+10),c);compose(a.filter(ImageFilter.GaussianBlur(10)));compose(a.filter(ImageFilter.GaussianBlur(6)));d=ImageDraw.Draw(i);d.line((x-27*dx,y-27*dy,x,y),c,6);d.line((x-12*dx,y-12*dy,x,y),white,5);d.ellipse((x-4,y-4,x+4,y+4),white)
a=lay();d=ImageDraw.Draw(a);x,y=872,806
for k in range(30):
 ang=random.random()*6.28;r=random.uniform(3,40);u=math.cos(ang);v=math.sin(ang);d.line((x+u*r*.6,y+v*r*.6,x+u*r,y+v*r),gold,random.randint(1,3))
d.ellipse((x-13,y-13,x+13,y+13),white);compose(a.filter(ImageFilter.GaussianBlur(9)));compose(a)
i.save('wide.jpg',quality=95,subsampling=0);i.save(out+'/铁甲夜班-双闸口战斗构图.png');i.resize((1080,720)).save('ui.jpg',quality=91)
