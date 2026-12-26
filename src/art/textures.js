import * as T from 'three';

// Decode once. Track rebuilds can dispose their own texture wrappers without
// invalidating the source pixels retained for the other circuit.
export const images = Object.create(null);
export async function decodeTextures(pack) {
  await Promise.all(
    Object.entries(pack).map(async ([id, src]) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      images[id] = img;
    })
  );
}

export function repeatPhoto(id, u = 1, v = u) {
  const tex = new T.Texture(images[id]);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(u, v);
  tex.anisotropy = 4;
  if (!id.endsWith('Normal') && !id.endsWith('Alpha')) tex.colorSpace = T.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// A real scan provides leaf edges and veins. The canopy's individual
// instance colours supply the species and sun-to-shade variation.
const cutouts = new Map();
export function cutout(id, grey = false) {
  const key = id + (grey ? '-mask' : '');
  if (cutouts.has(key)) return cutouts.get(key);
  const img = images[id];
  const canvas = document.createElement('canvas');
  const w = (canvas.width = img.width),
    h = (canvas.height = img.height);
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.drawImage(images[id + 'Alpha'], 0, 0, w, h);
  const alpha = g.getImageData(0, 0, w, h).data;
  g.drawImage(img, 0, 0, w, h);
  const rgba = g.getImageData(0, 0, w, h);
  const a = rgba.data;
  for (let k = 0; k < a.length; k += 4) {
    a[k + 3] = alpha[k];
    if (grey) {
      const value = 67 + a[k + 1] * 1.42;
      a[k] = a[k + 1] = a[k + 2] = value;
    }
  }
  g.putImageData(rgba, 0, 0);
  cutouts.set(key, canvas);
  return canvas;
}
