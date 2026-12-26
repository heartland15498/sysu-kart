import * as T from 'three';
import {
  group,
  block,
  egg,
  drum,
  mesh,
  beam,
  pipe,
  paint,
  bakeSolids,
  panel,
  canvasMap,
  decal,
  TAU,
} from './primitives.js';
import { kartShadow } from './surfaces.js';
import { catDriver } from './cats.js';
import { kartSize } from '../config.js';

const rubber = 0x20212c,
  shadow = 0x171722,
  chrome = 0xbad4d7,
  gold = 0xffbd28;
const white = 0xfff4d5,
  ink = 0x0d3939;
function wheel(parent, x, z, detail, rimColor) {
  const mount = group(parent, x, 0.335, z);
  const spin = group(mount);
  const side = Math.sign(x);
  const ring = (tone, r, w, offset) => {
    const cyl = drum(spin, tone, offset * side, 0, 0, r, w, detail ? 32 : 16);
    cyl.rotation.z = Math.PI / 2;
    return cyl;
  };
  ring(rubber, kartSize.tireRadius, 0.33, 0);
  ring(0x383844, 0.301, 0.363, 0);
  ring(shadow, 0.256, 0.029, 0.176);
  ring(gold, 0.218, 0.029, 0.187);
  ring(0x24293a, 0.181, 0.029, 0.198);
  if (detail) {
    for (let j = 0; j < 6; j++) {
      const a = (j * TAU) / 6;
      block(
        spin,
        chrome,
        side * 0.216,
        Math.sin(a) * 0.109,
        Math.cos(a) * 0.109,
        0.031,
        0.041,
        0.144
      ).rotation.x = -a;
    }
    for (let j = 0; j < 16; j++) {
      const t = (j * TAU) / 16;
      block(spin, 0x333343, 0, Math.sin(t) * 0.32, Math.cos(t) * 0.32, 0.3, 0.063, 0.012).rotation.x = -t;
    }
    for (const e of [-1, 1]) {
      const tire = mesh(spin, new T.TorusGeometry(0.277, 0.047, 9, 32), rubber, e * 0.133, 0, 0);
      tire.rotation.y = Math.PI / 2;
    }
  }
  ring(rimColor, 0.09, 0.04, 0.219);
  ring(white, 0.045, 0.052, 0.229);
  bakeSolids(spin, 0, false);
  return { mount, spin, front: z > 0 };
}

function plate(parent, digits, x, y, z, w, h, angle, bend) {
  const sign = canvasMap(256, 192, (ctx, width, height) => {
    ctx.fillStyle = '#fff4ce';
    ctx.beginPath();
    ctx.roundRect(4, 4, width - 8, height - 8, 47);
    ctx.fill();
    ctx.fillStyle = '#12453b';
    ctx.font = 'italic 1000 162px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(digits, 123, 106, 208);
  });
  const o = panel(parent, sign, x, y, z, w, h, angle);
  o.rotation.set(bend, angle, 0, 'YXZ');
}

export function kart(parent, def, number, detailed = true) {
  const root = group(parent),
    suspension = group(root),
    chassis = group(suspension),
    fixed = group(chassis);
  const body = paint(def.paint, 48),
    enamel = paint(white, 32),
    trim = paint(gold, 44);
  const numbers = String(number).padStart(2, '0');
  const wheels = [],
    jets = [];
  const contact = decal(root, kartShadow(), 0, 0.088, 0, 2.96, 3.49);
  contact.name = '车底投影';
  contact.material.depthWrite = false;
  contact.material.alphaTest = 0.003;
  block(fixed, shadow, 0, 0.241, 0, 1.38, 0.196, 2.06, 0.074);
  block(fixed, body, 0, 0.42, 0.051, 1.31, 0.341, 1.95, 0.131);
  block(fixed, rubber, 0, 0.647, -0.329, 0.85, 0.51, 0.637, 0.18);
  block(fixed, 0x28363d, 0, 0.771, -0.518, 0.785, 0.73, 0.17, 0.08).rotation.x = -0.147;
  block(fixed, body, 0, 0.59, 0.689, 0.95, 0.434, 0.843, 0.193).rotation.x = 0.195;
  block(fixed, trim, 0, 0.809, 0.69, 0.22, 0.021, 0.547, 0.009).rotation.x = 0.195;
  for (const side of [-1, 1]) {
    for (const z of [0.675, -0.662]) wheels.push(wheel(suspension, side * 0.806, z, detailed, def.paint));
    block(fixed, enamel, 0.164 * side, 0.812, 0.689, 0.048, 0.022, 0.57, 0.009).rotation.x = 0.195;
    block(fixed, body, 0.669 * side, 0.488, -0.047, 0.324, 0.488, 0.921, 0.122);
    block(fixed, trim, 0.829 * side, 0.456, 0, 0.027, 0.083, 0.746, 0.013);
    block(fixed, enamel, 0.833 * side, 0.528, 0.045, 0.027, 0.04, 0.649, 0.011);
    pipe(
      fixed,
      chrome,
      [
        [0.654 * side, 0.327, 1.077],
        [0.963 * side, 0.334, 1.089],
        [1.014 * side, 0.301, 0.86],
      ],
      0.052
    );
    pipe(
      fixed,
      chrome,
      [
        [0.526 * side, 0.329, -1.018],
        [0.894 * side, 0.328, -1.09],
        [0.997 * side, 0.314, -0.934],
      ],
      0.047
    );
    pipe(
      fixed,
      gold,
      [
        [0.428 * side, 0.687, -0.524],
        [0.448 * side, 0.962, -0.688],
        [0.409 * side, 1.123, -0.674],
        [0.308 * side, 1.193, -0.663],
        [0, 1.193, -0.663],
      ],
      0.041
    );
    const lamp = group(fixed, 0.351 * side, 0.578, 1.028, side * 0.253);
    lamp.rotation.x = -0.15;
    for (const [tone, r, pos] of [
      [shadow, 0.127, 0],
      [gold, 0.111, 0.033],
      [0xfff8ca, 0.092, 0.073],
    ]) {
      drum(lamp, tone, 0, 0, pos, r, 0.064).rotation.x = Math.PI / 2;
    }
    block(fixed, rubber, 0.487 * side, 0.675, -0.78, 0.226, 0.254, 0.497, 0.076);
    for (let j = 0; j < 3; j++)
      block(fixed, chrome, side * 0.48, 0.811, -0.603 - j * 0.106, 0.202, 0.054, 0.044);
    const exhaust = group(fixed, 0.416 * side, 0.481, -1.062);
    for (const [tone, r, q] of [
      [shadow, 0.144, 0],
      [chrome, 0.125, -0.066],
      [0x0e1f2d, 0.085, -0.079],
    ]) {
      drum(exhaust, tone, 0, 0, q, r, 0.075).rotation.x = Math.PI / 2;
    }
    const jet = group(chassis, 0.416 * side, 0.48, -1.189);
    for (const [color, r, h] of [
      [0x29a6ff, 0.139, 0.83],
      [0x95faff, 0.091, 0.614],
    ]) {
      const plume = mesh(
        jet,
        new T.ConeGeometry(r, h, 9),
        new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.81 }),
        0,
        0,
        -h / 2
      );
      plume.rotation.x = -Math.PI / 2;
    }
    jets.push(jet);
    block(fixed, 0xa72629, side * 0.57, 0.74, -0.949, 0.215, 0.126, 0.18, 0.043);
    block(fixed, 0xff432d, side * 0.57, 0.75, -1.044, 0.142, 0.075, 0.021, 0.007);
  }
  for (const side of [-1, 1]) {
    block(fixed, shadow, 0, 0.303, side * 1.077, 1.54, 0.25, 0.204, 0.081);
    block(fixed, body, 0, 0.367, side * 1.111, 1.56, 0.198, 0.183, 0.062);
    block(fixed, trim, 0, 0.356, side * 1.205, 1.423, 0.047, 0.017, 0.008);
    block(fixed, body, side * 0.503, 0.814, -0.842, 0.095, 0.376, 0.109, 0.021);
  }
  block(fixed, body, 0, 0.944, -0.899, 1.32, 0.098, 0.397, 0.047);
  block(fixed, gold, 0, 0.946, -1.101, 1.278, 0.05, 0.018);
  block(fixed, 0x1d3436, 0, 0.66, -0.907, 0.576, 0.421, 0.245, 0.084);
  plate(fixed, numbers, 0, 0.582, 1.131, 0.454, 0.319, 0, -0.16);
  plate(fixed, numbers, 0, 0.657, -1.047, 0.42, 0.269, Math.PI, 0);
  beam(fixed, shadow, [0, 0.69, 0.511], [0, 0.921, 0.273], 0.043);
  const steer = group(fixed, 0, 0.942, 0.271);
  steer.rotation.x = 0.62;
  mesh(steer, new T.TorusGeometry(0.237, 0.036, 9, 24), rubber);
  block(steer, chrome, 0, 0, 0, 0.456, 0.039, 0.043);
  egg(steer, trim, 0, 0, 0, 0.074, 0.073, 0.052);
  bakeSolids(fixed, 0, false);
  const driver = catDriver(chassis, def, detailed);
  const bubble = mesh(
    chassis,
    new T.IcosahedronGeometry(1.46, 2),
    new T.MeshBasicMaterial({
      color: 0x73f8ff,
      transparent: true,
      opacity: 0.19,
      wireframe: true,
      depthWrite: false,
    }),
    0,
    0.946,
    0
  );
  bubble.visible = false;
  const ring = mesh(
    root,
    new T.RingGeometry(0.87, 1, 44),
    new T.MeshBasicMaterial({
      color: 0xffce3e,
      transparent: true,
      opacity: 0.5,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    0,
    0.11,
    0
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  function update(k, time, idle = false, victory = false) {
    const turn = k.finalSteer || k.turn || 0,
      v = k.speed || 0;
    chassis.rotation.z = turn * 0.043 + Math.sin(time * 15.1) * 0.005 * (v / 30);
    const rebound = k.landing ? -Math.sin((k.landing / 0.23) * 2 * Math.PI) * k.landing * 0.34 : 0;
    suspension.position.y = 0;
    const lift = k.clearance || 0;
    const pitch = k.pitch || 0;
    suspension.rotation.x = pitch;
    contact.visible = !k.rescue && !k.ghost;
    contact.position.y = 0.088 - lift / root.scale.y;
    contact.rotation.x = -Math.PI / 2 + pitch;
    contact.scale.setScalar(1 + Math.min(0.34, lift * 0.13));
    contact.material.opacity = 1 / (1 + lift * 1.2);
    chassis.position.y = Math.sin(time * 22) * (idle ? 0.003 : 0.003 + (0.012 * v) / 32) + rebound;
    chassis.rotation.x = k.energy?.left > 0 ? -0.053 : 0;
    driver.update(time, turn, k.energy?.left > 0, idle, victory);
    wheels.forEach((w) => {
      w.spin.rotation.x = k.wheel || 0;
      w.mount.rotation.y = w.front ? -turn * 0.316 : 0;
    });
    bubble.visible = k.shield > 0;
    bubble.rotation.y = time * 0.65;
    ring.visible = k.wave > 0;
    if (ring.visible) {
      // The bell covers 12 world metres regardless of the vehicle size.
      ring.scale.setScalar((0.72 + (1 - (k.wave * 81) / 55) * 11.28) / root.scale.x);
      ring.material.opacity = k.wave;
    }
    for (const jet of jets) {
      jet.visible = k.energy?.left > 0;
      const e = k.energy,
        l = k.driftColor || 0;
      jet.scale.z =
        (0.75 + Math.sin(time * 47) * 0.2) *
        (e?.combo ? [1, 1.45, 1.85, 2.1][e.level] : e?.level === 3 ? 1.55 : [1, 1.1, 1.3, 1.55][l]);
    }
  }
  const bus = group(root),
    splash = group(root),
    leaves = group(root);
  block(bus, 0xffbd24, 0, 0.85, 0, 2.12, 1.12, 2.98, 0.16);
  block(bus, 0x076354, 0, 1.66, 0, 2.08, 0.81, 2.89, 0.1);
  block(bus, 0xfffae1, 0, 2.14, 0, 2.2, 0.25, 3, 0.1);
  for (const side of [-1, 1]) {
    block(bus, 0xff502c, side * 0.72, 0.72, -1.51, 0.34, 0.26, 0.055);
    for (let j = -1; j <= 1; j++) block(bus, 0x93e3df, side * 1.05, 1.68, j * 0.87, 0.025, 0.56, 0.73);
  }
  bakeSolids(bus, 0, false);
  const arc = mesh(
    root,
    new T.RingGeometry(1.3, 1.48, 36, 1, 0, Math.PI),
    new T.MeshBasicMaterial({ color: 0xffe882, side: T.DoubleSide, transparent: true, depthWrite: false }),
    0,
    0.21,
    0
  );
  arc.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    egg(splash, i % 2 ? 0xf7ffff : 0x60e5ef, Math.cos(a) * 1.5, 0.2, Math.sin(a) * 1.5, 0.25, 0.66, 0.25, 6);
    egg(
      leaves,
      0xff7453,
      Math.cos(a) * 1.53,
      1 + 0.55 * Math.cos(3 * a),
      Math.sin(a) * 1.53,
      0.15,
      0.29,
      0.11,
      6
    );
  }
  bakeSolids(splash, 0, false);
  bakeSolids(leaves, 0, false);
  function bubbleEffect(k, t) {
    bus.visible = !!k.bus;
    suspension.visible = !k.bus;
    arc.visible = k.flash > t && !k.bus;
    if (arc.visible) {
      arc.scale.setScalar(1 + (38 - k.flash + t) / 24);
      arc.material.opacity = (k.flash - t) / 38;
    }
    leaves.visible = k.petals > t;
    if (leaves.visible) {
      leaves.rotation.y = t * 0.035;
      leaves.scale.setScalar(1 + (45 - k.petals + t) / 34);
    }
    splash.visible = k.rescue > 108;
    if (splash.visible)
      splash.scale.set(1 + (144 - k.rescue) / 22, (k.rescue - 108) / 12, 1 + (144 - k.rescue) / 22);
    if (k.rescue) suspension.position.y = k.rescue > 108 ? -1.5 : Math.min(2, k.rescue / 24);
    if (k.hit > t) chassis.rotation.z += Math.sin(t * 0.45) * 0.18;
    if (k.immune > t && Math.floor(t / 9) % 2) leaves.visible = true;
  }
  bus.visible = leaves.visible = arc.visible = splash.visible = false;
  update({}, 0);
  return { root, chassis, suspension, update, driver, bubbleEffect, contact };
}
