export const W=17,H=13,DT=1/60,dirs=[[0,-1],[1,0],[0,1],[-1,0]]
export const key=(x:number,y:number)=>y*W+x
export const inside=(x:number,y:number)=>x>=0&&x<W&&y>=0&&y<H
export type Command={dir:number,fire:boolean,mark?:boolean,special?:boolean}
export const idle={dir:-1,fire:false}
export type Level={num:number,name:string,scene:string,brief:string,layout:string[],waves:string[],interval:number,limit:number}
export type UpgradeChoice='overdrive'|'piercer'|'field'|'emp'|'reserve'
export const levels:Level[]=[{num:1,name:'机务段',scene:'雨夜',brief:'守住下方信号机，击退两波敌车。',interval:5,limit:3,waves:['nnnn','nnnnnn'],layout:[
'.................',
'..bb...#.#...bb..',
'.....b.....b.....',
'.#.#.b..b..b.#.#.',
'.......bbb.......',
'..bb.#.....#.bb..',
'.................',
'.#...bb.#.bb...#.',
'...b.........b...',
'..##..b...b..##..',
'.................',
'....#..bbb..#....',
'.......bSb.......']},
{num:6,name:'双闸口',scene:'涨潮',brief:'射击中央靶切换桥闸，抢到浮筒即可过河。',waves:['nnnfn','nfndfdn','hnfhnf'],interval:6,limit:4,layout:[
'.................',
'...##.##.##.##...',
'.bb...........bb.',
'.................',
'.#.##.#####.##.#.',
'~~~~~G~~~~~G~~~~~',
'.......b.b.......',
'....#..b.b..#....',
'....#...T...#....',
'.bb..b.....b..bb.',
'......#...#......',
'.......bbb.......',
'.......bSb.......']}]
levels.push({num:8,name:'沉箱港',scene:'夜航',brief:'暗泥减速。击靶封住目标码头，趁摆渡人卸甲时开火！',interval:5,limit:4,waves:['nnfsndfn','sndfhfsn','Bnn'],layout:[
 '.................',
 '..#....#.#....#..',
 '...mm.......mm...',
 '..bb....#....bb..',
 '.#.##..###..##.#.',
 '~~~~~G~~~~~G~~~~~',
 '...m...b.b...m...',
 '...m#.......#m...',
 '........T........',
 '.bb..b.....b..bb.',
 '...mm..#.#..mm...',
 '.......bbb.......',
 '.......bSb.......']})
export const survivalIndex=levels.length
levels.push({...levels[2],num:0,name:'最后的防线',scene:'无尽生存',brief:'守住信号机 · 红线亮起时离开铁轨 · 击毁敌车赚零件',waves:['nnfnn'],limit:3,interval:4.5})
export type Point={x:number,y:number}
export type Shot=Point&{dir:number,owner:number,enemy:boolean,speed:number,dead:boolean,level:number,blast?:boolean,side?:number,volley?:number,pierce?:number,hitIds?:number[],ice?:boolean}
export const parts=['双联','散射','穿甲','速装','冰芯']
export function weapon(mods:Set<string>){
 const twin=mods.has('双联'),fan=mods.has('散射'),ice=mods.has('冰芯'),quick=mods.has('速装')
 const name=fan&&ice?'极寒风暴':twin&&quick?'四联速射':twin&&fan?'双翼弹幕':fan?'散射炮':twin?'双联炮':ice?'冰冻炮':quick?'速射炮':'主炮'
 return mods.has('穿甲')?'穿甲'+name:name
}
export type Effect=Point&{type:string,time:number,dir?:number}
export type Tile={kind:string,hp:number,side:number}
export const maxHP=(k:string)=>k==='B'?8:k==='h'?3:k==='d'?2:1
export class Tank{
 mods=new Set<string>();elite=false
 get rank(){return Math.min(5,1+this.level+this.mods.size)}
 cargo="";stun=0;hp=1;level=0;speed=3.2;cd=0;shield=0;recoil=0;delay=0;moving=false;flash=0;boat=false;armor=false;mark=0
 constructor(public id:number,public kind:string,public x:number,public y:number,public dir:number){}
 get enemy(){return this.id>=2}
}
export class Battle{
 west=false;switching=0;lock=0;drops:(Point&{type:string,life:number})[]=[];freeze=0;stolen=false;carry=[0,0];markers:(Point&{time:number,id:number})[]=[]
 dock=11;phase:'航行'|'靠岸预警'|'搁浅'|'卸甲'='航行';timer=6
 kits=[new Set<string>(),new Set<string>()];volley=0;dry=0;lootSeed=Math.floor(Math.random()*4294967296)
 lootRoll(){this.lootSeed=(Math.imul(1664525,this.lootSeed)+1013904223)>>>0;return this.lootSeed/4294967296}
 lootPart(){
  const fresh=parts.filter(p=>this.kits.slice(0,this.players).some(k=>!k.has(p)))
  const pool=fresh.length?fresh:['护盾','增压','弹药','抢修']
  return pool[Math.floor(this.lootRoll()*pool.length)]
 }
 ammo=[3,3];boost=0;spareArmor=[false,false];bonus=[0,0]
 level:Level;xp=0;nextUpgrade=4;upgradePending=false;upgradeCount=0;tiles=new Map<number,Tile>();tanks:Tank[]=[];shots:Shot[]=[];fx:Effect[]=[];sounds:string[]=[];lives:number[]=[];revive=[0,0];time=0;wave=0;queue='';spawn=3;warning=-1;count=0;score=0;waveKills=0;result='';message='';notice=0;seed=1;lost=0;blocked=0;shields=0;nextId=2
 constructor(public stage=0,public players=1,public assist=false){
 this.level=levels[stage];if(this.endless)this.barrels=[{x:5,y:6},{x:6,y:6},{x:11,y:6},{x:10,y:6}];if(this.level.num===6)this.spawn=4;this.seed=stage+19;this.queue=this.level.waves[0];this.shields=assist?1:0
 this.level.layout.forEach((row,y)=>[...row].forEach((kind,x)=>{if(kind!=='.')this.tiles.set(key(x,y),{kind,hp:kind==='b'?2:1,side:0})}))
 for(let n=0;n<players;n++){this.lives.push(players===1?3:2);this.respawn(n)}this.tell(this.level.brief,3.2)
 }
 get endless(){return this.stage===survivalIndex}
 get remaining(){return this.endless?this.queue.length+this.tanks.filter(t=>t.enemy&&t.hp>0).length:this.level.waves.join('').length-this.count}
 credits=0;rest=0;turret=0;turretCd=0;rail=-1;nextRail=24;nextAir=15;air?:Point&{eta:number};barrels:Point[]=[]
 get trainX(){return -1+this.rail*8}
 buy(item:'ammo'|'repair'|'turret'){
  const cost={ammo:2,repair:3,turret:5}[item]
  if(!this.rest||this.credits<cost||item==='turret'&&this.turret)return false
  this.credits-=cost
  if(item==='ammo')for(let i=0;i<this.players;i++)this.ammo[i]+=3
  if(item==='repair')this.shields++
  if(item==='turret')this.turret=1
  return true
 }
 nextWave(){
  if(!this.endless||this.rest<=0)return
  this.rest=0;this.wave++;this.waveKills=0;this.spawn=2;this.warning=-1
  const n=this.wave+1
  const kinds=n<4?'nnfds':'nfdsh'
  this.queue=Array.from({length:Math.min(18,5+this.wave)},()=>kinds[Math.floor(this.lootRoll()*kinds.length)]).join('')
  if(n%5===0)this.queue='B'+this.queue
  this.nextRail=this.time+10+this.lootRoll()*7;this.nextAir=this.time+6+this.lootRoll()*8
  this.tell(`第 ${n} 波 · ${n%5===0?'摆渡人来袭':n%3===0?'精英出击':'守住防线'}`)
 }
 events(){
  if(!this.air&&this.time>=this.nextAir){
   const options=[2,5,8,11,14].filter(x=>!this.tiles.has(key(x,7))&&!this.barrels.some(p=>p.x===x&&p.y===7))
   if(options.length)this.air={x:options[Math.floor(this.lootRoll()*options.length)],y:7,eta:3}
   this.nextAir=this.time+32+this.lootRoll()*16
  }
  if(this.air&&(this.air.eta-=DT)<=0){this.drop(this.air,this.lootPart());this.air=undefined;this.sounds.push('pickup')}
  if(!this.endless)return
  if(this.turret&&(this.turretCd-=DT)<=0){
   const target=this.tanks.find(t=>t.enemy&&t.y>=8&&Math.abs(t.x-8)<=4)
   if(target){this.turretCd=1.8;this.effect('support',target);this.hit(target,{...target,dir:0,owner:-1,enemy:false,speed:0,dead:true,level:0})}
  }
  if(this.rail<0&&this.time>=this.nextRail-4&&this.time-DT<this.nextRail-4)this.sounds.push('train')
  if(this.rail<0&&this.time>=this.nextRail)this.rail=0
  if(this.rail>=0){
   this.rail+=DT
   if(this.rail>=3.2){this.rail=-1;this.nextRail=this.time+28+this.lootRoll()*12}
   else for(const t of this.tanks)if(Math.abs(t.y-3)<.81&&t.x<this.trainX+.4&&t.x>this.trainX-5.4&&t.shield<=0){
    t.armor=false;t.hp=1;this.hit(t,{...t,dir:1,owner:-1,enemy:false,speed:0,dead:true,level:0})
   }
  }
  this.tanks=this.tanks.filter(t=>t.hp>0)
 }
 explodeBarrel(p:Point,s:Shot){
  const i=this.barrels.indexOf(p);if(i<0)return
  this.barrels.splice(i,1);this.effect('boom',p)
  for(const t of this.tanks)if(Math.hypot(t.x-p.x,t.y-p.y)<=1.75)this.hit(t,s)
  for(const other of [...this.barrels])if(Math.hypot(other.x-p.x,other.y-p.y)<1.8)this.explodeBarrel(other,s)
 }
upgrade(choice:UpgradeChoice){
 if(!this.upgradePending||this.result)return false
 if(choice==='overdrive')this.boost=Math.min(1.9,this.boost+.55)
 for(let i=0;i<this.players;i++){
  const t=this.tanks.find(t=>t.id===i)
  if(choice==='overdrive'&&t)t.speed=3.2+this.boost
  if(choice==='piercer'){
   this.ammo[i]+=2
   if(t)t.level=Math.min(3,t.level+1);else this.bonus[i]++
  }
  if(choice==='field'){if(t){t.shield=Math.max(t.shield,2);t.armor=true}else this.spareArmor[i]=true}
 }
 this.nextUpgrade+=this.endless?Math.min(16,4+2*Math.floor(this.upgradeCount/2)):4
 if(choice==='emp')this.freeze=5
 if(choice==='reserve')this.shields++
 this.upgradeCount++;this.upgradePending=false;this.tell(({overdrive:'引擎超频',piercer:'火力升级 · 爆破弹 +2',field:'应急装甲已部署',emp:'敌车断电 5 秒',reserve:'信号机护盾 +1'})[choice],1.8);this.effect('pickup',this.tanks.find(t=>!t.enemy)??{x:8,y:12});return true
}
 random(){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296}
 effect(type:string,p:Point,dir?:number){this.fx.push({x:p.x,y:p.y,time:this.time,type,dir});this.sounds.push(type)}
 tell(t:string,duration=2){this.message=t;this.notice=duration}
 respawn(n:number,level=0){const xs=n?[10,6,11,5]:[6,10,5,11];const x=xs.find(x=>!this.tanks.some(t=>Math.hypot(t.x-x,t.y-12)<1)&&!this.shots.some(s=>Math.hypot(s.x-x,s.y-12)<1.5))??xs[0];this.shots=this.shots.filter(s=>!s.enemy||Math.hypot(s.x-x,s.y-12)>1);const t=new Tank(n,'player',x,12,0);t.mods=this.kits[n];t.speed+=this.boost;t.level=Math.min(3,level+this.bonus[n]);this.bonus[n]=0;t.armor=this.spareArmor[n];this.spareArmor[n]=false;t.shield=2;this.tanks.push(t);this.effect('spawn',t)}
 closed(x:number){return (x<8)!==this.west}
 trigger(){if(this.lock>0||this.switching>0)return;this.switching=2;this.tell(this.west?'西闸将关闭，东闸放行':'东闸将关闭，西闸放行',.8);this.sounds.push('gate')}
 gates(){this.lock=this.lock>DT+1e-8?this.lock-DT:0;if(this.switching<=0)return;this.switching-=DT;if(this.switching>1.2+1e-8)return
 const occupied=[...this.tiles].some(([k,t])=>t.kind==='G'&&!this.closed(k%W)&&this.tanks.some(p=>Math.abs(p.x-k%W)<.91&&Math.abs(p.y-Math.floor(k/W))<.91));
 if(occupied){if(this.switching<=1e-8){this.switching=0;this.tell('桥面被占，切换取消')}return}
 this.west=!this.west;this.lock=4;this.switching=0;this.sounds.push('gate');this.shots=this.shots.filter(s=>this.tiles.get(key(Math.round(s.x),Math.round(s.y)))?.kind!=='G'||!this.closed(Math.round(s.x)))
 }
 solid(x:number,y:number,t:Tank){if(!inside(x,y))return true;const k=this.tiles.get(key(x,y))?.kind;switch(k){case undefined:case 'm':case 'T':return false;case '~':return !t.boat;case 'G':return this.closed(x);default:return true}}
 drop(t:Point,type:string){const cells=Array.from({length:W*H},(_,i)=>({x:i%W,y:Math.floor(i/W)})).filter(p=>!this.tiles.has(key(p.x,p.y))&&!this.drops.some(d=>d.x===p.x&&d.y===p.y));cells.sort((a,b)=>Math.hypot(a.x-t.x,a.y-t.y)-Math.hypot(b.x-t.x,b.y-t.y));if(cells[0])this.drops.push({...cells[0],type,life:10})}
 pickup(){this.freeze-=DT;this.markers=this.markers.filter(m=>(m.time-=DT)>0);this.drops=this.drops.filter(d=>{
 const t=this.tanks.filter(t=>Math.hypot(t.x-d.x,t.y-d.y)<.64&&(t.kind!=='B'&&(!t.enemy||!['断电','备车','弹药'].includes(d.type)))).sort((a,b)=>+a.enemy-+b.enemy||a.level-b.level||a.id-b.id)[0];if(!t)return (d.life-=DT)>0
 if(parts.includes(d.type)){
  const duplicate=t.mods.has(d.type)
  if(duplicate){if(t.enemy)t.armor=true;else this.ammo[t.id]++}
  else t.mods.add(d.type)
  const name=weapon(t.mods)
  const message=duplicate?(t.enemy?'敌车加装护甲':`${t.id+1}P · 重复部件换爆破弹 +1`):`${t.enemy?'敌车夺取':(t.id+1)+'P 装备'} · ${d.type} → ${name}`
  this.tell(message,1.9);this.effect('pickup',t);return false
 }
 if(d.type==='浮筒'){t.boat=true;if(t.enemy)this.stolen=true}
 if(d.type==='增压'){if(t.level<3)t.level++;else t.armor=true}
 if(d.type==='护盾')t.armor=true
 if(d.type==='弹药'&&!t.enemy)this.ammo[t.id]+=2
 if(d.type==='断电')this.freeze=3
 if(d.type==='备车'){const n=this.lives.indexOf(Math.min(...this.lives));if(this.lives[n]++===0)this.revive[n]=1.5}
 if(d.type==='抢修'){if(t.enemy)t.hp=Math.min(maxHP(t.kind),t.hp+1);else{const cells=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(this.level.layout[y][x]==='b'&&this.tiles.get(key(x,y))?.hp!==2&&!this.tanks.some(p=>Math.abs(p.x-x)<.91&&Math.abs(p.y-y)<.91))cells.push({x,y});cells.sort((a,b)=>Math.hypot(a.x-8,a.y-12)-Math.hypot(b.x-8,b.y-12));for(const p of cells.slice(0,2))this.tiles.set(key(p.x,p.y),{kind:'b',hp:2,side:0});this.score+=50*Math.max(0,2-cells.length)}}
 this.tell((t.enemy?'敌军夺取了':`${t.id+1}P 获得`)+d.type,1.4);this.effect('pickup',t);return false})}

 can(t:Tank,x:number,y:number){for(const a of [-.407,.407])for(const b of [-.407,.407])if(this.solid(Math.round(x+a),Math.round(y+b),t))return false;return true}
 pace(t:Tank){return this.tiles.get(key(Math.round(t.x),Math.round(t.y)))?.kind==='m'?.55:1}
 move(t:Tank,d:number,dist:number){const [dx,dy]=dirs[d];let x=t.x,y=t.y;if(dx&&Math.abs(y-Math.round(y))<.13)y=Math.round(y);if(dy&&Math.abs(x-Math.round(x))<.13)x=Math.round(x);x+=dx*dist;y+=dy*dist;if(this.can(t,x,y)){t.x=x;t.y=y;t.moving=true;return true}return false}
 drive(t:Tank,c:Command){if(c.dir!==-1){if(t.dir!==c.dir){t.dir=c.dir;t.delay=.06}if(t.delay<=0)this.move(t,c.dir,t.speed*DT*this.pace(t)*(t.stun>0?.55:1))}if(c.special&&this.ammo[t.id]>0)this.fire(t,true);else if(c.fire)this.fire(t);t.mark-=DT;if(c.mark&&t.mark<=0){t.mark=2;const [dx,dy]=dirs[t.dir];const targets=[...this.tanks.filter(p=>p.enemy),...this.drops,...[...this.tiles].filter(([,tile])=>tile.kind==='G').map(([k])=>({x:k%W,y:Math.floor(k/W)}))].filter(p=>(p.x-t.x)*dx+(p.y-t.y)*dy>0&&Math.abs((p.x-t.x)*dy-(p.y-t.y)*dx)<.52);targets.sort((a,b)=>Math.hypot(a.x-t.x,a.y-t.y)-Math.hypot(b.x-t.x,b.y-t.y));const at=targets[0]??t;this.markers.push({x:at.x,y:at.y,time:2,id:t.id});this.sounds.push('gate')}}
 fire(t:Tank,blast=false){
  if(t.cd>0)return
  const live=new Set(this.shots.filter(s=>s.owner===t.id&&!s.dead).map(s=>s.volley))
  const quick=t.mods.has('速装'),twin=t.mods.has('双联'),fan=t.mods.has('散射')
  if(live.size>=(t.level>=2||quick?2:1))return
  if(blast){if(t.enemy||!this.ammo[t.id])return;this.ammo[t.id]--}
  t.cd=(t.enemy?(t.kind==='f'?2.8:t.kind==='d'?2:t.kind==='h'?2.6:2.4):.26)*(quick?.65:1)
  t.recoil=.14
  const [dx,dy]=dirs[t.dir],volley=++this.volley
  const lanes=blast?[0]:twin&&(quick||fan)?[-.29,-.1,.1,.29]:fan?[-.16,0,.16]:twin?[-.18,.18]:[0]
  for(const offset of lanes){
   const side=fan&&!blast?Math.abs(offset)>.14?Math.sign(offset)*.28:0:0
   this.shots.push({x:t.x+dx*.37-dy*offset,y:t.y+dy*.37+dx*offset,dir:t.dir,owner:t.id,enemy:t.enemy,
    speed:t.enemy?(this.assist?4:5)*(t.level?1.2:1):t.level?12:9,dead:false,blast,volley,side,
    pierce:t.mods.has('穿甲')?1:0,ice:t.mods.has('冰芯'),level:blast||t.kind==='d'?3:t.level})
  }
  this.effect(t.enemy?'enemyFire':'fire',{x:t.x+dx*.68,y:t.y+dy*.68},t.dir)
 }
 deploy(){if(!this.queue||this.tanks.filter(t=>t.enemy).length>=this.level.limit+this.players-1+(this.endless?Math.min(3,Math.floor(this.wave/3)):0))return
 this.spawn-=DT;if(this.spawn<=1.2&&this.warning===-1){const options=[5,8,11].filter(x=>!this.tanks.some(t=>Math.abs(t.x-x)<.9&&t.y<1));if(!options.length)return;this.warning=options[Math.floor(this.random()*options.length)];this.spawn=1.2}
 if(this.spawn>1e-8||this.warning<0)return
 const x=this.warning;this.warning=-1;if(this.tanks.some(t=>Math.abs(t.x-x)<.9&&t.y<1)){this.spawn=1.2;return}
 const t=new Tank(this.nextId++,this.queue[0],x,0,2);this.queue=this.queue.slice(1);t.cd=1.2;t.hp=maxHP(t.kind);t.speed=t.kind==='h'?1:t.kind==='d'?1.2:t.kind==='f'?2.7:1.5
 if(this.level.num===6){if(this.wave===0&&!this.queue)t.cargo='增压';if(this.wave===1&&this.queue.length===5)this.drop({x:11,y:7},'浮筒');if(this.wave===2&&this.queue.length===5)t.cargo='抢修'}
 if(t.kind==='s'){t.armor=true;t.speed=1.85}
 if(this.endless&&t.kind!=='B'){
  t.speed*=1+Math.min(.5,.035*this.wave)
  if((this.wave+1)%3===0&&!this.queue){t.elite=true;t.armor=true;t.hp+=2;t.mods.add('速装');this.tell('精英车入场 · 优先破甲')}
 }
 if(t.kind==='B'){this.phase='航行';this.timer=6;t.x=8;t.y=5;t.boat=true;t.dir=1;this.tell('摆渡人入港！射击中央靶封锁靠岸点。',3)}
 if(this.level.num===8&&t.kind==='d')t.cargo='弹药'
 if(this.level.num===1&&this.wave===1&&this.queue.length===3)t.cargo='护盾'
 this.tanks.push(t);this.effect('spawn',t);this.spawn=Math.max(2,this.level.interval-(this.endless?.18*this.wave:0))*(this.players===2?.85:1)}
 // Weighted path to the signal. Bricks cost time to break, so an open side street can win.
 route(t:Tank,gx=8,gy=12){const start=key(Math.round(t.x),Math.round(t.y)),goal=key(gx,gy);const costs=new Map([[start,0]]);const open=[[0,start,-1]]
 while(open.length){open.sort((a,b)=>b[0]-a[0]);const [cost,pos,first]=open.pop()!;if(pos===goal)return first;if(cost>costs.get(pos)!)continue
 for(let j=0;j<4;j++){const d=(t.id+j)%4,[dx,dy]=dirs[d],x=pos%W+dx,y=Math.floor(pos/W)+dy,k=key(x,y);if(!inside(x,y))continue;const tile=this.tiles.get(k);if(k!==goal&&tile?.kind!=='b'&&this.solid(x,y,t))continue
 const total=cost+1+(tile?.kind==='b'?tile.hp*(t.kind==='d'?.5:2):0)+(first<0&&d!==t.dir?.1:0);if(total>=(costs.get(k)??Infinity))continue;costs.set(k,total);open.push([total,k,first===-1?d:first])}}
 return t.dir}
 ferry(t:Tank){
  this.timer-=DT
  if(this.phase==='航行'){
   t.x+=t.dir===1?.035:-.035
   if(t.x>=10||t.x<=6){t.x=Math.max(6,Math.min(10,t.x));t.dir=t.x===10?3:1}
   if(this.timer<=0){this.dock=this.west?5:11;this.timer=1.5;this.phase='靠岸预警';this.tell((this.west?'西':'东')+'码头！现在射靶封桥！',1.5)}
  }else if(this.phase==='靠岸预警'){
   const target=this.dock===5?6:10
   t.x+=Math.sign(target-t.x)*Math.min(.055,Math.abs(target-t.x));t.dir=this.dock===5?3:1
   if(this.timer<=0){const stranded=this.closed(this.dock);this.phase=stranded?'搁浅':'卸甲';this.timer=stranded?4:3;t.dir=2;t.cd=1;this.tell(stranded?'搁浅！集中火力！':'卸甲！避开主炮射线！',1.3)}
  }else{
   if(this.phase==='卸甲'&&t.cd<=0)this.fire(t)
   if(this.timer<=0){this.phase='航行';this.timer=t.hp<=4?5:6;t.dir=t.x<8?1:3}
  }
 }
 ai(t:Tank){if(t.kind==='B'){this.ferry(t);return}const x=Math.round(t.x),y=Math.round(t.y),dist=t.speed*DT*this.pace(t)
 if(Math.abs(t.x-x)<.001&&Math.abs(t.y-y)<.001){const loot=t.kind==='f'?this.drops.find(d=>Math.hypot(d.x-t.x,d.y-t.y)<=5&&!['断电','备车','弹药'].includes(d.type)):null;t.dir=loot?this.route(t,loot.x,loot.y):this.route(t);if(t.dir===-1)t.dir=2}
 const [dx,dy]=dirs[t.dir];const next=dx?Math.abs(Math.round(t.x+dx*.5+dx*.001)-t.x):Math.abs(Math.round(t.y+dy*.5+dy*.001)-t.y)
 const stop=this.solid(x+dx,y+dy,t)&&Math.abs(t.x-x)+Math.abs(t.y-y)<.001
 if(!stop){
 // A newly closed gate can block a hull just after it left a junction.
 if(!this.move(t,t.dir,Math.min(dist,next))){t.x=x;t.y=y;return}
 if(next<=dist+.00001){t.x=Math.round(t.x);t.y=Math.round(t.y)}}
 if(stop||[...this.tanks.filter(p=>!p.enemy),{x:8,y:12}].some(p=>Math.abs((p.x-t.x)*dy-(p.y-t.y)*dx)<.43&&(p.x-t.x)*dx+(p.y-t.y)*dy>0))this.fire(t)}
 hit(t:Tank,s:Shot){if(t.hp<=0)return;if(t.shield>0||t.kind==='B'&&(this.phase==='航行'||this.phase==='靠岸预警')){this.effect('metal',t,s.dir);return}if(s.ice&&t.kind!=='B')t.stun=t.enemy?1.3:.35
 const carried=!!t.cargo
 if(t.cargo){this.drop(t,t.cargo);t.cargo=''}if(t.armor){t.armor=false;this.effect('armor',t,s.dir);return}t.flash=.12;if(--t.hp>0){this.effect('armor',t,s.dir);return}this.effect('boom',t);if(t.enemy){this.count++;this.waveKills++;if(this.endless)this.credits+=t.kind==='B'?5:t.elite?3:1;
 if(!carried&&t.kind!=='B'&&(this.count===1||++this.dry>=3||this.lootRoll()<.35)){
  this.dry=0;this.drop(t,this.lootPart());if(this.count===1)this.tell('青色部件 · 驶过自动装备，敌车也会抢！',3)
 }
 this.xp+=t.kind==='h'?3:t.kind==='f'?2:1;this.score+=t.kind==='B'?1000:t.kind==='h'?300:t.kind==='f'?150:t.kind==='d'?200:100
   }else{this.carry[t.id]=Math.max(0,t.level-1);this.lost++;this.lives[t.id]--;if(this.lives[t.id]>0)this.revive[t.id]=1.5}}
 detonate(s:Shot,except?:Tank){
  if(!s.blast)return
  this.effect('boom',s)
  for(const t of this.tanks)if(t.enemy&&t!==except&&!s.hitIds?.includes(t.id)&&Math.hypot(t.x-s.x,t.y-s.y)<=1.65)this.hit(t,s)
 }
 impact(s:Shot,x:number,y:number,tile:Tile){if(tile.kind==='m'||tile.kind==='~'||tile.kind==='G'&&!this.closed(x))return
 if(tile.kind==='T'){if(s.enemy||s.side||Math.hypot((this.tanks.find(t=>t.id===s.owner)?.x??-1)-x,(this.tanks.find(t=>t.id===s.owner)?.y??-1)-y)<.48)return;s.dead=true;this.trigger();this.effect('metal',s,s.dir);return}
 s.dead=true;const k=key(x,y);if(tile.kind==='b'){tile.hp-=s.level===3?2:1;tile.side=s.dir;this.effect(tile.hp<=0?'breach':'brick',s,s.dir);if(tile.hp<=0)this.tiles.delete(k)}else if(tile.kind==='S'&&s.enemy){if(this.shields>0){this.shields--;this.tell('紧急护盾已消耗');this.effect('metal',s,s.dir)}else{this.result='信号机被击毁';this.effect('boom',s)}}else this.effect('metal',s,s.dir)}
 bullets(){for(let i=0;i<3;i++){
 for(const s of this.shots){if(s.dead)continue;const [dx,dy]=dirs[s.dir];const side=s.side??0;s.x+=(dx-dy*side)*s.speed*DT/3;s.y+=(dy+dx*side)*s.speed*DT/3;const x=Math.round(s.x),y=Math.round(s.y);if(!inside(x,y)){s.dead=true;continue}
 const other=this.shots.find(q=>!q.dead&&q.enemy!==s.enemy&&Math.hypot(q.x-s.x,q.y-s.y)<.18);if(other){s.dead=other.dead=true;this.effect('cancel',s);if(Math.hypot(s.x-8,s.y-12)<2&&this.blocked++<3)this.score+=100;continue}
 const barrel=this.barrels.find(p=>Math.hypot(s.x-p.x,s.y-p.y)<.36)
 if(barrel){s.dead=true;this.explodeBarrel(barrel,s);continue}
 const tile=this.tiles.get(key(x,y));if(tile)this.impact(s,x,y,tile);if(s.dead){if(tile?.kind!=='T')this.detonate(s);continue}
 const tank=this.tanks.find(t=>t.hp>0&&t.enemy!==s.enemy&&!s.hitIds?.includes(t.id)&&Math.abs(s.x-t.x)<.48&&Math.abs(s.y-t.y)<.48)
 if(tank){
  this.hit(tank,s)
  if(s.pierce&&tank.kind!=='B'){if(s.blast){this.detonate(s,tank);s.blast=false} s.pierce--; (s.hitIds??=[]).push(tank.id)}
  else{s.dead=true;this.detonate(s,tank)}
 }
 }}this.shots=this.shots.filter(s=>!s.dead);this.tanks=this.tanks.filter(t=>t.hp>0)}
 step(inputs:Command[]=[]){if(this.result||this.rest)return;this.time+=DT;this.notice-=DT;this.fx=this.fx.filter(f=>this.time-f.time<1);this.gates();this.pickup();this.events();this.deploy();for(let i=0;i<this.players;i++)if(this.revive[i]>0&&(this.revive[i]-=DT)<=0)this.respawn(i,this.carry[i])
 for(const t of this.tanks){t.moving=false;t.recoil-=DT;t.cd-=DT;t.delay-=DT;t.shield-=DT;t.flash-=DT;t.stun-=DT;if(t.enemy&&t.stun>0)continue;if(t.enemy){if(this.freeze<=0)this.ai(t)}else this.drive(t,inputs[t.id]??idle)}this.bullets();if(this.result)return
 if(this.lives.every(n=>n<=0))this.result='抢修车全部损毁';else if(!this.queue&&!this.tanks.some(t=>t.enemy)){if(this.endless){this.rest=15;this.shots=[];this.rail=-1;this.air=undefined;this.turret=0;this.turretCd=0;this.score+=100;this.switching=0;this.lock=0;this.freeze=0;for(let i=0;i<this.players;i++)if(!this.lives[i]){this.lives[i]=1;this.revive[i]=.1}}
 else if(this.wave+1===this.level.waves.length){this.shots=[];this.score+=100*this.lives.reduce((a,b)=>a+b);this.result='通行'}else{this.queue=this.level.waves[++this.wave];this.spawn=4;this.waveKills=0;if(this.assist&&this.wave===1)this.drop({x:8,y:9},"备车");this.tell(`第 ${this.wave+1} 波即将抵达`)}}
 this.upgradePending=!this.result&&this.xp>=this.nextUpgrade
 }
}
