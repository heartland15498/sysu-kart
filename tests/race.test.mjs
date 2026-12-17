import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../src/course.js';
import { createRace, clockText, ghostAt } from '../src/race.js';
import { items, catCount } from '../src/config.js';
const map = JSON.parse(readFileSync(new URL('../data/south.json', import.meta.url)));
const gas = { gas: true, steer: 0 };
const courses = map.courses.map((_, index) => makeCourse(map, index));

function finish(race, steer) {
  const p = race.player;
  let pickups = 0;
  for (let j = 0; j < 120 * 260 && !race.ended; j++) {
    const turn = race.course.curve(p.s + 6, 11);
    const amount = turn * 22 - p.d * 0.3 - p.slide * 0.12;
    race.step(
      steer
        ? { gas: true, steer: Math.abs(amount) < 0.32 ? 0 : Math.sign(amount), drift: Math.abs(turn) > 0.007 }
        : gas
    );
    if (steer && p.item && race.use()) pickups++;
    if (j % 60 === 0) {
      assert.equal(new Set(race.grid.map((k) => k.rank)).size, race.grid.length);
      for (const k of race.grid) {
        assert.ok(Math.abs(k.d) <= race.course.half - 0.82 && k.speed >= 0 && k.speed < 46);
        assert.ok(Number.isFinite(k.s));
      }
    }
  }
  assert.ok(race.ended);
  assert.equal(race.lap, race.laps);
  assert.ok(Math.abs(p.laps.reduce((a, b) => a + b, 0) - race.elapsed) < 1e-6);
  assert.ok(p.laps.every((t) => t > race.course.length / 52));
  if (steer && race.mode === 'cup') assert.ok(pickups > 0);
  const t = race.elapsed;
  race.step(gas);
  assert.equal(t, race.elapsed);
}

for (const c of courses) {
  test(c.title + ' 跨起点取样、路宽与法线', () => {
    assert.deepEqual(c.sample(0), c.sample(c.length));
    assert.equal(c.sector(c.length), '惺亭');
    for (let i = -20; i < c.length; i++) {
      const a = c.sample(i, 5),
        b = c.sample(i, -5);
      assert.ok(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - 10) < 0.01);
      assert.ok(Math.abs(c.curve(i, 3)) * c.half < 0.65, '弯心过小 ' + i);
    }
  });
  test(c.title + ' 竞速赛可完赛，转向和漂移能改善成绩', () => {
    const assisted = createRace(c),
      racing = createRace(c);
    assert.equal(racing.grid.length, 6);
    finish(assisted, false);
    finish(racing, true);
    assert.ok(racing.elapsed < assisted.elapsed * 0.93);
    assert.ok(racing.player.rank < assisted.player.rank);
  });
  for (let n = 0; n < catCount; n++) {
    test(c.title + ' 计时赛与影子记录 ' + n, () => {
      const race = createRace(c, n, 'time');
      assert.equal(race.grid.length, 1);
      assert.equal(race.crates.length, 0);
      finish(race, true);
      assert.equal(race.player.rank, 1);
      assert.equal(race.laps, 1);
      const record = { time: race.elapsed, trace: race.replay };
      assert.ok(ghostAt(record, 10).s > 100);
      assert.equal(ghostAt(record, race.elapsed + 1), null);
    });
  }
}

test('倒计时、起步加速、松开漂移', () => {
  const r = createRace(courses[0]);
  const p = r.player;
  for (let i = 0; i < 300; i++) r.step({});
  assert.equal(r.countdown, 0.5);
  assert.equal(r.elapsed, 0);
  for (let i = 0; i < 60; i++) r.step(gas);
  assert.ok(p.boost > 0);
  p.s = 128;
  p.speed = 22;
  p.boost = 0;
  for (let i = 0; i < 54; i++) r.step({ gas: true, drift: true, steer: 1 });
  assert.ok(p.charge >= 0.48);
  r.step(gas);
  assert.equal(p.charge, 0);
  assert.ok(p.boost > 0);
});

test('道具单次消费与花盾抵消', () => {
  const r = createRace(courses[0]),
    p = r.player,
    target = r.grid[1];
  p.item = 'bell';
  assert.equal(r.use(), false);
  for (let i = 0; i < 360; i++) r.step({});
  target.shield = 5;
  assert.ok(r.use());
  assert.equal(target.shield, 0);
  assert.equal(target.hit, 0);
  for (const key of Object.keys(items)) {
    p.item = key;
    assert.equal(r.use(), true);
    assert.equal(r.use(), false);
    assert.equal(p.item, null);
  }
  assert.ok(p.shield > 0 && p.boost > 0 && r.flights.length === 1);
  for (let i = 0; i < 30; i++) r.step(gas);
  assert.equal(r.flights.length, 0);
});

test('计时格式', () => {
  assert.equal(clockText(71.239), '01:11.23');
  assert.equal(clockText(0), '00:00.00');
});

test('橙色跳台按速度起跳并落回路面', () => {
  const r = createRace(courses[0], 0, 'time'),
    p = r.player;
  for (let i = 0; i < 360; i++) r.step({});
  const [s, d] = r.course.pads.find(([, , raised]) => raised);
  p.s = s - 4;
  p.d = d;
  p.speed = 30;
  let peak = 0;
  for (let i = 0; i < 180; i++) {
    r.step(gas);
    peak = Math.max(peak, p.altitude);
    assert.ok(p.altitude >= 0);
  }
  assert.ok(peak > 0.85 && peak < 1.9);
  assert.equal(p.airborne, false);
  assert.equal(p.altitude, 0);
});

test('街道横向显示比例不改变中心线与旧记录', () => {
  for (const c of courses) {
    for (let s = 0; s < c.length; s += 3) {
      assert.deepEqual(c.road(s, 0), c.sample(s));
      const a = c.road(s, -5),
        b = c.road(s, 5);
      assert.ok(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - 7.2) < 0.006);
    }
    for (let i = 0; i < c.sectors.length; i++) {
      const [s, name] = c.sectors[i];
      assert.ok(s >= 0 && s < c.length);
      assert.equal(c.sector(s + 0.03), name);
      if (i > 0) assert.ok(c.sectors[i - 1][0] < s);
    }
  }
});

test('单独建模的地标仍对应南校园楼体，防止静默错位', async () => {
  const { anchors } = await import('../src/art/heritage.js');
  const { views } = await import('../src/walk.js');
  for (const [id, [x, z]] of Object.entries(anchors)) {
    const outline = map.buildings[id];
    const xs = outline.map((p) => p[0]),
      zs = outline.map((p) => p[1]);
    assert.ok(
      x > Math.min(...xs) - 1 && x < Math.max(...xs) + 1 && z > Math.min(...zs) - 1 && z < Math.max(...zs) + 1,
      '检查建筑 ' + id
    );
  }
  assert.equal(new Set(views.map((p) => p[0])).size, 14);
  assert.equal(views[0][0], '校训草坪');
  assert.ok(views.every(([, , a, b, f]) => Math.hypot(a[0] - b[0], a[2] - b[2]) > 10 && f > 20 && f < 72));
});
