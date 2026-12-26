import { bikeStand, noticeBoard } from './roadside.js';
import { boardMap } from '../cartography.js';
import * as T from 'three';
import {
  group,
  mesh,
  block,
  egg,
  drum,
  panel,
  beam,
  canvasMap,
  bakeSolids,
  TAU,
} from './primitives.js';
import { randomSource } from '../course.js';
const black = 0x273330,
  stone = 0xaaa08c,
  metal = 0x8c978f;

function banner(text, dark) {
  return canvasMap(116, 464, (ctx, w, h) => {
    ctx.fillStyle = dark ? '#096146' : '#f0ebd9';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = dark ? '#fffbdf' : '#163c31';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 64px KaiTi,STKaiti,serif';
    Array.from(text).forEach((s, i) => ctx.fillText(s, 58, 55 + 64 * i));
    ctx.fillRect(13, 398, 90, 1.75);
    ctx.font = 'bold 14px Arial';
    ctx.fillText('SYSU', 58, 427);
  });
}

function lamppost(parent, x, z, angle, scrolls) {
  const p = group(parent, x, -0.068, z, angle);
  drum(p, black, 0, 1.898, 0, 0.049, 3.738, 7, 0.082);
  for (const [y, r, h] of [
    [0.19, 0.181, 0.45],
    [0.41, 0.135, 0.128],
    [0.66, 0.107, 0.49],
    [0.975, 0.104, 0.108],
    [3.67, 0.134, 0.178],
  ])
    drum(p, black, 0, y, 0, r, h, 8);
  drum(p, 0x1e312b, 0, 3.828, 0, 0.156, 0.201, 6, 0.098);
  drum(p, 0xf7edcc, 0, 4.039, 0, 0.214, 0.395, 6, 0.149);
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    beam(
      p,
      black,
      [0.149 * Math.sin(a), 3.842, 0.149 * Math.cos(a)],
      [0.214 * Math.sin(a), 4.251, 0.214 * Math.cos(a)],
      0.018,
      0.019,
      5
    );
  }
  drum(p, black, 0, 4.279, 0, 0.081, 0.152, 6, 0.279);
  drum(p, 0xa1997c, 0, 4.37, 0, 0.052, 0.045, 8);
  drum(p, black, 0, 4.574, 0, 0.028, 0.302, 6, 0.072);
  if (!scrolls) return;
  for (const e of [-1, 1]) {
    const pole = group(p, 0, 0, 0, e < 0 ? 0 : Math.PI);
    for (const h of [1.975, 3.624]) block(pole, metal, 0.292, h, 0, 0.63, 0.032, 0.031);
    const tex = scrolls[e > 0 ? 0 : 1];
    panel(pole, tex, 0.313, 2.802, 0.007, 0.486, 1.62);
    panel(pole, scrolls[e > 0 ? 0 : 1], 0.313, 2.802, -0.007, 0.486, 1.62, Math.PI);
  }
}

function cycle(color, step) {
  // Small parked shared bicycles. Frames are built once per colour and repeated by spot.
  const g = group(null);
  for (const x of [-0.519, 0.519]) {
    const rim = group(g, x, 0.317, 0);
    if (x > 0) rim.rotation.y = step * 0.34;
    mesh(rim, new T.TorusGeometry(0.303, 0.031, 5, 18), 0x292c2b);
    mesh(rim, new T.TorusGeometry(0.273, 0.016, 4, 18), color);
    for (let i = 0; i < 6; i++) {
      const t = (i * Math.PI) / 6;
      block(rim, metal, 0, 0, 0, 0.012, 0.552, 0.012).rotation.z = t;
    }
    if (x < 0) mesh(rim, new T.TorusGeometry(0.349, 0.036, 4, 14, Math.PI * 0.92), color).rotation.z = 0.15;
    drum(rim, black, 0, 0, 0, 0.052, 0.096, 8).rotation.x = Math.PI / 2;
  }
  for (const [a, b] of [
    [
      [-0.52, 0.33, 0],
      [-0.069, 0.28, 0],
    ],
    [
      [-0.52, 0.33, 0],
      [-0.174, 0.728, 0],
    ],
    [
      [-0.069, 0.28, 0],
      [-0.21, 0.839, 0],
    ],
    [
      [-0.069, 0.28, 0],
      [0.286, 0.642, 0],
    ],
    [
      [0.282, 0.636, 0],
      [-0.146, 0.545, 0],
    ],
    [
      [0.521, 0.32, 0],
      [0.26, 0.855, 0],
    ],
  ])
    beam(g, color, a, b, 0.033, 0.032, 5);
  beam(g, 0x242925, [0.266, 0.781, 0], [0.202, 1.037, 0], 0.029);
  block(g, black, 0.226, 1.036, 0, 0.042, 0.051, 0.568);
  egg(g, black, -0.201, 0.889, 0, 0.164, 0.047, 0.117, 8);
  block(g, 0x34413e, 0.519, 0.729, 0, 0.32, 0.043, 0.321);
  for (const k of [-1, 1]) {
    block(g, black, 0.519, 0.95, 0.166 * k, 0.373, 0.021, 0.017);
    block(g, black, 0.519 + 0.168 * k, 0.95, 0, 0.021, 0.021, 0.362);
    for (const j of [-1, 0, 1]) {
      block(g, 0x414f4c, 0.52 + 0.134 * j, 0.843, 0.152 * k, 0.019, 0.212, 0.014);
      block(g, 0x414f4c, 0.52 + 0.164 * k, 0.843, j * 0.143, 0.019, 0.212, 0.014);
    }

    block(g, color, 0.528, 0.845, 0.148 * k, 0.203, 0.137, 0.019);
  }
  beam(g, black, [-0.051, 0.306, 0], [-0.115, -0.046, 0.212], 0.019);
  return bakeSolids(g, 0, false).children[0];
}

function bikes(parent, course, within, clear, station) {
  const rng = randomSource(637),
    master = [cycle(0x0cbcb6, 1), cycle(0xf8bd1f, -1), cycle(0x148bfb, 1), cycle(0x454951, -1)];
  const parking = [
    [67, 1, 6],
    [170, -1, 7],
    [268, 1, 9],
    [353, -1, 4],
    [418, 1, 6],
    [526, 1, 4],
    ...(course.index === 0
      ? [
          [646, -1, 4],
          [701, 1, 9],
          [842, 1, 6],
          [1095, 1, 5],
          [1194, 1, 8],
        ]
      : [
          [606, 1, 5],
          [720, -1, 8],
          [806, -1, 9],
          [882, -1, 5],
          [1175, 1, 6],
          [1355, -1, 4],
          [1464, -1, 7],
          [1646, 1, 12],
          [1769, 1, 6],
          [1866, 1, 7],
          [2042, 1, 8], // leave the first teaching building's entrance open
          [2208, 1, 6],
        ]),
  ];
  const obj = new T.Object3D();
  for (const [start, side, count] of parking) {
    // The row follows the building it serves. Offsets within that row are
    // already in metres and must not stretch with a redesigned bend.
    const at = station(start + (start > 1550 ? course.shift : 0));
    const boxes = master.map(() => []);
    for (let j = 0; j < count; j++) {
      const { x, z, yaw } = course.sample(at + j * 0.759, side * (5.8 + rng() * 0.931));
      if (within(x, z) < 5.11 || !clear(x, z)) continue;
      bikeStand(parent, x, z, yaw, side);
      obj.position.set(x, -0.052, z);
      obj.rotation.set(0, yaw + (side === 1 ? 0 : Math.PI) + rng() * 0.38 - 0.17, 0);
      obj.scale.setScalar(0.946 + 0.09 * rng());
      obj.updateMatrix();
      boxes[Math.floor(rng() * 4)].push(obj.matrix.clone());
    }
    boxes.forEach((matrices, i) => {
      if (!matrices.length) return;
      const o = new T.InstancedMesh(master[i].geometry, master[i].material, matrices.length);
      matrices.forEach((m, k) => o.setMatrixAt(k, m));
      o.receiveShadow = o.castShadow = true;
      o.computeBoundingSphere();
      parent.add(o);
    });
  }
}

function bench(root, x, z, yaw) {
  const p = group(root, x, -0.079, z, yaw);
  block(p, 0xa59e8b, 0, -0.035, 0.06, 2.23, 0.098, 0.93);
  for (const side of [-1, 1]) {
    block(p, 0x3a4541, side * 0.782, 0.038, 0, 0.166, 0.078, 0.51);
    block(p, black, side * 0.782, 0.245, 0, 0.092, 0.472, 0.459);
    block(p, black, side * 0.782, 0.491, -0.244, 0.083, 0.924, 0.088).rotation.x = -0.111;
    block(p, black, side * 0.781, 0.615, -0.03, 0.076, 0.061, 0.559);
  }
  for (let i = 0; i < 5; i++)
    block(p, i % 2 ? 0x9c6240 : 0x855234, 0, 0.446, -0.206 + i * 0.103, 1.975, 0.065, 0.089);
  for (let i = 0; i < 3; i++)
    block(p, 0x92512d, 0, 0.605 + i * 0.126, -0.245 - i * 0.012, 1.973, 0.099, 0.055).rotation.x = -0.12;
}

function bin(parent, x, z, angle) {
  const g = group(parent, x, -0.074, z, angle);
  for (const e of [-1, 1]) {
    block(g, 0x384640, 0.237 * e, 0.491, 0, 0.453, 0.971, 0.417);
    block(g, e > 0 ? 0x3c8065 : 0x367797, 0.236 * e, 0.497, 0.211, 0.42, 0.55, 0.019);
    block(g, 0x181f21, 0.236 * e, 0.858, 0.216, 0.35, 0.152, 0.025);
    for (let i = 0; i < 3; i++)
      block(g, 0xd0ebd3, e * 0.235, 0.7 + i * 0.048, 0.232, 0.175 - 0.022 * i, 0.019, 0.015);
  }
  block(g, metal, 0, 1.016, 0, 1.025, 0.093, 0.53);
}

function wayfinder(parent, draw, x, z, angle, top, bottom) {
  const p = group(parent, x, -0.081, z, angle);
  const face = canvasMap(392, 676, (g, w, h) => {
    g.fillStyle = '#164b40';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e6f2cb';
    g.font = 'bold 43px KaiTi,serif';
    g.fillText('中山大学', 28, 69);
    g.font = '18px Georgia';
    g.fillText('SUN YAT-SEN UNIVERSITY', 28, 96);
    boardMap(g, draw, x, z);
    g.fillStyle = '#e9e9c7';
    g.font = 'bold 42px "Microsoft YaHei",sans-serif';
    g.fillText(top, 25, 493, w - 47);
    g.fillRect(27, 542, w - 56, 2);
    g.fillText(bottom, 25, 612, w - 47);
  });
  block(p, 0x303e38, 0, 1.193, 0, 1.245, 2.386, 0.179);
  panel(p, face, 0, 1.312, 0.098, 1.18, 2.042);
  block(p, 0xccaf68, 0, 2.408, 0, 1.29, 0.044, 0.22);
}

export function streets(root, c, within, clear, add, draw) {
  const rand = randomSource(3496);
  const { station, surveyLength: end } = c;
  const centralStart = station(end - 554),
    centralEnd = station(143);
  const breaks = [[251, 292], ...(c.index ? [[1675 + c.shift, 1712 + c.shift]] : [])].map(([a, b]) => [
    station(a),
    station(b),
  ]);
  const banners = [
    [banner('中山大学', true), banner('博学审问', false)],
    [banner('中山大学', true), banner('慎思明辨笃行', false)],
  ];

  for (let s = 14; s < c.length; s += 25.57) {
    if (breaks.some(([a, b]) => s > a && s < b)) continue;
    const k = c.curve(s);
    if (Math.abs(k) > 0.014) continue;
    const row = Math.round(s / 25.57),
      e = row % 2 ? 1 : -1;
    const central = s < centralEnd || s > centralStart;
    const v = c.sample(s, e * (4.2 + rand() * 0.21));
    if (clear(v.x, v.z) && within(v.x, v.z) > 4.02) {
      lamppost(root, v.x, v.z, v.yaw + Math.PI, central && within(v.x, v.z) > 4.18 ? banners[row % 2] : null);
    }
    if (row % 3 === 1) {
      const p = c.sample(s + 3, -e * 5.52);
      if (clear(p.x, p.z) && within(p.x, p.z) > 4.95) {
        bench(root, p.x, p.z, p.yaw - (e * Math.PI) / 2);
        if (row % 4 === 1) {
          const t = c.sample(s + 4.85, -e * 5.56);
          if (within(t.x, t.z) > 4.84 && clear(t.x, t.z)) bin(root, t.x, t.z, t.yaw - (e * Math.PI) / 2);
        }
      }
    }
  }
  bikes(root, c, within, clear, station);
  // Place notice boards only where both posts and their roof fit on the verge.
  for (const [s, side, name] of [
    [48, 1, '校园公告栏'],
    [196, -1, '康乐园 · 校园文化'],
    [422, 1, '社团活动'],
    [672, 1, '校园公告栏'],
    [787, -1, '体育活动'],
    [1251, 1, '校园生活'],
    [1521, 1, '校园公告栏'],
    [1718 + c.shift, 1, '校园文化'],
    [end - 121, -1, '学术活动'],
  ]) {
    if (s >= end) continue;
    const q = c.sample(station(s), side * 7.24);
    const dir = q.yaw + side * (Math.PI / 2 + 0.49);
    if (
      [-1.62, 0, 1.62].every((u) => {
        const x = q.x + u * Math.cos(dir),
          z = q.z - u * Math.sin(dir);
        return clear(x, z) && within(x, z) > 5.24;
      })
    )
      noticeBoard(root, q.x, q.z, dir, name);
  }
  // Keep the board on a verge, even where the track and the surveyed
  // footpath separate. Check both ends so the sign cannot straddle a walk.
  for (const [s, a, b] of [
    [27, '← 惺亭', '博物馆 →'],
    [71, '← 马丁堂', '十友堂 →'],
    [393, '← 怀士堂', '梁銶琚堂 →'],
    [end - 141, '← 北草坪', '惺亭 ↑'],
    ...(c.index
      ? [
          [608, '← 黑石屋', '康乐路 ↑'],
          [945, '园东湖 ↑', '英东体育场 →'],
          [1018, '← 园东湖', '广寒宫 →'],
          [1356, '← 篮球场', '游泳池 →'],
          [1646 + c.shift, '← 陈寅恪故居', '格兰堂 →'],
        ]
      : []),
  ]) {
    const at = station(s);
    place: for (const offset of [0, 2.7, -2.7, 5.4, -5.4])
      for (const d of [5.17, 6.73, 8.24, 9.66, 10.87]) {
        const p = c.sample(at + offset, d);
        const yaw = p.yaw + Math.PI + 0.412;
        if (
          ![-0.64, 0, 0.64].every((u) => {
            const x = p.x + u * Math.cos(yaw),
              z = p.z - u * Math.sin(yaw);
            return within(x, z) > 4.35 && clear(x, z);
          })
        )
          continue;
        wayfinder(root, draw, p.x, p.z, yaw, a, b);
        break place;
      }
  }
  // The walk remains open; these curbside bollards mark only short stretches.
  const stretches = [
    [9, 84],
    [407, 462],
    [end - 469, end - 424],
    ...(c.index
      ? [
          [784, 932],
          [1304, 1339],
        ]
      : []),
  ].map(([a, b]) => [station(a), station(b)]);
  for (let s = 0; s < c.length; s += 3.48) {
    if (!stretches.some(([a, b]) => s > a && s < b) || Math.abs(c.curve(s)) > 0.013) continue;
    const p = c.sample(s, -3.998);
    if (within(p.x, p.z) < 3.87 || !clear(p.x, p.z)) continue;
    add('stem', 0x404440, p.x, 0.329, p.z, 0.067, 0.694, 0.067);
    add('stem', 0xb5b4a7, p.x, 0.552, p.z, 0.069, 0.049, 0.069);
  }
  // A few dry leaves collect at the outer edge. Live plants are placed in understory.js.
  for (let s = 0; s < c.length; s += 0.974) {
    const side = rand() > 0.5 ? 1 : -1;
    const v = c.sample(s, side * (2.61 + 0.97 * rand()));
    if (rand() < 0.34)
      add(
        'ball',
        [0xc08b40, 0xb07935, 0xb89f54, 0x958342][Math.floor(rand() * 4)],
        v.x,
        0.012,
        v.z,
        0.038,
        0.008,
        0.08,
        rand() * TAU
      );
  }
}
