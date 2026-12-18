import { guidePoint } from '../junctions.js';
import * as T from 'three';
import {
  group,
  block,
  mesh,
  panel,
  decal,
  label,
  triangles,
  canvasMap,
  stamps,
  bakeSolids,
} from './primitives.js';
import { pavingMaterial } from './surfaces.js';

function roadDeck(parent, course) {
  const materials = {
    stone: pavingMaterial(),
    concrete: pavingMaterial('concrete'),
    asphalt: pavingMaterial('asphalt'),
  };
  const sections =
    course.index === 0
      ? [[0, course.length, 'stone']]
      : [
          [0, 581, 'stone'],
          [581, 1124, 'concrete'],
          [1124, 1288, 'asphalt'],
          [1288, course.length, 'stone'],
        ];

  for (const [begin, end, type] of sections) {
    const chunks = Math.ceil((end - begin) / 35);
    const cycles = Math.round((end - begin) / (type === 'stone' ? 7.2 : 8.6));
    for (let part = 0; part < chunks; part++) {
      const pos = [],
        uv = [],
        idx = [],
        colors = [];
      const n = 49,
        divisions = 12;
      for (let i = 0; i <= n; i++) {
        const f = (part + i / n) / chunks,
          s = begin + f * (end - begin);
        const { x, z, tx, tz, half } = course.surface('main', s);
        for (let j = 0; j <= divisions; j++) {
          const u = j / divisions,
            d = (u * 2 - 1) * (half + 0.13);
          pos.push(x - tz * d, 0, z + tx * d);
          uv.push(u, cycles * f);
          const edge = Math.abs(d) / half;
          const shade = 1 - 0.22 * edge ** 3 + 0.022 * Math.sin(s * 0.86 + d);
          colors.push(shade, shade, shade);
          if (i && j) {
            const k = pos.length / 3 - 1,
              t = divisions + 1;
            idx.push(k - t - 1, k - t, k, k - t - 1, k, k - 1);
          }
        }
      }
      const geo = triangles(pos, idx, uv);
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      mesh(parent, geo, materials[type]).receiveShadow = true;
    }
  }
}
function paintArrow(fill, ink, count = 1) {
  return canvasMap(256, 256, (g) => {
    g.fillStyle = fill;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = ink;
    for (let i = 0; i < count; i++) {
      g.save();
      g.translate(0, i * (230 / count) + 8);
      g.scale(1, 1 / count);
      g.beginPath();
      for (const [x, y] of [
        [23, 96],
        [128, 11],
        [233, 96],
        [233, 202],
        [128, 123],
        [23, 202],
      ])
        g.lineTo(x, y);
      g.fill();
      g.restore();
    }
  });
}

function gate(parent, course) {
  const first = course.sample(0);
  const p = group(parent, first.x, 0, first.z, first.yaw);
  p.scale.set(0.72, 0.92, 0.74);
  const checks = canvasMap(512, 128, (g) => {
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 16; i++) {
        g.fillStyle = (i + j) % 2 ? '#163332' : '#fffef2';
        g.fillRect(i * 32, j * 32, 32, 32);
      }
  });
  decal(p, checks, 0, 0.028, 0, 9.96, 2.49);
  for (const side of [-1, 1]) {
    block(p, 0x035347, side * 5.64, 2.99, 0, 0.37, 5.98, 0.38);
    block(p, 0xf6b535, side * 5.64, 0.78, 0, 0.61, 1.56, 0.65);
    block(p, 0xffefd3, side * 5.64, 3.17, 0, 0.39, 0.45, 0.39);
  }
  block(p, 0x005d54, 0, 6.2, 0, 12.85, 1.88, 0.78);
  block(p, 0xffc337, 0, 5.26, 0, 12.93, 0.14, 0.82);
  const header = label('中大飞车   /   SYSU KART', '#00534c', '#fff8dd', 1024, 168);
  for (const e of [-1, 1]) {
    const a = e > 0 ? 0 : Math.PI;
    panel(p, header, 0, 6.2, e * 0.404, 8.77, 1.48, a);
    for (const b of [-1, 1]) panel(p, checks, b * 5.42, 6.2, e * 0.41, 1.27, 1.27, a);
  }
  const bulbs = [];
  for (let i = -1; i <= 1; i++) {
    block(p, 0x153639, i * 0.83, 4.86, 0, 0.82, 0.82, 0.49);
    const lamp = mesh(
      p,
      new T.CircleGeometry(0.282, 18),
      new T.MeshBasicMaterial({ color: 0xffefae }),
      i * 0.83,
      4.86,
      -0.26
    );
    lamp.rotation.y = Math.PI;
    bulbs.push(lamp);
  }
  return bulbs;
}

export function racetrack(scene, course) {
  const deck = group(scene),
    root = group(scene);
  const { add, finish } = stamps(root);
  roadDeck(deck, course);
  const lights = gate(root, course);
  const glow = new T.MeshBasicMaterial({
    color: 0x59fff0,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const grid = new T.Group();
  function ribbon(id, from, to, color, side = 0, width = 0, lift = 0.024) {
    const pos = [],
      idx = [],
      n = Math.ceil((to - from) * 2);
    for (let i = 0; i <= n; i++) {
      const u = from + ((to - from) * i) / n,
        q = course.surface(id, u);
      const half = width || q.half;
      for (const sign of [-1, 1]) {
        const d = width ? side + sign * half : sign < 0 ? -q.left : q.right;
        pos.push(q.x - q.tz * d, q.height + lift, q.z + q.tx * d);
      }
      if (i) {
        const k = i * 2;
        idx.push(k - 2, k - 1, k + 1, k - 2, k + 1, k);
      }
    }
    const mat = color.isMaterial ? color : new T.MeshLambertMaterial({ color, side: T.DoubleSide });
    mesh(deck, triangles(pos, idx), mat).receiveShadow = true;
  }
  for (const f of course.forks) {
    const id = f.id;
    if (id === 'lake') {
      ribbon(id, 0, course.lip, 0xa67449);
      ribbon('lower', course.lip, course.segments.lower.length, 0x718983);
      ribbon('lake', course.lip + 37, f.length, glow, 0, 0, 0.05);
      const lower = course.segments.lower;
      // Painted guides continue through the reverse curve to the shared merge.
      for (let m = course.lip + 2; m < lower.length - 3; m += 3) {
        const q = course.surface('lower', m);
        add('box', 0xfff5bc, q.x, 0.044, q.z, 0.13, 0.015, 1.44, q.yaw);
      }
      for (const side of [-1, 1])
        for (let m = course.anchor; m < lower.length - 8; m += 1.2) {
          const q = course.surface('lower', m, side * 3.54);
          add(
            'box',
            Math.round((m - course.anchor) / 1.2) % 2 ? 0xe68030 : 0xffefd3,
            q.x,
            0.132,
            q.z,
            0.17,
            0.27,
            1.26,
            q.yaw
          );
        }
      for (let m = course.lip + 37; m <= course.lip + 45; m += 2)
        ribbon('lake', m, m + 0.17, glow, 0, 0, 0.078);

      for (const side of [-1, 1]) {
        ribbon('lake', course.lip + 37, f.length, glow, side * 2.63, 0.105, 0.07);
        for (let i = 0; i < 52; i += 1.5) {
          const a = course.surface('lower', course.lip + i, side * 4.25);
          add('box', i % 3 ? 0xff8833 : 0xfff6d1, a.x, 0.07, a.z, 1.48, 0.29, 1.41, a.yaw);
        }
        const v = course.surface(id, course.lip, side * 2.65);
        add('box', 0xffefbe, v.x, 2.24, v.z, 0.08, 1.78, 0.08, v.yaw);
        add('box', 0xff5333, v.x, 2.83, v.z, 0.15, 0.44, 0.88, v.yaw);
      }
      ribbon(id, course.lip - 12, course.lip, 0xfffbe6, 0, 0.055, 0.13);
    } else {
      if (id === 'B') ribbon(id, 0, 18, 0x67a948);
      ribbon(id, id === 'B' ? 18 : 0, f.length, id === 'bamboo' ? 0x8b9d81 : 0xbab69e);
    }
    for (let u = 1; u < f.length - 1; u += 1.8) {
      if (id === 'lake' && u > course.lip - 12) break;
      const a = f.at(u, 0);
      let dist = Infinity;
      for (let m = f.start - 3; m < f.end + 4; m += 1) {
        const v = course.sample(m);
        dist = Math.min(dist, Math.hypot(v.x - a.x, v.z - a.z));
      }
      for (const side of [-1, 1]) {
        const q = course.surface(id, u),
          half = q.half;
        if (id === 'lake' && dist < half + 3.9 && side !== f.side) continue;
        const b = f.at(u, side * ((side === 1 ? q.right : q.left) + 0.05));
        add(
          'box',
          Math.floor(u / 1.8) % 2 ? 0xffedbf : 0x0a8b75,
          b.x,
          q.height + 0.09,
          b.z,
          0.19,
          0.16,
          1.81,
          b.yaw
        );
      }
    }
  }
  for (const j of course.junctions) {
    signpost(root, course, j);
    markings(root, course, j);
  }
  for (const s of course.splits) ribbon('main', s - 0.08, s + 0.08, 0xfff3d2, 0, 0, 0.017);

  const arrow = new T.MeshBasicMaterial({ map: paintArrow('#153b37', '#ffe495') });
  // Only mark the outside of active turns. The tree-lined straights stay free of race barriers.
  for (let s = 0; s < course.length; s += 2.12) {
    const k = course.curve(s, 5);
    if (Math.abs(k) < 0.014 || course.forks.some((f) => s > f.start - 16 && s < f.end + 21)) continue;
    const side = -Math.sign(k),
      a = course.sample(s, side * 4.01);
    const length = 2.12 * (1 - 4.01 * k * side);
    add('box', 0xcfc9b6, a.x, 0.058, a.z, 0.27, 0.19, length + 0.04, a.yaw);
    if (Math.round(s / 2.12) % 4 !== 0) continue;
    const post = group(root, a.x, 0, a.z, a.yaw + Math.PI + side * 0.58);
    block(post, 0x273b39, 0, 0.55, 0, 0.074, 1.03, 0.075);
    block(post, 0xffc549, 0, 1.04, 0, 0.91, 0.91, 0.077);
    panel(post, arrow, 0, 1.04, 0.051, 0.81, 0.81).rotation.z = (side * Math.PI) / 2;
  }
  const poles = [];
  if (course.index) {
    // Close the original straight and the short-only cut at the north lawn.
    for (const [s, side] of [
      [1386, -1],
      [947 + course.length - 1237.002429, -1],
    ]) {
      for (let j = 0; j < 13; j++) {
        const q = course.sample(s + j * 0.94, side * (course.surface('main', s + j * 0.94).half + 0.24));
        add('box', j % 2 ? 0xffc12c : 0x12463c, q.x, 0.265, q.z, 0.31, 0.49, 0.98, q.yaw);
      }
    }
  }

  for (let i = 0; i < 6; i++) {
    const v = course.road(-6 - Math.floor(i / 2) * 4.8, i % 2 ? 1.116 : -1.116);
    block(group(grid, v.x, 0.013, v.z, v.yaw), 0xfff7dd, 0, 0, 0, 1.69, 0.014, 0.104);
  }
  const signs =
    course.index === 0
      ? [
          [108, '怀士堂'],
          [267, '梁銶琚堂'],
          [551, '逸仙路'],
          [672, '马丁堂'],
          [752, '惺亭'],
          [956, '北草坪'],
        ]
      : [
          [108, '怀士堂'],
          [267, '梁銶琚堂'],
          [552, '康乐路'],
          [763, '英东体育馆'],
          [1007, '园东湖'],
          [1210, '岭南路'],
          [1707, '马丁堂'],
          [1844, '惺亭'],
          [2041, '北草坪'],
        ];
  for (const [s, title] of signs) {
    const a = course.sample(s + (s > 1550 ? course.shift : 0), 5.88);
    const sign = group(root, a.x, 0, a.z, a.yaw + Math.PI + 0.43);
    block(sign, 0x314945, 0, 1.19, 0, 0.098, 2.42, 0.095);
    block(sign, 0xf3f1d4, 0, 2.18, 0, 2.14, 0.713, 0.104);
    panel(sign, label(title, '#175a48', '#fffde9'), 0, 2.18, 0.061, 2.045, 0.651);
  }
  const mark = paintArrow('#018c92', '#b6ffec', 3);
  const jumpMark = paintArrow('#ec661a', '#fff7ae', 3);
  for (const b of course.pads) {
    const v = course.surface(b.seg, b.u, b.d),
      raised = b.kind === 'ramp';
    const g = group(root, v.x, 0.012, v.z, v.yaw);
    const slab = group(g, 0, b.height / 2, 0);
    slab.rotation.x = -Math.atan2(b.height, b.length);
    block(slab, 0xffc539, 0, 0.03, 0, b.width, 0.054, b.length);
    const boost = decal(slab, raised ? jumpMark : mark, 0, 0.065, 0, b.width - 0.13, b.length - 0.13, Math.PI);
    if (raised)
      for (const side of [-1, 1]) block(slab, 0xfffbea, (side * b.width) / 4, 0.076, 0, 0.053, 0.012, b.length);
    poles.push(boost);
  }
  finish();
  bakeSolids(root, 72, true);
  root.add(grid);
  const update = (t, countdown) => {
    const k = Math.ceil(countdown);
    lights.forEach((m, i) => m.material.color.set(k <= 0 ? 0x65ffc1 : i < 4 - k ? 0xff4225 : 0x58413c));
    for (const boost of poles) boost.material.color.setScalar(0.79 + Math.sin(t * 6) * 0.2);
  };
  return { root, deck, update, glow, grid };
}

// The emblems and arrows are painted once per sign. The same palette runs
// down the road with distinct single, twin and chevron profiles.
const colors = { road: '#fff9d9', tree: '#e7afff', grass: '#ffdc40', jump: '#72d5ff', bamboo: '#5affcf' };
function signMap(j) {
  const n = j.lanes.length;
  return canvasMap(n * 512, 288, (g, w, h) => {
    g.fillStyle = '#062f35';
    g.fillRect(0, 0, w, h);
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = 5;
    g.strokeStyle = '#fffde3';
    g.beginPath();
    g.roundRect(6, 6, w - 12, h - 12, 22);
    g.stroke();
    j.lanes.forEach(({ arrow, name, symbol }, i) => {
      g.save();
      g.translate(i * 512, 0);
      if (i) {
        g.fillStyle = '#aecdc3';
        g.fillRect(-2, 25, 4, 238);
      }
      const accent = colors[symbol];
      g.strokeStyle = g.fillStyle = accent;
      function stroke(width, ...points) {
        g.lineWidth = width;
        g.beginPath();
        for (const [x, y] of points) g.lineTo(x, y);
        g.stroke();
      }
      g.save();
      g.translate(symbol === 'grass' ? 83 : 178, 77);
      g.rotate(arrow === '↑' ? 0 : arrow === '↗' ? Math.PI / 4 : -Math.PI / 4);
      stroke(24, [0, 42], [0, -42]);
      stroke(24, [-43, 0], [0, -43], [43, 0]);
      g.restore();
      g.translate(331, 76);
      if (symbol === 'road') {
        for (const side of [-1, 1]) stroke(12, [side * 24, -38], [side * 48, 38]);
        stroke(10, [0, -36], [0, -13]);
        stroke(12, [0, 9], [0, 36]);
      } else if (symbol === 'jump') {
        stroke(12, [-60, 23], [-15, -4], [-15, 23], [-60, 23]);
        stroke(10, [-36, -14], [-10, -36], [17, -40], [46, -26]);
        stroke(9, [0, 36], [15, 27], [30, 36], [45, 27], [60, 36]);
      } else if (symbol === 'tree') {
        for (const x of [-28, 28]) {
          stroke(12, [x, 4], [x, 42]);
          g.beginPath();
          g.arc(x, -9, 32, 0, 7);
          g.fill();
        }
      } else if (symbol === 'grass') {
        // Grass distance stays on the board, separate from the countdown.
        g.save();
        g.translate(-144, 0);
        for (const x of [-38, 0, 38]) stroke(13, [0, 22], [x * 0.5, -11], [x, -28]);
        g.textAlign = 'center';
        g.font = 'bold 68px "Microsoft YaHei",sans-serif';
        g.fillText('草地 18 m', 180, 22, 255);
        g.restore();
      } else {
        for (const y of [-34, -6, 22]) stroke(13, [-22, y], [-22, y + 19]);
        for (const [x, y, angle] of [
          [11, -9, -0.65],
          [23, 18, 0.35],
          [-49, 4, 0.9],
        ]) {
          g.beginPath();
          g.ellipse(x, y, 29, 10, angle, 0, 7);
          g.fill();
        }
      }
      g.translate(-331, -76);
      g.font = '900 122px "Microsoft YaHei", "PingFang SC", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#fffef4';
      g.fillText(name, 256, 205, 450);
      g.restore();
    });
  });
}
function signpost(root, course, j) {
  const q = course.sample(j.sign);
  const frame = group(root, q.x, 0, q.z, q.yaw + Math.PI);
  frame.name = 'junction-' + j.id;
  const w = j.id === 'C' ? 8.4 : 7.2,
    h = j.id === 'C' ? 1.75 : 1.62,
    bottom = j.id === 'B' ? 7.15 : 6.5;
  for (const side of [-1, 1]) {
    const x = 4.52 * side;
    block(frame, 0x12423e, x, bottom / 2, 0, 0.16, bottom, 0.16).userData.live = true;
    block(frame, 0xf9ce59, x, 0.68, 0, 0.24, 1.36, 0.24).userData.live = true;
    block(frame, 0xfff1c1, x, 1.5, 0, 0.2, 0.22, 0.2).userData.live = true;
  }
  block(frame, 0x12423e, 0, bottom + 0.12, 0, 9.22, 0.24, 0.25).userData.live = true;
  const face = group(frame, 0, bottom + h / 2, 0.22, j.id === 'A' ? -0.09 : 0);
  block(face, 0x075348, 0, 0, 0, w + 0.08, h, 0.16).userData.live = true;
  panel(face, signMap(j), 0, 0, 0.09, w, h);
}

function markings(root, c, j) {
  const pos = [],
    rgb = [],
    idx = [];
  function quad(a, b, x1, x2, y1, y2, lift, color) {
    const i = pos.length / 3;
    for (const [q, side] of [
      [a, x1],
      [a, x2],
      [b, y1],
      [b, y2],
    ]) {
      const d = Math.max(-q.left + 0.01, Math.min(q.right - 0.01, q.d + side));
      pos.push(q.x - q.tz * d, q.height + lift, q.z + q.tx * d);
      rgb.push(color.r, color.g, color.b);
    }
    idx.push(i, i + 1, i + 3, i, i + 3, i + 2);
  }
  const ink = new T.Color('#073943');
  for (const l of j.lanes) {
    const color = new T.Color(colors[l.symbol]);
    let a;
    for (let u = j.paint; u <= l.gate + 8; u += 0.5) {
      const { seg, s, d } = guidePoint(c, j, l, u);
      const b = { ...c.surface(seg, s), d };
      if (a && !c.splits.some((v) => u >= v && u - 0.5 <= v)) {
        const phase = (u - j.paint) % 6;
        const twin = l.id === 'bamboo' || l.id === 'A';
        const width = twin ? 0.156 : 0.09;
        quad(a, b, -width - 0.055, width + 0.055, -width - 0.055, width + 0.055, 0.029, ink);
        if (twin)
          for (const sign of [-1, 1])
            quad(a, b, 0.04 * sign, width * sign, 0.04 * sign, width * sign, 0.036, color);
        else quad(a, b, -width, width, -width, width, 0.036, color);
        // Point in the direction of travel, including the timber approach.
        if (phase === 3 || (phase === 4 && (l.id === 'lake' || l.id === 'B')))
          for (const sign of [-1, 1]) {
            quad(a, b, 0.2 * sign, 0.5 * sign, -0.05 * sign, 0.16 * sign, 0.043, ink);
            quad(a, b, 0.27 * sign, 0.43 * sign, 0, 0.11 * sign, 0.049, color);
          }
      }
      a = b;
    }
  }
  const geo = triangles(pos, idx);
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  mesh(root, geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
}
