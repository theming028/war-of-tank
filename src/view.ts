import * as T from 'three'
import {drawImpact} from './impact.ts'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const field=document.getElementById('field')!
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {Battle,dirs,W,parts,type Tank} from './game.ts'
const gold='#ffb539',cyan='#64ffea',red='#ff523b', white='#fff5cb'
const scale=1920/21, tilt=38/Math.hypot(38,13)
const px=(x:number)=>960+(x-8)*scale, py=(y:number)=>640+(y-6)*scale*tilt
const cube=new T.BoxGeometry(),round=new RoundedBoxGeometry(1,1,1,1,.055),circle=new T.CylinderGeometry(.5,.5,1,16)
const mat=new Map<string,T.Material>()
function material(color:string){if(!mat.has(color))mat.set(color,new T.MeshStandardMaterial({color,roughness:.45,metalness:.23}));return mat.get(color)!}
function fitKit(model:T.Group,t:Tank,color:string){
 const twin=t.mods.has('双联'),spread=t.mods.has('散射'),quad=twin&&(spread||t.mods.has('速装'))
 const signature=[t.rank,twin,spread,quad,t.armor,t.elite].join(':')
 if(model.userData.kit===signature)return
 model.userData.kit=signature
 const old=model.getObjectByName('equipment');if(old)model.remove(old)
 const kit=new T.Group();kit.name='equipment';model.add(kit)
 const piece=(x:number,y:number,z:number,w:number,h:number,d:number,col:string)=>{
  const m=new T.Mesh(round,material(col));m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=true;kit.add(m)
 }
 const gun=model.getObjectByName('gun');if(gun)gun.visible=!twin&&!spread
 if(twin||spread||t.rank>1){
  const barrels=quad?[-.46,-.15,.15,.46]:twin?[-.35,.35]:spread?[-.39,0,.39]:[0]
  for(const x of barrels){piece(x,.69,-.92,.14,.15,1.21,'#293541');piece(x,.69,-1.49,.185,.19,.22,color)}
 }
 if(t.rank>=3||t.armor||t.elite)for(const s of [-1,1]){
  piece(s*.73,.49,0,.2,.32,1.56,'#354859');piece(s*.73,.67,0,.17,.055,1.28,color)
 }
 if(t.rank>=4||t.elite)for(let j=0;j<(t.rank>=5?3:2);j++)piece(0,.81,.32+j*.18,.92,.12,.12,j===2?white:color)
}
export class View{
 renderer=new T.WebGLRenderer({canvas:document.querySelector('#world')!,antialias:true,alpha:true});scene=new T.Scene();camera=new T.OrthographicCamera(-10.5,10.5,7,-7,.1,100)
 c=document.querySelector<HTMLCanvasElement>('#effects')!.getContext('2d')!;template!:T.Group;models=new Map<number,T.Group>();blocks=new T.Group();snapshot='';active?:Battle;variants=new Map<string,T.Material>();low=false
 async load(){const r=this.renderer;const fit=()=>{const w=Math.min(1920,Math.round(this.c.canvas.clientWidth*Math.min(1.5,devicePixelRatio)));r.setSize(w,Math.round(w/1.5),false)};fit();window.addEventListener("resize",fit);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
 this.camera.position.set(8,38,19);this.camera.lookAt(8,0,6)
 const sun=new T.DirectionalLight(0xffedd1,3);sun.position.set(1,13,1);sun.target.position.set(8,0,6);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-12,right:12,top:11,bottom:-11,near:.1,far:40});sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00035;sun.shadow.normalBias=.015
 const rim=new T.DirectionalLight(0x8edcff,2.1);rim.position.set(2,3,-4)
 this.scene.add(new T.HemisphereLight(0xd1e6ff,0x78767f,1.52),sun,sun.target,rim,this.blocks)
 const ground=new T.Mesh(new T.PlaneGeometry(17,13),new T.ShadowMaterial({opacity:.56}));ground.rotation.x=-Math.PI/2;ground.position.set(8,-.01,6);ground.receiveShadow=true;this.scene.add(ground)
 this.template=(await new GLTFLoader().loadAsync('./tank.glb')).scene
 }
 build(b:Battle){this.blocks.clear();const batches=new Map<string,{g:T.BufferGeometry,m:T.Material,list:T.Matrix4[]}>()
 const box=(x:number,y:number,h:number,w:number,z:number,d:number,color:string,g:T.BufferGeometry=round,a=0)=>{const id=g.uuid+color;if(!batches.has(id))batches.set(id,{g,m:material(color),list:[]});const transform=new T.Matrix4().makeRotationY(a).scale(new T.Vector3(w,d,z));transform.setPosition(x,h,y);batches.get(id)!.list.push(transform)}
 for(const [k,t] of b.tiles){const x=k%W,y=Math.floor(k/W);if(t.kind==='b'){
 for(let j=0;j<2;j++)for(let q=0;q<2;q++)for(let i=0;i<4;i++){
 const u=i*.25-.375,v=q*.5-.25;if(t.hp===1&&u*dirs[t.side][0]+v*dirs[t.side][1]<0)continue
 box(x+u,y+v,.145+j*.29,.244,.48,.279,['#ba593a','#bc6149','#a24b34','#d27552','#a4513e'][(k+i*2+j+q)%5],cube)}}
 if(t.kind==='#'){box(x,y,.24,.98,.98,.48,'#283544');box(x,y,.495,.953,.946,.074,'#728594');box(x,y,.55,.83,.83,.045,'#30465a');for(const a of [1,-1]){box(x,y,.59,1.04,.054,.042,'#8298a7',cube,a*Math.PI/4);for(const m of [1,-1])box(x+.38*m,y+.38*a,.604,.055,.055,.04,'#bac2bf',circle)}}
 if(t.kind==='m'){
  box(x,y,.01,.99,.99,.025,'#41362d',cube)
  for(let j=0;j<6;j++)box(x+.23*Math.cos(k+j*3),y-.36+j*.14,.032,.4,.075,.024,j%2?'#796040':'#54442f',circle)
 }
 if(t.kind==='~'||t.kind==='G'){
  box(x,y,.002,1.005,1,.018,'#073349',cube)
  for(const s of [-1,1]){
   box(x,y+s*.47,.045,1,.06,.09,'#44616a',cube)
   if(t.kind==='~')for(let i=0;i<3;i++)box(x+Math.sin(k*3+i)*.28,y+s*(.09+i*.11),.016,.12+.08*((k+i)%3),.018,.008,['#18607b','#24839a','#104965'][(k+i)%3],cube)
  }
  if(t.kind==='G'){
   const shut=b.closed(x)
   for(let i=-3;i<=3;i++)box(x,y+i*.14,.055,.96,.128,.09,'#465766',cube)
   for(const s of [-1,1]){box(x+s*.44,y,.15,.105,1,.22,'#152836');box(x+s*.44,y,.28,.065,.91,.04,shut?red:cyan)}
   if(shut){box(x,y,.28,.96,.19,.53,'#151c26');for(let j=-2;j<=2;j++)box(x+j*.18,y,.56,.09,.195,.03,gold,cube,-.39)}
  }
 }
 if(t.kind==='T'){box(x,y,.05,.86,.86,.1,'#112430',circle);box(x,y,.11,.7,.7,.04,'#344c57',circle)}
 if(t.kind==='S'){box(x,y,.17,.94,.94,.34,'#18262e',circle);box(x,y,.36,.83,.83,.07,'#ffc255',circle);box(x,y,.44,.76,.76,.12,'#264258',circle);box(x,y,.7,.27,.25,.74,'#15232e');box(x,y,1.1,.23,.2,.1,'#81ffef')}
 }
 for(const {g,m,list} of batches.values()){const mesh=new T.InstancedMesh(g,m,list.length);list.forEach((a,i)=>mesh.setMatrixAt(i,a));mesh.castShadow=true;mesh.receiveShadow=true;this.blocks.add(mesh)}
 }
 draw(b:Battle,tail=0){const c=this.c;c.clearRect(0,0,1920,1280);const time=b.time+tail
 const text=(s:string,x:number,y:number,color:string,size=24)=>{c.font=`900 ${size}px system-ui`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=7;c.strokeStyle='#07111f';c.strokeText(s,x,y);c.fillStyle=color;c.fillText(s,x,y)}
 const glow=(x:number,y:number,color:string,r:number)=>{const grad=c.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,color+'cc');grad.addColorStop(1,color+'00');c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2)}
 const ring=(x:number,y:number,r:number,color:string,width=4)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke()}
 const snapshot=String(b.west)+[...b.tiles].map(([k,t])=>k+t.kind+t.hp).join();if(snapshot!==this.snapshot||this.active!==b){this.snapshot=snapshot;this.active=b;for(const m of this.blocks.children)if(m instanceof T.InstancedMesh)m.dispose();this.build(b)}
 if(b.endless){
  const y=py(3)
  c.save();c.translate(px(-.5),y)
  for(let j=0;j<68;j++){c.fillStyle='#78574085';c.fillRect(j*scale/4,-30,9,60)}
  for(const s of [-1,1]){c.fillStyle='#161c24';c.fillRect(0,19*s-4,17*scale,9);c.fillStyle='#91a6b3';c.fillRect(0,19*s-2,17*scale,3)}
  if(b.time>=b.nextRail-4&&b.rail<0){
   c.fillStyle=`rgba(243,60,26,${.26+.1*Math.sin(time*11)})`;c.fillRect(0,-39,17*scale,78)
   text(`列车 → 离开铁轨  ${Math.ceil(b.nextRail-b.time)}s`,8.5*scale,0,white,32)
  }
  if(b.rail>=0){
   c.beginPath();c.rect(0,-58,17*scale,116);c.clip()
   for(let j=0;j<3;j++){
    const x=(b.trainX+.5-1.68*j)*scale;c.fillStyle='#101b25';c.fillRect(x-150,-37,149,74)
    c.fillStyle=j?'#344e5f':'#d37b28';c.fillRect(x-147,-33,141,66);c.fillStyle='#263848';c.fillRect(x-139,-25,114,50)
    for(let k=0;k<7;k++){c.fillStyle='#7692a2';c.fillRect(x-132+15*k,-20,6,40)}
    if(!j)for(const s of [-1,1]){glow(x,23*s,white,42);c.fillStyle=white;c.fillRect(x-9,23*s-5,9,10)}
   }
  }
  c.restore()
  for(const p of b.barrels){const x=px(p.x),y=py(p.y);c.fillStyle='#ac351b';c.fillRect(x-23,y-29,46,55);for(const h of [-21,11]){c.fillStyle='#ffbc52';c.fillRect(x-23,y+h,46,7)}text('油',x,y,white,22)}
  if(b.turret){ring(px(8),py(12)-20,43,gold);text('支援',px(8),py(12)-79,gold,21)}
 }
 if(b.air){const x=px(b.air.x),y=py(b.air.y);ring(x,y,33+6*Math.sin(time*8),cyan);text(`空投 ${Math.ceil(b.air.eta)}`,x,y,cyan,23)
  c.save();c.translate(x,y-33-b.air.eta*58);c.fillStyle=cyan;c.beginPath();c.arc(0,-32,24,Math.PI,Math.PI*2);c.fill();c.strokeStyle=white;c.lineWidth=2;c.beginPath();c.moveTo(-23,-32);c.lineTo(0,0);c.lineTo(23,-32);c.stroke();c.fillStyle=gold;c.fillRect(-12,-8,24,17);c.restore()}
 if(b.level.num===6||b.level.num===8||b.endless){
  for(const col of [5,11]){
   const x=px(col),y=py(5),closed=b.closed(col),color=closed?red:cyan
   const warning=b.switching>0
   for(const sign of [-1,1])glow(x+sign*40,y-7,warning?gold:color,warning?24+10*Math.sin(time*20):20)
   const occupied=b.tanks.some(t=>Math.abs(t.x-col)<.91&&Math.abs(t.y-5)<.91)
   if(!occupied)text(closed?'━':'⇊',x,y-(closed?15:5),color,39)
   if(warning){const wait=b.switching<=1.2+1e-8;const seconds=Math.ceil((wait?b.switching:b.switching-1.2)*10)/10
    text((wait?'占桥 · ':closed?'将开 · ':'将关 · ')+seconds.toFixed(1),x,y-63,gold,25)}
  }
  const tx=px(8),ty=py(8)-4
  if(!b.tanks.some(t=>Math.hypot(t.x-8,t.y-8)<.7)){
   ring(tx,ty,32,'#698395');ring(tx,ty,17,b.lock?white:gold);ring(tx,ty,4,gold,7)
   c.beginPath();c.arc(tx,ty,32,-Math.PI/2,Math.PI*(1.5-b.lock/2));c.strokeStyle=b.switching?gold:cyan;c.lineWidth=5;c.stroke()
   if(b.lock)text(b.lock.toFixed(1),tx,ty,white,21)
  }
 }
 for(const d of b.drops){const x=px(d.x),y=py(d.y)-6;c.globalAlpha=d.life<3&&Math.sin(time*14)<0?.5:1;const hue=parts.includes(d.type)?cyan:gold;glow(x,y,hue,54);ring(x,y,34,hue);text(d.type,x,y,white,23);text((['断电','备车','弹药'].includes(d.type)?'':'↔ ')+Math.ceil(d.life)+'s',x,y+45,gold,19);c.globalAlpha=1}
 for(const m of b.markers){const x=px(m.x),y=py(m.y);ring(x,y,50+5*Math.sin(time*12),m.id?cyan:gold);text(`${m.id+1}P 标记`,x,y+65,m.id?cyan:gold,22)}
 for(const [id,m] of this.models)if(!b.tanks.some(t=>t.id===id)){this.scene.remove(m);this.models.delete(id)}
 for(const t of b.tanks){let model=this.models.get(t.id);const color=t.enemy?red:t.id?cyan:gold
 if(!model){model=this.template.clone();this.models.set(t.id,model);this.scene.add(model);model.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;const m=o.material as T.MeshStandardMaterial
 if(m.name==='shell'||m.name==='lens'){const id=m.name+color;if(!this.variants.has(id)){const v=m.clone();if(m.name==='shell'){v.color.set(color);v.emissive.set(color);v.emissiveIntensity=.18}else if(t.enemy){v.emissive.set(red)}this.variants.set(id,v)}o.material=this.variants.get(id)}}})}
 fitKit(model,t,color)
 model.position.set(t.x,t.moving?.01*Math.sin(time*46):0,t.y);model.rotation.y=-t.dir*Math.PI/2;model.scale.set(t.kind==='f'?.36:t.kind==='d'?.52:t.enemy?.445:.505,t.kind==='h'?.58:.49,t.kind==='h'?.52:t.enemy?.445:.505);const barrel=model.getObjectByName('gun');if(barrel)barrel.position.z=Math.max(0,t.recoil)*1.12
 const x=px(t.x),y=py(t.y);if(t.shield>0)ring(x,y-6,50+Math.sin(time*9)*2,cyan+'bf');if(t.flash>0)glow(x,y,white,58)
 if(t.boat){c.save();c.translate(x,y-6);c.rotate(t.dir*Math.PI/2);for(const side of [-1,1]){c.fillStyle='#142739';c.fillRect(side*41-7,-30,14,60);c.fillStyle=cyan;c.fillRect(side*41-4,-25,8,50)}c.restore()}
 if(t.armor)ring(x,y,47,gold)
 if(t.stun>0)ring(x,y,44,'#a6eaff',6)
 if(!t.enemy){text(`${t.id+1}P`+(t.rank>1?' Lv.'+t.rank:''),x,y-76,color,23);text('▾',x,y-55,color,24)}else{
 if(t.kind==='B'){
  model.scale.setScalar(.63)
  const protectedHull=b.phase==='航行'||b.phase==='靠岸预警'
  ring(x,y,61,protectedHull?cyan:gold,5)
  text(`摆渡人 ${t.hp}/8 · ${b.phase} ${b.timer.toFixed(1)}s`,x,y-93,protectedHull?cyan:gold,27)
  if(b.phase==='靠岸预警'){ring(px(b.dock),py(5),52+8*Math.sin(time*17),red,7);text('封桥',px(b.dock),py(5)+72,red,24)}
  if(b.phase==='卸甲'&&t.cd<1.05){c.fillStyle='#ff543839';c.fillRect(x-12,y+48,24,py(12)-y-48)}
 }
 const label=t.elite?'精英':t.mods.size?'强化':t.kind==='s'?'盾':t.kind==='f'?'快':t.kind==='d'?'拆':t.kind==='h'?'重':''
 text('▼'+label,x,y-61,red,21);if(t.cargo)text('箱',x+36,y-41,white,21)
 if(t.kind==='h'||t.kind==='d'){c.fillStyle=red;for(let i=0;i<t.hp;i++)c.fillRect(x-t.hp*9+i*18,y+36,15,6)}
 }
 const [dx,dy]=dirs[t.dir];glow(x+dx*51,y+dy*49-11,t.enemy?red:white,14)
 }
 this.renderer.render(this.scene,this.camera)
 const sx=px(8),sy=py(12)-19;glow(sx,sy,cyan,32);ring(sx,sy,29,white,3);text(b.shields?'✚':'◆',sx,sy,cyan,25)
 if(b.warning>=0){const x=px(b.warning),y=py(0);ring(x,y,15+25*b.spawn,red);text('▼',x,y,white)}
 for(const s of b.shots){const x=px(s.x),y=py(s.y)-12,[dx,dy]=dirs[s.dir],color=s.enemy?red:s.blast?'#ff7429':s.ice?'#9adbff':s.pierce?'#d5adff':s.owner?cyan:gold;if(s.blast)ring(x,y,13,white);glow(x,y,color,s.blast?48:29);c.strokeStyle=color;c.lineWidth=9;c.lineCap='round';c.beginPath();c.moveTo(x-dx*26,y-dy*26);c.lineTo(x,y);c.stroke();ring(x,y,4,white,7)}
 for(const f of b.fx){const dt=time-f.time,x=px(f.x),y=py(f.y)-12;if(f.type==='spawn'){c.globalAlpha=Math.max(0,1-2*dt);ring(x,y,dt*90,cyan);c.globalAlpha=1;continue}
 drawImpact(c,f,dt,x,y)}
 let sxKick=0,syKick=0
 if(!reduced.matches&&!b.result)for(const f of b.fx){
  const age=time-f.time,blast=f.type==='boom',gun=f.type==='fire'
  const strength=blast?9:gun?4.5:f.type==='breach'||f.type==='armor'?3:f.type==='metal'||f.type==='brick'?1.4:0
  const a=strength*Math.max(0,1-age/(blast?.32:.14))**2
  if(!a)continue
  const [dx,dy]=dirs[f.dir??0],kick=a*Math.cos(age*65)
  sxKick+=gun?-dx*kick:a*Math.sin(1+age*117);syKick+=gun?-dy*kick:a*Math.cos(93*age)
 }
 const offset=(v:number)=>Math.min(9,Math.max(-9,v))/19.2
 field.style.transform=sxKick||syKick?`translate(${offset(sxKick)}%,${offset(syKick)*1.5}%)`:''
 }
}
