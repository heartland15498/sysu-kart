import { updateGuide } from './junctions.js';
import { drivers, rules, cap, kartSize } from './config.js';
import { advance, place, select, gates, rank } from './sim/progress.js';
import { boostState, evaluate, grant, separate } from './sim/boost.js';
import { fresh, disconnect, driftInput, driftStep } from './sim/drift.js';
import { motion } from './sim/drive.js';
import { nearLip, pads, prediction } from './sim/flight.js';
import { wall, contacts, impulse, draft } from './sim/contact.js';
import { recovery, resetCar } from './sim/recovery.js';
import { plan, pickup, busStep, busEligible } from './sim/items.js';
import { resolve, warnings } from './sim/projectiles.js';
import { ai } from './sim/ai.js';
import { recordFrame } from './replay.js';
export function clockText(t, ms = false) {
  if (!Number.isFinite(t)) return '—';
  const n = Math.floor(Math.max(0, t) * (ms ? 1000 : 100));
  const num = (n, w = 2) => String(n).padStart(w, '0');
  return (
    num(Math.floor(t / 60)) + ':' + num(Math.floor(t) % 60) + '.' + num(n % (ms ? 1000 : 100), ms ? 3 : 2)
  );
}
function racer(c, id, slot, human, solo, opts) {
  const p = {
    id,
    slot,
    human,
    driver: drivers[id],
    rank: slot + 1,
    finish: null,
    gate: 0,
    lapStart: 0,
    laps: [],
    splits: [],
    lastLine: 0,
    paths: new Map(),
    used: new Set(),
    rows: new Set(),
    safe: [],
    keys: {},
    brain: { seen: {}, timing: {} },
    wheel: 0,
    axis: 0,
    steerSource: null,
    rawSteer: 0,
    driverSteer: 0,
    finalSteer: 0,
    slip: 0,
    allowPurple: human || opts.difficulty === 'hard',
    auto: human && opts.auto,
    assist: human ? opts.assist : 'pro',
    slow: opts.slow,
    switched: -999,
    safety: cap,
    safeSteps: 36,
    drift: fresh(),
    grace: 0,
    stun: 0,
    offBrake: 24,
    taps: 0,
    lastRelease: -999,
    landed: -999,
    tricks: 0,
    combos: 0,
    power: boostState(),
    draft: 0,
    draftRest: 0,
    pushes: [],
    budget: [],
    walls: 0,
    clearWall: 0,
    grind: 0,
    stuck: 0,
    wrong: 0,
    reset: 0,
    rescue: 0,
    slots: [],
    cool: 0,
    shield: 0,
    immune: 0,
    hit: 0,
    bus: 0,
    drop: 0,
    wave: 0,
    stats: {
      picked: 0,
      used: 0,
      dropped: 0,
      hits: 0,
      intercepts: 0,
      blocked: 0,
      maxGap: 0,
      closed: 0,
      byKind: {},
    },
  };
  place(
    c,
    p,
    'main',
    solo ? 0 : c.length - 6 - Math.floor(slot / 2) * 4.8,
    solo ? 0 : slot % 2 ? 1.116 : -1.116,
    0,
    solo ? 0 : -1
  );
  p.energy = evaluate(p, 0);
  p.safe.push({ seg: p.seg, u: p.u, round: p.round, s: p.s, x: p.x, z: p.z });
  return p;
}
function input(p, k) {
  const edges = k.edges ? [...k.edges] : [];
  if (!k.edges)
    for (const action of ['gas', 'brake', 'drift', 'reset', 'discard', 'use']) {
      if (!!k[action] !== !!p.keys[action]) edges.push({ action, type: k[action] ? 'down' : 'up', u: 0 });
    }
  p.keys = { steer: 0, ...k, edges };
  return p.keys;
}
export function createRace(course, driver = 0, mode = 'cup', seed = 1947, options = {}) {
  const solo = mode === 'time',
    laps = solo ? 1 : course.laps;
  const opts = {
    assist: 'standard',
    difficulty: 'normal',
    auto: false,
    autoItems: false,
    slow: true,
    predict: true,
    ...options,
    rules,
  };
  const player = racer(course, driver, solo ? 0 : 4, true, solo, opts),
    grid = [player];
  if (!solo)
    drivers
      .map((_, i) => i)
      .filter((id) => id !== driver)
      .forEach((id, i) => grid.push(racer(course, id, [0, 3, 2, 1, 5][i], false, false, opts)));
  const crates = solo ? [] : course.boxes.flatMap((b) => [-2.05, 0, 2.05].map((d) => ({ ...b, d })));
  const events = [],
    cars = grid.slice().sort((a, b) => a.id - b.id);
  function emit(p, kind, message = '', duration = 1.05) {
    if (p === player) events.push({ kind, message, duration, tick: r.tick, carId: p.id });
  }
  function reward(p, e, label) {
    if (e.kind === 'combo') {
      p.combos++;
      p.flash = r.tick + 38;
      const last = events.at(-1);
      if (last?.tick === r.tick && last.kind === 'boost') events.pop();
      emit(p, 'combo', ['', '蓝色组合', '橙色组合', '紫漂组合'][e.level]);
    } else emit(p, 'boost', label);
  }
  const r = {
    course,
    mode,
    seed,
    options: opts,
    player,
    grid,
    laps,
    events,
    emit,
    reward,
    tick: -360,
    elapsed: 0,
    ended: false,
    finishLine: course.length * laps,
    step,
    crates,
    objects: [],
    serial: 0,
    pairs: {},
    replay: solo ? [] : null,
    get countdown() {
      return Math.max(0, -r.tick / 120);
    },
    get lap() {
      return Math.min(laps, player.laps.length + 1);
    },
    suspend() {
      disconnect(player);
      player.start = null;
      if (player.warning) player.warning.first = false;
    },
    interrupt() {
      if (r.tick < 0) {
        r.tick = -360;
        for (const p of cars) {
          p.start = null;
          p.keys = {};
        }
      } else if (solo) r.practice ||= '运行中断';
    },
    configure(prefs) {
      if (!solo && prefs.assist !== player.assist) {
        const levels = ['pro', 'standard', 'casual'];
        player.switched = levels.indexOf(prefs.assist) > levels.indexOf(player.assist) ? r.tick : -999;
        disconnect(player);
        player.grace = 0;
        player.drift = fresh();
        separate(player);
        player.assist = opts.assist = prefs.assist;
        player.assistSteer = 0;
        player.fade = 0;
      }
      if (!solo) {
        player.auto = opts.auto = prefs.auto;
        player.slow = opts.slow = prefs.slow;
        opts.autoItems = prefs.autoItems;
      }
      opts.predict = prefs.predict;
      opts.reduced = prefs.reduced;
    },
  };
  function step(command = {}) {
    if (r.ended) return;
    const t = ++r.tick;
    if (t <= 0) {
      for (const p of cars) {
        const k = input(p, p.human ? command : { gas: t >= -90 });
        if (k.edges.some((e) => e.action === 'gas' && e.type === 'down')) p.start = t;
        if (!k.gas) p.start = null;
        if (!t && k.gas && p.start >= -132 && p.start < 0) {
          grant(p, 0, 'start');
          p.energy = evaluate(p, 0);
          emit(p, 'boost', '完美起步');
        }
      }
      if (t % 120 === 0) emit(player, t ? 'tick' : 'go');
      if (!t && solo) recordFrame(r);
      return;
    }
    r.elapsed = t / 120;
    const active = [],
      plans = new Map(),
      leader = Math.max(...grid.map((p) => p.s));
    for (const p of cars) {
      if (p.finish != null) continue;
      if (p.rescue) {
        p.rescue--;
        continue;
      }
      const k = input(p, p.human ? command : ai(r, p));
      if (k.reset) {
        if (++p.reset === 72) {
          resetCar(r, p, '手动复位');
          continue;
        }
      } else p.reset = 0;
      active.push(p);
      p.old = {
        air: p.air,
        s: p.s,
        seg: p.seg,
        u: p.u,
        d: p.d,
        y: p.y,
        round: p.round,
        x: p.x,
        z: p.z,
        speed: p.speed,
        bodyYaw: p.bodyYaw,
      };
      p.startRank = p.rank;
      p.gap = leader - p.s;
      p.struck = null;
      p.energy = evaluate(p, t - 1);
      if (!solo) {
        busStep(r, p, k);
        plans.set(p, plan(r, p, k));
      }
    }
    for (const p of active) {
      const k = p.bus ? ai(r, p, true) : p.keys,
        was = !!p.drift.dir;
      select(course, p, k);
      p.released = p.bus || p.hit > t ? 0 : driftInput(p, k, t, nearLip(course, p));
      const dist = motion(course, p, k, t, was);
      advance(course, p, dist, impulse(p, t));
      if (p.s >= r.finishLine && p.old.s < r.finishLine && p.gate === course.splits.length)
        p.finishU = (r.finishLine - p.old.s) / (p.s - p.old.s);
      p.wheel += dist / (course.kartScale * kartSize.tireRadius);
      wall(r, p);
    }
    if (!solo) {
      resolve(r, active, plans);
      contacts(r, active);
    }
    for (const p of active) {
      if (
        p.released &&
        !p.bus &&
        p.hit <= t &&
        (p.struck == null ||
          p.keys.edges.some((e) => e.action === 'drift' && e.type === 'up' && e.u > p.struck))
      ) {
        p.releasedLevel = p.released;
        reward(p, grant(p, t, 'drift', p.released), ['', '漂移加速', '完美漂移', '超级漂移'][p.released]);
      }
      pads(r, p, p.old);
      if (p.rescue) continue;
      driftStep(p, p.keys, t, course.curveOnPath(p), p.ds);
      const d = p.drift;
      if (d.level > d.announced) {
        d.announced = d.level;
        emit(p, 'charge' + d.level);
      }
      p.bodyYaw = p.moveYaw - (p.slip * Math.PI) / 180;
      if (!solo) draft(r, p, active);
      recovery(r, p, p.keys);
      if (p.resetAt === t) continue;
      gates(r, p, p.old.s);
      if (!solo && !p.finish) pickup(r, p, p.old);
      p.energy = evaluate(p, t);
      if (!solo && p.slots[0]?.kind === 'bus') p.busReady = busEligible(r, p);
      if (p.human) p.prediction = opts.predict ? prediction(course, p, t) : null;
    }
    if (!solo) {
      r.objects = r.objects.filter((o) => !o.owner.finish && !o.target?.finish);
      warnings(r);
      const best = rank(grid)[0];
      if (!best.finish)
        for (const p of grid) {
          const gap = best.s - p.s;
          p.stats.maxGap = Math.max(p.stats.maxGap, gap);
          p.stats.closed = Math.max(p.stats.closed, p.stats.maxGap - gap);
        }
    }
    updateGuide(course, player, t);
    if (player.finish != null) {
      r.elapsed = player.finish;
      r.ended = true;
      emit(player, 'finish');
    }
    if (solo) recordFrame(r);
  }
  return r;
}
