import bpy as b,random as rr,math,sys,os
from math import pi,sin,cos
from mathutils import Vector,Euler,Matrix
rr.seed(162); R=rr.uniform;C=rr.choice
b.ops.wm.read_factory_settings(use_empty=True);s=b.context.scene;L=s.collection.objects
s.render.engine='CYCLES';s.cycles.samples=6;s.cycles.max_bounces=3;s.cycles.diffuse_bounces=1;s.cycles.glossy_bounces=2;s.cycles.use_denoising=True;s.cycles.use_adaptive_sampling=True;s.render.threads_mode='FIXED';s.render.threads=4
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=0.1
s.world=b.data.worlds.new('mist');s.world.use_nodes=True;s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.26,.39,.62,1);s.world.node_tree.nodes.get('Background').inputs[1].default_value=.33
cache={};meshes={};trs=Matrix.Identity(4)
def col(h):return tuple((int(h[j:j+2],16)/255)**2.2 for j in [0,2,4])+(1,)
def mat(h,metal=0,rough=.44,noise=0,em=0):
 key=(h,metal,rough,noise,em)
 if key in cache:return cache[key]
 a=b.data.materials.new(h);cache[key]=a;a.use_nodes=True;nt=a.node_tree;p=nt.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=col(h);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if em:p.inputs['Emission Color'].default_value=col(h);p.inputs['Emission Strength'].default_value=em
 if noise:
  n=nt.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=noise;n.inputs['Detail'].default_value=5;n.inputs['Roughness'].default_value=.68;coord=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(coord.outputs['Object'],n.inputs[0]);bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.32;bump.inputs['Distance'].default_value=.045;nt.links.new(n.outputs[0],bump.inputs['Height']);nt.links.new(bump.outputs[0],p.inputs['Normal']);ramp=nt.nodes.new('ShaderNodeValToRGB');e=ramp.color_ramp.elements;e[0].position=.25;e[0].color=tuple(i*.38 for i in col(h)[:3])+(1,);e[1].position=.75;e[1].color=tuple(i*1.38 for i in col(h)[:3])+(1,);nt.links.new(n.outputs[0],ramp.inputs[0]);nt.links.new(ramp.outputs[0],p.inputs['Base Color'])
 return a
def obj(pos,dim,m,bev=0,rot=(0,0,0),n=0):
 key=(*dim,m.name,n,bev);data=meshes.get(key);x,y,z=[k*.5 for k in dim]
 if not data:
  if n==0:v=[(i*x,j*y,k*z)for k in (-1,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]];N=4
  else:v=[(x*cos(i*2*pi/n),y*sin(i*2*pi/n),z*k)for k in(-1,1)for i in range(n)];N=n
  f=[tuple(reversed(range(N))),tuple(range(N,2*N))]+[(i,(i+1)%N,(i+1)%N+N,i+N)for i in range(N)];data=b.data.meshes.new('part');data.from_pydata(v,[],f);data.materials.append(m);meshes[key]=data
  if bev:
   import bmesh
   bm=bmesh.new();bm.from_mesh(data);bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(bev,x*.85,y*.85,z*.85),segments=3,affect='EDGES',clamp_overlap=True);bm.to_mesh(data);bm.free()
 ob=b.data.objects.new('d',data);L.link(ob);ob.matrix_world=trs@Matrix.Translation(pos)@Euler(rot).to_matrix().to_4x4();return ob
def box(x,y,z,w,h,d,m,be=.0,a=0):return obj((x,y,z),(w,h,d),m,be,(0,0,a))
def cyl(x,y,z,r,h,m,be=0,ax=0,n=24):return obj((x,y,z),(2*r,2*r,h),m,be,[(0,0,0),(0,pi/2,0),(pi/2,0,0)][ax],n)
def light(x,y,z,c,p,rad=1,typ='POINT',target=(0,0,0)):
 a=b.data.lights.new('key',typ);a.energy=p;a.color=col(c)[:3];ob=b.data.objects.new('key',a);L.link(ob);ob.location=trs@Vector((x,y,z));ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
 if typ=='AREA':a.shape='DISK';a.size=rad
 else:a.shadow_soft_size=rad
 return ob
black=mat('111921',.38,.39,25);rub=mat('202930',.1,.58,24);gun=mat('344452',.7,.36,14);steel=mat('7A8990',.75,.29,18);trim=mat('BDC9C3',.72,.34);brass=mat('DB8B41',.62,.32);iv=mat('FFF0CC',.18);orange=mat('FF9B12',.44,.31,4);teal=mat('10C0BF',.39,.32,4);enemy=mat('CE3620',.46,.34,5);lamp=mat('FFE29A',em=10);red=mat('FF2E12',em=7);ice=mat('54FAFF',em=6);green=mat('61FFAC',em=6);paint=mat('D8B875',0,.52,14)
def tank(X,Y,a,m,scale=1):
 global trs
 trs=Matrix.Translation((X,Y,.025))@Matrix.Rotation(a,4,'Z')@Matrix.Scale(scale,4);gl=red if m==enemy else ice
 box(0,0,.29,1.25,1.65,.35,black,.09);box(0,0,.49,1.42,1.72,.32,m,.105);box(0,-.04,.64,1.07,1.5,.15,gun,.045)
 for k in [-1,1]:
  x=k*.674;box(x,0,.285,.365,1.75,.51,rub,.136)
  for j in range(5):
   y=(j-2)*.32;cyl(x+k*.181,y,.26,.162,.055,black,.01,1);cyl(x+k*.198,y,.26,.128,.06,steel,.012,1);cyl(x+k*.236,y,.26,.083,.018,gun,.01,1);cyl(x+k*.25,y,.26,.038,.02,brass,.005,1,8)
  for j in range(14):
   y=-.79+.122*j;box(x,y,.044,.39,.105,.07,gun,.009);box(x,y,.538,.39,.105,.047,steel,.009)
  for u in [-1,1]:
   for j in range(6):
    th=(j+.5)*pi/6;obj((x,u*(.785+.165*sin(th)),.29+.227*cos(th)),(.39,.115,.062),gun,.01,(-u*th,0,0));obj((x,u*(.79+.19*sin(th)),.29+.25*cos(th)),(.26,.047,.04),rub,.008,(-u*th,0,0))
   box(k*.445,u*.84,.563,.22,.095,.14,black,.022);box(k*.445,u*.898,.571,.15,.025,.068,lamp if u==1 else red,.008)
  for j in range(3):
   y=(j-1)*.59;box(x,y,.605,.38,.567,.097,m,.026);box(k*.873,y,.51,.062,.544,.21,m,.024)
   for u in [-1,1]:cyl(k*.80,y+u*.201,.66,.022,.017,trim,0,0,8)
  box(x,.53,.659,.379,.102,.01,iv);box(x,.369,.659,.379,.045,.01,iv)
  for j in range(7):box(k*.25,-.8+j*.045,.727,.306,.023,.029,black,.004)
  cyl(k*.477,-.72,.795,.073,.181,gun,.01);cyl(k*.477,-.72,.89,.055,.035,steel,.008)
  for j in range(3):cyl(k*.53,.18-.13*j,.866,.055,.137,steel,.009,1);cyl(k*.608,.18-.13*j,.866,.036,.023,black,0,1)
 cyl(0,0,.727,.545,.104,black,.017);cyl(0,0,.782,.495,.103,steel,.02);box(0,.01,.937,1.05,1.047,.418,m,.143);box(0,-.095,1.13,.819,.723,.086,m,.037)
 box(0,.49,.952,.47,.29,.321,gun,.065);cyl(0,.67,.96,.139,.28,black,.015,2);cyl(0,.99,.96,.08,.71,steel,.008,2);cyl(0,.837,.96,.104,.29,m,.01,2);cyl(0,1.336,.96,.114,.295,gun,.017,2,12);cyl(0,1.48,.96,.076,.012,black,.002,2)
 for u in [-1,1]:
  for j in range(3):box(u*.104,1.255+j*.069,.96,.018,.036,.072,black,.005)
  box(u*.34,.403,1.105,.162,.066,.064,black,.012);box(u*.34,.438,1.109,.124,.017,.039,gl);box(u*.34,.407,1.138,.124,.032,.008,gl)
 cyl(-.12,-.106,1.18,.259,.065,gun,.013);cyl(-.12,-.106,1.221,.214,.055,m,.014);cyl(-.12,-.106,1.255,.15,.018,gun,.005);box(-.12,-.105,1.285,.19,.045,.045,steel,.009)
 for j in range(8):cyl(-.12+.234*cos(j*pi/4),-.106+.234*sin(j*pi/4),1.22,.014,.017,trim,0,0,6)
 for j in range(2):box(.258+j*.096,-.074,1.176,.047,.336,.014,iv,0,-.27)
 cyl(.353,-.366,1.223,.046,.15,black,.01);cyl(.353,-.366,1.522,.009,.557,steel);cyl(.353,-.366,1.804,.017,.047,gl)
 box(0,-.531,.96,.68,.113,.26,gun,.038);box(0,-.592,.984,.406,.012,.045,gl)
 for i in range(4):box(-.258+i*.172,.765,.662,.086,.119,.03,steel,.009)
 trs=Matrix.Identity(4)
con=[mat(v,.10,.41,3)for v in ['485964','4E5E66','465864','475965']];brick=[mat(v,.04,.62,12)for v in ['A34E32','B75A3E','995039','CF7852','804634']];slate=mat('1A2A32',.29,.4,14);water=mat('0F666E',.41,.145,2.7);moss=mat('66804F',0,.7,8)
box(0,0,-.55,49,39,.45,black);box(0,2,-.23,48,2.56,.18,water)
for i in range(-11,12):
 for j in range(-8,10):
  if j==1:continue
  box(i*2,j*2,-.164,1.989,1.989,.32,C(con),.019)
  if (i+j)%3==0:
   for k in (-1,1):cyl(i*2+k*.86,j*2+.857,.0,.043,.006,gun,0,0,8)
 for j in [0,4]:
  y=1 if j==0 else 3;box(2*i,y,.013,1.973,.147,.113,steel,.017)
  for dx in [-.78,0,.78]:box(i*2+dx,y,.077,.33,.123,.013,paint,0,.0)
for X in [-6,6]:
 box(X,2,-.04,2.34,2.47,.158,gun,.03)
 for j in range(11):box(X,1+j*.2,.049,2,.149,.031,steel,.005)
 for k in [-1,1]:
  box(X+k*1.076,2,.161,.16,2.45,.32,black,.018)
  for j in range(7):box(X+k*1.076,1.08+j*.303,.326,.166,.144,.013,orange,0,.28)
  for y in [.862,3.14]:box(X+k*1.07,y,.416,.24,.23,.89,gun,.03);box(X+k*1.07,y,.924,.19,.18,.115,green if X>0 else red,.028)
 if X<0:
  box(X,2,.574,1.968,.41,1.14,gun,.04);box(X,2,1.125,1.914,.368,.1,red,.018)
  for j in range(6):box(X-.8+j*.32,1.776,.56,.14,.044,.94,orange,.012)
 light(X,2,1.4,'3EFAFF' if X>0 else 'FF3611',50,.47)
for y in [-14,14]:
 for j in range(-60,61):box(j*.36,y,.045,.21,1.83,.14,mat('684537',.1,.64,6),.012)
 for k in [-1,1]:box(0,y+k*.6,.133,46,.126,.16,steel,.021)
for x in [-6,6,-14,14]:
 for y in range(-11,13):
  if y in [1,2,3]:continue
  for k in [-1,1]:box(x+k*.938,y,.002,.054,.617,.006,paint)
for i in range(86):
 x=R(-18,18);y=C([R(-12,.6),R(3.3,13)]);obj((x,y,.001),(R(.2,1.57),R(.15,.53),.003),mat('364D5A',.38,.166,4),0,(0,0,R(-.45,.45)),11)
for x in [-6,6,-2,2]:
 for a in [-.646,.646]:
  for j in range(68):box(x+a,-12+j*.173,.007,.314,.043,.004,slate,0,.1)
def wall(x,y,broken=False):
 for j in range(5):
  for k in range(4+j%2):
   w=.491 if j%2==0 or k not in (0,4) else .24;u=(k-1.5-.5*(j%2))*.5
   if j%2 and abs(u)==1:u*=.875
   if broken and j>R(-1,5)+1.2*u:continue
   for a in [-1,1]:box(x+u,y+a*.276,.128+j*.25,w,.532,.237,C(brick),.022,R(-.014,.014))
 for k in range(25 if broken else 6):
  q=R(.06,.29 if broken else .126);box(x+R(-1.24,1.24),y+C([-1,1])*R(.57,1.26),q*.24,q,q*.68,q*.52,C(brick),.008,R(-3,3))
def steelwall(x,y):
 box(x,y,.49,1.95,1.87,1,slate,.096);box(x,y,1.01,1.87,1.796,.143,steel,.053);box(x,y,1.091,1.615,1.545,.032,gun,.015)
 for k in [-1,1]:
  box(x,y,1.121,1.982,.088,.062,steel,.013,k*.746);box(x+k*.688,y-.95,.538,.168,.114,.981,steel,.023)
  for u in [-1,1]:cyl(x+k*.698,y+u*.699,1.133,.059,.069,trim,.01,0,6)
for i,j in [(4,2),(5,2),(7,2),(8,2),(10,2),(11,2),(13,2),(14,2),(2,5),(4,5),(5,5),(7,5),(8,5),(9,5),(10,5),(11,5),(13,5),(14,5),(16,5),(5,8),(5,9),(13,8),(13,9),(2,10),(3,10),(15,10),(16,10),(7,11),(11,11)]:steelwall(2*(i-9),2*(7-j))
for i,j in [(2,3),(3,3),(15,3),(16,3),(8,7),(10,7),(8,8),(10,8),(6,10),(8,11),(9,11),(10,11),(8,12),(10,12),(8,13),(10,13)]:wall(2*(i-9),2*(7-j),i==6 or (i,j)==(8,8))
for x,y in [(-10,-5),(9,-6),(11,4),(-15,-7),(-4,5),(5,5),(15,4),(-11,4),(16,-7),(-17,-5),(17,8),(-16,8),(4,-9),(-9,-2)]:
 for k in range(68):
  a=R(0,6.28);u=R(.06,1);obj((x+cos(a)*u,y+sin(a)*u,R(.12,.29)),(.095,.07,R(.21,.86)),C([moss,mat('345949'),mat('94A953')]),0,(R(-.89,.89),R(-.55,.55),a),5)
def beacon(x,y,h):
 box(x,y,.17,.676,.638,.34,gun,.054);cyl(x,y,h/2,.111,h,gun,.025);cyl(x,y,h*.54,.117,.131,orange);box(x,y,h,.53,.423,1.164,black,.084)
 for j in [-1,0,1]:cyl(x,y-.225,h+j*.327,.137,.067,red if j==1 else lamp if j==0 else green,.012,2);box(x,y-.277,h+.152+j*.327,.346,.319,.046,gun,.01)
 box(x,y,h+.608,.438,.115,.048,lamp);light(x,y-.44,h,'FFB462',83,.32)
for x in [-11.3,11.3,-17.4,17.4]:
 for y in [-7.6,.76,7.3]:beacon(x,y,2.13)
for x in [-17.9,17.9]:
 for y in [-11,-5,3,11]:light(x,y,4,'FF913D',430,2)
for x,y in [(0,-4),(0,-12)]:
 cyl(x,y,.106,.88,.24,black,.04,0,8);cyl(x,y,.239,.753,.061,lamp,.02,0,8);cyl(x,y,.376,.711,.257,gun,.018,0,8)
 if y==-4:
  for a,m in [(.59,orange),(.47,black),(.36,lamp),(.249,gun),(.118,lamp)]:cyl(x,y,.6-a*.12,a,.038,m,.01)
 else:beacon(x,y,1.473)
 light(x,y,1.58,'FFAB41',90,.57)
for i in range(560):
 x=R(-18,18);y=R(-12.8,12.8)
 if abs(y-2)<1.15:continue
 q=R(.024,.155);box(x,y,.019,q,q*.55,.018,C([rub,gun,paint,moss,brass,slate]),.003,R(0,6.28))
tank(-4,-4,-pi/2,orange,1.02);tank(4,-8,0,teal,.93);tank(6,-.31,pi,enemy,.85);tank(-6,5.96,pi,enemy,.9);tank(-12,-2,-pi/2,enemy,.81);tank(10,8,pi/2,enemy,.85)
light(-4,-2,9,'FFD39B',880,5,'AREA',(-4,-4,0));light(-7,6,8,'8CD5FF',1430,5,'AREA',(-4,-4,0));light(9,-6,9,'6CA9FF',1150,6,'AREA',(4,-4,0));light(2,9,8,'FFB577',990,5,'AREA');light(-3,-4.9,2,'FF9B29',68,.45)
sun=b.data.lights.new('dawn','SUN');sun.energy=1.32;sun.angle=.16;sun.color=(.76,.86,1);o=b.data.objects.new('sun',sun);L.link(o);o.rotation_euler=(.46,-.56,-.23)
# Outer depot framing the board
for x in [-1,1]:
 for j in range(-6,7):
  box(x*17.327,j*2,.286,.46,1.97,.59,steel,.038);box(x*17.333,j*2,.62,.29,1.77,.087,gun,.018)
  for z in [-.72,.72]:box(x*17.33,j*2+z,.672,.267,.14,.028,paint)
 for j in range(-3,4):
  xx=x*19.2;y=j*4;box(xx,y,.68,2.26,3.71,1.389,gun,.06);box(xx,y,1.38,2.18,3.64,.19,steel,.041)
  for k in range(12):box(xx,y-1.54+k*.28,1.5,1.98,.182,.087,slate,.013)
  for k in [-1,1]:box(xx+k*.975,y,1.573,.107,3.53,.058,brass)
  if j%2==0:box(xx-.91*x,y,1.63,.081,1.16,.064,lamp);light(xx-x,y,2,'FFC15F',88,.65)
for x in [-14,-6,6,14]:
 for j in [14,-14]:
  box(x,j,.775,7.64,1.72,1.35,gun,.155);box(x,j,1.439,7.56,1.68,.226,mat('476778',.53,.31,4),.091)
  for k in range(9):
   for u in (-1,1):box(x-3.211+k*.808,j+.787*u,1.188,.528,.183,.36,lamp if k%4 else gun,.047)
  for k in [-1,1]:box(x+2.623*k,j,1.628,1.22,1,.184,black,.023)
  for k in range(6):box(x-1.255+k*.5,j,1.572,.062,1.36,.062,steel)
light(-6,-3,4,'FFAC51',114,1.8,'AREA',(-4,-4,0));light(-1.3,-1.5,3,'FF8D40',158,1.15,'AREA',(-4,-4,0))

cam=b.data.cameras.new('photo');o=b.data.objects.new('lens',cam);L.link(o);s.camera=o
print('Objects',len(L),flush=True)
def shoot(name,pos,aim,width,w,h,samples,dof=False):
 o.location=pos;o.rotation_euler=(Vector(aim)-o.location).to_track_quat('-Z','Y').to_euler();cam.type='ORTHO';cam.ortho_scale=width;cam.dof.use_dof=dof
 if dof:cam.type='PERSP';cam.lens=57;cam.dof.focus_distance=(Vector(aim)-o.location).length;cam.dof.aperture_fstop=.42
 s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.render.filepath=os.path.abspath(name)+'.png';s.cycles.samples=samples;b.ops.render.render(write_still=True)
if 'test' in sys.argv:shoot('look',(.68,-9.6,4.36),(-3.7,-3.97,.75),6,920,518,3,True)
else:
 shoot('portrait',(.68,-9.6,4.36),(-3.7,-3.97,.75),6,1920,1080,12,True);shoot('field',(0,-13,38),(0,0,0),42.0,1920,1280,8)
