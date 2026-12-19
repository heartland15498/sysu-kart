import * as T from 'three';
import { group, block, egg, pipe, mesh, paint, bakeSolids } from './primitives.js';

const warm = 0x48202a;
const black = 0x241d2a;
const gold = 0xffb62e;
function ear(parent, d, side) {
  const root = group(parent, 0.348 * side, 0.276, 0.015, side * 0.11);
  root.rotation.z = -side * 0.21;
  function tip(size, tone, z, depth) {
    const shape = new T.Shape();
    shape.moveTo(-0.215, 0);
    shape.quadraticCurveTo(-0.22, 0.18, -0.025, 0.425);
    shape.quadraticCurveTo(0.035, 0.496, 0.087, 0.4);
    shape.quadraticCurveTo(0.226, 0.11, 0.195, 0.0);
    shape.quadraticCurveTo(0, -0.093, -0.215, 0);
    const o = mesh(
      root,
      new T.ExtrudeGeometry(shape, {
        depth,
        steps: 1,
        curveSegments: 10,
        bevelSize: 0.029,
        bevelThickness: 0.031,
        bevelSegments: 3,
      }),
      tone,
      0,
      0,
      z
    );
    o.scale.set(size, size, 1);
  }
  tip(1, d.fur, -0.13, 0.204);
  tip(0.692, 0xf08278, 0.095, 0.018);
  egg(root, d.bib, 0, 0.06, 0.152, 0.136, 0.063, 0.036);
}

function goggles(parent, d) {
  const rig = group(parent, 0, 0.337, 0.33);
  rig.rotation.x = -0.59;
  const leather = 0x4c2c22,
    bronze = 0xcd7326;
  const glass = paint(d.id === 'tux' ? 0xf38e28 : 0x126075, 68, { specular: 0x8e8669 });
  for (const side of [-1, 1]) {
    const g = group(rig, side * 0.202, 0, 0, side * 0.22);
    egg(g, leather, 0, 0, 0, 0.208, 0.168, 0.094);
    const rim = mesh(g, new T.TorusGeometry(0.152, 0.03, 9, 32), paint(gold, 68), 0, 0, 0.058);
    rim.scale.set(1.07, 0.87, 1);
    egg(g, glass, 0, 0, 0.05, 0.157, 0.124, 0.073);
    egg(g, 0x77d8ed, 0.033, 0.032, 0.115, 0.082, 0.02, 0.01).rotation.z = -0.48;
    egg(g, 0xfffaff, 0.071, 0.003, 0.118, 0.04, 0.013, 0.01).rotation.z = -0.48;
    block(g, bronze, 0.206 * side, -0.004, -0.04, 0.064, 0.115, 0.08, 0.01);
    pipe(
      parent,
      leather,
      [
        [0.39 * side, 0.305, 0.285],
        [0.561 * side, 0.205, 0.067],
        [0.515 * side, 0.15, -0.22],
        [0.315 * side, 0.16, -0.401],
      ],
      0.059,
      10
    );
    block(parent, gold, 0.555 * side, 0.193, -0.053, 0.073, 0.126, 0.105, 0.018);
  }
  block(rig, gold, 0, 0, 0.049, 0.12, 0.063, 0.064, 0.018);
  pipe(
    parent,
    leather,
    [
      [0.366, 0.162, -0.369],
      [0, 0.153, -0.475],
      [-0.366, 0.162, -0.369],
    ],
    0.06
  );
}

function face(head, def, detailed) {
  const isTux = def.id === 'tux';
  const eyes = [];
  const fixed = group(head);
  egg(fixed, def.fur, 0, 0, 0, 0.586, 0.501, 0.489, detailed ? 36 : 16);
  // Cream muzzle and the two cheek tufts are volumes, not a face pasted onto a plane.
  egg(fixed, def.bib, 0, -0.209, 0.313, 0.386, 0.241, 0.186, 25);
  if (isTux) egg(fixed, def.bib, 0, -0.056, 0.411, 0.123, 0.217, 0.098);
  for (const side of [-1, 1]) {
    ear(fixed, def, side);
    egg(fixed, def.fur, side * 0.38, -0.129, 0.086, 0.235, 0.21, 0.296);
    egg(fixed, def.bib, side * 0.1, -0.159, 0.432, 0.166, 0.109, 0.081, 22);
    if (detailed) {
      egg(fixed, 0xff9081, side * 0.355, -0.135, 0.373, 0.079, 0.043, 0.017).rotation.y = side * 0.57;
      for (let j = 0; j < 2; j++) {
        pipe(
          fixed,
          isTux ? 0xd7c6b5 : 0x733925,
          [
            [side * 0.33, -0.194 - j * 0.045, 0.366],
            [side * 0.512, -0.176 - j * 0.066, 0.337],
            [side * (0.674 - j * 0.032), -0.16 - j * 0.108, 0.278],
          ],
          0.0085,
          6
        );
      }
      for (let j = 0; j < 2; j++) {
        const y = 0.038 - j * 0.092;
        const stripe = egg(fixed, def.stripe, side * 0.506, y, 0.231, 0.117, 0.026, 0.034, 12);
        stripe.rotation.y = side * 0.84;
      }
    }
    const eye = group(head, side * 0.227, -0.001, 0.442, side * 0.3);
    eyes.push(eye);
    egg(eye, isTux ? 0xffcc54 : 0x53271d, 0, -0.003, 0.002, 0.098, 0.129, 0.035);
    egg(eye, paint(0x211927, 60), 0, 0.008, 0.012, 0.086, 0.113, 0.044);
    egg(eye, 0xffffff, 0.026, 0.061, 0.053, 0.036, 0.036, 0.012, 12);
    egg(eye, 0xfff3c0, -0.032, -0.032, 0.057, 0.016, 0.016, 0.009, 10);
    if (detailed) {
      pipe(
        fixed,
        isTux ? 0xdfab83 : 0x77381e,
        [
          [side * 0.136, 0.141, 0.465],
          [side * 0.206, 0.17, 0.43],
          [side * 0.259, 0.161, 0.405],
        ],
        0.016,
        6
      );
    }
  }
  egg(fixed, warm, 0, -0.128, 0.522, 0.055, 0.037, 0.031);
  egg(fixed, 0xffb0a1, 0.009, -0.119, 0.548, 0.021, 0.009, 0.006, 10);
  egg(fixed, warm, 0, -0.24, 0.496, 0.079, 0.069, 0.017);
  egg(fixed, 0xf3757c, 0.005, -0.266, 0.51, 0.05, 0.028, 0.008);
  for (const e of [-1, 1]) {
    pipe(
      fixed,
      warm,
      [
        [0, -0.141, 0.527],
        [e * 0.012, -0.188, 0.526],
        [e * 0.071, -0.208, 0.516],
        [e * 0.123, -0.18, 0.512],
      ],
      0.012,
      8
    );
    for (let j = 0; j < 3; j++) {
      const a = e * (0.21 + 0.32 * j);
      const stripe = egg(
        fixed,
        def.stripe,
        Math.sin(a) * 0.576,
        0.006,
        -Math.cos(a) * 0.475,
        0.042,
        0.114 - j * 0.015,
        0.019,
        11
      );
      stripe.rotation.y = -a;
    }
  }
  if (detailed) goggles(fixed, def);
  else {
    for (const s of [-1, 1]) egg(fixed, 0x165469, s * 0.18, 0.342, 0.327, 0.198, 0.116, 0.09);
  }
  bakeSolids(fixed, 0, false);
  for (const eye of eyes) bakeSolids(eye, 0, false);
  return eyes;
}

export function catDriver(parent, def, detailed = true) {
  const body = group(parent, 0, 0.91, -0.175);
  const jacket = group(body);
  const head = group(body, 0, 0.604, 0.03);
  const eyes = face(head, def, detailed);
  egg(jacket, def.paint, 0, 0.027, 0, 0.373, 0.44, 0.342);
  egg(jacket, def.bib, 0, 0.063, 0.149, 0.298, 0.325, 0.228);
  const scarf = group(jacket, 0, 0.222, 0);
  const ring = mesh(scarf, new T.TorusGeometry(0.312, 0.087, 9, 32), def.scarf);
  ring.rotation.x = Math.PI / 2;
  egg(scarf, def.scarf, 0.196, 0.023, -0.238, 0.118, 0.112, 0.104);
  const band = group(body, 0.196, 0.214, -0.247);
  pipe(
    band,
    def.scarf,
    [
      [0, 0, 0],
      [0.134, -0.069, -0.163],
      [0.205, -0.095, -0.432],
      [0.295, -0.08, -0.651],
    ],
    0.065,
    10
  );
  pipe(
    band,
    def.scarf,
    [
      [0, 0, 0],
      [0.09, -0.12, -0.136],
      [0.115, -0.155, -0.35],
      [0.105, -0.18, -0.466],
    ],
    0.053,
    9
  );
  const paws = [];
  for (const side of [-1, 1]) {
    const arm = group(body, side * 0.269, 0.131, 0.023);
    paws.push(arm);
    pipe(
      arm,
      def.paint,
      [
        [0, 0, 0],
        [0.076 * side, -0.137, 0.182],
        [-0.033 * side, -0.125, 0.396],
      ],
      0.103,
      9
    );
    egg(arm, def.bib, -side * 0.039, -0.105, 0.405, 0.106, 0.106, 0.108);
    for (let j = 0; j < 2; j++)
      egg(arm, def.fur, side * (-0.045 + j * 0.047), -0.063, 0.478, 0.029, 0.044, 0.037, 10);
  }
  bakeSolids(jacket, 0, false);
  const tail = group(parent, -0.31, 0.66, -0.44);
  const path = new T.CatmullRomCurve3(
    [
      [0, 0, 0],
      [-0.19, 0.02, -0.13],
      [-0.296, 0.345, -0.318],
      [-0.351, 0.57, -0.416],
      [-0.187, 0.65, -0.474],
    ].map((a) => new T.Vector3(...a))
  );
  mesh(tail, new T.TubeGeometry(path, 22, 0.081, 8, false), def.fur);
  for (let j = 0; j < 4; j++) {
    const pos = path.getPointAt(0.3 + j * 0.18);
    egg(tail, def.stripe, pos.x, pos.y, pos.z, 0.087, 0.084, 0.093, 12);
  }
  const tip = path.getPointAt(1);
  egg(tail, def.bib, tip.x, tip.y, tip.z, 0.102, 0.1, 0.101, 14);
  bakeSolids(tail, 0, false);
  function update(time, turn, boost, idle, victory) {
    const cycle = time % 4.7;
    const blink = Math.max(0.073, Math.min(1, Math.abs(cycle - 3.71) * 12.5));
    for (const eye of eyes) eye.scale.y = blink;
    head.rotation.y = idle ? Math.sin(time * 1.21) * 0.12 + 0.28 : -turn * 0.23;
    head.rotation.z = Math.sin(time * 2) * (idle ? 0.056 : 0.012) + turn * 0.092;
    head.rotation.x = (idle ? -0.09 : 0.025) + Math.sin(2.7 * time) * 0.021;
    body.position.y =
      0.91 + Math.sin(time * (idle ? 2.56 : 18)) * 0.01 + (victory ? 0.07 * Math.abs(Math.sin(time * 5)) : 0);
    body.rotation.z = turn * 0.105;
    body.rotation.x = boost ? 0.16 : 0;
    band.rotation.y = Math.sin(time * 5) * 0.21 + turn * 0.35;
    band.rotation.x = (boost ? 0.28 : 0.04) + Math.sin(time * 10) * 0.052;
    tail.rotation.z = -Math.sin(time * 2.61) * 0.24;
    tail.rotation.x = 0.109 * Math.sin(time * 3.1);
  }
  function trick(level, phase) {
    const wave = Math.sin(phase * Math.PI);
    for (const [i, arm] of paws.entries()) {
      const lift = level && (i === 1 || def.id === 'cream' || level >= 2) ? wave : 0;
      arm.rotation.x = -2.3 * lift;
      arm.rotation.z = (i ? 1 : -1) * lift * (0.58 + 0.24 * Math.cos(phase * 18));
    }
    if (level) tail.rotation.z += wave * Math.sin(phase * 18);
  }
  return { update, body, head, trick };
}
