import { drains, gantryFrame, headerMap } from './roadside.js';
import { forkMarkings, routeColors } from './road-paint.js';
import { branchEdges, cornerEdges, closedTurnoff } from './kerbs.js';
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
import { sideSurface, bridgeGlass, pontoons, boostMap, padMesh, timberDeck } from './deck.js';
import { pavingMaterial } from './surfaces.js';

function roadDeck(parent, course, station) {
  const materials = {};
  const sections =
    course.index === 0
      ? [[0, course.length, 'stone']]
      : [
          [0, station(581), 'stone'],
          [station(581), station(1124), 'concrete'],
          [station(1124), station(1288), 'asphalt'],
          [station(1288), course.length, 'stone'],
        ];

  for (const [begin, end, type] of sections) {
    materials[type] ??= pavingMaterial(type);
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
        const bend = course.curve(s, 6);
        for (let j = 0; j <= divisions; j++) {
          const u = j / divisions,
            d = (u * 2 - 1) * (half + 0.13);
          pos.push(x - tz * d, 0, z + tx * d);
          uv.push(u, cycles * f);
          const edge = Math.abs(d) / half;
          const line = Math.abs(d - Math.max(-1.42, Math.min(1.42, bend * 24)));
          const wear = Math.min(1, Math.abs(bend) * 30) * Math.exp(-((line - 0.62) ** 2) * 2.3);
          const shade = 1 - 0.105 * edge ** 6 - 0.092 * wear + 0.021 * Math.sin(s * 0.41 + d);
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
function bendChevron() {
  return canvasMap(256, 256, (g, w, h) => {
    g.fillStyle = '#183b37';
    g.fillRect(0, 0, w, h);
    g.beginPath();
    g.roundRect(5, 5, w - 10, h - 10, 9);
    g.lineWidth = 7;
    g.strokeStyle = '#f3c76b';
    g.stroke();
    g.beginPath();
    for (const [x, y] of [
      [31, 110],
      [128, 28],
      [225, 110],
      [225, 202],
      [128, 123],
      [31, 202],
    ])
      g.lineTo(x, y);
    g.closePath();
    g.fillStyle = '#ffe294';
    g.fill();
    for (const y of [25, 230]) {
      g.beginPath();
      g.arc(128, y, 4, 0, Math.PI * 2);
      g.fillStyle = '#afb8a9';
      g.fill();
    }
  });
}

function facing(q, from) {
  return Math.atan2(from.x - q.x, from.z - q.z);
}

function gate(parent, course) {
  const first = course.sample(0);
  const p = group(parent, first.x, 0, first.z, first.yaw);
  p.scale.set(0.72, 0.92, 0.74);
  gantryFrame(p);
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
  const header = headerMap();
  for (const e of [-1, 1]) {
    const a = e > 0 ? 0 : Math.PI;
    panel(p, header, 0, 6.2, e * 0.41, 9.01, 1.65, a);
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
  const station = course.station;
  roadDeck(deck, course, station);
  drains(deck, course);
  const lights = gate(root, course);
  const glow = course.index ? bridgeGlass() : null;
  let upperFrame;
  const glassTrim = course.index
    ? new T.MeshBasicMaterial({
        color: 0x8cffe7,
        transparent: true,
        opacity: 0.61,
        side: T.DoubleSide,
        depthWrite: false,
      })
    : null;
  // The last metres of the optical bridge overlap the asphalt in plan.
  // Reveal the underlying road for riders on the bank or lower deck, while
  // keeping a continuous ramp under the wheels of riders already upstairs.
  const onGlass = { value: 0 };
  if (glow)
    for (const surface of [glow, glassTrim]) {
      surface.onBeforeCompile = (shader) => {
        shader.uniforms.onGlass = onGlass;
        shader.vertexShader =
          'varying float bridgeHeight;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        bridgeHeight=position.y;
      `
          );
        shader.fragmentShader =
          'uniform float onGlass; varying float bridgeHeight;\n' +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
        float bankFade=smoothstep(.87,1.39,bridgeHeight);
        float exitFade=smoothstep(.04,.24,bridgeHeight);
        diffuseColor.a*=mix(bankFade,exitFade,onGlass);
        #include <opaque_fragment>
      `
          );
      };
    }
  const grid = new T.Group();
  function ribbon(id, from, to, color, side = 0, width = 0, lift = 0.024) {
    const pos = [],
      idx = [],
      uv = [],
      n = Math.ceil((to - from) * 2);
    for (let i = 0; i <= n; i++) {
      const u = from + ((to - from) * i) / n,
        q = course.surface(id, u);
      const half = width || q.half;
      for (const sign of [-1, 1]) {
        const d = width ? side + sign * half : sign < 0 ? -q.left : q.right;
        pos.push(q.x - q.tz * d, q.height + lift, q.z + q.tx * d);
        uv.push(d, u);
      }
      if (i) {
        const k = i * 2;
        idx.push(k - 2, k - 1, k + 1, k - 2, k + 1, k);
      }
    }
    const mat = color.isMaterial ? color : new T.MeshLambertMaterial({ color, side: T.DoubleSide });
    const strip = mesh(deck, triangles(pos, idx, uv), mat);
    strip.receiveShadow = true;
    if (mat === glow || mat === glassTrim) strip.userData.cameraPass = true;
  }
  for (const f of course.forks) {
    const id = f.id;
    if (id === 'lake') {
      timberDeck(deck, course, 'lake');
      timberDeck(deck, course, 'lower');
      upperFrame = pontoons(root, course);
      ribbon('lake', course.lip + 37, f.length, glow, 0, 0, 0.05);
      // The leading and trailing seams bracket the safe landing area.
      for (const at of [course.lip + 37, course.lip + 45])
        ribbon('lake', at, at + 0.064, glassTrim, 0, 0, 0.063);
      for (const side of [-1, 1]) {
        ribbon('lake', course.lip + 37, f.length, glassTrim, side * 2.66, 0.047, 0.069);
        for (let i = 0; i < course.anchor - course.lip; i += 1.5) {
          const a = course.surface('lower', course.lip + i, side * 4.25);
          add('box', i % 3 ? 0xcf7336 : 0xd8d1b8, a.x, -0.018, a.z, 1.48, 0.29, 1.41, a.yaw);
        }
        const v = course.surface(id, course.lip, side * 2.65);
        add('box', 0xffefbe, v.x, 2.076, v.z, 0.06, 1.26, 0.06, v.yaw);
        add('box', 0xdf563d, v.x, 2.532, v.z, 0.082, 0.35, 0.7, v.yaw);
      }
    } else {
      if (id === 'B') ribbon(id, 0, 18, sideSurface('grass'));
      ribbon(id, id === 'B' ? 18 : 0, f.length, sideSurface(id));
    }
    branchEdges(root, course, f);
  }
  for (const j of course.junctions) signpost(root, course, j);
  forkMarkings(root, course);
  // Low timing sensors flank each split in place of a painted finish line.
  for (const s of course.splits)
    for (const side of [-1, 1]) {
      const v = course.surface('main', s, side * (course.surface('main', s).half - 0.19));
      add('box', 0x43554e, v.x, 0.013, v.z, 0.202, 0.024, 0.43, v.yaw);
      add('box', 0xf9d779, v.x, 0.028, v.z, 0.122, 0.009, 0.278, v.yaw);
    }

  const arrow = new T.MeshBasicMaterial({ map: bendChevron() });
  cornerEdges(root, course, (a, side, u) => {
    const post = group(root, a.x, 0, a.z, facing(a, course.sample(u - 13)));
    block(post, 0x273b39, 0, 0.42, 0, 0.058, 0.9, 0.058);
    block(post, 0x64716c, 0, 0.004, 0, 0.24, 0.19, 0.24);
    block(post, 0xe7d293, 0, 0.31, 0, 0.063, 0.066, 0.065);
    block(post, 0x61736b, 0, 0.9, 0, 0.75, 0.75, 0.059);
    panel(post, arrow, 0, 0.9, 0.033, 0.733, 0.733).rotation.z = (side * Math.PI) / 2;
  });
  if (course.index) {
    closedTurnoff(root, course, station(1386), add);
    closedTurnoff(root, course, station(2047), add);
  }

  for (let i = 0; i < 6; i++) {
    const v = course.road(-6 - Math.floor(i / 2) * 4.8, i % 2 ? 1.116 : -1.116);
    const slot = group(grid, v.x, 0.013, v.z, v.yaw);
    block(slot, 0xf5efd9, 0, 0, 0.49, 0.95, 0.01, 0.054);
    for (const e of [-1, 1]) {
      block(slot, 0xf5efd9, e * 0.45, 0, 0.34, 0.05, 0.01, 0.31);
      block(slot, 0xf5efd9, e * 0.45, 0, -0.4, 0.05, 0.01, 0.19);
    }
  }
  const signs =
    course.index === 0
      ? [
          [108, '怀士堂'],
          [247, '永芳堂'],
          [551, '逸仙路'],
          [672, '马丁堂'],
          [752, '惺亭'],
          [956, '岭南喷泉'],
        ]
      : [
          [108, '怀士堂'],
          [247, '永芳堂'],
          [552, '康乐路'],
          [763, '英东体育馆'],
          [1007, '园东湖'],
          [1210, '岭南路'],
          [1707, '马丁堂'],
          [1844, '惺亭'],
          [2045.04, '岭南喷泉'],
        ];
  for (const [s, title] of signs) {
    const u = station(s + (s > 1550 ? course.shift : 0));
    const a = course.sample(u, 5.88);
    // Face riders on the approach. The Lingnan Road board at the lake
    // exit serves both the asphalt lane and the two merging decks.
    const approach = course.sample(u - 12);
    if (course.index && s === 1210) {
      const lower = course.segments.lower;
      const q = lower.at(lower.length - 9, 0);
      approach.x = (approach.x + q.x) / 2;
      approach.z = (approach.z + q.z) / 2;
    }
    const sign = group(root, a.x, 0, a.z, facing(a, approach));
    block(sign, 0x314945, 0, 1.19, 0, 0.098, 2.42, 0.095);
    block(sign, 0x817c70, 0, 0.04, 0, 0.28, 0.29, 0.28);
    block(sign, 0xcab379, 0, 1.67, 0, 0.11, 0.1, 0.11);
    block(sign, 0x233d38, 0, 2.18, -0.082, 2.215, 0.799, 0.112);
    block(sign, 0xf3f1d4, 0, 2.18, 0, 2.14, 0.713, 0.104);
    panel(sign, label(title, '#175a48', '#fffde9'), 0, 2.18, 0.061, 2.045, 0.651);
  }
  const plates = [];
  const mark = boostMap(false),
    jumpMark = boostMap(true);
  for (const b of course.pads) {
    plates.push(padMesh(root, course, b, b.kind === 'ramp' ? jumpMark : mark));
  }
  finish();
  bakeSolids(root, 72, true);
  bakeSolids(grid, 0, false);
  root.add(grid);
  if (upperFrame) {
    bakeSolids(upperFrame, 0, false);
    upperFrame.traverse((node) => {
      if (node.isMesh) node.userData.cameraPass = true;
    });
    root.add(upperFrame);
  }
  const update = (t, countdown) => {
    const k = Math.ceil(countdown);
    lights.forEach((m, i) => m.material.color.set(k <= 0 ? 0x65ffc1 : i < 4 - k ? 0xff4225 : 0x58413c));
    for (const boost of plates) boost.material.color.setScalar(0.97 + Math.sin(t * 4) * 0.052);
  };
  function showUpper(amount, riding) {
    if (!upperFrame) return;
    onGlass.value = riding ? 1 : 0;
    upperFrame.visible = amount > 0.5;
    glassTrim.opacity = 0.04 + amount * 0.57;
    glow.opacity = 0.052 + amount * 0.668;
  }
  return { root, deck, update, grid, showUpper };
}

// Accent colours match the short stencils on the approach.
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
      const accent = routeColors[symbol];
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
