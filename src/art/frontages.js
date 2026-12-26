import { group, block, drum, beam, panel, canvasMap } from './primitives.js';
import { entryLamp, glazedEntry } from './facade-entry.js';
import { mapPlaces } from '../campus-plan.js';
import { randomSource } from '../course.js';

const numbers = Object.fromEntries(
  Object.values(mapPlaces)
    .filter((p) => p[3])
    .map((p) => [p[2], p[3]])
);
const stone = 0xbbb6a6,
  zinc = 0x667372,
  steel = 0x3d4e4c;
const residential = new Set([
  246, 247, 248, 250, 253, 255, 257, 260, 263, 265, 267, 269, 271, 273, 275, 277, 281, 287, 289, 291,
]);

function entrance(face, u, w, id) {
  const g = group(face, u, 0, 0);
  const span = Math.min(4.42, w * 0.96);
  const home = residential.has(id);
  block(g, 0x8c8270, 0, 1.68, 0.12, span + 0.18, 3.46, 0.36);
  glazedEntry(g, 0, 0.391, 0.336, span - 0.47, 2.792, 1, home ? 0x71523b : steel);
  for (const s of [-1, 1]) {
    block(g, stone, s * (span * 0.5 - 0.13), 1.72, 0.38, 0.31, 3.6, 0.51);
    block(g, 0xc7c8bd, s * (span * 0.5 - 0.13), 0.46, 0.39, 0.42, 1, 0.67);
    entryLamp(g, s * (span * 0.5 - 0.13), 2.349, 0.636);
    if (home) {
      block(g, 0xc9b398, s * span * 0.489, 1.674, 1.779, 0.228, 3.181, 0.232);
      block(g, 0x84796c, s * span * 0.489, 0.357, 1.779, 0.339, 0.662, 0.346);
    } else beam(g, zinc, [s * span * 0.39, 3.91, 0.21], [s * span * 0.39, 3.37, 1.68], 0.035);
  }
  block(g, steel, 0, 3.29, 0.98, span + 0.88, 0.17, 2.17);
  block(g, home ? 0x3e6358 : 0xb7c5b8, 0, 3.39, 0.98, span + 0.91, 0.089, 2.24);
  if (home) block(g, 0x315649, 0, 3.609, 1.028, span + 1.042, 0.196, 2.47).rotation.x = 0.178;
  block(g, 0xf6efe6, 0, 3.27, 2.11, span + 0.86, 0.103, 0.095);
  for (let i = 0; i < 3; i++)
    block(g, i % 2 ? 0xb0a790 : stone, 0, 0.05 + i * 0.14, 1.57 - i * 0.395, span + 0.48, 0.149, 0.82);
  if (numbers[id]) {
    const tag = canvasMap(256, 156, (ctx, w, h) => {
      ctx.fillStyle = '#0b5147';
      ctx.fillRect(0, 0, w, h);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#dedacc';
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = '#eeeede';
      ctx.textAlign = 'center';
      ctx.font = 'bold 35px "Microsoft YaHei"';
      ctx.fillText('中 山 大 学', 128, 48);
      ctx.font = 'bold 99px Arial';
      ctx.fillText(numbers[id], 128, 132);
    });
    panel(g, tag, span * 0.5 + 0.71, 2.18, 0.2, 0.88, 0.54);
  }
}

// Details on faces that can actually be seen from the two circuits. Local
// +Z points out of the footprint, regardless of the source winding order.
export function frontage(root, poly, walls, id, within) {
  const rng = randomSource(5173 + id * 269);
  const floors = Math.round((walls + 0.3) / 3.88);
  const story = walls / floors;
  const sign =
    poly.slice(1).reduce((sum, [x, z], j) => sum + poly[j][0] * z - poly[j][1] * x, 0) < 0 ? 1 : -1;
  const edges = [];
  for (let i = 1; i < poly.length; i++) {
    const [x, z] = poly[i - 1],
      [u, v] = poly[i],
      dx = u - x,
      dz = v - z,
      len = Math.hypot(dx, dz);
    if (len < 4.4) continue;
    const a = (x + u) / 2,
      b = (z + v) / 2;
    let distance = Infinity;
    for (let n = 0; n <= 4; n++) distance = Math.min(distance, within(x + (dx * n) / 4, z + (dz * n) / 4));
    if (distance > 36) continue;
    const yaw = Math.atan2(-dz * sign, dx * sign);
    const face = group(root, a, 0, b, yaw);
    const cols = Math.max(1, Math.round(len / 3.76)),
      bay = len / cols;
    const home = residential.has(id);
    const front =
      distance < 20 &&
      within(a + Math.sin(yaw), b + Math.cos(yaw)) < within(a - Math.sin(yaw), b - Math.cos(yaw));
    block(face, 0x857969, 0, 0.235, 0.065, len + 0.05, 0.65, 0.19);
    block(face, 0xbdb5a0, 0, 0.606, 0.137, len, 0.105, 0.13);
    block(face, 0x54433a, 0, walls - 0.53, 0.14, len, 0.093, 0.36);
    for (let j = 0; j < Math.min(floors, 6); j++) {
      const y = story * j;
      const belt = id % 3 === 1 || home;
      if (belt && j) block(face, stone, 0, y - 0.08, 0.094, len, 0.172, 0.27);
      if (distance > 27 && j > 1) continue;
      for (let k = 0; k < cols; k++) {
        const h = (k + 0.5) * bay - len / 2;
        // Exposed slab edge and an indented shadow reveal under each lintel.
        block(face, 0xb09f87, h, y + story * 0.218, 0.112, bay * 0.716, 0.095, 0.25);
        block(face, 0xe0d6bf, h, y + story * 0.24, 0.12, bay * 0.721, 0.061, 0.27);
        if (front && j === 0 && k > 0 && k % 3 === 0 && !home) {
          const u = h - bay * 0.5;
          block(face, id % 2 ? 0xc4bba7 : 0xad856c, u, walls * 0.5, 0.112, 0.312, walls, 0.342);
          block(face, stone, u, 0.48, 0.153, 0.432, 1.072, 0.448);
        }
        if (j > 0 && home) {
          block(face, 0xdae0d2, h, y + story * 0.82, 0.313, bay * 0.76, 0.09, 0.66);
          for (const e of [-1, 1])
            block(face, steel, h + bay * 0.31 * e, y + story * 0.775, 0.34, 0.044, 0.24, 0.52).rotation.x =
              -0.36;
        }
        if (front && home && j > 0 && j < 4 && k % 3 === 0 && distance > 7) {
          // Recessed balconies occur in short groups. Open gaps keep the
          // window rhythm visible from the far side of Yuandong Lake.
          const width = bay * 0.79;
          block(face, 0xbab7a4, h, y + 0.058, 0.508, width, 0.204, 1.119);
          block(face, 0x6a7a6e, h, y + 0.56, 0.977, width, 0.746, 0.085);
          block(face, 0xd2c7ab, h, y + 0.996, 0.994, width + 0.065, 0.129, 0.133);
          for (const e of [-1, 1]) {
            block(face, 0xafaa93, h + width * 0.479 * e, y + 0.563, 0.551, 0.126, 0.871, 0.972);
          }
        }
        if (j && k % 3 === 1 && rng() < 0.65 && bay > 3 && distance > 6) {
          const air = group(face, h + bay * 0.44, y + story * 0.338, 0.276);
          block(air, 0xc5c4b6, 0, 0, 0, 0.77, 0.52, 0.45);
          block(air, 0x969991, 0, 0, 0.231, 0.651, 0.42, 0.036);
          drum(air, 0x455454, -0.082, 0, 0.257, 0.184, 0.035, 14).rotation.x = Math.PI / 2;
          for (let j = -2; j <= 2; j++) block(air, 0xc1c6be, 0, j * 0.071, 0.286, 0.646, 0.017, 0.027);
          for (const e of [-1, 1]) block(air, zinc, 0.26 * e, -0.293, 0.009, 0.042, 0.05, 0.51);
        }
      }
    }
    for (const e of [-1, 1]) {
      const side = e * (len / 2 - 0.37);
      block(face, 0xbeb5a5, side, walls / 2, 0.036, 0.16, walls, 0.105);
      if (e === -1 || len > 23) {
        drum(face, 0x727870, side, walls / 2, 0.19, 0.078, walls, 7);
        for (let j = 0; j < floors; j++) drum(face, 0x3c4844, side, 0.86 + story * j, 0.19, 0.093, 0.106, 7);
        beam(face, zinc, [side, 0.31, 0.19], [side, 0.11, 0.39], 0.079);
      }
    }
    if (cols >= 3 && distance > 7.5) edges.push({ a, b, face, len, cols, bay, yaw });
  }
  const doors = edges
    .map((e) => {
      const k = Math.floor(e.cols / 2);
      const x = (k + 0.5) * e.bay - e.len / 2,
        co = Math.cos(e.yaw),
        si = Math.sin(e.yaw);
      const d = within(e.a + co * x + si * 2.5, e.b - si * x + co * 2.5);
      return { ...e, x, d };
    })
    .filter((e) => e.d > 5.6 && e.d < 32)
    .sort((a, b) => a.d - b.d);
  if (doors.length) entrance(doors[0].face, doors[0].x, doors[0].bay, id);
}
