import * as T from 'three';
import { block, group, panel, decal, drum, mesh, beam, canvasMap, paint, TAU } from './primitives.js';
import { courts, pools } from '../campus-plan.js';
import { randomSource } from '../course.js';
import { images } from './textures.js';

const frame = 0x235345,
  chalk = 0xfffbea;

// View at 02:52: worn yellow-green turf, dark red track, grass throwing
// sectors. The field at 03:31 has striped turf and brick-coloured ends.
export function trackPaint(west) {
  const rng = randomSource(west ? 537 : 212);
  return canvasMap(1536, 872, (g, w, h) => {
    g.translate(w / 2, h / 2);
    g.fillStyle = west ? '#969483' : '#7f924d';
    g.fillRect(-w / 2, -h / 2, w, h);
    const lanes = west ? 6 : 8,
      step = 11.15;
    const r0 = 394 - step * lanes;
    for (let j = 0; j <= lanes; j++) {
      const r = 394 - step * j;
      g.beginPath();
      g.moveTo(-365, -r);
      g.lineTo(365, -r);
      g.arc(365, 0, r, -Math.PI / 2, Math.PI / 2);
      g.lineTo(-365, r);
      g.arc(-365, 0, r, Math.PI / 2, Math.PI * 1.5);
      g.closePath();
      g.fillStyle = west
        ? j === lanes
          ? '#b8684e'
          : j % 2
            ? '#a46055'
            : '#a86359'
        : j === lanes
          ? '#994135'
          : j % 2
            ? '#a03e35'
            : '#a94137';
      g.fill();
      g.strokeStyle = '#ffe7caca';
      g.lineWidth = j === lanes ? 2 : 1.16;
      g.stroke();
    }
    g.fillStyle = '#fff3da';
    g.font = 'bold 9px Arial';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let j = 0; j < lanes; j++) {
      const d = r0 + step * j;
      g.fillText(j + 1, 323, d + step * 0.5);
      g.fillRect(336, d, 2, step);
      g.fillRect(-347, -d, 1.37, -step);
      g.fillRect(233 - j * 53, d, 1.2, step);
      for (let k = 0; k < 7; k++) g.fillRect(k * 103 - 324, -d - 1, 1.38, 3);
    }
    if (!west) {
      g.fillStyle = '#29776d';
      g.fillRect(-420, 397, 840, 32);
      for (const side of [-1, 1]) {
        g.save();
        g.scale(side, 1);
        for (const e of [-1, 1]) {
          g.beginPath();
          g.moveTo(482, e * 202);
          g.lineTo(559, e * 59);
          g.lineTo(621, e * 74);
          g.lineTo(511, e * 211);
          g.closePath();
          g.fillStyle = '#80844d';
          g.fill();
        }
        g.restore();
      }
    }
    const W = 444,
      H = west ? 300 : 269;
    g.save();
    g.beginPath();
    g.roundRect(-W, -H, W * 2, H * 2, west ? 1 : 32);
    g.clip();
    g.fillStyle = west ? '#47703f' : '#a5a769';
    g.fillRect(-W, -H, W * 2, H * 2);
    if (west) {
      for (let j = 0; j < 16; j++) {
        g.fillStyle = j % 2 ? '#4c733e' : '#335d38';
        g.fillRect(-W + (2 * j * W) / 16, -H, W / 8, 2 * H);
      }
    }
    function patch(x, y, a, b, tone) {
      g.save();
      g.translate(x, y);
      g.rotate(rng() * 0.68 - 0.34);
      g.scale(a, b);
      const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      gradient.addColorStop(0, tone);
      gradient.addColorStop(1, tone.slice(0, 7) + '00');
      g.fillStyle = gradient;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    for (let i = 0; i < (west ? 86 : 367); i++) {
      const x = (rng() - 0.5) * W * 2,
        y = (rng() - 0.5) * H * 2;
      patch(
        x,
        y,
        19 + rng() * 95,
        6 + rng() * 42,
        west ? '#ccce9422' : ['#d4bc8977', '#78915286', '#858a4780'][i % 3]
      );
    }
    if (!west)
      for (const [x, y] of [
        [-421, -9],
        [433, 26],
        [-58, 65],
        [-154, -93],
        [270, 124],
        [190, -101],
        [17, -56],
      ]) {
        for (let j = 0; j < 31; j++)
          patch(x + rng() * 130 - 65, y + rng() * 43 - 21, 14 + rng() * 41, 3 + rng() * 12, '#62543b54');
      }
    for (let i = 0; i < 1800; i++)
      patch(
        (rng() - 0.5) * W * 2,
        (rng() - 0.5) * H * 2,
        5 + rng() * 25,
        1 + rng() * 5,
        west ? '#e7e6b00d' : i % 4 ? '#e9d69f40' : '#49693556'
      );
    g.restore();
    g.save();
    g.globalCompositeOperation = 'soft-light';
    g.globalAlpha = 0.46;
    for (let j = -2; j < 2; j++)
      for (let k = -3; k < 3; k++) g.drawImage(images.grass, k * 256, j * 256, 256, 256);
    g.restore();
    g.strokeStyle = west ? '#fffce0ce' : '#fffae255';
    g.lineWidth = 1.52;
    g.strokeRect(-W, -H, W * 2, H * 2);
    g.beginPath();
    g.moveTo(0, -H);
    g.lineTo(0, H);
    g.stroke();
    g.beginPath();
    g.arc(0, 0, 79, 0, TAU);
    g.stroke();
    for (const e of [-1, 1]) {
      g.strokeRect(e * W, -158, -e * 139, 316);
      g.strokeRect(e * W, -73, -e * 46, 146);
      const a = Math.acos(46 / 79),
        center = e > 0 ? Math.PI : 0;
      g.beginPath();
      g.arc(351 * e, 0, 79, center - a, center + a);
      g.stroke();
      g.fillStyle = g.strokeStyle;
      g.beginPath();
      g.arc(351 * e, 0, 2.7, 0, TAU);
      g.fill();
      for (const k of [-1, 1]) {
        g.save();
        g.translate(W * e, H * k);
        g.scale(-e, -k);
        g.beginPath();
        g.arc(0, 0, 9, 0, Math.PI / 2);
        g.stroke();
        g.restore();
      }
    }
  });
}

function netMaterial(width, height, light) {
  const m = canvasMap(
    64,
    64,
    (g) => {
      g.fillStyle = light ? '#e5e1cf' : '#1b353a';
      for (let j = 0; j < 64; j += 16) {
        g.fillRect(j, 0, 2.62, 64);
        g.fillRect(0, j, 64, 2.62);
      }
    },
    true
  );
  m.repeat.set(width * 1.8, height * 1.8);
  return new T.MeshLambertMaterial({
    map: m,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
}

export function soccerGoals(parent, [, , w, d], west = false) {
  const net = netMaterial(7.5, 3, true);
  for (const side of [-1, 1]) {
    const face = group(parent, (side * w * 444) / 1536, 0, 0, (side * Math.PI) / 2);
    for (const k of [-1, 1]) {
      const x = 3.73 * k;
      beam(face, chalk, [x, 0, 0], [x, 2.44, 0], 0.065);
      beam(face, chalk, [x, 2.44, 0], [x, 0, 1.82], 0.052);
      beam(face, chalk, [x, 0, 1.82], [x, 0, 0], 0.044);
    }
    beam(face, chalk, [-3.73, 2.44, 0], [3.73, 2.44, 0], 0.067);
    beam(face, chalk, [-3.73, 0.035, 1.82], [3.73, 0.035, 1.82], 0.041);
    panel(face, net, 0, 1.22, 0.91, 7.42, 3.03).rotation.x = -Math.atan2(1.82, 2.44);
    for (const k of [-1, 1]) {
      const flag = group(parent, (side * w * 444) / 1536, 0, (k * d * (west ? 300 : 269)) / 872);
      drum(flag, chalk, 0, 0.72, 0, 0.025, 1.5, 6);
      block(flag, 0xf1bd39, 0.195, 1.34, 0, 0.393, 0.294, 0.022);
    }
    if (west) {
      const railing = group(parent, 0, 0, side * 31.62);
      for (let j = -12; j <= 12; j++) drum(railing, 0xb4bfb3, 4.17 * j, 1.67, 0, 0.056, 3.39, 6);
      for (const h of [0.19, 1.77, 3.33]) block(railing, 0xc3c5b8, 0, h, 0, 100.22, 0.061, 0.071);
    }
  }
}

function courtPaint(kind) {
  const basketball = kind === 'basket',
    soccer = kind === 'football',
    volleyball = kind === 'volley';
  return canvasMap(420, 720, (g, w, h) => {
    g.fillStyle = basketball ? '#377262' : soccer ? '#629644' : '#ad6452';
    g.fillRect(0, 0, w, h);
    g.translate(w / 2, h / 2);
    const x = basketball ? 151 : 128,
      z = basketball ? 302 : 243;
    g.strokeStyle = '#f6f5e1';
    g.lineWidth = 3.1;
    g.fillStyle = basketball ? '#338478' : volleyball ? '#b37d59' : '#2c785f';
    if (!soccer) g.fillRect(-x, -z, 2 * x, 2 * z);
    else
      for (let j = 0; j < 12; j += 2) {
        g.fillStyle = '#4f8a47';
        g.fillRect(-x, -z + (j * z) / 6, 2 * x, z / 6);
      }
    g.strokeRect(-x, -z, 2 * x, 2 * z);
    const line = (a, b, c, d) => {
      g.beginPath();
      g.moveTo(a, b);
      g.lineTo(c, d);
      g.stroke();
    };
    const ring = (u, v, r) => {
      g.beginPath();
      g.arc(u, v, r, 0, TAU);
      g.stroke();
    };
    if (basketball || soccer) {
      line(-x, 0, x, 0);
      ring(0, 0, 38);
      for (const e of [-1, 1]) {
        if (basketball) {
          g.fillStyle = '#ae5445';
          g.fillRect(-49, e * z, 98, -120 * e);
          g.strokeRect(-49, e * z, 98, -120 * e);
          ring(0, e * (z - 120), 37);
          g.beginPath();
          g.arc(0, e * (z - 37), 134, e > 0 ? Math.PI : 0, e > 0 ? TAU : Math.PI);
          g.stroke();
          for (const k of [-1, 1]) line(134 * k, z * e, 134 * k, (z - 37) * e);
        } else {
          g.strokeRect(-71, e * z, 142, -62 * e);
          g.strokeRect(-39, e * z, 78, -25 * e);
        }
      }
    } else if (volleyball) {
      for (const v of [-83, 0, 83]) line(-x, v, x, v);
    } else {
      g.strokeRect(-96, -z, 192, z * 2);
      g.strokeRect(-96, -133, 192, 266);
      line(0, -133, 0, 133);
    }
    g.globalAlpha = 0.39;
    g.globalCompositeOperation = 'soft-light';
    g.drawImage(soccer ? images.grass : images.concrete, -w / 2, -h / 2, w, h);
  });
}

function fencing() {
  const tex = canvasMap(
    128,
    128,
    (g) => {
      g.strokeStyle = '#275648';
      g.lineWidth = 2.5;
      for (let i = -4; i < 9; i++) {
        g.beginPath();
        g.moveTo(i * 32 - 128, 0);
        g.lineTo(32 * i, 128);
        g.moveTo(i * 32 - 128, 128);
        g.lineTo(32 * i, 0);
        g.stroke();
      }
    },
    true
  );
  tex.repeat.set(21, 3);
  return new T.MeshLambertMaterial({ map: tex, alphaTest: 0.44, side: T.DoubleSide });
}

function perimeter(g, w, d, mat) {
  for (let j = 0; j < 4; j++) {
    const side = group(g, 0, 0, 0, (j * Math.PI) / 2);
    const width = j % 2 ? d : w,
      off = (j % 2 ? w : d) / 2;
    const count = Math.ceil(width / 5.5);
    for (let i = 0; i <= count; i++) drum(side, frame, width * (i / count - 0.5), 1.91, off, 0.067, 3.96, 6);
    for (const y of [0.09, 1.94, 3.84]) block(side, frame, 0, y, off, width, 0.066, 0.065);
    panel(side, mat, 0, 1.93, off, width, 3.88);
  }
}

function games(root) {
  const enclosure = fencing(),
    net = netMaterial(10, 1, false),
    materials = new Map();
  for (const [kind, x, z, w, d, yaw, cols, rows] of courts) {
    const g = group(root, x, 0, z, yaw);
    g.name = kind + '-courts';
    if (!materials.has(kind)) materials.set(kind, paint(courtPaint(kind)));
    const W = w / cols,
      D = d / rows;
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const v = group(
          g,
          (i + 0.5) * W - w / 2,
          0,
          (j + 0.5) * D - d / 2,
          kind === 'volley' ? Math.PI / 2 : 0
        );
        const width = kind === 'volley' ? D : W,
          length = kind === 'volley' ? W : D;
        const m = decal(v, materials.get(kind), 0, -0.025, 0, width, length);
        m.receiveShadow = true;
        for (const e of [-1, 1]) {
          if (kind === 'basket') {
            const pole = group(v, 0, 0, (length / 2 - 1.14) * e, e < 0 ? 0 : Math.PI);
            block(pole, frame, 0, 1.8, 0, 0.24, 3.6, 0.24);
            block(pole, 0x246376, 0, 0.68, 0, 0.52, 1.44, 0.55);
            beam(pole, frame, [0, 2.16, 0], [0, 3.42, 1.62], 0.113);
            block(pole, chalk, 0, 3.46, 1.65, 1.82, 1.17, 0.08);
            block(pole, 0xbc4939, 0, 3.4, 1.71, 0.68, 0.52, 0.06);
            block(pole, chalk, 0, 3.4, 1.75, 0.54, 0.38, 0.04);
            mesh(pole, new T.TorusGeometry(0.27, 0.032, 5, 13), 0xcc402b, 0, 3.05, 2).rotation.x =
              Math.PI / 2;
            drum(pole, 0xdedccc, 0, 2.85, 2, 0.237, 0.36, 9, 0.16);
          } else if (kind === 'football') {
            const end = group(v, 0, 0, e * length * 0.34);
            for (const k of [-1, 1]) block(end, chalk, k * 2.8, 1.09, 0, 0.11, 2.24, 0.11);
            block(end, chalk, 0, 2.19, 0, 5.71, 0.12, 0.12);
          } else {
            const top = kind === 'volley' ? 2.38 : 1.02;
            drum(v, frame, width * 0.36 * e, top / 2, 0, 0.058, top + 0.12, 6);
            if (e < 0) continue;
            panel(v, net, 0, top - 0.49, 0, width * 0.72, 0.96);
            block(v, chalk, 0, top, 0, width * 0.72, 0.053, 0.062);
          }
        }
      }
    perimeter(g, w, d, enclosure);
  }
}

function swimCentre(root) {
  const water = paint(
    canvasMap(480, 960, (ctx, w, h) => {
      const blue = ctx.createLinearGradient(0, 0, w, h);
      blue.addColorStop(0, '#309cba');
      blue.addColorStop(0.61, '#69cbd0');
      blue.addColorStop(1, '#318fac');
      ctx.fillStyle = blue;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1d6689';
      for (let j = 0; j < 8; j++) {
        const x = ((j + 0.5) * w) / 8;
        ctx.fillRect(x - 2, 39, 4, h - 78);
        for (const y of [39, h - 39]) ctx.fillRect(x - 10, y, 20, 6);
        if (j > 0) {
          for (let k = 0; k < 96; k++) {
            ctx.fillStyle = k < 10 || k > 85 ? '#c95944' : k % 2 ? '#fff4bd' : '#e4b634';
            ctx.fillRect((j * w) / 8 - 2, k * 10, 4, 10);
          }
          ctx.fillStyle = '#1d6689';
        }
      }
      ctx.fillStyle = '#e0ffff44';
      for (let j = 0; j < 550; j++) ctx.fillRect((391 * j) % w, (113 * j) % h, 2 + (j % 15), 1.7);
    })
  );
  for (const [x, z, w, d, yaw] of pools) {
    const g = group(root, x, 0, z, yaw);
    g.name = '泳池';
    block(g, 0xd6cebd, 0, 0.004, 0, w + 6.5, 0.19, d + 7.7);
    decal(g, water, 0, 0.124, 0, w, d);
    for (const e of [-1, 1]) {
      block(g, chalk, (e * w) / 2, 0.166, 0, 0.43, 0.14, d);
      block(g, chalk, 0, 0.166, (e * d) / 2, w, 0.14, 0.43);
      for (let j = 0; j < 8; j++) {
        const a = ((j - 3.5) * w) / 8;
        block(g, chalk, a, 0.39, e * (d / 2 + 0.33), 0.66, 0.55, 0.64);
        block(g, 0x207ea9, a, 0.73, e * (d / 2 + 0.33), 0.78, 0.13, 0.74);
      }
    }
  }
}

export function exerciseGrounds(root) {
  games(root);
  swimCentre(root);
  const forecourt = group(root, 269.8, 0, 149.2);
  block(forecourt, 0xb9b2a2, 0, -0.071, 0, 30, 0.096, 26.4);
  drum(forecourt, 0xa69c86, 0, 0.21, 0, 6.24, 0.57, 48);
  drum(forecourt, 0xe1d9bc, 0, 0.56, 0, 6.39, 0.23, 48);
  drum(forecourt, 0x4d9b9e, 0, 0.69, 0, 5.79, 0.07, 48);
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    drum(forecourt, 0xbab49f, 2.6 * Math.cos(a), 0.82, 2.6 * Math.sin(a), 0.11, 0.34, 7);
  }
}
