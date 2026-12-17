import * as T from 'three';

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

export function daylight(scene, high) {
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
  scene.fog = new T.FogExp2(0xc3e1ed, 0.0059);
  const sun = new T.DirectionalLight(0xffedcb, 2.12);
  const ambient = new T.HemisphereLight(0xfffcfa, 0xc1cbec, 1.73);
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
