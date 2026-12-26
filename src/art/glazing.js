import * as T from 'three';
import { images, cutout } from './textures.js';
import { randomSource } from '../course.js';

// Historic windows and the curved lakefront use the same glass pass.
// Vertex colours retain their individual tints after the static bake.
const palette = new Map();
export function pane(color) {
  if (!palette.has(color)) {
    const m = new T.MeshLambertMaterial({ color });
    m.userData.glass = true;
    palette.set(color, m);
  }
  return palette.get(color);
}

let reflection;
function environment() {
  if (reflection) return reflection;
  // A local reflection panorama, including the tree line, is much cheaper
  // than a cube capture on every façade. The direction is per fragment.
  const rand = randomSource(14862);
  const sky = document.createElement('canvas');
  const g = sky.getContext('2d');
  sky.width = 2048;
  sky.height = 768;
  g.drawImage(images.sky, 0, 0, 2048, 768, 0, 0, 2048, 768);
  const horizon = g.createLinearGradient(0, 240, 0, 742);
  horizon.addColorStop(0, '#89bacc41');
  horizon.addColorStop(0.5, '#d8ecf6b3');
  horizon.addColorStop(0.59, '#948475');
  horizon.addColorStop(1, '#5e624e');
  g.fillStyle = horizon;
  g.fillRect(0, 240, 2048, 528);
  // Large ground-floor windows expose more of the reflected tree line.
  // A broken silhouette leaves patches of reflected sky between branches.
  const leaf = cutout('pinnate');
  for (let i = 0; i < 47; i++) {
    const x = (i * sky.width) / 47 + 26 * rand(),
      y = 399 + rand() * 47;
    const spread = 31 + rand() * 30,
      lean = (rand() - 0.5) * 41;
    const offsets = x < 180 ? [0, sky.width] : x > sky.width - 180 ? [0, -sky.width] : [0];
    for (const dx of offsets) {
      g.lineCap = 'round';
      g.strokeStyle = '#5e6456';
      g.lineWidth = 3.2 + spread * 0.05;
      g.beginPath();
      g.moveTo(x + dx, 540);
      g.lineTo(x + dx + lean * 0.37, y + 26);
      g.lineTo(x + dx + lean, y - 18);
      g.stroke();
    }
    for (let j = 0; j < 5; j++) {
      const a = 2.4 * j + i,
        size = spread * (0.63 + 0.48 * rand());
      const u = x + Math.cos(a) * spread * 0.8 + lean * 0.55,
        v = y + Math.sin(a) * spread * 0.78;
      for (const dx of offsets) {
        g.save();
        g.translate(u + dx, v);
        g.rotate(a);
        g.drawImage(leaf, 0, 0, 768, 351, -size * 1.42, -size * 0.673, 2.84 * size, 1.34 * size);
        g.restore();
      }
    }
  }
  // Soft, slightly desaturated reflections on the broad classroom glass.
  g.fillStyle = '#a4b9b32b';
  g.fillRect(0, 0, sky.width, sky.height);
  const softened = document.createElement('canvas');
  softened.width = sky.width;
  softened.height = sky.height;
  const copy = softened.getContext('2d');
  copy.filter = 'blur(1.8px)';
  for (const dx of [-sky.width, 0, sky.width]) copy.drawImage(sky, dx, 0);
  reflection = new T.CanvasTexture(softened);
  reflection.wrapS = T.RepeatWrapping;
  reflection.colorSpace = T.SRGBColorSpace;
  return reflection;
}

export function glassHighlights(m, masked = false) {
  const sky = environment();
  m.onBeforeCompile = (shader) => {
    shader.uniforms.campusMirror = { value: sky };
    shader.vertexShader =
      'varying vec3 panePoint;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      panePoint = (modelMatrix * vec4(transformed,1.)).xyz;
      #include <project_vertex>
    `
      );
    shader.fragmentShader =
      'varying vec3 panePoint; uniform sampler2D campusMirror;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 wallN = inverseTransformDirection(normal, viewMatrix);
        vec3 viewRay = normalize(panePoint - cameraPosition);
        vec3 skyRay = reflect(viewRay,wallN);
        float angle = atan(skyRay.z,skyRay.x) * .159155 + .605;
        float v = .343 + asin(clamp(skyRay.y,-1.,1.))*.4244 + (.0045 * panePoint.y);
        vec3 reflected = texture2D(campusMirror,vec2(angle,v)).rgb;
        float fresnel=pow(1.-abs(dot(wallN,viewRay)),2.);
        float influence=${masked ? 'clamp(1.75*(1.-diffuseColor.a),0.,1.)' : '1.'};
        vec3 paneLight = outgoingLight*.52 + reflected * vec3(.33,.42,.44)*(.57 + fresnel*.82);
        outgoingLight = mix(outgoingLight,paneLight,influence);
        #include <opaque_fragment>
      `
      );
  };
  m.customProgramCacheKey = () => (masked ? 'sysu-window-wall-v1' : 'sysu-window-glass-v1');
  return m;
}
