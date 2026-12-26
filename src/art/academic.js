import * as T from 'three';
import { group, block, mesh, panel, drum, polygon, TAU } from './primitives.js';
import { site } from './sites.js';
import { inkSign } from './axis.js';
import { axisYaw } from '../campus-plan.js';
import { pane } from './glazing.js';
import { entryLamp, glazedEntry, timberEntry } from './facade-entry.js';

const stone = 0xe1d4b9,
  green = 0x406c5d,
  dark = 0x324e51;

// Keep the dining hall's fan-shaped OSM outline. The deep-green roof steps
// back towards the courtyard instead of forming another rectangular block.
export function diningRoof(root, outline, h) {
  const tier = (factor) => outline.map(([x, z]) => [356 + (x - 356) * factor, -284 + (z + 284) * factor]);
  for (const [scale, y, height] of [
    [1.025, h, 0.39],
    [0.818, h + 0.4, 3.75],
    [0.59, h + 4.16, 2.83],
  ]) {
    const pts = tier(scale);
    polygon(root, pts, y + height, green).castShadow = true;
    for (let j = 1; j < pts.length; j++) {
      const [x, z] = pts[j - 1],
        [u, v] = pts[j];
      const f = group(root, (x + u) / 2, y, (z + v) / 2, Math.atan2(z - v, u - x));
      const w = Math.hypot(x - u, z - v);
      if (height > 1) block(f, dark, 0, height / 2, 0, w + 0.23, height, 0.31);
      block(f, stone, 0, height, 0, w + 0.92, 0.48, 1.41);
      block(f, green, 0, height + 0.34, 0, w + 0.69, 0.34, 1.27);
    }
  }
  const lobby = group(root, 317.9, 0, -301.1, Math.PI + 0.534);
  block(lobby, stone, 0, 9.6, 0, 15.45, 19.46, 3.45);
  block(lobby, dark, 0, 9.54, 1.81, 12.46, 15.36, 0.45);
  for (let i = -2; i <= 2; i++) block(lobby, stone, i * 2.96, 9.55, 2.19, 0.69, 15.66, 0.71);
  panel(lobby, inkSign('松涛园'), 0, 4.06, 2.72, 7.78, 1.56);
}

// Keep storey height consistent across adjacent wings. Reuse the classroom
// textures at their normal scale instead of drawing a mesh for every window.
function wing(g, kit, x, z, w, d, floors, skin = 0, tiled = false) {
  const m = group(g, x, 0, z);
  const h = 3.72 * floors + 0.6;
  const box = new T.BoxGeometry(w, h, d);
  const uv = box.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const bays = Math.max(1, Math.round((i < 8 ? d : w) / 3.7));
    uv.setXY(i, uv.getX(i) * bays, uv.getY(i) * floors);
  }
  const body = mesh(m, box, kit.facades[skin], 0, h / 2, 0);
  body.castShadow = body.receiveShadow = true;
  for (const y of [0.43, h - 0.28]) block(m, y < 1 ? 0xa28b7a : stone, 0, y, 0, w + 0.35, 0.94, d + 0.35);
  if (tiled) {
    const eaves = w >= d ? m : group(m, 0, 0, 0, Math.PI / 2);
    kit.roof(eaves, Math.max(w, d) + 1.9, Math.min(w, d) + 2, 3.66, h + 0.56, green, 0.89);
  } else {
    block(m, 0xa5a39a, 0, h + 0.21, 0, w + 0.42, 0.42, d + 0.42);
    for (const e of [-1, 1]) {
      block(m, stone, 0, h + 0.51, (e * d) / 2, w, 0.68, 0.31);
      block(m, stone, (e * w) / 2, h + 0.51, 0, 0.31, 0.68, d);
    }
  }
  return h;
}

function northLawn(root, kit) {
  for (const [name, w, d, n, skin] of [
    ['化学北楼', 58.6, 15.3, 5, 0],
    ['激光光学大楼', 43.5, 15.8, 4, 1],
    ['伍舜德图书馆', 35, 45.2, 4, 2],
  ]) {
    const g = site(root, name, axisYaw),
      h = wing(g, kit, 0, 0, w, d, n, skin);
    block(g, 0xc4aa8b, 0, h + 1.1, -d * 0.17, w * 0.54, 1.79, d * 0.27);
    block(g, 0xcfcac0, 0, h + 2, -d * 0.17, w * 0.54 + 0.73, 0.23, d * 0.27 + 0.56);
    for (const e of [-1, 1]) {
      for (let j = -3; j <= 3; j++) block(g, stone, (w * j) / 7, h * 0.5, (e * d) / 2, 0.65, h, 0.64);
      for (let j = 0; j < 3; j++) {
        block(g, 0xd9d6c9, e * (w * 0.37 + j * 1.87), h + 0.78, 2, 1.27, 1.22, 2.4);
        block(g, 0x617473, e * (w * 0.37 + j * 1.87), h + 1.41, 2, 0.91, 0.08, 1.41);
      }
    }
    glazedEntry(g, 0, 0.075, d / 2 + 0.184, 5.12, 3.77, 2);
    block(g, stone, 0, 4.08, d / 2 + 1.29, 9.74, 0.44, 3.32);
    block(g, 0x6f6c5f, 0, 3.829, d / 2 + 1.29, 9.16, 0.074, 3.09);
    for (const e of [-1, 1]) {
      block(g, stone, 3.54 * e, 1.924, d / 2 + 2.32, 0.37, 3.93, 0.45);
      block(g, 0x9b907d, 3.54 * e, 0.325, d / 2 + 2.32, 0.52, 0.686, 0.584);
      entryLamp(g, e * 2.92, 2.641, d / 2 + 0.164);
    }
    if (name !== '化学北楼') panel(g, inkSign(name), 0, 4.73, d / 2 + 2.98, 7.62, 1.07);
  }
  // Four different silhouettes frame the bend. The outer two are taller
  // classroom blocks, the inner two are traditional pitched-roof halls.
  for (const [name, w, d, n, skin] of [
    ['哲生堂', 46.5, 19.8, 4, 1],
    ['荣光堂', 36.8, 15.7, 4, 0],
  ]) {
    const g = site(root, name, axisYaw),
      h = wing(g, kit, 0, 0, w, d, n, skin, true);
    for (let j = -4; j <= 4; j++) {
      const a = j * (w / 9);
      block(g, kit.mat, a, 2.42, d / 2 + 0.14, 4.07, 4.84, 0.42);
      kit.windowUnit(g, a, 1.94, d / 2 + 0.43, 2.36, 2.9, true);
      if (j === 0) timberEntry(g, 0, 0.16, d / 2 + 0.711, 2.25, 3.2);
      block(g, 0xa45138, a + w / 18, h / 2, d / 2 + 0.25, 0.57, h, 0.59);
    }
    for (const e of [-1, 1]) {
      block(g, stone, 0, 5.03, e * (d / 2 + 0.32), w + 0.4, 0.33, 0.81);
      block(g, 0x5c7763, 0, 5.32, e * (d / 2 + 0.4), w + 0.6, 0.2, 1.24);
    }
    panel(g, inkSign(name), 0, 5.94, d / 2 + 0.94, 4.13, 1.08);
    for (const x of [-11, 0, 11]) {
      block(g, 0x955443, x, h + 2.16, 4.62, 3.26, 2.84, 2.69);
      block(g, dark, x, h + 2.77, 6, 2.27, 1.28, 0.11);
      for (const e of [-1, 1])
        block(g, green, x + e * 0.91, h + 3.62, 4.81, 2.39, 0.23, 3.39).rotation.z = -e * 0.38;
    }
  }
  const first = site(root, '第一教学楼', axisYaw);
  wing(first, kit, -18.4, 0, 16, 41.1, 6, 2);
  wing(first, kit, 8.6, -10, 38.5, 13.9, 6, 1);
  wing(first, kit, 10.4, 12.3, 33.1, 14.8, 5, 2);
  // The west approach used to have a canopy in front of a continuous
  // row of classroom windows. The vestibule stays inside the existing slab.
  const lobby = group(first, -26.51, 0, 0, -Math.PI / 2);
  block(lobby, 0x706853, 0, 1.872, 0.125, 17.18, 3.85, 0.28);
  glazedEntry(lobby, 0, 0.145, 0.303, 7.17, 3.5, 3);
  for (const side of [-1, 1]) {
    block(lobby, pane(0x2f4a46), side * 6.16, 1.991, 0.304, 4.31, 3.38, 0.09);
    for (const x of [4.08, 6.1, 8.1]) block(lobby, stone, x * side, 1.963, 0.477, 0.212, 3.54, 0.286);
    entryLamp(lobby, side * 3.837, 2.56, 0.4);
    for (const x of [3.86, 7.94]) {
      block(lobby, 0xcfc4ad, x * side, 1.853, 2.27, 0.487, 3.76, 0.452);
      block(lobby, 0x958b75, x * side, 0.36, 2.27, 0.606, 0.75, 0.627);
      block(lobby, stone, x * side, 3.55, 2.27, 0.78, 0.224, 0.785);
    }
  }
  block(lobby, 0xb2a891, 0, 0.047, 1.54, 17.28, 0.17, 2.82);
  // Join the western threshold to the footpath, below the paving level.
  block(lobby, 0xb9b5a7, 0, -0.119, 5.475, 5.08, 0.086, 5.33);
  block(lobby, 0x726e60, 0, 3.704, 1.26, 17.49, 0.129, 3.25);
  block(lobby, stone, 0, 3.963, 1.26, 17.64, 0.425, 3.44);
  block(lobby, 0x80755d, 0, 4.216, 1.26, 17.81, 0.083, 3.56);
  block(lobby, 0x234439, 0, 4.454, 3.047, 9.267, 1.503, 0.184);
  panel(lobby, inkSign('第一教学楼', '#e5d4aa', '#244138'), 0, 4.457, 3.158, 9.02, 1.241);
  const second = site(root, '第二教学楼', axisYaw);
  wing(second, kit, 10.7, -20.9, 50.3, 14.5, 6, 0);
  wing(second, kit, -1, 0.3, 15, 36, 6, 3);
  wing(second, kit, 28.8, -0.14, 15.6, 33.5, 6, 3);
  wing(second, kit, 1, 19.8, 69.9, 12.9, 6, 0);
  for (let j = 1; j <= 6; j++) block(second, stone, 2.1, j * 3.74, 26.5, 68, 0.39, 1.52);
}

function riverEnd(root, kit) {
  const hall = site(root, '岭南堂', axisYaw);
  block(hall, 0x304540, 0, 4.85, 0, 25.72, 9.9, 25.72);
  for (let i = 0; i < 4; i++) {
    const side = group(hall, 0, 0, 0, (i * Math.PI) / 2);
    block(side, pane(0x152f34), 0, 3.13, 12.97, 20.1, 6.31, 0.4);
    for (let j = -4; j <= 4; j++) {
      block(side, 0x6d8886, j * 2.48, 4.5, 13.28, 0.22, 9.11, 0.29);
      block(side, pane(0x476469), j * 2.48 + 1.17, 7.66, 13.18, 1.96, 2.12, 0.33);
    }
    if (i === 0) glazedEntry(side, 0, 0.788, 13.453, 7.61, 3.79, 3);
    block(side, 0x627976, 0, 4.88, 13.36, 21.22, 0.241, 0.42);
    block(side, 0xd8cab0, 0, 5.16, 14.14, 13.17, 0.319, 2.89);
    block(side, 0xb8b9ab, 0, 9.51, 13.73, 28.73, 0.34, 1.76);
  }
  drum(hall, 0x434b4b, 0, 10.58, 0, 14.67, 1.27, 48);
  drum(hall, 0xb6b9aa, 0, 11.27, 0, 14.87, 0.19, 48);
  drum(hall, 0x555f61, 0, 11.4, 0, 14.42, 0.15, 48);
  for (const r of [7.8, 4.9]) {
    drum(hall, 0xc2bfaf, 0, 11.67, 0, r, 0.62, 36);
    drum(hall, 0x677479, 0, 11.92, 0, r - 0.28, 0.22, 36);
  }
  drum(hall, 0x778789, 0, 12.51, 0, 0.75, 1.29, 16, 3.94);
  panel(hall, inkSign('岭南堂', '#20312d', '#eac77b'), 0, 6.19, 13.55, 6.02, 1.37);
  for (let j = 0; j < 5; j++)
    block(hall, 0xbdb6aa, 0, 0.08 + j * 0.153, 16.67 - 0.53 * j, 10.78, 0.166, 0.58);

  const hotel = site(root, '学人馆', -0.089);
  const h = wing(hotel, kit, 0, 0, 24, 115, 14, 3);
  for (const side of [-1, 1]) {
    const face = group(hotel, side * 12.4, 0, 0, (side * Math.PI) / 2);
    for (let j = 1; j <= 13; j++) {
      block(face, dark, 0, j * 3.67, 0, 110, 2.06, 0.5);
      block(face, 0xb85b42, 0, j * 3.67 - 1.28, 0, 112, 0.64, 1.84);
    }
    for (let j = -18; j <= 18; j++) block(face, 0xb87559, j * 3, h / 2, 0.36, 0.22, h, 0.25);
    block(face, 0xb55438, 3, 31, 0.45, 21, 28, 2.71);
    block(face, 0x374a46, 3, 31, 1.94, 16, 22, 0.28);
  }
  block(hotel, 0xa35444, 0, h + 4.4, 0, 16, 8.62, 100);
  block(hotel, stone, 0, h + 8.79, 0, 18.3, 0.56, 102);
  const corner = group(hotel, 4.93, 0, -52.22);
  drum(corner, 0xa35540, 0, 7.84, 0, 8.64, 15.69, 28);
  for (let k = 0; k < 11; k++) {
    const y = 16 + k * 3.53;
    drum(corner, 0x375862, 0, y, 0, 8.64, 3.56, 28);
    drum(corner, 0xab5138, 0, y + 1.4, 0, 9.3, 0.87, 28);
  }
  drum(corner, 0xd6b88f, 0, 53.98, 0, 9.51, 1.34, 28);
  for (let i = -3; i <= 3; i++) block(hotel, dark, i * 3.15, 8.42, -57.69, 1.41, 12.71, 0.45);
  block(hotel, 0xa54c37, -7.72, 32.92, -57.96, 7.48, 40.92, 2.25);
  panel(hotel, inkSign('中大学人馆', '#9a452e', '#fce0a8', true), -7.7, 43.7, -59.12, 2.71, 13.22, Math.PI);
  const arena = site(root, '体育馆', -0.09);
  block(arena, 0xd1c9b6, 0, 3.22, 0, 89, 6.5, 98);
  block(arena, kit.mat, 0, 15.26, 0, 84.1, 17.5, 93.1);
  for (let i = 0; i < 4; i++) {
    const side = group(arena, 0, 0, 0, (i * Math.PI) / 2);
    const w = i % 2 ? 92 : 83,
      z = i % 2 ? 42 : 46.5;
    for (let j = -10; j <= 10; j++) {
      block(side, dark, (j * w) / 22, 14.58, z + 0.05, 2.3, 14.27, 0.23);
      block(side, 0xac523c, (j * w) / 22 + 1.6, 15, z + 0.28, 0.87, 17.99, 1.67);
    }
    block(side, stone, 0, 12, z + 1.13, 13.6, 12.65, 2.6);
    block(side, dark, 0, 11.2, z + 2.6, 10.21, 10.99, 0.43);
    block(side, stone, 0, 12.61, z + 2.83, 14.33, 0.48, 2.8);
    for (const e of [-1, 1]) {
      for (const y of [9, 17.77]) block(side, stone, e * 3.71, y, z + 2.92, 0.72, 7.37, 0.53);
      for (let j = 2; j <= 8; j++) block(side, dark, e * j * 4.48, 3, z + 2.66, 1.03, 4.27, 0.12);
    }
    drum(side, stone, 0, 18.81, z + 2.79, 1.91, 0.43, 24).rotation.x = Math.PI / 2;
    drum(side, 0x306252, 0, 18.81, z + 3.06, 1.51, 0.23, 24).rotation.x = Math.PI / 2;
    panel(side, inkSign('中大', '#306252', '#faf4d8'), 0, 18.81, z + 3.19, 2.34, 1.01);
  }
  kit.roof(arena, 96, 105, 6.17, 24.4, 0x2c635c, 0.9);
  kit.roof(arena, 80, 86, 8.6, 29, 0x386f68, 0.95);
}

function southernHalls(root, kit) {
  const clock = site(root, '中山楼', -0.205);
  for (const [x, z, w, d] of [
    [0, -25, 60, 11.6],
    [20.6, 0, 18.4, 44],
    [0, 21, 60, 18.5],
  ])
    wing(clock, kit, x, z, w, d, 6, 1);
  const tower = group(clock, 21, 0, 22);
  block(tower, 0xe6ba80, 0, 17.72, 0, 12.5, 35.57, 12.5);
  for (let j = 0; j < 4; j++) {
    const f = group(tower, 0, 0, 0, (j * TAU) / 4);
    for (const e of [-1, 1]) block(f, stone, 5.52 * e, 20, 6.38, 0.9, 31.41, 0.69);
    block(f, dark, 0, 19, 6.29, 1.56, 11.66, 0.47);
    drum(f, 0x394449, 0, 30.4, 6.36, 1.84, 0.26, 24).rotation.x = Math.PI / 2;
    drum(f, 0xf6eed5, 0, 30.4, 6.54, 1.6, 0.16, 24).rotation.x = Math.PI / 2;
    block(f, dark, 0, 31.02, 6.71, 0.14, 1.22, 0.12);
    block(f, dark, 0.48, 30.4, 6.71, 1, 0.14, 0.12);
  }
  block(tower, stone, 0, 35.8, 0, 13.24, 0.64, 13.24);
  drum(tower, 0xdcb478, 0, 37.8, 0, 4.7, 4.1, 8);
  drum(tower, stone, 0, 40.75, 0, 1.47, 2.34, 8, 5.63);
  const arts = site(root, '文科楼', -0.21);
  for (const x of [-23.4, 23.4]) wing(arts, kit, x, 0, 13, 36.7, 7, 0);
  for (const z of [-12, 12]) wing(arts, kit, 0, z, 35, 11.6, 7, 3);
  const lit = site(root, '中文堂', 0.09);
  wing(lit, kit, -4, -1, 35, 30.7, 8, 3);
  for (const side of [-1, 1]) {
    const t = group(lit, side * 14 - 3, 0, 1);
    wing(t, kit, 0, 0, 8.9, 37.5, 9, 0, true);
    for (const z of [-18.79, 18.79]) {
      block(t, stone, 0, 21, z, 6.54, 23, 0.35);
      block(t, dark, 0, 21, z, 4.03, 21, 0.79);
    }
  }
}

export function academicBuildings(root, kit) {
  northLawn(root, kit);
  riverEnd(root, kit);
  southernHalls(root, kit);
}
