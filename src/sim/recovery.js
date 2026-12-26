import { clearSteering } from './drive.js';
import { place, locate } from './progress.js';
import { fresh, disconnect } from './drift.js';
import { boostState } from './boost.js';
export function interruptCar(p, reason, t) {
  p.power = boostState();
  if (reason === 'bell') {
    p.stun = Math.max(p.stun, t + 18);
    return;
  }
  p.drift = fresh();
  p.grace = p.draft = 0;
  p.drop = 0;
  p.discardId = p.pre = p.trickPre = null;
  if (p.air) p.air.cancel = true;
  if (reason !== 'hit') {
    p.shield = 0;
    p.bus = 0;
    p.flash = 0;
  }
}
export function resetCar(r, p, reason) {
  const c = r.course,
    water = reason === '落水';
  if (water) p.splash = { x: p.x, z: p.z };
  interruptCar(p, 'reset', r.tick);
  disconnect(p);
  clearSteering(p);
  const max = water && c.segments.lake ? p.round * c.length + c.segments.lake.start - 4 : p.s;
  const free = (q) =>
    r.grid.every((b) => b === p || b.finish || b.rescue || Math.hypot(b.x - q.x, b.z - q.z) > 2.3);
  const safe = p.safe.findLast((q) => q.s <= max && free(q)) || p.safe.findLast((q) => q.s <= max);
  if (safe) place(c, p, safe.seg, safe.u, 0, 0, safe.round);
  else place(c, p, p.seg, p.u, 0, 0, p.round);
  p.safe = p.safe.filter((q) => q.s <= p.s);
  Object.assign(p, {
    slip: 0,
    prediction: null,
    intent: 0,
    choice: null,
    stuck: 0,
    wrong: 0,
    hit: 0,
    pushes: [],
    forced: null,
    ramp: null,
    descent: false,
    launchKey: null,
    blockRamp: null,
    wall: false,
    wallSide: 0,
    resetAt: r.tick,
    rescue: water ? 144 : 0,
  });
  p.paths.forEach((id, key) => {
    const [round] = key.split(':');
    if (+round * c.length + c.segments[id].start > p.s) p.paths.delete(key);
  });
  r.objects = r.objects.filter((o) => o.target !== p);
  if (r.mode === 'time') r.practice ||= reason;
  r.emit(p, 'reset', reason + (water ? ' · 救援中' : ' · 已复位'));
}
export function recovery(r, p, k) {
  const t = r.tick,
    c = r.course;
  p.wrong = p.ds * 120 < -2 ? p.wrong + 1 : 0;
  if (p.wrong === 120) r.emit(p, 'wrong', '逆行 · 请掉头');
  if (p.wrong >= 360) return resetCar(r, p, '逆行');
  if (
    !p.air &&
    p.hit <= t &&
    (k.gas || p.auto) &&
    !k.brake &&
    (p.wall || p.speed < 2 || p.stuck) &&
    p.ds * 120 < 1
  ) {
    if (!p.stuck) p.trappedAt = p.s;
    p.stuck++;
    if (p.stuck === 42 && p.wall) {
      const d = p.d - Math.sign(p.d) * 0.3,
        q = c.surface(p.seg, p.u, d);
      if (r.grid.every((b) => b === p || Math.hypot(b.x - q.x, b.z - q.z) > 1.3)) p.d = d;
      locate(c, p);
      p.speed = 0;
    }
    if (p.s - p.trappedAt >= 0.5) {
      p.stuck = 0;
      return;
    }
    if (p.stuck === 96) {
      p.pushes = [];
      p.unpin = t + 60;
    }
    if (p.stuck >= 180) return resetCar(r, p, '夹困');
  } else p.stuck = 0;
  if (
    !p.air &&
    !p.wall &&
    !p.ramp &&
    p.ds > 0 &&
    !(c.lakeSeg(p.seg) && p.u < c.anchor) &&
    !c.pads.some((b) => b.seg === p.seg && Math.abs(p.u - b.u) <= b.length / 2 + 1)
  ) {
    const approach = c.index ? c.segments.lake.start - 4 : null;
    const common = c.index && p.seg === 'main' && p.u >= approach && p.u < approach + 0.5;
    if (common || p.s - (p.safe.at(-1)?.s ?? -999) > 3) {
      const u = common ? approach : p.u;
      p.safe.push({
        ...c.surface(p.seg, u),
        seg: p.seg,
        u,
        round: p.round,
        s: p.round * c.length + c.progress(p.seg, u),
      });
    }
  }
}
