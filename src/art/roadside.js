import * as T from 'three';
import { beam, block, drum, group, canvasMap, panel, TAU } from './primitives.js';
import { randomSource } from '../course.js';

function foundryCover() {
  return canvasMap(384, 384, (g, w, h) => {
    g.translate(w / 2, h / 2);
    for (const [r, c] of [
      [191, '#786f60'],
      [181, '#363832'],
      [165, '#989482'],
      [161, '#47443c'],
      [155, '#68675c'],
    ]) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.fill();
    }
    g.save();
    g.rotate(0.75);
    for (let i = -8; i <= 8; i++)
      for (let j = -8; j <= 8; j++) {
        const x = i * 18,
          y = j * 18;
        if (Math.hypot(x, y) < 74 || Math.hypot(x, y) > 145) continue;
        g.fillStyle = '#38372f';
        g.fillRect(x - 4, y - 4, 11, 11);
        g.fillStyle = '#a49e8c';
        g.fillRect(x - 5, y - 5, 10, 10);
        g.fillStyle = '#797668';
        g.fillRect(x - 4, y - 4, 9, 9);
      }
    g.restore();
    for (let i = 0; i < 6; i++) {
      g.rotate(Math.PI / 3);
      g.fillStyle = '#24251f';
      g.fillRect(-8, 164, 16, 8);
    }
    g.strokeStyle = '#3d413c';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(0, 0, 67, 0, TAU);
    g.stroke();
    g.fillStyle = '#c2bca7';
    g.textAlign = 'center';
    g.font = 'bold 46px "Microsoft YaHei"';
    g.fillText('排水', 0, 14);
  });
}

export function drains(deck, course) {
  const rng = randomSource(7330);
  const cover = new T.MeshLambertMaterial({
    map: foundryCover(),
    alphaTest: 0.68,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const positions = [];
  for (let s = 106; s < course.length - 41; s += 67 + rng() * 35) {
    if (
      course.pads.some((p) => p.seg === 'main' && Math.abs(p.u - s) < 10) ||
      course.forks.some((f) => s > f.start - 42 && s < f.end + 15) ||
      course.splits.some((v) => Math.abs(s - v) < 3) ||
      Math.abs(course.curve(s)) > 0.023
    )
      continue;
    positions.push(course.sample(s, (rng() > 0.53 ? 1 : -1) * (2.55 + rng() * 0.45)));
  }
  const covers = new T.InstancedMesh(new T.PlaneGeometry(0.535, 0.535), cover, positions.length);
  const pose = new T.Object3D();
  for (const [i, q] of positions.entries()) {
    pose.position.set(q.x, 0.003, q.z);
    pose.rotation.set(-Math.PI / 2, q.yaw + Math.PI, 0, 'YXZ');
    pose.updateMatrix();
    covers.setMatrixAt(i, pose.matrix);
  }
  covers.receiveShadow = true;
  deck.add(covers);
}

// The race lighting gantry is removable equipment, assembled from
// bolted footings and a triangular cross-brace. Keep the racing width clear.
export function gantryFrame(p) {
  const steel = 0x72908b,
    trim = 0x122e30,
    yellow = 0xe9ac25;
  for (const side of [-1, 1]) {
    const pier = group(p, side * 5.64, 0, 0);
    for (const e of [-1, 1]) {
      drum(pier, steel, 0, 3.42, e * 0.362, 0.069, 5.34, 8);
      for (let j = 0; j < 6; j++) {
        const y = 1.81 + j * 0.57;
        beam(pier, 0x96aaa5, [e * 0.106, y, -0.367], [e * 0.106, y + 0.57, 0.367], 0.039, 0.039, 6);
        beam(pier, 0x4b6966, [e * 0.106, y, 0.367], [e * 0.106, y + 0.57, -0.367], 0.041, 0.041, 6);
      }
      for (let j = 0; j < 3; j++) {
        const y = 0.31 + j * 0.42;
        block(pier, trim, 0, y, e * 0.344, 0.59, 0.103, 0.07);
        for (const k of [-1, 1])
          drum(pier, steel, k * 0.222, y, e * 0.391, 0.032, 0.04, 7).rotation.x = Math.PI / 2;
      }
    }
    block(pier, trim, 0, 0.1, 0, 0.84, 0.2, 1.07);
    block(pier, steel, 0, 0.23, 0, 0.77, 0.08, 1.01);
    block(pier, yellow, 0, 1.64, 0, 0.68, 0.15, 0.85);
    block(pier, trim, 0, 1.737, 0, 0.61, 0.11, 0.91);
    for (const y of [2.27, 3.6, 4.77]) block(pier, steel, 0, y, 0, 0.39, 0.081, 0.84);
    for (const z of [-0.31, 0.31]) beam(pier, steel, [0, 4.32, z], [-side * 1.14, 5.24, z], 0.052, 0.052, 6);
  }
  for (const e of [-1, 1]) {
    block(p, trim, 0, 7.16, e * 0.37, 13, 0.114, 0.163);
    block(p, steel, 0, 7.22, e * 0.37, 13, 0.063, 0.16);
    block(p, trim, 0, 5.32, e * 0.411, 12.84, 0.088, 0.065);
    for (let j = -6; j <= 6; j += 2) {
      const spot = group(p, j, 7.33, 0.39 * e);
      block(spot, trim, 0, 0, 0, 0.48, 0.18, 0.26);
      block(spot, 0xffedcc, 0, 0.014, 0.143 * e, 0.38, 0.095, 0.035);
    }
    for (let j = 0; j < 4; j++) {
      block(p, steel, e * 4.65, 5.6 + 0.391 * j, 0.414, 0.075, 0.075, 0.052);
      block(p, steel, e * 4.65, 5.6 + 0.391 * j, -0.414, 0.075, 0.075, 0.052);
    }
  }
}

export function headerMap() {
  return canvasMap(1536, 300, (g, w, h) => {
    const paint = g.createLinearGradient(0, 0, w, h);
    paint.addColorStop(0, '#052e31');
    paint.addColorStop(0.52, '#0a574b');
    paint.addColorStop(1, '#043834');
    g.fillStyle = paint;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#012f2d66';
    for (let i = 0; i < 170; i++) g.fillRect(i * 10, 0, 1, h);
    g.strokeStyle = '#e2dfa4';
    g.lineWidth = 4;
    g.beginPath();
    g.roundRect(8, 9, w - 16, h - 18, 12);
    g.stroke();
    g.fillStyle = '#fff4cc';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 143px "Microsoft YaHei", sans-serif';
    g.fillText('中大飞车', 373, 151, 630);
    g.fillStyle = '#ffc145';
    g.font = 'italic 900 121px Arial';
    g.fillText('SYSU KART', 1111, 155, 646);
    g.fillRect(731, 80, 7, 142);
  });
}

export function bikeStand(parent, x, z, yaw, side) {
  const rack = group(parent, x, -0.072, z, yaw);
  block(rack, 0x9e9b8a, 0, -0.043, 0, 2.31, 0.081, 0.768);
  for (const sign of [-1, 1]) {
    block(rack, 0xe1dfc9, sign * 1.059, 0.006, 0, 0.054, 0.014, 0.764);
    block(rack, 0x85928a, sign * 0.48, 0.021, 0, 0.236, 0.034, 0.287);
    drum(rack, 0x667674, sign * 0.48, 0.275, 0, 0.027, 0.51, 6);
  }
  beam(rack, 0x768a84, [-0.48, 0.518, 0], [0.48, 0.518, 0], 0.031, 0.031, 6);
  block(rack, 0xd6c18a, side * 0.95, 0.016, 0.302, 0.15, 0.015, 0.04);
}

export function noticeBoard(root, x, z, yaw, caption) {
  const rack = group(root, x, -0.06, z, yaw);
  const metal = 0x315047;
  for (const e of [-1, 1]) {
    block(rack, metal, 1.44 * e, 1.12, 0, 0.116, 2.24, 0.124);
    block(rack, 0x929282, 1.44 * e, 0.12, 0, 0.256, 0.32, 0.261);
  }
  block(rack, metal, 0, 1.53, 0, 3.04, 1.55, 0.12);
  block(rack, 0x345b4c, 0, 2.367, 0.02, 3.36, 0.119, 0.65).rotation.x = 0.108;
  block(rack, 0xcead6c, 0, 2.299, 0.31, 3.31, 0.037, 0.043);
  const tex = canvasMap(1024, 484, (g, w, h) => {
    g.fillStyle = '#f5f4df';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#145944';
    g.fillRect(0, 0, w, 78);
    g.font = 'bold 51px KaiTi,"Microsoft YaHei"';
    g.fillStyle = '#fffceb';
    g.fillText(caption, 34, 56);
    g.font = '22px Georgia';
    g.fillText('SUN YAT-SEN UNIVERSITY', 721, 47, 274);
    const rnd = randomSource(456);
    for (let j = 0; j < 5; j++) {
      const x = 25 + 195 * j;
      g.fillStyle = ['#e5ecdc', '#e4edef', '#faf4e4', '#efe3dc', '#e9eacb'][j];
      g.fillRect(x, 102, 179, 358);
      g.fillStyle = ['#39866f', '#447693', '#9d5b39', '#9e4249', '#558546'][j];
      g.fillRect(x + 8, 114, 163, 101);
      g.fillStyle = '#f7edcd';
      g.font = 'bold 37px "Microsoft YaHei"';
      g.fillText(['讲座', '读书会', '校园跑', '展览', '社团'][j], x + 19, 181, 137);
      g.fillStyle = '#4b5b54';
      for (let i = 0; i < 15; i++) g.fillRect(x + 15, 232 + 14 * i, 79 + 63 * rnd(), 3);
    }
  });
  panel(rack, tex, 0, 1.534, 0.067, 2.85, 1.34);
}
