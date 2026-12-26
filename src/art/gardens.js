import * as T from 'three';
import { axisYaw, sites } from '../campus-plan.js';
import { group, block, drum, egg, mesh, panel, TAU, beam } from './primitives.js';
import { spray } from './water.js';
import { site } from './sites.js';
import { inkSign } from './axis.js';

const edging = 0xc5bfa9,
  stone = 0xb4afa0;

function bed(parent, x, z, r, height) {
  const g = group(parent, x, 0, z);
  drum(g, edging, 0, -0.042, 0, r + 1.24, 0.094, 48);
  // Concentric layers give the clipped planter a continuous silhouette,
  // with space between the stone footing and the first line of flowers.
  drum(g, 0x9d9581, 0, 0.015, 0, r + 0.27, 0.21, 56);
  drum(g, 0xd1cab8, 0, 0.122, 0, r + 0.34, 0.09, 56);
  drum(g, 0x4b5931, 0, 0.185, 0, r + 0.13, 0.082, 56);
  const profile = [
    [0, 0.23],
    [r * 0.52, 0.23],
    [r * 0.89, 0.225],
    [r * 0.88, 0.33 + height * 0.54],
    [r * 0.84, 0.33 + height * 0.73],
    [r * 0.67, 0.31 + height * 0.82],
    [r * 0.57, 0.31 + height * 0.72],
    [r * 0.5, 0.31 + height * 0.5],
    [0, 0.23],
  ];
  mesh(
    g,
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      48
    ),
    0x588332
  );
  const core = [
    [0, 0.17],
    [0.57, 0.25],
    [0.56, 0.82],
    [0.47, 1.14],
    [0.29, 1.42],
    [0, 1.45],
  ];
  mesh(
    g,
    new T.LatheGeometry(
      core.map(([x, y]) => new T.Vector2(r * x, 0.27 + y * height)),
      44
    ),
    0x355f35
  );
  return g;
}

function fountain(root, water) {
  const g = site(root, '岭南喷泉', axisYaw);
  // Octagonal basin in the roundabout at Songyuan Road.
  drum(g, edging, 0, -0.043, 0, 13.61, 0.103, 8);
  drum(g, 0x837f76, 0, 0.19, 0, 10.49, 0.45, 8);
  drum(g, 0xddd7c1, 0, 0.47, 0, 10.81, 0.29, 8);
  drum(g, water, 0, 0.623, 0, 9.81, 0.045, 8);
  drum(g, 0xb6b099, 0, 0.8, 0, 1.29, 0.56, 16);
  // Brass nozzles feed alternating high and low arcs. The moving spray and
  // rings at the impact points are drawn as one pass each.
  for (let j = 0; j < 12; j++) {
    const stream = group(g, 0, 0, 0, (j * TAU) / 12);
    const y = 2.13 + (j % 2) * 1.73;
    drum(stream, 0x928368, 0, 1.07, 0.995, 0.085, 0.17, 8);
    for (let i = 0; i < 9; i++) {
      const at = (v) => [0, 0.67 + 4 * v * (1 - v) * y, 0.7 + v * (j % 2 ? 5.83 : 7.24)];
      beam(
        stream,
        i % 2 ? 0xa8d5d8 : 0xc8e5e3,
        at(i / 9),
        at((i + 1) / 9),
        0.042 - i * 0.002,
        0.041 - i * 0.002,
        5
      );
    }
    egg(stream, 0xc7dfda, 0, 0.675, j % 2 ? 6.53 : 7.94, 0.17, 0.08, 0.23, 7);
  }
  spray(g, water.uniforms.time);
  for (let i = 0; i < 8; i++) {
    const part = group(g, 0, 0, 0, ((i + 0.5) * TAU) / 8);
    // The outer strip of flowers is in the shared groundcover atlas.
    // Retain eight separate openings into the service walk by the water.
    block(part, 0x425e32, 0, 0.12, 14.64, 10.5, 0.46, 2.04, 0.19);
    block(part, 0x487039, 0, 0.565, 14.14, 10.16, 1.29, 1.68, 0.46);
    block(part, 0x537e35, 0, 0.297, 15.07, 9.91, 0.68, 1.07, 0.25);
    block(part, 0xb5aa92, 0, 0.036, 15.64, 10.56, 0.24, 0.131);
    for (const side of [-1, 1]) block(part, 0xb5aa92, 5.24 * side, 0.036, 14.49, 0.14, 0.24, 2.3);
  }
}

function northGate(root, water) {
  const plaza = site(root, '北门牌坊', axisYaw);
  const pale = 0xd6d0be;
  // Both rows of piers step up towards the centre bay.
  for (let i = 0; i < 6; i++)
    block(plaza, i % 2 ? stone : edging, 0, 0.084 + i * 0.172, 0, 31 - i * 0.59, 0.174, 14 - i * 0.79);
  const columns = [-12.5, -8.3, -3.56, 3.56, 8.3, 12.5];
  for (const e of [-1, 1]) {
    const front = group(plaza, 0, 0, 2.69 * e, e > 0 ? 0 : Math.PI);
    for (const [i, x] of columns.entries()) {
      const h = Math.abs(x) < 4 ? 13.9 : Math.abs(x) < 10 ? 12.55 : 11.7;
      block(front, stone, x, (h + 1) / 2, 0, 1.12, h - 1, 1.24);
      block(front, pale, x, 2.14, 0, 1.66, 2.34, 1.8);
      for (const y of [3.37, 6.51, h - 0.97, h - 0.62]) block(front, edging, x, y, 0, 1.42, 0.18, 1.54);
      drum(front, stone, x, h + 0.21, 0, 0.73, 0.71, 8, 0.92);
      drum(front, pale, x, h + 0.91, 0, 0.32, 0.82, 8, 0.74);
      if (i === 5) continue;
      const u = (x + columns[i + 1]) / 2,
        width = columns[i + 1] - x;
      const base = i === 2 ? 10.63 : Math.abs(u) < 9 ? 10.11 : 9.61;
      block(front, pale, u, base, 0, width, 2.56, 0.85);
      for (const y of [base - 1.24, base + 1.22]) block(front, stone, u, y, 0, width, 0.27, 1.26);
      for (const side of [-1, 1])
        block(front, stone, u + side * (width / 2 - 0.84), base - 1.57, 0, 0.76, 0.85, 0.73).rotation.z =
          side * 0.46;
    }
    panel(front, inkSign('學大山中立國', '#ebe2ce', '#8e342c'), 0, 10.63, 0.48, 5.89, 1.58);
  }
  for (const x of columns) block(plaza, stone, x, 8.58, 0, 1.1, 0.94, 5.56);
  // Formal plantings lie between the arch and the head of the lake.
  for (const e of [-1, 1]) {
    for (const z of [17, 32, 48]) {
      const box = group(plaza, e * 16.7, 0, z);
      block(box, 0x6c873a, 0, 0, 0, 13.5, 0.31, 10.9);
      for (const k of [-1, 1]) {
        block(box, 0x4e762e, 6.4 * k, 0.32, 0, 1.31, 0.85, 11.6);
        block(box, 0x769731, 0, 0.26, 5.1 * k, 12.33, 0.77, 1.46);
      }
      for (let j = -2; j <= 2; j++)
        egg(box, 0x993e36, 2.04 * j, 0.36, j * j * 0.68 - 1.39, 1.48, 0.41, 1.05, 7);
    }
    for (const x of [9, 17, 26]) {
      block(plaza, 0x809538, x * e, 0.24, -12, 7.11, 0.63, 5.86);
      block(plaza, 0x83463c, x * e, 0.19, -15.1, 7.11, 0.58, 1.25);
    }
  }
  bed(plaza, 0, 31, 6.59, 0.89);
  block(root, 0xbebbb0, 146, -0.064, -682.2, 132, 0.101, 12.45);
  block(root, stone, 146, 0.23, -688, 132, 0.69, 0.81);
  const river = mesh(root, new T.PlaneGeometry(1650, 344), water, 0, -0.056, -861);
  river.rotation.x = -Math.PI / 2;
  for (let j = 0; j < 2; j++) {
    const pier = group(root, 99 + j * 20, 0, -691);
    block(pier, stone, 0, 0.27, 0, 5.5, 1, 14);
    block(pier, 0xada895, 0, 0.58, -7.23, 20, 0.8, 3.56);
    for (const side of [-1, 1]) {
      block(pier, pale, side * 2.6, 1.79, 0, 0.16, 0.15, 13.1);
      for (let i = -3; i <= 3; i++) block(pier, pale, 2.6 * side, 1.28, i * 2, 0.14, 1, 0.15);
    }
  }
}

export function gardens(root, water) {
  const axis = group(root, sites.惺亭[0], 0, sites.惺亭[1], axisYaw);
  bed(axis, 0, -69, 7.37, 0.91);
  bed(axis, 0, 182, 1.74, 0.66);
  const clipped = group(axis, 0, 0, 47.5);
  for (const side of [-1, 1]) {
    block(clipped, 0x4f702f, 5.67 * side, 0.29, 0, 5.75, 0.77, 8.26);
    block(clipped, 0x719130, 5.67 * side, 0.707, 0, 5.8, 0.299, 8.16, 0.14);
    block(clipped, 0x3c672d, side * 9.3, 0.851, 0, 2.45, 1.94, 8.42, 0.76);
    for (const x of [-134, -118]) {
      const b = group(axis, x, 0, side * 9);
      block(b, edging, 0, 0.2, 0, 9.3, 0.54, 3.82);
      block(b, 0x506c34, 0, 0.57, 0, 8.72, 0.39, 3.33);
      for (let j = -4; j <= 4; j++) egg(b, j % 2 ? 0xaf414e : 0xe49a44, j, 0.81, 0, 0.84, 0.37, 1.17, 7);
    }
  }
  fountain(root, water);
  northGate(root, water);
}
