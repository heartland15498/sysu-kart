import * as T from 'three';
import { canvasMap, group, drum, beam, mesh, triangles, TAU } from './primitives.js';
import { cutout } from './textures.js';
import { randomSource } from '../course.js';
import { inPlot } from '../campus-plan.js';
import { floweringSpray, formalBorders, bendBorders } from './garden-borders.js';

// Four pairs of plant silhouettes share one atlas. Sprays are drawn only at
// startup, then packed into small spatial batches with varied tilt and height.
function plantAtlas() {
  const rand = randomSource(2241);
  const grass = cutout('blades'),
    fern = cutout('fern'),
    leaf = cutout('leaf');
  return canvasMap(2048, 1024, (g) => {
    function lance(x, y, a, len, w, tone, curve) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(curve - w, -len * 0.38, curve * 2, -len);
      g.quadraticCurveTo(curve + w, -len * 0.54, 0, 0);
      g.fillStyle = tone;
      g.fill();
      g.restore();
    }
    for (let index = 0; index < 8; index++) {
      g.save();
      g.translate((index % 4) * 512 + 256, Math.floor(index / 4) * 512 + 508);
      g.beginPath();
      g.rect(-252, -503, 504, 504);
      g.clip();
      if (index === 1 || index === 4) floweringSpray(g, index === 4);
      else if (index === 0) {
        for (let i = 0; i < 31; i++) {
          const k = i % 8,
            x = (rand() - 0.5) * 371,
            y = 1 - rand() * 52;
          const h = (181 + rand() * 283) * (1 - Math.abs(x) * 0.0018);
          g.save();
          g.translate(x, y);
          g.rotate(x * 0.0016 + (rand() - 0.5) * 0.36);
          g.drawImage(grass, (k % 4) * 128, k < 4 ? 1 : 164, 123, 153, -h * 0.34, -h, h * 0.68, h * 1.1);
          g.restore();
        }
        for (let j = 0; j < 88; j++) {
          const x = (rand() - 0.5) * 357;
          lance(
            x,
            0,
            x * 0.001 + (rand() - 0.5) * 1.51,
            (100 + rand() * 267) * (1 - Math.abs(x) * 0.0021),
            3 + rand() * 5.8,
            ['#a7b94b', '#729745', '#ced37a', '#64813a'][j % 4],
            -36 + rand() * 72
          );
        }
      } else if (index === 2) {
        for (let j = 0; j < 15; j++) {
          const angle = (j % 2 ? 1 : -1) * (rand() * 1.36);
          g.save();
          g.translate((rand() - 0.5) * 83, 5);
          g.rotate(angle);
          const h = 185 + rand() * 190 + 80 * Math.cos(angle);
          const u = [20, 145, 365][j % 3];
          g.drawImage(fern, u, 0, 117, 509, -h * 0.13, -h, h * 0.26, h);
          g.restore();
        }
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = '#729d4c56';
        g.fillRect(-248, -493, 496, 490);
      } else if (index === 3) {
        for (let j = 0; j < 16; j++) {
          const x = (rand() - 0.5) * 365,
            y = -(1 - (x * x) / 97500) * (260 + rand() * 153);
          g.strokeStyle = '#546040';
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(x * 0.34, 2);
          g.quadraticCurveTo(x * 0.68, y * 0.61, x, y);
          g.stroke();
          for (let m = 0; m < 17; m++) {
            const l = rand(),
              f = 31 + rand() * 58;
            g.save();
            g.translate(x * (0.34 + l * 0.66) + (rand() - 0.5) * 44, y * l);
            g.rotate((m % 2 ? 1 : -1) * (0.38 + rand() * 1.44));
            g.drawImage(leaf, m % 2 ? 1 : 78, 0, m % 2 ? 75 : 86, 227, -f * 0.31, -f, f * 0.62, f);
            g.restore();
          }
        }
      } else if (index === 5) {
        for (let j = 0; j < 14; j++) {
          const x = (rand() - 0.5) * 422;
          g.strokeStyle = '#69793f';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(0, 1);
          g.quadraticCurveTo(x * 0.6, -250, x, -430);
          g.stroke();
          for (let m = 0; m < 15; m++) {
            const side = m % 2 ? 1 : -1,
              t = 0.11 + rand() * 0.85;
            lance(
              x * t,
              -430 * t,
              side * (0.83 + rand() * 1.29),
              70 + rand() * 73,
              7 + rand() * 8,
              ['#728d38', '#375e31', '#8ea846', '#5b8134'][m % 4],
              19 * side
            );
          }
        }
      } else if (index === 6) {
        for (let j = 0; j < 58; j++) {
          const x = (rand() - 0.5) * 373,
            h = 193 + rand() * 284;
          const a = x * 0.0011 + (rand() - 0.5) * 0.38;
          lance(
            x,
            0,
            a,
            h,
            4 + rand() * 10,
            ['#496c39', '#8e9e45', '#bad16c', '#537b3b'][j % 4],
            -16 + rand() * 32
          );
          if (j % 7 === 0) lance(x + Math.sin(a) * h * 0.91, -h * 0.88, a, 53, 8, '#c9b679', 0);
        }
      } else {
        for (let j = 0; j < 115; j++) {
          const x = (rand() - 0.5) * 380;
          lance(
            x,
            0,
            x * 0.0013 + (rand() - 0.5) * 1.24,
            145 + rand() * 324,
            4 + rand() * 11,
            ['#92a657', '#c1c463', '#60843f', '#3c6138'][j % 4],
            -31 + rand() * 62
          );
        }
      }
      g.restore();
    }
  });
}

function plantCards(root) {
  const mat = new T.MeshLambertMaterial({
    map: plantAtlas(),
    side: T.DoubleSide,
    vertexColors: true,
    alphaTest: 0.37,
    emissive: 0x030502,
    alphaToCoverage: true,
  });
  // Soft transmitted sky light keeps tiny stems from turning black when
  // the dark side of a leaf faces the camera.
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight += diffuseColor.rgb * .30;\n#include <opaque_fragment>'
    );
  };
  const cells = new Map(),
    color = new T.Color();
  function add(id, x, y, z, w, h, yaw, tone = 0xffffff, tilt = 0) {
    const key = 1000 * Math.floor(x / 66) + Math.floor(z / 66);
    let buf = cells.get(key);
    if (!buf) cells.set(key, (buf = { p: [], u: [], i: [], col: [] }));
    const f = buf.p.length / 3,
      co = Math.cos(yaw),
      si = Math.sin(yaw);
    color.set(tone);
    // The folded centre ridge catches side light and avoids a straight top edge.
    for (let j = 0; j < 3; j++) {
      const dx = (j - 1) * w * 0.5,
        bow = (1 - Math.abs(j - 1)) * w * 0.16;
      for (let k = 0; k < 2; k++) {
        const dz = bow + k * tilt;
        buf.p.push(x + co * dx + si * dz, y + h * k, z - si * dx + co * dz);
        buf.u.push(((id % 4) + 0.005 + j * 0.495) / 4, 1 - (Math.floor(id / 4) + 0.994 - k * 0.989) / 2);
        const b = k ? 1.1 : 0.51;
        buf.col.push(color.r * b, color.g * b, color.b * b);
      }
      if (j) {
        const m = f + 2 * j;
        buf.i.push(m - 2, m, m + 1, m - 2, m + 1, m - 1);
      }
    }
  }
  function finish() {
    for (const { p, u, i, col } of cells.values()) {
      const geo = triangles(p, i, u);
      geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      const m = mesh(root, geo, mat);
      m.userData.foliage = true;
      m.userData.understory = true;
      m.receiveShadow = true;
    }
  }
  return { add, finish };
}

function bamboo(root, c, near, clear, add, rng) {
  const line = c.segments.bamboo;
  if (!line) return;
  // Two clusters sit on the islands between the shortcut and the lake
  // jump / outer road. Their crowns bend away from the drivable envelopes.
  const grove = group(root);
  grove.name = '竹林线';
  const roots = randomSource(1042);
  const tones = [0x7b9644, 0x566e38, 0x91a353, 0x526c42, 0x708345];
  for (const side of [-1, 1])
    for (let u = 19; u < 85; u += 2.9) {
      for (let j = 0; j < 4; j++) {
        const spot = line.at(u + rng(), side * (4.85 + rng() * 5.61));
        if (near(spot.x, spot.z) < 4.92 || !clear(spot.x, spot.z)) continue;
        for (let i = 0; i < 9; i++) {
          const yaw = i * 2.4,
            r = 0.26 + roots() * 1.79,
            x = spot.x + Math.sin(yaw) * r,
            z = spot.z + Math.cos(yaw) * r;
          if (near(x, z) < 4.64 || !clear(x, z)) continue;
          const h = 0.31 + roots() * 0.49;
          for (const a of [0, 1.57]) add(i % 3 ? 2 : 0, x, -0.142, z, h * 1.82, h, yaw + a, 0xc5d995, 0.23);
        }
        for (let k = 0; k < 4; k++) {
          const a = k * 2.4 + rng(),
            b = 0.67 * rng(),
            x = spot.x + Math.cos(a) * b,
            z = spot.z + Math.sin(a) * b;
          if (near(x, z) < 4.76 || !clear(x, z)) continue;
          const h = 4.9 + rng() * 4.85,
            r = 0.048 + rng() * 0.061;
          const lean = (rng() - 0.5) * 0.83;
          const stalk = group(grove, x, -0.15, z, a);
          stalk.rotation.z = lean / h;
          drum(stalk, tones[(k + j) % 5], 0, h / 2, 0, r * 0.48, h, 7, r);
          for (let n = 0.35; n < h - 0.15; n += 0.53) {
            const size = r * (1 - (n * 0.51) / h);
            drum(stalk, 0x39482e, 0, n, 0, size * 1.09, 0.034, 6);
            drum(stalk, 0xa3ad68, 0, n + 0.03, 0, size * 1.14, 0.037, 6);
          }
          for (let n = 0; n < 4; n++) {
            const yaw = n * 2.39 + a,
              y = h * (0.49 + 0.129 * n);
            const ox = x - (Math.cos(a) * lean * y) / h,
              oz = z + (Math.sin(a) * lean * y) / h;
            const span = 1.01 + rng() * 0.86;
            const dx = Math.sin(yaw) * span,
              dz = Math.cos(yaw) * span;
            if (near(ox + dx, oz + dz) < 5.45 || near(ox + dx * 0.5, oz + dz * 0.5) < 5.26) continue;
            beam(grove, 0x5e7138, [ox, y, oz], [ox + dx * 0.75, y + 0.56, oz + dz * 0.75], 0.027, 0.009, 4);
            add(5, ox + dx * 0.54, y, oz + dz * 0.54, 1.96, 1.42, yaw, 0xe3f4bb, span * 0.37);
          }
        }
        break;
      }
    }
}

export function understory(root, course, alternate, trees, within, clear, shore) {
  const { add, finish } = plantCards(root);
  const rng = randomSource(186838);
  const clump = (id, x, z, h, w = h * 1.38, n = 3) => {
    // Both showroom cameras look across a temporary paved foreground.
    if (
      inPlot(x, z, [-40.3, 263.14, 17.82, 11.88, -0.19], w / 2) ||
      inPlot(x, z, [-17.33, 134.5, 17.82, 11.88, -0.155], w / 2)
    )
      return;
    const start = rng() * TAU,
      tone =
        id === 1 || id === 4 ? 0xfffaed : [0xf6f6cd, 0xe2edcb, 0xeaf6d5, 0xd5e5c4][Math.floor(rng() * 4)];
    for (let i = 0; i < n; i++)
      add(
        id,
        x,
        -0.131,
        z,
        w * (0.78 + rng() * 0.44),
        h * (0.83 + rng() * 0.38),
        start + (i * Math.PI) / n,
        tone,
        h * (rng() - 0.46) * 0.52
      );
  };
  // Leave open turf beside straight stretches instead of another line
  // parallel to the gutter. Most groundcover is grouped by the tree roots.
  bendBorders(course, alternate, within, clear, clump);
  formalBorders(add, within);
  // Low shade-loving ground cover around buttress roots, never across a path.
  for (const [x, z] of trees) {
    if (within(x, z) > 29) continue;
    const spread = rng() > 0.59;
    for (let j = 0; j < (spread ? 13 : 5); j++) {
      const a = rng() * TAU,
        d = 0.78 + rng() * 1.8,
        u = x + Math.sin(a) * d,
        v = z + Math.cos(a) * d;
      if (within(u, v) < 4.84 || !clear(u, v)) continue;
      const id = spread ? (j % 3 ? 2 : 7) : j % 2 ? 7 : 0;
      clump(id, u, v, (spread ? 0.42 : 0.27) + rng() * 0.31);
    }
  }
  // Leave deliberate breaks opposite entrances, podiums and wayfinding signs.
  for (const [x1, z1, x2, z2, h] of [
    [-22, -6, -28, 8, 0.69],
    [-40, 9, -63, 4, 0.64],
    [43, 2, 51, 4, 0.56],
    [36, 21, 52, 25, 0.66],
    [72, 33, 86, 36, 0.69],
    [106, 41, 117, 43, 0.72],
    [134, 47, 142, 49, 0.62],
    [59, -55, 97, -47, 0.58],
    [-48, -73, -25, -69, 0.67],
    [-156, 85, -160, 94, 0.65],
    [-161, 115, -163, 120, 0.65],
    [-107, 66, -78, 72, 0.58],
    [15, 177, 29, 181, 0.72],
    [135, 145, 178, 142, 0.64],
    [244, 139, 255, 139, 0.55],
    [282, 138, 296, 138, 0.56],
    [559, 100, 560, 111, 0.74],
    [562, 151, 569, 170, 0.82],
    [556, 23, 599, 20, 0.68],
    [506, 225, 541, 224, 0.63],
    [516, 106, 506, 105, 0.66],
    [484, 73, 484, 94, 0.64],
    [54, -94, 58, -104, 0.62],
    [51, -261, 81, -255, 0.69],
    [-38, 166, -27, 168, 0.34],
    [-129, 136, -124, 106, 0.49],
    [227, 54, 258, 48, 0.71],
    [205, 97, 209, 121, 0.58],
  ]) {
    const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) * 1.8);
    for (let j = 0; j <= n; j++) {
      const a = x1 + ((x2 - x1) * j) / n,
        b = z1 + ((z2 - z1) * j) / n;
      if (within(a, b) > 5.25 && clear(a, b)) clump(j % 4 ? 3 : 4, a, b, h + rng() * 0.27, 1.52);
    }
  }
  bamboo(root, course, within, clear, add, randomSource(385462));
  for (let j = 1; j < shore.length; j++) {
    const [x, z] = shore[j - 1],
      [u, v] = shore[j],
      len = Math.hypot(x - u, z - v);
    if (len < 0.001) continue;
    const dx = (u - x) / len,
      dz = (v - z) / len;
    for (let d = 0; d < len; d += 0.48 + rng() * 0.39) {
      const t = x + dx * d,
        s = z + dz * d;
      // Short colonies of reeds / broad lower leaves. Gaps in front of
      // the glass-fronted activity centre leave its reflection readable.
      const density = 0.65 * Math.sin(t * 0.43 + s * 0.32) + 0.35 * Math.cos(s * 0.67 - t * 0.18);
      if (density < -0.14 || (t > 499 && s < 125)) continue;
      const width = 0.58 + 0.39 * density + rng() * 0.56;
      const a = t + dz * width,
        b = s - dx * width;
      if (within(a, b) < 5.64) continue;
      clump(6, a, b, 0.56 + density * 0.66 + rng() * 0.32, 1.17 + rng() * 0.32);
      if (density > 0.41) clump(7, t + dz * 0.49, s - dx * 0.49, 0.41 + rng() * 0.31, 0.82, 2);
    }
  }
  finish();
}
