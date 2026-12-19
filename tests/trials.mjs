import { start, position } from './setup.mjs';
import { pilot } from './pilot.mjs';
import assert from 'node:assert/strict';
import { commit } from '../src/sim/items.js';
import { grant } from '../src/sim/boost.js';
import { encode } from '../src/replay.js';
const assistances = ['casual', 'standard', 'pro'];
const summary = { seed: 1947, courses: [], east: [], cup: [], bus: [], air: [], west: [], upper: [], exit: [] };
for (const assist of assistances)
  for (const driver of [0, 1, 2]) {
    for (const [course, path] of [
      [0, ['A', 'B']],
      [1, ['A']],
      [1, ['A', 'bamboo']],
      [1, ['A', 'lake']],
      [1, ['A', 'lake', 'low']],
    ]) {
      const r = start(course, driver, 'time', assist),
        p = r.player,
        seen = new Set();
      while (r.tick < 16000 && !r.ended) {
        r.step(pilot(r, path, { tricks: true, low: path.includes('low') }));
        if (p.seg !== 'main') seen.add(p.seg);
      }
      assert.ok(r.ended && !r.practice);
      assert.ok(
        path.filter((s) => s !== 'low').every((s) => seen.has(s)),
        JSON.stringify({ path, driver, assist, seen: [...seen] })
      );
      assert.equal(p.splits.length, course ? 7 : 4);
      const bytes = encode(r.replay, {
        time: r.elapsed,
        track: r.course.key,
        runId: '1'.repeat(36),
        driver,
        assist,
      }).byteLength;
      summary.courses.push({
        driver,
        assist,
        course,
        path,
        seen: [...seen],
        walls: p.walls,
        tricks: p.tricks,
        elapsed: r.elapsed,
        splits: p.splits,
        bytes,
      });
    }
    for (const scenario of ['main', 'combo', 'bamboo', 'flight', 'low']) {
      const r = start(1, driver, 'time', assist),
        p = r.player;
      position(r, p, 1002, 0, 31.5);
      const path = ['flight', 'low'].includes(scenario) ? ['lake'] : scenario === 'bamboo' ? ['bamboo'] : [];
      const seen = new Set();
      let height = 0,
        landing,
        airSpeed,
        airD;
      while (p.s < 1360 && r.tick < 3000) {
        r.step(
          pilot(r, path, {
            low: scenario === 'low',
            combo: scenario === 'combo',
            pads: scenario === 'combo',
            tricks: true,
          })
        );
        seen.add(p.seg);
        height = Math.max(height, p.y);
        if (p.air?.kind === 'lake' && !airSpeed) {
          airSpeed = p.speed * 3.6;
          airD = p.d;
        }
        if (p.landed === r.tick) landing = p.seg;
      }
      assert.ok(!r.practice && p.s >= 1360);
      summary.east.push({
        driver,
        assist,
        scenario,
        seen: [...seen],
        height,
        landing,
        airSpeed,
        airD,
        combos: p.combos,
        walls: p.walls,
        section: p.splits[1],
      });
    }
    for (const length of [114, 118, 121, 124, 128, 132, 136, 140]) {
      const r = start(0, driver, 'time', assist),
        p = r.player;
      position(r, p, 297, 0, 150 / 3.6);
      grant(p, 0, 'sprint');
      for (let i = 1; i <= 280; i++)
        r.step({
          gas: true,
          drift: i < 157,
          steer: i <= length ? -1 : i <= length + 12 ? 0 : i < length + 23 ? 1 : 0,
        });
      summary.west.push({
        assist,
        driver,
        length,
        combos: p.combos,
        walls: p.walls,
        elapsed: p.splits[0],
        seg: p.seg,
      });
    }
  }
assert.ok(summary.courses.some((s) => s.seen.includes('lake') && !s.seen.includes('lower')));
assert.ok(summary.courses.some((s) => s.seen.includes('lower')));
for (const difficulty of ['easy', 'normal', 'hard'])
  for (const course of [0, 1]) {
    const r = start(course, 0, 'cup', 'casual', difficulty);
    r.options.autoItems = true;
    const running = r.grid.map(() => ({
      leader: 0,
      shield: 0,
      immune: 0,
      passed: 0,
      frontSteps: 0,
      full: 0,
      frontCount: 0,
      finalItems: {},
      routes: {},
    }));
    const lastRow = r.finishLine - r.course.length + r.course.boxes.at(-1).u;
    while (!r.ended && r.tick < 30000) {
      for (const p of r.grid) {
        if (p.finish) continue;
        const a = running[p.id];
        if (p.rank === 1) {
          a.leader++;
          if (p.shield > r.tick) a.shield++;
          if (p.immune > r.tick) a.immune++;
        }
        if (a.prior === 1 && p.rank > 1) a.passed++;
        a.prior = p.rank;
        if (p.slots.length) {
          a.frontSteps++;
          if (a.held !== p.slots[0].id) a.frontCount++;
          a.held = p.slots[0].id;
        }
        if (p.slots.length === 2) a.full++;
        if (p.seg !== 'main') a.routes[p.seg] = (a.routes[p.seg] || 0) + 1;
        if (p.s >= lastRow && !a.begin) {
          a.begin = { rank: p.rank, uses: { ...p.stats.byKind } };
        }
      }
      r.step({ gas: true });
    }
    for (const p of r.grid) {
      const a = running[p.id];
      a.finish = p.rank;
      for (const [item, count] of Object.entries(p.stats.byKind))
        a.finalItems[item] = count - (a.begin?.uses[item] ?? 0);
    }
    assert.ok(r.ended && r.grid.every((p) => p.finish));
    const stats = r.grid.map((p) => ({
      driver: p.id,
      rank: p.rank,
      elapsed: p.finish,
      combos: p.combos,
      tricks: p.tricks,
      walls: p.walls,
      ...p.stats,
    }));
    const attacks = stats.reduce(
      (n, s) => n + ['bell', 'plane', 'banana', 'book'].reduce((x, k) => x + (s.byKind[k] || 0), 0),
      0
    );
    const hits = stats.reduce((n, s) => n + s.hits, 0);
    summary.cup.push({ difficulty, course, stats, hits, attacks, running });
  }
for (const item of ['bus', 'sprint']) {
  const r = start(1, 0, 'cup', 'pro'),
    p = r.player;
  r.grid.forEach((a, i) => position(r, a, 600 + i * 45, 0, 31.5));
  const startS = p.s;
  p.rank = 6;
  p.slots.push({ id: 'front', kind: item, count: 1 });
  let exit = 0;
  for (let n = 0; n < 360; n++) {
    r.step({ ...pilot(r, []), use: n === 0 });
    if (p.exit && !exit) exit = n;
  }
  summary.bus.push({ item, exit, distance: p.s - startS, walls: p.walls });
}
for (const speed of [90, 120, 150])
  for (const driver of [0, 1, 2])
    for (const response of ['none', 'steer', 'hop', 'shield', 'auto']) {
      const r = start(0, driver, 'cup', 'pro'),
        p = r.player,
        o = r.grid[1];
      for (const b of r.grid.slice(2)) b.finish = 1;
      position(r, p, 755, 0, speed / 3.6);
      position(r, o, 718, 0, 30);
      p.slots = [{ kind: response === 'hop' ? 'hop' : 'shield', id: 'item', count: 1 }];
      r.options.autoItems = response === 'auto';
      o.slots = [{ kind: 'plane', count: 1 }];
      commit(r, o, { kind: 'plane', item: o.slots[0], u: 0 });
      let locked, used;
      while (r.tick < 800 && r.objects.some((f) => f.target === p)) {
        const w = p.warning;
        if (w?.locked && !locked) locked = r.tick;
        const use = (response === 'shield' && w?.eta < 0.16) || (response === 'hop' && w?.eta < 0.28);
        if (use && !used) used = r.tick;
        r.step({ gas: true, steer: response === 'steer' && locked ? 1 : 0, use });
      }
      summary.air.push({
        driver,
        speed,
        response,
        locked,
        used,
        end: r.tick,
        hit: p.hit > 0,
        blocked: p.stats.blocked,
      });
    }
for (const driver of [0, 1, 2]) {
  const r = start(1, driver),
    p = r.player;
  r.options.slow = p.slow = false;
  position(r, p, 1002, 0, 31.5);
  const opts = { tricks: true, inward: [-0.5, 0, 1][driver], lead: driver === 2 ? 2 : 0 };
  while (r.tick < 1000 && p.landed < 0) r.step(pilot(r, ['lake'], opts));
  assert.equal(p.seg, 'lake');
  assert.ok(p.tricks);
  summary.east.push({ driver, assist: 'casual', scenario: 'slow-off', landing: p.seg, grade: p.lastGrade });
}
// The casual sharp-turn throttle reduction can move the landing to the lower deck.
for (const driver of [0, 1, 2]) {
  const r = start(1, driver),
    p = r.player;
  r.options.slow = p.slow = false;
  const opts = { tricks: true, inward: [-0.5, 0, 1][driver], lead: driver === 2 ? 2 : 0 };
  let deck;
  while (r.tick < 16000 && !r.ended) {
    r.step(pilot(r, ['A', 'lake'], opts));
    if (p.landed === r.tick && r.course.lakeSeg(p.seg)) deck = p.seg;
  }
  assert.ok(r.ended && !r.practice);
  summary.upper.push({ driver, deck, elapsed: r.elapsed, splits: p.splits });
}
for (const kind of ['none', 'blue', 'perfect', 'super', 'sprint', 'fish']) {
  const r = start(0, 0, 'cup', 'pro'),
    p = r.player;
  for (const b of r.grid.slice(1)) b.finish = 1;
  position(r, p, 858, -1.7, 31.5);
  const delay = { blue: 21, perfect: 10, super: 1 }[kind];
  if (['fish', 'sprint'].includes(kind)) p.slots = [{ kind, count: 1, id: 'item' }];
  let entry, exit, grass, grade;
  while (p.s < 1095 && r.tick < 1800) {
    const k = pilot(r, ['B'], { pads: true });
    if (p.air && r.tick - p.air.tick + 1 === delay) k.drift = true;
    if (p.seg === 'B' && !entry) entry = p.speed;
    if (p.seg === 'B' && p.u >= 18 && !grass) grass = p.speed;
    if (p.landed === r.tick) grade = p.lastGrade;
    k.use = p.u > 942 && p.seg === 'main' && p.slots.length > 0 && p.s < 947;
    r.step(k);
    if (p.merge) exit = p.speed;
  }
  assert.ok(entry && exit && grass);
  summary.exit.push({ kind, entry, grass, exit, grade, seconds: r.elapsed, walls: p.walls });
}
console.log(JSON.stringify(summary, null, 2));
