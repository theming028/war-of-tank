export const W=17,H=13,DT=1/60,dirs=[[0,-1],[1,0],[0,1],[-1,0]]
export const key=(x:number,y:number)=>y*W+x
export const inside=(x:number,y:number)=>x>=0&&x<W&&y>=0&&y<H
export type Command={dir:number,fire:boolean,mark?:boolean}
export const idle={dir:-1,fire:false}
export type Level={num:number,name:string,scene:string,brief:string,layout:string[],waves:string[],interval:number,limit:number}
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
export type Point={x:number,y:number}
export type Shot=Point&{dir:number,owner:number,enemy:boolean,speed:number,dead:boolean,level:number}
export type Effect=Point&{type:string,time:number,dir?:number}
export type Tile={kind:string,hp:number,side:number}
export const maxHP=(k:string)=>k==='h'?3:k==='d'?2:1
export class Tank{
 cargo="";stun=0;hp=1;level=0;speed=3.2;cd=0;shield=0;recoil=0;delay=0;moving=false;flash=0;boat=false;armor=false;mark=0
 constructor(public id:number,public kind:string,public x:number,public y:number,public dir:number){}
 get enemy(){return this.id>=2}
}
export class Battle{
 west=false;switching=0;lock=0;drops:(Point&{type:string,life:number})[]=[];freeze=0;stolen=false;carry=[0,0];markers:(Point&{time:number,id:number})[]=[]
 level:Level;tiles=new Map<number,Tile>();tanks:Tank[]=[];shots:Shot[]=[];fx:Effect[]=[];sounds:string[]=[];lives:number[]=[];revive=[0,0];time=0;wave=0;queue='';spawn=3;warning=-1;count=0;score=0;waveKills=0;result='';message='';notice=0;seed=1;lost=0;blocked=0;shields=0;nextId=2
 constructor(public stage=0,public players=1,public assist=false){
 this.level=levels[stage];this.seed=stage+19;this.queue=this.level.waves[0];this.shields=assist?1:0
 this.level.layout.forEach((row,y)=>[...row].forEach((kind,x)=>{if(kind!=='.')this.tiles.set(key(x,y),{kind,hp:kind==='b'?2:1,side:0})}))
 for(let n=0;n<players;n++){this.lives.push(players===1?3:2);this.respawn(n)}this.tell(this.level.brief,3.2)
 }
 get remaining(){return this.level.waves.join('').length-this.count}
 random(){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296}
 effect(type:string,p:Point,dir?:number){this.fx.push({x:p.x,y:p.y,time:this.time,type,dir});this.sounds.push(type)}
 tell(t:string,duration=2){this.message=t;this.notice=duration}
 respawn(n:number,level=0){const xs=n?[10,6,11,5]:[6,10,5,11];const x=xs.find(x=>!this.tanks.some(t=>Math.hypot(t.x-x,t.y-12)<1)&&!this.shots.some(s=>Math.hypot(s.x-x,s.y-12)<1.5))??xs[0];this.shots=this.shots.filter(s=>!s.enemy||Math.hypot(s.x-x,s.y-12)>1);const t=new Tank(n,'player',x,12,0);t.level=level;t.shield=2;this.tanks.push(t);this.effect('spawn',t)}
 closed(x:number){return (x<8)!==this.west}
 trigger(){if(this.lock>0||this.switching>0)return;this.switching=2;this.tell(this.west?'西闸将关闭，东闸放行':'东闸将关闭，西闸放行',.8);this.sounds.push('gate')}
 gates(){this.lock-=DT;if(this.switching<=0)return;this.switching-=DT;if(this.switching>1.2)return
 const occupied=[...this.tiles].some(([k,t])=>t.kind==='G'&&!this.closed(k%W)&&this.tanks.some(p=>Math.abs(p.x-k%W)<.91&&Math.abs(p.y-Math.floor(k/W))<.91));
 if(occupied){if(this.switching<=0){this.switching=0;this.tell('桥面被占，切换取消')}return}
 this.west=!this.west;this.lock=4;this.switching=0;this.sounds.push('gate');this.shots=this.shots.filter(s=>this.tiles.get(key(Math.round(s.x),Math.round(s.y)))?.kind!=='G'||!this.closed(Math.round(s.x)))
 }
 solid(x:number,y:number,t:Tank){if(!inside(x,y))return true;const k=this.tiles.get(key(x,y))?.kind;switch(k){case undefined:case 'T':return false;case '~':return !t.boat;case 'G':return this.closed(x);default:return true}}
 drop(t:Point,type:string){const cells=Array.from({length:W*H},(_,i)=>({x:i%W,y:Math.floor(i/W)})).filter(p=>!this.tiles.has(key(p.x,p.y))&&!this.drops.some(d=>d.x===p.x&&d.y===p.y));cells.sort((a,b)=>Math.hypot(a.x-t.x,a.y-t.y)-Math.hypot(b.x-t.x,b.y-t.y));if(cells[0])this.drops.push({...cells[0],type,life:10})}
 pickup(){this.freeze-=DT;this.markers=this.markers.filter(m=>(m.time-=DT)>0);this.drops=this.drops.filter(d=>{
 const t=this.tanks.filter(t=>Math.hypot(t.x-d.x,t.y-d.y)<.64&&(!t.enemy||!['断电','备车'].includes(d.type))).sort((a,b)=>+a.enemy-+b.enemy||a.level-b.level||a.id-b.id)[0];if(!t)return (d.life-=DT)>0
 if(d.type==='浮筒'){t.boat=true;if(t.enemy)this.stolen=true}
 if(d.type==='增压'){if(t.level<3)t.level++;else t.armor=true}
 if(d.type==='护盾')t.armor=true
 if(d.type==='断电')this.freeze=3
 if(d.type==='备车'){const n=this.lives.indexOf(Math.min(...this.lives));if(this.lives[n]++===0)this.revive[n]=1.5}
 if(d.type==='抢修'){if(t.enemy)t.hp=Math.min(maxHP(t.kind),t.hp+1);else{const cells=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(this.level.layout[y][x]==='b'&&this.tiles.get(key(x,y))?.hp!==2&&!this.tanks.some(p=>Math.abs(p.x-x)<.91&&Math.abs(p.y-y)<.91))cells.push({x,y});cells.sort((a,b)=>Math.hypot(a.x-8,a.y-12)-Math.hypot(b.x-8,b.y-12));for(const p of cells.slice(0,2))this.tiles.set(key(p.x,p.y),{kind:'b',hp:2,side:0});this.score+=50*Math.max(0,2-cells.length)}}
 this.tell((t.enemy?'敌军夺取了':`${t.id+1}P 获得`)+d.type,1.4);this.effect('pickup',t);return false})}

 can(t:Tank,x:number,y:number){for(const a of [-.407,.407])for(const b of [-.407,.407])if(this.solid(Math.round(x+a),Math.round(y+b),t))return false;return true}
 move(t:Tank,d:number,dist:number){const [dx,dy]=dirs[d];let x=t.x,y=t.y;if(dx&&Math.abs(y-Math.round(y))<.13)y=Math.round(y);if(dy&&Math.abs(x-Math.round(x))<.13)x=Math.round(x);x+=dx*dist;y+=dy*dist;if(this.can(t,x,y)){t.x=x;t.y=y;t.moving=true;return true}return false}
 drive(t:Tank,c:Command){if(c.dir!==-1){if(t.dir!==c.dir){t.dir=c.dir;t.delay=.06}if(t.delay<=0)this.move(t,c.dir,t.speed*DT)}if(c.fire)this.fire(t);t.mark-=DT;if(c.mark&&t.mark<=0){t.mark=2;const [dx,dy]=dirs[t.dir];const targets=[...this.tanks.filter(p=>p.enemy),...this.drops,...[...this.tiles].filter(([,tile])=>tile.kind==='G').map(([k])=>({x:k%W,y:Math.floor(k/W)}))].filter(p=>(p.x-t.x)*dx+(p.y-t.y)*dy>0&&Math.abs((p.x-t.x)*dy-(p.y-t.y)*dx)<.52);targets.sort((a,b)=>Math.hypot(a.x-t.x,a.y-t.y)-Math.hypot(b.x-t.x,b.y-t.y));const at=targets[0]??t;this.markers.push({x:at.x,y:at.y,time:2,id:t.id});this.sounds.push('gate')}}
 fire(t:Tank){if(t.cd>0||this.shots.filter(a=>a.owner===t.id&&!a.dead).length>=(t.level>=2?2:1))return
 t.cd=t.enemy?(t.kind==='f'?2.8:t.kind==='d'?2:t.kind==='h'?2.6:2.4):.26;t.recoil=.14;const [dx,dy]=dirs[t.dir];this.shots.push({x:t.x+dx*.37,y:t.y+dy*.37,dir:t.dir,owner:t.id,enemy:t.enemy,speed:t.enemy?(this.assist?4:5)*(t.level?1.2:1):t.level?12:9,dead:false,level:t.kind==='d'?3:t.level});this.effect(t.enemy?'enemyFire':'fire',{x:t.x+dx*.68,y:t.y+dy*.68},t.dir)}
 deploy(){if(!this.queue||this.tanks.filter(t=>t.enemy).length>=this.level.limit+this.players-1)return
 this.spawn-=DT;if(this.spawn<=1.2&&this.warning===-1){const options=[5,8,11].filter(x=>!this.tanks.some(t=>Math.abs(t.x-x)<.9&&t.y<1));if(!options.length)return;this.warning=options[Math.floor(this.random()*options.length)];this.spawn=1.2}
 if(this.spawn>0||this.warning<0)return
 const x=this.warning;this.warning=-1;if(this.tanks.some(t=>Math.abs(t.x-x)<.9&&t.y<1)){this.spawn=1.2;return}
 const t=new Tank(this.nextId++,this.queue[0],x,0,2);this.queue=this.queue.slice(1);t.cd=1.2;t.hp=maxHP(t.kind);t.speed=t.kind==='h'?1:t.kind==='d'?1.2:t.kind==='f'?2.7:1.5
 if(this.level.num===6){if(this.wave===0&&!this.queue)t.cargo='增压';if(this.wave===1&&this.queue.length===5)this.drop({x:11,y:7},'浮筒');if(this.wave===2&&this.queue.length===5)t.cargo='抢修'}
 this.tanks.push(t);this.effect('spawn',t);this.spawn=this.level.interval*(this.players===2?.85:1)}
 // Weighted path to the signal. Bricks cost time to break, so an open side street can win.
 route(t:Tank,gx=8,gy=12){const start=key(Math.round(t.x),Math.round(t.y)),goal=key(gx,gy);const costs=new Map([[start,0]]);const open=[[0,start,-1]]
 while(open.length){open.sort((a,b)=>b[0]-a[0]);const [cost,pos,first]=open.pop()!;if(pos===goal)return first;if(cost>costs.get(pos)!)continue
 for(let j=0;j<4;j++){const d=(t.id+j)%4,[dx,dy]=dirs[d],x=pos%W+dx,y=Math.floor(pos/W)+dy,k=key(x,y);if(!inside(x,y))continue;const tile=this.tiles.get(k);if(k!==goal&&tile?.kind!=='b'&&this.solid(x,y,t))continue
 const total=cost+1+(tile?.kind==='b'?tile.hp*(t.kind==='d'?.5:2):0)+(first<0&&d!==t.dir?.1:0);if(total>=(costs.get(k)??Infinity))continue;costs.set(k,total);open.push([total,k,first===-1?d:first])}}
 return t.dir}
 ai(t:Tank){const x=Math.round(t.x),y=Math.round(t.y),dist=t.speed*DT
 if(Math.abs(t.x-x)<.001&&Math.abs(t.y-y)<.001){const loot=t.kind==='f'?this.drops.find(d=>Math.hypot(d.x-t.x,d.y-t.y)<=5&&d.type!=='断电'&&d.type!=='备车'):null;t.dir=loot?this.route(t,loot.x,loot.y):this.route(t);if(t.dir===-1)t.dir=2}
 const [dx,dy]=dirs[t.dir];const next=dx?Math.abs(Math.round(t.x+dx*.5+dx*.001)-t.x):Math.abs(Math.round(t.y+dy*.5+dy*.001)-t.y)
 const stop=this.solid(x+dx,y+dy,t)&&Math.abs(t.x-x)+Math.abs(t.y-y)<.001
 if(!stop){this.move(t,t.dir,Math.min(dist,next));if(next<=dist+.00001){t.x=Math.round(t.x);t.y=Math.round(t.y)}}
 if(stop||[...this.tanks.filter(p=>!p.enemy),{x:8,y:12}].some(p=>Math.abs((p.x-t.x)*dy-(p.y-t.y)*dx)<.43&&(p.x-t.x)*dx+(p.y-t.y)*dy>0))this.fire(t)}
 hit(t:Tank,s:Shot){if(t.shield>0)return;if(t.cargo){this.drop(t,t.cargo);t.cargo=''}if(t.armor){t.armor=false;this.effect('metal',t);return}t.flash=.12;if(--t.hp>0){this.effect('metal',t);return}this.effect('boom',t);if(t.enemy){this.count++;this.waveKills++;this.score+=t.kind==='h'?300:t.kind==='f'?150:t.kind==='d'?200:100}else{this.carry[t.id]=Math.max(0,t.level-1);this.lost++;this.lives[t.id]--;if(this.lives[t.id]>0)this.revive[t.id]=1.5}}
 impact(s:Shot,x:number,y:number,tile:Tile){if(tile.kind==='~'||tile.kind==='G'&&!this.closed(x))return
 if(tile.kind==='T'){if(s.enemy||Math.hypot((this.tanks.find(t=>t.id===s.owner)?.x??-1)-x,(this.tanks.find(t=>t.id===s.owner)?.y??-1)-y)<.48)return;s.dead=true;this.trigger();this.effect('metal',s);return}
 s.dead=true;const k=key(x,y);if(tile.kind==='b'){tile.hp-=s.level===3?2:1;tile.side=s.dir;this.effect('brick',s);if(tile.hp<=0)this.tiles.delete(k)}else if(tile.kind==='S'&&s.enemy){if(this.shields>0){this.shields--;this.tell('紧急护盾已消耗');this.effect('metal',s)}else{this.result='信号机被击毁';this.effect('boom',s)}}else this.effect('metal',s)}
 bullets(){for(let i=0;i<3;i++){
 for(const s of this.shots){if(s.dead)continue;const [dx,dy]=dirs[s.dir];s.x+=dx*s.speed*DT/3;s.y+=dy*s.speed*DT/3;const x=Math.round(s.x),y=Math.round(s.y);if(!inside(x,y)){s.dead=true;continue}
 const other=this.shots.find(q=>!q.dead&&q.enemy!==s.enemy&&Math.hypot(q.x-s.x,q.y-s.y)<.18);if(other){s.dead=other.dead=true;this.effect('cancel',s);if(Math.hypot(s.x-8,s.y-12)<2&&this.blocked++<3)this.score+=100;continue}
 const tile=this.tiles.get(key(x,y));if(tile)this.impact(s,x,y,tile);if(s.dead)continue
 const tank=this.tanks.find(t=>t.hp>0&&t.enemy!==s.enemy&&Math.abs(s.x-t.x)<.48&&Math.abs(s.y-t.y)<.48);if(tank){s.dead=true;this.hit(tank,s)}
 }}this.shots=this.shots.filter(s=>!s.dead);this.tanks=this.tanks.filter(t=>t.hp>0)}
 step(inputs:Command[]=[]){if(this.result)return;this.time+=DT;this.notice-=DT;this.fx=this.fx.filter(f=>this.time-f.time<1);this.gates();this.pickup();this.deploy();for(let i=0;i<this.players;i++)if(this.revive[i]>0&&(this.revive[i]-=DT)<=0)this.respawn(i,this.carry[i])
 for(const t of this.tanks){t.moving=false;t.recoil-=DT;t.cd-=DT;t.delay-=DT;t.shield-=DT;t.flash-=DT;if(t.enemy){if(this.freeze<=0)this.ai(t)}else this.drive(t,inputs[t.id]??idle)}this.bullets();if(this.result)return
 if(this.lives.every(n=>n<=0))this.result='抢修车全部损毁';else if(!this.queue&&!this.tanks.some(t=>t.enemy)){if(this.wave+1===this.level.waves.length){this.shots=[];this.score+=100*this.lives.reduce((a,b)=>a+b);this.result='通行'}else{this.queue=this.level.waves[++this.wave];this.spawn=4;this.waveKills=0;if(this.assist&&this.wave===1)this.drop({x:8,y:9},"备车");this.tell(`第 ${this.wave+1} 波即将抵达`)}}
 }
}
