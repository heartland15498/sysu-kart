import { onAxis, fromAxis, inPlot, museumPlan, lakePalms } from '../campus-plan.js';
import { randomSource } from '../course.js';
import { TAU } from './primitives.js';

// Test the complete width of each paved segment, including its endpoints.
export function pathTest(paths) {
  const paved = paths.map(([x, z, a, b, w]) => {
    const dx = a - x,
      dz = b - z;
    return [x, z, dx, dz, dx * dx + dz * dz, (w / 2 + 0.64) ** 2];
  });
  function onPath(x, z) {
    return paved.some(([a, b, dx, dz, len, r]) => {
      const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / len));
      return (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2 < r;
    });
  }
  return onPath;
}

// Keep the shaded rows continuous on either side of the grass. Use simpler
// trees in the background, without adding detail to the racing line.
export function campusPlanting(trees, distance, clear) {
  const rand = randomSource(269441);
  const plant = (x, z, h, spacing = 8.4) => {
    if (!trees.valid(x, z, 6.72, spacing)) return;
    if (distance(x, z) > 37 && Math.abs(x + 0.2 * z - 10) > 60) trees.canopy(x, z, h, rand);
    else trees.banyan(x, z, h, rand() * TAU, false, false);
  };

  // A row of royal palms separates the east lawn from Blackstone House.
  for (let j = 0; j < 8; j++) {
    const [x, z] = onAxis(31.5 + j * 7.9, 142);
    if (trees.valid(x, z, 5.31, 3.31)) trees.palm(x, z, 13.8 + rand() * 2.75);
  }
  // Courtyard vegetation is intentionally inside the simplified outer hull.
  for (const [a, b, h] of [
    [-1, 26, 18.9],
    [11, 33, 21.4],
    [20, 24, 15.6],
    [3, 34, 14.3],
  ]) {
    const x = 159.7 + a * 0.975 - b * 0.222,
      z = -53.1 + a * 0.222 + b * 0.975;
    trees.banyan(x, z, h, rand() * TAU, false, false);
  }
  // Set the lake palms back from the water, in the strips between shore and road.
  for (const [x, z] of lakePalms) if (trees.valid(x, z, 8, 5.1)) trees.palm(x, z, 13.1 + rand() * 4.2);
  for (let i = -1; i <= 1; i++) trees.palm(101 + 6.2 * i, -442.15 + 1.25 * i, 16 + rand() * 2.72);

  for (const side of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const [x, z] = onAxis(1 + side * (21 + rand() * 2), -246 + j * 12.6);
      if (j !== 1 && j !== 5) plant(x, z, 14.9, 6);
    }
    // Use high canopies beside the north lawn, outside the racing line.
    // Do not put roots in the centre to compensate for the jump sightline.
    for (let v = -216; v < -28; v += 10.86) {
      const [x, z] = onAxis(side > 0 ? 16.06 : -14.95, v);
      if (
        clear(x, z) &&
        distance(x, z) > 6.7 &&
        !trees.trees.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 8.2 ** 2)
      )
        trees.canopy(x, z, 16.21 + rand() * 2.6, rand);
    }
    // The fountain is visible through the north bend, between two rows of trees.
    for (let v = -402; v < -277; v += 11.6)
      plant(...onAxis(side * 17.35 + rand() * 2, v), 13 + rand() * 3.7, 7.3);
    for (let v = -655; v < -583; v += 11.1)
      plant(...onAxis(side * (28 + rand() * 5), v), 12.3 + rand() * 3.2);
    for (let v = 310; v < 720; v += 10.4) plant(...onAxis(side * 8 + rand() * 3, v), 12.5 + rand() * 4.83);
    for (let u = -173; u <= 98; u += 10.8) {
      if (Math.abs(u) < 30 || Math.abs(u + 74) < 7) continue;
      const [x, z] = onAxis(u, side * (18 + rand() * 8));
      plant(x, z, 12.3 + rand() * 5.6);
    }
  }
  // Wooded edges around the lawns. The central grass ribbons, approach to
  // the museum, lake views, sports grounds and the ramp landing stay open.
  for (const [x0, z0, w, d, n] of [
    [-258, -325, 509, 670, 1240],
    [195, -150, 423, 280, 510],
    [405, 138, 170, 194, 184],
    [197, 278, 214, 58, 56],
    [-392, -151, 190, 511, 205],
    [-130, -465, 610, 329, 302],
    [-217, 280, 408, 204, 211],
    [8, -591, 244, 135, 118],
    [-184, -457, 607, 287, 389],
    [-273, -150, 504, 395, 548],
    [234, -137, 371, 189, 230],
    [392, 88, 141, 176, 88],
    [193, -469, 389, 166, 323],
    [454, -334, 203, 331, 262],
  ]) {
    for (let i = 0; i < n; i++) {
      const x = x0 + rand() * w,
        z = z0 + rand() * d;
      const [u, v] = fromAxis(x, z);
      if (Math.abs(u) < 31 && v < 302 && v > -419) continue;
      if (Math.abs(u) < 31 && v < -416) continue;
      if (v > 64 && v < 207 && u > -108 && u < -23) continue;
      if (v > 64 && v < 144 && u > 24 && u < 94) continue;
      if (Math.abs(v) < 12 && u > -170 && u < 105) continue;
      if (
        u < -100 &&
        v > -69 &&
        v < 80 &&
        museumPlan.some(([a, b, w, d]) => inPlot(u, v, [a, b, w, d, 0], 5))
      )
        continue;
      if (v > 249 && v < 308 && u > -42 && u < 44) continue;
      if (x > 99 && x < 146 && z > 39 && z < 52) continue;
      if (x > 426 && x < 465 && z > 202 && z < 261) continue;
      if (x > 429 && x < 530 && z > 165 && z < 222) continue;
      if (x > 232 && x < 303 && z > 128 && z < 171) continue;
      if (x > 0 && x < 36 && z > 119 && z < 151) continue;
      if (x > 14 && x < 114 && z > 5 && z < 54 && rand() < 0.84) continue;
      plant(x, z, 12 + rand() * 6.4, 9.6 + rand() * 2.12);
    }
  }
  // Tree belts in the 02:44 lake view. Leave gaps at the launch and the
  // water-facing entrance, and keep the edge of the pitch readable.
  for (const [x, z, dx, dz, n] of [
    [424, 116, 6.4, -0.86, 12],
    [418, 122, 0.42, 6.8, 6],
    [435, 181, 6.97, 1.18, 14],
    [431, 203, 7.64, 1.07, 12],
    [210, 181, 7.79, 0.77, 24],
    [401, 187, -0.47, 7.31, 14],
    [213, 269, 7.4, 0.75, 23],
    [-389, 194, 3.49, 7.23, 17],
    [-375, 144, 7.47, -1.92, 13],
    [-291, 334, 7.26, -1.91, 12],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = x + dx * i + rand() * 2.4,
        b = z + dz * i + rand() * 2.4;
      if (distance(a, b) < 9.11 || !trees.valid(a, b, 9, 5.35)) continue;
      if (distance(a, b) < 29) trees.banyan(a, b, 13.6 + rand() * 4.2, rand() * TAU, false, false);
      else trees.canopy(a, b, 12.4 + rand() * 6.4, rand);
    }
  }
}
