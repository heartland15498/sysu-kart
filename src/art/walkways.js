import * as T from 'three';
import { mesh, triangles } from './primitives.js';
import { repeatPhoto } from './textures.js';

export function walks(root, paths, near) {
  const mat = new T.MeshLambertMaterial({ map: repeatPhoto('pavers', 2), side: T.DoubleSide });
  mat.color.setRGB(1.45, 1.53, 1.66);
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
  for (const [x, z, u, v, width] of paths) {
    if (!near(x, z) && !near(u, v)) continue;
    quad(x, z, u, v, width, width >= 5 ? -0.042 : -0.054);
  }
  mesh(root, triangles(pos, idx, uv), mat).receiveShadow = true;
  return mat;
}
