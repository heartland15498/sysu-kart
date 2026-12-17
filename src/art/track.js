import * as T from 'three';
import {
  group,
  block,
  mesh,
  panel,
  decal,
  label,
  triangles,
  canvasMap,
  stamps,
  bakeSolids,
} from './primitives.js';
import { pavingMaterial } from './surfaces.js';

function roadDeck(parent, course) {
  const materials = {
    stone: pavingMaterial(),
    concrete: pavingMaterial('concrete'),
    asphalt: pavingMaterial('asphalt'),
  };
  const sections =
    course.index === 0
      ? [[0, course.length, 'stone']]
      : [
          [0, 581, 'stone'],
          [581, 1124, 'concrete'],
          [1124, 1288, 'asphalt'],
          [1288, course.length, 'stone'],
        ];
  const half = course.half * course.raceScale;
  for (const [begin, end, type] of sections) {
    const chunks = Math.ceil((end - begin) / 35);
    const cycles = Math.round((end - begin) / (type === 'stone' ? 7.2 : 8.6));
    for (let part = 0; part < chunks; part++) {
      const pos = [],
        uv = [],
        idx = [],
        colors = [];
      const n = 49,
        divisions = 12;
      for (let i = 0; i <= n; i++) {
        const f = (part + i / n) / chunks,
          s = begin + f * (end - begin);
        const { x, z, tx, tz } = course.sample(s);
        for (let j = 0; j <= divisions; j++) {
          const u = j / divisions,
            d = (u * 2 - 1) * (half + 0.13);
          pos.push(x - tz * d, 0, z + tx * d);
          uv.push(u, cycles * f);
          const edge = Math.abs(d) / half;
          const shade = 1 - 0.22 * edge ** 3 + 0.022 * Math.sin(s * 0.86 + d);
          colors.push(shade, shade, shade);
          if (i && j) {
            const k = pos.length / 3 - 1,
              t = divisions + 1;
            idx.push(k - t - 1, k - t, k, k - t - 1, k, k - 1);
          }
        }
      }
      const geo = triangles(pos, idx, uv);
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      mesh(parent, geo, materials[type]).receiveShadow = true;
    }
  }
}
function paintArrow(fill, ink, count = 1) {
  return canvasMap(256, 256, (g) => {
    g.fillStyle = fill;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = ink;
    for (let i = 0; i < count; i++) {
      g.save();
      g.translate(0, i * (230 / count) + 8);
      g.scale(1, 1 / count);
      g.beginPath();
      for (const [x, y] of [
        [23, 96],
        [128, 11],
        [233, 96],
        [233, 202],
        [128, 123],
        [23, 202],
      ])
        g.lineTo(x, y);
      g.fill();
      g.restore();
    }
  });
}

function gate(parent, course) {
  const first = course.sample(0);
  const p = group(parent, first.x, 0, first.z, first.yaw);
  p.scale.set(0.72, 0.92, 0.74);
  const checks = canvasMap(512, 128, (g) => {
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 16; i++) {
        g.fillStyle = (i + j) % 2 ? '#163332' : '#fffef2';
        g.fillRect(i * 32, j * 32, 32, 32);
      }
  });
  decal(p, checks, 0, 0.028, 0, 9.96, 2.49);
  for (const side of [-1, 1]) {
    block(p, 0x035347, side * 5.64, 2.99, 0, 0.37, 5.98, 0.38);
    block(p, 0xf6b535, side * 5.64, 0.78, 0, 0.61, 1.56, 0.65);
    block(p, 0xffefd3, side * 5.64, 3.17, 0, 0.39, 0.45, 0.39);
  }
  block(p, 0x005d54, 0, 6.2, 0, 12.85, 1.88, 0.78);
  block(p, 0xffc337, 0, 5.26, 0, 12.93, 0.14, 0.82);
  const header = label('中大飞车   /   SYSU KART', '#00534c', '#fff8dd', 1024, 168);
  for (const e of [-1, 1]) {
    const a = e > 0 ? 0 : Math.PI;
    panel(p, header, 0, 6.2, e * 0.404, 8.77, 1.48, a);
    for (const b of [-1, 1]) panel(p, checks, b * 5.42, 6.2, e * 0.41, 1.27, 1.27, a);
  }
  const bulbs = [];
  for (let i = -1; i <= 1; i++) {
    block(p, 0x153639, i * 0.83, 4.86, 0, 0.82, 0.82, 0.49);
    const lamp = mesh(
      p,
      new T.CircleGeometry(0.282, 18),
      new T.MeshBasicMaterial({ color: 0xffefae }),
      i * 0.83,
      4.86,
      -0.26
    );
    lamp.rotation.y = Math.PI;
    bulbs.push(lamp);
  }
  return bulbs;
}

export function racetrack(scene, course) {
  const deck = group(scene),
    root = group(scene);
  const { add, finish } = stamps(root);
  roadDeck(deck, course);
  const lights = gate(root, course);
  const arrow = new T.MeshBasicMaterial({ map: paintArrow('#153b37', '#ffe495') });
  // Only mark the outside of active turns. The tree-lined straights stay free of race barriers.
  for (let s = 0; s < course.length; s += 2.12) {
    const k = course.curve(s, 5);
    if (Math.abs(k) < 0.014) continue;
    const side = -Math.sign(k),
      a = course.sample(s, side * 4.01);
    const length = 2.12 * (1 - 4.01 * k * side);
    add('box', 0xcfc9b6, a.x, 0.058, a.z, 0.27, 0.19, length + 0.04, a.yaw);
    if (Math.round(s / 2.12) % 4 !== 0) continue;
    const post = group(root, a.x, 0, a.z, a.yaw + Math.PI + side * 0.58);
    block(post, 0x273b39, 0, 0.55, 0, 0.074, 1.03, 0.075);
    block(post, 0xffc549, 0, 1.04, 0, 0.91, 0.91, 0.077);
    panel(post, arrow, 0, 1.04, 0.051, 0.81, 0.81).rotation.z = (side * Math.PI) / 2;
  }
  const poles = [];
  for (let i = 0; i < 6; i++) {
    const v = course.road(-6 - Math.floor(i / 2) * 4.8, i % 2 ? 1.55 : -1.55);
    add('box', 0xfff7dd, v.x, 0.013, v.z, 1.69, 0.014, 0.104, v.yaw);
  }
  const signs =
    course.index === 0
      ? [
          [108, '怀士堂'],
          [267, '梁銶琚堂'],
          [551, '逸仙路'],
          [672, '马丁堂'],
          [752, '惺亭'],
          [956, '北草坪'],
        ]
      : [
          [108, '怀士堂'],
          [267, '梁銶琚堂'],
          [552, '康乐路'],
          [763, '英东体育馆'],
          [1007, '园东湖'],
          [1210, '岭南路'],
          [1707, '马丁堂'],
          [1844, '惺亭'],
          [2041, '北草坪'],
        ];
  for (const [s, title] of signs) {
    const a = course.sample(s, 4.74);
    const sign = group(root, a.x, 0, a.z, a.yaw + Math.PI + 0.43);
    block(sign, 0x314945, 0, 1.19, 0, 0.098, 2.42, 0.095);
    block(sign, 0xf3f1d4, 0, 2.18, 0, 2.14, 0.713, 0.104);
    panel(sign, label(title, '#175a48', '#fffde9'), 0, 2.18, 0.061, 2.045, 0.651);
  }
  const mark = paintArrow('#018c92', '#b6ffec', 3);
  const jumpMark = paintArrow('#ec661a', '#fff7ae', 3);
  for (const [s, d, raised] of course.pads) {
    const v = course.road(s, d);
    const g = group(root, v.x, 0, v.z, v.yaw);
    g.scale.set(course.raceScale, course.raceScale, 1);
    if (raised) {
      for (let j = 0; j < 10; j++) {
        const h = (j + 0.5) * 0.057;
        block(g, 0x114c4a, 0, h * 0.5 - 0.014, -2.25 + 0.5 * j, 3.42, h + 0.04, 0.509);
      }
      g.position.y = 0.007;
    }
    const slab = group(g, 0, raised ? 0.29 : 0, 0);
    if (raised) slab.rotation.x = -0.114;
    block(slab, 0xffc539, 0, 0.03, 0, 3.47, 0.054, 5.04);
    const boost = decal(slab, raised ? jumpMark : mark, 0, 0.065, 0, 3.27, 4.85, Math.PI);
    poles.push(boost);
  }
  finish();
  bakeSolids(root, 72, true);
  const update = (t, countdown) => {
    const k = Math.ceil(countdown);
    lights.forEach((m, i) => m.material.color.set(k <= 0 ? 0x65ffc1 : i < 4 - k ? 0xff4225 : 0x58413c));
    for (const boost of poles) boost.material.color.setScalar(0.79 + Math.sin(t * 6) * 0.2);
  };
  return { root, deck, update };
}
