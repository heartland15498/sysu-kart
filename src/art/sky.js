import * as T from 'three';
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
uniform float drift;
float hash(vec2 uv) {
  vec3 p = fract(vec3(uv.xyx) * vec3(.1361,.1459,.0831));
  p += dot(p, p.yzx + 32.41);
  return fract((p.x + p.y) * p.z);
}
float cloudy(vec2 p) {
  vec2 c = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(c), hash(c+vec2(1.,0.)), f.x),
             mix(hash(c+vec2(0.,1.)), hash(c+vec2(1.,1.)), f.x), f.y);
}
void main() {
  vec3 d = normalize(skyDir);
  float elev = max(.0, d.y);
  vec3 blue = mix(vec3(.89,.946,.92),vec3(.147,.57,.97),smoothstep(.0, .48, elev));
  blue = mix(blue,vec3(.025,.20,.80),smoothstep(.28,1.,elev));
  float facing = max(0., dot(d, lightDirection));
  blue += vec3(1.,.82,.44) * (.4*pow(facing, 7.)+.63*pow(facing,180.));
  vec2 uv = d.xz / (elev + .09) * .83 + vec2(drift,0.);
  float cloud = cloudy(uv) * .58 + cloudy(uv*2.1)*.26 + cloudy(uv*4.7)*.11 + cloudy(uv*11.7)*.05;
  float mask = smoothstep(.53,.65,cloud) * smoothstep(.01,.145,elev);
  vec3 highlight = mix(vec3(.7,.86,1.),vec3(1.,.992,.91),smoothstep(.56,.72,cloud));
  gl_FragColor = vec4(mix(blue,highlight,mask),1.);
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
    const m = new T.Mesh(new T.CylinderGeometry(r1, r2, h, 22), new T.MeshBasicMaterial({ color, fog: false }));
    m.position.y = y;
    t.add(m);
  }
  tube(220, 8.1, 9.5, 440, 0x95b1bd);
  tube(389, 19, 11, 79, 0x85a5b6);
  tube(448, 26, 23, 12, 0xa4b6c6);
  tube(489, 4, 8, 94, 0x97b4be);
  tube(561, 1.21, 3.5, 79, 0xb99b9d);
  const pos = new T.Object3D();
  const row = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ fog: false }), 228);
  for (let i = 0; i < row.count; i++) {
    const a = i * 2.4,
      r = 391 + rand() * 39;
    let h = 10 + rand() ** 2 * 36;
    if (Math.abs(Math.sin(a) - 0.93) < 0.09 && Math.cos(a) < 0) h *= 0.61;
    pos.position.set(r * Math.sin(a), h / 2 - 4, r * Math.cos(a));
    pos.rotation.y = a;
    pos.scale.set(5 + rand() * 12, h, 9 + rand() * 5);
    pos.updateMatrix();
    row.setMatrixAt(i, pos.matrix);
    row.setColorAt(i, new T.Color([0xc4d5d7, 0xb0c9d2, 0xbcd1d4, 0xc4d3cf][i % 4]));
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
  const lightDir = new T.Vector3(-0.47, 0.86, -0.57).normalize();
  const uniforms = { lightDirection: { value: lightDir }, drift: { value: 0 } };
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
  scene.fog = new T.FogExp2(0xc9dde0, 0.00525);
  const sun = new T.DirectionalLight(0xffefda, 2.38);
  const ambient = new T.HemisphereLight(0xfffffd, 0xbfc9e6, 1.56);
  const rim = new T.DirectionalLight(0xe5f9ff, 0.52);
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
    uniforms.drift.value = t * 0.004;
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
