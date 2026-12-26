import { guideDistance, guidePoint, updateGuide } from '../src/junctions.js';
import { timeline } from '../src/input.js';
import { recovery } from '../src/sim/recovery.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, start, position } from './setup.mjs';
import { advance, place, rank, select } from '../src/sim/progress.js';
import { grade, catchDeck, prediction } from '../src/sim/flight.js';
import { contacts, shove, loss, wall, sidePush, draft, overlap } from '../src/sim/contact.js';
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) < tol, a + ' vs ' + b);
test('新弯道按实际弧长计时，起终点首尾相接，长直段包含跳台或分路', () => {
  for (const c of courses) {
    near(c.station(0), 0);
    near(c.station(c.surveyLength), c.length);
    let previous = -1;
    for (let s = 0; s < c.surveyLength; s += 0.5) {
      const mapped = c.station(s);
      assert.ok(mapped > previous);
      previous = mapped;
    }
    const lengths = [];
    let straight = 0;
    for (let m = 0; m < c.length; m++) {
      const a = c.sample(m);
      const b = c.sample(m + 1);
      near(Math.hypot(a.x - b.x, a.z - b.z), 1, 0.004);
      if (Math.abs(c.curve(m, 5)) < 0.004) straight++;
      else if (straight) {
        lengths.push({ begin: m - straight, end: m });
        straight = 0;
      }
    }
    if (straight) lengths[0].begin -= straight;
    let total = 0;
    for (const { begin, end } of lengths) {
      total += end - begin;
      assert.ok(end - begin <= (c.index ? 115 : 165));
      if (end - begin > 95) {
        assert.ok(
          [...c.pads, ...c.forks].some((v) => {
            const u = v.start ?? v.u;
            return (v.kind === 'ramp' || v.start != null) && u > begin && u < end;
          })
        );
      }
    }
    assert.ok(total / c.length < 0.4);
  }
});
test('里程、点位、最小半径、东湖毛宽与岭南路落地净距', () => {
  const [s, c] = courses;
  near(s.surveyLength, 1237, 0.01);
  near(c.surveyLength, 2337, 0.01);
  near(s.length, 1253.965, 0.01);
  near(c.length, 2369.06, 0.01);
  near(c.shift, 10.958486);
  for (const [i, t] of courses.entries()) {
    assert.deepEqual(
      t.pads.filter((b) => b.seg === 'main').map((b) => b.u),
      (i
        ? [90, 354, 658, 897, 1156, 1453, 1636 + t.shift, 1912 + t.shift, 2211 + t.shift]
        : [90, 354, 565, 866, 1115]
      ).map(t.station)
    );
    assert.deepEqual(
      t.boxes.map((b) => b.u),
      (i
        ? [52, 274, 539, 828, 982, 1324, 1588 + t.shift, 1834 + t.shift, 2152 + t.shift]
        : [52, 274, 533, 780, 1148]
      ).map(t.station)
    );
    assert.deepEqual(
      t.splits,
      (i ? [365, 735, 1050, 1360, 1700 + t.shift, 2010 + t.shift] : [365, 610, 935]).map(t.station)
    );
    near(t.progress('A', t.segments.A.length / 2), t.station(408));
    for (const f of t.forks) near(t.progress(f.id, f.length), f.end);
  }
  assert.equal(s.surface('B', 17.999).grip, 0.85);
  assert.equal(s.surface('B', 18).grip, 0.97);
  assert.ok(!c.segments.B);
  for (let i = c.station(1455.5); i <= c.station(1505.5); i += 0.2) near(c.curve(i, 1), 0, 0.00001);
  let min = Infinity;
  for (let u = c.lip; u <= c.anchor + 0.001; u += 0.25) {
    const a = c.surface('lower', u);
    for (let i = c.station(1060); i < c.station(1220); i += 0.25) {
      const b = c.surface('main', i);
      min = Math.min(min, Math.hypot(a.x - b.x, a.z - b.z) - b.half - 5);
    }
    near(c.progress('lake', u), c.progress('lower', u));
  }
  console.log('浮筒与主路净距', min);
  assert.ok(min > 1);
  for (let u = 1; u < 8; u += 0.1) assert.ok(Math.abs(c.curveOnPath({ seg: 'lake', u }, 0.5)) < 1 / 14);
});
test('过口、退出重选、分路隔离、合流与同分稳定', () => {
  for (const c of courses)
    for (const f of c.forks) {
      const p = { paths: new Map() },
        d = f.side * 2;
      place(c, p, 'main', f.start - 0.1, d, 20);
      advance(c, p, 0.2);
      assert.equal(p.seg, f.id);
      const b = { seg: 'main', u: f.start + 1 };
      assert.equal(c.gap(p, b), Infinity);
      p.moveYaw = p.surface.yaw;
      advance(c, p, -0.3);
      assert.equal(p.seg, 'main');
      p.d = 0;
      advance(c, p, 0.45);
      assert.equal(p.seg, 'main');
      place(c, p, f.id, f.length - 0.1);
      advance(c, p, 0.2);
      assert.equal(p.seg, 'main');
      near(p.s, f.end + 0.1);
    }
  const a = { s: 408, rank: 2 },
    b = { s: 408, rank: 1 };
  rank([a, b]);
  assert.equal(b.rank, 1);
});
test('四处跳台 × 三档 × 中央和压边，真实落地只兑现一次', () => {
  for (const c of courses)
    for (const b of c.pads.filter((b) => b.kind === 'ramp'))
      for (const assist of ['standard', 'casual', 'pro'])
        for (const side of [0, 0.36]) {
          const r = start(c.index, 0, 'time', assist),
            p = r.player;
          position(r, p, b.u - b.length / 2 - 0.1, b.d + b.width * side, 32, b.seg);
          let peak = 0;
          for (let i = 0; i < 220 && !p.tricks; i++) {
            r.step({ gas: true, drift: !!p.air });
            peak = Math.max(peak, p.y);
            if (p.air) assert.equal(p.assistSteer, 0);
          }
          assert.equal(p.tricks, 1, b.id + assist + side);
          assert.equal(p.lastGrade, side ? 2 : 3, b.id + assist + side);
          assert.ok(!p.air && p.energy.left <= 480);
          if (b.seg === 'main') assert.ok(peak > 0.85 && peak < 1.9);
          for (let i = 0; i < 15; i++) r.step({ gas: true });
          assert.equal(p.tricks, 1);
        }
});
test('特技窗口与承接面含边界', () => {
  for (const sign of [-1, 1]) {
    for (const [n, g] of [
      [7, 3],
      [8, 2],
      [18, 2],
      [19, sign > 0 ? 1 : 0],
    ])
      assert.equal(grade(n * sign, true, 12), g);
    for (const f of [37, 45]) for (const d of [0, 2.15]) assert.equal(catchDeck(true, f, sign * d), 'lake');
    for (const f of [36.999, 45.001]) assert.equal(catchDeck(true, f, 0), null);
    assert.equal(catchDeck(true, 40, sign * 2.151), null);
    for (const [x, l] of [
      [3.5, 'lower'],
      [3.501, 'float'],
      [5, 'float'],
      [5.001, null],
    ])
      assert.equal(catchDeck(false, 42, x * sign), l);
  }
  assert.equal(grade(19, true, 11), 0);
});
test('三车五种初速、芝麻峰值与空中刹车', () => {
  const c = courses[1];
  for (const driver of [0, 1, 2])
    for (const v of [90, 120, 147, 148, 150, ...(driver === 1 ? [170.4] : [])])
      for (const brake of [false, true]) {
        const r = start(1, driver, 'time', 'pro'),
          p = r.player;
        position(r, p, c.lip - 0.01, 0, v / 3.6, 'lake');
        for (let i = 0; i < 160 && !p.tricks; i++)
          r.step({ gas: true, drift: !!p.air, brake: !!p.air && brake });
        assert.equal(p.tricks, 1);
        if (v <= 120) assert.equal(p.seg, 'lower');
        if (v >= 150 && !brake) assert.equal(p.seg, 'lake');
        if (v === 148 && brake) assert.equal(p.seg, 'lower');
      }
});
test('实际触水才救援，重过木坡无奖励、岸上无特技', () => {
  for (const sign of [-1, 1]) {
    const r = start(1, 0, 'time', 'pro'),
      p = r.player,
      c = r.course;
    position(r, p, c.lip - 0.01, 0, 30, 'lake');
    const rescue = c.segments.lake.start - 4;
    p.safe.push({ ...c.sample(rescue), seg: 'main', s: rescue, u: rescue, round: 0 });
    p.moveYaw -= sign * 0.3;
    for (let i = 0; i < 145 && !p.rescue && p.landed < 0; i++) r.step({ gas: true, drift: !!p.air });
    assert.equal(p.tricks, 0);
    if (sign < 0) {
      assert.equal(p.rescue, 144);
      assert.equal(p.s, rescue);
      assert.ok(r.practice);
      for (let i = 0; i < 144; i++) r.step({ gas: true });
      assert.equal(p.rescue, 0);
      assert.equal(p.speed, 0);
    } else assert.equal(p.rescue, 0);
    position(r, p, c.lip - 0.01, 0, 30, 'lake');
    r.step({ gas: true });
    assert.equal(p.seg, 'lower');
    assert.ok(!p.air);
  }
});
test('紧凑车身的并排、追尾和垂直交会距离', () => {
  const a = { x: 0, z: 0, bodyYaw: 0 };
  assert.ok(overlap(a, { ...a, x: 0.599 }));
  assert.ok(!overlap(a, { ...a, x: 0.601 }));
  assert.ok(overlap(a, { ...a, z: 0.689 }));
  assert.ok(!overlap(a, { ...a, z: 0.691 }));
  assert.ok(!overlap(a, { ...a, z: 1.8 }));
  assert.ok(overlap(a, { ...a, x: 0.644, bodyYaw: Math.PI / 2 }));
  assert.ok(!overlap(a, { ...a, x: 0.646, bodyYaw: Math.PI / 2 }));
  const r = start(0, 0, 'cup');
  const [back, front] = r.grid;
  position(r, back, 810, 0, 140 / 3.6);
  position(r, front, 810.9, 0, 120 / 3.6);
  contacts(r, [back, front]);
  near(back.speed * 3.6, 140);
  near(front.speed * 3.6, 120);
});
test('碰撞、72步共用额度、尾流、推墙差额与高度', () => {
  const r = start(0, 0, 'cup'),
    [a, b] = r.grid;
  for (const h of [0.8, 0.8001]) {
    position(r, a, 810, 0, 140 / 3.6);
    position(r, b, 810.66, 0, 120 / 3.6);
    b.old.y = b.y = h;
    r.pairs = {};
    contacts(r, [a, b]);
    near(a.speed * 3.6, h === 0.8 ? 124 : 140);
  }
  near(sidePush(4, 0.94, 1.06) / 1.2, 0.271, 0.001);
  near(sidePush(4, 1.06 * 1.2, 0.94) / 1.2, 0.192);
  shove(a, 1, 0.32);
  shove(a, 72, -0.5);
  near(
    a.budget.reduce((s, x) => s + x.amount, 0),
    0.54
  );
  shove(a, 73, 0.4);
  near(
    a.budget.reduce((s, x) => s + x.amount, 0),
    0.54
  );
  position(r, a, 820, 3.35, 30 * 0.92);
  shove(a, 150, 0.32, 30, 0.08);
  r.tick = 151;
  a.moveYaw -= Math.asin(6 / a.speed);
  wall(r, a);
  near(a.speed, 30 * 0.85);
  for (const [v, k] of [
    [0, 0],
    [2, 0.03],
    [6, 0.15],
    [10, 0.3],
  ])
    near(loss(v), k);
  position(r, a, 820, 0);
  position(r, b, 828, 0);
  for (let j = 0; j < 120; j++) draft(r, a, [a, b]);
  assert.ok(a.power.end > r.tick);
  position(r, a, 22, 0, 30, 'A');
  position(r, b, 411, 0);
  a.draft = 94;
  draft(r, a, [a, b]);
  assert.equal(a.draft, 0);
});
test('复位不前移、逆行警告、保留库存与点位', () => {
  const r = start(0, 0, 'time', 'pro'),
    p = r.player;
  position(r, p, 820);
  p.used.add('0:west');
  p.rows.add('0:west');
  for (let n = 0; n < 77; n++) r.step({ gas: true, reset: n >= 6 });
  assert.ok(!r.practice);
  const s = p.s;
  r.step({ gas: true, reset: true });
  assert.ok(p.s <= s && r.practice && p.rows.size && p.used.size);
  position(r, p, 823);
  p.moveYaw += Math.PI;
  for (let n = 0; n < 120; n++) r.step({ gas: true });
  assert.equal(p.wrong, 120);
  for (let n = 0; n < 240; n++) r.step({ gas: true });
  assert.equal(p.speed, 0);
});

test('回主路时不补领已绕过的设施、跳台或箱排', () => {
  for (const [i, c] of courses.entries())
    for (const seg of Object.keys(c.segments).filter((x) => x !== 'main')) {
      const r = start(i, 0, 'cup', 'pro'),
        p = r.player;
      position(r, p, c.segments[seg].length - 0.05, 0, 30, seg);
      r.step({ gas: true });
      assert.equal(p.seg, 'main', seg);
      assert.equal(p.used.size, 0, seg);
      assert.equal(p.rows.size, 0, seg);
      assert.ok(!p.air);
    }
});

test('两侧路沿正逆向擦碰，轻擦沿切线滑行，重碰限制回弹角且保留原扣速', () => {
  for (const side of [-1, 1])
    for (const reverse of [false, true])
      for (const [normal, rebound] of [
        [1.5, 0],
        [2.1, 0.00035],
        [6, 0.014],
        [15, 0.028],
      ]) {
        const r = start(1, 0, 'time', 'pro'),
          p = r.player;
        position(r, p, r.course.station(1461), side * 3.31, 30);
        const tangent = p.surface.yaw + (reverse ? Math.PI : 0);
        const inward = reverse ? -side : side;
        p.moveYaw = p.bodyYaw = tangent - inward * Math.asin(normal / p.speed);
        wall(r, p);
        assert.ok(p.wall && p.walls === 1);
        near(p.moveYaw, tangent + inward * rebound);
        near(p.bodyYaw, p.moveYaw);
        near(p.speed, 30 * (1 - loss(normal)));
      }
});

test('标准辅助碰边后只轻推离开路沿，余舵消退后可继续直行', () => {
  for (const side of [-1, 1]) {
    const r = start(1, 0, 'time', 'standard'),
      p = r.player;
    position(r, p, r.course.station(1461), side * 3.21, 30);
    p.bodyYaw = p.moveYaw = p.surface.yaw - (side * Math.PI) / 15;
    const straight = { gas: true, steer: 0, steerSource: 'key' };
    r.step(straight);
    assert.ok(p.wall);
    const contact = p.d;
    for (let i = 0; i < 36; i++) r.step(straight);
    const travel = side * (contact - p.d);
    assert.ok(travel > 0.13 && travel < 0.225, '碰后 0.3 秒横移 ' + travel);
    assert.ok(!p.wall && !p.assistSteer && p.walls === 1);
  }
});

test('平行擦边不扣速，顶墙后退让，夹困从安全点恢复', () => {
  const r = start(0, 0, 'time', 'pro'),
    p = r.player;
  position(r, p, 820, 3.299, 30);
  wall(r, p);
  assert.ok(!p.wall);
  assert.equal(p.speed, 30);
  p.d = 3.31;
  p.speed = 0;
  p.ds = 0;
  for (let i = 1; i <= 180; i++) {
    r.tick = i;
    wall(r, p);
    recovery(r, p, { gas: true });
    if (i === 42) near(p.d, 3.0);
    if (i === 96) assert.equal(p.unpin, 156);
    if (i < 180) assert.ok(!r.practice);
  }
  assert.equal(r.practice, '夹困');
  assert.ok(p.s <= 820);
});

test('两环全部入口，门槛内外 5 cm 及精确压线按朝向选择', () => {
  for (const c of courses)
    for (const f of c.forks)
      for (const offset of [-0.05, 0, 0.05])
        for (const turn of [false, true]) {
          const p = {};
          place(c, p, 'main', f.start - 0.01, (f.threshold + offset) * f.side, 30);
          if (turn) p.moveYaw = f.at(0, 0).yaw;
          // Neutralise lateral motion for an exact threshold sample without forcing a branch.
          advance(c, p, 0.08, -0.08 * Math.sin(p.surface.yaw - p.moveYaw));
          assert.equal(
            p.seg,
            offset > 0 || (!offset && turn) ? f.id : 'main',
            f.id + ' ' + offset + ' ' + turn
          );
        }
});
test('标线连续，避开绿带并落在合法通道，按车身宽度检查过门', () => {
  for (const c of courses)
    for (const j of c.junctions)
      for (const l of j.lanes) {
        let last;
        for (let u = j.paint; u <= l.gate + 8; u += 0.5) {
          const { seg, s, d } = guidePoint(c, j, l, u);
          const a = c.surface(seg, s, d);
          assert.ok(d >= -a.left + 0.17 && d <= a.right - 0.17);
          if (last) assert.ok(Math.hypot(a.x - last.x, a.z - last.z) < 0.7, l.id + ' ' + u);
          if (Math.abs(u - c.station(354)) <= 2.5) assert.ok(d > 0.25);
          last = a;
        }
        for (const speed of [110, 150]) {
          const r = start(c.index),
            p = r.player;
          const approach = j.start - 0.1;
          const { d } = guidePoint(c, j, l, approach);
          position(r, p, approach, l.id === 'bamboo' ? -0.88 : d, speed / 3.6);
          if (l.id === 'bamboo') p.moveYaw += Math.atan(0.2);
          if (l.id === 'lake') p.moveYaw = c.ahead(p, 0, 0, 'lake').yaw;
          p.bodyYaw = p.moveYaw;
          while (p.seg === 'main' && p.u < l.gate) {
            const { x, z } = p;
            advance(c, p, p.speed / 120);
            const side = p.d;
            wall(r, p);
            assert.ok(!p.wall && !p.walls, l.id + ' ' + p.d);
            near(side, p.d);
            assert.ok(Math.hypot(p.x - x, p.z - z) < p.speed / 120 + 0.1);
          }
          assert.equal(p.seg, l.id);
        }
      }
});
test('两环路口距离边界、两秒上限、逆行退出重进与换圈', () => {
  for (const c of courses) {
    assert.deepEqual(
      c.junctions.map((j) => j.id),
      c.index ? ['A', 'C'] : ['A', 'B']
    );
    for (const j of c.junctions)
      for (const [km, dist] of [
        [50, 75],
        [110, (110 / 3.6) * 2.5],
        [150, (150 / 3.6) * 2.5],
        [190, 120],
      ]) {
        const speed = km / 3.6,
          range = j.id === 'B' ? 120 : dist;
        near(guideDistance(j, speed), range);
        const p = { round: 0, seg: 'main', speed, ds: 0.1, u: j.start - range - 0.001 };
        updateGuide(c, p, 1);
        assert.ok(!p.guide);
        p.u = j.start - range;
        updateGuide(c, p, 2);
        assert.equal(p.guide, j);
        p.speed = 2;
        updateGuide(c, p, 241);
        assert.equal(p.guide, j);
        updateGuide(c, p, 242);
        assert.ok(!p.guide);
        p.speed = speed;
        updateGuide(c, p, 243);
        assert.ok(!p.guide);
        p.u -= 1;
        p.ds = -0.2;
        updateGuide(c, p, 244);
        p.u += 1;
        p.ds = 0.2;
        updateGuide(c, p, 245);
        assert.equal(p.guide, j);
        p.u = j.start - 35;
        updateGuide(c, p, 246);
        assert.ok(!p.guide);
        p.u -= 0.2;
        updateGuide(c, p, 247);
        assert.ok(!p.guide);
        p.round++;
        updateGuide(c, p, 248);
        assert.equal(p.guide, j);
        p.ds = -0.1;
        updateGuide(c, p, 249);
        assert.ok(!p.guide);
        p.ds = 0.1;
        updateGuide(c, p, 250);
        assert.ok(!p.guide);
      }
  }
});
test('预告被特技、预测、离开主路、复位与救援打断，东湖第二门不重播', () => {
  const c = courses[1];
  for (const extra of [
    { air: { kind: 'ramp' } },
    { prediction: {} },
    { seg: 'lake' },
    { resetAt: 2 },
    { rescue: 144 },
  ]) {
    const p = { round: 0, seg: 'main', speed: 32, ds: 0.26, u: c.segments.lake.start - 78 };
    updateGuide(c, p, 1);
    assert.equal(p.guide.id, 'C');
    Object.assign(p, extra);
    updateGuide(c, p, 2);
    assert.ok(!p.guide);
    Object.assign(p, { air: null, prediction: null, seg: 'main', rescue: 0 });
    updateGuide(c, p, 3);
    assert.ok(!p.guide);
    p.u = c.segments.lake.start + 1;
    updateGuide(c, p, 4);
    assert.ok(!p.guide);
  }
});
test('同一组按键，开关引导不改变飞跃、落点、分流、奖励和轨迹', () => {
  function run(on) {
    const r = start(1, 0, 'time', 'standard'),
      p = r.player,
      q = timeline();
    if (!on) r.options.predict = false;
    position(r, p, r.course.station(935), 0, 110 / 3.6);
    q.push(0, 'gas', 'gas');
    for (const [at, type] of [
      [360, 'down'],
      [378, 'up'],
      [430, 'down'],
      [475, 'up'],
    ])
      q.push(((at - 0.5) * 1000) / 120, 'a', 'left', type);
    const samples = [];
    let seen = false;
    for (let t = 1; t <= 730; t++) {
      r.step(q.read((t * 1000) / 120));
      if (!on) p.guide = null;
      if (p.prediction) seen = true;
      samples.push([p.seg, p.u, p.d, p.speed, p.combos, p.energy.left]);
    }
    assert.equal(seen, on);
    assert.ok(samples.some((row) => row[0] === 'lake'));
    return samples;
  }
  assert.deepEqual(run(true), run(false));
});

test('落到玻璃桥以下时保留浮桥预告，轨迹的终点落在实际桥面', () => {
  const r = start(1, 0, 'time', 'standard'),
    p = r.player,
    c = r.course;
  position(r, p, c.lip - 12.1, 0, 26, 'lake');
  let below = false;
  for (let i = 0; i < 220 && p.landed < 0; i++) {
    r.step({ gas: true });
    if (p.air?.kind !== 'lake' || p.y >= 1.5 || p.u < c.lip + 37) continue;
    const a = prediction(c, p, r.tick);
    below = true;
    assert.equal(a.layer, 'lower');
    assert.ok(a.f >= a.from);
    near(1.5 + a.v * a.duration - 9 * a.duration ** 2, 0);
  }
  assert.ok(below && p.landed > 0);
  assert.equal(p.seg, 'lower');
});

test('上层实际接车后立即收起预测，不再提示浮桥', () => {
  const r = start(1, 0, 'time', 'standard'),
    p = r.player,
    c = r.course;
  position(r, p, c.lip - 1, 0, 42, 'lake');
  assert.ok(prediction(c, p, 0));
  for (let i = 0; i < 150; i++) {
    r.step({ gas: true });
    if (p.landed > 0) break;
  }
  assert.ok(p.landed > 0 && !p.air && p.seg === 'lake' && p.u < c.anchor);
  assert.ok(!p.prediction);
});

test('距门 35 米开始预选，连续 15 步原始输入且预计能进门，反打不代选', () => {
  for (const c of courses)
    for (const f of c.forks) {
      const r = start(c.index),
        p = r.player;
      const steer = f.side * 0.35;
      // For bamboo use its exclusive last five metres, after the timber fork.
      const span = f.id === 'bamboo' ? 4 : 35;
      if (span === 35) {
        position(r, p, f.start - span - 0.01, 2 * f.side);
        select(c, p, { steer });
        assert.equal(p.intent, 0);
      }
      position(r, p, f.start - span, 2 * f.side);
      for (let i = 0; i < 15; i++) select(c, p, { steer: f.side * 0.349 });
      assert.ok(!p.choice);
      p.drift.dir = -f.side;
      for (let i = 0; i < 15; i++) select(c, p, { steer });
      assert.ok(!p.choice);
      p.drift.dir = 0;
      p.driverSteer = 0;
      p.assistSteer = -steer;
      for (let i = 1; i <= 15; i++) {
        select(c, p, { steer });
        assert.equal(p.choice === f.id, i === 15);
      }
      select(c, p, { steer: -f.side });
      position(r, p, f.start - span, 0);
      for (let i = 0; i < 20; i++) select(c, p, { steer });
      assert.ok(!p.choice);
    }
});
