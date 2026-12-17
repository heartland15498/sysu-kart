// Execute in the isolated QA browser. Intersect the actual environment triangle meshes
// with horizontal planes. The kart plane and each camera height have different widths.
export function clearanceScan() {
  const { campus, course } = window.driveTest.environment;
  const key = (x, z) => Math.floor(x / 10) * 500 + Math.floor(z / 10);
  const road = new Map();
  for (let s = 0; s < course.length; s += 0.47) {
    const { x, z } = course.sample(s);
    const id = key(x, z);
    if (!road.has(id)) road.set(id, []);
    road.get(id).push([s, x, z]);
  }
  const planes = [
    [0.31, 3.64],
    [0.92, 3.59],
    [1.66, 3.56],
    [2.24, 2.98],
    [3.96, 2.94],
    [4.9, 2.95],
  ];
  const close = new Map();
  const v = new Array(3).fill(null).map(() => campus.position.clone());
  const base = campus.matrix.clone(),
    tmp = base.clone();
  const bounds = [];
  function check(x, z, h, r, kind) {
    const k = key(x, z);
    let best = r * r,
      at = -1;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const bunch = road.get(k + i * 500 + j);
        if (!bunch) continue;
        for (const [s, a, b] of bunch) {
          const d = (x - a) ** 2 + (z - b) ** 2;
          if (d < best) {
            best = d;
            at = s;
          }
        }
      }
    if (at < 0) return;
    const id = Math.round(at / 8) + '/' + h + '/' + kind;
    if ((close.get(id)?.distance ?? 100) > Math.sqrt(best)) {
      close.set(id, {
        s: Math.round(at),
        height: h,
        distance: +Math.sqrt(best).toFixed(2),
        x: +x.toFixed(2),
        z: +z.toFixed(2),
        kind,
      });
    }
  }

  function scan(geometry, transform, kind) {
    const box = geometry.boundingBox.clone().applyMatrix4(transform);
    if (box.min.y > 5.3 || box.max.y < 0.31) return;
    if (box.max.x - box.min.x < 10 && box.max.z - box.min.z < 10) {
      const key0 = key((box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2);
      let relevant = false;
      for (let i = -2; i <= 2; i++)
        for (let j = -2; j <= 2; j++) if (road.has(key0 + i * 500 + j)) relevant = true;
      if (!relevant) return;
    }
    const pos = geometry.attributes.position;
    const indices = geometry.index?.array;
    for (let i = 0; i < (indices?.length ?? pos.count); i += 3) {
      for (let j = 0; j < 3; j++)
        v[j].fromBufferAttribute(pos, indices ? indices[i + j] : i + j).applyMatrix4(transform);
      const lo = Math.min(v[0].y, v[1].y, v[2].y),
        hi = Math.max(v[0].y, v[1].y, v[2].y);
      for (const [h, r] of planes) {
        if (h < lo || h > hi) continue;
        bounds.length = 0;
        for (let j = 0; j < 3; j++) {
          const a = v[j],
            b = v[(j + 1) % 3];
          if (a.y > h === b.y > h) continue;
          const t = (h - a.y) / (b.y - a.y);
          bounds.push(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t);
        }
        if (bounds.length !== 4) continue;
        const [ax, az, bx, bz] = bounds;
        const n = Math.max(1, Math.ceil(Math.hypot(ax - bx, az - bz) * 2));
        for (let q = 0; q <= n; q++) check(ax + ((bx - ax) * q) / n, az + ((bz - az) * q) / n, h, r, kind);
      }
    }
  }
  campus.updateWorldMatrix(true, true);
  campus.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    if (o.isInstancedMesh) {
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, tmp);
        base.multiplyMatrices(o.matrixWorld, tmp);
        scan(g, base, g.type);
      }
    } else scan(g, o.matrixWorld, g.type);
  });
  return [...close.values()].sort((a, b) => a.s - b.s);
}
