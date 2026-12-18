from PIL import Image,ImageDraw,ImageFont
import random,math
random.seed(90)
im=Image.new('RGB',(480,192));d=ImageDraw.Draw(im)
def r(x,y,X,Y,c):d.rectangle((x,y,X,Y),c)
def l(x,y,X,Y,c,w=1):d.line((x,y,X,Y),c,w)
def poly(p,c):d.polygon(p,c)
def dot(x,y,h,c):d.ellipse((x-h,y-h,x+h,y+h),c)
ink='#101E31';lime='#77E5CA'; cream='#FFF2B9'; gold='#FFB448'; red='#F25D37'
for i,c in enumerate(['#101D33','#152843','#193853','#20445C','#29576C','#336A78','#658B8D','#DA8D65']):r(0,i*13,479,i*13+12,c)
for i in range(104):
 x=random.randrange(480);y=random.randrange(69); r(x,y,x,y,random.choice(['#a8e6dd','#7ca9b7','#48728b']))
dot(133,47,29,'#9ABEB3');dot(133,47,26,'#FFE5A2')
for x,y,w in [(97,61,54),(115,66,58),(55,35,51),(149,53,29),(315,35,79),(322,31,34),(7,46,57),(185,39,15)]:r(x,y,x+w,y+1,'#315D70')
for y,c in [(68,'#305568'),(83,'#1D4054')]:
 v=[(x,y+random.randint(-16,8)) for x in range(-5,502,18)];poly([(0,120)]+v+[(500,120)],c)
for i in range(54):
 x=random.randrange(480);y=random.randint(69,92);r(x,y,x+12,100,'#152F44');r(x+2,y-3,x+8,y,'#152F44');
 for j in range(3): r(x+j*4,y+3,x+j*4+1,y+4,random.choice([gold,'#396071','#396071']))
r(0,100,479,191,'#162D40');r(0,107,479,109,'#376173')
for x in range(0,480,36):
 r(x,110,x+4,142,ink);l(x,110,x+35,132,ink,3);l(x,132,x+35,110,ink,3)
for x in range(3,239,49):
 r(x,89,x+46,104,'#101C2E');r(x+2,87,x+44,89,'#669492');r(x,99,x+46,100,'#CB673A');r(x+1,91,x+44,97,'#2D4D5B')
 for j in range(6):r(x+3+7*j,92,x+6+7*j,96,random.choice([gold,cream,'#BD7548']))
 for j in (8,38):dot(x+j,105,2,ink)
poly([(247,104),(247,88),(265,88),(278,98),(278,104)],ink);r(249,91,256,97,gold);poly([(259,90),(264,90),(270,96),(259,96)],cream);r(247,99,277,100,red);r(275,98,279,99,cream)
for x in [36,209,413]:
 r(x,62,x+2,106,ink);r(x-5,64,x+15,65,ink);l(x,72,x+10,65,ink);l(x-120,64,x,64,'#214155')
for y in range(134,192):r(0,y,479,y,ink if y>150 else '#243C4B')
for i in range(350):
 x=random.randrange(480);y=random.randrange(134,192);r(x,y,x+random.randrange(2,15),y,random.choice(['#244253','#305762','#1A3046','#101D2E']))
for x in [61]:
 r(x,47,x+4,165,ink);r(x+1,50,x+1,160,'#618087');r(x-5,149,x+9,166,ink);r(x-7,37,x+10,79,ink);r(x-5,35,x+8,81,ink);r(x-5,35,x+7,36,'#628691');
 for y,c in [(44,'#633943'),(58,'#504039'),(72,lime)]:dot(x+1,y,5,'#1E3946');dot(x+1,y,4,c)
 dot(x+1,72,2,cream);r(x-8,91,x+11,101,ink);r(x-6,93,x+9,99,cream);l(x-6,99,x,93,ink,3);l(x+2,99,x+8,93,ink,3)
# relief tank side view
for x in [370,397]: l(x,95,x+8,33,ink,2);l(x+8,33,x+9,31,cream)
poly([(253,132),(426,132),(442,147),(422,171),(277,171),(251,150)],'#091422')
for x in range(279,430,26):
 dot(x,151,15,'#334B51');dot(x,151,12,ink);dot(x,151,8,'#44636B');dot(x,151,4,'#142439');r(x-2,148,x+2,149,'#718677')
for x in range(279,425,9):r(x,167,x+5,169,'#324855')
poly([(232,142),(244,120),(278,110),(409,109),(451,127),(453,143)],ink)
poly([(238,135),(248,121),(290,112),(410,112),(437,124),(370,133)],'#AE593C');poly([(248,121),(288,111),(410,111),(430,120)],gold)
r(236,136,449,138,'#D77639');r(243,139,448,142,'#734234');r(393,121,439,135,'#4E4440')
for x in range(396,438,5):r(x,123,x+1,132,ink)
r(315,73,352,82,ink);r(316,72,350,74,gold);r(327,64,342,71,ink);r(330,65,341,67,lime)
poly([(275,102),(301,78),(381,78),(401,101),(395,111),(283,111)],ink)
poly([(282,101),(303,81),(378,81),(393,102),(315,102)],'#DF7438');poly([(301,81),(378,81),(383,87),(295,87)],gold);poly([(318,90),(378,90),(392,105),(319,105)],'#9A5039');r(291,106,393,108,'#643735')
r(164,87,292,96,ink);r(166,88,292,90,gold);r(172,91,286,92,'#A65238');r(152,84,174,98,ink);r(153,85,170,88,gold);r(155,89,169,94,'#514648');r(249,85,279,99,ink);r(250,86,278,90,'#D9783B');r(285,86,308,103,'#773934');r(289,85,308,99,gold)
for x in [343,351]:poly([(x,93),(x+4,93),(x-1,101),(x-5,101)],cream)
r(245,124,260,130,ink);r(247,125,257,128,cream);r(241,132,251,133,gold);r(431,137,440,139,red)
for i in range(63):
 x=random.randint(0,479);y=random.randrange(170,194);l(x,y,x+random.randrange(-8,9),y-random.randint(1,16),'#0B1929',2)
im.resize((1920,768),0).save('night.png')
# schematic
im=Image.new('RGB',(1620,900),'#102235');d=ImageDraw.Draw(im)
def text(x,y,s,n=32,c='#E9F1E6',a='mm',b=False):d.text((x,y),s,fill=c,font=ImageFont.truetype('fonts/Source_Han_Sans_SC_'+('Bold' if b else 'Regular')+'.otf',n),anchor=a)
def xy(x,y):return 60+(x-1)*62,77+(y-1)*62
for x in range(1,18):
 text(xy(x,1)[0],23,chr(64+x),22,'#8EA9B5');
 for y in range(1,14):
  i,j=xy(x,y);r(i-30,j-30,i+30,j+30,'#1B3547' if (x+y)%2 else '#1C384B');
  if x==1:text(15,j,str(y),20,'#8EA9B5')
for x,y in [(4,2),(5,2),(7,2),(8,2),(10,2),(11,2),(13,2),(14,2),(2,5),(4,5),(5,5),(7,5),(8,5),(9,5),(10,5),(11,5),(13,5),(14,5),(16,5),(5,8),(5,9),(13,8),(13,9),(2,10),(3,10),(15,10),(16,10),(7,11),(11,11)]:
 i,j=xy(x,y);r(i-28,j-28,i+28,j+28,'#566E7C');r(i-23,j-23,i+23,j+23,'#3D5669');l(i-22,j+21,i+22,j-21,'#566E7C',5)
for x,y in [(2,3),(3,3),(15,3),(16,3),(8,7),(10,7),(8,8),(10,8),(6,10),(12,10),(8,11),(9,11),(10,11),(8,12),(10,12),(8,13),(10,13)]:
 i,j=xy(x,y)
 for k in range(3):
  for u,v in ([(-28,-1),(2,28)] if k!=1 else [(-28,-16),(-13,13),(16,28)]): r(i+u,j-28+19*k,i+v,j-12+19*k,'#BC6945')
for x,y in [(6,1),(9,1),(12,1)]:
 i,j=xy(x,y);poly([(i-21,j-14),(i+21,j-14),(i,j+15)],'#FF826A')
for x in range(1,18):
 if x in [6,12]:continue
 i,j=xy(x,6);r(i-31,j-30,i+30,j+30,'#256681');l(i-23,j-7,i-1,j-7,'#5BACC3',4);l(i+5,j+9,i+23,j+9,'#5394A7',4)
for x,y,s,c in [(6,6,'关',gold),(12,6,'开',lime),(9,9,'靶',cream),(7,13,'1P',gold),(11,13,'2P',lime),(9,13,'站',cream),(12,8,'船',lime)]:
 i,j=xy(x,y);r(i-28,j-28,i+28,j+28,c);r(i-23,j-23,i+23,j+23,ink);text(i,j-2,s,32,c,b=True)
for x,n,c in [(6,5,gold),(12,7,lime)]:
 i,j=xy(x,1)
 for k in range(j+37,xy(x,n)[1]-8,23):r(i-3,k,i+3,k+11,c)
 j=xy(x,n)[1];poly([(i-13,j-9),(i+13,j-9),(i,j+12)],c)
for y in range(9,12):
 i,j=xy(12,y);r(i-3,j-21,i+3,j+9,lime)
i,j=xy(12,12);l(i,j,i-61,j,lime,6);poly([(i-61,j-12),(i-61,j+12),(i-79,j)],lime)
for y in [9]:
 i,j=xy(7,y);l(i,j,i+73,j,cream,6);poly([(i+73,j-12),(i+73,j+12),(i+94,j)],cream)
text(1135,63,'06   /   双闸口',43,cream,'lm',True);text(1135,130,'换向前的战术示意',30,'#B8CCD1','lm')
for y,a,b,c in [(228,'F6   西闸已关','阻挡车体和炮弹。',gold),(365,'L6   东闸已开','快车正向浮筒逼近。',lime),(502,'I9   联动信号靶','从 G9 向右射击换闸。',cream),(639,'I13   站台信号机','留人盯住两侧缺口。',cream)]:
 text(1135,y,a,33,c,'lm',True);text(1135,y+54,b,29,'#D7E5E5','lm')
l(1135,753,1550,753,'#476476',2);text(1135,797,'灰色为钢墙，棕色为砖墙。',28,'#B8CCD1','lm');text(1135,846,'蓝色水道可供炮弹穿过。',28,'#B8CCD1','lm')
im.save('plan.png')
