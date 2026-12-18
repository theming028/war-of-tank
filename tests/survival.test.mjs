import test from "node:test";
import assert from "node:assert/strict";
import { Battle, Tank, survivalIndex } from "../src/game.ts";
const battle = () => new Battle(survivalIndex);
const tick = (b, n) => {
  for (let i = 0; i < n; i++) b.step();
};
test("airdrop telegraphs before landing in campaign, no train there", () => {
  const b = new Battle();
  b.spawn = Infinity;
  tick(b, 910);
  assert.ok(b.air);
  assert.equal(b.drops.length, 0);
  tick(b, 180);
  assert.ok(!b.air);
  assert.equal(b.drops.length, 1);
  tick(b, 500);
  assert.equal(b.rail, -1);
});
test("fuel chain reaches second barrel; shields protect nearby crew", () => {
  const b = battle(),
    p = b.tanks[0];
  p.x = 5;
  p.y = 7;
  const e = new Tank(2, "n", 7, 6, 0);
  b.tanks.push(e);
  b.fire(p);
  for (let i = 0; i < 6; i++) b.bullets();
  assert.equal(b.barrels.length, 2);
  assert.equal(p.hp, 1);
  assert.equal(e.hp, 0);
  assert.equal(b.credits, 1);
});
test("rail crossing warns before hitting only occupied track", () => {
  const b = battle();
  b.spawn = Infinity;
  b.nextRail = 5;
  const p = b.tanks[0];
  p.x = 4;
  p.y = 3;
  tick(b, 120);
  assert.ok(b.sounds.includes("train"));
  assert.equal(b.lost, 0);
  tick(b, 240);
  assert.equal(b.lost, 1);
  tick(b, 200);
  assert.equal(b.lost, 1);
  assert.equal(b.rail, -1);
});
test("rest suspends combat; shop respects costs and turret expires next break", () => {
  const b = battle();
  b.queue = "";
  b.credits = 10;
  b.kits[0].add("穿甲");
  b.step();
  const now = b.time;
  tick(b, 50);
  assert.equal(b.time, now);
  assert.equal(b.rest, 15);
  assert.ok(b.buy("turret"));
  assert.equal(b.buy("turret"), false);
  assert.ok(b.buy("repair"));
  assert.ok(b.buy("ammo"));
  assert.equal(b.credits, 0);
  assert.equal(b.buy("ammo"), false);
  b.nextWave();
  assert.equal(b.ammo[0], 6);
  assert.equal(b.shields, 1);
  assert.equal(b.wave, 1);
  assert.ok(b.kits[0].has("穿甲"));
  b.queue = "";
  b.tanks.push(new Tank(2, "n", 8, 9, 2));
  b.step();
  assert.equal(b.turret, 0);
  assert.equal(b.count, 1);
  assert.equal(b.rest, 15);
});
test("endless elite and boss cadence; normal map not mutated", () => {
  const b = battle();
  for (let wave = 2; wave <= 16; wave++) {
    b.rest = 15;
    b.nextWave();
    assert.equal(b.wave + 1, wave);
    assert.equal(b.queue.includes("B"), wave % 5 === 0);
    b.queue = b.queue.slice(-1);
    b.spawn = 0;
    b.warning = 5;
    b.deploy();
    assert.equal(b.tanks.pop().elite, wave % 3 === 0);
  }
  assert.equal(new Battle(2).remaining, 19);
  assert.equal(battle().remaining, 5);
});
