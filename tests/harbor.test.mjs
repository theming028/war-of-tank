import test from "node:test";
import assert from "node:assert/strict";
import { Battle, Tank } from "../src/game.ts";
const tick = (b, n) => {
  for (let i = 0; i < n; i++) b.step();
};
function harbor(players = 1) {
  const b = new Battle(2, players);
  b.wave = 2;
  b.count = 18;
  b.queue = "B";
  b.spawn = 0;
  b.warning = 8;
  b.step();
  return [b, b.tanks.find((t) => t.kind === "B")];
}
test("shared upgrade survives respawn and cannot be claimed twice", () => {
  const b = new Battle(0, 2);
  b.xp = 4;
  b.step();
  assert.ok(b.upgradePending);
  assert.ok(b.upgrade("overdrive"));
  assert.ok(!b.upgrade("field"));
  const p = b.tanks[0];
  p.shield = 0;
  b.hit(p, {});
  b.bullets();
  tick(b, 92);
  assert.equal(b.tanks.filter((t) => !t.enemy && t.speed > 3.7).length, 2);
});
test("blast damages direct and adjacent tanks once, no extra ammunition on cooldown", () => {
  const b = new Battle(2, 2);
  const a = new Tank(2, "h", 6, 11, 2),
    z = new Tank(3, "h", 7, 11, 2);
  a.hp = z.hp = 3;
  b.tanks.push(a, z);
  b.fire(b.tanks[0], true);
  b.fire(b.tanks[0], true);
  b.bullets();
  b.bullets();
  assert.deepEqual([a.hp, z.hp, ...b.ammo], [2, 2, 2, 3]);
  assert.equal(b.tanks[0].hp, 1);
});
test("mud slows both sides without stopping shells or vehicles", () => {
  const b = new Battle(2);
  const p = b.tanks[0];
  p.x = 3;
  p.y = 10;
  assert.equal(b.pace(p), 0.55);
  assert.ok(b.can(p, 3, 10));
  b.fire(p);
  b.bullets();
  assert.equal(b.shots.length, 1);
});
test("shield escort resists first shot only", () => {
  const b = new Battle(2);
  b.spawn = 0;
  b.warning = 5;
  b.queue = "s";
  b.step();
  const t = b.tanks[1];
  b.hit(t, {});
  assert.equal(t.hp, 1);
  b.hit(t, {});
  assert.equal(t.hp, 0);
});
test("ferry immune while sailing, closing dock creates four-second opening", () => {
  const [b, t] = harbor();
  b.hit(t, {});
  assert.equal(t.hp, 8);
  tick(b, 362);
  assert.equal(b.phase, "靠岸预警");
  b.trigger();
  tick(b, 90);
  assert.equal(b.phase, "搁浅");
  assert.ok(b.timer > 3.8);
  b.hit(t, {});
  assert.equal(t.hp, 7);
});
for (const n of [1, 2])
  test(`shore fire defeats ferry without floats (${n}P), end overrides upgrade`, () => {
    const [b, t] = harbor(n);
    b.xp = 3;
    const gunner = b.tanks[n - 1];
    gunner.x = 10;
    for (let i = 0; i < 3600 && !b.result; i++) {
      const input = [];
      input[gunner.id] = { dir: -1, fire: b.phase === "卸甲" };
      b.step(input);
    }
    assert.equal(t.hp, 0);
    assert.equal(b.result, "通行");
    assert.equal(b.count, 19);
    assert.equal(b.upgradePending, false);
  });
