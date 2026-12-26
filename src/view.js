import * as T from 'three';
import { drivers, kartSize } from './config.js';
import { angle, limit, decay, randomSource } from './course.js';
import { ghostAt } from './replay.js';
import { airTime, grade } from './sim/flight.js';
import { campus } from './art/campus.js';
import { daylight } from './art/sky.js';
import { kart } from './art/kart.js';
import { racetrack } from './art/track.js';
import { petals, pickups, sparks } from './art/effects.js';
import { group, decal, canvasMap, stamps, disposeTree, TAU } from './art/primitives.js';

// The flight simulation keeps the lake route until touchdown. Under most
// of the jump the actual receiver is the timber float, 1.5 m lower.
function roadPose(c, p) {
  const s = p.surface || p;
  const flying = p.air || p.state & 4;
  let ground = s.height,
    slope = 0,
    trim = 0;
  if (p.seg === 'lake' && p.u >= c.lip) {
    if (p.u < c.lip + 37 || Math.abs(p.d) > s.half || p.y < s.height - 0.04) ground = 0;
    else {
      trim = 0.038;
      if (p.u > c.anchor) slope = -1.5 / (c.segments.lake.length - c.anchor);
    }
  } else if (p.seg !== 'main' && p.seg !== 'lake') {
    trim = 0.012;
  } else {
    if (p.seg === 'lake') trim = 0.012;
    const b =
      p.ramp ||
      c.pads.find(
        (b) => b.seg === p.seg && Math.abs(p.u - b.u) <= b.length / 2 && Math.abs(p.d - b.d) <= b.width / 2
      );
    if (b) {
      slope = b.height / b.length;
      ground = b.height * (0.5 + (p.u - b.u) / b.length);
      trim = 0.064;
    }
  }
  const clearance = flying || p.descent ? Math.max(0, p.y - ground) : 0;
  const pitch = flying ? 0 : -Math.atan(slope) * Math.cos((p.bodyYaw ?? p.yaw) - s.yaw);
  return { clearance, pitch, y: ground + clearance + trim + 0.019 };
}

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
    disposeTree(road?.deck);
    course = courses[index];
    // The two layouts share the campus. Both racing envelopes are kept clear.
    if (!art) art = campus(scene, map, courses[1], courses[0]);
    road = racetrack(scene, course);
    road.deck.traverse((o) => {
      if (o.isMesh) art.light.use(o.material);
    });
    nearby = [];
    for (const o of [road.root, road.deck, art.root]) {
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
    road.root.visible = false;
    road.deck.visible = false;
    showroom.visible = true;
    if (previewId !== driver) {
      disposeTree(preview?.root);
      preview = kart(scene, drivers[driver], driver + 1);
      previewBorn = timer;
      previewId = driver;
    }
    const front = index === 1;
    showroom.position.set(front ? -17.33 : -40.3, 0.027, front ? 134.5 : 263.14);
    showroom.rotation.y = front ? -0.155 : Math.PI - 0.19;
    preview.root.visible = true;
    preview.root.position.copy(showroom.position);
  }
  function start(race) {
    buildWorld(race.course.index);
    if (stage) disposeTree(stage);
    menu = false;
    road.root.visible = true;
    road.deck.visible = true;
    showroom.visible = preview.root.visible = false;
    stage = group(scene);
    racers = race.grid.map((k) => kart(stage, drivers[k.id], k.id + 1, k.human));
    lastBest = null;
    road.grid.visible = race.mode === 'cup';
    ghost = null;
    for (const car of racers) car.root.scale.setScalar(course.kartScale);

    drawPickups = pickups(stage, race);
    drawSparks = sparks(stage, course);
    frameNo = 0;
    arm = 1;
    arc = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xffef69 }));
    stage.add(arc);
    reticle = new T.Mesh(
      new T.RingGeometry(0.85, 1, 24),
      new T.MeshBasicMaterial({ side: T.DoubleSide, color: 0xfff643 })
    );
    reticle.rotation.x = -Math.PI / 2;
    stage.add(reticle);
  }
  function menuCamera(t) {
    const aspect = camera.aspect;
    const mobile = aspect < 0.94;
    // Keep the UI clear of the vehicle in both portrait and landscape.
    const pos = showroom.position;
    const scale = mobile ? Math.max(1, 0.65 / aspect) : Math.max(1, 1.3 / aspect);
    const arc = t * 0.33;
    const yaw = showroom.rotation.y + (course.index === 0 && !mobile ? -0.057 : 0) + 0.018 * Math.sin(arc);
    const radius = (mobile ? 5.4 : 5.65) * scale;
    const offset = mobile ? 0 : (0.78 + 0.302 * aspect) * scale;
    const lookHeight = mobile ? 1.21 : 1.31;
    target.set(pos.x + offset * Math.cos(yaw), lookHeight, pos.z - offset * Math.sin(yaw));
    camera.position.set(
      target.x - Math.sin(yaw) * radius,
      mobile ? 1.44 : 1.731 + Math.cos(arc) * 0.035,
      target.z - Math.cos(yaw) * radius
    );
    camera.fov = mobile ? 60 : 42;
    camera.clearViewOffset();
    camera.lookAt(target);
    if (mobile) camera.setViewOffset(width, height, 0, Math.round(height * 0.134), width, height);
    preview.root.rotation.y =
      showroom.rotation.y + 2.413 + 0.066 * Math.sin(arc) - 0.44 * Math.exp(-(timer - previewBorn) * 6);
    preview.update({ turn: 0.17 }, t, true);
    sunCenter.copy(pos);
  }
  let heading = 0,
    arm = 1,
    arc,
    reticle;
  const ray = new T.Raycaster(),
    eye = new T.Vector3(),
    direction = new T.Vector3();
  function follow(race, elapsed, dt) {
    const k = race.player,
      t = Math.max(0, race.tick),
      mode = cameraMode,
      portrait = camera.aspect < 0.94;
    const dropping = k.air?.kind === 'lake' && k.y < 1.5;
    road.showUpper(k.seg === 'lower' ? 0 : dropping ? limit((k.y - 1.12) / 0.38, 0, 1) : 1, k.seg === 'lake');
    const pre = limit((race.countdown - 0.35) / 2.65, 0, 1);
    const distance = ([6.08, 9.1, 3.5][mode] + pre * 2.35 + (portrait ? 0.94 : 0)) * course.raceScale;
    const reverse = Math.cos(k.surface.yaw - k.moveYaw) < 0;
    const look = course.ahead(k, limit(k.speed * 0.3, 6, 15) * (reverse ? -1 : 1));
    const desired =
      k.moveYaw + angle(k.bodyYaw - k.moveYaw) * (k.speed < 1.39 ? 1 : k.drift.dir ? 0.15 : 0.25);
    const aim =
      desired +
      (k.speed < 1.39 ? 0 : limit(angle(look.yaw + (reverse ? Math.PI : 0) - desired), -0.10472, 0.10472));
    if (!frameNo || !dt || t - k.resetAt < 2) heading = aim;
    else heading += angle(aim - heading) * (1 - Math.exp((-Math.LN10 * dt) / k.driver.camera));
    const sx = Math.sin(heading),
      sz = Math.cos(heading),
      side = mode === 2 ? limit(-0.98, -k.surface.half + 0.65 - k.d, k.surface.half - 0.65 - k.d) : 0;
    const e = k.energy,
      zoom = race.options.reduced ? 0 : e.combo ? [0, 8, 10, 11][e.level] : e.level ? 8 : e.left ? 6.2 : 0;
    const fov =
      (portrait ? 79 : [58, 52, 70][mode]) + k.speed * 0.12 + Math.min(zoom, portrait || mode === 2 ? 8 : 11);
    camera.fov = frameNo && dt ? decay(camera.fov, fov, zoom ? 18 : 9, dt) : fov;
    camera.clearViewOffset();
    const gantry = k.seg === 'main' && Math.min(k.u, course.length - k.u) < 15;
    const rise =
      ([3.03, 5.45, 0.99][mode] + pre * 1.31 - (gantry && mode === 1 ? 1.62 : 0)) * course.raceScale;
    const focus = k.rescue > 108 ? k.splash : k;
    eye.set(focus.x, k.y + 0.52, focus.z);
    camera.position.set(focus.x - sx * distance - sz * side, k.y + rise, focus.z - sz * distance + sx * side);
    direction.subVectors(camera.position, eye);
    const total = direction.length();
    ray.set(eye, direction.normalize());
    ray.far = total + 0.25;
    let allowed = 1;
    for (const o of nearby) {
      if (
        !o.node.visible ||
        o.radius > 42 ||
        (o.x - k.x) ** 2 + (o.z - k.z) ** 2 > (o.radius + total) ** 2 ||
        o.node.userData.cameraPass
      )
        continue;
      const hit = ray.intersectObject(o.node, false)[0];
      if (hit) allowed = Math.min(allowed, Math.max(0.28, (hit.distance - 0.32) / total));
    }
    arm = Math.min(allowed, arm + dt * 4);
    camera.position.copy(eye).addScaledVector(direction, total * arm);
    camera.position.y += (1 - arm) * 0.45;
    const ahead = mode === 2 ? 3.6 : 5.5;
    camera.lookAt(focus.x + sx * ahead, k.y + (mode === 2 ? 0.52 : 0.32), focus.z + sz * ahead);
    if (portrait) camera.setViewOffset(width, height, 0, height * 0.042, width, height);
    sunCenter.set(k.x + sx * 11, 0, k.z + sz * 11);
    for (let i = 0; i < racers.length; i++) {
      const car = racers[i],
        p = race.grid[i],
        gap = Math.hypot(k.x - p.x, k.z - p.z);
      car.root.visible =
        p.human ||
        (gap < (quality ? 168 : 116) &&
          !p.finish &&
          !p.rescue &&
          Math.hypot(p.x - camera.position.x, p.z - camera.position.z) > 1.4);
      if (!car.root.visible) continue;
      const spot = p.rescue > 108 ? p.splash : p;
      const pose = roadPose(course, p);
      car.root.position.set(spot.x, p.rescue ? p.y + 0.019 : pose.y, spot.z);
      car.root.rotation.y = p.bodyYaw;
      const a = p.air;
      const end = a && a.kind !== 'hop' ? airTime(a, a.kind === 'lake' ? 1.5 : 0) : 1;
      const f = a ? limit((t - a.start) / 120 / end, 0, 1) : 0;
      const trick =
        a && !a.cancel && a.trick != null
          ? grade(a.trick - a.tick, a.center, end * 120 - a.trick + a.tick)
          : 0;
      const spin = trick === 3 ? TAU * f * f * (3 - 2 * f) : 0;
      const tilt = trick === 2 ? Math.sin(Math.PI * f) * 0.36 : 0;
      const age = t - p.landed;
      car.update(
        {
          ...p,
          clearance: pose.clearance,
          pitch: pose.pitch,
          shield: p.shield - t,
          wave: Math.max(0, (p.wave - t) / 81),
          landing: age < 28 ? (28 - age) / 120 : 0,
          driftColor: t - p.lastRelease < 30 ? p.releasedLevel : 0,
        },
        timer + 0.49 * i,
        false,
        race.ended && p.human
      );
      car.suspension.rotation.set(
        pose.pitch + (p.id === 1 ? spin - tilt : 0),
        p.id === 0 ? spin : tilt,
        p.id >= 2 ? spin : tilt
      );
      car.suspension.position.y = spin ? 0.85 * Math.sin(Math.PI * f) : 0;
      car.bubbleEffect(p, t);
      car.driver.trick(trick, f);
    }
    const pred = k.prediction;
    arc.visible = !!pred;
    reticle.visible = !!k.warning?.locked;
    if (pred) {
      const pts = [];
      for (let i = 0; i <= 32; i++) {
        const u = i / 32,
          t = pred.elapsed + (pred.duration - pred.elapsed) * u,
          a = course.surface(
            pred.layer === 'lake' ? 'lake' : 'lower',
            course.lip + pred.from + u * (pred.f - pred.from),
            pred.startD + (pred.d - pred.startD) * u
          );
        pts.push(new T.Vector3(a.x, 1.64 + pred.v * t - 9 * t * t, a.z));
      }
      arc.geometry.dispose();
      arc.geometry = new T.BufferGeometry().setFromPoints(pts);
      arc.material.color.set(pred.layer === 'lake' ? 0xfffca2 : pred.layer ? 0x70ffff : 0xff653a);
    }
    if (reticle.visible) {
      const a = course.surface(k.seg, k.u + 3, k.warning.line);
      reticle.position.set(a.x, a.height + 0.15, a.z);
    }
    if (race.ghost && !ghost) {
      lastBest = race.ghost;
      const id = race.reference.driver;
      ghost = kart(stage, drivers[id] || drivers[0], id + 1, false);
      ghost.root.scale.setScalar(course.kartScale);
      ghost.root.traverse((node) => {
        if (!node.isMesh) return;
        node.material.transparent = true;
        node.material.opacity = 0.24;
        node.material.depthWrite = false;
      });
    }

    if (ghost) {
      const frame = ghostAt(lastBest, race.elapsed, course);
      const gap = frame && Math.hypot(k.x - frame.x, k.z - frame.z);
      ghost.root.visible = !!frame && gap < 116 && gap > 1.25 * course.kartScale;
      if (ghost.root.visible) {
        const pose = roadPose(course, frame);
        ghost.root.position.set(frame.x, pose.y + 0.003, frame.z);
        ghost.root.rotation.y = frame.yaw;
        ghost.update(
          {
            ghost: true,
            pitch: pose.pitch,
            wheel: frame.s / (course.kartScale * kartSize.tireRadius),
            energy: { left: frame.state & 128 },
          },
          timer
        );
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
    art.time.quality = quality;
    if (quality && !race?.options.reduced) art.wind.value += dt;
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
    environment: () => ({ course, campus: art.root, track: road.root, camera, racers, ghost }),
    warm() {
      // Submit a tiny draw for dormant effects before GO. Compiling alone can
      // leave the driver to build pipelines on the first boost or shield.
      const dormant = [];
      racers[0].root.traverse((node) => {
        if (!node.visible) {
          dormant.push(node);
          node.visible = true;
        }
      });
      renderer.setScissor(0, 0, 1, 1);
      renderer.setScissorTest(true);
      try {
        renderer.render(scene, camera);
      } finally {
        renderer.setScissorTest(false);
        dormant.forEach((node) => (node.visible = false));
      }
      const gl = renderer.getContext();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    },
    stats: () => ({ ...renderer.info.render, ...renderer.info.memory }),
  };
}
