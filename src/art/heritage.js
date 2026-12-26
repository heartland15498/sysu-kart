import * as T from 'three';
import { group, block, egg, drum, mesh, beam, panel, canvasMap, TAU, paint } from './primitives.js';
import { pane } from './glazing.js';
import { timberEntry, entryLamp } from './facade-entry.js';
import { inkSign } from './axis.js';
import { site } from './sites.js';
import { academicBuildings } from './academic.js';
import { sites, axisYaw, onAxis, museumPlan } from '../campus-plan.js';
export { anchors } from '../campus-plan.js';

const cream = 0xd7c7a6,
  step = 0xb7afa2,
  red = 0x87432d,
  terra = 0xaf6248,
  slate = 0x365e53,
  glass = 0x263a39;

function stairs(g, w, front, rise = 1.3, n = 7) {
  for (let j = 0; j < n; j++)
    block(
      g,
      j % 2 === 0 ? 0xb9b2a1 : 0xbcb5a6,
      0,
      ((j + 0.5) * rise) / n,
      front + 0.38 * (n - j),
      w,
      rise / n + 0.01,
      0.398
    );
  for (const e of [-1, 1]) {
    const rail = group(g, e * (w / 2 + 0.12), 0, front);
    beam(rail, cream, [0, 0.58, 0.38 * n], [0, rise + 0.658, 0], 0.156, 0.156, 6);
    for (let j = 0; j <= n; j += 2)
      block(rail, step, 0, ((rise * j) / n + 0.47) / 2, (n - j) * 0.38, 0.213, (rise * j) / n + 0.59, 0.199);
    block(rail, step, 0, 0.49, n * 0.38, 0.457, 0.99, 0.481);
    block(rail, cream, 0, 1.015, n * 0.38, 0.56, 0.12, 0.592);
  }
}
function arcade(g, x, z, w, y, h, col = terra) {
  // A round arch has a dark intrados and a separate ring of voussoirs.
  const rx = w * 0.5;
  const p = group(g, x, y, z);
  block(p, 0x342c28, 0, h * 0.5, -0.244, w, h, 0.09);
  mesh(p, new T.CircleGeometry(rx, 20, 0, Math.PI), 0x342c28, 0, h, -0.217);
  mesh(p, new T.RingGeometry(rx - 0.12, rx + 0.091, 24, 1, 0, Math.PI), 0x713a25, 0, h, 0.03);
  const lintel = mesh(p, new T.RingGeometry(rx + 0.045, rx + 0.39, 24, 1, 0, Math.PI), col, 0, h, 0.068);
  lintel.receiveShadow = true;
  for (let i = 1; i < 18; i++) {
    const a = (i * Math.PI) / 18;
    block(
      p,
      0x80422f,
      Math.cos(a) * (rx + 0.23),
      h + Math.sin(a) * (rx + 0.23),
      0.082,
      0.402,
      0.02,
      0.053
    ).rotation.z = a;
  }
  block(p, 0x243836, 0, h * 0.5, -0.12, w * 0.8, h * 0.947, 0.14);
  for (let i = -2; i <= 2; i++) {
    block(p, pane(0x596c6e), i * w * 0.152, h * 0.51, -0.017, w * 0.125, h * 0.842, 0.061);
    if (i !== 0)
      beam(
        p,
        0x524b3e,
        [0, h, -0.074],
        [Math.sin(i * 0.571) * rx, h + Math.cos(i * 0.571) * rx, -0.077],
        0.043
      );
  }
  block(p, 0x392d24, 0, h * 0.694, 0.043, w * 0.84, 0.104, 0.116);
  block(p, 0x442b23, 0, h, 0.029, w + 0.09, 0.136, 0.205);
  for (const e of [-1, 1]) {
    block(p, col, e * (rx + 0.19), h * 0.5, 0.02, 0.51, h, 0.467);
    block(p, cream, e * (rx + 0.203), h, 0.04, 0.731, 0.237, 0.611);
  }
}
function redHall(root, kit, x, z, w, d, h, yaw, floors = 3, variant = 0) {
  const { mat, roof, windowUnit } = kit;
  const g = group(root, x, 0, z, yaw);
  const stone = variant === 2 ? 0x916956 : 0x978a78;
  block(g, mat, 0, h * 0.5, 0, w, h, d);
  block(g, stone, 0, 0.561, 0, w + 0.225, 1.151, d + 0.221);
  block(g, cream, 0, 1.215, 0, w + 0.41, 0.135, d + 0.373);
  const cols = Math.max(3, Math.floor(w / 4.65)),
    wid = w / cols;
  for (const e of [-1, 1]) {
    const face = group(g, 0, 0, 0, e > 0 ? 0 : Math.PI);
    for (let i = 0; i < cols; i++) {
      const u = (i + 0.5) * wid - w * 0.5;
      for (let j = 0; j < floors; j++) {
        const y = 1.37 + ((j + 0.49) * (h - 1.31)) / floors;
        if (j === 0 && Math.abs(u) < 1.4 && e > 0) continue;
        windowUnit(
          face,
          u,
          y,
          d * 0.5 + 0.032,
          Math.min(2.32, wid * 0.558),
          Math.min(2.63, ((h - 1.45) / floors) * 0.559),
          j === 0 && variant === 1,
          0,
          glass
        );
      }
      block(face, 0xd6b990, u, h - 0.159, d * 0.5 + 0.276, 0.178, 0.652, 0.761);
      if (i > 0 && variant === 0)
        block(face, terra, u - wid * 0.5, h * 0.52, d * 0.5, 0.295, h - 0.68, 0.382);
    }
    const wing = group(face, w / 2, 0, 0, Math.PI / 2);
    const sideN = Math.max(2, Math.floor(d / 4.45));
    for (let i = 0; i < sideN; i++)
      for (let j = 0; j < floors; j++)
        windowUnit(
          wing,
          ((i + 0.5) * d) / sideN - d * 0.5,
          1.46 + ((j + 0.47) * (h - 1.51)) / floors,
          0.018,
          Math.min((d / sideN) * 0.52, 2.02),
          2.2,
          j === 0,
          0,
          0x374745
        );
  }
  roof(g, w + 1.86, d + 1.98, Math.min(4.12, d * 0.221), h + 0.47, variant === 2 ? 0x5f6a52 : slate, 0.849);
  timberEntry(g, 0, 1.163, d * 0.5 + 0.246, 2.413, 3.008);
  if (variant === 1) {
    block(g, 0x613f2e, 0, 5.06, d * 0.5 + 1.28, 6.12, 0.166, 2.78);
    for (const e of [-1, 1]) drum(g, red, e * 2.37, 3.09, d * 0.5 + 2.23, 0.137, 4.03);
  }
  return g;
}

function tenFriends(root, kit) {
  // No. 537 faces north into the garden, one building west of No. 536.
  const [x, z] = sites.十友堂;
  const g = redHall(root, kit, x, z, 48.3, 17.6, 12.64, Math.PI - 0.216, 3, 2);
  g.name = '十友堂';
  const porch = group(g, 0, 0, 8.82);
  block(porch, 0x7f6244, 0, 5.03, 1.11, 48.73, 0.221, 2.77);
  block(porch, slate, 0, 5.598, 1.11, 49, 0.275, 3.03).rotation.x = 0.316;
  for (let x = -23.15; x < 23.2; x += 4.21) {
    block(porch, 0xae714e, x, 2.734, 1.771, 0.412, 4.647, 0.474);
    block(porch, cream, x, 1.16, 1.771, 0.53, 0.842, 0.612);
    block(porch, 0x765038, x, 4.673, 1.778, 0.621, 0.422, 0.621);
  }
  for (const x of [-11, 0, 11]) {
    const top = group(g, x, -1.17, 4.24);
    block(top, red, 0, 16.064, 0, 3.17, 2.1, 2.08);
    block(top, glass, 0, 16.285, 1.066, 2.336, 0.807, 0.123);
    for (let j = 0; j < 4; j++) block(top, 0x946754, 0, 16.042 + j * 0.176, 1.145, 2.44, 0.052, 0.057);
    for (const side of [-1, 1])
      block(top, slate, side * 0.942, 17.147, 0, 2.261, 0.227, 2.912).rotation.z = -side * 0.39;
  }
  block(porch, 0xbeb49e, 0, 1.012, 0.963, 48.73, 0.224, 2.172);
  block(porch, cream, 0, 1.151, 1.912, 48.73, 0.126, 0.298);
  panel(porch, inkSign('十 友 堂'), 0, 4.38, 2.172, 2.53, 0.67);
  stairs(porch, 4.28, 0.55, 1.14, 5);
}

function grantHall(root, kit) {
  const g = site(root, '格兰堂', -0.211);
  const { roof, mat, windowUnit } = kit;
  block(g, mat, 0, 7.94, -1.782, 36.45, 15.914, 13.24);
  block(g, 0x978672, 0, 1.462, -0.025, 36.89, 2.98, 16.185);
  block(g, cream, 0, 3.02, -0.026, 37.052, 0.232, 16.247);
  roof(g, 38.65, 18.484, 3.51, 16.2, 0x416f58, 0.699);
  for (let i = -3; i <= 3; i++) {
    const u = i * 4.686;
    arcade(g, u, 7.84, 3.575, 3.125, 6.149);
    for (const j of [-1, 1]) windowUnit(g, u + j * 0.886, 14.013, 5.076, 1.231, 1.682, false);
    if (Math.abs(i) > 1) {
      block(g, 0x4b534b, u, 1.517, 8.126, 2.14, 1.46, 0.22);
      block(g, step, u, 3.776, 8.096, 4.56, 0.23, 0.379);
      for (let j = -3; j <= 3; j++) block(g, 0x85634a, u + j * 0.502, 3.47, 8.09, 0.148, 0.724, 0.139);
    }
    block(g, 0xc18a68, u, 12.019, 6.282, 4.77, 1.272, 3.6);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 3; k++)
        windowUnit(g, 18.29 * s, 4.606 + 4.037 * k, j * 3.02 - 6, 1.69, 2.406, k === 0, (s * Math.PI) / 2);
    block(g, kit.mat, s * 17.11, 8.08, 6.52, 2.47, 15.4, 3);
  }
  block(g, 0x91553e, 0, 12.19, 6.56, 34.86, 1.18, 3.11);
  const steeple = group(g, 0, 0, 0);
  block(steeple, 0xcb8960, 0, 19.415, 0, 4.52, 4.454, 4.592);
  for (const yaw of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    const face = group(steeple, 0, 0, 0, yaw);
    block(face, 0x493f33, 0, 20.3, 2.313, 2.45, 1.877, 0.08);
    for (const x of [-0.86, 0, 0.86]) block(face, cream, x, 20.3, 2.364, 0.099, 1.88, 0.093);
  }
  roof(steeple, 5.83, 5.7, 1.51, 21.89, 0x3d6355, 0.94);
  stairs(g, 8.37, 8.21, 3, 12);
  panel(g, inkSign('中山大学校史馆', '#b46e50', '#ffd996'), 0, 12.248, 8.189, 6.425, 0.962);
}

function cottages(root, kit) {
  const black = site(root, '黑石屋', -0.161);
  block(black, kit.mat, 0, 4.34, 0, 20.37, 8.69, 10.98);
  block(black, 0xa3927b, 0, 0.63, 0, 20.67, 1.32, 11.28);
  kit.roof(black, 22.4, 12.76, 2.98, 8.84, slate, 0.873);
  const tower = group(black, 8.6, 0, 5.1);
  drum(tower, kit.mat, 0, 5.5, 0, 2.86, 11.02, 8);
  drum(tower, 0xa08e76, 0, 0.58, 0, 2.98, 1.22, 8);
  drum(tower, slate, 0, 12.02, 0, 0.377, 2.47, 8, 3.76);
  for (let j = 0; j < 5; j++) drum(tower, slate, 0, 13.33 + 0.19 * j, 0, 0.36 - j * 0.055, 0.2, 8);
  for (let j = 0; j < 8; j++) {
    const side = group(tower, 0, 0, 0, ((j + 0.5) * Math.PI) / 4);
    for (const y of [3.6, 7.35]) kit.windowUnit(side, 0, y, 2.66, 1.24, 1.52);
    block(side, 0x796048, 0, 5.71, 2.65, 2.25, 0.17, 0.22);
  }
  for (const e of [-1, 1]) {
    const front = group(black, 0, 0, 0, e > 0 ? 0 : Math.PI);
    for (let j = -2; j <= 2; j++) {
      if (j === 2 && e > 0) continue;
      kit.windowUnit(front, 3.48 * j, 3.98, 5.53, j === 0 ? 2.68 : 1.7, 4.82, true, 0, glass);
    }
    for (const y of [3.1, 6.54])
      for (let j = -1; j <= 1; j++) kit.windowUnit(front, 10.21, y, 3.1 * j, 1.5, 2.17, false, Math.PI / 2);
  }
  stairs(black, 3.3, 5.51, 1.33);
  // Taller west entrance with an arched transom and a red canopy.
  const side = group(black, -7.62, 0, -0.92, -Math.PI / 2);
  block(side, kit.mat, 0, 5.6, 0, 7.9, 11.28, 6.38);
  kit.roof(side, 9.95, 8.54, 2.02, 11.49, slate, 0.97);
  for (let j = -1; j <= 1; j++)
    for (const y of [6.88, 9.84]) kit.windowUnit(side, j * 2.46, y, 3.22, 1.51, 1.67);
  kit.windowUnit(side, 0, 2.85, 3.31, 2.34, 3.56, true, 0, 0x203139);
  timberEntry(side, 0, 1.213, 3.56, 2.325, 3.127);
  entryLamp(side, 1.734, 3.406, 3.224);
  block(side, 0xb55e3e, 0, 5.76, 4.02, 4.53, 0.23, 1.94);
  block(side, 0x8b3f2d, 0, 5.672, 5.01, 4.627, 0.207, 0.153);
  for (const e of [-1, 1]) block(side, 0xa66141, e * 1.76, 5.44, 3.91, 0.33, 0.56, 1.42);
  stairs(side, 3.42, 3.33, 1.21, 6);
  panel(side, inkSign('黑石屋', '#6e422b', '#e2c990', true), -2.06, 2.99, 3.28, 0.58, 1.61);
  // No. 309 is south of the library, across Lingnan Road. Keep the
  // white walk along its northern façade separate from the black house.
  const home = site(root, '陈寅恪故居', Math.PI - 0.209);
  block(home, kit.mat, 0, 4.04, 0, 24.35, 8.25, 11.91);
  kit.roof(home, 26.06, 13.86, 3.24, 8.42, 0x536c57, 0.89);
  for (const e of [-1, 1]) {
    const face = group(home, 0, 0, 0, e > 0 ? 0 : Math.PI);
    for (let j = -3; j <= 3; j++) {
      const u = j * 3.38;
      kit.windowUnit(face, u, 6.13, 5.97, 1.46, 2.34);
      kit.windowUnit(face, u, j ? 2.62 : 1.86, 5.97, 1.55, j ? 2.32 : 3.25, true);
      if (j === 0) continue;
      for (const d of [-1, 1]) block(face, 0x355343, u + d * 1.09, 6.16, 6.1, 0.58, 2.33, 0.16);
    }
    block(face, cream, 0, 4.21, 6.68, 24.93, 0.28, 2.04);
    for (let j = -3.5; j <= 3.5; j++) block(face, terra, j * 3.36, 2.09, 7.39, 0.41, 4.24, 0.41);
  }
  block(home, 0xe9e1cc, 0, -0.025, 12.77, 36, 0.049, 1.52);
  panel(home, inkSign('陈寅恪故居', '#52301f', '#ffebc9', true), -1.64, 2.1, 7.62, 0.39, 1.37);
  const hall = site(root, '梁銶琚堂', -0.205);
  block(hall, 0xc6a17c, 0, 7.95, 0, 59, 15.94, 35.867);
  for (const side of [-1, 1]) {
    const porch = group(hall, 0, 0, 0, side > 0 ? Math.PI : 0);
    block(porch, 0xba784f, 0, 7.434, 18.16, 44, 14.29, 1.22);
    for (const y of [6.348, 11.357]) {
      block(porch, pane(0x517380), 0, y, 18.921, 42.1, 3.329, 0.179);
      block(porch, 0xe8dabf, 0, y + 1.793, 18.984, 43.42, 0.364, 0.34);
      for (let j = -14; j <= 14; j++) block(porch, 0xe7dbc1, j * 1.446, y, 19.05, 0.108, 3.388, 0.114);
    }
    for (let i = -4; i <= 4; i++) block(porch, 0x253e45, i * 3.348, 2.122, 18.927, 3.081, 4.176, 0.279);
    panel(porch, inkSign('梁 銶 琚 堂', '#a98263', '#ffe4ae'), 0, 8.935, 19.265, 8.33, 1.438);
    stairs(porch, 24, 19.1, 0.94, 5);
  }
  block(hall, cream, 0, 16.2, 0, 63.7, 0.56, 39.87);
}

function westMuseum(root, kit) {
  // A closed courtyard, with the long arcade on the east. The old
  // octagonal pavilion stands outside the museum, in a small forecourt.
  for (const [u, v, w, d] of museumPlan) {
    const [x, z] = onAxis(u, v);
    const wing = group(root, x, 0, z, axisYaw);
    const h = v ? 14 : 16;
    block(wing, kit.mat, 0, h / 2, 0, w, h, d);
    block(wing, 0x8c8278, 0, 0.52, 0, w + 0.35, 1.09, d + 0.35);
    block(wing, 0x8a9796, 0, h, 0, w, 0.36, d);
    for (const e of [-1, 1]) {
      block(wing, cream, 0, h - 2.1, (e * d) / 2, w + 0.91, 0.26, 1.1);
      block(wing, slate, 0, h + 0.52, e * d * 0.5, w + 1.11, 0.34, 1.57);
      block(wing, slate, e * w * 0.5, h + 0.52, 0, 1.57, 0.34, d + 1.11);
      if (v) {
        const side = group(wing, 0, 0, (e * d) / 2, e > 0 ? 0 : Math.PI);
        for (let j = -6; j <= 6; j++) {
          block(side, glass, 5.13 * j, 8.4, 0.06, 3.12, 4.62, 0.194);
          block(side, cream, 5.13 * j, 6.11, 0.18, 3.36, 0.18, 0.33);
        }
      }
    }
    if (u === -238) continue;
    const face = group(wing, w / 2, 0, 0, Math.PI / 2);
    for (let i = -Math.floor(d / 10); i <= Math.floor(d / 10); i++) {
      if (v === 0 && Math.abs(i) <= 1) continue;
      arcade(face, i * 4.68, 0.32, 3.64, 0.28, 3.31);
      kit.windowUnit(face, i * 4.68, 9.22, 0.1, 2.63, 3.82, true);
    }
  }
  const g = site(root, '博物馆', Math.PI / 2 + axisYaw);
  block(g, kit.mat, 0, 9.82, 2.5, 20.3, 19.68, 18.3);
  block(g, cream, 0, 15.47, 11.8, 20.7, 0.35, 0.5);
  kit.roof(group(g, 0, 0, 2.5), 22.23, 20.14, 3.12, 19.92, slate, 0.85);
  arcade(g, 0, 11.975, 9.088, 0.23, 7.648);
  panel(g, inkSign('中山大学博物馆', '#3b271a', '#ecc771'), 0, 14.46, 12.15, 10.72, 1.489);
  const plaza = site(root, '八角亭', Math.PI / 2 + axisYaw);
  const tile = canvasMap(
    512,
    512,
    (ctx) => {
      ctx.fillStyle = '#9f9e93';
      ctx.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = ['#c2bdb0', '#bebaaa', '#c8c3b9', '#c6bfb2'][(i * j + 3 * i + j) % 4];
          ctx.fillRect(64 * i, 64 * j, 63.1, 63.1);
        }
    },
    true
  );
  tile.repeat.set(6, 3);
  const paving = mesh(plaza, new T.PlaneGeometry(50, 22), paint(tile), 0, 0.012, 0);
  paving.rotation.x = -Math.PI / 2;
  paving.receiveShadow = true;
  for (const e of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const flower = group(plaza, e * 19.08, 0, -4.3 + i * 8.6);
      block(flower, step, 0, 0.225, 0, 5.11, 0.476, 6.26);
      block(flower, 0x587d3c, 0, 0.6, 0, 4.72, 0.302, 5.873);
      for (let j = 0; j < 8; j++) {
        const x = 1.85 * Math.sin(j * 3.1 + i * 4.521),
          z = 2.357 * Math.cos(j * 5.1);
        egg(flower, 0x6f9a35, x, 0.758, z, 0.736, 0.435, 0.735, 8);
      }
    }
    for (const offset of [-8, 8]) {
      const lamp = group(plaza, e * 15.33, 0, offset);
      drum(lamp, 0x514f45, 0, 2.08, 0, 0.069, 4.18, 8);
      block(lamp, 0x514d44, 0, 4.11, 0, 1.231, 0.278, 0.343);
      block(lamp, 0xfce9c9, 0, 4.063, 0, 1.26, 0.133, 0.364);
    }
  }
  const octagon = group(plaza);
  for (let i = -7; i <= 7; i++) block(plaza, 0xb8b3a1, i * 3.54, 0.033, 0, 0.054, 0.048, 22);
  for (let i = 0; i < 3; i++)
    block(octagon, 0xc0b7a7, 0, 0.081 + i * 0.177, 0, 12.9 - 0.58 * i, 0.162, 12.9 - 0.58 * i);
  octagon.position.y = 0.102;
  drum(octagon, 0xab6241, 0, 1.77, 0, 5.127, 3.57, 8);
  for (let j = 0; j < 8; j++) {
    const a = group(octagon, 0, 0, 0, ((j + 0.5) * Math.PI) / 4);
    block(a, glass, 0, 1.74, 4.814, 2.456, 3.17, 0.177);
    block(a, 0xb5aa9a, 0, 3.185, 4.951, 2.997, 0.234, 0.273);
    for (const e of [-1, 1]) block(a, 0xaa5e41, 1.45 * e, 1.833, 4.774, 0.295, 3.55, 0.431);
    for (let i = -1; i <= 1; i++) block(a, 0x5e5749, i * 0.642, 1.83, 4.963, 0.061, 2.781, 0.088);
    beam(a, 0x607279, [0, 4.899, 3.3], [0, 3.39, 7.84], 0.118);
  }
  drum(octagon, 0x3b4a63, 0, 4.94, 0, 1.491, 3.097, 8, 7.37);
  drum(octagon, 0xb96846, 0, 6.218, 0, 2.238, 1.197, 8);
  drum(octagon, 0x394c68, 0, 7.778, 0, 0.123, 2.45, 8, 3.21);
}

function library(root, kit) {
  const g = site(root, '图书馆', -0.224);
  // The south range wraps a tree-filled open court. The narrower north
  // section steps back toward the separate Chen Jiageng Hall.
  for (const [x, z, w, d, h] of [
    [17, -36, 18, 59, 24.1],
    [1, -58, 43, 29, 21.9],
    [19, -5, 46, 25, 22.8],
    [-12, 7, 37, 21, 20.8],
    [0, 12, 55, 14, 19.9],
    [34, 22, 15.4, 59, 19.3],
    [-17.7, 31, 13.8, 34, 17.8],
    [5, 48, 65, 14.8, 17.9],
    [-19, 49, 24, 29, 18.7],
  ]) {
    const wing = group(g, x, 0, z);
    const wall = w < d ? group(wing, 0, 0, 0, Math.PI / 2) : wing;
    const a = Math.max(w, d),
      b = Math.min(w, d);
    block(wall, kit.mat, 0, h / 2, 0, a, h, b);
    for (let level = 0; level < 4; level++) {
      const y = (level * (h - 2.2)) / 4 + 3;
      block(wall, pane(0x355764), 0, y, 0, a + 0.26, 2.522, b + 0.288);
      block(wall, cream, 0, y - 1.25, 0, a + 0.37, 0.18, b + 0.368);
    }
    for (const e of [-1, 1]) {
      for (let j = -a * 0.5; j <= a / 2; j += 3.49)
        block(wall, 0xb17860, j, h / 2, e * (b / 2 + 0.12), 0.547, h, 0.43);
      for (let j = -b * 0.5; j <= b / 2; j += 3.49)
        block(wall, 0xb17860, e * (a / 2 + 0.1), h / 2, j, 0.388, h, 0.461);
    }
    kit.roof(wall, a + 3.25, b + 3.48, 4.48, h + 0.28, 0x316e5c, 0.91);
  }
  const turret = group(g, -7.7, 0, -13.2);
  drum(turret, kit.mat, 0, 12.64, 0, 4.84, 25.3, 12);
  for (let j = 0; j < 12; j++) {
    const bay = group(turret, 0, 0, 0, (j * TAU) / 12);
    block(bay, 0x355764, 0, 23.1, 4.71, 1.88, 2.42, 0.13);
    block(bay, cream, 1.15, 23.2, 4.75, 0.2, 3.11, 0.23);
  }
  for (const y of [19, 21.5, 25.1]) drum(turret, cream, 0, y, 0, 5.04, 0.26, 12);
  drum(turret, 0x315f52, 0, 26.53, 0, 0.49, 2.71, 8, 5.78);
  const port = group(g, -20.75, 0, 6.5, -Math.PI / 2);
  stairs(port, 18.12, 10.85, 2.824, 14);
  block(port, 0x3b5556, 0, 6.177, 10.228, 17.41, 7, 1.027);
  for (let i = -3; i <= 3; i++) block(port, cream, i * 2.68, 6.312, 10.893, 0.538, 7.313, 0.491);
  block(port, 0xe8d6b6, 0, 10.542, 10.402, 20.2, 2.012, 3.847);
  panel(port, inkSign('中山大学图书馆', '#e0ceb1', '#203a35'), 0, 10.555, 12.388, 12.33, 1.68);
}

export function heritage(root, kit) {
  tenFriends(root, kit);
  const [x, z] = sites.化学南楼;
  const chemistry = redHall(root, kit, x, z, 54.3, 19.1, 15.2, Math.PI + axisYaw, 3, 2);
  chemistry.name = '化学南楼';
  // Shallow projecting centre bay. The row of dormers belongs to No. 537.
  block(chemistry, kit.mat, 0, 7.58, 9.86, 10.8, 15.2, 1.13);
  for (let i = -1; i <= 1; i++) {
    kit.windowUnit(chemistry, i * 3.18, 3.17, 10.47, 2.32, 3.6, true);
    for (const y of [8.16, 12.53]) kit.windowUnit(chemistry, i * 3.18, y, 10.47, 2.24, 2.91);
  }
  block(chemistry, cream, 0, 5.98, 10.5, 11.47, 0.26, 1.31);
  timberEntry(chemistry, 0, 1.309, 10.813, 2.27, 3.46);
  for (const side of [-1, 1]) {
    block(chemistry, 0xc58a62, side * 5.02, 3.57, 10.566, 0.42, 4.75, 0.551);
    entryLamp(chemistry, side * 1.587, 3.275, 10.713);
  }
  panel(chemistry, inkSign('536', '#674235', '#f3db98'), 0, 5.46, 10.94, 2.31, 0.74);
  stairs(chemistry, 9.9, 10.34);
  academicBuildings(root, kit);
  yongfang(root, kit);
  grantHall(root, kit);
  cottages(root, kit);
  westMuseum(root, kit);
  library(root, kit);
  for (const [x, z, w, d, h, yaw, n, style] of [
    [-201, 182, 48.72, 33, 18, -0.2, 4, 1],
    [99, -185, 31, 17.5, 13.89, -0.2, 3, 1],
    [79, -71, 49.57, 20.38, 14, -0.201, 3, 2],
    [104, 149, 21.8, 9.7, 8.9, -0.168, 2, 1],
    [-93, 53, 40.5, 9.6, 9.7, -0.199, 2, 0],
    [-145, 71, 37.3, 10.35, 9.6, -0.199, 2, 0],
    [-161, 144, 34.36, 10.363, 10, -0.201, 2, 2],
  ])
    redHall(root, kit, x, z, w, d, h, yaw, n, style);
}

// The renovated east lobby has a central arcade between two hipped end towers.
// The former fan walls and long east staircase were removed during rebuilding.
function yongfang(root, { mat, roof, windowUnit }) {
  const g = site(root, '永芳堂', Math.PI / 2 - 0.203);
  block(g, mat, 0, 9.02, -0.586, 30.91, 18.09, 60.22);
  block(g, 0xae9b84, 0, 0.734, 0, 31.2, 1.443, 61.41);
  for (const y of [1.39, 5.365, 9.438, 13.612, 17.794]) block(g, cream, 0, y, 0, 31.41, 0.238, 61.37);
  const front = group(g, 0, 0, 29.875);
  for (const e of [-1, 1]) {
    for (let j = -6; j <= 6; j++) {
      const u = j * 4.12;
      windowUnit(g, e * 15.502, 3.105, u, 2.144, 2.62, true, (e * Math.PI) / 2);
      for (const y of [7.361, 11.52, 15.617])
        windowUnit(g, e * 15.504, y, u, 2.362, 2.715, false, (e * Math.PI) / 2);
    }
    const wing = group(front, e * 13.785, 0, -1.41);
    block(wing, mat, 0, 9.263, 0, 6.362, 18.581, 7.005);
    for (const y of [1.334, 4.453, 8.31, 12.265, 16.21, 18.443])
      block(wing, cream, 0, y, 0, 6.58, 0.19, 7.337);
    windowUnit(wing, 0, 3.983, 3.614, 1.818, 4.94, true);
    for (const y of [10.15, 14.034])
      for (const s of [-1, 1]) windowUnit(wing, s * 0.84, y, 3.619, 1.138, 1.871, y > 12);
    roof(wing, 7.953, 8.149, 2.34, 18.984, 0x385e4e, 1, true);
  }
  block(front, mat, 0, 8.065, 0.51, 21.973, 15.113, 1.091);
  for (let j = -2; j <= 2; j++) {
    arcade(front, j * 4.22, 1.53, j === 0 ? 3.214 : 2.796, 1.321, 4.48);
    windowUnit(front, j * 4.22, 10.21, 1.181, 2.87, 2.395, false, 0, 0x2b4145);
    if (j) windowUnit(front, j * 4.22, 13.578, 1.171, 2.89, 1.736);
  }
  for (const y of [8.252, 12.124, 14.87]) block(front, cream, 0, y, 1.544, 22.284, 0.267, 0.638);
  const porch = group(front, 0, 0, 0.25);
  block(porch, slate, 0, 16.727, 0.348, 22.155, 0.261, 4.688).rotation.x = 0.805;
  for (let j = 0; j < 54; j++)
    block(porch, 0x597768, -10.853 + j * 0.41, 16.825, 0.351, 0.081, 0.187, 4.65).rotation.x = 0.805;
  panel(front, inkSign('中山纪念馆', '#552f24', '#f7e4b2'), 0, 13.577, 1.282, 3.45, 0.799);
  stairs(front, 18.63, 1.735, 1.276, 7);
  block(front, 0xada498, 0, -0.041, 8.226, 30.323, 0.041, 10.973);
}
