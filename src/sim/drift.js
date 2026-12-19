import { limit } from '../course.js';
export function fresh() {
  return {
    dir: 0,
    base: 0,
    purple: 0,
    level: 0,
    invalid: 0,
    valid: 0,
    flat: 0,
    reverse: 0,
    straight: 0,
    turn: false,
    closed: false,
    hold: 0,
    announced: 0,
    steps: 0,
  };
}
export function charge(d, professional, degrees, rate = 1) {
  d.base = Math.min(2.2, d.base + (1.95 * rate) / 120);
  if (professional) d.purple = Math.min(1, d.purple + (limit((degrees - 4) / 16, 0, 1.25) * rate) / 120);
  d.level =
    d.base >= 1.32 - 1e-9 ? (professional && d.purple >= 1 - 1e-9 ? 3 : 2) : d.base >= 0.48 - 1e-9 ? 1 : 0;
}
export function storeDrift(d) {
  d.valid = 0;
  if (++d.invalid >= 169) Object.assign(d, fresh());
  else if (d.invalid >= 121) {
    d.purple = 0;
    d.base = Math.min(0.9, d.base);
    d.level = Math.min(1, d.level);
  } else if (d.invalid >= 73) {
    d.purple = Math.min(0.5, d.purple);
    d.level = Math.min(2, d.level);
  }
}
export function disconnect(p) {
  if (p.drift.dir) p.grace = 18;
  p.pre = p.trickPre = null;
  p.drop = p.reset = 0;
  p.discardId = null;
  p.keys = {};
}
export function driftInput(p, keys, t, nearLip) {
  let released = 0;
  for (const e of keys.edges) {
    if (e.action !== 'drift') continue;
    if (e.type === 'cancel') {
      disconnect(p);
      continue;
    }
    if (e.type === 'up') {
      if (p.drift.dir && !p.grace) {
        released = p.drift.level;
        p.lastRelease = t;
        p.drift = fresh();
      }
      p.pre = null;
    } else if (p.grace) {
      p.grace = 0;
    } else if (p.air) {
      if (p.air.kind !== 'hop' && p.air.trick == null && !p.air.cancel) p.air.trick = t;
    } else if (nearLip) p.trickPre ??= t;
    else p.pre = t;
  }
  if (p.trickPre != null && t - p.trickPre > 18) p.trickPre = null;
  if (p.pre != null && (t - p.pre > 18 || !keys.drift)) p.pre = null;
  if (
    p.pre != null &&
    !p.air &&
    !p.drift.dir &&
    p.speed > 9 &&
    Math.abs(keys.steer) > 0.15 &&
    t - p.lastRelease >= 12
  ) {
    const d = (p.drift = fresh());
    d.dir = Math.sign(keys.steer);
    d.initial = Math.max(0, p.driverSteer * d.dir);
    d.residual = !!p.slip;
    p.pre = null;
  }
  return released;
}
export function driftStep(p, k, t, curve, ds) {
  const d = p.drift,
    v = p.driver,
    raw = k.steer,
    dir = d.dir,
    along = raw * dir,
    a = Math.abs(p.slip);
  if (!dir || d.residual) {
    p.slip = Math.sign(p.slip) * Math.max(0, a - v.release / 120);
    if (!p.slip) d.residual = false;
    if (!dir) return;
  }
  if (p.speed <= 0.001) {
    p.drift = fresh();
    p.grace = 0;
    return;
  }
  const grass = p.surface.material === 'grass';
  if (!grass && d.turn) {
    d.flat = Math.abs(curve) <= 0.0038 ? d.flat + Math.abs(ds) : 0;
    d.reverse = ds * 120 < -2 ? d.reverse + 1 : 0;
    if (d.flat >= 12 || curve * dir < -0.0038 || d.reverse >= 12) d.closed = true;
  }
  const open =
    !d.closed && !grass && !p.air && !p.wall && p.speed > 9 && t >= p.stun && !p.grace && !d.residual;
  const growing = open && along > 0.15 && raw * curve > 0.0038;
  const hold =
    open && Math.abs(raw) <= 0.15 && curve * dir > 0.0038 && p.finalSteer * dir > 0 && a >= 12 && d.hold > 0;
  if (!d.residual && !hold)
    p.slip =
      dir *
      limit(
        Math.abs(p.slip) +
          (along > 0.15 ? along * v.inward : along < -0.15 ? along * v.counter : -v.neutral) / 120,
        0,
        v.angle
      );
  if (growing) {
    d.turn = true;
    if (++d.valid >= 12) {
      d.invalid = 0;
      d.hold = 12;
    }
    charge(d, p.assist === 'pro' && p.allowPurple !== false, Math.abs(p.slip));
  } else {
    if (hold) {
      d.hold--;
      charge(d, p.assist === 'pro' && p.allowPurple !== false, a, 0.5);
    } else {
      d.hold = 0;
      if (open && !d.turn && along > 0.15 && Math.abs(curve) <= 0.0038 && d.straight++ < 72)
        d.base += 0.34 / 120;
    }
    storeDrift(d);
  }
  if (p.grace && !--p.grace) p.drift = fresh();
}
