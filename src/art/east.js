import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { group, block, egg, drum, beam, mesh, panel, decal, paint, canvasMap, TAU } from './primitives.js';
import { inkSign } from './axis.js';
import { randomSource } from '../course.js';

const buff = 0xebe2c9,
  clay = 0xa7583e,
  slate = 0x527452,
  frame = 0x274640;

function surface(parent, map, x, z, w, d, y = -0.011) {
  const m = decal(parent, paint(map), x, y, z, w, d);
  m.receiveShadow = true;
  return m;
}

function athleticsField(parent) {
  const g = group(parent, 302.5, 0, 236.5, -0.098);
  const grass = canvasMap(1536, 872, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.fillStyle = '#719240';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    for (let j = 0; j < 11; j++) {
      const r = 394 - 10.87 * j;
      ctx.beginPath();
      ctx.moveTo(-365, -r);
      ctx.lineTo(365, -r);
      ctx.arc(365, 0, r, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(-365, r);
      ctx.arc(-365, 0, r, Math.PI / 2, Math.PI * 1.5);
      ctx.closePath();
      ctx.fillStyle = j === 10 ? '#659346' : '#b74837';
      ctx.fill();
      ctx.strokeStyle = '#fff5db';
      ctx.lineWidth = 0.98;
      ctx.stroke();
    }
    for (let j = 0; j < 12; j++) {
      ctx.fillStyle = j % 2 ? '#63923d' : '#79a645';
      ctx.fillRect(-444 + 74 * j, -248, 74, 496);
    }
    ctx.lineWidth = 2.7;
    ctx.strokeRect(-444, -248, 888, 496);
    ctx.beginPath();
    ctx.moveTo(0, -248);
    ctx.lineTo(0, 248);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 79, 0, TAU);
    ctx.stroke();
    for (const e of [-1, 1]) {
      ctx.strokeRect(e * 444, -145, -e * 116, 290);
      ctx.strokeRect(e * 444, -56, -e * 46, 112);
      ctx.fillStyle = '#e8d193';
      ctx.fillRect(e * 518 - 61, -68, 122, 136);
      ctx.fillStyle = '#d46a54';
      ctx.fillRect(e * 517 - 56, -62, 112, 124);
    }
    ctx.restore();
  });
  surface(g, grass, 0, 0, 173.5, 98, -0.036);
  for (const e of [-1, 1]) {
    for (const k of [-1, 1]) {
      beam(g, buff, [e * 50, 0, 3.77 * k], [e * 50, 2.45, 3.77 * k], 0.083);
      beam(g, buff, [e * 50, 2.45, 3.77 * k], [e * 52, 0, 3.77 * k], 0.05);
    }
    beam(g, buff, [e * 50, 2.45, -3.77], [e * 50, 2.45, 3.77], 0.079);
    for (let j = -6; j <= 6; j++) {
      const bay = group(g, j * 6.51, 0, e * 50.05, e > 0 ? 0 : Math.PI);
      for (let k = 0; k < 4; k++) {
        block(bay, 0xb9b3aa, 0, 0.139 + k * 0.29, k * 0.54, 6.5, 0.28, 0.52);
        for (let i = -5; i <= 5; i++) {
          const tone = (j + 12) % 4 === 0 ? 0xecc247 : j % 2 ? 0xbb4730 : 0xd97733;
          block(bay, tone, i * 0.558, 0.341 + 0.29 * k, k * 0.54, 0.458, 0.087, 0.39);
          block(bay, tone, i * 0.558, 0.479 + 0.29 * k, k * 0.54 + 0.2, 0.456, 0.31, 0.067).rotation.x = 0.108;
        }
      }
    }
  }
  for (const x of [-74, 74])
    for (const z of [-38, 38]) {
      const p = group(g, x, 0, z, Math.atan2(-x, -z));
      drum(p, 0x9c9c94, 0, 11.2, 0, 0.19, 22.4, 8, 0.36);
      block(p, 0x515a60, 0, 22.718, 0, 4.72, 2.27, 0.327);
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 3; j++)
          block(p, 0xf7edd1, i * 0.766 - 1.92, 21.976 + j * 0.743, 0.207, 0.665, 0.602, 0.157);
    }
}

function courts(root) {
  const net = canvasMap(
    128,
    128,
    (g, w, h) => {
      g.strokeStyle = '#1c5144';
      g.lineWidth = 3.66;
      for (let k = -1; k < 10; k++) {
        g.beginPath();
        g.moveTo(k * 32 - 128, 0);
        g.lineTo(32 * k, 128);
        g.stroke();
        g.beginPath();
        g.moveTo(k * 32 - 128, 128);
        g.lineTo(32 * k, 0);
        g.stroke();
      }
    },
    true
  );
  net.repeat.set(26, 3);
  const meshMat = new T.MeshLambertMaterial({ map: net, alphaTest: 0.41, side: T.DoubleSide });
  const pitch = canvasMap(480, 832, (g, w, h) => {
    g.fillStyle = '#ac5347';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#367c69';
    g.fillRect(67, 75, 346, 682);
    g.strokeStyle = '#faf8eb';
    g.lineWidth = 4;
    g.strokeRect(67, 75, 346, 682);
    g.strokeRect(109, 75, 262, 682);
    g.strokeRect(109, 218, 262, 396);
    g.beginPath();
    g.moveTo(w / 2, 218);
    g.lineTo(w / 2, 614);
    g.stroke();
  });
  for (const [x, z, w, d, yaw, count] of [
    [332, 125.71, 45, 76, 0.051, 2],
    [388.78, 125.76, 42, 90, 0.073, 2],
  ]) {
    const area = group(root, x, 0, z, yaw);
    for (let i = 0; i < count; i++)
      for (let j = 0; j < 2; j++) {
        const u = ((i + 0.5) * w) / count - w * 0.5,
          v = ((j - 0.5) * d) / 2;
        surface(area, pitch, u, v, w / count - 0.24, d / 2 - 0.07, -0.038);
        block(area, frame, u, 0.48, v, (w / count) * 0.786, 1.027, 0.035);
        block(area, buff, u, 1.016, v, (w / count) * 0.789, 0.047, 0.055);
      }
    for (const e of [-1, 1])
      for (let j = 0; j < 2; j++) {
        const part = group(area, 0, 0, 0, j ? Math.PI / 2 : 0),
          width = j ? d : w,
          off = (e * (j ? w : d)) / 2;
        panel(part, meshMat, 0, 2.176, off, width, 4.38, e === 1 ? 0 : Math.PI);
        for (let i = 0; i <= Math.ceil(width / 4.9); i++)
          drum(part, frame, (i * width) / Math.ceil(width / 4.9) - width / 2, 2.17, off, 0.066, 4.362, 7);
        for (const y of [0.14, 2.23, 4.34]) block(part, frame, 0, y, off, width, 0.067, 0.068);
      }
  }
}

function gym(root, { mat, windowUnit }) {
  const g = group(root, 268, 0, 116, 0.01);
  block(g, mat, 0, 6.226, 0, 58.48, 12.532, 35.67);
  block(g, 0x8f816e, 0, 0.69, 0, 59, 1.54, 36.03);
  for (const e of [-1, 1]) {
    const front = group(g, 0, 0, 0, e > 0 ? 0 : Math.PI);
    for (let j = -6; j <= 6; j++) {
      const x = j * 4.36;
      if (Math.abs(j) > 1) windowUnit(front, x, 3.49, 17.855, 2.67, 2.79, false, 0, 0x315059);
      block(front, 0x4a686e, x, 9.189, 17.911, 3.81, 3.333, 0.187);
      for (const u of [-0.95, 0, 0.95]) block(front, buff, x + u, 9.176, 18.064, 0.084, 3.402, 0.097);
      block(front, 0xa8553b, x + 2.1, 6.34, 18.06, 0.577, 12.157, 0.708);
    }
    block(front, 0x263f42, 0, 2.678, 18.012, 12.889, 4.695, 0.6);
    for (let i = -3; i <= 3; i++) block(front, 0xc0baac, i * 1.964, 2.415, 18.342, 0.119, 4.692, 0.136);
    block(front, 0xceccba, 0, 5.014, 19.57, 16.62, 0.486, 4.39);
    panel(front, inkSign('英 東 體 育 館', '#793e2d', '#e7c097'), 0, 6.29, 18.493, 12.2, 1.99);
    for (let j = -3; j <= 3; j++) block(front, 0x852e25, 29.35, 7, j * 4.78, 0.461, 12.54, 1.243);
  }
  block(g, 0xd3cdb7, 0, 12.651, 0, 60.67, 0.434, 37.775);
  block(g, 0xddd8cb, 0, 13.315, 0, 60.348, 0.966, 37.18);
  block(g, 0x9d4640, 0, 12.484, 0, 60.877, 0.177, 37.77);
  for (let j = 0; j < 25; j++) block(g, 0xbfbbae, j * 2.468 - 29.62, 13.78, 0, 0.072, 0.145, 37);
}

// The rounded façade on the water is separate from the red colonnaded building
// across Kangle Road. Both are positioned from their plan footprints.
function waterfront(root, { mat, roof, windowUnit }) {
  const club = group(root, 506, 0, 85, 0.09);
  block(club, 0xcbc5b8, 0, 7.63, 0, 40.2, 15.56, 33.5);
  block(club, 0xd0caba, 11.5, 5.78, 17.71, 18.34, 11.65, 15.47);
  const round = group(club, 11.803, 0, 28.87);
  drum(round, 0xe5dfce, 0, 5.316, 0, 10.573, 10.77, 44);
  for (let j = 0; j < 3; j++) {
    const y = 2.197 + 3.254 * j;
    block(club, 0x416169, 0, y, 0, 40.674, 1.742, 33.911);
    drum(round, 0x274d50, 0, y, 0, 10.68, 1.812, 44);
    drum(round, 0xe2ded4, 0, y - 0.988, 0, 11.02, 0.35, 44);
    for (let k = -9; k <= 9; k++) {
      const bay = group(round, 0, 0, 0, (k * Math.PI) / 18);
      block(bay, 0xb9c1b7, 0, y, 10.662, 0.128, 1.881, 0.124);
    }
  }
  for (let k = -4; k <= 4; k++) block(club, 0xe5d4bc, k * 4.381, 7.44, 17.101, 0.318, 14.969, 0.417);
  drum(round, 0xb6b8aa, 0, 10.777, 0, 10.92, 0.434, 44);
  for (let k = -11; k <= 11; k++) {
    const p = group(round, 0, 0, 0, (k * Math.PI) / 22);
    block(p, 0x979885, 0, 11.416, 10.741, 0.067, 0.829, 0.067);
    for (const y of [11.137, 11.748]) block(p, 0x7f8b82, 0, y, 10.73, 1.565, 0.06, 0.055);
  }
  for (const e of [-1, 1]) {
    const f = group(club, 0, 0, 0, e < 0 ? Math.PI : 0);
    if (e === 1)
      for (const y of [1.144, 4.409, 7.631, 10.946, 15.34]) {
        block(club, 0xdbdacf, 0, y, 0, 41.041, 0.174, 34.633);
      }
    for (let k = -6; k <= 6; k++) {
      block(f, 0xe8e6d8, 20.43, 6.223, k * 2.565, 0.245, 10.184, 0.179);
      for (const y of [2.102, 5.36, 8.66]) block(f, 0xb4b3a1, 20.419, y + 0.35, k * 2.58, 0.131, 0.072, 2.612);
      block(f, 0x416169, 20.14, 13.058, k * 2.557, 0.189, 1.826, 1.465);
    }
    for (let j = -8; j <= 8; j++) {
      block(f, 0xcfd0bc, j * 2.25, 6.153, 16.988, 0.11, 10.09, 0.149);
      if (Math.abs(j) > 4) block(f, 0x557478, j * 2.264, 13.226, 16.886, 1.78, 1.69, 0.337);
    }
  }
  block(club, 0x51685f, 0, 2.27, -17.222, 12.097, 4.736, 0.695);
  block(club, 0xd5d6c8, 0, 4.764, -18.576, 17.72, 0.462, 4.173);
  for (const e of [-1, 1]) drum(club, 0xe9e3d7, e * 7.393, 2.27, -19.187, 0.294, 4.539, 13);
  for (let j = 0; j < 7; j++)
    block(club, 0xc7c4b4, 0, 0.066 + j * 0.165, -21.03 + j * 0.345, 15.417, 0.167, 0.382);
  drum(club, 0xd3d0bd, 2.97, 16.893, -4.25, 5.46, 6.03, 28);
  drum(club, 0x9e9781, 2.97, 20.051, -4.25, 5.725, 0.295, 28);
  panel(club, inkSign('熊德龙学生活动中心', '#ccc6b5', '#805131'), 0, 13.284, -16.788, 17.74, 2.489, Math.PI);
  // A low footpath and planted edge break up the long straight sea wall.
  const shrubs = randomSource(508);
  for (let i = 0; i < 34; i++) {
    const x = 426 + i * 2.92;
    if ((x > 462 && x < 484) || (x > 494 && x < 517)) continue;
    const z = 173 + Math.min(10, (x - 424) * 0.103);
    for (let j = 0; j < 3; j++)
      egg(
        root,
        [0x5f7939, 0x3e673c, 0x779c48][j],
        x + shrubs(),
        0.34,
        z + shrubs(),
        0.92 + shrubs() * 0.66,
        0.33 + shrubs() * 0.736,
        1.07,
        8
      );
  }
  const home = group(root, 524, 0, 233, Math.PI + 0.023);
  block(home, 0xb5ad99, 0, 1.19, 0, 38.164, 2.5, 9.42);
  block(home, mat, 0, 7.358, -0.702, 37.87, 12.676, 7.765);
  for (let j = -5; j <= 5; j++) {
    for (const y of [4.37, 8.13, 11.82]) windowUnit(home, j * 3.365, y, 3.225, 2.31, 2.535, false, 0, 0x393c38);
  }
  for (let j = 0; j < 10; j++) {
    const x = (j - 4.5) * 3.393;
    drum(home, 0xb32823, x, 8.2, 4.242, 0.285, 11.581, 10, 0.311);
    drum(home, 0xc9bfa1, x, 2.58, 4.242, 0.46, 0.61, 10);
    block(home, 0x514737, x, 13.321, 4.282, 0.835, 0.524, 0.86);
    beam(home, 0xc9a158, [x, 10.53, 4.23], [x, 11.05, 5.3], 0.061);
  }
  for (const y of [2.655, 6.556, 10.296]) {
    block(home, 0xd1c4a9, 0, y, 4.224, 37.432, 0.25, 1.852);
    for (let i = -19; i <= 19; i++) block(home, 0xc6b490, i * 0.937, y + 0.57, 4.957, 0.104, 1, 0.094);
    block(home, 0xbeb9a2, 0, y + 1.09, 4.987, 37.45, 0.107, 0.153);
  }
  roof(home, 41.51, 12.451, 4.728, 14.09, slate, 1, true);
  for (let j = 0; j < 10; j++)
    block(home, stepTone(j), 0, 0.12 + j * 0.254, 8.9 - j * 0.403, 8.87, 0.257, 0.407);
  for (const e of [-1, 1]) {
    for (let i = 0; i < 8; i++)
      egg(home, i % 2 ? 0x506f29 : 0x699331, e * (6.236 + i * 1.62), 0.53, 6.812, 1.19, 1.004, 1.46, 10);
    for (let i = 0; i < 6; i++) {
      block(home, 0xac9e85, e * (6.56 + i * 2.14), 1.32, 4.838, 1.324, 1.342, 0.12);
      block(home, 0x3c4143, e * (6.56 + i * 2.14), 1.3, 4.911, 0.931, 0.962, 0.083);
    }
  }
  function stepTone(i) {
    return i % 2 ? 0xb9af96 : 0xc9bda9;
  }
}

export function waterside(root, outline, tick) {
  const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)));
  const source = Reflector.ReflectorShader;
  const lake = new Reflector(new T.ShapeGeometry(shape), {
    color: 0x607f66,
    clipBias: 0.001,
    textureWidth: 640,
    textureHeight: 360,
    multisample: 0,
    shader: {
      uniforms: { ...source.uniforms, clock: { value: 0 }, reflections: { value: 1 } },
      vertexShader: 'varying vec2 place;\n' + source.vertexShader.replace('vUv =', 'place=position.xy;vUv ='),
      fragmentShader: `uniform sampler2D tDiffuse;
      uniform float clock;
      uniform float reflections;
      varying vec4 vUv;
      varying vec2 place;
      void main(){
        float a=sin(place.x*2.086+clock+sin(place.y*3.12+clock*.4));
        float b=sin(place.y*8.22+clock*1.24+place.x*.48)+sin(place.x*4.7+place.y*5.2+clock*2.);
        vec3 mirror=texture2D(tDiffuse,vUv.xy/max(.01,vUv.w)+vec2(.0012*b,.0023*a+.0021*b)).rgb;
        vec3 pool=vec3(.078,.238,.179)+.012*a+.009*b;
        vec3 col=mix(pool,mirror*.81,.47*reflections)+.29*smoothstep(2.56,2.89,a+b);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    },
  });
  lake.rotation.x = -Math.PI / 2;
  lake.position.y = -0.053;
  root.add(lake);
  const draw = lake.onBeforeRender;
  lake.userData.mirror = true;
  lake.onBeforeRender = function (r, s, c, ...args) {
    const u = this.material.uniforms;
    u.clock.value = tick.value;
    const reflect = tick.quality !== false && Math.hypot(c.position.x - 483, c.position.z - 140) < 168;
    u.reflections.value = reflect ? 1 : 0;
    if (reflect) draw.call(this, r, s, c, ...args);
  };
  const rng = randomSource(475);
  for (let j = 0; j < 17; j++) {
    const a = TAU * (j / 17),
      x = 472.9 + Math.cos(a) * (31 + 6 * rng()),
      z = 143 + Math.sin(a) * 17;
    for (let k = 0; k < 5; k++) {
      const u = x + 1.95 * rng(),
        v = z + 1.81 * rng();
      drum(root, k % 2 ? 0x5d803b : 0x6c923c, u, -0.007, v, 0.233 + rng() * 0.199, 0.032, 9);
      if (k === 1) egg(root, 0xf9aab1, u, 0.086, v, 0.125, 0.123, 0.122, 7);
    }
  }
}

export function eastCampus(root, kit) {
  athleticsField(root);
  courts(root);
  gym(root, kit);
  waterfront(root, kit);
}
