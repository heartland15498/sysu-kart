import * as T from 'three';
import { guidePoint } from '../junctions.js';
import { randomSource } from '../course.js';
import { canvasMap, mesh, triangles } from './primitives.js';

// One sheet of stencils shared by both junctions. Paint sits in the road
// lighting and retains the grain of the material underneath.
export const routeColors = {
  road: '#fffae2',
  tree: '#e1c5f3',
  grass: '#ffdb70',
  jump: '#91e0fc',
  bamboo: '#80ebbe',
};

function arrowSheet() {
  return canvasMap(768, 512, (g, w, h) => {
    for (const direction of [-1, 0, 1]) {
      g.save();
      g.translate((direction + 1.5) * 256, 0);
      if (direction < 0) g.scale(-1, 1);
      // Longitudinally extended like a road stencil, legible from a low camera.
      const path = new Path2D(
        direction
          ? 'M-81 467 L-81 268 Q-81 215 -52 174 L-10 116 L-69 69 L104 20 L83 241 L36 170 L-8 236 Q-22 257 -22 291 L-22 467 Z'
          : 'M-29 467 L-29 202 L-109 237 L0 20 L109 237 L29 202 L29 467 Z'
      );
      g.lineJoin = 'round';
      g.strokeStyle = '#30342f5c';
      g.lineWidth = 9;
      g.stroke(path);
      g.fillStyle = '#fff';
      g.fill(path);
      g.restore();
    }
    const rand = randomSource(2851);
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = '#0006';
    for (let i = 0; i < 6700; i++) g.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 6);
  });
}

export function forkMarkings(root, c) {
  const paint = new T.MeshLambertMaterial({
    map: arrowSheet(),
    side: T.DoubleSide,
    vertexColors: true,
    transparent: true,
    alphaTest: 0.06,
    opacity: 0.87,
    emissive: 0x1a1911,
    depthWrite: false,
  });
  // A set before the choice, another at the mouth, and one confirmation on
  // each branch. Nothing connects them across a speed pad or a timing gate.
  for (const j of c.junctions) {
    const pos = [],
      idx = [],
      uv = [],
      rgb = [];
    for (const [i, lane] of j.lanes.entries()) {
      const accent = new T.Color(routeColors[lane.symbol]);
      const turn = lane.arrow === '↗' ? 1 : lane.arrow === '↖' ? -1 : 0;
      for (const u of [j.paint + 5, j.start - 5.25, lane.gate + 5.25]) {
        const { seg, s, d } = guidePoint(c, j, lane, u);
        const q = c.surface(seg, s);
        const confirm = u > lane.gate;
        // A double or triple entrance is still full-width at the first set.
        // Line up with the actual gate offsets as the carriageway divides.
        const x = u === j.paint + 5 ? ((i - (j.lanes.length - 1) / 2) * 6.12) / j.lanes.length : d;
        const half = confirm ? 0.36 : 0.46;
        const length = confirm ? 0.95 : 1.21;
        if (x - half < -q.left || x + half > q.right) continue;
        if (
          c.pads.some(
            (b) =>
              b.seg === seg &&
              Math.abs(b.u - s) < b.length / 2 + length &&
              Math.abs(b.d - x) < b.width / 2 + half
          )
        )
          continue;
        const col = confirm ? 1 : turn + 1;
        const base = pos.length / 3;
        for (const along of [-1, 1])
          for (const side of [-1, 1]) {
            const dx = x + side * half,
              ds = along * length;
            pos.push(
              q.x - q.tz * dx + q.tx * ds,
              q.height + (seg === 'main' ? 0.009 : 0.032),
              q.z + q.tx * dx + q.tz * ds
            );
            uv.push((col + 0.5 + side * 0.5) / 3, 0.5 + along * 0.5);
            rgb.push(accent.r, accent.g, accent.b);
          }
        idx.push(base, base + 1, base + 3, base, base + 3, base + 2);
      }
    }
    const geo = triangles(pos, idx, uv);
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    const markings = mesh(root, geo, paint);
    markings.name = '分岔箭头 ' + j.id;
    markings.receiveShadow = true;
    markings.renderOrder = -1;
    markings.userData.cameraPass = true;
  }
}
