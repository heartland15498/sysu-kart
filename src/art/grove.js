// Geometry for the two lines of old trees along Yixian Road. The major branches
// fork across the walk. Smoothed bark, leaf sprays and ground shade are generated
// locally rather than loading photography or meshes from the network.
import * as T from 'three';
import { repeatPhoto, cutout } from './textures.js';
import { canvasMap, TAU, vector } from './primitives.js';
import { randomSource } from '../course.js';

function sprays(shape) {
  const rng = randomSource(728 + shape * 17);
  const blossoms = shape === 2;
  const flowers = randomSource(4785);
  const broadleaf = cutout('leaf', !blossoms);
  const compound = cutout('pinnate', true);
  const swatches = [
    [0, 0.01, 0.146, 0.487],
    [0.151, 0.008, 0.171, 0.415],
    [0.356, 0.018, 0.131, 0.406],
    [0.505, 0.005, 0.15, 0.414],
    [0.676, 0.011, 0.143, 0.43],
  ];
  // Individual leaves turn outwards along a forked branch. The whole
  // cluster is baked once, with visible gaps between side branches.
  const tex = canvasMap(768, 768, (g) => {
    g.translate(384, 393);
    const drawLeaf = (x, y, r, a) => {
      const [u, v, w, h] = swatches[Math.floor(rng() * swatches.length)];
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.drawImage(broadleaf, u * 512, v * 512, w * 512, h * 512, -0.56 * r, -r * 1.98, r * 1.12, r * 2.16);
      g.restore();
    };
    const count = shape ? 32 : 18;
    for (let j = 0; j < count; j++) {
      const a = j * 2.39996 + rng() * 0.47;
      const length = 142 + (shape ? 168 : 179) * Math.sqrt(rng());
      g.save();
      g.rotate(a);
      g.scale(0.98, 1.02);
      g.strokeStyle = 'rgba(81,71,54,.93)';
      g.lineWidth = 2.15;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(-28, -length * 0.45, 0, -length);
      g.stroke();
      if (!shape && j % 3 === 1) {
        g.save();
        g.translate(-8, -length * 0.46);
        g.rotate(-Math.PI / 2);
        g.drawImage(compound, 3, 1, 758, 357, 0, -82, length * 0.87, 164);
        g.restore();
      }
      for (let k = 1; k <= 6; k++) {
        const t = k / 6,
          side = k % 2 ? 1 : -1;
        const x0 = -50 * t * (1 - t),
          y0 = -length * t;
        const spread = (59 + rng() * 54) * (1 - t * 0.42);
        g.strokeStyle = '#918867';
        g.lineWidth = 1.53;
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x0 + side * spread, y0 - 31);
        g.stroke();
        for (let m = 0; m < (shape ? 10 : 8); m++) {
          const r = rng(),
            x = x0 + side * spread * r + (rng() - 0.5) * 23,
            y = y0 - 31 * r + (rng() - 0.5) * 26;
          drawLeaf(x, y, 10.7 + rng() * 13.9, side * (rng() * 2.74 - 0.94));
        }
        if (blossoms && k > 2) {
          // Clusters at the outer tips of the twigs leave the green inner
          // leaves visible through the pink crown beside Swasey Hall.
          for (let i = 0; i < 7; i++) {
            const a = i * 2.4 + j,
              u = 21 * Math.sqrt(flowers()),
              radius = 5 + flowers() * 7;
            g.save();
            g.translate(x0 + side * spread + Math.cos(a) * u, y0 - 33 + Math.sin(a) * u);
            g.rotate(a);
            g.fillStyle = ['#fbaac2', '#ffd6de', '#e281a4', '#ffbdc3'][i % 4];
            for (let n = 0; n < 5; n++) {
              g.rotate(TAU / 5);
              g.beginPath();
              g.ellipse(0, radius * 0.48, radius * 0.31, radius * 0.61, 0, 0, TAU);
              g.fill();
            }
            g.fillStyle = '#ffc779';
            g.beginPath();
            g.arc(0, 0, radius * 0.17, 0, TAU);
            g.fill();
            g.restore();
          }
        }
      }
      g.restore();
    }
    // Shade the centre and leave the tips translucent to the sunlight.
    g.globalCompositeOperation = 'source-atop';
    const depth = g.createRadialGradient(309 - 384, 491 - 393, 12, 0, 0, 388);
    depth.addColorStop(0, '#1420219c');
    depth.addColorStop(0.62, '#2b303426');
    depth.addColorStop(1, '#fff8c921');
    g.fillStyle = depth;
    g.fillRect(-384, -393, 768, 768);
  });
  tex.anisotropy = 2;
  return tex;
}

// A cluster of feathers is drawn once and reused at the tip of every royal palm.
function palmFeather() {
  const rand = randomSource(7734);
  return canvasMap(256, 768, (ctx, w, h) => {
    ctx.strokeStyle = '#9eae82';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(w / 2, h);
    ctx.quadraticCurveTo(132, h * 0.57, 128, 0);
    ctx.stroke();
    for (let i = 0; i < 71; i++)
      for (const e of [-1, 1]) {
        const t = (i + 1) / 75,
          y = h * (1 - t);
        const s = e * (57 + 60 * rand()) * Math.sin(Math.pow(t, 0.72) * Math.PI);
        const tip = Math.max(0, y - 35 - rand() * 95);
        const light = 128 + rand() * 112;
        ctx.fillStyle = 'rgb(' + [light, light, light * 0.89] + ')';
        ctx.beginPath();
        ctx.moveTo(128, y + 2);
        ctx.quadraticCurveTo(128 + s * 0.71, y - 5, 128 + s, tip);
        ctx.quadraticCurveTo(128 + s * 0.74, y - 31, 128, y - 12);
        ctx.fill();
      }
  });
}

// The high camera follows the car over the lip. Scan each takeoff and
// landing in its own lane's coordinates, including the lower bridge
// directly below the jump. Reject by bounding box before checking samples.
function flightPaths(courses) {
  const paths = [];
  for (const course of courses.filter(Boolean))
    for (const pad of course.pads) {
      if (pad.kind !== 'ramp') continue;
      const lake = pad.seg === 'lake',
        landing = lake ? course.anchor + 4 : pad.u + 46;
      const line = [];
      for (let s = pad.u - pad.length / 2 - 7; s <= landing; s += 3) line.push(course.surface(pad.seg, s));
      // Maximum flight heights, high camera and a small wind margin.
      const x = line.map((p) => p.x),
        z = line.map((p) => p.z);
      paths.push({
        line,
        height: lake ? 8.58 : 6.94,
        radius: lake ? 5.58 : 4.2,
        west: Math.min(...x),
        east: Math.max(...x),
        north: Math.min(...z),
        south: Math.max(...z),
      });
    }
  return paths;
}

function sheet(parent, distance, wind, courses) {
  const flights = flightPaths(courses);
  const templates = new Map(),
    batches = new Map();
  const obj = new T.Object3D(),
    c = new T.Color();
  function material(id) {
    if (templates.has(id)) return templates.get(id);
    const shade = id === 'shade';
    const map = shade
      ? canvasMap(128, 128, (g) => {
          const v = g.createRadialGradient(64, 64, 1, 64, 64, 64);
          v.addColorStop(0, '#151417a0');
          v.addColorStop(0.29, '#1c212448');
          v.addColorStop(0.68, '#18242821');
          v.addColorStop(1, '#20222800');
          g.fillStyle = v;
          g.fillRect(0, 0, 128, 128);
        })
      : id === 'frond'
        ? palmFeather()
        : sprays(id === 'blossoms' ? 2 : id === 'outer' ? 1 : 0);
    const mat = shade
      ? new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
      : new T.MeshLambertMaterial({
          map,
          alphaTest: id === 'frond' ? 0.42 : 0.34,
          side: T.DoubleSide,
          emissive: 0x061006,
        });
    if (!shade) {
      mat.alphaToCoverage = true;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.breeze = wind;
        shader.vertexShader =
          'uniform float breeze;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
          #include <begin_vertex>
          vec3 branch=instanceMatrix[3].xyz;
          float phase=.18*branch.x+.29*branch.z+.6*branch.y;
          float gust=sin(phase-breeze*1.48)+.46*sin(phase*1.5+breeze*2.11);
          transformed.z+=.006*gust*(.27+abs(position.x)+.5*uv.y);
          transformed.x+=.0045*uv.y*gust;
        `
          );
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          // Simulate light transmitted through the canopy when looking into it.
          vec3 sunView = normalize((viewMatrix * vec4(-.62,.64,-.45,0.)).xyz);
          float glow = pow(max(dot(-normalize(vViewPosition),sunView),0.), 3.2);
          outgoingLight += diffuseColor.rgb * (.22 + vec3(.88,.68,.21) * glow);
          #include <opaque_fragment>
        `
        );
      };
    }
    templates.set(id, mat);
    return mat;
  }
  function add(id, color, x, y, z, w, h, a, b, c = 0, clearance = 5.22) {
    const key = id + '_' + Math.floor(x / 55) + '_' + Math.floor(z / 55);
    if (!batches.has(key)) batches.set(key, { id, items: [] });
    obj.position.set(x, y, z);
    obj.rotation.set(b, a, c, 'YXZ');
    obj.scale.set(w, h, 1);
    obj.updateMatrix();
    if (id !== 'shade') {
      const e = obj.matrix.elements;
      // A palm frond bows further out of its plane than the leaf sprays.
      const bow = id === 'frond' ? 1.1 : 0.14;
      const reach = Math.hypot(w, h) * 0.51 + bow;
      if (Math.abs(z + 68.5) < reach + 2.5 && Math.abs(x - 2.6) < reach + 5)
        clearance = Math.max(clearance, 7.43);
      const minHeight = y - (Math.abs(e[1]) + Math.abs(e[5])) * 0.5 - Math.abs(e[9]) * bow - 0.11;
      for (const path of flights) {
        const r = reach + path.radius;
        if (
          minHeight >= path.height ||
          clearance >= path.height ||
          x < path.west - r ||
          x > path.east + r ||
          z < path.north - r ||
          z > path.south + r
        )
          continue;
        if (path.line.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < r * r)) clearance = path.height;
      }
      if (minHeight < clearance && distance(x, z) < reach + 4.08) {
        obj.position.y += clearance - minHeight;
        obj.updateMatrix();
      }
    }
    batches.get(key).items.push([obj.matrix.clone(), color]);
  }
  const leafGeo = new T.PlaneGeometry(1, 1, 2, 2);
  const pos = leafGeo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) pos.setZ(i, 0.13 * (1 - 3.1 * (pos.getX(i) ** 2 + pos.getY(i) ** 2)));
  leafGeo.computeVertexNormals();
  const quad = new T.PlaneGeometry();
  const feather = new T.PlaneGeometry(1, 1, 4, 13);
  const p = feather.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) + 0.5,
      x = p.getX(i);
    p.setZ(i, 4.66 * (t - 0.375) ** 2 + x * x * 0.387 - 0.86);
  }
  feather.computeVertexNormals();
  function finish() {
    for (const { id, items } of batches.values()) {
      const shadow = id === 'shade';
      const o = new T.InstancedMesh(
        shadow ? quad : id === 'frond' ? feather : leafGeo,
        material(id),
        items.length
      );
      items.forEach(([mx, color], i) => {
        o.setMatrixAt(i, mx);
        o.setColorAt(i, c.set(color));
      });
      o.castShadow = !shadow;
      o.receiveShadow = false;
      o.userData.groundShade = shadow;
      o.userData.foliage = !shadow;
      o.userData.plume = id === 'frond';
      if (shadow) o.renderOrder = 1;
      o.computeBoundingSphere();
      parent.add(o);
    }
    batches.clear();
  }
  return { add, finish };
}

function woodBatch(parent, rng) {
  const batches = new Map(),
    col = new T.Color();
  const normal = new T.Vector3(),
    basis = new T.Vector3(),
    perp = new T.Vector3();
  const point = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  function stem(path, radii, base, n = 7) {
    let vertices = path.map((p) => vector(...p));
    if (n === 11 || (n === 5 && path.length === 4 && path[3][1] < 0)) {
      // Cut back the corners of old trunks and their buttress roots. Keep
      // the endpoints at their original height and stay inside the hull.
      const curved = [vertices[0]],
        widths = [radii[0]];
      for (let j = 1; j < vertices.length - 1; j++)
        for (const neighbour of [j - 1, j + 1]) {
          curved.push(vertices[j].clone().lerp(vertices[neighbour], 0.216));
          widths.push(0.784 * radii[j] + 0.216 * radii[neighbour]);
        }
      vertices = [...curved, vertices[vertices.length - 1]];
      radii = [...widths, radii[radii.length - 1]];
    }
    const key = [Math.floor(path[0][0] / 47), Math.floor(path[0][2] / 47)].join('/');
    if (!batches.has(key)) batches.set(key, { positions: [], colors: [], indices: [], uv: [], seams: [] });
    const { positions, colors, indices, uv, seams } = batches.get(key);
    const first = positions.length / 3;
    const ribs = Array.from({ length: n }, () => 0.86 + rng() * 0.24);
    const start = vertices[0].clone().sub(vertices[1]).normalize();
    const axis = Math.abs(start.y) < 0.75 ? up : vector(1, 0, 0);
    basis.crossVectors(start, axis).normalize();
    let length = 0;
    for (let j = 0; j < vertices.length; j++) {
      if (j) length += vertices[j - 1].distanceTo(vertices[j]);
      const origin = vertices[j],
        r = radii[j];
      normal
        .subVectors(vertices[Math.min(j + 1, vertices.length - 1)], vertices[Math.max(j - 1, 0)])
        .normalize();
      perp.crossVectors(normal, basis).normalize();
      basis.crossVectors(perp, normal).normalize();
      for (let k = 0; k < n; k++) {
        const a = (TAU * k) / n,
          d = r * ribs[k];
        point
          .copy(origin)
          .addScaledVector(basis, Math.cos(a) * d)
          .addScaledVector(perp, Math.sin(a) * d);
        positions.push(point.x, point.y, point.z);
        uv.push((k / n) * Math.max(1, Math.round(radii[0] * 3.12)), length * 0.57);
        col
          .set(base)
          .multiplyScalar((1.29 + 0.9 * rng()) * (origin.y < 0.3 ? 0.59 : 1) * (1 + Math.sin(k * 5) * 0.2));
        colors.push(col.r, col.g, col.b);
        const i = first + j * (n + 1) + k,
          next = i + 1;
        if (j) indices.push(i - n - 1, next - n - 1, i, next - n - 1, next, i);
      }
      // Duplicate the first vertex at the end of each ring. Interpolation
      // across the old wrap seam used to squeeze an entire bark tile onto a strip.
      const k0 = (first + j * (n + 1)) * 3;
      seams.push(k0 / 3, k0 / 3 + n);
      positions.push(positions[k0], positions[k0 + 1], positions[k0 + 2]);
      colors.push(colors[k0], colors[k0 + 1], colors[k0 + 2]);
      uv.push(Math.max(1, Math.round(radii[0] * 3.12)), length * 0.57);
    }
  }
  function finish() {
    const material = new T.MeshLambertMaterial({
      vertexColors: true,
      map: repeatPhoto('bark'),
      normalMap: repeatPhoto('barkNormal'),
      normalScale: new T.Vector2(0.69, 0.69),
    });
    material.color.setRGB(4.1, 4.64, 6.17);
    for (const b of batches.values()) {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(b.positions, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(b.colors, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2));
      geo.setIndex(b.indices);
      geo.computeVertexNormals();
      const normals = geo.attributes.normal;
      for (let j = 0; j < b.seams.length; j += 2) {
        const i = b.seams[j],
          k = b.seams[j + 1];
        normal.fromBufferAttribute(normals, i).add(perp.fromBufferAttribute(normals, k)).normalize();
        normals.setXYZ(i, normal.x, normal.y, normal.z);
        normals.setXYZ(k, normal.x, normal.y, normal.z);
      }
      const o = new T.Mesh(geo, material);
      o.castShadow = o.receiveShadow = true;
      o.userData.wood = true;
      parent.add(o);
    }
    batches.clear();
  }
  return { stem, finish };
}

export function garden(parent, distance, clear, wind, courses = []) {
  const rng = randomSource(190424),
    barkRng = randomSource(1981);
  const wood = woodBatch(parent, barkRng),
    fans = sheet(parent, distance, wind, courses);
  const trees = [];
  function ground(x, z, r) {
    fans.add('shade', 0xffffff, x, -0.024, z, r, r * 0.86, 0, -Math.PI / 2);
  }
  function leafy(x, y, z, r, color, accent, outer, side = 0, blooming = false) {
    const n = outer ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const a = i * 2.3999 + x + y,
        dx = r * Math.sin(a) * 0.31,
        dz = r * Math.cos(a) * 0.34;
      let h = y + (rng() - 0.4) * r * 0.47;
      if (distance(x + dx, z + dz) < 4 + r * 1.26) h = Math.max(5.04 + r * 0.72, h);
      const flowers = blooming && i % 2 === 1;
      fans.add(
        flowers ? 'blossoms' : 'outer',
        flowers ? 0xfff6f3 : i % 3 === 1 ? accent : color,
        x + dx,
        h,
        z + dz,
        r * (2.24 + rng() * 0.47),
        r * 1.96,
        a,
        i === 0 ? 1.28 : 0.18 + rng() * 0.92,
        rng() * 2.37
      );
    }
    if (outer) {
      for (let i = 0; i < 4; i++) {
        const a = rng() * TAU,
          u = x + r * Math.cos(a) * 0.9,
          v = z + r * Math.sin(a) * 0.9;
        const height = Math.max(distance(u, v) < r + 4.7 ? 5.12 + r * 0.47 : 2.9, y - r * 0.38);
        fans.add(
          'spray',
          i === 1 ? accent : color,
          u,
          height,
          v,
          r * 1.52,
          r * 1.05,
          a + side,
          0.32 + rng() * 1.23,
          rng() * 2
        );
      }
    }
  }
  function banyan(x, z, h, growth = 0, bloom = false, near = true) {
    const r = (0.029 + rng() * 0.013) * h;
    const tilt = Math.min(1.21, h * 0.077),
      ax = Math.sin(growth) * tilt,
      az = Math.cos(growth) * tilt;
    const color = [0x75685c, 0x695944, 0x6a6354, 0x736751, 0x564d40][Math.floor(rng() * 5)];
    const crown = bloom
      ? [0x7e5445, 0xa35868, 0xd9889e, 0xffbad1]
      : rng() > 0.48
        ? [0x21492f, 0x496a30, 0x81ac50, 0xb3c461]
        : [0x244a37, 0x306444, 0x669945, 0x99b957];
    const knot = h * (0.24 + rng() * 0.062),
      sway = rng() - 0.5;
    const trunk = [
      [x, -0.18, z],
      [x + ax * 0.16, 0.72, z + az * 0.12],
      [x + ax * 0.41 + sway * 0.28, knot * 0.71, z + az * 0.35],
      [x + ax, knot, z + az],
      [x + ax * 0.75, h * 0.49, z + az * 0.74],
    ];
    wood.stem(trunk, [r * 1.6, r * 1.07, r * 0.84, r * 0.88, r * 0.49], color, near ? 11 : 7);
    ground(x, z, near ? 6.8 : 8.2);
    if (near)
      for (let k = 0; k < 7; k++) {
        const a = (k * TAU) / 7 + rng() * 0.38,
          s = Math.sin(a),
          c = Math.cos(a);
        wood.stem(
          [
            [x + ax * 0.32, 0.8 + rng() * 0.94, z + az * 0.32],
            [x + s * r, 0.41, z + c * r],
            [x + s * (r + 0.47), 0.08, z + c * (r + 0.48)],
            [x + s * (r + 1), -0.11, z + c * (r + 1)],
          ],
          [r * 0.47, r * 0.34, r * 0.21, 0.024],
          color,
          5
        );
      }
    const n = near ? 6 : 4;
    for (let k = 0; k < n; k++) {
      const a = growth + 2.39996 * k + (rng() - 0.5) * 0.49,
        reach =
          h * (0.28 + 0.18 * rng()) * (z > 108 && z < 186 && Math.abs(x + 0.2 * z - 10) < 32 ? 0.66 : 1);
      const sx = Math.sin(a),
        sz = Math.cos(a);
      const y = h * (0.51 + 0.13 * rng() + k * 0.031);
      const root = k % 2 ? trunk[4] : trunk[3];
      const branch = (f, height, wobble = 0) => [
        root[0] + reach * (sx * f + sz * wobble),
        height,
        root[2] + reach * (sz * f - sx * wobble),
      ];
      const p1 = branch(0.147, Math.max(root[1] + 0.69, 5.79), 0.013);
      const p2 = branch(0.57, Math.max(5.91, y * 0.77), -0.036);
      const p3 = branch(0.88, Math.max(6.09, y * 0.91), 0.054);
      const tip = branch(1, Math.max(6.15, y), 0.115);
      wood.stem(
        [root, p1, p2, p3, tip],
        [r * 0.77, r * 0.61, r * 0.42, r * 0.237, 0.045],
        color,
        near ? 7 : 5
      );
      const other = branch(0.79, Math.max(6.8, y + 1.17), -0.236);
      wood.stem(
        [p2, branch(0.66, Math.max(y * 0.94, 6.05), -0.14), other],
        [r * 0.34, r * 0.22, 0.024],
        color,
        5
      );
      if (near) {
        wood.stem(
          [p3, branch(1.085, tip[1] + 0.36, -0.1), branch(1.24, tip[1] + 1.05, -0.14)],
          [r * 0.19, r * 0.084, 0.018],
          color,
          5
        );
        wood.stem(
          [p1, branch(0.24, Math.max(5.4, y * 0.83), 0.16), branch(0.18, Math.max(6.83, y * 1.01), 0.404)],
          [r * 0.36, r * 0.18, 0.02],
          color,
          5
        );
        if (k % 3 === 0 && distance(p2[0], p2[2]) > 4.84) {
          for (let j = 0; j < 3; j++) {
            const u = p2[0] + 0.097 * j,
              v = p2[2] + 0.118 * j;
            const len = 1.15 + rng() * 2.08;
            wood.stem(
              [
                [u, p2[1], v],
                [u + 0.03, p2[1] - len * 0.53, v - 0.097],
                [u - 0.027, p2[1] - len, v + 0.03],
              ],
              [0.024, 0.018, 0.009],
              0x514830,
              4
            );
          }
        }
      }
      const rad = h * (near ? 0.224 : 0.298) * (rng() * 0.29 + 0.84);
      leafy(...tip, rad, crown[1], crown[2], near, k, bloom);
      leafy(...other, rad * 0.93, crown[2], crown[3], false, k, bloom);
      if (near) leafy(...branch(0.51, Math.max(6.4, y - 0.28), 0.022), rad * 0.78, crown[0], crown[1], false);
      // The dark side of a crown must still let small shafts of sky
      // through. Two crossing leaf sprays keep the outline irregular.
      if (!near)
        for (let n = 0; n < 2; n++)
          fans.add(
            'spray',
            crown[1],
            other[0],
            other[1],
            other[2],
            rad * 1.75,
            rad * 1.33,
            a + n * 1.55,
            0.72,
            n * 0.43,
            6.47
          );
    }
    leafy(x, h * 0.9, z, h * 0.32, crown[2], crown[3], near, 0, bloom);
    trees.push([x, z]);
  }
  // Keep distant trees inexpensive, including the ones mirrored in the
  // lake. A short fork carries a layered crown with a broken lower edge.
  function canopy(x, z, h, rand) {
    const shades = rand() > 0.49 ? [0x365e37, 0x548443, 0x769d4b] : [0x25563f, 0x3e804c, 0x63994e];
    const dir = 0.513 * x + 0.303 * z;
    const co = Math.cos(dir),
      si = Math.sin(dir);
    const joint = [x + co * 0.32, h * 0.313, z + si * 0.32];
    const r = h * 0.022;
    wood.stem(
      [
        [x, -0.15, z],
        [x + co * 0.082, 0.79, z + si * 0.082],
        joint,
        [x - 0.68 * si, h * 0.65, z + 0.68 * co],
      ],
      [r * 1.68, r * 1.15, r * 0.94, r * 0.48],
      0x725d46,
      6
    );
    for (const e of [-1, 1]) {
      const end = [x + co * e * h * 0.205, h * 0.61, z + si * e * h * 0.205];
      wood.stem(
        [joint, [x + co * e * h * 0.052, h * 0.42, z + si * e * h * 0.052], end],
        [r * 0.81, r * 0.47, r * 0.147],
        0x66533f,
        5
      );
    }
    for (let i = 0; i < 5; i++)
      fans.add(
        'spray',
        shades[i % 2],
        x + Math.sin(dir + i) * 1.17,
        h * (0.63 + 0.05 * Math.sin(3 * x + i)),
        z + Math.cos(dir + i) * 1.17,
        h * 0.79,
        h * 0.68,
        dir + i * 1.83,
        0.61,
        i * 1.53,
        7.12
      );
    for (let j = 0; j < 14; j++) {
      const a = 2.4 * j + x * 0.86,
        r = j >= 11 ? 0.11 : 0.31 + 0.07 * rand();
      const y = j >= 11 ? 0.88 : 0.56 + 0.23 * rand();
      const side = h * (0.57 + 0.18 * rand());
      // The high chase camera rises above 6 m on ramps. Keep the full
      // rotated sheet clear of it, including both lower corners.
      fans.add(
        'outer',
        shades[j >= 11 ? 2 : j % 2],
        x + h * r * Math.sin(a),
        y * h,
        z + h * r * Math.cos(a),
        side,
        side * 0.88,
        a,
        -0.42 - rand() * 1.18,
        rand() * 2,
        8.55
      );
    }
    trees.push([x, z]);
  }
  function palm(x, z, h) {
    const lean = (rng() - 0.5) * 0.56;
    const tone = 0x938971;
    wood.stem(
      [
        [x, -0.2, z],
        [x, 0.54, z],
        [x + lean, h * 0.73, z],
        [x + lean, h * 0.96, z],
        [x + lean, h, z],
      ],
      [0.38, 0.29, 0.2, 0.23, 0.18],
      tone,
      10
    );
    wood.stem(
      [
        [x + lean, h * 0.77, z],
        [x + lean, h, z],
      ],
      [0.226, 0.16],
      0x628452,
      9
    );
    ground(x, z, 4.4);
    for (let j = 0; j < 15; j++) {
      const a = j * 2.399,
        zeta = -0.275 + (j % 6) * 0.155;
      const reach = (0.266 + rng() * 0.06) * h;
      const r = reach * Math.cos(zeta),
        dy = reach * Math.sin(zeta);
      const dx = Math.sin(a) * r,
        dz = Math.cos(a) * r;
      const crown = h * 0.965;
      wood.stem(
        [
          [x + lean, crown, z],
          [x + lean + dx * 0.46, crown + dy * 0.53 + 1.23, z + dz * 0.46],
          [x + lean + dx * 0.87, crown + dy + 0.39, z + dz * 0.87],
        ],
        [0.064, 0.034, 0.013],
        0x5c7a40,
        5
      );
      fans.add(
        'frond',
        [0x427b3c, 0x296337, 0x609442][j % 3],
        x + lean + dx * 0.5,
        crown + dy * 0.5 + 0.32,
        z + dz * 0.5,
        2.08,
        reach * 1.053,
        a,
        Math.PI / 2 - zeta,
        0
      );
    }
    trees.push([x, z]);
  }
  const valid = (x, z, min = 4.45, space = 5.22) =>
    distance(x, z) > min &&
    clear(x, z) &&
    !trees.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < space * space);
  function addRow(x, z, h, dir, bloom = false) {
    if (valid(x, z, 4.97, 5.03)) banyan(x, z, h, dir, bloom, true);
  }
  return {
    banyan,
    canopy,
    palm,
    valid,
    addRow,
    ground,
    trees,
    finish() {
      wood.finish();
      fans.finish();
    },
  };
}
