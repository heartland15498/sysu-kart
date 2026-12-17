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
  const mat = pavingMaterial();
  const chunks = Math.ceil(course.length / 38);
  for (let part = 0; part < chunks; part++) {
    const pos = [],
      uv = [],
      idx = [],
      colors = [];
    const n = 45;
    for (let i = 0; i <= n; i++) {
      const s = ((part + i / n) * course.length) / chunks;
      const { x, z, tx, tz } = course.sample(s);
      for (const d of [-5.4, -4.68, -2.5, 0, 2.5, 4.68, 5.4]) {
        pos.push(x - tz * d, 0, z + tx * d);
        uv.push((d + 5.4) / 8, (s / course.length) * Math.round(course.length / 8));
        const shade = Math.abs(d) > 5 ? 0.52 : Math.abs(d) > 4 ? 0.84 : 1;
        colors.push(shade, shade, shade);
        if (i && d !== -5.4) {
          const k = pos.length / 3 - 1;
          // Across the deck the right vector is (-tz, tx). Keep normals pointing up.
          idx.push(k - 8, k - 7, k, k - 8, k, k - 1);
        }
      }
    }
    const geo = triangles(pos, idx, uv);
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    const tile = mesh(parent, geo, mat);
    tile.receiveShadow = true;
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
  const checks = canvasMap(512, 128, (g) => {
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 16; i++) {
        g.fillStyle = (i + j) % 2 ? '#163332' : '#fffef2';
        g.fillRect(i * 32, j * 32, 32, 32);
      }
  });
  decal(p, checks, 0, 0.028, 0, 9.96, 2.49);
  for (const side of [-1, 1]) {
    block(p, 0x035347, side * 5.64, 2.99, 0, 0.8, 5.98, 0.8);
    block(p, 0xf6b535, side * 5.64, 0.78, 0, 0.96, 1.56, 1.03);
    block(p, 0xffefd3, side * 5.64, 3.17, 0, 0.84, 0.69, 0.84);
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
  const root = group(scene);
  const { add, finish } = stamps(root);
  roadDeck(root, course);
  const lights = gate(root, course);
  const turnMap = paintArrow('#0d3b3d', '#fff377');
  const chevron = new T.MeshBasicMaterial({ map: turnMap });
  const length = course.length,
    n = Math.round(length / 1.95);
  const step = length / n;
  const poles = [];
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) * step,
      k = course.curve(s, 4);
    const bend = Math.abs(k) > 0.009;
    const center = course.sample(s);
    if (i % 6 === 3 && !bend) {
      add('box', 0xe6debe, center.x, 0.009, center.z, 0.105, 0.009, 2.71, center.yaw);
    }
    for (const side of [-1, 1]) {
      const d = 5.11 * side,
        v = course.sample(s, d),
        u = course.sample(s, side * 4.76);
      const segment = step * (1 - d * k);
      const tone = bend ? (i % 2 === 0 ? 0xfff6da : 0xdf4431) : i % 4 < 2 ? 0xf6ebc9 : 0x188972;
      add('box', tone, v.x, 0.06, v.z, 0.52, 0.178, segment + 0.052, v.yaw);
      add('box', 0xfffae0, u.x, 0.012, u.z, 0.115, 0.012, segment + 0.128, u.yaw);
      if (k * side < -0.008) {
        const a = course.sample(s, side * 5.71);
        add(
          'box',
          i % 4 < 2 ? 0x167867 : 0xffd25c,
          a.x,
          0.4,
          a.z,
          0.42,
          0.74,
          step * (1 - side * 5.71 * k) + 0.03,
          a.yaw
        );
        if (i % 3 === 1) {
          const post = group(root, a.x, 0, a.z, a.yaw + Math.PI + side * 0.68);
          block(post, 0x243941, 0, 1.3, 0, 0.096, 1.42, 0.11);
          block(post, 0xffca2f, 0, 1.91, 0, 1.55, 1.55, 0.12);
          panel(post, chevron, 0, 1.91, 0.071, 1.37, 1.37).rotation.z = (side * Math.PI) / 2;
        }
      }
      if (i % 17 === 6 && !bend) {
        const f = course.sample(s, side * 6.36);
        add('stem', 0x1b4b47, f.x, 2.59, f.z, 0.096, 5.22, 0.096);
        add('ball', 0xfff1cf, f.x, 5.23, f.z, 0.34, 0.39, 0.34);
        add('cone', 0x214843, f.x, 5.61, f.z, 0.413, 0.34, 0.413);
        if (i % 34 === 6) {
          const flag = course.sample(s + 0.06, side * 5.96);
          add('box', side > 0 ? 0xffb325 : 0x008a71, flag.x, 3.72, flag.z, 0.85, 2.06, 0.048, f.yaw);
          for (let j = 0; j < 3; j++)
            add('box', 0xfff5db, flag.x, 3.29 + j * 0.29, flag.z, 0.86, 0.111, 0.067, f.yaw, 0, 0.33);
        }
      }
      if (course.index === 1 && s > 947 && s < 1340 && side < 0) {
        const v = course.sample(s, side * 6.27);
        add('box', 0xded2b7, v.x, 0.52, v.z, 0.21, 1.12, 0.21, v.yaw);
        for (const m of [0.37, 0.85])
          add('box', 0xfbeccc, v.x, m, v.z, 0.16, 0.1, step * (1 - k * side * 6.27) + 0.08, v.yaw);
      }
    }
  }
  for (let i = 0; i < 6; i++) {
    const v = course.sample(-6 - Math.floor(i / 2) * 4.8, i % 2 ? 1.55 : -1.55);
    add('box', 0xfff1cf, v.x, 0.016, v.z, 2.4, 0.02, 0.15, v.yaw);
  }
  const signs =
    course.index === 0
      ? [
          [61, '西侧支路'],
          [281, '怀士堂'],
          [550, '逸仙路'],
          [681, '马丁堂'],
          [796, '惺亭'],
          [965, '北草坪'],
        ]
      : [
          [61, '西侧支路'],
          [281, '怀士堂'],
          [560, '康乐路'],
          [768, '英东体育馆'],
          [1032, '园东湖'],
          [1186, '岭南路'],
          [1700, '马丁堂'],
          [1870, '惺亭'],
          [2048, '北草坪'],
        ];
  for (const [s, title] of signs) {
    const a = course.sample(s, 6.22);
    const sign = group(root, a.x, 0, a.z, a.yaw + Math.PI + 0.36);
    block(sign, 0x234646, 0, 1.5, 0, 0.15, 3, 0.145);
    block(sign, 0xffe6aa, 0, 2.99, 0, 3.63, 1.27, 0.147);
    panel(sign, label(title, '#125c4a', '#fff7da'), 0, 2.99, 0.083, 3.42, 1.08);
  }
  const mark = paintArrow('#018c92', '#b6ffec', 3);
  const jumpMark = paintArrow('#ec661a', '#fff7ae', 3);
  for (const [s, d, raised] of course.pads) {
    const v = course.sample(s, d);
    const g = group(root, v.x, 0, v.z, v.yaw);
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
  return { root, update };
}
