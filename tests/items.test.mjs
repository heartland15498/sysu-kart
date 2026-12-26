import test from 'node:test';
import assert from 'node:assert/strict';
import { start, position, courses } from './setup.mjs';
import { items } from '../src/config.js';
import { commit, plan, pickup, tier, draw, strike, busEligible, busStep } from '../src/sim/items.js';
import { resolve, warnings } from '../src/sim/projectiles.js';
import { grant, evaluate } from '../src/sim/boost.js';
import { draft } from '../src/sim/contact.js';
import { resetCar } from '../src/sim/recovery.js';
import { ai, difficulties } from '../src/sim/ai.js';
function scene(i = 0) {
  const r = start(i, 0, 'cup', 'pro');
  r.grid.forEach((p, j) => {
    position(r, p, 810 + j * 34, 0, 0);
    p.old = { ...p };
    p.gap = j * 150;
    p.startRank = p.rank;
  });
  r.tick = 1000;
  return r;
}
const give = (p, kind) => {
  const item = { kind, id: kind + p.slots.length, count: kind === 'fish' ? 3 : 1 };
  p.slots.push(item);
  return item;
};
const use = (r, p, kind) => commit(r, p, { kind, item: give(p, kind), u: 0 });
test('五档、排除、末排、首排与种子', () => {
  assert.deepEqual(
    [39.9, 40, 119.9, 120].map((d) => tier(6, d)),
    [2, 3, 3, 4]
  );
  for (let i = 0; i < 5; i++)
    assert.equal(
      Object.values(items).reduce((s, a) => s + a.weights[i], 0),
      100
    );
  for (let i = 0; i < 2; i++) {
    const r = scene(i),
      p = r.player,
      last = r.course.boxes.at(-1);
    p.startRank = 6;
    p.gap = 120;
    const results = new Set(),
      first = new Set();
    for (let n = 0; n < 1000; n++) {
      r.seed = n;
      results.add(draw(r, p, last, 0));
      first.add(draw(r, p, r.course.boxes[0], 0));
      assert.notEqual(draw(r, p, last, r.laps - 1), 'bus');
      assert.equal(draw(r, p, last, 0), draw(r, p, last, 0));
    }
    assert.equal(results.size, 9);
    assert.deepEqual(first, new Set(['sprint', 'hop', 'shield']));
    give(p, 'sprint');
    p.shield = 1200;
    for (let n = 0; n < 10; n++) {
      r.seed = n;
      assert.equal(draw(r, p, r.course.boxes[0], 0), 'hop');
    }
  }
});
test('六车各取一件，满格与逆行不补领，先用再拿', () => {
  const r = scene();
  const [first, west, hall] = r.course.boxes;
  for (const p of r.grid) {
    position(r, p, first.u + 0.1, 0);
    pickup(r, p, { s: first.u - 1 });
    assert.equal(p.slots.length, 1);
    pickup(r, p, { s: first.u - 1 });
    assert.equal(p.slots.length, 1);
    give(p, 'fish');
    position(r, p, west.u + 0.1);
    pickup(r, p, { s: west.u - 1 });
    p.slots.shift();
    pickup(r, p, { s: west.u - 1 });
    assert.equal(p.slots.length, 1);
  }
  const p = r.player;
  p.slots = [];
  give(p, 'shield');
  give(p, 'book');
  position(r, p, hall.u - 0.05);
  r.step({ use: true });
  assert.equal(p.slots.length, 2);
  assert.equal(p.slots[0].kind, 'book');
  assert.ok(p.shield > r.tick);
});
test('冷却、按住不连发、舍弃77/78与手动抢占', () => {
  const r = scene(),
    p = r.player;
  give(p, 'fish');
  give(p, 'shield');
  r.step({ use: true });
  for (let i = 1; i <= 71; i++) r.step({ use: i < 70 });
  assert.equal(p.slots[0].count, 2);
  r.step({ use: true });
  assert.equal(p.slots[0].count, 1);
  for (let i = 0; i < 71; i++) r.step({});
  for (let i = 0; i < 77; i++) r.step({ discard: true });
  assert.equal(p.slots.length, 2);
  r.step({ discard: true });
  assert.equal(p.slots.length, 1);
  for (let i = 0; i < 29; i++) r.step({ discard: true });
  r.step({ discard: true, use: true });
  assert.ok(p.shield > r.tick);
  assert.equal(p.stats.dropped, 1);
});
test('受击优先级、花盾与保护、响铃只清旧加速、打滑清特技', () => {
  const r = scene(),
    [a, b] = r.grid;
  a.speed = 30;
  a.drift.dir = -1;
  a.drift.level = 3;
  a.air = { v: 6, trick: 995 };
  grant(a, r.tick, 'green');
  const hit = (kind) => ({ kind, owner: b, u: 0.5 });
  use(r, a, 'shield');
  strike(r, a, [hit('plane')]);
  assert.equal(a.immune, 1180);
  assert.equal(a.drift.level, 3);
  assert.ok(a.power.end);
  use(r, a, 'shield');
  strike(r, a, [hit('plane')]);
  assert.ok(a.shield);
  r.tick = 1180;
  a.shield = 0;
  strike(r, a, [hit('bell')]);
  assert.equal(a.power.end, 0);
  assert.equal(a.air.trick, 995);
  assert.equal(a.drift.level, 3);
  assert.equal(grant(a, r.tick, 'drift', 3).kind, 'drift');
  r.tick += 144;
  strike(r, a, [hit('banana'), hit('book'), hit('plane')]);
  assert.equal(a.hit, r.tick + 42);
  assert.equal(a.drift.level, 0);
  assert.ok(a.air.cancel);
  assert.equal(a.air.v, 6);
  assert.ok(Math.abs(a.speed - 30 * 0.92 * 0.7) < 1e-8);
});
test('同时响铃、花盾、同刻冲线、顺序不影响结果', () => {
  for (const swap of [0, 1])
    for (const second of ['bell', 'shield']) {
      const r = scene(),
        [a, b] = r.grid;
      position(r, b, 816);
      const plans = new Map([
        [a, { kind: 'bell', item: give(a, 'bell'), u: 0.25 }],
        [b, { kind: second, item: give(b, second), u: 0.25 }],
      ]);
      resolve(r, swap ? [b, a] : [a, b], plans);
      assert.equal(a.stats.used, 1);
      assert.equal(b.stats.used, 1);
      assert.equal(b.stats.blocked, second === 'shield' ? 1 : 0);
      assert.equal(a.immune > r.tick, second === 'bell');
    }
  const r = scene(),
    [a, b] = r.grid;
  position(r, b, 818);
  b.finishU = 0.5;
  resolve(r, [a, b], new Map([[a, { kind: 'bell', item: give(a, 'bell'), u: 0.5 }]]));
  assert.equal(b.immune, 0);
});
test('香蕉41/42、飞机展开与66步预警、课本反弹、花盾后开不追溯', () => {
  for (const age of [41, 42]) {
    const r = scene(),
      [a, b] = r.grid;
    use(r, a, 'banana');
    const o = r.objects[0];
    r.tick += age;
    position(r, b, o.u + 0.1);
    b.old = { ...b, u: o.u - 0.1 };
    resolve(r, [a, b], new Map([[b, { kind: 'shield', item: give(b, 'shield'), u: 0.8 }]]));
    assert.equal(b.hit > r.tick, age === 42);
  }
  for (const dodge of [false, true]) {
    const r = scene(),
      [a, b] = r.grid;
    position(r, b, 820, 0, 0);
    b.old = { ...b };
    use(r, a, 'plane');
    let locked = false;
    for (let i = 1; i < 110 && r.objects.length; i++) {
      r.tick++;
      resolve(r, [a, b], new Map());
      warnings(r);
      if (b.warning?.locked) {
        locked = true;
        if (dodge) b.d = 1.3;
      }
      b.old = { ...b };
      if (i < 66) assert.equal(b.hit, 0);
    }
    assert.ok(locked);
    assert.equal(!!b.hit, !dodge);
    assert.equal(r.objects.length, 0);
  }
  const r = scene(),
    p = r.player;
  p.bodyYaw -= 0.8;
  use(r, p, 'book');
  let bounced = false;
  for (let j = 0; j < 65; j++) {
    r.tick++;
    resolve(r, [p], new Map());
    bounced ||= !!r.objects[0]?.bounced;
  }
  assert.ok(bounced);
  assert.equal(r.objects.length, 0);
  assert.equal(p.hit, 0);
});
test('拦截、落层隔离、巴士可达距离、交还控制', () => {
  const r = scene(1),
    [a, b] = r.grid;
  position(r, b, 820);
  use(r, a, 'plane');
  resolve(r, [a, b], new Map([[b, { item: give(b, 'bell'), kind: 'bell', u: 0 }]]));
  assert.equal(r.objects.length, 0);
  assert.equal(b.stats.intercepts, 1);
  position(r, a, 74, 0, 20, 'lake');
  position(r, b, 75, 0, 20, 'lower');
  assert.equal(r.course.gap(a, b), Infinity);
  a.rank = 6;
  assert.ok(busEligible(r, a));
  use(r, a, 'bus');
  assert.ok(a.bus);
  busStep(r, a, {});
  assert.ok(a.bus);
  draft(r, b, [a, b]);
  assert.equal(b.draft, 0);
  busStep(r, a, { brake: true });
  assert.equal(a.bus, 0);
  assert.equal(a.assist, 'pro');
  a.rank = 3;
  give(a, 'bus');
  a.cool = 0;
  assert.equal(plan(r, a, { edges: [{ action: 'use', type: 'down' }] }).kind, 'sprint');
});
test('弹跳高度、自动道具只用前格、救援清除追踪', () => {
  const r = scene(),
    [a, b] = r.grid;
  r.options.autoItems = true;
  give(a, 'hop');
  give(a, 'shield');
  a.warning = { first: true };
  assert.equal(plan(r, a, { edges: [] }), undefined);
  r.step({ use: true });
  for (let n = 0; n < 33; n++) r.step({});
  assert.ok(Math.abs(a.y - 0.95) < 1e-6);
  assert.equal(a.tricks, 0);
  a.warning = { first: true };
  assert.equal(plan(r, a, { edges: [] }).kind, 'shield');
  a.slots = [];
  give(a, 'fish');
  assert.equal(plan(r, a, { gas: true, edges: [] }), undefined);
  a.slots = [];
  give(a, 'sprint');
  assert.equal(plan(r, a, { gas: true, edges: [] }), undefined);
  r.objects = [{ target: a, owner: b }, { owner: a }];
  resetCar(r, a, '落水');
  assert.equal(r.objects.length, 1);
  assert.equal(a.slots[0].kind, 'sprint');
});
test('电脑最短反应与玩家切档独立', () => {
  for (const difficulty of Object.keys(difficulties)) {
    const r = scene(),
      p = r.grid[1],
      n = difficulties[difficulty][2];
    r.options.difficulty = difficulty;
    p.slots = [];
    give(p, 'shield');
    p.warning = { seen: r.tick, eta: 0.15 };
    r.configure({ ...r.options, assist: 'casual' });
    assert.equal(p.assist, 'pro');
    r.tick += n - 1;
    assert.ok(!ai(r, p).use);
    r.tick++;
    assert.ok(ai(r, p).use);
  }
});

test('纸飞机定线前随目标进 A，定线后保持主路，失手不补加速', () => {
  for (const locked of [true, false]) {
    const r = scene(),
      [a, b] = r.grid;
    position(r, a, locked ? 348 : 320, 0, 0);
    position(r, b, 365, 0, 0);
    use(r, a, 'plane');
    const plane = r.objects[0];
    for (let n = 0; n < 36; n++) {
      r.tick++;
      resolve(r, [a, b], new Map());
    }
    assert.equal(!!plane.locked, locked);
    position(r, b, 3, 0, 0, 'A');
    for (let n = 0; n < 300 && r.objects.length; n++) {
      r.tick++;
      resolve(r, [a, b], new Map());
    }
    assert.equal(!!b.hit, !locked);
    assert.equal(r.objects.length, 0);
    assert.equal(a.power.end, 0);
  }
});
test('飞跃中按下层通道交互，着陆以后隔层', () => {
  const r = scene(1),
    [a, b] = r.grid;
  position(r, a, 64, 0, 30, 'lower');
  position(r, b, 65, 0, 30, 'lake');
  b.old.air = b.air = { kind: 'lake', start: r.tick - 60, v: 8, y: 1.5, g: 18 };
  assert.equal(r.course.gap(a, b), 1);
  resolve(r, [a, b], new Map([[a, { kind: 'bell', item: give(a, 'bell'), u: 0 }]]));
  assert.ok(b.immune > r.tick);
  b.air = null;
  assert.equal(r.course.gap(a, b), Infinity);
});

test('空中补汽水、铃声、飞机与挡击不重置垂直运动，落地仅一次', () => {
  for (const kind of ['sprint', 'bell', 'plane', 'shield']) {
    const r = scene(1),
      [a, b] = r.grid;
    for (const q of r.grid.slice(1)) q.finish = 1;
    position(r, a, r.course.lip - 0.1, 0, 150 / 3.6, 'lake');
    r.step({ gas: true });
    r.step({ gas: true, drift: true });
    const launch = { ...a.air };
    assert.equal(launch.kind, 'lake');
    if (kind === 'sprint') use(r, a, 'sprint');
    else {
      if (kind === 'shield') use(r, a, 'shield');
      strike(r, a, [{ kind: kind === 'shield' ? 'plane' : kind, owner: b, u: 0.7 }]);
    }
    for (const key of ['start', 'v', 'g', 'y']) assert.equal(a.air[key], launch[key]);
    assert.equal(!!a.air.cancel, kind === 'plane');
    for (let n = 0; n < 158; n++) r.step({ gas: true });
    assert.equal(a.tricks, kind === 'plane' ? 0 : 1);
    assert.equal(a.stats.blocked, kind === 'shield' ? 1 : 0);
    assert.ok(!a.air && !a.rescue);
  }
});
test('东湖弯道箱排落水救援后可选主路，库存和已用设施保留', () => {
  const r = scene(1),
    [p] = r.grid;
  for (const q of r.grid.slice(1)) q.finish = 1;
  position(r, p, r.course.boxes.find((q) => q.id === 'lake').u - 0.1);
  r.step({ gas: true });
  assert.equal(p.slots.length, 1);
  const prior = structuredClone(p.slots);
  const rescue = r.course.segments.lake.start - 4;
  position(r, p, rescue - 0.05);
  r.step({ gas: true });
  position(r, p, r.course.lip - 0.01, 0, 30, 'lake');
  p.moveYaw += 0.3;
  for (let i = 0; i < 145 && !p.rescue; i++) r.step({ gas: true, drift: !!p.air });
  assert.equal(p.rescue, 144);
  assert.equal(p.s, rescue);
  assert.deepEqual(p.slots, prior);
  assert.ok(p.used.has('0:timber'));
  for (let n = 0; n < 360; n++) r.step({ gas: true });
  assert.equal(p.seg, 'main');
  assert.ok(p.s > r.course.segments.bamboo.start);
  assert.deepEqual(p.slots, prior);
  assert.equal(p.stats.picked, 1);
});
