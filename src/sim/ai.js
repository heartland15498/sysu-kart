import { randomSource, limit, angle } from '../course.js';
import { pursuit, safeSpeed } from './drive.js';
export const difficulties = { easy: [0.85, 36, 72], normal: [0.92, 18, 42], hard: [0.97, 9, 24] };
export function ai(r, p, bus = false) {
  const { tick: t, course: c } = r,
    level = r.options.difficulty,
    [factor, error, reaction] = difficulties[level],
    hard = level === 'hard',
    easy = level === 'easy';
  const brain = p.brain;
  const jitter = (id) =>
    (brain.timing[id] ??= Math.round((randomSource(r.seed + id * 101 + p.id * 719)() * 2 - 1) * error));
  let lane = 0,
    choice;
  const fork = p.seg === 'main' && c.forks.find((f) => p.u < f.start && f.start - p.u <= 60);
  if (fork && !bus) {
    const prefer = (p.id + p.round) % 3;
    const congestion = r.grid.some((b) => b !== p && !b.finish && b.seg === fork.id && b.u < 10);
    const grip = p.surface.grip;
    const canTurn = safeSpeed(c, p, Math.max(10, fork.start - p.u + 20), fork.id) > p.speed * 0.55;
    const projected = Math.sqrt(p.speed ** 2 + 2 * 31 * 12) * grip;
    if (fork.id === 'lake')
      choice =
        prefer === 1 && !easy && canTurn && !congestion && projected > 35
          ? 'lake'
          : prefer === 2
            ? 'bamboo'
            : null;
    else if (fork.id === 'bamboo') choice = brain.choice === 'bamboo' ? 'bamboo' : null;
    else if (
      prefer &&
      !congestion &&
      canTurn &&
      (fork.id === 'A' || p.energy.left > 40 || p.slots[0]?.kind === 'sprint')
    )
      choice = fork.id;
    brain.choice = choice;
    if (choice) lane = choice === 'lake' ? -1 : choice === 'bamboo' ? -0.85 : fork.side * 1.63;
    else if (fork.id === 'bamboo' || fork.id === 'lake') lane = 1.1;
  }
  const pad = c.pads.find(
    (b) => b.seg === p.seg && b.u - p.u < 40 && b.u + b.length / 2 >= p.u && !p.used.has(p.round + ':' + b.id)
  );
  if (pad && !bus && (!fork || fork.start - p.u > 21)) lane = pad.d;
  const ramp = p.ramp || pad;
  if (!easy && !fork && !pad && p.seg === 'main') {
    const incoming = c.curveOnPath({ ...p, u: p.u + 16 });
    if (Math.abs(incoming) > 0.01)
      lane = Math.sign(incoming) * (Math.abs(c.curveOnPath(p)) > 0.01 ? 0.72 : -0.82);
  }

  let avoid = false,
    slow = false;
  for (const b of r.grid) {
    if (b === p || b.finish || b.bus || bus || b.rescue) continue;
    const d = c.gap(p, b);
    if (d > 0 && d < 10 && Math.abs(lane - b.d) < 1.4 && !fork) {
      lane = b.d >= 0 ? -1.55 : 1.55;
      if (d < 4 && easy) slow = true;
    }
    if (!isFinite(d) && p.seg !== 'main' && c.segments[p.seg].length - p.u < 16 && b.s > p.s && b.s - p.s < 6)
      slow = true;
  }
  const w = p.warning,
    ready = w && t - w.seen >= reaction;
  if (w?.locked && t - w.locked >= reaction && !easy) {
    lane = w.line > 0 ? -2 : 2;
    avoid = true;
  }
  for (const o of r.objects) {
    if (o.owner === p || o.target) continue;
    const dist = c.gap(p, o);
    if (dist > 0 && dist < 38) {
      brain.seen[o.id] ??= t;
      if (t - brain.seen[o.id] >= reaction && Math.abs(o.d - lane) < 1.2) {
        lane = o.d > 0 ? -1.7 : 1.7;
        avoid = true;
      }
    }
  }
  const look = limit(p.speed * (bus ? 0.43 : 0.36) + p.driver.full * 0.11, 4.5, 17);
  if (choice === 'lake' && fork.start - p.u < look + 8) lane = 1;
  let aim = pursuit(c, p, look, lane, choice);
  if (p.air?.kind === 'lake') {
    const m = Math.max(4, c.lip + 38 - p.u);
    aim = limit((-2 * (p.d + Math.tan(p.surface.yaw - p.moveYaw) * m)) / (0.023 * m * m), -1, 1);
  }

  let steer = (Math.sign(aim) * (Math.sqrt(0.16 + 2.4 * Math.abs(aim)) - 0.4)) / 1.2;
  const curve = c.curveOnPath(p);
  if (p.wrong || Math.abs(angle(p.moveYaw - p.surface.yaw)) > 1.35)
    steer = Math.sign(angle(p.moveYaw - p.surface.yaw));
  if (t % 6 === 0 || !brain.speed) brain.speed = safeSpeed(c, p, Math.max(14, p.speed * 0.85), choice) * factor;
  const brake = !p.air && (p.speed > brain.speed + 1.2 || (slow && p.speed > 22));
  const k = { gas: !slow, steer, brake, drift: false };
  if (bus) return { ...k, gas: true, brake: false };
  if (ramp?.kind === 'ramp' && !p.air) {
    const remain = ((ramp.u + ramp.length / 2 - p.u) * 120) / Math.max(1, p.speed);
    const when = (easy ? 25 : hard ? 0 : 9) + jitter(p.round * 17 + ramp.u);
    if (remain <= -when && remain <= 18 && !p.keys.drift) k.drift = true;
    brain.when = when;
  } else if (p.air && p.air.kind !== 'hop') {
    k.drift = t - p.air.tick >= Math.max(1, brain.when || 1) && p.air.trick == null;
  } else if (!avoid && Math.abs(curve) > 0.008 && p.speed > 14 && Math.abs(aim) > 0.15 && aim * curve > 0) {
    if (!p.drift.dir) brain.release = t + (easy ? 51 : hard ? 130 : 94) + jitter(t);
    k.drift =
      t < brain.release &&
      (!easy || p.drift.level < 1) &&
      (!pad || pad.u - p.u > 3 || !p.drift.level) &&
      (!p.drift.dir || p.drift.dir * aim > 0);
    if (k.drift) k.steer = limit(aim * 1.55, -1, 1);
  }
  const item = p.slots[0]?.kind;
  if (item && t >= p.cool && !p.keys.use) {
    const near = r.grid.some((b) => b !== p && !b.finish && Math.abs(c.gap(p, b)) < 12);
    const front = r.grid.find(
      (b) => b !== p && !b.finish && c.gap(p, b) > 0 && c.gap(p, b) < 145 && (!hard || b.shield <= t)
    );
    k.use = !!{
      shield: ready && (!hard || w.eta < 0.18),
      bell: (ready && w.eta < 0.38) || (near && !w),
      hop: (ready || avoid) && !k.drift,
      plane: front,
      banana: near || !front,
      book: front && Math.abs(curve) < 0.009,
      bus: true,
      sprint: !p.energy.peak && Math.abs(curve) < 0.01,
      fish: !p.energy.peak,
    }[item];
    if (!k.use && item === brain.item && t - brain.since > 650) k.discard = true;
  }
  if (item !== brain.item) {
    brain.item = item;
    brain.since = t;
  }
  return k;
}
