import * as T from 'three';
import { group, block, beam, pipe, drum, egg, mesh, panel, triangles, canvasMap, TAU } from './primitives.js';
import { glazedRoof } from './finishes.js';
import { site } from './sites.js';
import { axisYaw } from '../campus-plan.js';

const stone = 0xc9c3b2,
  edge = 0xe2decf,
  darkStone = 0x9a9586,
  timber = 0x85382a;
const glazed = 0x293960,
  blue = 0x3b4f83,
  ridge = 0x4f67a1,
  brass = 0xdca541;

export function inkSign(title, bg = '#eadfb8', fg = '#183932', vertical = false) {
  return canvasMap(vertical ? 152 : 640, vertical ? 640 : 144, (g, w, h) => {
    if (bg) {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = fg;
    g.font =
      'bold ' +
      (vertical
        ? Math.min(108, Math.floor(577 / title.length))
        : Math.min(109, Math.floor(575 / title.length))) +
      'px KaiTi,STKaiti,"Microsoft YaHei",serif';
    if (vertical) Array.from(title).forEach((l, i) => g.fillText(l, w / 2, ((i + 0.54) * h) / title.length));
    else g.fillText(title, w / 2, h * 0.535, w * 0.925);
  });
}

// The central terrace has four openings cut through the circular stone balustrade.
function terrace(g) {
  drum(g, 0xc7c0ae, 0, -0.052, 0, 13.72, 0.075, 72);
  drum(g, 0xb2ab99, 0, 0.313, 0, 9.75, 0.83, 72);
  drum(g, edge, 0, 0.742, 0, 9.9, 0.185, 72);
  drum(g, stone, 0, 0.846, 0, 9.59, 0.046, 72);
  const n = 48;
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n,
      angle = ((i + 0.5) * TAU) / n;
    if (i % 12 !== 0) {
      const post = group(g, Math.sin(a) * 9.34, 0.87, Math.cos(a) * 9.34, a);
      block(post, stone, 0, 0.515, 0, 0.29, 1.03, 0.29);
      block(post, edge, 0, 1.023, 0, 0.34, 0.108, 0.34);
      drum(post, stone, 0, 1.14, 0, 0.067, 0.153, 5, 0.18);
    }
    if (i % 12 < 1 || i % 12 >= 11) continue;
    const b = group(g, Math.sin(angle) * 9.31, 0, Math.cos(angle) * 9.31, angle);
    block(b, stone, 0, 1.1, 0, 1.268, 0.47, 0.21);
    block(b, edge, 0, 1.701, 0, 1.26, 0.133, 0.238);
    for (const e of [-1, 1])
      block(b, darkStone, e * 0.296, 1.421, 0, 0.11, 0.385, 0.089).rotation.z = -e * 0.608;
    block(b, 0x517323, 0, 0.24, 1.032, 1.37, 0.69, 1.08);
    block(b, 0x769233, 0, 0.598, 1.03, 1.356, 0.121, 1.044);
  }
  for (let j = 0; j < 4; j++) {
    const arm = group(g, 0, 0, 0, (j * Math.PI) / 2);
    for (let k = 0; k < 6; k++)
      block(arm, k % 2 ? 0xae9984 : stone, 0, 0.787 - k * 0.151, 9.63 + k * 0.352, 2.46, 0.161, 0.383);
    for (const side of [-1, 1]) {
      block(arm, edge, side * 1.199, 0.634, 10.397, 0.189, 0.414, 2.265).rotation.x = 0.385;
      block(arm, stone, side * 1.199, 0.347, 11.41, 0.28, 0.734, 0.28);
    }
  }
}

export function xingPavilion(parent) {
  const g = site(parent, '惺亭', axisYaw);
  terrace(g);
  const n = 8,
    r = 3.46,
    span = r * 2 * Math.sin(Math.PI / 8);
  const plank = inkSign('惺 亭', '#f4e7c0', '#392c38');
  for (let j = 0; j < n; j++) {
    const a = ((j + 0.5) * TAU) / n;
    const p = group(g, r * Math.sin(a), 0, r * Math.cos(a), a);
    drum(p, 0xc3b8a2, 0, 1.055, 0, 0.298, 0.38, 12, 0.344);
    drum(p, 0x953529, 0, 3.295, 0, 0.19, 4.39, 12, 0.229);
    drum(p, 0x9a5d2e, 0, 1.32, 0, 0.253, 0.12, 12);
    for (let i = 0; i < 3; i++)
      block(p, i === 2 ? brass : timber, 0, 4.73 + i * 0.205, 0, 0.45 + i * 0.192, 0.163, 0.441 + i * 0.177);
    const b = group(g, 0, 0, 0, (j * TAU) / n);
    const z = r * Math.cos(Math.PI / n);
    block(b, timber, 0, 4.701, z, span + 0.08, 0.29, 0.294);
    block(b, 0x602920, 0, 5.147, z, span + 0.06, 0.52, 0.31);
    for (const y of [4.9, 5.38]) block(b, brass, 0, y, z + 0.162, span + 0.046, 0.055, 0.083);
    for (const e of [-1, 1]) {
      beam(b, timber, [e * (span / 2 - 0.054), 4.025, z], [e * 0.624, 4.598, z], 0.121);
      beam(b, brass, [e * (span / 2 - 0.15), 4.215, z + 0.107], [e * 0.74, 4.596, z + 0.108], 0.038);
    }
    if (j % 2 === 0) panel(b, plank, 0, 5.131, z + 0.177, 1.7, 0.424);
    else
      for (let i = -3; i <= 3; i++)
        block(b, brass, i * 0.306, 5.128, z + 0.199, 0.239, 0.239, 0.061).rotation.z = Math.PI / 4;
  }
  const roofMaterial = glazedRoof(glazed);
  const h = 5.64;
  for (let j = 0; j < 8; j++) {
    const piece = group(g, 0, 0, 0, (j * TAU) / 8);
    const loc = (t, u) => {
      const f = 1 - 0.976 * u;
      const x = 2.03 * t * f,
        z = 4.894 * f;
      const y = h + 2.69 * (0.5 * u + 0.5 * u * u) + 0.385 * Math.pow(Math.abs(t), 4) * (1 - u);
      return [x, y, z];
    };
    const coords = [],
      uv = [],
      idx = [];
    for (let v = 0; v <= 7; v++)
      for (let i = 0; i <= 16; i++) {
        coords.push(...loc((i - 8) / 8, v / 7));
        uv.push(i / 8, v * 0.39);
        if (i && v) {
          const k = coords.length / 3 - 1;
          idx.push(k - 18, k - 17, k, k - 18, k, k - 1);
        }
      }
    const m = mesh(piece, triangles(coords, idx, uv), roofMaterial);
    m.castShadow = true;
    m.receiveShadow = true;
    for (let i = -8; i < 8; i++) {
      const a = i / 8;
      const line = [0, 0.25, 0.5, 0.75, 1].map((u) => loc(a, u));
      pipe(piece, i === -8 ? ridge : blue, line, i === -8 ? 0.107 : 0.054, 6);
      const [x, y, z] = line[0];
      drum(piece, ridge, x, y - 0.015, z, 0.084, 0.105, 7).rotation.x = Math.PI / 2;
      beam(piece, 0x9d733b, loc(a, 0), loc(a + 0.125, 0), 0.09);
      if (i % 2 === 0) beam(piece, timber, [x * 0.69, 5.33, 3.36], [x, y - 0.136, z], 0.071);
    }
    for (let j = 0; j < 3; j++) {
      const [x, y, z] = loc(-1, 0.015 + j * 0.067);
      egg(piece, 0x293355, x, y + 0.17, z, 0.093, 0.195, 0.11, 8);
    }
  }
  for (const [y, r] of [
    [8.28, 0.389],
    [8.51, 0.272],
    [8.67, 0.363],
    [8.89, 0.224],
  ])
    drum(g, glazed, 0, y, 0, r, 0.207, 12, r * 0.88);
  egg(g, 0x222c44, 0, 9.034, 0, 0.206, 0.246, 0.206, 12);
  // A hollow casting catches sunlight along the turned rim and exposes
  // just the end of the clapper from the low camera on Yixian Road.
  beam(g, 0x442922, [0, 4.958, 0], [0, 6.25, 0], 0.091);
  const outline = [
    [0.05, 4.541],
    [0.386, 4.521],
    [0.553, 4.38],
    [0.631, 3.657],
    [0.735, 3.233],
    [0.856, 3.081],
    [0.88, 3.034],
    [0.954, 3.063],
    [0.972, 3.124],
    [0.858, 3.244],
    [0.761, 3.58],
    [0.697, 4.281],
    [0.666, 4.472],
    [0.591, 4.587],
    [0.432, 4.694],
    [0.204, 4.743],
    [0.056, 4.743],
  ].map(([r, y]) => new T.Vector2(r, y));
  mesh(g, new T.LatheGeometry(outline, 36), 0x584e34);
  for (const [y, r] of [
    [3.112, 0.962],
    [3.323, 0.839],
    [3.401, 0.818],
    [4.218, 0.716],
    [4.423, 0.683],
  ]) {
    mesh(g, new T.TorusGeometry(r, 0.027, 5, 36), 0xb18b49, 0, y, 0).rotation.x = Math.PI / 2;
  }
  for (let j = 0; j < 16; j++) {
    const a = (TAU * j) / 16;
    const bay = group(g, 0, 0, 0, a);
    block(bay, 0x826937, 0, 3.805, 0.747, 0.04, 0.781, 0.038).rotation.x = -0.104;
    egg(bay, 0xc59b50, 0.135, 4.006, 0.716, 0.058, 0.058, 0.052, 6);
  }
  mesh(g, new T.TorusGeometry(0.205, 0.068, 7, 20), 0x8e713e, 0, 4.847, 0);
  drum(g, 0x211f17, 0, 3.31, 0, 0.062, 0.63, 8);
  egg(g, 0x54432c, 0, 3.055, 0, 0.111, 0.165, 0.111, 9);
  for (const e of [-1, 1]) {
    block(g, 0xbeb8a1, e * 13.1, -0.033, 0, 7.33, 0.043, 2.89);
    block(g, 0xbeb8a1, 0, -0.037, e * 20.3, 4.26, 0.075, 18.42);
  }
}

function flags(parent) {
  block(parent, 0xd9c8aa, 0, 0.047, -22.5, 6.94, 0.197, 2.77);
  for (const side of [-1, 1]) {
    const p = group(parent, 1.84 * side, 0, -22.5);
    drum(p, 0xe7ddc1, 0, 0.24, 0, 0.51, 0.59, 8, 0.67);
    drum(p, 0xbcbdb9, 0, 8.1, 0, 0.047, 15.96, 9, 0.095);
    egg(p, brass, 0, 16.19, 0, 0.104, 0.142, 0.104, 12);
    const map = canvasMap(288, 192, (g, w, h) => {
      g.fillStyle = side > 0 ? '#df2626' : '#fffae9';
      g.fillRect(0, 0, w, h);
      if (side > 0) {
        g.fillStyle = '#ffdf4c';
        for (const [x, y, r] of [
          [49, 50, 27],
          [94, 18, 9],
          [110, 37, 9],
          [110, 66, 9],
          [92, 84, 9],
        ]) {
          g.beginPath();
          for (let j = 0; j < 10; j++) {
            let a = (j * TAU) / 10,
              s = j % 2 ? r * 0.398 : r;
            g.lineTo(x + Math.sin(a) * s, y - Math.cos(a) * s);
          }
          g.closePath();
          g.fill();
        }
      } else {
        g.fillStyle = '#005f46';
        g.font = 'bold 49px KaiTi,serif';
        g.textAlign = 'center';
        g.fillText('中山大学', 144, 112);
      }
    });
    const geo = new T.PlaneGeometry(2.58, 1.72, 12, 3);
    const pts = geo.getAttribute('position');
    for (let i = 0; i < pts.count; i++) {
      const x = pts.getX(i) + 1.29,
        y = pts.getY(i);
      pts.setXYZ(i, x, y - x * 0.214 + 0.1 * Math.sin(x * 2.87), Math.sin(x * 3.12 + y * 0.3) * 0.181);
    }
    geo.computeVertexNormals();
    mesh(p, geo, new T.MeshLambertMaterial({ map, side: T.DoubleSide }), 0, 15.02, 0).rotation.y = 0.64;
  }
}

export function memorialGarden(parent) {
  const g = site(parent, '中山先生像', Math.PI + axisYaw);
  block(g, 0xb9aa93, 0, -0.046, 0, 17, 0.046, 14);
  for (const [w, h, y] of [
    [9.46, 0.28, 0.07],
    [9.1, 0.49, 0.446],
    [9.37, 0.18, 0.776],
  ]) {
    block(g, stone, 0, y, 0, w, h, 6.21);
  }
  for (const e of [-1, 1]) {
    const side = group(g, 0, 0, 0, (e * Math.PI) / 2);
    for (let i = 0; i < 6; i++) block(side, edge, 0, 0.784 - i * 0.153, 4.74 + i * 0.374, 4.62, 0.151, 0.417);
    for (const k of [-1, 1]) {
      block(side, stone, k * 2.2, 0.935, 5.61, 0.194, 0.517, 2.47).rotation.x = 0.39;
      block(side, stone, k * 2.2, 0.44, 6.8, 0.391, 0.889, 0.4);
      block(side, stone, k * 2.2, 1.53, 4.36, 0.409, 1.358, 0.401);
    }
    for (let j = -3; j <= 3; j++) block(g, stone, 1.21 * j, 1.37, 2.79 * e, 0.307, 1.12, 0.32);
    for (const y of [1.097, 1.764]) block(g, edge, 0, y, e * 2.79, 8.68, 0.184, 0.201);
    for (let j = 0; j < 4; j++)
      egg(g, 0x4c792c, e * (7.27 + j * 0.78), 0.85, 3.607 - j * 1.63, 1.27, 1.07, 1.54, 13);
  }
  for (const [s, h, y] of [
    [3.44, 0.27, 1.017],
    [3.16, 0.27, 1.287],
    [2.76, 0.21, 1.52],
    [2.33, 1.63, 2.386],
    [2.58, 0.208, 3.281],
    [2.31, 0.115, 3.444],
  ]) {
    block(g, y === 2.386 ? 0xac9884 : 0xc3b39e, 0, y, 0, s, h, s * 0.89);
  }
  panel(g, inkSign('中 山 先 生', null, '#464339'), 0, 2.44, 1.051, 1.65, 0.395);
  // A small, static bronze silhouette on the plinth. It never joins the race rig.
  const bronze = 0x35534a,
    dark = 0x31473e;
  const m = group(g, 0, 3.5, 0);
  for (const side of [-1, 1]) {
    const x = side * 0.173;
    egg(m, dark, x, 0.079, 0.148, 0.139, 0.083, 0.258, 10);
    beam(m, bronze, [x, 0.093, 0], [x * 0.82, 1.045, 0], 0.1, 0.155, 9);
    beam(m, bronze, [side * 0.329, 1.68, 0.015], [side * 0.396, 1.071, 0.05], 0.113, 0.082, 8);
    egg(m, bronze, side * 0.395, 1.011, 0.063, 0.073, 0.115, 0.074, 10);
  }
  block(m, bronze, 0, 1.367, 0, 0.685, 0.826, 0.444, 0.158);
  drum(m, bronze, 0, 0.871, 0, 0.334, 0.574, 10, 0.409).scale.z = 0.76;
  drum(m, dark, 0, 1.778, 0, 0.167, 0.216, 12);
  egg(m, bronze, 0, 2.015, 0.033, 0.181, 0.245, 0.206, 15);
  egg(m, dark, 0, 2.122, 0.002, 0.187, 0.156, 0.207, 12);
  flags(g);
}

export function archway(parent) {
  // Three openings, four stone posts and five cap roofs across the west promenade.
  const p = site(parent, '乙丑进士牌坊', Math.PI / 2 + axisYaw);
  const grey = 0x8c8574,
    pale = 0xbab5a5;
  block(p, 0xbfb6a5, 0, 0.007, 0, 12.44, 0.066, 4.58);
  for (const e of [-1, 1])
    for (const j of [2.28, 5.088]) {
      const h = j < 3 ? 7.88 : 5.21,
        x = j * e;
      block(p, grey, x, h / 2, 0, 0.552, h, 0.566);
      block(p, pale, x, 0.336, 0, 1.102, 0.68, 1.49);
      for (const k of [-1, 1]) {
        block(p, grey, x, 0.772, 0.636 * k, 0.652, 1.26, 0.6);
        beam(p, grey, [x, 0.97, 0.78 * k], [x, 2.454, 0.194 * k], 0.24, 0.196, 6);
      }
      for (const y of [h - 1.72, h - 0.795, h - 0.53]) block(p, pale, x, y, 0, 0.767, 0.141, 0.91);
    }
  for (const e of [-1, 1]) {
    block(p, grey, 3.685 * e, 4.016, 0, 2.926, 0.794, 0.36);
    block(p, pale, 3.685 * e, 3.581, 0, 2.98, 0.171, 0.584);
  }
  for (const [y, w, d] of [
    [4.086, 0.258, 0.526],
    [5.144, 0.233, 0.5],
    [5.978, 0.241, 0.661],
    [6.547, 0.688, 0.313],
    [7.033, 0.26, 0.515],
  ])
    block(p, grey, 0, y, 0, 4.69, w, d);
  for (const k of [-1, 1]) {
    panel(p, inkSign('乙丑進士', '#afaa9b', '#34362f'), 0, 6.568, k * 0.188, 3.63, 0.68, k < 0 ? Math.PI : 0);
    for (let j = 0; j < 7; j++) {
      block(p, pale, (j - 3) * 0.544, 4.657, k * 0.063, 0.391, 0.775, 0.154);
      block(p, grey, (j - 3) * 0.544, 4.657, k * 0.16, 0.256, 0.58, 0.023);
    }
  }
  block(p, pale, 0, 4.677, 0, 4.423, 1.067, 0.357);
  for (const y of [3.963, 5.296, 6.044, 7.026])
    for (let i = -12; i <= 12; i++) {
      block(p, 0xb5aea2, i * 0.164, y, 0.297, 0.101, 0.101, 0.046).rotation.z = Math.PI / 4;
    }
  for (const [x, y, w] of [
    [-3.89, 4.82, 3.83],
    [3.89, 4.82, 3.83],
    [-2.206, 7.227, 2.52],
    [2.206, 7.227, 1.933],
    [0, 7.785, 5.32],
  ]) {
    for (let i = 0; i < 3; i++)
      block(p, i % 2 ? grey : pale, x, y + i * 0.122, 0, w - 0.3 + i * 0.225, 0.134, 1.124 + i * 0.16);
    for (const e of [-1, 1])
      block(p, grey, x, y + 0.507, e * 0.399, w + 0.4, 0.157, 0.947).rotation.x = e * 0.293;
    block(p, pale, x, y + 0.747, 0, w + 0.33, 0.175, 0.236);
    for (let n = -w * 0.47; n < w * 0.48; n += 0.258) {
      block(p, 0x746f64, x + n, y - 0.153, 0, 0.126, 0.32, 1.02);
      block(p, pale, x + n, y - 0.274, 0, 0.089, 0.143, 0.806);
      beam(p, grey, [x + n, y + 0.691, 0], [x + n, y + 0.439, 0.89], 0.061, 0.061, 6);
    }
    for (const e of [-1, 1])
      block(p, grey, x + e * w * 0.48, y + 0.875, 0, 0.256, 0.4, 0.327).rotation.z = -e * 0.4;
  }
}
