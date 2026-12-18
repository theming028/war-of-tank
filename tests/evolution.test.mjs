import test from "node:test";
import assert from "node:assert/strict";
import { Battle, Tank, weapon } from "../src/game.ts";
const take = (b, t, type) => {
  b.drop(t, type);
  b.pickup();
};
const tick = (b, n) => {
  for (let i = 0; i < n; i++) b.step();
};
test("first kill drops a part; player wins ties; duplicate grants ammo", () => {
  const b = new Battle(),
    p = b.tanks[0],
    e = new Tank(2, "n", 6, 12, 2);
  b.hit(e, {});
  assert.equal(b.drops.length, 1);
  const type = b.drops[0].type;
  const rival = new Tank(3, "f", 6, 12, 2);
  b.tanks.push(rival);
  b.pickup();
  assert.ok(p.mods.has(type));
  assert.equal(rival.mods.size, 0);
  take(b, p, type);
  assert.equal(b.ammo[0], 4);
  rival.x = 5;
  take(b, rival, "双联");
  b.fire(rival);
  assert.equal(b.shots.length, 2);
});
test("auto fusion, volley limit and persistent kit", () => {
  const b = new Battle(),
    p = b.tanks[0];
  take(b, p, "双联");
  take(b, p, "速装");
  assert.equal(weapon(p.mods), "四联速射");
  b.fire(p);
  b.fire(p);
  assert.equal(b.shots.length, 4);
  p.shield = 0;
  b.hit(p, {});
  b.bullets();
  tick(b, 92);
  assert.equal(weapon(b.tanks[0].mods), "四联速射");
  assert.equal(new Battle().kits[0].size, 0);
});
test("ice fan diverges and slows a target", () => {
  const b = new Battle(),
    p = b.tanks[0];
  take(b, p, "散射");
  take(b, p, "冰芯");
  assert.equal(weapon(p.mods), "极寒风暴");
  b.fire(p);
  assert.equal(b.shots.length, 3);
  b.bullets();
  assert.ok(b.shots[2].x - b.shots[0].x > 0.32);
  const e = new Tank(2, "h", 6, 10, 2);
  e.hp = 3;
  b.hit(e, b.shots[0]);
  assert.ok(e.stun > 0);
});
test("piercing hits two distinct hulls only once", () => {
  const b = new Battle(),
    p = b.tanks[0];
  b.tiles.clear();
  take(b, p, "穿甲");
  const targets = [11, 10, 9].map((y, i) => new Tank(i + 2, "h", 6, y, 2));
  for (const t of targets) t.hp = 3;
  b.tanks.push(...targets);
  b.fire(p);
  for (let i = 0; i < 22; i++) b.bullets();
  assert.deepEqual(
    targets.map((t) => t.hp),
    [2, 2, 3],
  );
});
