import * as T from 'three';
import { glassHighlights } from './glazing.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TAU = Math.PI * 2;
export const vector = (x, y, z) => new T.Vector3(x, y, z);
export function group(parent, x = 0, y = 0, z = 0, yaw = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  parent?.add(g);
  return g;
}

export function canvasMap(width, height, paint, repeat = false) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  paint(ctx, width, height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  if (repeat) map.wrapT = map.wrapS = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

export function label(text, background = '#103e3b', color = '#fff7d4', w = 512, h = 128, decoration) {
  return canvasMap(w, h, (ctx) => {
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 ' + Math.floor(h * 0.67) + 'px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(text, w / 2, h * 0.54, w * 0.92);
    decoration?.(ctx, w, h);
  });
}

export function paint(value, shininess = 0, options = {}) {
  if (value.isMaterial) return value;
  const props = value.isTexture ? { map: value } : { color: value };
  return shininess
    ? new T.MeshPhongMaterial({ ...props, shininess, specular: 0x424242, ...options })
    : new T.MeshLambertMaterial({ ...props, ...options });
}

export function mesh(parent, shape, color, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(shape, paint(color));
  o.position.set(x, y, z);
  parent?.add(o);
  return o;
}

export function block(parent, color, x, y, z, w, h, d, radius = 0) {
  const shape = radius ? new RoundedBoxGeometry(w, h, d, 2, radius) : new T.BoxGeometry(w, h, d);
  if (color?.userData?.masonry && !radius) {
    // Keep mortar spacing uniform on small towers and on the long sides of the halls.
    const uv = shape.attributes.uv;
    const widths = [d, d, w, w, w, w],
      heights = [h, h, d, d, h, h];
    for (let i = 0; i < 24; i++) {
      const side = Math.floor(i / 4);
      uv.setXY(i, (uv.getX(i) * widths[side]) / 4.65, (uv.getY(i) * heights[side]) / 4.65);
    }
  }
  const o = mesh(parent, shape, color, x, y, z);
  if (color?.userData?.masonry) o.castShadow = o.receiveShadow = true;
  return o;
}
export function egg(parent, color, x, y, z, w, h, d, detail = 20) {
  const o = mesh(
    parent,
    new T.SphereGeometry(1, detail, Math.max(6, Math.floor(detail * 0.67))),
    color,
    x,
    y,
    z
  );
  o.scale.set(w, h, d);
  return o;
}
export function drum(parent, color, x, y, z, r, h, count = 20, bottom = r) {
  return mesh(parent, new T.CylinderGeometry(r, bottom, h, count), color, x, y, z);
}
export function beam(parent, color, a, b, r, end = r, sides = 8) {
  const v = new T.Vector3(...b).sub(new T.Vector3(...a));
  const center = v
    .clone()
    .multiplyScalar(0.5)
    .add(new T.Vector3(...a));
  const o = drum(parent, color, center.x, center.y, center.z, end, v.length(), sides, r);
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
  return o;
}
export function pipe(parent, color, points, r, steps = 12) {
  const path = new T.CatmullRomCurve3(points.map((a) => vector(...a)));
  return mesh(parent, new T.TubeGeometry(path, steps, r, 8, false), color);
}
export function panel(parent, texture, x, y, z, w, h, yaw = 0) {
  const m = texture.isMaterial
    ? texture
    : new T.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.2 });
  const o = mesh(parent, new T.PlaneGeometry(w, h), m, x, y, z);
  o.rotation.y = yaw;
  return o;
}
export function decal(parent, texture, x, y, z, w, h, yaw = 0) {
  const o = panel(parent, texture, x, y, z, w, h);
  o.rotation.set(-Math.PI / 2, yaw, 0, 'YXZ');
  return o;
}

export function triangles(coords, indices, uv) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  if (uv) geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  if (indices) geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function polygon(parent, points, y, material) {
  const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)));
  const geo = new T.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  return mesh(parent, geo, material, 0, y, 0);
}

// Bake static solid-colour pieces in cells. Preserve hard normals, UVs and vertex colours.
// Only the visible neighbourhood then needs to be sent to the GPU.
export function bakeSolids(parent, size = 90, shadow = true) {
  const normalMatrix = new T.Matrix3(),
    inverse = new T.Matrix4();
  const bins = new Map(),
    p = new T.Vector3(),
    n = new T.Vector3();
  const cells = new T.Group();
  parent.updateWorldMatrix(true, true);
  inverse.copy(parent.matrixWorld).invert();
  const used = new Set(),
    materials = new Set();
  const discard = [];
  parent.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh || obj.userData.live || obj.material.transparent) return;
    const m = obj.material;
    if (!m.isMeshLambertMaterial && !m.isMeshPhongMaterial) return;
    if (m.map || m.vertexColors || m.side !== T.FrontSide) return;
    const geo = obj.geometry;
    const xf = new T.Matrix4().multiplyMatrices(inverse, obj.matrixWorld);
    if (xf.determinant() < 0) return;
    normalMatrix.getNormalMatrix(xf);
    const surface = m.userData.glass ? 2 : m.isMeshPhongMaterial ? 1 : 0;
    const cell =
      size === 0
        ? surface
        : [Math.floor(xf.elements[12] / size), Math.floor(xf.elements[14] / size), surface].join('/');
    let buf = bins.get(cell);
    if (!buf) bins.set(cell, (buf = { vertices: [], normals: [], colors: [], index: [], surface }));
    const base = buf.vertices.length / 3;
    const { position, normal } = geo.attributes;
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(xf);
      n.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix);
      buf.vertices.push(p.x, p.y, p.z);
      buf.normals.push(n.x, n.y, n.z);
      buf.colors.push(m.color.r, m.color.g, m.color.b);
    }
    if (geo.index) {
      const list = geo.index.array;
      for (let i = 0; i < list.length; i++) buf.index.push(list[i] + base);
    } else for (let i = 0; i < position.count; i++) buf.index.push(i + base);
    discard.push(obj);
    used.add(geo);
    materials.add(m);
  });
  for (const obj of discard) obj.removeFromParent();
  for (const v of used) v.dispose();
  for (const m of materials) m.dispose();
  const matte = new T.MeshLambertMaterial({ vertexColors: true });
  const gloss = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x333333, shininess: 45 });
  let glass;
  for (const b of bins.values()) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(b.vertices, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(b.normals, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(b.colors, 3));
    geo.setIndex(b.index);
    geo.computeBoundingSphere();
    if (b.surface === 2 && !glass)
      glass = glassHighlights(
        new T.MeshPhongMaterial({ vertexColors: true, specular: 0x8baaa9, shininess: 82 })
      );
    const o = mesh(cells, geo, b.surface === 2 ? glass : b.surface === 1 ? gloss : matte);
    o.castShadow = shadow;
    o.receiveShadow = true;
  }
  parent.add(cells);
  return cells;
}

// For trees, guardrails and other repeated shapes, use small instanced batches.
export function stamps(parent) {
  const shapes = {
    box: new T.BoxGeometry(1, 1, 1),
    stem: new T.CylinderGeometry(0.78, 1, 1, 7),
    ball: new T.DodecahedronGeometry(1, 0),
    leaf: new T.IcosahedronGeometry(1, 1),
    cone: new T.ConeGeometry(1, 1, 6),
  };
  const matte = new T.MeshLambertMaterial();
  const batch = new Map(),
    o = new T.Object3D();
  const add = (key, color, x, y, z, w, h, d, yaw = 0, pitch = 0, tilt = 0) => {
    const id = key + ':' + Math.floor(x / 80) + ':' + Math.floor(z / 80);
    let bin = batch.get(id);
    if (!bin) batch.set(id, (bin = { key, transforms: [] }));
    o.position.set(x, y, z);
    o.rotation.set(pitch, yaw, tilt, 'YXZ');
    o.scale.set(w, h, d);
    o.updateMatrix();
    bin.transforms.push([o.matrix.clone(), color]);
  };
  const finish = () => {
    const c = new T.Color();
    for (const { key, transforms } of batch.values()) {
      const m = new T.InstancedMesh(shapes[key], matte, transforms.length);
      transforms.forEach(([matrix, col], i) => {
        m.setMatrixAt(i, matrix);
        m.setColorAt(i, c.set(col));
      });
      m.castShadow = m.receiveShadow = true;
      m.computeBoundingSphere();
      parent.add(m);
    }
    batch.clear();
  };
  return { add, finish };
}

export function disposeTree(root) {
  if (!root) return;
  const assets = new Set();
  root.traverse((o) => {
    if (o.isInstancedMesh || o.userData.mirror) assets.add(o);
    if (o.geometry) assets.add(o.geometry);
    if (o.material) {
      assets.add(o.material);
      if (o.material.map) assets.add(o.material.map);
      if (o.material.normalMap) assets.add(o.material.normalMap);
      if (o.material.bumpMap) assets.add(o.material.bumpMap);
    }
  });
  root.removeFromParent();
  assets.forEach((x) => x.dispose());
}
