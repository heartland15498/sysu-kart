import { axisYaw, sites, onAxis } from '../campus-plan.js';
import { randomSource } from '../course.js';
import { TAU } from './primitives.js';

// Two flower colours in the groundcover atlas. The stalks and leaves follow
// each individual crown. The dark lower leaves fill in the roots at eye level.
export function floweringSpray(g, warm) {
  const random = randomSource(warm ? 2791 : 8604);
  const petals = warm
    ? ['#c8413c', '#f1675a', '#fc9378', '#ed5d3c']
    : ['#ffe9ba', '#f7cf70', '#ffdb83', '#fff7dc'];
  const leaves = warm
    ? ['#34602e', '#44773c', '#587e37', '#7b9840']
    : ['#295731', '#397a45', '#528f51', '#95b154'];
  const flowers = [];
  for (let k = 0; k < 18; k++) {
    const x = (random() - 0.5) * 364,
      y = -(275 + random() * 152) * (1 - (x * x) / 117000);
    const start = x * 0.35,
      bend = x * 0.68 + random() * 72 - 36;
    g.strokeStyle = '#677137';
    g.lineWidth = 3.1;
    g.beginPath();
    g.moveTo(start, 3);
    g.quadraticCurveTo(bend, y * 0.42, x, y);
    g.stroke();
    for (let i = 0; i < 16; i++) {
      const t = i / 17;
      const a = (i % 2 ? 1 : -1) * (0.49 + random() * 0.99);
      const h = 41 + random() * 49;
      const w = h * (0.22 + random() * 0.13);
      g.save();
      g.translate(start * (1 - t) ** 2 + 2 * bend * t * (1 - t) + x * t * t, y * t * (0.84 + 0.16 * t));
      g.rotate(a);
      g.fillStyle = leaves[Math.floor(random() * 3 + t)];
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(-w, -h * 0.24, -w, -h * 0.78, 0, -h);
      g.bezierCurveTo(w, -h * 0.78, w, -h * 0.21, 0, 0);
      g.fill();
      g.fillStyle = '#ddf1a624';
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(w, -h * 0.48, 0, -h);
      g.fill();
      g.restore();
    }
    if (k % 3) flowers.push([x, y, 16 + random() * 22]);
  }
  for (const [x, y, radius] of flowers) {
    const count = warm ? 10 : 6;
    for (let k = 0; k < count; k++) {
      const t = 2.4 * k,
        a = radius * Math.sqrt(random()),
        r = 7 + random() * 8;
      g.save();
      g.translate(x + Math.sin(t) * a, y + Math.cos(t) * a * 0.74);
      g.rotate(t);
      g.fillStyle = petals[Math.floor(random() * petals.length)];
      for (let j = 0; j < 5; j++) {
        g.rotate(TAU / 5);
        g.beginPath();
        g.ellipse(0, -r * 0.52, r * 0.37, r * 0.54, 0, 0, TAU);
        g.fill();
      }
      g.fillStyle = warm ? '#ffd679' : '#af673a';
      g.beginPath();
      g.arc(0, 0, r * 0.27, 0, TAU);
      g.fill();
      g.restore();
    }
  }
}

// Formal beds retain their surveyed positions, leaving the four stairs and
// paths clear. Everything shares the same spatial batches as the grass.
export function formalBorders(add, within) {
  const random = randomSource(4721);
  const plant = (id, x, z, h, w, yaw, base = 0.145) => {
    if (within(x, z) < 4.25 + w * 0.55) return;
    const variation = (random() - 0.5) * 1.12;
    for (const a of [yaw + variation, yaw + Math.PI * 0.5 + variation])
      add(id, x, base, z, w, h, a, 0xfff8ec, 0.06 + random() * 0.12);
  };
  for (const [v, r, height] of [
    [-69, 7.07, 0.92],
    [182, 1.61, 0.57],
  ]) {
    const count = Math.ceil((TAU * r) / 0.39);
    for (let j = 0; j < count; j++) {
      const a = (j * TAU) / count,
        [x, z] = onAxis(Math.sin(a) * r, v + Math.cos(a) * r);
      plant(Math.cos(a * 4) > 0.54 ? 1 : 4, x, z, height + random() * 0.12, 0.82, axisYaw + a);
    }
  }
  const [cx, cz] = sites.岭南喷泉;
  for (let j = 0; j < 8; j++) {
    const a = axisYaw + ((j + 0.5) * TAU) / 8,
      co = Math.cos(a),
      si = Math.sin(a);
    for (let k = -12; k <= 12; k++) {
      const x = k * 0.357,
        z = 15.14 + 0.16 * Math.cos(k * 0.35) + (random() - 0.5) * 0.16;
      const h = 0.82 + 0.18 * Math.cos(k * 0.45) ** 2 + random() * 0.13;
      plant(Math.abs(k) < 3 ? 1 : 4, cx + x * co + z * si, cz - x * si + z * co, h, 0.91, a, 0.43);
    }
  }
}

// Distinct planting at selected bends. The lane centre is queried at build
// time, so the clusters can follow an adjusted course. No kerb-length strips.
export function bendBorders(course, alternate, within, clear, clump) {
  const random = randomSource(47943);
  const zones = [
    // Approach to the red halls and the western bends.
    [19, -1, 7, 1],
    [73, 1, 6, 4],
    [130, -1, 9, 1],
    [168, 1, 9, 4],
    [226, -1, 10, 4],
    [252, -1, 6, 4],
    [317, -1, 11, 1],
    [341, 1, 6, 1],
    [397, 1, 9, 4],
    [434, -1, 7, 4],
    [463, -1, 10, 4],
    [503, 1, 7, 4],
    [545, 1, 8, 1],
    // Kangle Road, stadium, turn back from the east lake.
    [679, 1, 9, 1],
    [738, -1, 6, 1],
    [813, -1, 6, 4],
    [858, 1, 11, 1],
    [948, -1, 10, 1],
    [982, 1, 10, 4],
    [1019, 1, 10, 4],
    [1102, -1, 8, 1],
    [1145, 1, 7, 4],
    [1186, 1, 9, 4],
    [1265, -1, 7, 1],
    [1317, 1, 9, 1],
    [1388, -1, 9, 1],
    [1466, -1, 10, 1],
    [1517, 1, 9, 4],
    [1593, 1, 8, 4],
    [1660, -1, 8, 1],
    [1718, 1, 8, 1],
    // Shared approach to the fountain.
    [1850, 1, 7, 1],
    [1920, -1, 8, 1],
    [2000, 1, 7, 4],
    [2063, 1, 9, 4],
    [2140, 1, 8, 4],
    [2195, -1, 8, 1],
    [2281, 1, 6, 4],
  ];
  const short = [
    [605, -1, 8, 1],
    [672, 1, 7, 1],
    [698, -1, 8, 1],
  ];
  function bed(lane, [s, side, len, id]) {
    if (!lane || s >= (lane.surveyLength ?? lane.length)) return;
    s = lane.station?.(s) ?? s;
    const gap = 5.7 + random() * 1.4;
    const n = Math.ceil(len / 0.48);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        x = s + len * (t - 0.5),
        shape = Math.sin(Math.PI * t);
      const d = gap - 0.69 * shape + 0.28 * Math.sin(t * 7.5);
      for (let k = 0; k <= 1; k++) {
        if (k && shape < 0.42) continue;
        const q = lane.sample(x + random() * 0.32, side * (d + random() * 0.25 + k * 0.66));
        if (within(q.x, q.z) < 4.98 || !clear(q.x, q.z)) continue;
        const h = (k ? 0.61 : 0.43) + 0.27 * shape + random() * 0.16;
        clump(k ? 3 : i % 6 === 1 ? 2 : id, q.x, q.z, h, k ? 1.42 : 1.03, 3);
      }
    }
  }
  if (course.index) for (const row of zones) bed(course, row);
  const hall = course.index ? alternate : course;
  for (const row of short) bed(hall, row);
}
