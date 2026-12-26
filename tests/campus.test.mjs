import assert from 'node:assert/strict';
import { test } from 'node:test';
import map from '../data/south.json' with { type: 'json' };
import outline from '../data/south-context.json' with { type: 'json' };
import {
  sites,
  mapPlaces,
  campusPaths,
  sportPlots,
  inPlot,
  fromAxis,
  onAxis,
  fields,
  courts,
  pools,
} from '../src/campus-plan.js';
import { courses } from './setup.mjs';

function contains(poly, x, z) {
  let odd = false;
  for (let i = 1; i < poly.length; i++) {
    const [a, b] = poly[i - 1],
      [u, v] = poly[i];
    if (z > b !== z > v && x < a + ((u - a) * (z - b)) / (v - b)) odd = !odd;
  }
  return odd;
}

test('校图楼号与底图轮廓逐一对应，避免将隔壁楼误标为地标', () => {
  const numbers = new Set(),
    used = new Set();
  for (const [name, [x, z, id, no]] of Object.entries(mapPlaces)) {
    assert.ok(Number.isFinite(x) && Number.isFinite(z), name);
    if (id == null) continue;
    assert.ok(!used.has(id), '重复楼体 ' + id);
    used.add(id);
    assert.ok(contains(map.buildings[id], x, z), name + ' 落在楼体外');
    if (no != null) {
      assert.ok(!numbers.has(no), '重复楼号 ' + no);
      numbers.add(no);
    }
  }
  for (const [name, id, no] of [
    ['十友堂', 163, 537],
    ['化学南楼', 164, 536],
    ['马丁堂', 165, 334],
    ['格兰堂', 225, 333],
    ['黑石屋', 169, 306],
    ['陈寅恪故居', 168, 309],
    ['广寒宫', 290, 210],
    ['体育馆', 195, 369],
    ['英东体育馆', 231, 302],
  ])
    assert.deepEqual(sites[name].slice(2), [id, no], name);
  assert.equal(outline.campus.way, map.campusWay);
  for (const key of ['campus', 'northSquare']) {
    const p = outline[key].points;
    assert.deepEqual(p[0], p.at(-1));
  }
  assert.ok(contains(outline.northSquare.points, ...sites.北门牌坊));
  for (const c of courses)
    for (const point of c.shape) assert.ok(contains(outline.campus.points, ...point), point.join());
});

test('南北中轴、博物馆至图书馆的横轴和湖岸布局保持一致', () => {
  let last = -Infinity;
  for (const name of [
    '北门牌坊',
    '园北湖',
    '岭南堂',
    '岭南喷泉',
    '北草坪',
    '环形花坛',
    '惺亭',
    '中山先生像',
    '怀士堂',
    '校训草坪',
  ]) {
    const [u, v] = fromAxis(...sites[name]);
    assert.ok(v > last && Math.abs(u) < 4.3, name);
    last = v;
    const [x, z] = onAxis(u, v);
    assert.ok(Math.hypot(x - sites[name][0], z - sites[name][1]) < 1e-6);
  }
  last = -Infinity;
  for (const name of ['博物馆', '八角亭', '乙丑进士牌坊', '惺亭', '图书馆']) {
    const [u, v] = fromAxis(...sites[name]);
    assert.ok(u > last, name);
    if (name !== '图书馆') assert.ok(Math.abs(v) < 1.5, name);
    last = u;
  }
  for (const [name, id] of [
    ['园北湖', 1],
    ['松园湖', 2],
    ['岭南喷泉', 3],
    ['园东湖', 4],
    ['园西湖', 5],
  ])
    assert.ok(contains(map.water[id], ...sites[name]), name);
  assert.ok(sites.广寒宫[0] < sites.园东湖[0] && sites.广寒宫[1] > sites.园东湖[1]);
  assert.ok(sites.熊德龙学生活动中心[0] > sites.园东湖[0] && sites.熊德龙学生活动中心[1] < sites.园东湖[1]);
});

test('赛道上的地名与实际经过楼栋或景点的里程吻合', () => {
  for (const course of courses) {
    const points = [
      [73, '化学南楼'],
      [113, '中山先生像'],
      [272, '永芳堂'],
      [510, '校训草坪'],
      [551, '怀士堂'],
      [610, '黑石屋'],
      [course.index ? 1773 : 730, '马丁堂'],
      [course.surveyLength - 266, '第一教学楼'],
      [course.surveyLength - 215, '岭南喷泉'],
    ];
    if (course.index)
      points.push(
        [833, '英东体育馆'],
        [887, '英东体育场'],
        [1038, '广寒宫'],
        [1062, '园东湖'],
        [1278, '熊德龙学生活动中心'],
        [1710, '格兰堂']
      );
    for (const [reference, name] of points) {
      const s = course.station(reference);
      const { x, z } = course.sample(s);
      const [a, b] = sites[name];
      assert.equal(course.sector(s), name);
      assert.ok(Math.hypot(a - x, b - z) < 76, name);
    }
  }
});

test('运动场、球场和泳池边界互不相交', () => {
  assert.equal(fields.length, 2);
  assert.equal(pools.length, 3);
  assert.ok(courts.some(([k, x, z]) => k === 'basket' && x > 350 && x < 410 && z > 100));
  assert.ok(courts.some(([k, x, z]) => k === 'volley' && x > 300 && z < 100));
  for (const [i, p] of sportPlots.entries()) {
    const [x, z, w, d, yaw] = p;
    for (const e of [-1, 1])
      for (let j = 0; j <= 100; j++)
        for (const [a, b] of [
          [(j / 100 - 0.5) * w, (e * d) / 2],
          [(e * w) / 2, (j / 100 - 0.5) * d],
        ]) {
          const u = x + Math.cos(yaw) * a + Math.sin(yaw) * b;
          const v = z + Math.cos(yaw) * b - Math.sin(yaw) * a;
          for (const [k, q] of sportPlots.entries())
            if (k !== i) assert.ok(!inPlot(u, v, q), '运动场地重叠 ' + i + ' / ' + k);
        }
  }
});

test('校道中心线按米抽查，不穿过楼体、水面和球场', () => {
  const paths = campusPaths(map);
  assert.ok(paths.length > 500);
  const layers = [...map.buildings, ...map.water].map((poly) => {
    const xs = poly.map(([x]) => x),
      zs = poly.map(([, z]) => z);
    return { poly, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  });
  for (const [x, z, a, b, width] of paths) {
    const length = Math.hypot(x - a, z - b);
    assert.ok(length > 0 && width > 0);
    const near = layers.filter(
      ({ x0, z0, x1, z1 }) =>
        x0 <= Math.max(x, a) && x1 >= Math.min(x, a) && z0 <= Math.max(z, b) && z1 >= Math.min(z, b)
    );
    for (let j = 1; j < length; j++) {
      const u = x + ((a - x) * j) / length,
        v = z + ((b - z) * j) / length;
      if (near.some(({ poly }) => contains(poly, u, v)) || sportPlots.some((p) => inPlot(u, v, p)))
        assert.fail('校道侵入场地 ' + [u, v].join(','));
    }
  }
});
