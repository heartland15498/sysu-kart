import { walks } from './walkways.js';
import { gardenLight } from './lightmaps.js';
import { streets } from './streets.js';
import { waterside } from './east.js';
import { anchors } from './heritage.js';
import * as T from 'three';
import { garden } from './grove.js';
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
  for (const f of Object.values(course.segments))
    for (let i = 0; i < f.length; i += 1.25) {
      const { x, z, half, left, right } = course.surface(f.id, i);
      const id = key(x, z);
      if (!bins.has(id)) bins.set(id, []);
      bins.get(id).push([x, z, Math.max(0, left - 3.6, right - 3.6, f.id === 'lower' ? 1.7 : 0)]);
    }
  return (x, z) => {
    let best = Infinity;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const list = bins.get(key(x, z) + i * 1000 + j);
        if (list)
          for (const [u, v, extra] of list)
            best = Math.min(best, Math.max(0, Math.hypot(u - x, v - z) - extra));
      }
    return best;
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

export function campus(scene, data, course, alternate) {
  const root = group(scene);
  const buildingsRand = randomSource(3309);
  const rand = randomSource(455102);
  const distanceA = buildIndex(course),
    distanceB = alternate ? buildIndex(alternate) : distanceA;
  const within = (x, z) => Math.min(distanceA(x, z), distanceB(x, z));
  const { add, finish } = stamps(root);
  const low = course.index === 0;
  const near = (x, z) => x > -330 && x < (low ? 270 : 720) && z > -452 && z < 426;
  const time = { value: 0 };
  const lawn = mesh(root, new T.PlaneGeometry(2100, 2100), grassMaterial(), 80, -0.117, 0);
  lawn.rotation.x = -Math.PI / 2;
  lawn.receiveShadow = true;
  const lakePaint = waterMaterial(time);
  for (const poly of data.water) {
    if (poly.some(([x, z]) => x > 416 && x < 541 && z > 111 && z < 179)) waterside(root, poly, time);
    else polygon(root, poly, -0.066, lakePaint).receiveShadow = true;
    for (let i = 1; i < poly.length; i++) {
      const [x, z] = poly[i - 1],
        [u, v] = poly[i];
      const gap = Math.hypot(u - x, v - z);
      if (within(x, z) < 7 || within(u, v) < 7) continue;
      add('box', 0xc1ac84, (x + u) / 2, -0.03, (z + v) / 2, 0.77, 0.32, gap + 0.3, Math.atan2(u - x, v - z));
    }
  }
  const walkingMat = walks(root, data, near);
  // Lawn and stadium markings. Keep the texture in world coordinates across adjoining fields.
  const turf = lawn.material.map.clone();
  turf.repeat.set(1 / 14, 1 / 14);
  const fieldMaterials = [paint(turf, 0, { color: 0xf7ffc1 }), paint(turf, 0, { color: 0xc0ebc2 })];
  for (const [j, p] of data.greenAndSport.entries()) {
    if (!p.length || !near(...p[0])) continue;
    const surf = polygon(root, p, -0.103, fieldMaterials[j % 3 ? 0 : 1]);
    surf.receiveShadow = true;
  }
  const facades = [0, 1, 2, 3].map((n) => paint(facadeMap(n), 0, { side: T.DoubleSide }));
  const reserved = Object.values(data.landmarks)
    .filter((p) => p[0]?.length)
    .map((p) => p[0]);
  for (const [id, pts] of data.buildings.entries()) {
    if (anchors[id]) continue;
    const [x, z] = pts[0];
    if (x < -135 && x > -268 && z < -38 && z > -179) continue;
    if (!near(x, z) || pts.length < 4 || reserved.some(([a, b]) => pts.some(([u, v]) => a === u && b === v)))
      continue;
    const size = Math.abs(T.ShapeUtils.area(pts.map(([x, z]) => new T.Vector2(x, z))));
    if (size < 34) continue;
    const historic = Math.abs(x) < 140 && z < 280;
    const floor = (historic ? 2 : 3) + Math.floor(buildingsRand() * (historic ? 2 : 4));
    const kind = historic ? (buildingsRand() > 0.76 ? 1 : 0) : Math.floor(buildingsRand() * 4);
    classroom(root, pts, floor * 3.88, facades[kind], buildingsRand);
  }
  landmarks(root);
  const isWater = (x, z) => data.water.some((poly) => inside(poly, x, z));
  const inBuilding = (x, z) => data.buildings.some((poly) => inside(poly, x, z));
  const clear = (x, z) => !isWater(x, z) && !inBuilding(x, z);
  const sightlines = [course, alternate]
    .filter(Boolean)
    .flatMap((c) => [
      ...c.pads
        .filter((b) => b.kind === 'ramp')
        .flatMap((b) => Array.from({ length: 13 }, (_, i) => c.surface(b.seg, b.u - 5 + 5 * i))),
      ...c.junctions.flatMap((j) => [0, 6, 12, 18].map((d) => c.sample(j.sign - d))),
    ]);
  const trees = garden(
    root,
    add,
    within,
    (x, z) => clear(x, z) && !sightlines.some((a) => (a.x - x) ** 2 + (a.z - z) ** 2 < 13 ** 2)
  );
  // South of the hall: paired royal palms and the pink canopy above the approach.
  for (const e of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      trees.palm(
        -31.7 - e * (4.6 + j * 3.7),
        217.8 - e * (4.6 + j * 3.7) * 0.16 - j * 1.28,
        14.7 + rand() * 2.5
      );
    for (let j = 0; j < 4; j++) {
      const z = 264 + j * 14;
      trees.addRow(6.9 - z * 0.19 + e * 6.8, z, 11.4 + rand() * 2.3, -e * 1.55, true);
    }
  }
  for (let j = 0; j < 6; j++) {
    const x = -31 + (j - 2.5) * 4.05,
      rise = 17.8 + rand() * 2;
    if (j === 1 || j === 4) trees.palm(x, 203 + 0.155 * (x + 31), rise);
  }
  // Yixian is two avenues either side of a long series of lawns. Leave openings at
  // the east/west paths, the pavilion, the two flagpoles and both ends of the hall.
  function crossPath(z) {
    return [-260, -209, -158, -121, -61, -34, 24, 70, 112, 167].some((q) => Math.abs(q - z) < 3.42);
  }
  for (const lane of [-1, 1]) {
    for (const e of [-1, 1]) {
      for (let j = 0; j < 39; j++) {
        const z = -283 + 11.83 * j + (e === -1 ? 2.4 : 0) + rand() * 2.45;
        const center = lane === -1 ? -10.69 - z * 0.2 : 35.13 - z * 0.205;
        const x = center + e * (5.62 + rand() * 0.79);
        if (crossPath(z)) continue;
        if (z > 111 && z < 185 && e === -lane) continue;
        if ((Math.abs(z + 35) < 13 || Math.abs(z - 47) < 11) && e === -lane) continue;
        if (z > 149 && z < 186) continue;
        trees.addRow(x, z, 12.5 + rand() * 4.85, -e * 1.57 + rand() * 0.44, false);
      }
    }
  }
  // Preserve the dense arch of foliage on both arms without planting on a cross street.
  for (let j = 0; j < 11; j++)
    for (const side of [-1, 1]) {
      const z = -228 + 36 * j;
      const x = 2.9 - z * 0.199 + side * (10.4 + rand() * 4.8);
      if (z < -63 && rand() > 0.55) trees.addRow(x, z, 14 + rand() * 3, -side * 1.5);
    }
  for (let n = 0; n < 8; n++)
    for (const e of [-1, 1]) {
      const z = 119.5 + n * 9.85,
        x = 6.5 - z * 0.184 + e * (18.2 + rand() * 1.66);
      trees.addRow(x, z, 12.3 + rand() * 2.5, e * 1.48);
    }
  // Campus buildings are revealed through gaps, not screened by a continuous hedge.
  for (let s = 157; s < course.length; s += 10.74)
    for (const side of [-1, 1]) {
      if (s > (low ? 546 : 1800) && s < (low ? 973 : 2054)) continue;
      const { x, z, yaw } = course.sample(s + rand() * 2.6, side * (5.25 + rand() * 1.77));
      if (!low && s > 755 && s < 956 && side === -1 && s < 859) continue;
      if (!low && s > 949 && s < 1359 && side === -1 && (s < 1015 || s > 1274 || rand() < 0.86)) continue;
      if (!low && s > 1612 && s < 1766 && side === 1) continue;
      if (z > 188 && z < 264 && x > -54 && x < -9) continue;
      if (x > 104 && x < 146 && z > 23 && z < 77) continue;
      if (x < -112 && x > -150 && z > 94 && z < 123) continue;
      if (x > 508 && x < 541 && z > 195 && z < 240) continue;
      if (x > 540 && x < 572 && z > 112 && z < 192 && side > 0 && Math.abs(x - 552) < 7) continue;
      if (rand() < 0.07) continue;
      trees.addRow(x, z, 10.86 + rand() * 4.9, yaw + side * 1.571 + rand() * 0.4, z > 191 && z < 280 && x < 63);
    }
  // Add distant masses only in front of the horizon. Use identical seed placement
  // in both layouts for the historic buildings and the main lawn.
  const distant = randomSource(1819);
  for (let j = 0; j < 545; j++) {
    const x = -254 + distant() * 952,
      z = -358 + distant() * 725;
    if (!near(x, z) || within(x, z) < 14 || (!low && x > 184 && x < 564 && z > 74 && z < 278)) continue;
    if (z < 257 && z > -288 && Math.abs(x + 0.198 * z - 10) < 48) continue;
    if (x > 204 && z > 63 && z < 307) continue;
    if (x > 101 && x < 150 && z > 27 && z < 85) continue;
    if (x > 88 && x < 197 && z > -136 && z < 46) continue;
    if (x < -101 && x > -263 && z > -158 && z < 4) continue;
    if (x > -202 && x < 177 && z < -5 && z > -106) continue;
    if (x > 185 && z < 0 && low) continue;
    if (trees.valid(x, z, 12, 9.6))
      trees.banyan(x, z, 11.7 + distant() * 6.4, distant() * TAU, distant() < 0.04, false);
  }
  for (const [x, z] of [
    [-36, -18],
    [-27, -62],
    [-40, -68],
    [-62, -81],
    [-83, -68],
    [-75, -29],
    [-38, -24],
    [62, 1],
    [89, 7],
    [89, 46],
    [112, 12],
    [105, -17],
    [52, -24],
    [60, -62],
    [82, -47],
  ]) {
    if (trees.valid(x, z, 5.47, 6.3)) trees.banyan(x, z, 11.8 + rand() * 3.7, rand() * TAU, false, true);
  }
  for (const [x, z, h] of [
    [457, 111, 14],
    [441, 95, 11],
    [433, 105, 13],
    [478, 82, 14],
    [494, 193, 11],
    [541, 90, 11],
    [418, 160, 10],
    [480, 182, 10],
    [434, 184, 11],
    [417, 146, 12],
    [414, 138, 13],
    [532, 180, 13],
    [570, 185, 13],
    [561, 209, 14],
    [574, 253, 14],
    [562, 242, 17],
  ]) {
    if (trees.valid(x, z, 5, 4.6)) trees.banyan(x, z, h, rand() * TAU, false, true);
  }
  for (let j = 0; j < 10; j++) {
    const x = 302.5 + j * 10.98,
      z = 176.1 + (x - 307) * 0.189;
    if (trees.valid(x, z, 4.79, 3.3)) trees.palm(x, z, 11.41 + rand() * 3);
  }
  for (let i = 0; i < 10; i++) {
    const x = 315 + i * 9.83,
      z = 83.6 - (x - 315) * 0.08;
    if (trees.valid(x, z, 4.86, 3.3)) trees.palm(x, z, 10.6 + rand() * 3.06);
  }
  for (const [x, z, h] of [
    [449, 111, 11],
    [463, 114, 11],
    [469, 90, 9],
    [438, 86, 15],
    [465, 78, 14],
    [536, 117, 12],
    [479, 86, 13],
    [416, 170, 13],
    [485, 184, 12],
    [546, 189, 11],
    [461, 180, 13],
    [546, 244, 14],
    [501, 225, 12],
    [-73, 92, 14],
    [-102, 19, 11],
    [-141, -96, 13],
    [-134, -35, 12],
    [-99, -76, 12],
    [-95, -35, 12],
  ]) {
    if (trees.valid(x, z, 4.95, 4.25)) trees.banyan(x, z, h, rand() * TAU, false, true);
  }
  for (const [x, z] of [
    [224, 277],
    [246, 285],
    [255, 288],
    [275, 294],
    [314, 293],
    [337, 297],
    [377, 291],
    [392, 277],
    [395, 250],
    [391, 219],
    [203, 227],
    [206, 242],
    [178, 258],
    [271, 84],
    [283, 95],
    [398, 241],
    [475, 273],
    [491, 259],
    [514, 266],
    [552, 260],
  ]) {
    if (trees.valid(x, z, 6.6, 5.54)) trees.banyan(x, z, 10.9 + rand() * 3.36, rand() * TAU, false, false);
  }
  // Reserve the paved area around the old octagonal hall and keep its central sightline.
  streets(root, course, within, (x, z) => trees.valid(x, z, 3.89, 0.98), add);
  trees.finish();
  finish();
  bakeSolids(root, 76);
  root.traverse((obj) => {
    if (obj.isMesh && obj.material.map && obj.material.isMeshLambertMaterial && !obj.userData.foliage)
      obj.receiveShadow = true;
  });
  const light = gardenLight(data, trees.trees);
  light.use(lawn.material);
  light.use(walkingMat);
  fieldMaterials.forEach(light.use);
  return { root, time, light };
}
