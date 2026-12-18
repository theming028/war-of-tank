import test from 'node:test';import assert from 'node:assert/strict';import {Battle,key,levels,Tank} from '../src/game.ts'
const advance=(b,n,c=[])=>{for(let i=0;i<n;i++)b.step(c)}
test('all maps are 17 by 13',()=>{for(const l of levels){assert.equal(l.layout.length,13);assert.ok(l.layout.every(row=>row.length===17))}})
test('two shots clear a wall; firing is limited by active shell',()=>{const b=new Battle();b.fire(b.tanks[0]);b.fire(b.tanks[0]);assert.equal(b.shots.length,1);advance(b,15);assert.equal(b.tiles.get(key(6,9)).hp,1);advance(b,28,[{dir:-1,fire:true}]);assert.equal(b.tiles.has(key(6,9)),false)})
test('a steel block stops the player and shells',()=>{const b=new Battle();b.tanks[0].x=4;advance(b,75,[{dir:0,fire:true}]);assert.ok(b.tanks[0].y>11.9);assert.equal(b.tiles.get(key(4,11)).kind,'#')})
test('opposing shells cancel',()=>{const b=new Battle();const t=new Tank(2,'n',6,10,2);b.tanks.push(t);b.fire(t);b.fire(b.tanks[0]);advance(b,8);assert.equal(b.shots.length,0);assert.ok(b.fx.some(f=>f.type==='cancel'))})
test('unattended depot is eventually lost',()=>{const b=new Battle();advance(b,60*100);assert.ok(b.result)})
test('last kill wins only with intact signal',()=>{const b=new Battle();b.queue='';b.wave=1;b.count=9;const t=new Tank(4,'n',6,10,2);t.cd=2;b.tanks.push(t);b.fire(b.tanks[0]);advance(b,14);assert.equal(b.result,'通行');assert.equal(b.count,10)})
