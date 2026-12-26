import * as T from 'three';
import { canvasMap, block, group, drum, mesh, TAU, triangles } from './primitives.js';
import { images, repeatPhoto } from './textures.js';
import { randomSource } from '../course.js';

// The longitudinal coordinate is measured in metres. A varying-width fork
// can pinch all the way down to zero without stretching the tile pattern.
export function sideSurface(kind) {
  if (kind === 'grass') {
    const material = new T.MeshLambertMaterial({ map: repeatPhoto('grass', 0.26), side: T.DoubleSide });
    material.color.setRGB(0.95, 1.86, 0.86);
    return material;
  }
  if (kind === 'lower' || kind === 'lake') {
    const map = canvasMap(
      1024,
      1024,
      (g, w, h) => {
        const rand = randomSource(1087);
        g.fillStyle = kind === 'lower' ? '#aaa590' : '#c6aa7a';
        g.fillRect(0, 0, w, h);
        g.globalAlpha = 0.67;
        g.drawImage(images.planks, 0, 0, w, h);
        g.globalAlpha = 1;
        // Expansion joints, screw heads and a fine anti-slip groove.
        for (let j = 0; j < 12; j++) {
          const y = Math.round((j * h) / 12);
          g.fillStyle = j % 3 === 0 ? '#38302816' : '#ffecda0d';
          g.fillRect(0, y + 1, w, 84);
          g.fillStyle = '#3b312a92';
          g.fillRect(0, y, w, 2.26);
          g.fillStyle = '#e6c59677';
          g.fillRect(0, y + 3, w, 1.42);
          for (let k = 0; k < 10; k++) {
            g.fillStyle = '#45291225';
            g.fillRect(0, y + k * 8, w, 0.89);
          }
          for (let i = 0; i < 4; i++)
            for (const side of [-1, 1]) {
              const x = i * 256 + 18;
              g.fillStyle = '#3f3832';
              g.beginPath();
              g.arc(x, y + 42 + side * 24, 4.63, 0, TAU);
              g.fill();
              g.fillStyle = '#c4beab';
              g.beginPath();
              g.arc(x + 0.42, y + 41 + side * 24, 3.08, 0, TAU);
              g.fill();
            }
          const x = 256 * Math.floor(rand() * 4);
          g.fillStyle = '#181a185b';
          g.fillRect(x, y, 2.2, 84);
        }
      },
      true
    );
    map.repeat.set(1 / 3.52, 1 / 2.86);
    return new T.MeshPhongMaterial({
      map,
      side: T.DoubleSide,
      color: 0xf3eddb,
      specular: 0x24231f,
      shininess: 17,
    });
  }
  const scale = kind === 'bamboo' ? 1 / 2.62 : 1 / 2.29;
  const path = new T.MeshLambertMaterial({ map: repeatPhoto('pavers', scale), side: T.DoubleSide });
  path.color.setRGB(...(kind === 'bamboo' ? [0.97, 1.14, 1.05] : [1.34, 1.31, 1.25]));
  return path;
}

// The timber inlet and the lower return meet the main road at oblique
// angles. Trim each board at the actual edge of the asphalt or concrete.
// A small overlap hides the joint without spreading across the main lane.
export function timberDeck(parent, c, id) {
  const entry = id === 'lake',
    f = c.segments[id],
    gate = entry ? f.start : f.end;
  const point = (s, d) => {
    const q = f.at(s, d);
    if (s < 0) {
      q.x += q.tx * s;
      q.z += q.tz * s;
    }
    return q;
  };
  function edge(d) {
    let lo = entry ? -6 : f.length - 14,
      hi = entry ? 8 : f.length;
    for (let n = 0; n < 13; n++) {
      const m = (lo + hi) * 0.5,
        q = point(m, d);
      let u = gate;
      for (let k = 0; k < 4; k++) {
        const a = c.sample(u);
        u += (q.x - a.x) * a.tx + (q.z - a.z) * a.tz;
      }
      const a = c.surface('main', u);
      const outside = (q.x - a.x) * a.tz - (q.z - a.z) * a.tx > a.half - 0.11;
      if (outside === entry) hi = m;
      else lo = m;
    }
    return (lo + hi) * 0.5;
  }
  const pos = [],
    uv = [],
    idx = [],
    cols = 12,
    rows = Math.ceil((entry ? c.lip + 6 : f.length - c.lip) / 0.43);
  for (let i = 0; i <= cols; i++) {
    const d = ((2 * i) / cols - 1) * (entry ? 2.5 : 3.5);
    const join = edge(d);
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      // Align sections again before the ramp or the return bend.
      const u = entry
        ? c.lip * t + join * Math.max(0, 1 - (c.lip * t) / 10)
        : c.lip +
          (f.length - c.lip) * t +
          (join - f.length) * Math.max(0, 1 - ((f.length - c.lip) * (1 - t)) / 18);
      const q = point(u, d);
      pos.push(q.x, c.surface(id, u).height + 0.024, q.z);
      uv.push(d, u);
      if (i && j) {
        const k = pos.length / 3 - 1,
          prev = k - rows - 1;
        idx.push(prev - 1, k - 1, k, prev - 1, k, prev);
      }
    }
  }
  const deck = mesh(parent, triangles(pos, idx, uv), sideSurface(id));
  deck.receiveShadow = true;
}

export function bridgeGlass() {
  const map = canvasMap(
    768,
    512,
    (g, w, h) => {
      g.fillStyle = '#67cabc';
      g.fillRect(0, 0, w, h);
      const gloss = g.createLinearGradient(0, 0, w, h);
      gloss.addColorStop(0, '#1742468a');
      gloss.addColorStop(0.38, '#eaffee42');
      gloss.addColorStop(0.48, '#dcfaff36');
      gloss.addColorStop(0.5, '#254a5e22');
      gloss.addColorStop(0.8, '#a0f8ff00');
      gloss.addColorStop(1, '#1846586a');
      g.fillStyle = gloss;
      g.fillRect(0, 0, w, h);
      for (const x of [0, 384, 764]) {
        g.fillStyle = '#224d56';
        g.fillRect(x, 0, 5, h);
        g.fillStyle = '#f6fff6';
        g.fillRect(x + 1, 0, 1, h);
      }
      for (const y of [0, 256, 509]) {
        g.fillStyle = '#183f49';
        g.fillRect(0, y, w, 5);
        g.fillStyle = '#e5fff3';
        g.fillRect(0, y + 1, w, 1);
      }
      g.fillStyle = '#dafcfa99';
      for (let i = 0; i < 96; i++) for (let j = 0; j < 64; j++) g.fillRect(5 + 8 * i, 5 + 8 * j, 1.65, 1.65);
    },
    true
  );
  map.repeat.set(1 / 5.5, 1 / 3.52);
  map.offset.x = 0.5;
  return new T.MeshBasicMaterial({
    map,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    side: T.DoubleSide,
  });
}

// Low hardware beside the planks. No posts in the air, landing or merge
// zones. The rail line ends before the turn under the transparent deck.
export function pontoons(root, course) {
  const c = course;
  for (let u = c.lip + 2; u < c.anchor - 3.5; u += 2.98) {
    const q = c.surface('lower', u);
    const g = group(root, q.x, 0, q.z, q.yaw);
    block(g, 0x433d34, 0, -0.22, 0, 7.21, 0.36, 2.93);
    for (const side of [-1, 1]) {
      const f = group(g, side * 4.2, -0.088, 0);
      block(f, 0x344647, 0, 0.236, 0, 1.46, 0.052, 0.087);
      for (const x of [-0.58, 0.58]) {
        drum(f, 0xbdb69f, x, 0.287, 0, 0.075, 0.056, 8);
        drum(f, 0x43484a, x, 0.322, 0, 0.039, 0.035, 6);
      }
      if (u < c.lip + 6 || u > c.anchor - 8 || side > 0) continue;
      // Small cleats and mooring rings set back on the outer float.
      const ring = mesh(f, new T.TorusGeometry(0.282, 0.063, 6, 16), 0x303c3e, side * 0.77, 0.034, 0);
      ring.rotation.y = Math.PI / 2;
      for (const e of [-1, 1]) {
        block(f, 0x354346, 0.42 * side, 0.268, 0.82 + e * 0.083, 0.072, 0.16, 0.056);
        block(f, 0x688184, 0.42 * side, 0.358, 0.82, 0.087, 0.048, 0.366);
      }
    }
  }
  // This frame has its own visibility switch for the path below it.
  const upper = group();
  upper.name = '东湖桥边梁';
  const rail = 0x467371;
  for (let u = c.lip + 37; u < c.segments.lake.length - 24; u += 1.76) {
    const q = c.surface('lake', u);
    if (q.height < 0.1) continue;
    for (const side of [-1, 1]) {
      const edge = c.surface('lake', u, side * 2.68);
      const pair = group(upper, edge.x, edge.height, edge.z, q.yaw);
      block(pair, rail, 0, -0.055, 0, 0.173, 0.195, 1.8);
      block(pair, 0xb1e3d5, 0, 0.069, 0, 0.124, 0.061, 1.55);
    }
  }
  return upper;
}

// A single recessed metal plate follows the road's cross sections, including
// the long timber ramp. The top and the skirts meet at the same sampled edge.
export function padMesh(root, c, pad, map) {
  const top = [],
    texture = [],
    faces = [],
    walls = [],
    edges = [];
  const n = Math.ceil(pad.length / 0.55);
  for (let j = 0; j <= n; j++) {
    const t = j / n,
      s = pad.u + (t - 0.5) * pad.length;
    for (const side of [-1, 1]) {
      const q = c.surface(pad.seg, s, pad.d + (side * pad.width) / 2);
      const h = pad.height * t + 0.072;
      top.push(q.x, h, q.z);
      texture.push((side + 1) / 2, t);
      walls.push(q.x, h, q.z, q.x, -0.044, q.z);
      if (j) {
        const k = walls.length / 3 - 2;
        edges.push(k - 4, k - 3, k + 1, k - 4, k + 1, k);
      }
    }
    if (j) {
      const k = j * 2;
      faces.push(k - 2, k - 1, k + 1, k - 2, k + 1, k);
    }
  }
  for (const row of [0, 4 * n]) edges.push(row, row + 1, row + 3, row, row + 3, row + 2);
  mesh(root, triangles(walls, edges), new T.MeshLambertMaterial({ color: 0x435451, side: T.DoubleSide }));
  const plate = mesh(
    root,
    triangles(top, faces, texture),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide })
  );
  plate.name = 'pad-' + pad.id;
  return plate;
}

// Keep the two broad direction marks unbroken, including on the long lake
// jump. Fasteners and recessed reflectors stay on the outside of the plate.
export function boostMap(jump) {
  return canvasMap(512, 1024, (g, w, h) => {
    const color = jump ? '#df702b' : '#168371',
      light = jump ? '#ffefc0' : '#c3ffe6';
    const glow = g.createLinearGradient(0, 0, w, 0);
    glow.addColorStop(0, '#243733');
    glow.addColorStop(0.075, color);
    glow.addColorStop(0.5, jump ? '#b85023' : '#07594f');
    glow.addColorStop(0.925, color);
    glow.addColorStop(1, '#243733');
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#0e27252f';
    for (let i = 0; i < 64; i++) for (let j = 0; j < 128; j++) g.fillRect(i * 8 + (j % 2) * 4, j * 8, 5, 3);
    for (const e of [0, 1]) {
      g.save();
      if (e) {
        g.translate(w, 0);
        g.scale(-1, 1);
      }
      g.fillStyle = '#384545';
      g.fillRect(0, 0, 24, h);
      g.fillStyle = '#8b928b';
      g.fillRect(4, 0, 2, h);
      for (let j = 0; j < 6; j++) {
        const y = j * 166 + 39;
        g.fillStyle = light;
        g.fillRect(27, y, 5, 99);
        g.beginPath();
        g.fillStyle = '#1e2b28';
        g.arc(15, y + 53, 5, 0, TAU);
        g.fill();
        g.beginPath();
        g.fillStyle = '#b4b5a8';
        g.arc(15, y + 52, 3.6, 0, TAU);
        g.fill();
      }
      g.restore();
    }
    for (const y of [132, 527]) {
      g.beginPath();
      g.moveTo(74, y + 165);
      g.lineTo(256, y);
      g.lineTo(438, y + 165);
      g.lineTo(438, y + 313);
      g.lineTo(256, y + 143);
      g.lineTo(74, y + 313);
      g.closePath();
      g.shadowColor = light;
      g.shadowBlur = 8;
      g.fillStyle = light;
      g.fill();
      g.shadowBlur = 0;
    }
    g.fillStyle = '#192f2c';
    g.fillRect(0, 0, w, 6);
    g.fillRect(0, h - 6, w, 6);
  });
}
