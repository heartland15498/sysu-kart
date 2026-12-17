import * as T from 'three';
import { drivers } from './config.js';
import { limit, decay, randomSource } from './course.js';
import { ghostAt } from './race.js';
import { campus } from './art/campus.js';
import { daylight } from './art/sky.js';
import { kart } from './art/kart.js';
import { racetrack } from './art/track.js';
import { petals, pickups, sparks } from './art/effects.js';
import { group, decal, canvasMap, stamps, disposeTree, TAU } from './art/primitives.js';

function gridSquare(scene) {
  const plinth = group(scene, -17.33, 0, 134.5, -0.155);
  const rnd = randomSource(73);
  const texture = canvasMap(
    768,
    768,
    (g) => {
      g.fillStyle = '#9e9686';
      g.fillRect(0, 0, 768, 768);
      for (let row = 0; row < 12; row++)
        for (let col = -1; col < 6; col++) {
          const x = col * 128 + (row % 2) * 64,
            y = row * 64;
          g.fillStyle = 'hsl(35 18% ' + (61 + rnd() * 8) + '%)';
          g.fillRect(x, y, 126, 62);
          g.fillStyle = '#ffedc570';
          g.fillRect(x, y, 126, 2);
        }
      for (let j = 0; j < 80000; j++) {
        g.fillStyle = j % 2 ? '#443f3822' : '#fffcee2c';
        g.fillRect(rnd() * 768, rnd() * 768, 1.3, 1.35);
      }
    },
    true
  );
  texture.repeat.set(3, 2);
  const mat = new T.MeshLambertMaterial({ map: texture });
  const deck = decal(plinth, mat, 0, 0, 0, 17.82, 11.88);
  deck.receiveShadow = true;
  const { add, finish } = stamps(plinth);
  for (let j = -12; j <= 12; j++) {
    for (const side of [-1, 1]) {
      add('box', j % 2 ? 0xe7c275 : 0xf7f0d8, j * 0.715, 0.0185, 5.76 * side, 0.711, 0.044, 0.39);
    }
  }
  for (let i = 0; i < 138; i++) {
    const x = (rnd() - 0.5) * 16,
      z = (rnd() - 0.5) * 11;
    if (Math.abs(x) < 1.3 && Math.abs(z) < 1.3) continue;
    add('ball', [0xf39926, 0xf36724, 0xf2be45][i % 3], x, 0.017, z, 0.084, 0.018, 0.035, rnd() * 6);
  }
  finish();
  const key = new T.PointLight(0xffedd6, 17.6, 8.3, 2);
  key.position.set(2.5, 3.4, -2.9);
  const fill = new T.PointLight(0xe9fbff, 10.8, 6.4, 2);
  fill.position.set(-2.4, 2.27, -2.46);
  plinth.add(key, fill);
  return plinth;
}

export function createView(canvas, map, courses, initialQuality) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  const camera = new T.PerspectiveCamera(54, 1, 0.12, 620);
  const scene = new T.Scene();
  const sky = daylight(scene, initialQuality);
  const driftLeaves = petals(scene);
  const showroom = gridSquare(scene);
  const sunCenter = new T.Vector3();
  let quality = initialQuality,
    menu = true,
    width = 1,
    height = 1;
  let course,
    road,
    art,
    preview,
    previewId = -1,
    stage;
  let racers = [],
    ghost,
    lastBest = null,
    drawPickups,
    drawSparks;
  let cameraMode = 0,
    timer = 0,
    previewBorn = 0,
    frameNo = 0;
  const target = new T.Vector3();
  let nearby = [];
  let focusX = 1e6,
    focusZ = 1e6;
  function resize() {
    width = innerWidth;
    height = innerHeight;
    camera.aspect = width / height;
    const ratio = Math.min(
      devicePixelRatio || 1,
      quality ? 1.75 : 1.16,
      Math.sqrt((quality ? 2810000 : 1060000) / (width * height))
    );
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.updateProjectionMatrix();
  }
  function setQuality(on) {
    quality = on;
    sky.sun.castShadow = on;
    sky.sun.shadow.needsUpdate = true;
    resize();
    focusX = 1e6;
  }
  function buildWorld(index) {
    if (course?.index === index) return;
    disposeTree(road?.root);
    disposeTree(art?.root);
    course = courses[index];
    art = campus(scene, map, course);
    road = racetrack(scene, course);
    nearby = [];
    for (const o of [road.root, art.root]) {
      o.updateWorldMatrix(true, true);
      o.traverse((node) => {
        if (!node.isMesh) return;
        let bound;
        if (node.isInstancedMesh) {
          node.computeBoundingSphere();
          bound = node.boundingSphere.clone();
        } else {
          if (!node.geometry.boundingSphere) node.geometry.computeBoundingSphere();
          bound = node.geometry.boundingSphere.clone();
        }
        bound.applyMatrix4(node.matrixWorld);
        if (bound.radius > 330) return;
        nearby.push({ node, x: bound.center.x, z: bound.center.z, radius: bound.radius });
      });
    }
    focusX = 1e6;
    sky.sun.shadow.needsUpdate = true;
  }
  function cull(x, z) {
    if ((focusX - x) ** 2 + (focusZ - z) ** 2 < 64) return;
    const radius = quality ? 246 : 142;
    for (const entry of nearby) {
      entry.node.visible = (entry.x - x) ** 2 + (entry.z - z) ** 2 < (radius + entry.radius) ** 2;
    }
    focusX = x;
    focusZ = z;
  }
  function show(index, driver) {
    if (stage) {
      disposeTree(stage);
      stage = null;
      racers = [];
      ghost = null;
    }
    buildWorld(index);
    menu = true;
    showroom.visible = true;
    if (previewId !== driver) {
      disposeTree(preview?.root);
      preview = kart(scene, drivers[driver], driver + 1);
      previewBorn = timer;
      previewId = driver;
    }
    preview.root.visible = true;
    preview.root.position.copy(showroom.position);
  }
  function start(race, record) {
    buildWorld(race.course.index);
    if (stage) disposeTree(stage);
    menu = false;
    showroom.visible = preview.root.visible = false;
    stage = group(scene);
    racers = race.grid.map((k) => kart(stage, drivers[k.id], k.id + 1, k.human));
    lastBest = race.mode === 'time' ? record : null;
    ghost = null;
    if (lastBest?.trace?.length) {
      const id = lastBest.driver || 0;
      ghost = kart(stage, drivers[id] || drivers[0], id + 1, false);
      ghost.root.traverse((node) => {
        if (!node.isMesh) return;
        node.material.transparent = true;
        node.material.opacity = 0.24;
        node.material.depthWrite = false;
      });
    }
    drawPickups = pickups(stage, race);
    drawSparks = sparks(stage, course);
    frameNo = 0;
  }
  function menuCamera(t) {
    const aspect = camera.aspect;
    const mobile = aspect < 0.94;
    // Keep the UI clear of the vehicle in both portrait and landscape.
    const pos = showroom.position;
    const scale = mobile ? Math.max(1, 0.65 / aspect) : Math.max(1, 1.3 / aspect);
    const arc = t * 0.33;
    const yaw = -0.154 + 0.048 * Math.sin(arc);
    const radius = (mobile ? 5.4 : 5.25) * scale;
    const offset = mobile ? 0 : (0.65 + 0.28 * aspect) * scale;
    const lookHeight = mobile ? 1.21 : 1.39;
    target.set(pos.x + offset * Math.cos(yaw), lookHeight, pos.z - offset * Math.sin(yaw));
    camera.position.set(
      target.x - Math.sin(yaw) * radius,
      mobile ? 1.45 : 1.61 + Math.cos(arc) * 0.036,
      target.z - Math.cos(yaw) * radius
    );
    camera.fov = mobile ? 60 : 42;
    camera.clearViewOffset();
    camera.lookAt(target);
    if (mobile) camera.setViewOffset(width, height, 0, Math.round(height * 0.134), width, height);
    preview.root.rotation.y = 2.251 + 0.066 * Math.sin(arc) - 0.44 * Math.exp(-(timer - previewBorn) * 6);
    preview.update({ turn: 0.17 }, t, true);
    sunCenter.copy(pos);
  }
  function follow(race, elapsed, dt) {
    const k = race.player,
      a = course.sample(k.s, k.d);
    const portrait = camera.aspect < 0.94;
    const pre = limit((race.countdown - 0.35) / 2.65, 0, 1);
    const mode = cameraMode;
    const distance = [5.76, 8.23, 3.12][mode] + pre * 2.72 + (portrait ? 0.86 : 0);
    const side = mode === 2 ? -1.27 : 0;
    const offset = limit(k.d * (mode === 2 ? 0.82 : 0.75) + side, -3.94, 3.94);
    const behind = course.sample(k.s - distance, offset);
    const front = course.sample(k.s + (mode === 2 ? 5.8 : 7.7) + k.speed * 0.068, k.d * 0.74 + side * 0.32);
    const baseFov = portrait ? 79 : [62, 55, 73][mode];
    const fov = baseFov + k.speed * 0.12 + (k.boost > 0 ? 6.2 : 0);
    if (frameNo < 1) camera.fov = fov;
    camera.fov = decay(camera.fov, fov, 6, dt);
    camera.clearViewOffset();
    // The high camera ducks before crossing the start gantry (bottom of lights at 4.45 m).
    const gantry = Math.max(0, 1 - Math.abs(race.delta(k.s - distance, 0)) / 14);
    const duck = mode === 1 ? gantry * gantry * (3 - 2 * gantry) * 1.62 : 0;
    const rise = [3.06, 5.28, 0.89][mode] + pre * 1.41 - duck;
    const bump = k.impact * 0.087 * Math.sin(timer * 96);
    camera.position.set(behind.x, rise + bump + k.altitude * 0.56, behind.z);
    camera.lookAt(front.x, (mode === 2 ? 0.72 : 0.56) + k.altitude * 0.37, front.z);
    camera.rotateZ(-k.turn * 0.022 - k.drift * 0.019);
    if (portrait) camera.setViewOffset(width, height, 0, height * 0.042, width, height);
    sunCenter.set(a.x + a.tx * 11, 0, a.z + a.tz * 11);
    for (let i = 0; i < racers.length; i++) {
      const car = racers[i],
        state = race.grid[i];
      const gap = race.delta(k.s, state.s);
      const inFrame = gap > 1.45 && gap < distance + 1.28;
      const nearCamera = Math.abs(state.d - offset) < (mode === 2 ? 2.66 : 2.24);
      const blocked = inFrame && (nearCamera || gap > distance * 0.62);
      car.root.visible =
        state.human || (Math.abs(gap) < (quality ? 168 : 116) && !blocked && state.finish === null);
      if (!car.root.visible) continue;
      const p = course.sample(state.s, state.d);
      car.root.position.set(p.x, 0.017, p.z);
      car.root.rotation.y = p.yaw - state.turn * 0.128 - state.drift * 0.318 - (TAU * state.hit) / 0.62;
      car.update(state, timer + 0.49 * i, false, race.ended && state.human);
    }
    if (ghost) {
      const frame = ghostAt(lastBest, race.elapsed);
      ghost.root.visible = !!frame && Math.abs(frame.s - k.s) < 116 && Math.abs(frame.s - k.s) > 2.15;
      if (ghost.root.visible) {
        const p = course.sample(frame.s, frame.d);
        ghost.root.position.set(p.x, 0.021, p.z);
        ghost.root.rotation.y = p.yaw;
        ghost.update({ wheel: frame.s / 0.325 }, timer);
      }
    }
    drawPickups(elapsed);
    drawSparks(k, elapsed);
    frameNo++;
  }
  function render(race, dt) {
    timer += dt;
    if (menu) menuCamera(timer);
    else follow(race, timer, dt);
    camera.updateProjectionMatrix();
    cull(sunCenter.x, sunCenter.z);
    art.time.value = timer;
    sky.update(camera, timer, sunCenter, quality);
    driftLeaves(sunCenter, timer);
    road.update(timer, menu ? 0 : race.countdown);
    renderer.render(scene, camera);
  }
  resize();
  return {
    resize,
    show,
    start,
    render,
    setQuality,
    switchCamera() {
      cameraMode = (cameraMode + 1) % 3;
      return cameraMode;
    },
    environment: () => ({ course, campus: art.root, track: road.root, camera }),
    stats: () => ({ ...renderer.info.render, ...renderer.info.memory }),
  };
}
