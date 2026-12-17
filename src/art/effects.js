import * as T from 'three';
import { group, mesh, block, panel, canvasMap, triangles } from './primitives.js';
import { randomSource, mod } from '../course.js';

function collectible(material, sign, parent) {
  const g = group(parent);
  block(g, material, 0, 0, 0, 1.23, 1.23, 1.23, 0.2);
  for (let i = 0; i < 4; i++) {
    const f = group(g, 0, 0, 0, (i * Math.PI) / 2);
    panel(f, sign, 0, 0, 0.62, 1.094, 1.094);
  }
  return g;
}

export function pickups(parent, race) {
  const c = race.course;
  const glass = new T.MeshPhongMaterial({
    color: 0x12dcd5,
    emissive: 0x0ca099,
    transparent: true,
    opacity: 0.74,
    shininess: 54,
    specular: 0xffffff,
  });
  const question = canvasMap(256, 256, (g, w, h) => {
    g.lineWidth = 8;
    g.strokeStyle = '#fffbd1';
    g.beginPath();
    g.roundRect(5, 5, 246, 246, 42);
    g.fillStyle = '#0e7872ad';
    g.fill();
    g.stroke();
    g.font = 'italic 1000 235px Arial';
    g.textAlign = 'center';
    g.fillStyle = '#173843';
    g.fillText('?', 120, 218);
    g.fillStyle = '#ffea76';
    g.fillText('?', 119, 208);
  });
  const boxes = race.crates.map((box) => {
    const cube = collectible(glass, question, parent);
    const v = c.road(box.s, box.d);
    cube.scale.setScalar(c.raceScale * 0.91);
    cube.position.set(v.x, 0.86, v.z);
    return cube;
  });
  const planes = new Map();
  function update(t) {
    boxes.forEach((g, i) => {
      const box = race.crates[i];
      const ds = race.delta(box.s, race.player.s);
      g.visible = box.cool <= 0 && ds > -15 && ds < 147;
      if (g.visible) {
        g.rotation.set(0.092, t * 1.55, 0.105);
        g.position.y = 0.86 + Math.sin(t * 3.8 + i) * 0.092;
      }
    });
    for (const [flight, g] of planes) {
      if (!race.flights.includes(flight)) {
        g.visible = false;
        g.removeFromParent();
        g.children.forEach((obj) => {
          obj.geometry?.dispose();
          obj.material?.dispose();
        });
        planes.delete(flight);
      }
    }
    for (const flight of race.flights) {
      if (!planes.has(flight)) {
        const g = group(parent);
        const material = new T.MeshBasicMaterial({ color: 0xfff5bb, side: T.DoubleSide });
        const geo = triangles(
          [-0.76, 0, -0.55, 0, 0, 0.98, 0, -0.43, -0.64, 0.76, 0, -0.55, 0, 0, -0.24],
          [0, 1, 4, 1, 3, 4, 4, 1, 2]
        );
        mesh(g, geo, material);
        block(g, 0xf25227, 0, 0.022, -0.04, 0.067, 0.048, 1.29);
        planes.set(flight, g);
      }
      const o = planes.get(flight),
        p = c.road(flight.s, flight.d);
      o.position.set(p.x, 1.22 + Math.sin(flight.age * 6) * 0.19, p.z);
      o.rotation.set(-0.103, p.yaw, Math.sin(5 * flight.age) * 0.4, 'YXZ');
    }
  }
  return update;
}

export function petals(parent) {
  const count = 165,
    rand = randomSource(781);
  const points = new T.InstancedMesh(
    new T.OctahedronGeometry(1, 0),
    new T.MeshLambertMaterial({ side: T.DoubleSide }),
    count
  );
  points.frustumCulled = false;
  const seeds = Array.from({ length: count }, (_, i) => {
    points.setColorAt(i, new T.Color([0xff6937, 0xffae39, 0xff5941, 0xffde6c][i % 4]));
    return { u: rand(), v: rand(), x: rand(), r: 0.025 + rand() * 0.047 };
  });
  parent.add(points);
  const p = new T.Object3D();
  return (target, t) => {
    seeds.forEach((v, i) => {
      const phase = 7 * v.u + 1.75 * t;
      const x = target.x + mod(v.x * 50 + t * 1.9 - target.x, 50) - 25;
      const z = target.z + mod(v.u * 50 + t * 0.4 - target.z, 50) - 25;
      const h = mod(12 * v.v - t * (0.54 + v.x * 0.4), 12);
      p.position.set(x + Math.sin(phase) * 0.83, h, z + Math.cos(phase));
      p.rotation.set(3 * phase, i + t * 2.1, phase * 0.61);
      p.scale.set(v.r * 0.72, v.r * 0.24, v.r * 1.56);
      p.updateMatrix();
      points.setMatrixAt(i, p.matrix);
    });
    points.instanceMatrix.needsUpdate = true;
  };
}

export function sparks(parent, course) {
  const n = 78,
    rand = randomSource(129);
  const geo = new T.OctahedronGeometry(1);
  const p = new T.Object3D(),
    color = new T.Color();
  const spark = new T.InstancedMesh(geo, new T.MeshBasicMaterial(), n);
  spark.frustumCulled = false;
  parent.add(spark);
  const seeds = Array.from({ length: n }, () => [rand(), rand(), rand()]);
  return (k, t) => {
    spark.visible = k.boost > 0 || k.charge > 0.04 || k.impact > 0.31;
    if (!spark.visible) return;
    const bright = k.charge > 1.32 || k.impact > 0.31;
    for (let i = 0; i < n; i++) {
      const [u, v, w] = seeds[i],
        part = mod(t * 3.3 + u, 1);
      const side = i % 2 ? 1 : -1,
        strength = 1 - part;
      const off = k.d + side * (0.8 + part * v * 1.09);
      const pos = course.road(k.s - 0.53 - part * (1.85 + w * 2.45), off);
      const h = Math.sin(part * Math.PI) * v * 0.54;
      p.position.set(pos.x, 0.12 + h, pos.z);
      p.scale.set(0.029, 0.048, 0.23).multiplyScalar(strength * (1 + v));
      p.rotation.set(0.36 - part * 0.8, pos.yaw - side * v * 0.31, v * 4, 'YXZ');
      p.updateMatrix();
      spark.setMatrixAt(i, p.matrix);
      spark.setColorAt(i, color.set(i % 3 === 0 ? 0xffffee : bright ? 0xffab1a : 0x5ff9ff));
    }
    spark.instanceMatrix.needsUpdate = true;
    spark.instanceColor.needsUpdate = true;
  };
}
