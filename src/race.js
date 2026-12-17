import { drivers, items, stepTime } from './config.js';
import { decay, limit, mod, randomSource } from './course.js';

const resetKeys = { gas: false, brake: false, steer: 0, drift: false };
const effects = ['boost', 'shield', 'hit', 'immune', 'impact', 'padLock', 'wave', 'draftRest'];
const lanes = [-2.85, 0, 2.85];
const pickupTable = ['sprint', 'plane', 'bell', 'shield'];

function racer(id, slot, human) {
  return {
    id,
    slot,
    human,
    rank: slot + 1,
    s: -6 - Math.floor(slot / 2) * 4.8,
    d: slot % 2 ? 1.55 : -1.55,
    speed: 0,
    slide: 0,
    wheel: 0,
    turn: 0,
    drift: 0,
    charge: 0,
    draft: 0,
    item: null,
    wait: 0,
    finish: null,
    laps: [],
    altitude: 0,
    vertical: 0,
    pitch: 0,
    landing: 0,
    airborne: false,
    boost: 0,
    shield: 0,
    hit: 0,
    immune: 0,
    impact: 0,
    padLock: 0,
    wave: 0,
    draftRest: 0,
  };
}

export function clockText(t) {
  if (!Number.isFinite(t)) return '—';
  const n = Math.floor(Math.max(0, t) * 100);
  const pair = (n) => String(n).padStart(2, '0');
  return pair(Math.floor(n / 6000)) + ':' + pair(Math.floor(n / 100) % 60) + '.' + pair(n % 100);
}

export function createRace(course, driver = 0, mode = 'cup', seed = 1947) {
  const timeTrial = mode === 'time';
  const laps = timeTrial ? 1 : course.laps;
  const rng = randomSource(seed);
  const end = course.length * laps;
  const player = racer(driver, timeTrial ? 0 : 4, true);
  const grid = [player];
  if (timeTrial) player.d = 0;
  else {
    const order = [0, 1, 2, 3, 4, 5].filter((id) => id !== driver);
    order.forEach((id, i) => grid.push(racer(id, [0, 3, 2, 1, 5][i], false)));
  }
  const crates = timeTrial ? [] : course.boxes.flatMap((s) => lanes.map((d) => ({ s, d, cool: 0 })));
  const flights = [];
  const events = [];
  const replay = [];
  let tick = -3 / stepTime,
    ended = false,
    time = 0,
    startHeld = -10;
  const delta = (a, b) => mod(a - b + course.length / 2, course.length) - course.length / 2;
  const emit = (kind, message = '', duration = 1.05) => events.push({ kind, message, duration, time });

  function turbo(k, duration, message) {
    k.boost = Math.max(k.boost, duration);
    if (k.human) emit('boost', message, 0.85);
  }

  function strike(k, impulse) {
    if (k.immune > 0 || k.finish !== null) return;
    if (k.shield > 0) {
      k.shield = 0;
      k.immune = 1.2;
      if (k.human) emit('protect', '花盾挡住了攻击');
      return;
    }
    k.hit = 0.62;
    k.immune = 2.4;
    k.boost = k.charge = k.drift = 0;
    k.speed *= 0.55;
    k.slide = impulse;
    if (k.human) emit('crash', '打滑了！');
  }

  function use(k = player) {
    if (!k.item || k.hit > 0 || timeTrial || tick < 0 || ended || k.finish !== null) return false;
    const type = k.item;
    k.item = null;
    if (k.human) emit('use', items[type].title);
    if (type === 'sprint') turbo(k, 2.4, '汽水冲刺');
    if (type === 'shield') k.shield = 8;
    if (type === 'bell') {
      k.wave = 0.68;
      let count = 0;
      for (const other of grid) {
        if (other !== k && Math.abs(delta(k.s, other.s)) < 19) {
          strike(other, other.d > k.d ? 5 : -5);
          count++;
        }
      }
      if (!count) turbo(k, 0.9, '铃声助推');
    }
    if (type === 'plane') {
      const target = grid
        .filter((o) => o !== k && o.finish === null && delta(o.s, k.s) > 0)
        .sort((a, b) => delta(a.s, k.s) - delta(b.s, k.s))[0];
      if (target && delta(target.s, k.s) < 145) {
        flights.push({ owner: k, target, s: k.s + 1.1, d: k.d, age: 0 });
        if (target.human) emit('alert', '后方有纸飞机！');
      } else turbo(k, 1.25, '顺风加速');
    }
    return true;
  }

  function botCommands(k) {
    const arc = course.curve(k.s + 15, 11);
    let lane = 1.8 * Math.sin(k.s * 0.022 + k.id * 2.7) + limit(arc * 64, -2.1, 2.1);
    for (const [s, side] of course.pads) {
      const gap = delta(s, k.s);
      if (gap > 0 && gap < 38 && (k.slot + Math.floor(s) + k.laps.length) % 4 !== 0) lane = side;
    }
    for (const other of grid) {
      const ds = delta(other.s, k.s);
      if (ds > 0 && ds < 7 && Math.abs(k.d - other.d) < 2.25) {
        lane = other.d < k.d ? other.d + 2.4 : other.d - 2.4;
      }
    }
    const target = limit(lane, -3.6, 3.6);
    const steer = limit((target - k.d) * 0.54 - k.slide * 0.16 + course.curve(k.s) * 13, -1, 1);
    const catchUp = limit((player.s - k.s) * 0.022, -1.6, 2.25);
    const ability = 30.3 - k.slot * 0.44 + 0.48 * Math.cos(time * 0.82 + k.id);
    const caution = Math.min(9, Math.abs(arc) * 160);
    return { steer, vmax: ability + catchUp - caution, gas: time > k.slot * 0.065 + 0.065 };
  }

  function drive(k, keys, dt) {
    for (const property of effects) k[property] = Math.max(0, k[property] - dt);
    const human = k.human;
    let input = human ? keys : botCommands(k);
    if (k.finish !== null) input = { gas: false, steer: 0, brake: true, vmax: 0 };
    if (k.hit) input = resetKeys;
    const steer = limit(input.steer || 0, -1, 1);
    const def = drivers[k.id];
    const curvature = course.curve(k.s, 6);
    const drifting = input.drift && Math.abs(steer) > 0.15 && k.speed > 9;
    k.turn = decay(k.turn, steer, 10, dt);
    k.drift = decay(k.drift, drifting ? steer : 0, drifting ? 7 : 11, dt);
    if (drifting) {
      const matched = curvature * steer > 0.0038;
      k.charge = Math.min(2.2, k.charge + dt * (matched ? 1.95 : 0.34));
    } else if (k.charge > 0) {
      if (k.charge >= 0.48) {
        const great = k.charge >= 1.32;
        turbo(k, (great ? 1.65 : 0.85) * def.turbo, great ? '完美漂移' : '漂移加速');
      }
      k.charge = 0;
    }
    // Curvature moves a car outwards. The assist steers with the track, not across lanes.
    const pull = limit(curvature * k.speed * k.speed * 0.54, -29, 29);
    const grip = drifting ? 2.9 : 4.25;
    const force = steer * (drifting ? 34 : 27) * (human ? def.handling : 1);
    k.slide = limit(k.slide + (force - pull - k.slide * grip) * dt, -10, 10);
    k.d += k.slide * dt * Math.min(1, k.speed / 7);
    const limitD = course.half - 0.83;
    if (Math.abs(k.d) > limitD) {
      k.d = Math.sign(k.d) * limitD;
      k.slide = -Math.sign(k.d) * Math.max(1.35, Math.abs(k.slide) * 0.43);
      if (!k.impact) {
        k.speed *= 0.77;
        k.impact = 0.48;
        if (human) emit('scrape', '', 0);
      }
    }
    const baseSpeed = human ? def.speed : input.vmax;
    const rough = Math.abs(k.d) > limitD - 0.3;
    let desired = (baseSpeed || 0) - (rough ? 8 : 0) + (k.boost ? 10.8 : 0);
    if (drifting) desired -= 1.2;
    const braking = input.brake || k.hit > 0;
    if (braking || !(input.gas || k.boost)) {
      k.speed = Math.max(0, k.speed - dt * (braking ? 25 : 8));
    } else {
      const acceleration = k.boost ? 31 : 15.8 - k.speed * 0.19;
      k.speed += limit(desired - k.speed, -18 * dt, acceleration * dt);
    }
    const old = k.s;
    k.s += (k.speed * dt) / limit(1 - curvature * k.d, 0.79, 1.21);
    k.wheel = mod(k.wheel + (k.speed * dt) / 0.325, 2 * Math.PI);
    if (k.finish !== null) return;
    // Move up the wedge, launch from its lip, then let gravity handle the free flight.
    k.landing = Math.max(0, k.landing - dt);
    if (k.airborne) {
      k.vertical -= 17 * dt;
      k.altitude += k.vertical * dt;
      k.pitch = decay(k.pitch, limit(-k.vertical * 0.022, -0.13, 0.135), 9, dt);
      if (k.altitude <= 0) {
        k.landing = 0.23;
        k.vertical = 0;
        k.altitude = 0;
        k.airborne = false;
      }
    } else {
      let ramp = 0;
      for (const [s, offset, raised] of course.pads) {
        if (!raised) continue;
        const at = delta(k.s, s),
          side = Math.abs(k.d - offset);
        if (at < -2.52 || at > 3.04 || side > 1.94) continue;
        const edge = limit((1.94 - side) / 0.44, 0, 1);
        ramp = limit((at + 2.52) / 5, 0, 1) * 0.59 * edge;
        if (at >= 2.47 && delta(old, s) < 2.47 && k.speed > 8 && edge > 0.3) {
          k.airborne = true;
          k.vertical = 0.137 * k.speed * edge;
          if (human) emit('boost', '飞跃！', 0.7);
        }
      }
      k.altitude = ramp;
      k.pitch = decay(k.pitch, ramp > 0 ? -0.115 : 0, 23, dt);
    }
    if (k.s >= (k.laps.length + 1) * course.length) {
      const crossed = time - (dt * (k.s - (k.laps.length + 1) * course.length)) / (k.s - old);
      k.laps.push(crossed - (k.lastLap || 0));
      k.lastLap = crossed;
      if (k.s >= end) k.finish = crossed;
      else if (human) emit('lap', k.laps.length === laps - 1 ? '最后一圈' : '第 ' + (k.laps.length + 1) + ' 圈');
    }
    if (k.padLock === 0) {
      for (const [s, side] of course.pads) {
        if (Math.abs(delta(s, k.s)) < 2.45 && Math.abs(side - k.d) < 1.65) {
          turbo(k, 1.15, '加速带');
          k.padLock = 0.7;
          break;
        }
      }
    }
    if (timeTrial) return;
    if (human && k.draftRest <= 0) {
      const following = grid.some(
        (o) => o !== k && delta(o.s, k.s) > 2.1 && delta(o.s, k.s) < 12 && Math.abs(k.d - o.d) < 1.55
      );
      k.draft = limit(k.draft + dt * (following ? 1 : -1.5), 0, 1);
      if (k.draft >= 1) {
        turbo(k, 0.9, '尾流超车');
        k.draft = 0;
        k.draftRest = 1.7;
      }
    }
    if (!k.item) {
      for (const box of crates) {
        if (box.cool > 0 || Math.abs(delta(k.s, box.s)) > 1.15 || Math.abs(k.d - box.d) > 1.48) continue;
        box.cool = 1.75;
        k.item = pickupTable[Math.floor(rng() * pickupTable.length)];
        if (k.rank === 1 && k.item === 'plane') k.item = 'shield';
        if (k.rank >= 5 && rng() < 0.39) k.item = 'sprint';
        k.wait = 0.78 + rng() * 2.6;
        if (human) emit('pickup', '获得' + items[k.item].title, 0.95);
        break;
      }
    }
    if (!human && k.item && (k.wait -= dt) <= 0) use(k);
  }

  function step(keys = resetKeys) {
    if (ended) return;
    const dt = stepTime;
    tick++;
    if (tick <= 0) {
      if (keys.gas && startHeld < -5) startHeld = tick * dt;
      if (!keys.gas) startHeld = -10;
      if (tick === 0) {
        emit('go');
        if (keys.gas && startHeld >= -1.1) turbo(player, 0.98, '完美起步');
      } else if (tick % 120 === 0) emit('tick');
      return;
    }
    time = tick * dt;
    for (const box of crates) box.cool = Math.max(0, box.cool - dt);
    for (const k of grid) drive(k, keys, dt);
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i];
      f.age += dt;
      f.s += 57 * dt;
      f.d = decay(f.d, f.target.d, 6, dt);
      const caught = delta(f.target.s, f.s) < 1.05;
      if (caught && f.target.finish === null) {
        const defended = f.target.shield || f.target.immune;
        strike(f.target, f.target.d < 0 ? 3.7 : -3.7);
        if (f.owner.human && !defended) emit('pickup', '命中 ' + drivers[f.target.id].name);
      }
      if (caught || f.age > 7 || f.target.finish !== null) flights.splice(i, 1);
    }
    for (let i = 0; i < grid.length; i++) {
      for (let j = i + 1; j < grid.length; j++) {
        const a = grid[i],
          b = grid[j];
        if (a.finish !== null || b.finish !== null || Math.abs(a.altitude - b.altitude) > 0.8) continue;
        const separation = Math.abs(delta(a.s, b.s));
        const gap = Math.abs(a.d - b.d);
        if (separation >= 2.1 || gap >= 1.66) continue;
        const dir = a.d >= b.d ? 1 : -1;
        const push = dir * Math.min(0.12, (1.66 - gap) * 0.25);
        a.d = limit(a.d + push, 0.83 - course.half, course.half - 0.83);
        b.d = limit(b.d - push, 0.83 - course.half, course.half - 0.83);
        a.slide += dir * dt * 18;
        b.slide -= dir * dt * 18;
      }
    }
    const order = [...grid].sort((a, b) => (a.finish ?? Infinity) - (b.finish ?? Infinity) || b.s - a.s);
    order.forEach((k, i) => {
      k.rank = i + 1;
    });
    if (timeTrial && (tick % 12 === 1 || player.finish !== null) && tick <= 120 * 600) {
      replay.push(Math.round(player.s * 100), Math.round(player.d * 100));
    }
    if (player.finish !== null) {
      ended = true;
      emit('finish');
    }
  }
  return {
    course,
    grid,
    player,
    mode,
    laps,
    crates,
    flights,
    events,
    replay,
    use,
    step,
    delta,
    get countdown() {
      return Math.max(0, -tick * stepTime);
    },
    get ended() {
      return ended;
    },
    get elapsed() {
      return player.finish ?? time;
    },
    get lap() {
      return Math.min(laps, player.laps.length + 1);
    },
  };
}

export function ghostAt(record, seconds) {
  const frames = record?.trace;
  if (!Array.isArray(frames) || frames.length < 4 || seconds > record.time || seconds < 0) return null;
  const t = seconds * 10;
  const i = Math.floor(t) * 2;
  if (i + 3 >= frames.length) return null;
  const u = t - Math.floor(t);
  return {
    s: (frames[i] * (1 - u) + frames[i + 2] * u) / 100,
    d: (frames[i + 1] * (1 - u) + frames[i + 3] * u) / 100,
  };
}
