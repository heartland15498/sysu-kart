import * as T from 'three';
import { mesh, triangles } from './primitives.js';
import { angle } from '../course.js';

// Profile in metres, measured out from the driving boundary. A vertical face,
// a narrow chamfer and a sunlit cap. The bottom drops into the lawn.
function edging(parent, course, id, side, from, to, accent) {
  if (to - from < 1.4) return;
  const main = id === 'main';
  const profile = main
    ? [
        [0, -0.12],
        [0, 0.057],
        [0.024, 0.081],
        [0.155, 0.081],
        [0.18, 0.057],
        [0.18, -0.12],
      ]
    : [
        [0, -0.12],
        [0, 0.056],
        [0.021, 0.077],
        [0.123, 0.077],
        [0.14, 0.056],
        [0.14, -0.12],
      ];
  const pos = [],
    rgb = [],
    idx = [];
  const n = Math.ceil((to - from) / 0.54);
  // Build the cross-sections once. Every pair shares precisely the same joint
  // even at a hairpin or a changing shoulder width.
  const faceShade = [0.71, 1.14, 1, 0.89, 0.64];
  let old;
  for (let i = 0; i <= n; i++) {
    const u = from + ((to - from) * i) / n,
      q = course.surface(id, u);
    const width = (side < 0 ? q.left : q.right) + (main ? 0.13 : 0.012);
    const fade = Math.min(1, (u - from) / 1.14, (to - u) / 1.14);
    const section = profile.map(([x, h]) => {
      const d = side * (width + x);
      return [q.x - q.tz * d, q.height + (main ? 0 : 0.023) + Math.min(h, h * fade), q.z + q.tx * d];
    });
    if (old) {
      const marker = accent && i % 10 < 2;
      const color = new T.Color(marker ? accent : main ? 0xbbbaad : 0xd2cbb4);
      for (let j = 0; j < section.length - 1; j++) {
        const base = pos.length / 3;
        pos.push(...old[j], ...old[j + 1], ...section[j], ...section[j + 1]);
        const shade = faceShade[j];
        for (let corner = 0; corner < 4; corner++) {
          const k = shade * (j === 0 && corner % 2 === 0 ? 0.45 : 1);
          rgb.push(color.r * k, color.g * k, color.b * k);
        }
        if (side > 0) idx.push(base, base + 1, base + 3, base, base + 3, base + 2);
        else idx.push(base, base + 3, base + 1, base, base + 2, base + 3);
      }
    }
    old = section;
  }
  const geo = triangles(pos, idx);
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  const curb = mesh(parent, geo, new T.MeshLambertMaterial({ vertexColors: true }));
  curb.receiveShadow = true;
}

export function branchEdges(root, c, f) {
  if (f.id === 'lake') {
    // No concrete edging through the launch, air or landing zone.
    edging(root, c, 'lake', -1, 0.18, c.lip - 12, 0x498c7d);
    edging(root, c, 'lake', 1, 5.9, c.lip - 12, 0x498c7d);
    for (const side of [-1, 1])
      edging(root, c, 'lower', side, c.anchor, c.segments.lower.length - (side < 0 ? 6.7 : 9.7), 0xc27e41);
    return;
  }
  // An inner divider starts after the mouth and sinks back into the shared
  // surface before the merge. The outer edge follows the strip itself.
  for (const side of [-1, 1]) {
    const outer = side === f.side;
    edging(root, c, f.id, side, outer ? 0.6 : 1.45, f.length - (outer ? 2.1 : 5.6), 0x327e6a);
  }
}

// Keep the closed walkway legible without a barrier taller than the kart.
export function closedTurnoff(root, c, at, add) {
  edging(root, c, 'main', -1, at + 1.1, at + 12.4, 0xcaa04f);
  for (const offset of [2.1, 5.1, 8.1, 11.1]) {
    const u = at + offset;
    const q = c.sample(u, -c.surface('main', u).half - 0.44);
    add('stem', 0x334841, q.x, 0.116, q.z, 0.066, 0.446, 0.066, q.yaw);
    add('stem', 0xe3b564, q.x, 0.303, q.z, 0.062, 0.056, 0.062, q.yaw);
  }
}

export function cornerEdges(root, c, sign) {
  // Integrate the actual change in heading. Broad curves get one warning,
  // tight turns two and the large hairpin three. Don't count metres alone:
  // fast linked bends used to paint a long row of alternating arrows.
  let start = 0,
    last = 0,
    previous = -Infinity;
  for (let s = 0; s <= Math.ceil(c.length); s++) {
    const k = c.curve(s, 5);
    const valid =
      s < c.length && Math.abs(k) > 0.014 && !c.forks.some((f) => s > f.start - 16 && s < f.end + 21);
    const side = valid ? -Math.sign(k) : 0;
    if (side === last) continue;
    if (last && s - start >= 3) {
      edging(root, c, 'main', last, start - 0.57, s + 0.57);
      const turn = Math.abs(angle(c.sample(s).yaw - c.sample(start).yaw));
      const count = turn > 2.26 ? 3 : turn > 1.07 ? 2 : turn > 0.32 ? 1 : 0;
      for (let i = 0; i < count; i++) {
        const u = start + ((i + 0.39) * (s - start)) / count;
        if (u - previous < 15 || c.junctions.some((j) => Math.abs(u - j.sign) < 4)) continue;
        sign(c.sample(u, last * (c.surface('main', u).half + 0.53)), last, u);
        previous = u;
      }
    }
    last = side;
    start = s;
  }
}
