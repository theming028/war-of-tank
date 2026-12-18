import test from 'node:test'
import assert from 'node:assert/strict'
import {Battle,Tank,key} from '../src/game.ts'
const tick=(b,n)=>{for(let i=0;i<n;i++)b.step()}
const quiet=()=>{const b=new Battle(1);b.spawn=Infinity;return b}
test('100 exchanges: occupied bridge holds, then switches atomically',()=>{
 const b=quiet(),p=b.tanks[0]
 for(let i=0;i<100;i++){
  const x=b.west?5:11
  p.x=x;p.y=5;b.trigger();tick(b,70);assert.equal(b.closed(x),false)
  p.y=6;tick(b,1);assert.ok(b.closed(x));assert.ok(!b.closed(16-x));assert.ok(b.can(p,p.x,p.y));tick(b,240)
 }
})
test('timeout leaves occupied bridge open without lock',()=>{
 const b=quiet(),p=b.tanks[0];p.x=11;p.y=5;b.trigger();tick(b,120)
 assert.deepEqual([b.west,b.switching,b.lock],[false,0,0])
})
test('simultaneous hits, warning and interlock',()=>{
 const b=new Battle(1,2);b.tanks.forEach((p,i)=>{p.x=i?10:6;p.y=8;p.dir=i?3:1;b.fire(p)})
 tick(b,10);assert.equal(b.shots.length,0);assert.equal(b.sounds.filter(s=>s==='gate').length,1)
 while(b.switching>1.22)b.step();assert.equal(b.west,false);tick(b,2);assert.ok(b.west);b.trigger();assert.equal(b.switching,0)
})
test('both bridge routes reach south bank from every spawn',()=>{
 for(const west of [true,false])for(const x of [5,8,11]){
  const b=quiet();b.west=west;const t=new Tank(2,'n',x,0,2);t.speed=1.5;b.tanks.push(t)
  for(let i=0;i<1200&&t.y<6;i++)b.step()
  assert.ok(t.y>=6);assert.equal(t.x,west?5:11)
 }
})
test('mid-step closure does not strand an approaching enemy',()=>{
 const b=quiet(),t=new Tank(2,'n',11,4.075,2);b.tanks.push(t);b.switching=1.21;tick(b,360);assert.ok(t.y>=6)
})
test('float priority, river passage, closed barrier and respawn reset',()=>{
 const b=quiet(),p=b.tanks[0];p.x=6;p.y=6;p.level=2;assert.ok(!b.can(p,6,5));b.tanks.push(new Tank(2,'f',6,6,2));b.drop(p,'浮筒');b.pickup();assert.ok(!b.stolen&&b.can(p,6,5)&&!b.can(p,5,5));p.shield=0;b.hit(p,{});b.bullets();tick(b,91);const q=b.tanks.find(t=>t.id===0);assert.equal(q.level,1);assert.ok(!q.boat)
})
test('all 18 deployments, cargo and L8 float; simulated kills complete the station',()=>{
 const b=new Battle(1);tick(b,239);assert.equal(b.tanks.length,1);const waves=['','',''],cargo=[]
 for(let i=0;i<9000&&!b.result;i++){
  b.step();for(const t of b.tanks.filter(t=>t.enemy)){
   waves[b.wave]+=t.kind;if(t.cargo)cargo.push(t.cargo)
   if(waves[1]==='nf'&&b.wave===1)assert.ok(b.drops.some(d=>d.type==='浮筒'&&key(d.x,d.y)===key(11,7)))
   while(t.hp)b.hit(t,{});b.bullets()
  }
 }
 assert.deepEqual(waves,['nnnfn','nfndfdn','hnfhnf']);assert.deepEqual(cargo,['增压','抢修']);assert.equal(b.count,18);assert.equal(b.result,'通行')
})
