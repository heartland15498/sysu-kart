import * as T from 'three';
import { canvasMap, block, drum, group } from './primitives.js';
import { randomSource } from '../course.js';
import { repeatPhoto } from './textures.js';

const covers = new Map();
let tiles;

// Dark glaze between the raised ridges, warm reflected light on the lip.
// One 2 m tile repeat is shared by the old halls. Use a lighting normal
// for the corrugation, preserving the actual curved silhouette of the roof.
function roofMaps() {
  const rnd = randomSource(21239);
  const size = 512;
  const values = new Float32Array(64).map(() => 0.84 + rnd() * 0.12);
  function map(normals) {
    const tex = canvasMap(
      size,
      size,
      (g) => {
        const frame = g.createImageData(size, size);
        const a = frame.data;
        for (let y = 0; y < size; y++)
          for (let x = 0; x < size; x++) {
            const j = (y * size + x) * 4;
            const u = (x % 64) / 64,
              v = (y % 64) / 64;
            const corrugation = Math.cos(u * 2 * Math.PI),
              lip = Math.pow(v, 13);
            if (normals) {
              const nx = Math.sin(u * 2 * Math.PI) * 0.39,
                ny = lip * 0.57;
              a[j] = 128 + 127 * nx;
              a[j + 1] = 128 + 127 * ny;
              a[j + 2] = 128 + 127 * Math.sqrt(1 - nx * nx - ny * ny);
            } else {
              const tone = values[Math.floor(y / 64) * 8 + Math.floor(x / 64)];
              const c =
                230 * tone +
                14 * corrugation +
                lip * 16 +
                (rnd() - 0.5) * 21 -
                (v < 0.055 ? 59 : 0) -
                (u < 0.035 ? 31 : 0);
              a[j] = c;
              a[j + 1] = c + 7;
              a[j + 2] = c + 4;
            }
            a[j + 3] = 255;
          }
        g.putImageData(frame, 0, 0);
      },
      true
    );
    if (normals) tex.colorSpace = T.NoColorSpace;
    return tex;
  }
  return { map: map(false), normalMap: map(true) };
}

export function glazedRoof(color) {
  if (!covers.has(color)) {
    tiles ??= roofMaps();
    const mat = new T.MeshPhongMaterial({
      ...tiles,
      color,
      side: T.DoubleSide,
      normalScale: new T.Vector2(0.94, 0.79),
      shininess: 34,
      specular: 0x586359,
    });
    mat.color.multiplyScalar(1.23);
    covers.set(color, mat);
  }
  return covers.get(color);
}

// Keep the course-side silhouette low. Service rooms sit back from the
// parapet and the tile repeat follows the length of each individual slope.
export function roofDetails(g, w, d, tiled, rand) {
  if (tiled) {
    const rise = Math.min(d * 0.21, 4.2);
    const cover = Math.hypot(d / 2 + 0.5, rise);
    const mat = glazedRoof(0x356c5f);
    for (const side of [-1, 1]) {
      const panel = block(g, mat, 0, rise * 0.5, side * (d / 4 + 0.25), w + 0.99, 0.32, cover);
      panel.castShadow = panel.receiveShadow = true;
      panel.rotation.x = side * Math.atan2(rise, d / 2 + 0.5);
      const uv = panel.geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, (uv.getX(i) * (w + 1)) / 2.26, (uv.getY(i) * cover) / 2.12);
      block(g, 0x254741, 0, -0.12, side * (d / 2 + 0.51), w + 1.2, 0.18, 0.17);
    }
    block(g, 0x508980, 0, rise, 0, w + 1.48, 0.36, 0.52);
    return;
  }
  block(g, 0xa9a299, 0, 0.09, 0, w + 0.78, 0.39, d + 0.78);
  const pale = 0xd1c7b4;
  for (const side of [-1, 1]) {
    block(g, pale, 0, 0.464, (side * d) / 2, w + 0.29, 0.43, 0.18);
    block(g, pale, (side * w) / 2, 0.464, 0, 0.18, 0.43, d);
  }
  if (w < 14 || d < 8) return;
  const cabin = group(g, w * (rand() - 0.5) * 0.55, 0, d * (rand() - 0.5) * 0.45);
  block(cabin, 0xb8ac98, 0, 1.45, 0, 4.7, 2.52, 3.29);
  block(cabin, 0xd1c7b4, 0, 2.78, 0, 5.22, 0.21, 3.7);
  block(cabin, 0x576864, 0.83, 1.42, 1.65, 1.21, 2.18, 0.05);
  for (const x of [-1.5, -1, -0.5]) block(cabin, 0x485558, x, 2.02, 1.652, 0.34, 0.39, 0.084);
  if (w < 22 || d < 10) return;
  for (let i = 0; i < Math.min(4, Math.floor(d / 4.6)); i++) {
    const machine = group(g, (cabin.position.x > 0 ? -1 : 1) * (w / 2 - 3), 0.29, d * 0.32 - 2.41 * i);
    block(machine, 0x686f6d, 0, 0.124, 0, 2.68, 0.26, 1.84);
    block(machine, 0xc4c2b7, 0, 0.72, 0, 2.38, 1.15, 1.53);
    for (const x of [-0.54, 0.54]) {
      drum(machine, 0x5d6667, x, 1.306, 0, 0.461, 0.05, 9);
      drum(machine, 0xa1a19a, x, 1.349, 0, 0.147, 0.044, 7);
    }
  }
}

function boxwood() {
  const rnd = randomSource(377);
  return canvasMap(
    512,
    512,
    (g) => {
      g.fillStyle = '#525b4a';
      g.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 5300; j++) {
        const x = rnd() * 512,
          y = rnd() * 512,
          r = 3 + 8 * rnd(),
          a = rnd() * Math.PI;
        const c = Math.floor(87 + rnd() * 166);
        for (let i = -1; i <= 1; i++)
          for (let k = -1; k <= 1; k++) {
            const u = x + 512 * i,
              v = y + 512 * k;
            if (u < -14 || u > 526 || v < -14 || v > 526) continue;
            g.fillStyle = 'rgba(36,43,26,.62)';
            g.beginPath();
            g.ellipse(u + 0.8, v + 1.7, r, r * 0.55, a, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = 'rgb(' + c + ',' + (c + 5) + ',' + c * 0.89 + ')';
            g.beginPath();
            g.ellipse(u, v, r, r * 0.51, a, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = '#f9ffcf57';
            g.lineWidth = 0.75;
            g.beginPath();
            g.moveTo(u, v);
            g.lineTo(u + Math.cos(a) * r, v + Math.sin(a) * r);
            g.stroke();
          }
      }
    },
    true
  );
}

// The batch shares a material, so a single projected finish covers adjacent
// pieces of the same stone plinth without adding one draw call per block.
export function weatherCampus(cells) {
  const used = new Set();
  const rock = repeatPhoto('concrete'),
    leaf = boxwood();
  for (const cell of cells.children) {
    const m = cell.material;
    if (!m.isMeshLambertMaterial || used.has(m)) continue;
    used.add(m);
    m.onBeforeCompile = (shader) => {
      shader.uniforms.limeStone = { value: rock };
      shader.uniforms.hedgeMap = { value: leaf };
      shader.vertexShader =
        'varying vec3 finishPos; varying vec3 finishNormal;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        finishPos=(modelMatrix*vec4(transformed,1.)).xyz;
        finishNormal=normalize(mat3(modelMatrix)*objectNormal);
        #include <project_vertex>
      `
        );
      shader.fragmentShader =
        'varying vec3 finishPos; varying vec3 finishNormal;uniform sampler2D limeStone;uniform sampler2D hedgeMap;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          vec3 tone=diffuseColor.rgb;
          vec3 w=abs(finishNormal);
          w=w*w*w*w;
          w/=max(.0001,w.x+w.y+w.z);
          float green = step(tone.r*1.22+.01,tone.g)*step(tone.b*1.52+.006,tone.g);
          vec2 uv = finishPos.xz + vec2(.78,-.89)*finishPos.y;
          float speckle=texture2D(limeStone,uv*.37).g;
          float amount=clamp(.68+1.62*speckle,.72,1.42);
          // A softer mottled patina close to the foot of walls.
          float aged=smoothstep(-.18,1.04,finishPos.y+speckle*.62);
          diffuseColor.rgb*=mix(.68,1.,aged)*mix(1.,amount,.73);
          if(green>.5){
            vec3 p=finishPos*.86;
            float detail=texture2D(hedgeMap,p.zy).g*w.x+texture2D(hedgeMap,p.xz).g*w.y+texture2D(hedgeMap,p.xy).g*w.z;
            diffuseColor.rgb *= clamp(.38+1.87*detail,.37,2.19);
          }
        `
        );
    };
    m.customProgramCacheKey = () => 'campus-stone-v1';
  }
}
