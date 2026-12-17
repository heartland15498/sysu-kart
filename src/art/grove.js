// Geometry for the two lines of old trees along Yixian Road. The major branches
// fork across the walk. Smoothed bark, leaf sprays and ground shade are generated
// locally rather than loading photography or meshes from the network.
import * as T from 'three';
import { canvasMap, TAU, vector } from './primitives.js';
import { randomSource } from '../course.js';

function sprays(shape) {
  const rng = randomSource(728 + shape * 17);
  const tex = canvasMap(512, 512, (g) => {
    g.translate(256, 256);
    function leaf(x, y, r, a, tone) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = 'rgb(' + [tone, tone, Math.round(tone * 0.95)] + ')';
      g.beginPath();
      g.moveTo(-r, 0);
      g.bezierCurveTo(-r * 0.45, -r * 0.65, r * 0.39, -r * 0.5, r, 0);
      g.bezierCurveTo(r * 0.6, r * 0.45, -r * 0.3, r * 0.57, -r, 0);
      g.fill();
      g.restore();
    }
    for (let b = 0; b < 56; b++) {
      const a = b * 2.39996,
        r = 185 * Math.sqrt(rng());
      const cx = r * Math.sin(a) * 1.1,
        cy = r * Math.cos(a) * 0.868;
      const tone = 120 + rng() * 78 + b * 0.78;
      g.lineWidth = 1.5;
      g.strokeStyle = 'rgba(62,58,52,.86)';
      g.beginPath();
      g.moveTo(0, 53);
      g.quadraticCurveTo(cx * 0.7, cy * 0.4 + 53, cx, cy);
      g.stroke();
      for (let k = 0; k < 40; k++) {
        const a0 = rng() * TAU,
          dl = Math.sqrt(rng()) * 57;
        leaf(
          cx + Math.cos(a0) * dl,
          cy + Math.sin(a0) * dl * 0.72,
          (shape === 1 ? 11 : 6.1) + rng() * 10,
          a0 + rng(),
          Math.min(255, tone + rng() * 37 - 12)
        );
      }
    }
  });
  tex.anisotropy = 2;
  return tex;
}

// A cluster of feathers is drawn once and reused at the tip of every royal palm.
function palmFeather() {
  const rand = randomSource(7734);
  return canvasMap(256, 768, (ctx, w, h) => {
    ctx.strokeStyle = '#9eae82';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(w / 2, h);
    ctx.quadraticCurveTo(132, h * 0.57, 128, 0);
    ctx.stroke();
    for (let i = 0; i < 71; i++)
      for (const e of [-1, 1]) {
        const t = (i + 1) / 75,
          y = h * (1 - t);
        const s = e * (57 + 60 * rand()) * Math.sin(Math.pow(t, 0.72) * Math.PI);
        const tip = Math.max(0, y - 35 - rand() * 95);
        const light = 128 + rand() * 112;
        ctx.fillStyle = 'rgb(' + [light, light, light * 0.89] + ')';
        ctx.beginPath();
        ctx.moveTo(128, y + 2);
        ctx.quadraticCurveTo(128 + s * 0.71, y - 5, 128 + s, tip);
        ctx.quadraticCurveTo(128 + s * 0.74, y - 31, 128, y - 12);
        ctx.fill();
      }
  });
}

function sheet(parent, distance) {
  const templates = new Map(),
    batches = new Map();
  const obj = new T.Object3D(),
    c = new T.Color();
  function material(id) {
    if (templates.has(id)) return templates.get(id);
    const shade = id === 'shade';
    const map = shade
      ? canvasMap(128, 128, (g) => {
          const v = g.createRadialGradient(64, 64, 1, 64, 64, 64);
          v.addColorStop(0, '#151417a0');
          v.addColorStop(0.29, '#1c212448');
          v.addColorStop(0.68, '#18242821');
          v.addColorStop(1, '#20222800');
          g.fillStyle = v;
          g.fillRect(0, 0, 128, 128);
        })
      : id === 'frond'
        ? palmFeather()
        : sprays(id === 'outer' ? 1 : 0);
    const mat = shade
      ? new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
      : new T.MeshLambertMaterial({ map, alphaTest: 0.43, side: T.DoubleSide, emissive: 0x071206 });
    templates.set(id, mat);
    return mat;
  }
  function add(id, color, x, y, z, w, h, a, b, c = 0) {
    const key = id + '_' + Math.floor(x / 55) + '_' + Math.floor(z / 55);
    if (!batches.has(key)) batches.set(key, { id, items: [] });
    obj.position.set(x, y, z);
    obj.rotation.set(b, a, c, 'YXZ');
    obj.scale.set(w, h, 1);
    obj.updateMatrix();
    if (id !== 'shade') {
      const e = obj.matrix.elements;
      const reach = Math.hypot(w, h) * 0.51;
      const minHeight = y - (Math.abs(e[1]) + Math.abs(e[5])) * 0.5 - 0.14;
      if (minHeight < 5.22 && distance(x, z) < reach + 4.08) {
        obj.position.y += 5.22 - minHeight;
        obj.updateMatrix();
      }
    }
    batches.get(key).items.push([obj.matrix.clone(), color]);
  }
  const leafGeo = new T.PlaneGeometry(1, 1, 2, 2);
  const pos = leafGeo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) pos.setZ(i, 0.13 * (1 - 3.1 * (pos.getX(i) ** 2 + pos.getY(i) ** 2)));
  leafGeo.computeVertexNormals();
  const quad = new T.PlaneGeometry();
  const feather = new T.PlaneGeometry(1, 1, 4, 13);
  const p = feather.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) + 0.5,
      x = p.getX(i);
    p.setZ(i, 4.66 * (t - 0.375) ** 2 + x * x * 0.387 - 0.86);
  }
  feather.computeVertexNormals();
  function finish() {
    for (const { id, items } of batches.values()) {
      const shadow = id === 'shade';
      const o = new T.InstancedMesh(
        shadow ? quad : id === 'frond' ? feather : leafGeo,
        material(id),
        items.length
      );
      items.forEach(([mx, color], i) => {
        o.setMatrixAt(i, mx);
        o.setColorAt(i, c.set(color));
      });
      o.castShadow = !shadow;
      o.receiveShadow = false;
      o.userData.groundShade = shadow;
      o.userData.foliage = !shadow;
      o.userData.plume = id === 'frond';
      if (shadow) o.renderOrder = 1;
      o.computeBoundingSphere();
      parent.add(o);
    }
    batches.clear();
  }
  return { add, finish };
}

function barkMap() {
  const rand = randomSource(5011);
  return canvasMap(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#d0ccc0';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2000; i++) {
        const x = rand() * w,
          y = rand() * h,
          span = 14 + rand() * 169;
        g.strokeStyle = i % 2 ? '#60524256' : '#fffbde68';
        g.lineWidth = 0.42 + rand() * 3.6;
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x - 8, y + span * 0.25, x + 6, y + span * 0.68, x - 4, y + span);
        g.stroke();
      }
      for (let j = 0; j < 105; j++) {
        const x = rand() * 512,
          y = rand() * 512,
          r = 3 + rand() * 13;
        g.fillStyle = j % 3 ? '#f1f1d698' : '#b3c38580';
        for (let i = 0; i < 12; i++) {
          g.beginPath();
          g.ellipse(
            x + (rand() - 0.5) * r * 1.7,
            y + (rand() - 0.5) * r * 2.5,
            rand() * r * 0.6,
            rand() * r * 0.8,
            0,
            0,
            TAU
          );
          g.fill();
        }
      }
      const im = g.getImageData(0, 0, w, h);
      for (let i = 0; i < im.data.length; i += 4) {
        const t = (rand() + rand() - 1) * 61;
        im.data[i] += t;
        im.data[i + 1] += t;
        im.data[i + 2] += t;
      }
      g.putImageData(im, 0, 0);
    },
    true
  );
}

function woodBatch(parent, rng) {
  const batches = new Map(),
    col = new T.Color();
  const normal = new T.Vector3(),
    basis = new T.Vector3(),
    perp = new T.Vector3();
  const point = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  function stem(path, radii, base, n = 7) {
    const vertices = path.map((p) => vector(...p));
    const key = [Math.floor(path[0][0] / 47), Math.floor(path[0][2] / 47)].join('/');
    if (!batches.has(key)) batches.set(key, { positions: [], colors: [], indices: [], uv: [] });
    const { positions, colors, indices, uv } = batches.get(key);
    const first = positions.length / 3;
    const ribs = Array.from({ length: n }, () => 0.86 + rng() * 0.24);
    const start = vertices[0].clone().sub(vertices[1]).normalize();
    const axis = Math.abs(start.y) < 0.75 ? up : vector(1, 0, 0);
    basis.crossVectors(start, axis).normalize();
    let length = 0;
    for (let j = 0; j < vertices.length; j++) {
      if (j) length += vertices[j - 1].distanceTo(vertices[j]);
      const origin = vertices[j],
        r = radii[j];
      normal.subVectors(vertices[Math.min(j + 1, vertices.length - 1)], vertices[Math.max(j - 1, 0)]).normalize();
      perp.crossVectors(normal, basis).normalize();
      basis.crossVectors(perp, normal).normalize();
      for (let k = 0; k < n; k++) {
        const a = (TAU * k) / n,
          d = r * ribs[k];
        point
          .copy(origin)
          .addScaledVector(basis, Math.cos(a) * d)
          .addScaledVector(perp, Math.sin(a) * d);
        positions.push(point.x, point.y, point.z);
        uv.push((k / n) * Math.max(0.24, radii[0] * 1.76), length * 0.39);
        col
          .set(base)
          .multiplyScalar((1.29 + 0.9 * rng()) * (origin.y < 0.3 ? 0.59 : 1) * (1 + Math.sin(k * 5) * 0.2));
        colors.push(col.r, col.g, col.b);
        const i = first + j * n + k,
          next = first + j * n + ((k + 1) % n);
        if (j) indices.push(i - n, next - n, i, next - n, next, i);
      }
    }
  }
  function finish() {
    const material = new T.MeshLambertMaterial({ vertexColors: true, map: barkMap() });
    for (const b of batches.values()) {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(b.positions, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(b.colors, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2));
      geo.setIndex(b.indices);
      geo.computeVertexNormals();
      const o = new T.Mesh(geo, material);
      o.castShadow = o.receiveShadow = true;
      o.userData.wood = true;
      parent.add(o);
    }
    batches.clear();
  }
  return { stem, finish };
}

export function garden(parent, stamp, distance, clear) {
  const rng = randomSource(190424),
    barkRng = randomSource(1981);
  const wood = woodBatch(parent, barkRng),
    fans = sheet(parent, distance);
  const trees = [];
  function ground(x, z, r) {
    fans.add('shade', 0xffffff, x, -0.024, z, r, r * 0.86, 0, -Math.PI / 2);
  }
  function leafy(x, y, z, r, color, accent, outer, side = 0) {
    const n = outer ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const a = i * 2.3999 + x + y,
        dx = r * Math.sin(a) * 0.31,
        dz = r * Math.cos(a) * 0.34;
      let h = y + (rng() - 0.4) * r * 0.47;
      if (distance(x + dx, z + dz) < 4 + r * 1.26) h = Math.max(5.04 + r * 0.72, h);
      fans.add(
        'outer',
        i % 3 === 1 ? accent : color,
        x + dx,
        h,
        z + dz,
        r * (2.24 + rng() * 0.47),
        r * 1.96,
        a,
        i === 0 ? 1.28 : 0.18 + rng() * 0.92,
        rng() * 2.37
      );
    }
    if (outer) {
      for (let i = 0; i < 4; i++) {
        const a = rng() * TAU,
          u = x + r * Math.cos(a) * 0.9,
          v = z + r * Math.sin(a) * 0.9;
        const height = Math.max(distance(u, v) < r + 4.7 ? 5.12 + r * 0.47 : 2.9, y - r * 0.38);
        fans.add(
          'spray',
          i === 1 ? accent : color,
          u,
          height,
          v,
          r * 1.52,
          r * 1.05,
          a + side,
          0.32 + rng() * 1.23,
          rng() * 2
        );
      }
    }
  }
  function banyan(x, z, h, growth = 0, bloom = false, near = true) {
    const r = (0.029 + rng() * 0.013) * h;
    const tilt = Math.min(1.21, h * 0.077),
      ax = Math.sin(growth) * tilt,
      az = Math.cos(growth) * tilt;
    const color = [0x75685c, 0x695944, 0x6a6354, 0x736751, 0x564d40][Math.floor(rng() * 5)];
    const crown = bloom
      ? [0x7e5445, 0xa35868, 0xd9889e, 0xffbad1]
      : rng() > 0.48
        ? [0x2e5d36, 0x507839, 0x75a647, 0xa6c158]
        : [0x2a543e, 0x387448, 0x6b9c40, 0x96bc49];
    const knot = h * (0.24 + rng() * 0.062),
      sway = rng() - 0.5;
    const trunk = [
      [x, -0.18, z],
      [x + ax * 0.16, 0.72, z + az * 0.12],
      [x + ax * 0.41 + sway * 0.28, knot * 0.71, z + az * 0.35],
      [x + ax, knot, z + az],
      [x + ax * 0.75, h * 0.49, z + az * 0.74],
    ];
    wood.stem(trunk, [r * 1.6, r * 1.07, r * 0.84, r * 0.88, r * 0.49], color, near ? 11 : 7);
    ground(x, z, near ? 6.8 : 8.2);
    if (near)
      for (let k = 0; k < 7; k++) {
        const a = (k * TAU) / 7 + rng() * 0.38,
          s = Math.sin(a),
          c = Math.cos(a);
        wood.stem(
          [
            [x + ax * 0.32, 0.8 + rng() * 0.94, z + az * 0.32],
            [x + s * r, 0.41, z + c * r],
            [x + s * (r + 0.47), 0.08, z + c * (r + 0.48)],
            [x + s * (r + 1), -0.11, z + c * (r + 1)],
          ],
          [r * 0.47, r * 0.34, r * 0.21, 0.024],
          color,
          5
        );
      }
    const n = near ? 6 : 4;
    for (let k = 0; k < n; k++) {
      const a = growth + 2.39996 * k + (rng() - 0.5) * 0.49,
        reach = h * (0.28 + 0.18 * rng()) * (z > 108 && z < 186 && Math.abs(x + 0.2 * z - 10) < 32 ? 0.66 : 1);
      const sx = Math.sin(a),
        sz = Math.cos(a);
      const y = h * (0.51 + 0.13 * rng() + k * 0.031);
      const root = k % 2 ? trunk[4] : trunk[3];
      const branch = (f, height, wobble = 0) => [
        root[0] + reach * (sx * f + sz * wobble),
        height,
        root[2] + reach * (sz * f - sx * wobble),
      ];
      const p1 = branch(0.147, Math.max(root[1] + 0.69, 5.79), 0.013);
      const p2 = branch(0.57, Math.max(5.91, y * 0.77), -0.036);
      const p3 = branch(0.88, Math.max(6.09, y * 0.91), 0.054);
      const tip = branch(1, Math.max(6.15, y), 0.115);
      wood.stem([root, p1, p2, p3, tip], [r * 0.77, r * 0.61, r * 0.42, r * 0.237, 0.045], color, near ? 7 : 5);
      const other = branch(0.79, Math.max(6.8, y + 1.17), -0.236);
      wood.stem([p2, branch(0.66, Math.max(y * 0.94, 6.05), -0.14), other], [r * 0.34, r * 0.22, 0.024], color, 5);
      if (near) {
        wood.stem(
          [p3, branch(1.085, tip[1] + 0.36, -0.1), branch(1.24, tip[1] + 1.05, -0.14)],
          [r * 0.19, r * 0.084, 0.018],
          color,
          5
        );
        wood.stem(
          [p1, branch(0.24, Math.max(5.4, y * 0.83), 0.16), branch(0.18, Math.max(6.83, y * 1.01), 0.404)],
          [r * 0.36, r * 0.18, 0.02],
          color,
          5
        );
        if (k % 3 === 0 && distance(p2[0], p2[2]) > 4.84) {
          for (let j = 0; j < 3; j++) {
            const u = p2[0] + 0.097 * j,
              v = p2[2] + 0.118 * j;
            const len = 1.15 + rng() * 2.08;
            wood.stem(
              [
                [u, p2[1], v],
                [u + 0.03, p2[1] - len * 0.53, v - 0.097],
                [u - 0.027, p2[1] - len, v + 0.03],
              ],
              [0.024, 0.018, 0.009],
              0x514830,
              4
            );
          }
        }
      }
      const rad = h * (near ? 0.224 : 0.298) * (rng() * 0.29 + 0.84);
      leafy(...tip, rad, crown[1], crown[2], near, k);
      leafy(...other, rad * 0.93, crown[2], crown[3], false, k);
      if (near) leafy(...branch(0.51, Math.max(6.4, y - 0.28), 0.022), rad * 0.78, crown[0], crown[1], false);
      // Smaller inner clumps give distant trees mass even in silhouette.
      const size = rad * 0.49;
      if (!near)
        stamp(
          'leaf',
          crown[1],
          other[0],
          Math.max(other[1], 6.4 + size * 0.69),
          other[2],
          size,
          size * 0.66,
          size * 0.91,
          a
        );
    }
    leafy(x, h * 0.9, z, h * 0.32, crown[2], crown[3], near);
    trees.push([x, z]);
  }
  function palm(x, z, h) {
    const lean = (rng() - 0.5) * 0.56;
    const tone = 0x938971;
    wood.stem(
      [
        [x, -0.2, z],
        [x, 0.54, z],
        [x + lean, h * 0.73, z],
        [x + lean, h * 0.96, z],
        [x + lean, h, z],
      ],
      [0.38, 0.29, 0.2, 0.23, 0.18],
      tone,
      10
    );
    wood.stem(
      [
        [x + lean, h * 0.77, z],
        [x + lean, h, z],
      ],
      [0.226, 0.16],
      0x628452,
      9
    );
    ground(x, z, 4.4);
    for (let j = 0; j < 15; j++) {
      const a = j * 2.399,
        zeta = -0.275 + (j % 6) * 0.155;
      const reach = (0.266 + rng() * 0.06) * h;
      const r = reach * Math.cos(zeta),
        dy = reach * Math.sin(zeta);
      const dx = Math.sin(a) * r,
        dz = Math.cos(a) * r;
      const crown = h * 0.965;
      wood.stem(
        [
          [x + lean, crown, z],
          [x + lean + dx * 0.46, crown + dy * 0.53 + 1.23, z + dz * 0.46],
          [x + lean + dx * 0.87, crown + dy + 0.39, z + dz * 0.87],
        ],
        [0.064, 0.034, 0.013],
        0x5c7a40,
        5
      );
      fans.add(
        'frond',
        [0x427b3c, 0x296337, 0x609442][j % 3],
        x + lean + dx * 0.5,
        crown + dy * 0.5 + 0.32,
        z + dz * 0.5,
        2.08,
        reach * 1.053,
        a,
        Math.PI / 2 - zeta,
        0
      );
    }
    trees.push([x, z]);
  }
  const valid = (x, z, min = 4.45, space = 5.22) =>
    distance(x, z) > min && clear(x, z) && !trees.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < space * space);
  function addRow(x, z, h, dir, bloom = false) {
    if (valid(x, z, 4.97, 5.03)) banyan(x, z, h, dir, bloom, true);
  }
  return {
    banyan,
    palm,
    valid,
    addRow,
    ground,
    trees,
    finish() {
      wood.finish();
      fans.finish();
    },
  };
}
