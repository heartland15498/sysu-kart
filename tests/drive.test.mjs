import { writeFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, start, position } from './setup.mjs';
import { createRace } from '../src/race.js';
import { drivers } from '../src/config.js';
import { steering, brakeForce, riskScale, curvature } from '../src/sim/drive.js';
import { charge, fresh, storeDrift, driftStep } from '../src/sim/drift.js';
import { grant, evaluate, landing, boostState } from '../src/sim/boost.js';
import { simulationClock, timeline } from '../src/input.js';
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-7, x + ' ≠ ' + y);
test('GO 静止与完美起步边界', () => {
  for (const auto of [false, true])
    for (const at of [-133, -132, -1, 0, 1]) {
      const r = createRace(courses[0], 0, 'time', 1947, { auto });
      while (r.tick < 0) r.step({ gas: r.tick + 1 >= at });
      assert.equal(r.player.energy.left > 0, [-132, -1].includes(at));
      assert.equal(r.player.s, 0);
      assert.equal(r.player.speed, 0);
      r.step({ gas: true });
      assert.ok(r.player.s > 0);
    }
});
test('三车舵量换向、点刹、曲率', () => {
  for (const [i, n] of [26, 40, 32].entries()) {
    const p = start(0, i).player,
      v = p.driver;
    for (let j = 0; j < v.full; j++) steering(p, { steer: -1 });
    assert.equal(p.driverSteer, -1);
    for (let j = 1; j <= n; j++) assert.equal(steering(p, { steer: 1 }) === 1, j === n);
    for (const [speed, expected] of [
      [60, 0.116],
      [110, 0.084],
      [150, 0.064],
      [170.4, 0.058],
    ])
      near(curvature(v, speed / 3.6), expected * v.handling);
    p.drift.dir = 1;
    const press = () => brakeForce(p, { brake: true }, true),
      release = (n) => {
        while (n--) brakeForce(p, {}, true);
      };
    for (let j = 0; j < 18; j++) assert.equal(press(), v.tap);
    assert.equal(press(), v.brake);
    release(23);
    assert.equal(press(), v.brake);
    release(24);
    assert.equal(press(), v.tap);
  }
});
test('防撞预判、专业零补舵、限幅', () => {
  for (const n of [54, 30]) {
    assert.equal(riskScale(n + 1, n), 0);
    assert.equal(riskScale(n, n), 0);
    assert.ok(riskScale(n - 1, n) > 0);
  }
  for (const [assist, max] of [
    ['casual', 0.4],
    ['standard', 0.15],
    ['pro', 0],
  ]) {
    const r = start(0, 0, 'time', assist),
      p = r.player;
    position(r, p, r.course.station(297));
    for (let n = 0; n < 120; n++) {
      r.step({ gas: true, steer: -1, drift: true });
      assert.ok(Math.abs(p.assistSteer) <= max);
    }
    assert.ok(p.bodyYaw !== p.moveYaw);
    r.configure({ ...r.options, assist: 'pro' });
    assert.equal(p.assist, assist);
  }
});
test('紫漂四档角度、反打、储存与降档', () => {
  for (const [a, n] of [
    [12, 240],
    [16, 160],
    [20, 120],
    [24, 96],
    [30, 96],
  ]) {
    const d = fresh();
    for (let i = 1; i <= n; i++) {
      charge(d, true, a);
      assert.equal(d.level === 3, i === n);
    }
    for (let i = 1; i <= 169; i++) {
      storeDrift(d);
      assert.equal(d.level, i <= 72 ? 3 : i <= 120 ? 2 : i <= 168 ? 1 : 0);
    }
  }
  const d = fresh();
  for (const [n, deg] of [
    [48, 16],
    [12, 0],
    [48, 24],
    [24, 20],
  ])
    for (let i = 0; i < n; i++) {
      assert.ok(d.level < 3);
      if (deg) charge(d, true, deg);
      else storeDrift(d);
    }
  assert.equal(d.level, 3);
});
test('连续回弯第12步、12米平缓段及回中保角', () => {
  const p = start(0, 0, 'time', 'pro').player,
    d = p.drift;
  Object.assign(d, { dir: 1, invalid: 30, turn: true });
  p.speed = 32;
  p.slip = 20;
  p.finalSteer = 0.4;
  for (let i = 1; i <= 12; i++) {
    driftStep(p, { steer: 1 }, i, 0.04, 0.2);
    assert.equal(d.invalid, i === 12 ? 0 : 30);
  }
  for (let i = 1; i <= 12; i++) driftStep(p, { steer: 0 }, i, 0.04, 0.2);
  const a = p.slip,
    b = d.base;
  driftStep(p, { steer: 0 }, 13, 0.04, 0.2);
  assert.ok(p.slip < a);
  assert.equal(d.base, b);
  for (let i = 0; i < 12; i++) driftStep(p, { steer: 1 }, 15 + i, 0, 1);
  assert.ok(d.closed);
});
test('±30/31步、汽水夹入、三车组合与封顶', () => {
  for (const v of drivers.slice(0, 3))
    for (const delay of [0, 1, 6, 7, 11, 12, 24, 30, 31])
      for (const early of [true, false])
        for (const soda of [true, false]) {
          const p = { driver: v, power: boostState() };
          const add = (t, d) => grant(p, t, d ? 'drift' : 'green', d ? 3 : 0);
          add(0, early);
          if (soda) grant(p, Math.floor(delay / 2), 'sprint');
          add(delay, !early);
          const b = evaluate(p, delay);
          assert.equal(b.combo, delay <= 30);
          assert.equal(b.layers, (delay <= 30 ? 1 : 2) + Number(soda));
          if (delay <= 30) {
            near(b.peak, v.comboPeak - (early ? delay : 0));
            near(b.target * 3.6, v.combo);
            if (!soda) near(b.left, v.comboTime - (early ? delay : 0));
          }
          const before = b.peak;
          grant(p, delay, 'green');
          grant(p, delay, 'drift', 3);
          if (b.combo) near(evaluate(p, delay).peak, before);
          for (let n = 0; n < 6; n++) grant(p, delay, 'sprint');
          near(evaluate(p, delay).left, 480);
        }
});
test('D方案与独立草地有效期', () => {
  const p = start().player;
  grant(p, 0, 'sprint');
  grant(p, 12, 'green');
  grant(p, 12, 'drift', 1);
  near(evaluate(p, 12).left, 2.59 * 120);
  p.power = boostState();
  grant(p, 0, 'drift', 3);
  grant(p, 0, 'green');
  grant(p, 96, 'sprint');
  near(evaluate(p, 96).left, 360);
  near(evaluate(p, 96).peak, 36);
  near(evaluate(p, 132).target, 42.3 * 1.01);
  p.power = boostState();
  grant(p, 0, 'fish');
  grant(p, 10, 'bell');
  assert.equal(evaluate(p, 10).layers, 1);
  assert.equal(evaluate(p, 89).grass, 1);
  assert.equal(evaluate(p, 90).grass, 0.75);
  assert.equal(evaluate(p, 118).grass, 0.55);
  p.power = boostState();
  grant(p, 0, 'ramp', 0, 'n');
  landing(p, 108, 'n', 3);
  near(evaluate(p, 108).left, 198);
  assert.equal(evaluate(p, 108).grass, 0.95);
  for (const soda of [true, false])
    for (const n of [0, 1, 6, 7, 11, 12]) {
      p.power = boostState();
      const pair = (t) => {
        grant(p, t, 'green');
        grant(p, t, 'drift', 1);
      };
      if (soda) {
        grant(p, 0, 'sprint');
        pair(n);
      } else {
        pair(0);
        grant(p, n, 'sprint');
      }
      const simultaneous = soda ? 288 - n + 174 * 0.3 : 288 + (174 - n) * 0.3;
      near(evaluate(p, n).left, simultaneous - (soda ? (17.4 * Math.max(0, n - 6)) / 6 : 0));
    }
});
test('草坪西弯入弯、加速、冲线与分路，反打、松漂、暂停无误喷', () => {
  for (const take of [0, 1])
    for (const interrupted of [false, true]) {
      const r = start(0, 0, 'time', 'pro'),
        p = r.player;
      position(r, p, r.course.station(297), 0, 150 / 3.6);
      grant(p, 0, 'sprint');
      for (let i = 1; i <= 215; i++) {
        if (interrupted && i === 122) r.suspend();
        r.step({
          gas: true,
          drift: i < 157 && (!interrupted || i < 122),
          steer: i <= 121 ? -1 : i <= 134 ? 0 : i < 144 ? 1 : i < 157 ? 0 : take,
        });
        if (i === 121) assert.equal(p.drift.level, 3);
        if (i < 157) assert.equal(p.combos, 0);
      }
      assert.equal(p.combos, interrupted ? 0 : 1);
      assert.equal(p.splits.length, 1);
      assert.equal(p.seg, take ? 'A' : 'main');
    }
});
test('三档帧率重放真实按键，过弯、跳台、冲线一致', () => {
  const logs = [];
  for (const fps of [30, 60, 120]) {
    const r = createRace(courses[0], 0, 'time', 1947, { assist: 'casual', auto: true }),
      q = timeline(),
      clock = simulationClock();
    clock.reset(0);
    for (const [t, key, type] of [
      [2300, 'gas', 'down'],
      [11110, 'left', 'down'],
      [11113, 'drift', 'down'],
      [11780, 'left', 'up'],
      [11940, 'drift', 'up'],
      [28000, 'drift', 'down'],
      [28009, 'drift', 'up'],
    ])
      q.push(t, key, key, type);
    for (let i = 1; i <= 90 * fps && !r.ended; i++) clock.frame((i * 1000) / fps, (t) => r.step(q.read(t)));
    assert.ok(r.ended);
    logs.push([r.elapsed, r.player.splits, r.events.map((e) => [e.tick, e.kind])]);
  }
  assert.deepEqual(logs[0], logs[1]);
  assert.deepEqual(logs[1], logs[2]);
});

test('三帧率从时间戳重放西弯松漂配对和坡唇轻点', () => {
  const results = [];
  for (const fps of [30, 60, 120]) {
    const run = (r, events, seconds) => {
      const q = timeline(),
        clock = simulationClock();
      clock.reset(0);
      for (const [step, key, type] of events) q.push(((step - 0.4) * 1000) / 120, key, key, type);
      for (let i = 1; i <= fps * seconds; i++) clock.frame((i * 1000) / fps, (t) => r.step(q.read(t)));
      return r.events.map((e) => [e.tick, e.kind]);
    };
    const west = start(0, 0, 'time', 'pro');
    position(west, west.player, west.course.station(297), 0, 150 / 3.6);
    grant(west.player, 0, 'sprint');
    const a = run(
      west,
      [
        [1, 'gas'],
        [1, 'left'],
        [1, 'drift'],
        [122, 'left', 'up'],
        [135, 'right'],
        [144, 'right', 'up'],
        [157, 'drift', 'up'],
      ],
      2
    );
    assert.equal(west.player.combos, 1);
    assert.equal(west.player.splits.length, 1);
    const jump = start(0, 0, 'time', 'pro'),
      pad = jump.course.pads.find((b) => b.kind === 'ramp');
    position(jump, jump.player, pad.u + pad.length / 2 - 0.1, pad.d, 32, pad.seg);
    const b = run(
      jump,
      [
        [1, 'gas'],
        [1, 'drift'],
        [1.2, 'drift', 'up'],
      ],
      1
    );
    assert.equal(jump.player.lastGrade, 3);
    assert.equal(jump.player.tricks, 1);
    results.push([a, b, west.player.splits, jump.player.landed]);
  }
  assert.deepEqual(results[0], results[1]);
  assert.deepEqual(results[1], results[2]);
});

test('换向再入漂第11/12步与暂停切档不刷新已释放奖励', () => {
  const r = start(0, 0, 'cup', 'pro'),
    p = r.player;
  position(r, p, 307, 0, 31);
  for (let i = 0; i < 48; i++) r.step({ steer: -1, gas: true, drift: true });
  assert.equal(p.drift.level, 1);
  r.step({ steer: 1, gas: true });
  for (let i = 1; i <= 12; i++) {
    r.step({ steer: 1, gas: true, drift: i >= 11 });
    assert.equal(!!p.drift.dir, i === 12);
  }
  p.power = boostState();
  grant(p, r.tick, 'drift', 3);
  const before = evaluate(p, r.tick);
  Object.assign(p.drift, { dir: 1, level: 3, purple: 1 });
  p.shield = r.tick + 300;
  r.suspend();
  r.configure({ ...r.options, assist: 'casual' });
  assert.equal(p.shield, r.tick + 300);
  assert.equal(p.drift.level, 0);
  assert.equal(evaluate(p, r.tick).peak, before.peak);
  assert.equal(grant(p, r.tick, 'green').kind, 'green');
});

function straight(id, key, hold, assist = 'standard') {
  const r = start(1, id, 'time', assist),
    p = r.player,
    q = timeline();
  position(r, p, r.course.station(1460), 0, 30);
  const yaw = p.moveYaw,
    log = { id, key, hold, assist, touch: 0 };
  q.push(0, 'gas', 'gas');
  q.push(0, key, key);
  q.push(((hold + 0.5) * 1000) / 120, key, key, 'up');
  for (let i = 1; i <= 60; i++) {
    r.step(q.read((i * 1000) / 120));
    const bound = assist === 'pro' ? 0 : 0.35;
    assert.ok(Math.abs(p.assistSteer) <= bound);
    if (!p.axis) log.center ??= i;
    if (p.wall) log.touch++;
    if (i === 36) Object.assign(log, { d: Math.abs(p.d), yaw: p.moveYaw - yaw });
  }
  return { ...log, walls: p.walls };
}
test('岭南路跳台后的直道，三车左右按键与松手', () => {
  const data = [];
  for (const id of [0, 1, 2])
    for (const hold of [12, 18, 24])
      for (const key of ['left', 'right'])
        for (const assist of ['standard', 'pro']) data.push(straight(id, key, hold, assist));
  // Unrounded v0.3.0, left then right for each press.
  const baseline = [
    0.8400883117397442, 0.8400879308357466, 1.6031168679849939, 1.6031167560527042, 1.9668594937220836,
    1.966859400557886, 0.42777185448039934, 0.4277711124685055, 0.8857317246574156, 0.8857310986253759,
    1.2754447749718671, 1.2754443503291797, 0.5578754186456417, 0.5578748738622901, 1.1596824103263024,
    1.1596820661748402, 1.5320760378429428, 1.5320759202464798,
  ];
  const rows = data.filter((e) => e.assist === 'standard');
  for (const [i, e] of rows.entries()) {
    assert.ok(e.d <= baseline[i] * (e.hold === 24 ? 0.85 : 0.75));
    assert.ok(Math.abs(rows[i ^ 1].d - e.d) <= 0.02);
    assert.equal(e.walls + e.touch, 0);
    const v = drivers[e.id];
    assert.equal(e.center, e.hold + Math.ceil((e.hold * v.keyCenter) / v.keyFull));
  }
  if (process.env.STEERING_LOG) writeFileSync(process.env.STEERING_LOG, JSON.stringify(data, null, 2));
});

test('方向键打满换向与暂停余舵，连续输入、空中和接管保持原曲线', () => {
  for (const [id, n] of [34, 44, 39].entries()) {
    const r = start(1, id, 'time', 'pro'),
      p = r.player;
    const v = p.driver;
    for (let i = 1; i <= v.keyFull; i++)
      assert.equal(steering(p, { steer: -1, steerSource: 'key' }) === -1, i === v.keyFull);
    for (let i = 1; i <= n; i++) {
      const x = steering(p, { steer: 1, steerSource: 'key' });
      assert.equal(x === 0, i === v.keyCenter);
      assert.equal(x === 1, i === n);
    }
    r.suspend();
    for (let i = 1; i <= v.keyCenter; i++) {
      r.step(timeline().read(i));
      assert.equal(p.axis === 0, i === v.keyCenter);
    }
    for (const extra of [{ air: {} }, { bus: 500 }, { human: false }, {}]) {
      const car = { ...p, ...extra };
      const k = { steer: 1, steerSource: Object.keys(extra).length ? 'key' : 'stick' };
      for (let i = 1; i <= v.full; i++) assert.equal(steering(car, k) === 1, i === v.full);
    }
  }
});
test('西弯真实方向键，三档帧率逐步核对原始输入、紫漂、反打、组合与分流', () => {
  for (const take of [false, true]) {
    const logs = [];
    for (const fps of [30, 60, 120]) {
      const q = timeline(),
        clock = simulationClock(),
        r = start(0, 0, 'time', 'pro'),
        p = r.player;
      position(r, p, r.course.station(297), 0, 150 / 3.6);
      grant(p, 0, 'sprint');
      clock.reset(0);
      const log = [];
      logs.push(log);
      for (const [step, action, type] of [
        [1, 'gas'],
        [1, 'left'],
        [1, 'drift'],
        [122, 'left', 'up'],
        [135, 'right'],
        [144, 'right', 'up'],
        [157, 'drift', 'up'],
        ...(take
          ? [
              [157, 'right'],
              [179, 'right', 'up'],
              [179, 'left'],
              [203, 'left', 'up'],
            ]
          : []),
      ])
        q.push(((step - 0.5) * 1000) / 120, action, action, type);
      for (let i = 1; i <= 2 * fps; i++)
        clock.frame((i * 1000) / fps, (t) => {
          if (r.tick >= 215) return;
          r.step(q.read(t));
          log.push([p.rawSteer, p.axis, p.released, p.seg, p.combos]);
          if (r.tick === 121) assert.equal(p.drift.level, 3);
          assert.equal(p.released === 3, r.tick === 157);
          assert.ok(!p.wall && !p.walls, 'wall ' + r.tick);
        });
      assert.equal(p.seg, take ? 'A' : 'main');
      assert.equal(p.combos, 1);
      assert.equal(p.splits.length, 1);
      if (fps === 120)
        console.log(
          'west',
          p.seg,
          'entry',
          log.findIndex((x) => x[3] === 'A') + 1,
          'combo',
          p.combos,
          'walls',
          p.walls,
          'd',
          p.d
        );
    }
    assert.deepEqual(logs[0], logs[1]);
    assert.deepEqual(logs[1], logs[2]);
  }
});

test('三车高速汽水直线，左右连续切换无擦边，回中不残舵', () => {
  for (let id = 0; id < 3; id++) {
    const r = start(1, id, 'time', 'standard'),
      p = r.player,
      q = timeline();
    position(r, p, r.course.station(1460), 0, 150 / 3.6);
    grant(p, 0, 'sprint');
    q.push(0, 'w', 'gas');
    for (const [i, key] of ['right', 'left', 'left', 'right'].entries()) {
      q.push((i * 20 * 1000) / 120 + 0.1, key, key);
      q.push(((i * 20 + 12) * 1000) / 120 + 0.1, key, key, 'up');
    }
    let max = 0;
    for (let t = 1; t <= 112; t++) {
      r.step(q.read((t * 1000) / 120));
      max = Math.max(max, Math.abs(p.d));
      assert.ok(!p.wall && !p.walls && p.speed >= 150 / 3.6);
    }
    assert.equal(p.axis, 0);
    assert.ok(max < 0.4);
    console.log('sprint', id, 'max abs d', max, 'exit', p.speed * 3.6);
  }
});
