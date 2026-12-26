import { repeatPhoto } from './textures.js';
import { glazedRoof } from './finishes.js';
import { pane } from './glazing.js';
import { timberEntry } from './facade-entry.js';
import { site } from './sites.js';
import { eastCampus } from './east.js';
import { heritage } from './heritage.js';
import { xingPavilion, memorialGarden, archway, inkSign } from './axis.js';
import * as T from 'three';
import { randomSource } from '../course.js';
import { TAU, group, block, drum, egg, beam, mesh, triangles, panel, canvasMap } from './primitives.js';

const brick = 0xa15f49,
  terra = 0xaf6d55,
  red = 0x7c4936,
  cream = 0xffedc5;
const trim = 0xf3ce99,
  tile = 0x246b60,
  tileLight = 0x459385,
  dark = 0x172f37,
  glass = 0x345763;
const pillar = 0x9c3828;

function brickMap() {
  const wall = new T.MeshPhongMaterial({
    map: repeatPhoto('brick', 1.86),
    normalMap: repeatPhoto('brickNormal', 1.86),
    normalScale: new T.Vector2(0.7, 0.7),
    specular: 0x131313,
    shininess: 12,
  });
  wall.color.setRGB(1.67, 1.65, 2.14);
  wall.userData.masonry = true;
  return wall;
}

function roof(g, w, d, h, y, color = tile, hip = 0.72, ribs = false) {
  // A slightly concave tiled pitch and raised tips at the four corners.
  const weight = (Math.min(w, d) / 2) * hip;
  const ridge = w * 0.5 - weight;
  const shell = glazedRoof(color);
  for (const side of [-1, 1]) {
    const coords = [],
      uv = [],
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
        const p = at(i / 8 - 1, j / 4);
        coords.push(...p);
        uv.push(p[0] / 1.98, (Math.hypot(d / 2, h) * j) / 8.1);
        if (i && j) {
          const n = coords.length / 3 - 1;
          idx.push(n - 18, n - 17, n, n - 18, n, n - 1);
        }
      }
    }
    const m = mesh(g, triangles(coords, idx, uv), shell);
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
    mesh(
      g,
      triangles([...a, ...b, ...c], [0, 1, 2], [0, 0, d / 2, 0, d / 4, Math.hypot(weight, h) / 2]),
      shell
    );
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
  // Mild variations in the glass give the long red halls some depth
  // between their masonry piers. Choose once per bay, not once per frame.
  const light = Math.sin(1.81 * x + 2.18 * y + 0.83 * z);
  const tone = light > 0.55 ? 0x4b605c : light < -0.51 ? 0x233b40 : tint;
  const glazing = pane(tone);
  block(g, red, 0, 0, 0, w + 0.32, h + 0.26, 0.12);
  block(g, dark, 0, 0, 0.09, w, h, 0.1);
  block(g, glazing, 0, 0, 0.15, w - 0.18, h - 0.16, 0.035);
  for (let i = -1; i <= 1; i++) block(g, dark, (i * w) / 4, 0, 0.19, 0.045, h, 0.05);
  for (const side of [-1, 1]) block(g, dark, 0, h * 0.18 * side, 0.19, w, 0.055, 0.05);
  block(g, trim, 0, -h / 2 - 0.13, 0.08, w + 0.34, 0.15, 0.43);
  if (arched) {
    mesh(g, new T.CircleGeometry(r, 18, 0, Math.PI), glazing, 0, h / 2, 0.14);
    mesh(g, new T.RingGeometry(r, r + 0.19, 20, 1, 0, Math.PI), terra, 0, h / 2, 0.13);
    mesh(g, new T.RingGeometry(r - 0.085, r, 20, 1, 0, Math.PI), dark, 0, h / 2, 0.17);
    block(g, dark, 0, h * 0.5, 0.197, w, 0.083, 0.065);
    for (let i = 1; i < 4; i++) {
      const a = (i * Math.PI) / 4;
      block(
        g,
        dark,
        r * 0.5 * Math.cos(a),
        h * 0.5 + r * 0.5 * Math.sin(a),
        0.186,
        r,
        0.063,
        0.067
      ).rotation.z = a;
    }
    if (w > 1.58) {
      block(g, 0xd1ac7f, 0, h * 0.5 + r + 0.116, 0.159, 0.246, 0.288, 0.124);
      for (const sign of [-1, 1]) {
        block(g, 0xdeb886, sign * (r + 0.076), h * 0.5, 0.144, 0.306, 0.134, 0.185);
        block(g, red, sign * (r + 0.086), -0.021, 0.081, 0.156, h - 0.045, 0.152);
      }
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
      beam(
        g,
        tileLight,
        [0, bottom + h + 0.25, z0],
        [side * (w / 2 + 0.64), bottom - 0.09, z0],
        0.062,
        0.062,
        6
      );
    }
  }
  block(g, mat, 0, bottom - 0.15, 0, w, 0.3, d);
  block(g, color, 0, bottom + h + 0.32, 0, 0.34, 0.31, d + 1.72);
}

// The north façade faces the central lawn. Both end bays rise above a recessed two-level porch.
function swasey(parent, mat) {
  const g = site(parent, '怀士堂', Math.PI - 0.155);
  block(g, mat, 0, 5.44, 0, 28.7, 10.88, 10.7);
  block(g, mat, 0, 5.58, -0.08, 23.9, 10.6, 10.93);
  const nave = group(g, 0, 0, -12.35, Math.PI / 2);
  block(nave, mat, 0, 5.24, 0, 20.5, 10.48, 12.25);
  roof(nave, 21.6, 13.6, 2.47, 10.67);
  for (const e of [-1, 1]) {
    for (let i = -2; i <= 2; i++)
      windowUnit(nave, i * 3.65, 5.49, e * 6.15, 1.55, 4.8, true, e > 0 ? 0 : Math.PI);
  }
  southFront(parent, mat);

  roof(g, 30.2, 12.64, 2.82, 11.15, tile, 0.68, true);
  block(g, 0xa48f74, 0, 0.85, 0.03, 28.95, 1.7, 11.04);
  block(g, trim, 0, 1.9, 0, 29.18, 0.32, 11.33);
  block(g, 0xbcb5a5, 0, -0.119, 13.01, 4.12, 0.086, 7.79);
  for (let i = 0; i < 10; i++) {
    block(g, i % 2 ? 0xcdb9a0 : 0xd7c6ac, 0, 0.105 + i * 0.204, 9.33 - 0.37 * i, 5.35, 0.22, 0.42);
  }
  for (const side of [-1, 1]) {
    const tower = group(g, side * 7.8, 0, 3.0);
    block(tower, mat, 0, 8.19, 0, 5.94, 12.4, 8.75);
    block(tower, 0x9c8772, 0, 0.95, 0, 6.12, 1.93, 8.84);
    block(tower, trim, 0, 2.02, 0, 6.25, 0.31, 8.99);
    gable(tower, 6.04, 2.56, 14.25, 8.8, 0x204f49, mat);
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
    for (const y of [6.85, 10.18, 14.89])
      block(tower, cream, 0, y, 4.46, 0.9, 0.9, 0.1).rotation.z = Math.PI / 4;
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
  timberEntry(g, 0, 2.046, 5.672, 2.58, 3.024);
  windowUnit(g, 0, 8.64, 5.52, 2.47, 2.52, true);
  mesh(g, new T.CircleGeometry(1.23, 24, 0, Math.PI), trim, 0, 5.12, 5.6);
  mesh(g, new T.CircleGeometry(0.38, 24), cream, 0, 5.62, 5.69);
  block(g, dark, 0, 5.72, 5.73, 0.046, 0.27, 0.06);
  block(g, dark, 0.095, 5.62, 5.73, 0.22, 0.045, 0.06);
  for (const side of [-1, 1]) {
    block(g, 0xb7aca0, side * 3.43, 6.364, 5.576, 1.07, 0.724, 0.137);
    for (let j = 0; j < 6; j++)
      block(g, 0x726b64, side * 3.43 + (j - 2.5) * 0.117, 6.364, 5.652, 0.017, 0.507, 0.012);
    block(g, 0xbaa894, side * 4.254, 4.47, 7.495, 0.45, 0.94, 0.069);
    panel(g, inkSign('懷士堂', '#bdac99', '#354738', true), side * 4.254, 4.48, 7.544, 0.37, 0.89);
    block(g, 0x344747, side * 1.381, 4.63, 5.87, 0.23, 0.435, 0.206);
    block(g, 0xffe5b5, side * 1.381, 4.65, 6.013, 0.14, 0.272, 0.113);
    for (let i = 0; i < 10; i++)
      block(g, 0xc1b3a7, side * 2.241, 0.41 + i * 0.204, 9.33 - 0.37 * i, 0.436, 0.86, 0.456);
  }
  const d = canvasMap(256, 256, (g) => {
    g.fillStyle = '#b8ada1';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#f3e7cc';
    g.lineWidth = 9;
    g.beginPath();
    g.arc(128, 128, 110, 0, TAU);
    g.stroke();
    g.fillStyle = '#ebddc9';
    g.font = 'bold 92px KaiTi';
    g.textAlign = 'center';
    g.fillText('中大', 128, 159);
  });
  mesh(g, new T.CircleGeometry(0.427, 32), d, 0, 5.62, 5.82);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      egg(g, i % 2 ? 0x618c2c : 0x4c882c, side * (6.1 + i * 2.17), 0.73, 8.97, 1.6, 1.0, 1.44, 9);
  }
}

function martin(parent, mat) {
  const g = site(parent, '马丁堂', -0.204);
  block(g, mat, 0, 7.05, 0, 51.2, 14.1, 18.4);
  block(g, 0xac8c76, 0, 0.64, 0, 51.7, 1.28, 18.82);
  for (const y of [1.3, 5.89, 9.81]) block(g, trim, 0, y, 0, 51.66, 0.25, 18.86);
  block(g, 0xdcb57e, 0, 13.83, 0, 51.49, 0.55, 18.59);
  // The aerial views from both directions show a long pale flat roof
  // surrounded by four green slopes, not a ridge running down the middle.
  const rim = [
    [26.65, 10.52],
    [-26.65, 10.52],
    [-26.65, -10.52],
    [26.65, -10.52],
  ];
  const at = (i, t) => {
    const [x, z] = rim[i % 4];
    return [x - Math.sign(x) * 5.31 * t, 14.26 + 2.91 * t, z - Math.sign(z) * 5.31 * t];
  };
  block(g, cream, 0, 14.11, 0, 52.7, 0.28, 20.36);
  block(g, 0xbbb7a6, 0, 16.99, 0, 42.77, 0.32, 10.48);
  for (let j = 0; j < 4; j++) {
    const width = j % 2 === 0 ? 26.65 : 10.52;
    const side = triangles(
      [...at(j, 0), ...at(j + 1, 0), ...at(j + 1, 1), ...at(j, 1)],
      [0, 2, 1, 0, 3, 2],
      [0, 0, width, 0, width - 2.655, 3.03, 2.655, 3.03]
    );
    const roofSide = mesh(g, side, glazedRoof(tile));
    roofSide.castShadow = roofSide.receiveShadow = true;
    beam(g, tileLight, at(j, 0), at(j, 1), 0.142);
    beam(g, tile, at(j, 1), at(j + 1, 1), 0.164);
  }
  for (let j = -4; j <= 4; j++) block(g, 0x9d9c94, j * 4.77, 17.17, 0, 0.118, 0.091, 10.36);
  for (const side of [-1, 1]) {
    const face = group(g, 0, 0, 0, side > 0 ? 0 : Math.PI);
    for (let i = -7; i <= 7; i++) {
      windowUnit(face, i * 3.38, 11.811, 9.23, 2.79, 2.683);
      block(face, 0xedd49e, i * 3.38, 13.889, 9.59, 0.31, 0.83, 0.92);
      if (Math.abs(i) <= 1) continue;
      windowUnit(face, i * 3.38, 3.63, 9.23, 2.56, 2.43, true);
      windowUnit(face, i * 3.38, 7.72, 9.23, 2.71, 2.55);
      block(face, 0xffe39c, i * 3.38, 10.15, 9.59, 0.28, 0.84, 0.93);
    }
    for (let j = -2; j <= 2; j++) {
      for (const y of [3.66, 7.8, 11.76]) windowUnit(face, 25.65, y, j * 3.36, 1.5, 2.2, y < 5, Math.PI / 2);
    }
    block(face, red, 0, 5.2, 9.37, 9.88, 10.22, 0.71);
    for (let j = -1; j <= 1; j++) {
      windowUnit(face, j * 2.7, 7.52, 9.77, 1.55, 2.41);
      windowUnit(face, j * 2.7, 2.45, 9.77, 2.1, 3.47, true, 0, 0x183235);
    }
    timberEntry(face, 0, 1.269, 10.016, 2.07, 2.78);
    block(face, 0x723e2a, 0, 5.946, 10.052, 9.04, 0.142, 0.91);
    block(face, 0xd9bf8c, 0, 6.091, 10.117, 9.328, 0.148, 1.066);
    for (let j = -1.5; j <= 1.5; j++) block(face, trim, j * 2.7, 3.07, 10.02, 0.35, 5.29, 0.58);
    panel(face, inkSign('中山大学人类学系', '#e2dcd3', '#1d2930'), 0, 5.49, 10.39, 4.93, 0.71);
    for (let i = 0; i < 7; i++)
      block(face, 0xb6a88e, 0, 0.097 + i * 0.18, 13.07 - i * 0.412, 6.06, 0.189, 0.419);
    for (const e of [-1, 1]) {
      block(face, 0xccbfaa, e * 3.12, 0.81, 11.92, 0.348, 0.58, 3.34).rotation.x = 0.362;
      block(face, 0xc5b6a1, e * 3.12, 0.509, 13.49, 0.669, 1.08, 0.71);
      block(face, 0x999890, e * 3.12, 1.036, 13.49, 0.72, 0.148, 0.78);
      for (let j = 0; j < 6; j++)
        block(face, 0xb67558, (5.16 + j * 3.39) * e, 6.284, 9.345, 0.258, 10.85, 0.334);
    }
    if (side > 0) {
      const lion = group(face, -6.37, 0, 14.786);
      for (const [y, w, h] of [
        [0.218, 1.66, 0.43],
        [0.773, 1.415, 0.761],
        [1.214, 1.72, 0.153],
      ])
        block(lion, 0xc4b8a2, 0, y, 0, w, h, w * 0.78);
      egg(lion, 0xb2ac96, 0, 1.645, 0, 0.625, 0.43, 0.549, 11);
      egg(lion, 0xbcb5a5, 0.135, 2.083, 0.309, 0.456, 0.441, 0.366, 11);
      for (const e of [-1, 1]) {
        egg(lion, 0xaea798, 0.136 + 0.254 * e, 2.325, 0.19, 0.229, 0.135, 0.177, 8);
        egg(lion, 0x9e9a88, 0.116 + 0.162 * e, 2.056, 0.641, 0.069, 0.062, 0.035, 8);
      }
      egg(lion, 0xc1bdad, 0.116, 1.937, 0.601, 0.212, 0.113, 0.159, 9);
    }
  }
}

export function landmarks(parent, facades) {
  const mat = brickMap();
  swasey(parent, mat);
  xingPavilion(parent);
  memorialGarden(parent);
  archway(parent);
  martin(parent, mat);
  heritage(parent, { mat, roof, windowUnit, facades });
  eastCampus(parent, { mat, roof, windowUnit });
}

// The south approach is the view seen from the campus gate. It is the opposite
// side to the twin towers, with a faceted apse, a planted oval and gold motto.
function southFront(root, mat) {
  const g = group(root, -29.23, 0, 206.7, -0.163);
  const roofGreen = 0x447458;
  const center = group(g, 0, 0, -2.8);
  center.scale.y = 0.76;
  block(center, mat, 0, 5.38, -1.2, 17.88, 10.8, 8.6);
  block(center, 0x877769, 0, 0.811, -1.26, 18.1, 1.65, 8.76);
  roof(center, 19.34, 11.75, 3.35, 10.89, roofGreen, 0.77, true);
  const r = 7.36,
    n = 12;
  drum(center, mat, 0, 4.89, 0.29, r, 9.78, n).rotation.y = Math.PI / n;
  drum(center, 0x918479, 0, 0.675, 0.29, r + 0.13, 1.35, n).rotation.y = Math.PI / n;
  drum(center, 0xc6bfb1, 0, 1.445, 0.29, r + 0.17, 0.19, n).rotation.y = Math.PI / n;
  drum(center, 0x654337, 0, 9.584, 0.29, r + 0.21, 0.57, n).rotation.y = Math.PI / n;
  drum(center, 0xe2d1ad, 0, 9.876, 0.29, r + 0.6, 0.236, n).rotation.y = Math.PI / n;
  const cap = drum(center, roofGreen, 0, 11.451, 0.29, 0.447, 3.172, n, r + 0.84);
  cap.rotation.y = Math.PI / n;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) * TAU) / n;
    beam(
      center,
      0x63856b,
      [0.38 * Math.sin(a), 13.1, 0.29 + 0.38 * Math.cos(a)],
      [(r + 0.977) * Math.sin(a), 10.006, 0.29 + (r + 0.977) * Math.cos(a)],
      0.124
    );
  }
  for (let i = -3; i <= 3; i++) {
    const f = group(center, 0, 0, 0.29, (i * TAU) / n);
    const z = r * Math.cos(Math.PI / n);
    windowUnit(f, 0, 5.06, z + 0.018, 1.324, 4.86, true, 0, 0x293735);
    for (let y = 3.22; y < 7.8; y += 0.64) block(f, 0x3b362b, 0, y, z + 0.187, 1.29, 0.061, 0.052);
    block(f, 0xb2a28c, 0, 2.303, z + 0.138, 1.833, 0.179, 0.382);
    for (const e of [-1, 1]) block(f, terra, e * 1.74, 5.42, z, 0.239, 7.96, 0.243);
    for (let j = -4; j <= 4; j++) {
      const x = j * 0.421;
      beam(f, 0x624633, [x, 9.36, z], [x, 9.91, z + 0.737], 0.081, 0.08, 6);
      beam(f, 0x779481, [x, 10.057, z + 0.73], [x * 0.066, 13.062, 0.49], 0.043, 0.032, 5);
    }
  }
  for (let i = -1; i <= 1; i++) {
    const tw = group(center, i * 4.867, 0, i === 0 ? 1.15 : 3.46);
    const y = i === 0 ? 15.27 : 13.14;
    drum(tw, 0x573b30, 0, y - 1.17, 0, 0.953, 3.168, 9);
    drum(tw, 0x42332d, 0, y - 0.11, 0, 0.992, 1.11, 8);
    drum(tw, 0xac9b86, 0, y - 0.988, 0, 1.047, 0.612, 8);
    drum(tw, 0x523e2f, 0, y + 0.421, 0, 1.14, 0.156, 8);
    drum(tw, roofGreen, 0, y + 0.996, 0, 0.093, 1.165, 8, 1.35);
    for (let q = 0; q < 8; q++) {
      const a = (q * Math.PI) / 4;
      beam(tw, 0x779581, [1.311 * Math.sin(a), y + 0.464, 1.311 * Math.cos(a)], [0, y + 1.626, 0], 0.057);
    }
    egg(tw, 0x465647, 0, y + 1.712, 0, 0.136, 0.201, 0.136, 10);
  }
  const garden = group(g, 0, 0, 10.99);
  const words = ['篤行', '明辨', '慎思', '審問', '博學', '校訓'];
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 3.07;
    const z = 1.147 - x * x * 0.021;
    drum(garden, 0x87877e, x, 3.48, z, 0.032, 6.95, 7);
    for (let j = 0; j < 2; j++) {
      const char = words[i][j];
      const txt = canvasMap(196, 196, (ctx, w, h) => {
        ctx.font = '900 160px KaiTi, STKaiti, "Microsoft YaHei",serif';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#603c10';
        ctx.lineWidth = 7;
        ctx.strokeText(char, w / 2, 111);
        const color = ctx.createLinearGradient(0, 0, 50, h);
        color.addColorStop(0, '#e7aa26');
        color.addColorStop(0.45, '#fff2a5');
        color.addColorStop(0.66, '#d99a23');
        color.addColorStop(1, '#ffd467');
        ctx.fillStyle = color;
        ctx.fillText(char, w / 2, 105);
      });
      const y = 6.537 - j * 2.23;
      panel(garden, txt, x, y, z + 0.066, 1.635, 1.89);
    }
  }
  drum(garden, 0x8e8d80, -10.216, 2.258, -0.82, 0.034, 4.461, 7);
  for (let i = 0; i < 2; i++) {
    const small = canvasMap(160, 160, (ctx, w, h) => {
      ctx.fillStyle = '#f9ce65';
      ctx.strokeStyle = '#79552b';
      ctx.lineWidth = 5.6;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 139px KaiTi,serif';
      ctx.strokeText('孫文'[i], 80, 88);
      ctx.fillText('孫文'[i], 80, 88);
    });
    panel(garden, small, -10.23, 4.192 - i * 1.603, -0.72, 1.287, 1.296);
  }
  // A simplified green-and-white roundel, painted here rather than embedded from a photograph.
  const seal = canvasMap(768, 768, (ctx, w, h) => {
    ctx.translate(w / 2, h / 2);
    ctx.fillStyle = '#f4f2de';
    ctx.fillRect(-384, -384, 768, 768);
    ctx.strokeStyle = ctx.fillStyle = '#006247';
    for (const [r, l] of [
      [369, 12],
      [346, 4],
      [230, 9],
      [216, 3],
    ]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.lineWidth = l;
      ctx.stroke();
    }
    const arcText = (txt, angle, span, r, font, bottom = false) => {
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      Array.from(txt).forEach((t, i) => {
        ctx.save();
        ctx.rotate(angle + span * (i / (txt.length - 1) - 0.5));
        ctx.translate(0, -r);
        if (bottom) ctx.rotate(Math.PI);
        ctx.fillText(t, 0, 0);
        ctx.restore();
      });
    };
    arcText('中山大学', 0, 2.53, 284, '900 100px KaiTi,"Microsoft YaHei"');
    arcText('SUN YAT-SEN UNIVERSITY', Math.PI, -2.94, 290, 'bold 46px Georgia,serif', true);
    ctx.strokeStyle = '#006448';
    ctx.lineWidth = 11;
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.beginPath();
      ctx.arc(0, -94, 98, Math.PI * 0.985, TAU + 0.054);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#0b654c';
    ctx.fillRect(-112, 8, 224, 82);
    ctx.fillRect(-41, -81, 82, 126);
    ctx.beginPath();
    ctx.moveTo(-56, -72);
    ctx.lineTo(0, -132);
    ctx.lineTo(56, -72);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-143, 86, 286, 12);
    ctx.fillRect(-112, 109, 224, 8);
    ctx.fillStyle = '#f1f2da';
    ctx.beginPath();
    ctx.arc(0, -48, 15, 0, TAU);
    ctx.fill();
    for (let i = -5; i <= 5; i++) {
      ctx.fillRect(i * 19 - 5, 27, 9, 21);
      ctx.fillRect(i * 19 - 5, 59, 9, 19);
    }
    ctx.fillRect(-121, 15, 242, 6);
    ctx.fillStyle = '#076243';
    ctx.font = 'bold 44px Georgia';
    ctx.fillText('1924', 0, 149);
  });
  const badge = group(garden, 0, 1.704, 3.061);
  badge.rotation.x = -0.743;
  drum(badge, 0x8d9289, 0, 0, -0.103, 1.92, 0.256, 48).rotation.x = Math.PI / 2;
  mesh(badge, new T.CircleGeometry(1.887, 64), new T.MeshBasicMaterial({ map: seal }), 0, 0, 0.041);
  const rnd = randomSource(7623);
  const bed = drum(garden, 0x894537, 0, 0.002, 3.51, 4.28, 0.147, 56);
  bed.scale.z = 0.66;
  for (let j = 0; j < 70; j++) {
    const a = j * 2.399,
      r = Math.sqrt(rnd());
    egg(
      garden,
      j % 3 ? 0x783442 : 0x98334d,
      Math.cos(a) * 4.1 * r,
      0.21,
      4 + Math.sin(a) * 1.971 * r,
      0.527,
      0.219,
      0.37,
      8
    );
  }
  for (let j = 0; j < 60; j++) {
    const a = (j * TAU) / 60,
      x = Math.cos(a) * 9.88,
      z = Math.sin(a) * 4.86;
    egg(garden, j % 3 === 0 ? 0x345e28 : 0x527327, x, 0.32, z, 0.927, 0.517, 0.78, 8);
    for (let k = 0; k < 3; k++)
      egg(
        garden,
        j % 2 ? 0xd06131 : 0xdd8d43,
        x + rnd() - 0.5,
        0.707 + rnd() * 0.128,
        z + rnd() - 0.5,
        0.148,
        0.098,
        0.12,
        7
      );
  }
  for (let j = 0; j < 7; j++)
    egg(garden, j % 2 ? 0x43722a : 0x5e8029, 3.17 * (j - 3), 0.836, -1.782, 1.43, 1.206, 1.49, 13);
}
