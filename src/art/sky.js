import * as T from 'three';
import { repeatPhoto } from './textures.js';
import { canvasMap } from './primitives.js';
import { randomSource } from '../course.js';

const vertexShader = `
varying vec3 skyDir;
void main() {
  skyDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;

const fragmentShader = `
varying vec3 skyDir;
uniform vec3 lightDirection;
uniform sampler2D panorama;
void main() {
  vec3 d = normalize(skyDir);
  float sunAngle = atan(lightDirection.z, lightDirection.x);
  vec2 uv = vec2(.59961 + (atan(d.z,d.x)-sunAngle)*.159154943, .5 + asin(clamp(d.y,-1.,1.)) * .318309886);
  vec3 sky = texture2D(panorama, uv).rgb;
  float blue = smoothstep(.035,.54,d.y);
  sky = mix(sky, sky * vec3(.44,.86,1.32) + vec3(.0,.058,.131), blue*.66);
  float facing = max(0., dot(d, lightDirection));
  vec3 haze = vec3(.72,.815,.845) + pow(facing, 6.) * vec3(.21,.119,.033);
  sky = mix(haze, sky, smoothstep(-.033,.19,d.y)*.94);
  sky += vec3(1.,.84,.51) * (.156*pow(facing, 5.)+.41*pow(facing,94.)+.86*pow(facing,972.));
  gl_FragColor = vec4(sky,1.);
  #include <colorspace_fragment>
}`;

// A far-field landmark. Project its real bearing and angular height into the sky dome.
// WGS84 113.31915 E, 23.10902 N relative to the two local campus axes.
function skyline(scene) {
  const rand = randomSource(1943);
  const base = new T.Group();
  const t = new T.Group();
  base.add(t);
  const lines = [],
    net = [];
  const point = (f, a) => {
    const twist = 2.38;
    const x = (1 - f) * 52.3 * Math.cos(a) + f * 28 * Math.cos(a + twist);
    const z = (1 - f) * 37.3 * Math.sin(a) + f * 22 * Math.sin(a + twist);
    return [x, f * 452, z];
  };
  for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI) / 12;
    for (let i = 0; i < 16; i++) {
      const a0 = point(i / 16, a),
        a1 = point((i + 1) / 16, a);
      lines.push(...a0, ...a1);
      if (k % 3 === 0) net.push(...a0, ...point((i + 1) / 16, a + 0.15));
    }
    for (let q = 0; q < 34; q++) net.push(...point(q / 33, a), ...point(q / 33, a + Math.PI / 12));
  }
  for (const [set, color] of [
    [lines, 0x9ab8c2],
    [net, 0x9eb9c7],
  ]) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(set, 3));
    t.add(new T.LineSegments(g, new T.LineBasicMaterial({ color, fog: false })));
  }
  function tube(y, r1, r2, h, color) {
    const m = new T.Mesh(
      new T.CylinderGeometry(r1, r2, h, 22),
      new T.MeshBasicMaterial({ color, fog: false })
    );
    m.position.y = y;
    t.add(m);
  }
  tube(220, 8.1, 9.5, 440, 0x95b1bd);
  tube(389, 19, 11, 79, 0x85a5b6);
  tube(448, 26, 23, 12, 0xa4b6c6);
  tube(489, 4, 8, 94, 0x97b4be);
  tube(561, 1.21, 3.5, 79, 0xb99b9d);
  const pos = new T.Object3D();
  const glass = canvasMap(160, 384, (ctx, w, h) => {
    ctx.fillStyle = '#fbfaf5';
    ctx.fillRect(0, 0, w, h);
    for (let y = 8; y < h; y += 16) {
      ctx.fillStyle = '#c0cbd0';
      ctx.fillRect(0, y, w, 2);
      for (let x = 4; x < w; x += 16) {
        ctx.fillStyle = (x * y) % 67 < 34 ? '#b6c6ca' : '#d6dede';
        ctx.fillRect(x, y + 3, 11, 8);
      }
    }
    for (const x of [9, 68, 136]) {
      ctx.fillStyle = '#f8f7ee';
      ctx.fillRect(x, 0, 5, h);
    }
  });
  const row = new T.InstancedMesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshBasicMaterial({ fog: false, map: glass }),
    228
  );
  for (let i = 0; i < row.count; i++) {
    const a = i * 2.4,
      r = 391 + rand() * 39;
    let h = 15 + rand() ** 2 * 48;
    if (Math.abs(Math.sin(a) - 0.93) < 0.09 && Math.cos(a) < 0) h *= 0.61;
    pos.position.set(r * Math.sin(a), h / 2 - 4, r * Math.cos(a));
    pos.rotation.y = a;
    pos.scale.set(5 + rand() * 12, h, 9 + rand() * 5);
    pos.updateMatrix();
    row.setMatrixAt(i, pos.matrix);
    row.setColorAt(i, new T.Color([0xe0ecec, 0xc8dee3, 0xd6e1e4, 0xe9e5db][i % 4]));
  }
  base.add(row);
  scene.add(base);
  return (camera) => {
    base.position.set(camera.position.x, 0, camera.position.z);
    const dx = 2677.76 - camera.position.x,
      dz = -1001.06 - camera.position.z;
    const factor = 344 / Math.hypot(dx, dz);
    t.position.set(dx * factor, 0, dz * factor);
    t.scale.setScalar(factor);
  };
}

export function daylight(scene, high) {
  const far = skyline(scene);
  // Match the 38 degree sun in the CC0 sky to the direction of the shadows.
  const lightDir = new T.Vector3(-0.635, 0.615, -0.47).normalize();
  const panorama = repeatPhoto('sky');
  panorama.wrapT = T.ClampToEdgeWrapping;
  const uniforms = { lightDirection: { value: lightDir }, panorama: { value: panorama } };
  const sky = new T.Mesh(
    new T.SphereGeometry(510, 30, 14),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader,
      fragmentShader,
      uniforms,
    })
  );
  sky.renderOrder = -100;
  scene.background = new T.Color(0xb3def1);
  scene.fog = new T.FogExp2(0xd3e1e0, 0.00485);
  const sun = new T.DirectionalLight(0xffe4be, 3.24);
  const ambient = new T.HemisphereLight(0xe4f2ff, 0xbfb398, 1.79);
  const rim = new T.DirectionalLight(0xe0eeff, 0.47);
  rim.position.set(16, 9, 30);
  sun.castShadow = high;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00039;
  sun.shadow.radius = 2;
  const camera = sun.shadow.camera;
  Object.assign(camera, { left: -51, right: 51, top: 51, bottom: -51, near: 2, far: 226 });
  camera.updateProjectionMatrix();
  scene.add(sky, sun, sun.target, ambient, rim);
  const center = new T.Vector3(1e5, 1e5, 1e5);
  sun.shadow.autoUpdate = false;
  const update = (camera, t, focus, quality) => {
    sky.position.copy(camera.position);
    far(camera);
    sun.castShadow = quality;
    if (quality && center.distanceToSquared(focus) > 13.5 ** 2) {
      center.copy(focus);
      sun.position.copy(center).addScaledVector(lightDir, 113);
      sun.target.position.copy(center);
      sun.shadow.needsUpdate = true;
    }
  };
  return { update, sun };
}
