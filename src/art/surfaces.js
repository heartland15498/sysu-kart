import * as T from 'three';
import { canvasMap } from './primitives.js';
import { randomSource } from '../course.js';
import { waterLight } from './water.js';
import { images, repeatPhoto } from './textures.js';

// The centre strip of the aggregate scan has no tar repair seams. Use
// identical source rectangles for the colour and surface normal so they
// still agree at road level without painting a black line every few metres.
function asphaltGrain(g, image, size) {
  const rnd = randomSource(8147);
  const step = size / 6;
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 6; j++) {
      const x = 0.174 + rnd() * 0.047,
        y = 0.056 + rnd() * 0.578;
      g.drawImage(
        image,
        x * image.width,
        y * image.height,
        0.273 * image.width,
        0.273 * image.height,
        i * step,
        j * step,
        step,
        step
      );
    }
}

// A single UV span covers the driving surface. The bright paving continues
// to the outside drains so the inner pair of seams no longer reads as a kerb.
export function pavingMaterial(kind = 'stone') {
  const stone = kind === 'stone',
    asphalt = kind === 'asphalt';
  const rnd = randomSource(1107);
  const repeats = stone ? 4 : 3;
  const map = canvasMap(
    1536,
    1536,
    (g, w, h) => {
      g.fillStyle = stone ? '#dadfdd' : asphalt ? '#918f8a' : '#d0d1d0';
      g.fillRect(0, 0, w, h);
      const tile = w / repeats;
      g.globalAlpha = stone ? 0.61 : asphalt ? 0.8 : 0.62;
      if (asphalt) asphaltGrain(g, images.asphalt, w);
      else
        for (let i = 0; i < repeats; i++)
          for (let j = 0; j < repeats; j++) g.drawImage(images[kind], i * tile, j * tile, tile, tile);
      g.globalAlpha = 1;
      // Subtle stone-to-stone value variation, avoiding a large tiling pattern.
      if (stone) {
        for (let i = 0; i < 12; i++)
          for (let j = 0; j < 12; j++) {
            const x = 128 * i,
              y = 128 * j;
            g.fillStyle = ['#ffeac209', '#f8f4df10', '#4040440a', '#4155610c', '#31312d07'][
              Math.floor(rnd() * 5)
            ];
            g.fillRect(x + 1, y + 1, 126, 126);
            g.fillStyle = '#3d3b3640';
            g.fillRect(x, y, 1.7, 128);
            g.fillRect(x, y, 128, 1.7);
            g.fillStyle = '#fff9e929';
            g.fillRect(x + 2, y + 2, 124, 1.5);
          }
      } else if (!asphalt) {
        for (let i = 0; i < 2; i++) {
          g.fillStyle = '#534e472d';
          g.fillRect(0, (h * i) / 2, w, 1.95);
          g.fillStyle = '#fff4dc29';
          g.fillRect(0, (h * i) / 2 + 3, w, 1.58);
        }
      }
      for (let e = 0; e < 2; e++) {
        g.save();
        if (e) {
          g.translate(w, h);
          g.rotate(Math.PI);
        }
        // A narrow granite sill, its expansion joints and a cast iron grate.
        g.fillStyle = asphalt ? '#cbc6ae8a' : '#66645d36';
        g.fillRect(0, 0, 47, h);
        g.fillStyle = '#403f3966';
        g.fillRect(44, 0, 2.4, h);
        g.fillStyle = '#edeacc6c';
        g.fillRect(46.4, 0, 1.3, h);
        for (let j = 0; j < 8; j++) {
          g.fillStyle = '#2c2d296e';
          g.fillRect(0, (j * h) / 8, 46, 2.58);
        }
        const shade = g.createLinearGradient(0, 0, 168, 0);
        shade.addColorStop(0, '#24241d42');
        shade.addColorStop(1, '#53432500');
        g.fillStyle = shade;
        g.fillRect(0, 0, 168, h);
        for (let i = 0; i < 1430; i++) {
          const x = 10 + rnd() ** 3 * 120;
          g.fillStyle = ['#432c186e', '#654b2638', '#6e725633', '#d2a0572f'][i % 4];
          g.fillRect(x, rnd() * h, 0.7 + rnd() * 2.2, 1 + rnd() * 4.3);
        }
        g.translate(16, 557);
        g.fillStyle = '#3c3934';
        g.fillRect(0, 0, 68, 126);
        g.fillStyle = '#737069';
        g.fillRect(2, 2, 64, 122);
        g.fillStyle = '#45433e';
        g.fillRect(4, 4, 60, 118);
        for (let j = 0; j < 12; j++)
          for (let k = 0; k < 2; k++) {
            g.fillStyle = '#171d1e';
            g.fillRect(9 + 27 * k, 10 + j * 9, 23, 5.4);
            g.fillStyle = '#8e897c';
            g.fillRect(9 + 27 * k, 15 + j * 9, 23, 0.94);
          }
        g.restore();
      }
    },
    true
  );
  map.anisotropy = 8;
  const normalMap = asphalt
    ? canvasMap(768, 768, (g, w) => asphaltGrain(g, images.asphaltNormal, w), true)
    : repeatPhoto(kind + 'Normal', repeats);
  if (asphalt) normalMap.colorSpace = T.NoColorSpace;
  const relief = stone ? 0.74 : 0.53;
  return new T.MeshPhongMaterial({
    map,
    normalMap,
    normalScale: new T.Vector2(relief, relief),
    specular: stone ? 0x25282b : 0x171819,
    shininess: stone ? 21 : 12,
    vertexColors: true,
    side: T.DoubleSide,
  });
}

export function grassMaterial() {
  const grass = repeatPhoto('grass', 440);
  const material = new T.MeshLambertMaterial({ map: grass });
  material.color.setRGB(0.83, 1.96, 0.85);
  material.userData.lawn = true;
  return material;
}

// A 4 × 4 bay atlas breaks up long repeated walls. Its alpha channel
// masks the glass shader. Piers, sills and closed blinds remain opaque.
export function facadeMap(kind) {
  const rand = randomSource(1178 + kind * 771);
  const tex = canvasMap(
    1024,
    1024,
    (g, w, h) => {
      const brick = kind === 0 || kind === 3;
      g.fillStyle = ['#bd7761', '#d8c9a5', '#dfd9c9', '#ce805d'][kind];
      g.fillRect(0, 0, w, h);
      g.globalAlpha = brick ? 0.43 : 0.19;
      for (let x = 0; x < 6; x++)
        for (let y = 0; y < 6; y++)
          g.drawImage(brick ? images.brick : images.concrete, (w * x) / 6, (h * y) / 6, w / 6 + 1, h / 6 + 1);
      g.globalAlpha = 1;
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) {
          g.save();
          g.translate(256 * i, 256 * j);
          const width = [153, 177, 163, 184][kind],
            x0 = 128 - width * 0.5,
            top = 53;
          const trim = ['#b59077', '#e3dcc9', '#d8d5c8', '#ddb697'][kind];
          g.fillStyle = rand() > 0.5 ? '#f8ffec07' : '#34291f08';
          g.fillRect(0, 0, 256, 256);
          const cornice = g.createLinearGradient(0, 0, 0, 56);
          cornice.addColorStop(0, '#3b2b2381');
          cornice.addColorStop(1, '#382c2000');
          g.fillStyle = cornice;
          g.fillRect(0, 0, 256, 57);
          g.fillStyle = trim;
          g.fillRect(0, 0, 256, 6);
          // Weathering is concentrated under the sill and rain channels.
          for (let k = 0; k < 32; k++) {
            const u = rand() * width + x0,
              v = 195 + rand() * 9;
            const stain = g.createLinearGradient(u, v, u, v + 12 + rand() * 44);
            stain.addColorStop(0, '#30272125');
            stain.addColorStop(1, '#4a392000');
            g.fillStyle = stain;
            g.fillRect(u, v, rand() * 3 + 1, 52);
          }
          g.fillStyle = '#462c2266';
          g.fillRect(x0 - 9, top - 5, width + 18, 161);
          g.fillStyle = trim;
          g.fillRect(x0 - 7, top - 8, width + 14, 157);
          g.fillStyle = '#382f2a';
          g.fillRect(x0 - 1, top - 1, width + 2, 140);
          const c = rand(),
            light = rand();
          const glass = g.createLinearGradient(0, top, 45, top + 142);
          glass.addColorStop(0, c < 0.25 ? '#1a282a' : '#2c4047');
          glass.addColorStop(0.61, c < 0.25 ? '#34474d' : '#54686f');
          glass.addColorStop(1, light > 0.66 ? '#778886' : '#3e5556');
          g.fillStyle = glass;
          g.fillRect(x0 + 3, top + 4, width - 6, 132);
          // Different curtain positions and a few tilted ventilation windows.
          if (c > 0.3) {
            const length = (width - 12) * (0.1 + 0.52 * rand());
            const edge = rand() > 0.48 ? x0 + 5 : x0 + width - length - 5;
            g.fillStyle = ['#aaab9f83', '#95b3bc72', '#a2aa9aa6', '#e2ccb57e'][kind];
            g.fillRect(edge, top + 32, length, 104);
            g.fillStyle = '#15252848';
            for (let k = 1; k < length - 2; k += 6) g.fillRect(edge + k, top + 32, 2, 104);
          }
          g.globalCompositeOperation = 'destination-out';
          g.fillStyle = 'rgba(0,0,0,' + (0.41 + rand() * 0.21) + ')';
          g.fillRect(x0 + 3, top + 3, width - 6, 133);
          g.globalCompositeOperation = 'source-over';
          const rail = kind === 0 ? '#493c32' : '#d4d3c5';
          g.fillStyle = rail;
          for (let k = 0; k <= 4; k++) g.fillRect(x0 + (k * width) / 4 - 2, top, 4, 139);
          for (const y of [55, 83, 188]) g.fillRect(x0 - 1, y, width + 2, 4);
          if (kind === 0 || kind === 1) g.fillRect(x0, 146, width, 3);
          if (light > 0.54) {
            const x = x0 + (width / 4) * Math.floor(rand() * 4);
            g.fillStyle = '#18282b';
            g.fillRect(x + 2, 57, width / 4 - 4, 24);
            g.fillStyle = '#869ba0';
            g.fillRect(x, 61, width / 4, 19);
            g.fillStyle = rail;
            g.fillRect(x, 78, width / 4, 3);
          }
          g.fillStyle = '#38271e66';
          g.fillRect(x0 - 6, 199, width + 22, 11);
          g.fillStyle = '#e3d9bf';
          g.fillRect(x0 - 11, 193, width + 22, 7);
          g.fillStyle = '#827665';
          g.fillRect(x0 - 11, 200, width + 22, 3);
          g.restore();
        }
    },
    true
  );
  tex.repeat.set(0.25, 0.25);
  return tex;
}

export function kartShadow() {
  return canvasMap(192, 224, (g, w, h) => {
    g.translate(w / 2, h / 2);
    g.scale(w / 2.96, h / 3.49);
    function spot(x, z, a, b, strength) {
      g.save();
      g.translate(x, z);
      g.scale(a, b);
      const shade = g.createRadialGradient(0, 0, 0.04, 0, 0, 1);
      shade.addColorStop(0, 'rgba(15,17,25,' + strength + ')');
      shade.addColorStop(0.56, 'rgba(24,24,32,' + strength * 0.78 + ')');
      shade.addColorStop(1, 'rgba(37,37,49,0)');
      g.fillStyle = shade;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    spot(0, 0, 1.48, 1.73, 0.68);
    spot(0, 0, 0.97, 1.33, 0.55);
    for (const x of [-0.806, 0.806]) for (const z of [-0.675, 0.662]) spot(x, z, 0.37, 0.43, 0.77);
  });
}

export function waterMaterial(time) {
  return new T.ShaderMaterial({
    uniforms: { time },
    vertexShader: `varying vec3 pos;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      pos=p.xyz;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `varying vec3 pos;
    uniform float time;
    ${waterLight}
    void main() {
      vec3 c=pond(pos.xz,pos.y,waves(pos.xz,time),vec3(0.),0.,0.);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  });
}
