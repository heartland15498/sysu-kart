import * as T from 'three';
import { canvasMap, mesh, triangles } from './primitives.js';
import { randomSource } from '../course.js';

function slabMap() {
  const rand = randomSource(2017);
  return canvasMap(
    512,
    512,
    (g) => {
      g.fillStyle = '#766f62';
      g.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 8; i++) {
          const x = i * 64,
            y = j * 64,
            c = 163 + Math.floor(rand() * 14);
          g.fillStyle = 'rgb(' + [c, c - 3, c - 7] + ')';
          g.fillRect(x, y, 63.17, 63.26);
          g.fillStyle = '#f0e8d386';
          g.fillRect(x, y, 1, 63);
          g.fillRect(x, y, 63, 1);
        }
      const im = g.getImageData(0, 0, 512, 512);
      for (let i = 0; i < im.data.length; i += 4) {
        const v = (rand() + rand() - 1) * 29;
        im.data[i] += v;
        im.data[i + 1] += v;
        im.data[i + 2] += v;
      }
      g.putImageData(im, 0, 0);
    },
    true
  );
}

export function walks(root, data, near) {
  const mat = new T.MeshLambertMaterial({ map: slabMap(), side: T.DoubleSide });
  const pos = [],
    idx = [],
    uv = [];
  // Use world-space UVs so adjacent tiles and intersections stay aligned.
  function quad(x, z, u, v, width, level) {
    const len = Math.hypot(x - u, z - v);
    if (len < 0.01) return;
    const dx = (u - x) / len,
      dz = (v - z) / len;
    const k = pos.length / 3;
    for (const [a, b, side] of [
      [x - dx * 0.12, z - dz * 0.12, 1],
      [x - dx * 0.12, z - dz * 0.12, -1],
      [u + dx * 0.12, v + dz * 0.12, -1],
      [u + dx * 0.12, v + dz * 0.12, 1],
    ]) {
      const X = a - (side * dz * width) / 2,
        Z = b + (side * dx * width) / 2;
      pos.push(X, level, Z);
      uv.push((X * 0.98 + Z * 0.198) / 5.14, (Z * 0.98 - X * 0.198) / 5.14);
    }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  for (const collection of [data.roads, data.paths]) {
    for (const path of collection)
      for (let j = 1; j < path.length; j++) {
        const [x, z] = path[j - 1],
          [u, v] = path[j];
        if (!near(x, z) && !near(u, v)) continue;
        const mx = (x + u) * 0.5,
          mz = (z + v) * 0.5;
        const axis =
          mz > -451 && mz < 219 && Math.abs(mx + 0.2 * mz - 12.6) < 27 && Math.abs(z - v) > Math.abs(x - u) * 2.5;
        if (mz > 195 && mz < 255 && mx > -60 && mx < 0) continue;
        if (mz > -111 && mz < -30 && mx < -100 && mx > -246) continue;
        const road = collection === data.roads;
        quad(x, z, u, v, road ? 5.78 : axis ? 4.14 : 2.58, road ? -0.042 : -0.054);
      }
  }
  // The east–west cross walk, the museum forecourt and the approach around the apse.
  quad(-188, -76, -21, -42.78, 4.31, -0.024);
  quad(-24, -43.45, 121, -13.75, 3.4, -0.021);
  quad(20.8, -55.16, 2, 45.51, 3.5, -0.042);
  quad(-39.3, 248, -55, 206, 4.33, -0.033);
  quad(-39.3, 248, -7.5, 213, 4.33, -0.033);
  quad(-49.63, 165, -0.12, 174.5, 4.77, -0.035);
  quad(-49.56, 165, -54.82, 206, 4.62, -0.033);
  quad(-0.46, 174.88, -7.5, 213, 4.6, -0.033);
  quad(-55.2, -64, -59.43, -29, 2.63, -0.043);
  quad(-10, 36, -109.5, 15.82, 4.03, -0.048);
  quad(104.89, 33.31, 145.1, 41.6, 15.31, -0.035);
  quad(62.83, 27, 59.64, 41.6, 12.23, -0.031);
  quad(59.54, 41.6, 56, 53, 4.6, -0.031);
  quad(-31, 213, -35, 233, 4.1, -0.07);
  quad(165, -22, 52, -42, 4.1, -0.049);
  quad(-45.7, -43.8, -51.69, -5.54, 2.66, -0.022);
  mesh(root, triangles(pos, idx, uv), mat).receiveShadow = true;
  return mat;
}
