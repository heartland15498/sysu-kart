import * as T from 'three';
import { randomSource } from '../course.js';
import { group, block, drum, egg, beam, mesh, triangles, panel, canvasMap, label } from './primitives.js';

const brick = 0xbb5338,
  terra = 0xd9774c,
  red = 0x993c2c,
  cream = 0xffedc5;
const trim = 0xf3ce99,
  tile = 0x246b60,
  tileLight = 0x459385,
  dark = 0x172f37,
  glass = 0x345763;
const pillar = 0x9c3828;

function brickMap() {
  const rand = randomSource(721);
  const tex = canvasMap(
    512,
    512,
    (g) => {
      g.fillStyle = '#bd7754';
      g.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 32; j++) {
        for (let i = -1; i < 16; i++) {
          const x = i * 32 + (j % 2) * 16,
            y = j * 16;
          g.fillStyle = 'hsl(' + (11 + rand() * 5) + ' 54% ' + (47 + rand() * 9) + '%)';
          g.fillRect(x, y, 31, 15);
          g.fillStyle = '#ffc98752';
          g.fillRect(x, y, 31, 1);
          g.fillStyle = '#681c1955';
          g.fillRect(x, y + 14, 31, 1);
        }
      }
    },
    true
  );
  tex.repeat.set(1.5, 3.5);
  return new T.MeshLambertMaterial({ map: tex });
}

function roof(g, w, d, h, y, color = tile, hip = 0.72, ribs = false) {
  // A slightly concave tiled pitch and raised tips at the four corners.
  const weight = (Math.min(w, d) / 2) * hip;
  const ridge = w * 0.5 - weight;
  const shell = new T.MeshLambertMaterial({ color, side: T.DoubleSide, flatShading: true });
  for (const side of [-1, 1]) {
    const coords = [],
      idx = [];
    function at(t, u) {
      return [
        (w * 0.5 - weight * u) * t,
        y + h * (0.71 * u + 0.29 * u * u + 0.12 * Math.abs(t) ** 6 * (1 - u)),
        side * (1 - u) * d * 0.5,
      ];
    }
    for (let j = 0; j <= 4; j++) {
      for (let i = 0; i <= 16; i++) {
        coords.push(...at(i / 8 - 1, j / 4));
        if (i && j) {
          const n = coords.length / 3 - 1;
          idx.push(n - 18, n - 17, n, n - 18, n, n - 1);
        }
      }
    }
    const m = mesh(g, triangles(coords, idx), shell);
    m.castShadow = m.receiveShadow = true;
    const steps = ribs ? Math.ceil(w * 2.6) : 0;
    const light = color === tile ? tileLight : 0x456b92;
    for (let i = 0; i <= steps && steps; i++) {
      const f = (i / steps) * 2 - 1;
      for (let j = 0; j < 3; j++) beam(g, light, at(f, j / 3), at(f, (j + 1) / 3), 0.047, 0.047, 5);
    }
    for (let i = 0; i < 12; i++) beam(g, trim, at(i / 6 - 1, 0), at((i + 1) / 6 - 1, 0), 0.11);
    const a = [(side * w) / 2, y + h * 0.12, d / 2],
      b = [a[0], a[1], -d / 2],
      c = [side * ridge, y + h, 0];
    mesh(g, triangles([...a, ...b, ...c], [0, 1, 2]), shell);
    beam(g, color, a, c, 0.13);
    beam(g, color, b, c, 0.13);
  }
  beam(g, color, [-ridge - 0.4, y + h, 0], [ridge + 0.4, y + h, 0], 0.16);
  block(g, cream, 0, y - 0.12, 0, w - 0.5, 0.32, d - 0.5);
  block(g, red, 0, y - 0.4, 0, w - 1, 0.28, d - 1);
}

function windowUnit(parent, x, y, z, w, h, arched = false, angle = 0, tint = glass) {
  const g = group(parent, x, y, z, angle);
  const r = w * 0.5;
  block(g, red, 0, 0, 0, w + 0.32, h + 0.26, 0.12);
  block(g, dark, 0, 0, 0.09, w, h, 0.1);
  block(g, tint, 0, 0, 0.15, w - 0.18, h - 0.16, 0.035);
  for (let i = -1; i <= 1; i++) block(g, dark, (i * w) / 4, 0, 0.19, 0.045, h, 0.05);
  for (const side of [-1, 1]) block(g, dark, 0, h * 0.18 * side, 0.19, w, 0.055, 0.05);
  block(g, trim, 0, -h / 2 - 0.13, 0.08, w + 0.34, 0.15, 0.43);
  if (arched) {
    mesh(g, new T.CircleGeometry(r, 18, 0, Math.PI), tint, 0, h / 2, 0.14);
    mesh(g, new T.RingGeometry(r, r + 0.19, 20, 1, 0, Math.PI), terra, 0, h / 2, 0.13);
    mesh(g, new T.RingGeometry(r - 0.085, r, 20, 1, 0, Math.PI), dark, 0, h / 2, 0.17);
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI) / 4;
      beam(g, dark, [0, h / 2, 0.18], [r * Math.cos(a), h / 2 + r * Math.sin(a), 0.18], 0.04);
    }
  } else block(g, terra, 0, h / 2 + 0.13, 0.08, w + 0.38, 0.2, 0.26);
}

function gable(g, w, h, bottom, d, color, mat) {
  for (const side of [-1, 1]) {
    const z = (d * side) / 2;
    const face = triangles(
      [-w / 2, bottom, z, w / 2, bottom, z, 0, bottom + h, z],
      side > 0 ? [0, 1, 2] : [2, 1, 0]
    );
    mesh(g, face, brick);
    for (const k of [-1, 1]) {
      beam(
        g,
        cream,
        [0, bottom + h + 0.08, z + side * 0.45],
        [k * (w / 2 + 0.66), bottom - 0.33, z + side * 0.45],
        0.16
      );
      beam(
        g,
        terra,
        [0, bottom + h - 0.52, z + side * 0.06],
        [k * (w / 2 - 0.08), bottom - 0.43, z + side * 0.06],
        0.105
      );
    }
    const slope = Math.atan2(h, w * 0.5);
    const cover = block(
      g,
      color,
      side * w * 0.277,
      bottom + h * 0.5,
      0,
      Math.hypot(h, w * 0.5) * 1.2,
      0.29,
      d + 1.2
    );
    cover.rotation.z = -side * slope;
    for (let z0 = -d / 2 - 0.5; z0 < d / 2 + 0.6; z0 += 0.32) {
      beam(g, tileLight, [0, bottom + h + 0.25, z0], [side * (w / 2 + 0.64), bottom - 0.09, z0], 0.062, 0.062, 6);
    }
  }
  block(g, mat, 0, bottom - 0.15, 0, w, 0.3, d);
  block(g, color, 0, bottom + h + 0.32, 0, 0.34, 0.31, d + 1.72);
}

// The north façade faces the central lawn. Both end bays rise above a recessed two-level porch.
function swasey(parent, mat) {
  const g = group(parent, -25.74, 0, 184.63, Math.PI - 0.155);
  block(g, brick, 0, 5.44, 0, 28.7, 10.88, 10.7);
  block(g, mat, 0, 5.58, -0.08, 23.9, 10.6, 10.93);
  const nave = group(g, 0, 0, -12.35, Math.PI / 2);
  block(nave, mat, 0, 5.24, 0, 20.5, 10.48, 12.25);
  roof(nave, 21.6, 13.6, 3.1, 10.67);
  for (const e of [-1, 1]) {
    for (let i = -2; i <= 2; i++) windowUnit(nave, i * 3.65, 5.49, e * 6.15, 1.55, 4.8, true, e > 0 ? 0 : Math.PI);
  }
  drum(g, brick, 0, 4.2, -22.7, 4.8, 8.4, 14);
  drum(g, tile, 0, 9.6, -22.7, 0.14, 2.8, 14, 5.5);
  roof(g, 30.2, 12.64, 2.82, 11.15, tile, 0.68, true);
  block(g, 0xa48f74, 0, 0.85, 0.03, 28.95, 1.7, 11.04);
  block(g, trim, 0, 1.9, 0, 29.18, 0.32, 11.33);
  for (let i = 0; i < 10; i++) {
    block(g, i % 2 ? 0xcdb9a0 : 0xd7c6ac, 0, 0.105 + i * 0.204, 9.33 - 0.37 * i, 5.35, 0.22, 0.42);
  }
  for (const side of [-1, 1]) {
    const tower = group(g, side * 7.8, 0, 3.0);
    block(tower, mat, 0, 8.19, 0, 5.94, 12.4, 8.75);
    block(tower, 0x9c8772, 0, 0.95, 0, 6.12, 1.93, 8.84);
    block(tower, trim, 0, 2.02, 0, 6.25, 0.31, 8.99);
    gable(tower, 6.04, 2.05, 14.25, 8.8, 0x204f49, mat);
    for (const e of [-1, 1]) {
      block(tower, terra, 2.24 * e, 8.08, 4.45, 1.04, 12.01, 0.23);
      for (const [center, size] of [
        [3.98, 1.85],
        [7.67, 4.78],
        [11.65, 2.15],
        [13.62, 0.51],
      ]) {
        block(tower, 0x24675e, 2.24 * e, center, 4.61, 0.53, size, 0.11);
        block(tower, 0x428679, 2.24 * e, center, 4.68, 0.065, size, 0.04);
      }
      for (const y of [5.24, 10.25, 13.17]) block(tower, trim, 2.24 * e, y, 4.58, 1.1, 0.13, 0.3);
    }
    windowUnit(tower, 0, 0.76, 4.45, 1.15, 1.28);
    windowUnit(tower, 0, 4.0, 4.46, 1.53, 2.42, true);
    windowUnit(tower, 0, 8.47, 4.46, 1.66, 1.71);
    windowUnit(tower, 0, 11.96, 4.46, 1.5, 1.78);
    mesh(tower, new T.CircleGeometry(0.31, 18), cream, 0, 13.87, 4.51);
    for (const y of [6.85, 10.18, 14.89]) block(tower, cream, 0, y, 4.46, 0.9, 0.9, 0.1).rotation.z = Math.PI / 4;
    windowUnit(g, 12.55 * side, 4.24, 5.38, 1.34, 2.68, true);
    for (let i = -1; i <= 1; i++)
      windowUnit(g, side * 14.38, 5.12, i * 3.12, 1.4, 3.35, true, (side * Math.PI) / 2);
    for (const y of [3.66, 8.47]) windowUnit(g, 3.42 * side, y, 5.47, 1.56, 2.75, true);
    block(g, red, side * 2.03, 6.38, 6.9, 0.86, 8.69, 0.91);
    block(g, terra, side * 2.03, 6.4, 7.35, 0.76, 8.2, 0.17);
    block(g, tile, side * 2.03, 6.42, 7.48, 0.29, 6.6, 0.08);
    for (const y of [2.31, 9.87, 10.28]) block(g, trim, side * 2.03, y, 6.9, 1.11, 0.28, 1.16);
    block(g, 0xab8e6e, side * 3.48, 1.15, 7.01, 2, 2.3, 0.7);
    block(g, trim, side * 3.48, 2.73, 7.01, 2, 0.13, 0.88);
    for (let j = 0; j < 6; j++) block(g, tile, side * (2.76 + j * 0.28), 2.5, 7.01, 0.13, 0.5, 0.13);
  }
  block(g, dark, 0, 3.49, 5.52, 2.5, 3.16, 0.31);
  for (let j = -2; j <= 2; j++) block(g, 0x754132, j * 0.46, 3.49, 5.7, 0.08, 3.16, 0.09);
  windowUnit(g, 0, 8.64, 5.52, 2.47, 2.52, true);
  mesh(g, new T.CircleGeometry(1.23, 24, 0, Math.PI), trim, 0, 5.12, 5.6);
  mesh(g, new T.CircleGeometry(0.38, 24), cream, 0, 5.62, 5.69);
  block(g, dark, 0, 5.72, 5.73, 0.046, 0.27, 0.06);
  block(g, dark, 0.095, 5.62, 5.73, 0.22, 0.045, 0.06);
  panel(g, label('怀 士 堂', '#21493d', '#ffe399'), 0, 6.87, 7.5, 3.26, 0.82);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      egg(g, i % 2 ? 0x618c2c : 0x4c882c, side * (6.1 + i * 2.17), 0.73, 8.97, 1.6, 1.0, 1.44, 9);
  }
}

function pavilion(parent) {
  const g = group(parent, 17.07, 0, -34.99, Math.PI - 0.2);
  for (let j = 0; j < 3; j++)
    block(g, j === 2 ? cream : 0xc3ad93, 0, 0.13 + j * 0.24, 0, 9.8 - j * 0.66, 0.28, 9.8 - j * 0.66);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const x = 3.27 * a,
        z = 3.27 * b;
      drum(g, 0xad3a21, x, 3.33, z, 0.31, 5.31, 14);
      drum(g, cream, x, 0.94, z, 0.49, 0.56);
      for (const h of [5.05, 5.52]) block(g, pillar, x, h, z, 1.02, 0.29, 1.02);
      beam(g, 0xa62c1f, [x, 4.32, z], [x - 1.4 * a, 5.58, z], 0.18);
      beam(g, 0xa62c1f, [x, 4.32, z], [x, 5.58, z - 1.4 * b], 0.18);
    }
  for (const angle of [0, Math.PI / 2, Math.PI, 1.5 * Math.PI]) {
    const rail = group(g, 0, 0, 0, angle);
    block(rail, pillar, 0, 5.42, 3.27, 7.4, 0.58, 0.48);
    block(rail, 0xeeb357, 0, 5.68, 3.28, 7.34, 0.072, 0.51);
    panel(rail, label('惺 亭', '#243843', '#ffe29f'), 0, 4.96, 3.59, 1.98, 0.81);
  }
  roof(g, 10.45, 10.45, 4.27, 5.99, 0x374574, 1, true);
  drum(g, 0xa4833b, 0, 10.55, 0, 0.075, 1.2);
  egg(g, 0xe8ad37, 0, 10.89, 0, 0.28, 0.35, 0.28);
  drum(g, 0x2f4c44, 0, 3.84, 0, 0.76, 2.08, 20, 1.22);
  drum(g, 0xb7974c, 0, 2.81, 0, 1.3, 0.21);
  beam(g, dark, [0, 4.8, 0], [0, 6.8, 0], 0.12);
}

function martin(parent, mat) {
  const g = group(parent, 65.78, 0, 18.79, -0.204);
  block(g, mat, 0, 5.32, 0, 51.2, 10.66, 18.4);
  block(g, 0xac8c76, 0, 0.64, 0, 51.7, 1.28, 18.82);
  for (const y of [1.3, 5.89, 9.81]) block(g, trim, 0, y, 0, 51.66, 0.25, 18.86);
  block(g, 0xf2c163, 0, 10.12, 0, 51.49, 0.82, 18.59);
  roof(g, 53.1, 20.5, 4.46, 10.97, tile, 0.94);
  for (const side of [-1, 1]) {
    const face = group(g, 0, 0, 0, side > 0 ? 0 : Math.PI);
    for (let i = -7; i <= 7; i++) {
      if (Math.abs(i) <= 1) continue;
      windowUnit(face, i * 3.38, 3.63, 9.23, 1.46, 2.43, true);
      windowUnit(face, i * 3.38, 7.72, 9.23, 1.46, 2.55);
      block(face, 0xffe39c, i * 3.38, 10.15, 9.59, 0.28, 0.84, 0.93);
    }
    for (let j = -2; j <= 2; j++) {
      for (const y of [3.66, 7.8]) windowUnit(face, 25.65, y, j * 3.36, 1.5, 2.2, y < 5, Math.PI / 2);
    }
    block(face, red, 0, 5.2, 9.37, 9.88, 10.22, 0.71);
    for (let j = -1; j <= 1; j++) {
      windowUnit(face, j * 2.7, 7.52, 9.77, 1.55, 2.41);
      windowUnit(face, j * 2.7, 2.45, 9.77, 2.1, 3.47, true, 0, 0x183235);
    }
    for (let j = -1.5; j <= 1.5; j++) block(face, trim, j * 2.7, 3.07, 10.02, 0.35, 5.29, 0.58);
    panel(face, label('马 丁 堂', '#793c2b', '#fff3cd'), 0, 5.57, 10.4, 3.85, 0.86);
  }
}

export function landmarks(parent) {
  const mat = brickMap();
  swasey(parent, mat);
  pavilion(parent);
  martin(parent, mat);
  const gym = group(parent, 268, 0, 116, 0.01);
  block(gym, 0xe0c6a4, 0, 6.62, 0, 58.92, 13.24, 35);
  for (let i = -6; i <= 6; i++) {
    for (const side of [-1, 1]) {
      block(gym, 0x417787, i * 4.3, 6.72, side * 17.63, 3.68, 10.78, 0.23);
      block(gym, cream, i * 4.3 + 2.04, 6.6, side * 17.92, 0.45, 13.29, 0.7);
    }
  }
  roof(gym, 61.5, 38.1, 3.49, 13.76);
  panel(gym, label('英 东 体 育 馆', '#873c28', '#ffe6a2'), 0, 9.28, 18.34, 14.2, 2.28);
  for (const e of [-1, 1]) {
    const wing = group(parent, 156.1 + e * 5.45, 0, -50.6 + e * 24.94, -0.21);
    block(wing, 0xe0c3a1, 0, 12.25, 0, 60.2, 24.5, 46.2);
    for (let k = 0; k < 5; k++) block(wing, 0x468098, 0, 3.29 + k * 4.38, 0, 60.54, 2.39, 46.61);
    for (let j = -4; j <= 4; j++) block(wing, cream, -30.38, 12.12, j * 5.22, 0.68, 24.45, 0.75);
    block(wing, 0xf7ead8, 0, 24.68, 0, 62, 0.6, 48);
    if (e === 1) panel(wing, label('中 山 大 学 图 书 馆', '#284a45'), 0, 18.7, 23.64, 24, 3.8);
  }
}
