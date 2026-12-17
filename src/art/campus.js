import * as T from 'three';
import { group, mesh, block, paint, TAU, polygon, stamps, bakeSolids } from './primitives.js';
import { grassMaterial, facadeMap, waterMaterial } from './surfaces.js';
import { landmarks } from './landmarks.js';
import { randomSource } from '../course.js';

function inside(poly, x, z) {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [x1, z1] = poly[i],
      [x2, z2] = poly[j];
    if (z1 > z !== z2 > z && x < ((x2 - x1) * (z - z1)) / (z2 - z1) + x1) odd = !odd;
  }
  return odd;
}

function buildIndex(course) {
  const bins = new Map();
  const key = (x, z) => Math.floor(x / 24) * 1000 + Math.floor(z / 24);
  for (let i = 0; i < course.length; i += 2.3) {
    const { x, z } = course.sample(i);
    const id = key(x, z);
    if (!bins.has(id)) bins.set(id, []);
    bins.get(id).push([x, z]);
  }
  return (x, z) => {
    let best = Infinity;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const list = bins.get(key(x, z) + i * 1000 + j);
        if (list) for (const [u, v] of list) best = Math.min(best, (u - x) ** 2 + (v - z) ** 2);
      }
    return Math.sqrt(best);
  };
}

// Ground outlines are retained instead of approximating long halls with axis-aligned boxes.
function classroom(parent, poly, height, skin, rand) {
  const coords = [],
    uv = [],
    idx = [];
  const walls = height - 0.3;
  for (let k = 1; k < poly.length; k++) {
    const [x, z] = poly[k - 1],
      [u, v] = poly[k],
      n = coords.length / 3;
    const span = Math.hypot(u - x, v - z);
    if (span < 0.1) continue;
    coords.push(x, 0, z, u, 0, v, u, walls, v, x, walls, z);
    const cells = Math.max(1, Math.round(span / 3.76));
    const floors = Math.round(height / 3.89);
    uv.push(0, 0, cells, 0, cells, floors, 0, floors);
    idx.push(n, n + 1, n + 2, n + 2, n + 3, n);
  }
  if (!idx.length) return;
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const facade = mesh(parent, geo, skin);
  facade.castShadow = facade.receiveShadow = true;
  const tiled = height < 17 && rand() < 0.75;
  const roof = polygon(parent, poly, walls, tiled ? 0x307164 : 0xc6bc9f);
  roof.castShadow = true;
  if (poly.length > 11) return;
  let max = 0,
    yaw = 0;
  for (let j = 1; j < poly.length; j++) {
    const [x, z] = poly[j - 1],
      [u, v] = poly[j];
    const len = Math.hypot(u - x, v - z);
    if (len > max) {
      max = len;
      yaw = Math.atan2(z - v, u - x);
    }
  }
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const X = poly.map(([x, z]) => x * c - z * s),
    Z = poly.map(([x, z]) => x * s + z * c);
  const w = Math.max(...X) - Math.min(...X),
    d = Math.max(...Z) - Math.min(...Z);
  const a = (Math.max(...X) + Math.min(...X)) / 2,
    b = (Math.max(...Z) + Math.min(...Z)) / 2;
  if (w < 6 || d < 6 || d > 32) return;
  const g = group(parent, a * c + b * s, height, b * c - a * s, yaw);
  block(g, 0xffe7c1, 0, -0.38, 0, w + 0.54, 0.45, d + 0.54);
  if (tiled) {
    const rise = Math.min(d * 0.21, 4.2),
      cover = Math.hypot(d / 2 + 0.5, rise);
    for (const side of [-1, 1]) {
      block(g, 0x2e695e, 0, rise * 0.5, side * (d / 4 + 0.25), w + 0.99, 0.32, cover).rotation.x =
        side * Math.atan2(rise, d / 2 + 0.5);
    }
    block(g, 0x508980, 0, rise, 0, w + 1.48, 0.36, 0.52);
  } else block(g, 0xbdada1, 0, 0.09, 0, w + 0.78, 0.39, d + 0.78);
}

export function campus(scene, data, course) {
  const root = group(scene);
  const rand = randomSource(3309);
  const within = buildIndex(course);
  const { add, finish } = stamps(root);
  const low = course.index === 0;
  const near = (x, z) => x > -330 && x < (low ? 270 : 720) && z > -452 && z < 426;
  const time = { value: 0 };
  const lawn = mesh(root, new T.PlaneGeometry(2100, 2100), grassMaterial(), 80, -0.117, 0);
  lawn.rotation.x = -Math.PI / 2;
  lawn.receiveShadow = true;
  const lakePaint = waterMaterial(time);
  for (const poly of data.water) {
    const water = polygon(root, poly, -0.066, lakePaint);
    water.receiveShadow = true;
    for (let i = 1; i < poly.length; i++) {
      const [x, z] = poly[i - 1],
        [u, v] = poly[i];
      const gap = Math.hypot(u - x, v - z);
      add('box', 0xc1ac84, (x + u) / 2, -0.03, (z + v) / 2, 0.77, 0.32, gap + 0.3, Math.atan2(u - x, v - z));
    }
  }
  for (const [list, width, tone] of [
    [data.roads, 5.7, 0xacaa9c],
    [data.paths, 2.6, 0xd1c19f],
  ]) {
    for (const pts of list)
      for (let j = 1; j < pts.length; j++) {
        const [x, z] = pts[j - 1],
          [u, v] = pts[j];
        if (!near(x, z) && !near(u, v)) continue;
        const length = Math.hypot(x - u, z - v);
        if (length < 0.23) continue;
        add(
          'box',
          tone,
          (x + u) / 2,
          width === 5.7 ? -0.133 : -0.149,
          (z + v) / 2,
          width,
          0.19,
          length + 0.36,
          Math.atan2(x - u, z - v)
        );
      }
  }
  // Lawn and stadium markings. Keep the texture in world coordinates across adjoining fields.
  const turf = lawn.material.map.clone();
  turf.repeat.set(1 / 14, 1 / 14);
  const fieldMaterials = [paint(turf, 0, { color: 0xf7ffc1 }), paint(turf, 0, { color: 0xc0ebc2 })];
  for (const [j, p] of data.greenAndSport.entries()) {
    if (!p.length || !near(...p[0])) continue;
    const surf = polygon(root, p, -0.103, fieldMaterials[j % 3 ? 0 : 1]);
    surf.receiveShadow = true;
  }
  const field = group(root, 303, 0, 236, -0.096);
  for (let i = 0; i < 4; i++) {
    const oval = mesh(
      field,
      new T.RingGeometry(0.78 + i * 0.055, 0.837 + i * 0.055, 64),
      i === 3 ? 0xd58451 : 0xc36c45,
      0,
      -0.086 + i * 0.001,
      0
    );
    oval.scale.set(85, 47, 1);
    oval.rotation.x = -Math.PI / 2;
    oval.receiveShadow = true;
  }
  const facades = [0, 1, 2, 3].map((n) => paint(facadeMap(n), 0, { side: T.DoubleSide }));
  const reserved = Object.values(data.landmarks)
    .filter((p) => p[0]?.length)
    .map((p) => p[0]);
  for (const pts of data.buildings) {
    const [x, z] = pts[0];
    if (!near(x, z) || pts.length < 4 || reserved.some(([a, b]) => pts.some(([u, v]) => a === u && b === v)))
      continue;
    const size = Math.abs(T.ShapeUtils.area(pts.map(([x, z]) => new T.Vector2(x, z))));
    if (size < 34) continue;
    const historic = Math.abs(x) < 140 && z < 280;
    const floor = (historic ? 2 : 3) + Math.floor(rand() * (historic ? 2 : 4));
    const kind = historic ? (rand() > 0.76 ? 1 : 0) : Math.floor(rand() * 4);
    classroom(root, pts, floor * 3.88, facades[kind], rand);
  }
  landmarks(root);
  // A southern Chinese skyline seen above the tree canopy.
  for (let i = 0; i < 84; i++) {
    const a = (TAU * i) / 84,
      r = 460 + rand() * 100;
    const x = 40 + Math.cos(a) * (r + (low ? 0 : 340)),
      z = Math.sin(a) * r;
    const h = 40 + rand() ** 2 * 110;
    add('box', i % 3 === 0 ? 0x78a7b7 : 0xa9bdc7, x, h / 2, z, 21 + rand() * 26, h, 28, a);
  }
  function palm(x, z, h) {
    add('stem', 0x805334, x, h * 0.49, z, 0.29, h, 0.29);
    for (let i = 0; i < 9; i++) add('stem', 0xb48253, x, h * 0.96 - i * 0.48, z, 0.29, 0.125, 0.29);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4 + x,
        slope = i < 7 ? 0.34 : 0.9;
      const r = h * (i < 7 ? 0.43 : 0.355);
      const color = [0x3b8b36, 0x59a332, 0x287440, 0x8eb134][i % 4];
      for (let k = 0; k < 3; k++) {
        const t = (k + 0.5) / 3;
        const f = r * t;
        const y = h + f * (slope - t * 0.71);
        add(
          'ball',
          color,
          x + Math.sin(a) * f,
          y,
          z + Math.cos(a) * f,
          ((k === 2 ? 0.36 : 0.55) * h) / 9,
          0.135,
          r * 0.259,
          a,
          Math.atan(1.42 * t - slope)
        );
      }
    }
  }
  function banyan(x, z, height, blossom) {
    const trunk = Math.max(0.29, height * 0.049);
    const canopy = (shape, color, u, y, v, w, h, d, yaw, pitch = 0, roll = 0) => {
      // Keep the underside above the high chase camera wherever a crown overhangs the road.
      const radius = Math.max(w, h, d);
      const nearRoad = within(u, v) < radius + 4.65;
      const lift = nearRoad ? Math.max(0, 5.87 + radius - y) : 0;
      add(shape, color, u, y + lift, v, w, h, d, yaw, pitch, roll);
    };
    add('stem', 0x73523b, x, height * 0.241, z, trunk, height * 0.514, trunk);
    const palette = blossom
      ? [0xdb4c31, 0xf46f41, 0xee7046, 0xff9354, 0xfdc158]
      : rand() > 0.5
        ? [0x206449, 0x3f823b, 0x65a634, 0x9bc540, 0x9cc949]
        : [0x1b6052, 0x267345, 0x468f46, 0x6aac41, 0x91bf42];
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5 + x * 0.88;
      const sx = Math.sin(a),
        sz = Math.cos(a);
      add(
        'stem',
        0x71533f,
        x + sx * height * 0.106,
        height * 0.454,
        z + sz * height * 0.106,
        trunk * 0.49,
        height * 0.414,
        trunk * 0.55,
        a,
        0.65
      );
      add('stem', 0x815532, x + sx * trunk, 0.31, z + sz * trunk, trunk * 0.41, 1.24, trunk * 0.45, a, -0.79);
    }
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4 + z;
      const ring = i < 7 ? 0.322 : i < 12 ? 0.202 : 0.024;
      const y = i < 7 ? 0.603 : i < 12 ? 0.81 : 0.94;
      const r = height * (0.202 + rand() * 0.147);
      const u = x + Math.sin(a) * height * ring,
        v = z + Math.cos(a) * height * ring;
      canopy(
        'leaf',
        palette[Math.min(4, Math.floor(i / 4 + rand()))],
        u,
        height * (y + rand() * 0.11),
        v,
        r,
        r * 0.78,
        r * 1.02,
        a,
        0,
        rand() - 0.5
      );
      if (i < 7)
        canopy(
          'ball',
          palette[(i % 3) + 1],
          u + Math.sin(a) * r * 0.8,
          height * y,
          v + Math.cos(a) * r * 0.8,
          r * 0.52,
          r * 0.47,
          r * 0.57,
          a
        );
    }
  }
  const clear = (x, z) => !data.water.some((p) => inside(p, x, z)) && !data.buildings.some((p) => inside(p, x, z));
  for (let i = 0; i < (low ? 370 : 660); i++) {
    const x = -280 + rand() * (low ? 548 : 953),
      z = -401 + rand() * 774;
    if (within(x, z) < 14.5 || !clear(x, z)) continue;
    if (z < 232 && z > -290 && Math.abs(x + z * 0.199 - 10) < 42) continue;
    if (x > 204 && x < 400 && z > 82) continue;
    if (x > 386 && x < 555 && z > 64 && z < 224) continue;
    banyan(x, z, 8.6 + rand() * 9.7, rand() < 0.045);
  }
  let row = 0;
  for (let s = 5; s < course.length; s += 11.2, row++) {
    for (const side of [-1, 1]) {
      const { x, z } = course.sample(s, side * (8.9 + rand() * 2.9));
      if (Math.abs(x + z * 0.191 - 10) < 19 && z > 78 && z < 209) continue;
      if (within(x, z) < 7.7 || !clear(x, z)) continue;
      if (Math.hypot(x - 17, z + 35) < 10) continue;
      // Preserve the sightline over the lake and along the final approach to the gate.
      if (!low && s > 948 && s < 1338 && side < 0) continue;
      if (s > course.length - 22 || s < 14) continue;
      if ((Math.abs(x + z * 0.19 - 10) < 27 && z < 165 && z > -268) || row % 9 === 3) {
        palm(x, z, 8 + rand() * 4);
      } else if (rand() < 0.82) banyan(x, z, 7.65 + rand() * 4.4, row % 11 === 5);
    }
  }
  // A line of palms flanks the approach to the hall.
  for (let j = 0; j < 6; j++)
    for (const e of [-1, 1]) {
      const z = 164 - j * 14;
      palm(4.72 - z * 0.162 + e * 11, z, 10.7 + rand() * 3.2);
    }
  for (let s = 2; s < course.length; s += 2.8)
    for (const side of [-1, 1]) {
      if (rand() > 0.7) continue;
      const { x, z, yaw } = course.sample(s, side * (6.81 + rand() * 1.7));
      if (within(x, z) < 6.6 || data.water.some((p) => inside(p, x, z))) continue;
      const h = 0.44 + rand() * 0.34;
      add('ball', rand() > 0.5 ? 0x5aa638 : 0x81b63d, x, 0.12, z, 0.93, h, 1.76, yaw);
      for (let j = 0; j < 4; j++) {
        add(
          'ball',
          [0xffed8c, 0xf97642, 0xf05e72, 0xfffbf1][Math.floor(s / 20) % 4],
          x + rand() - 0.5,
          h - 0.03,
          z + (rand() - 0.5) * 1.6,
          0.142,
          0.137,
          0.135
        );
      }
    }
  finish();
  bakeSolids(root, 76);
  root.traverse((obj) => {
    if (obj.isMesh && obj.material.map && obj.material.isMeshLambertMaterial) obj.receiveShadow = true;
  });
  return { root, time };
}
