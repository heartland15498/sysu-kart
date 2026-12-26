import * as T from 'three';
import { canvasMap, TAU, group, drum, egg, mesh } from './primitives.js';
import { randomSource } from '../course.js';

// A filtered stack of capillary waves. Their slopes drive the highlights
// and displace the lake reflection in the same direction.
export const waterLight = `
  vec2 ripple(vec2 p, vec2 dir, float frequency, float speed, float t) {
    float q=dot(p,dir)*frequency;
    float visibility=1.-smoothstep(1.0,4.8,fwidth(q));
    return dir * (visibility*cos(q + t*speed));
  }
  vec2 waves(vec2 p,float t) {
    vec2 bend=vec2(dot(p,vec2(.73,.36)),dot(p,vec2(-.39,1.07)));
    vec2 flow=p+.43*sin(bend.yx+vec2(t*.43,-t*.39))
      +.084*sin(3.17*bend+vec2(-t*.68,t*.53));
    float gust=.64+.36*sin(bend.x*.57-t*.37)*cos(bend.y*.46+t*.31);
    vec2 grad=ripple(flow,vec2(.7,.714),2.7,-1.45,t)*.014
      +ripple(flow,vec2(.95,-.312),5.86,2.08,t)*.022
      +ripple(flow,vec2(.36,.93),13.52,-4.22,t)*.034
      +ripple(flow,vec2(-.18,.979),26.3,-5.77,t)*.029
      +ripple(flow,vec2(.86,.51),38.11,5.42,t)*.013;
    return grad*gust;
  }
  vec3 pond(vec2 p, float level, vec2 grad, vec3 reflection, float reflected, float bank) {
    vec3 V=normalize(cameraPosition-vec3(p.x,level,p.y));
    vec3 N=normalize(vec3(grad.x,1.,grad.y));
    float edge=pow(1.-clamp(dot(V,N),0.,1.),3.);
    vec3 R=reflect(-V,N);
    float glint=max(0.,dot(R,normalize(vec3(-.635,.615,-.47))));
    vec3 sky=mix(vec3(.53,.68,.68),vec3(.124,.38,.63),smoothstep(.0,.62,R.y));
    vec3 deep=mix(vec3(.033,.139,.128),vec3(.088,.202,.127),bank);
    vec3 base=mix(deep,sky,.12+.28*edge);
    vec3 water=mix(base,reflection*.88,reflected*(.28+.46*edge));
    float flash=pow(glint,46.)*.19+pow(glint,257.)*.84;
    water+=vec3(.016,.037,.044)*(.5+grad.y*5.)+vec3(1.,.92,.69)*flash/(1.+.78*flash);
    return water*(1.-bank*.34);
  }
`;

export function bankShade(outline) {
  // The local rectangle is just larger than the surveyed east lake.
  const map = canvasMap(512, 384, (g) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 512, 384);
    g.scale(4, 4);
    g.translate(-414, -96);
    g.beginPath();
    for (const [x, z] of outline) g.lineTo(x, z);
    g.closePath();
    g.lineJoin = 'round';
    for (const [width, opacity] of [
      [17, 0.09],
      [10, 0.15],
      [6, 0.22],
      [3, 0.4],
      [1.2, 0.8],
    ]) {
      g.strokeStyle = 'rgba(255,255,255,' + opacity + ')';
      g.lineWidth = width;
      g.stroke();
    }
  });
  map.colorSpace = T.NoColorSpace;
  return map;
}

export function spray(g, clock) {
  const rng = randomSource(20971),
    coords = [],
    parameters = [];
  // With a fixed gravity, higher arcs have a longer travel time. The
  // droplet phase wraps back to the corresponding nozzle, not a flat loop.
  for (let j = 0; j < 12; j++)
    for (let i = 0; i < 94; i++) {
      const a = (j * TAU) / 12;
      const radius = j % 2 ? 5.83 : 7.24,
        h = (j % 2 ? 3.86 : 2.13) * (1 + (rng() - 0.5) * 0.091);
      coords.push(Math.sin(a), Math.cos(a), h);
      parameters.push(radius, (i + rng()) / 94, rng() - 0.5, rng());
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  geo.setAttribute('jet', new T.Float32BufferAttribute(parameters, 4));
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 2, 0), 10);
  const mat = new T.ShaderMaterial({
    uniforms: { clock },
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float clock; attribute vec4 jet; varying float spark;
      void main(){
        float phase=fract(jet.y+clock/sqrt(8.*position.z/9.81));
        vec2 plane=position.xy*(.69+jet.x*phase)+vec2(position.y,-position.x)*jet.z*(.106+phase*phase*.47);
        float y=.698+4.*phase*(1.-phase)*position.z;
        vec4 view=modelViewMatrix*vec4(plane.x,y,plane.y,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp((.76+jet.w)*94./max(1.,-view.z),1.2,6.2);
        spark=.53+jet.w*.47;
      }`,
    fragmentShader: `varying float spark;
      void main(){
        float a=1.-smoothstep(.23,.5,length(gl_PointCoord-vec2(.5)));
        gl_FragColor=vec4(vec3(.69,.91,.99)*spark,a*.77);
        #include <colorspace_fragment>
      }`,
  });
  const drops = new T.Points(geo, mat);
  drops.name = '岭南喷泉水珠';
  g.add(drops);

  // Each jet lands at the end of its own arc. The ripples expand on the
  // basin, fading before the stone coping. A single instanced draw handles
  // all twelve nozzles, independent of the number of drops.
  const rings = new T.InstancedMesh(
    new T.PlaneGeometry(2.12, 2.12),
    new T.ShaderMaterial({
      uniforms: { clock },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 pool;
        varying float phase;
        void main() {
          pool = uv*2.-1.;
          phase = dot(instanceMatrix[3].xz,vec2(3.92,2.55));
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader: `uniform float clock;
        varying vec2 pool;
        varying float phase;
        void main() {
          float r=length(pool);
          float fade=1.-smoothstep(.64,1.,r);
          float angle=atan(pool.y,pool.x);
          float wave=r+.019*sin(angle*5.+phase+clock*2.1)+.015*cos(angle*9.-clock*1.9);
          float crest=pow(.5+.5*cos(24.*wave-9.*clock+phase),6.);
          float foam=(1.-smoothstep(.09,.41,r))*(.77+.21*sin(11.*angle-9.*clock));
          float opacity=(.54*crest+foam)*fade;
          gl_FragColor=vec4(.76,.94,.92,clamp(opacity,0.,.87));
          #include <colorspace_fragment>
        }`,
    }),
    12
  );
  const pose = new T.Object3D();
  pose.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12,
      r = i % 2 ? 6.53 : 7.94;
    pose.position.set(r * Math.sin(a), 0.657, r * Math.cos(a));
    pose.updateMatrix();
    rings.setMatrixAt(i, pose.matrix);
  }
  rings.name = '岭南喷泉水环';
  g.add(rings);
}

export function lilies(parent) {
  // Several small rafts along the shallows, leaving the deep centre and
  // the flight corridor open. All pads and petals are static geometry, so
  // the normal campus bake can merge them without per-flower draw calls.
  const random = randomSource(475);
  const pad = new T.CircleGeometry(1, 18, 0.22, TAU - 0.44);
  const pos = pad.attributes.position;
  for (let i = 1; i < pos.count; i++) {
    const a = Math.atan2(pos.getY(i), pos.getX(i));
    pos.setZ(i, 0.034 + 0.039 * Math.cos(3 * a) + 0.02 * Math.sin(7 * a));
  }
  pad.computeVertexNormals();
  const petal = new T.SphereGeometry(1, 6, 4);
  const palette = [0x618846, 0x609447, 0x3c763e, 0x527f34, 0x779945];
  for (const [x, z, spread, n] of [
    [431, 131, 2.9, 10],
    [432, 150, 3.23, 11],
    [443, 163, 3.6, 14],
    [454, 164, 2.1, 9],
    [473, 163, 2.7, 8],
    [482, 165, 2.75, 13],
    [493, 165, 3.31, 10],
    [502, 169, 2.27, 7],
    [511, 159, 3.09, 14],
    [519, 152, 2.94, 12],
    [517, 140, 2.62, 7],
    [486, 118, 3.68, 14],
    [457, 122, 3.36, 11],
    [445, 124, 2.55, 8],
    [439, 137, 1.87, 9],
    [447, 132, 2.64, 10],
    [491, 151, 2.41, 8],
    [501, 145, 2.37, 12],
  ]) {
    const phase = random() * TAU;
    for (let i = 0; i < n; i++) {
      const a = phase + i * 2.39996;
      const d = spread * Math.sqrt((i + 0.42) / n);
      const u = x + Math.sin(a) * d,
        v = z + Math.cos(a) * d * 0.76;
      const size = 0.185 + random() * 0.214;
      const leaf = mesh(parent, pad, palette[i % palette.length], u, -0.026 + random() * 0.014, v);
      leaf.rotation.set(-Math.PI / 2 + 0.016, a, 0, 'YXZ');
      leaf.scale.set(size, size * (0.84 + random() * 0.16), size);
      if (i !== 1 && (i !== 6 || n <= 10)) continue;
      const flower = group(parent, u - 0.09, 0.023, v + 0.071, a);
      const scale = 0.67 + random() * 0.45;
      flower.scale.setScalar(scale);
      for (let j = 0; j < 12; j++) {
        const inner = j >= 7;
        const head = group(flower, 0, 0, 0, j * 2.39996);
        const part = mesh(
          head,
          petal,
          inner ? 0xffd6d7 : j % 2 ? 0xf998b2 : 0xe97998,
          0,
          inner ? 0.083 : 0.043,
          inner ? 0.059 : 0.099
        );
        part.scale.set(inner ? 0.043 : 0.061, 0.025, inner ? 0.091 : 0.134);
        part.rotation.x = inner ? -1.02 : -0.46;
      }
      drum(flower, 0xf5c354, 0, 0.104, 0, 0.048, 0.108, 8);
    }
  }
}
