import * as T from 'three';
import { repeatPhoto } from './textures.js';
import { randomSource } from '../course.js';
import { canvasMap, TAU } from './primitives.js';

// A small map of sky exposure keeps pavements, grass, and stone paths on the same
// lighting model even with real-time shadows disabled. The tile is local, never fetched.
export function gardenLight(data, trees) {
  const random = randomSource(1905);
  const field = canvasMap(2048, 2048, (g) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 2048, 2048);
    g.scale(2048 / 1810, 2048 / 1540);
    g.translate(945, 770);
    function shade(x, z, r, power) {
      const grad = g.createRadialGradient(x, z, 0, x, z, r);
      grad.addColorStop(0, 'rgba(0,0,0,' + power + ')');
      grad.addColorStop(0.42, 'rgba(0,0,0,' + power * 0.6 + ')');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(x - r, z - r, 2 * r, 2 * r);
    }
    for (const poly of data.buildings) {
      g.beginPath();
      for (const [x, z] of poly) g.lineTo(x, z);
      g.closePath();
      for (const [w, a] of [
        [12, 0.08],
        [6, 0.14],
        [2.8, 0.24],
        [1, 0.32],
      ]) {
        g.lineJoin = 'round';
        g.strokeStyle = 'rgba(0,0,0,' + a + ')';
        g.lineWidth = w;
        g.stroke();
      }
    }
    for (const [x, z] of trees) {
      shade(x + 1.37, z + 0.82, 12 + random() * 5.1, 0.32);
      shade(x, z, 4.7, 0.42);
      shade(x, z, 1.9, 0.59);
      for (let j = 0; j < 9; j++) {
        const a = TAU * random(),
          r = random() * 6.8;
        shade(x + Math.sin(a) * r, z + Math.cos(a) * r, 1.65 + random() * 3.2, 0.136);
      }
    }
  });
  const splashes = canvasMap(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#474747';
      g.fillRect(0, 0, w, h);
      const stamp = (x, y, r, o) => {
        for (let j = -1; j < 2; j++)
          for (let k = -1; k < 2; k++) {
            const a = x + w * j,
              b = y + h * k;
            if (a < -r || b < -r || a > w + r || b > h + r) continue;
            const grad = g.createRadialGradient(a, b, 0, a, b, r);
            grad.addColorStop(0, 'rgba(255,255,255,' + o + ')');
            grad.addColorStop(0.53, 'rgba(255,255,255,' + o * 0.7 + ')');
            grad.addColorStop(1, 'rgba(255,255,255,0)');
            g.fillStyle = grad;
            g.fillRect(a - r, b - r, 2 * r, 2 * r);
          }
      };
      for (let j = 0; j < 115; j++) {
        const x = random() * 512,
          y = random() * 512;
        stamp(x, y, 22 + random() * 35, 0.23);
        for (let k = 0; k < 32; k++) {
          const a = random() * TAU,
            r = random() ** 0.62 * 52;
          stamp(x + r * Math.cos(a), y + r * Math.sin(a) * 0.67, random() * 9 + 0.7, random() * 0.89);
        }
      }
    },
    true
  );
  field.colorSpace = splashes.colorSpace = T.NoColorSpace;
  const verge = repeatPhoto('verge');
  const installed = new WeakSet();
  function use(m) {
    // Transparent bridge panels have a separate opacity shader and no
    // Lambert ground pass. Leave their per-route blend intact.
    if (!m || m.isMeshBasicMaterial || installed.has(m)) return;
    installed.add(m);
    const lawn = m.userData.lawn === true;
    m.onBeforeCompile = (shader) => {
      if (lawn) {
        shader.uniforms.vergeTexture = { value: verge };
        // Both the lawn plane and individual surveyed polygons use metre UVs.
        // Rotate the second octave so the grass has no visible square repeat.
        shader.fragmentShader =
          'uniform sampler2D vergeTexture;\n' +
          shader.fragmentShader.replace(
            '#include <map_fragment>',
            `
            vec2 turfUv=groundPosition*0.201;
            vec2 turnUv=mat2(.8,-.6,.6,.8)*turfUv;
            vec3 dry=texture2D(vergeTexture,turnUv*1.76).rgb*vec3(.52,.51,.52);
            vec3 blades=texture2D(map,turfUv).rgb;
            vec3 patches=texture2D(map,turnUv*.173).rgb;
            float fertility=texture2D(sunPatchMap,turnUv*.064).r;
            diffuseColor.rgb *= (blades*.69 + patches*.31) * vec3(.92,1.03,.98);
            diffuseColor.rgb = mix(diffuseColor.rgb, dry*vec3(.88,1.26,.8),smoothstep(.41,.68,fertility)*.69);
          `
          );
      }
      shader.uniforms.exposureMap = { value: field };
      shader.uniforms.sunPatchMap = { value: splashes };
      shader.vertexShader =
        'varying vec2 groundPosition;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
       vec4 localGround=vec4(transformed,1.);
       #ifdef USE_INSTANCING
       localGround=instanceMatrix*localGround;
       #endif
       groundPosition=(modelMatrix*localGround).xz;
       #include <project_vertex>
      `
        );
      shader.fragmentShader =
        'varying vec2 groundPosition;uniform sampler2D exposureMap;uniform sampler2D sunPatchMap;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec2 exposureUV=(groundPosition+vec2(945.,770.))/vec2(1810.,1540.);
        float occlusion=1.-texture2D(exposureMap,vec2(exposureUV.x,1.-exposureUV.y)).r;
        float sun=texture2D(sunPatchMap,groundPosition/22.).r;
        float haze=texture2D(sunPatchMap,groundPosition/47.23).r;
        float specks=smoothstep(.44,.87,sun*.77+haze*.23);
        vec3 tint=mix(vec3(.43,.515,.62),vec3(1.61,1.46,1.16),specks);
        diffuseColor.rgb*=mix(vec3(1.),tint,clamp(occlusion*1.51,0.,1.));
      `
        );
    };
    m.customProgramCacheKey = () => (lawn ? 'campus-turf-v3' : 'campus-ground-v3');
    m.needsUpdate = true;
  }
  return {
    use,
    dispose() {
      field.dispose();
      splashes.dispose();
      verge.dispose();
    },
  };
}
