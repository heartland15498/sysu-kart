import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../src/course.js';
import { createRace, clockText } from '../src/race.js';
import { ghostAt, encode, decode } from '../src/replay.js';
import { catCount, kartSize } from '../src/config.js';
const map = JSON.parse(readFileSync(new URL('../data/south.json', import.meta.url)));
const gas = { gas: true, steer: 0 };
const courses = map.courses.map((_, index) => makeCourse(map, index));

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
  for (const difficulty of ['easy', 'normal', 'hard'])
    test(c.title + ' 六车完整比赛 ' + difficulty, () => {
      const r = createRace(c, 0, 'cup', 1947, { assist: 'casual', difficulty, autoItems: true });
      const seen = new Set();
      for (let i = 0; i < 30000 && !r.ended; i++) {
        r.step(gas);
        if (i % 20 === 0) {
          assert.equal(new Set(r.grid.map((k) => k.rank)).size, 6);
          for (const k of r.grid) {
            assert.ok(k.speed >= 0 && k.speed <= 170.4 / 3.6 + 1e-8);
            assert.ok(Number.isFinite(k.s));
            if (!k.air)
              assert.ok(
                k.d <= k.surface.right - kartSize.halfWidth + 1e-6 &&
                  k.d >= -k.surface.left + kartSize.halfWidth - 1e-6,
                [k.seg, k.u, k.d].join()
              );
            if (k.seg !== 'main') seen.add(k.seg);
          }
        }
      }
      assert.ok(r.ended);
      assert.equal(r.lap, c.laps);
      for (const k of r.grid) {
        assert.equal(k.laps.length, c.laps, k.driver.name + ' @ ' + k.s);
        assert.ok(Math.abs(k.laps.reduce((a, b) => a + b, 0) - k.finish) < 1e-6);
        assert.ok(k.laps.every((t) => t > c.length / 52));
        assert.ok(k.stats.picked <= c.boxes.length * c.laps);
      }
      assert.ok(seen.size && r.grid.some((k) => k.stats.used));
      console.log(
        c.key,
        difficulty,
        [...seen],
        r.grid.map((k) => k.finish.toFixed(3))
      );
      const time = r.elapsed;
      r.step(gas);
      assert.equal(r.elapsed, time);
    });
  for (let n = 0; n < catCount; n++)
    test(c.title + ' 单车计时与二进制回放 ' + n, () => {
      const r = createRace(c, n, 'time', 1947, { assist: 'casual' });
      assert.equal(r.grid.length, 1);
      assert.equal(r.crates.length, 0);
      for (let i = 0; i < 18000 && !r.ended; i++) r.step(gas);
      assert.ok(r.ended);
      assert.equal(r.player.splits.length, c.index ? 7 : 4);
      assert.ok(Math.abs(r.player.splits.reduce((a, b) => a + b, 0) - r.elapsed) < 1e-9);
      const rec = { track: c.key, driver: n, time: r.elapsed, runId: 'test', assist: 'casual' };
      const buf = encode(r.replay, rec),
        frames = decode(buf, rec, c);
      assert.ok(frames.length >= Math.floor(r.elapsed * 30));
      assert.ok(ghostAt(frames, 10, c).s > 100);
      assert.equal(ghostAt(frames, r.elapsed + 1, c), null);
      assert.equal(r.player.rank, 1);
    });
}
test('计时格式', () => {
  assert.equal(clockText(71.239), '01:11.23');
  assert.equal(clockText(0), '00:00.00');
});

test('真实米制路宽与扇区', () => {
  for (const c of courses) {
    for (let s = 0; s < c.length; s += 3) {
      assert.deepEqual(c.road(s, 0), c.sample(s));
      const a = c.road(s, -3.6),
        b = c.road(s, 3.6);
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
  for (const [id, [x, z]] of Object.entries(anchors)) {
    const outline = map.buildings[id];
    const xs = outline.map((p) => p[0]),
      zs = outline.map((p) => p[1]);
    assert.ok(
      x > Math.min(...xs) - 1 &&
        x < Math.max(...xs) + 1 &&
        z > Math.min(...zs) - 1 &&
        z < Math.max(...zs) + 1,
      '检查建筑 ' + id
    );
  }
});
