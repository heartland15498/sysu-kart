import { limit, blend } from '../course.js';
import { grant, landing } from './boost.js';
import { locate } from './progress.js';
import { resetCar } from './recovery.js';
export function grade(delta, center, remaining) {
  if (Math.abs(delta) <= 7 && center) return 3;
  if (Math.abs(delta) <= 18) return 2;
  return delta > 18 && remaining >= 12 ? 1 : 0;
}
export function catchDeck(high, f, d) {
  if (high) return f >= 37 - 1e-8 && f <= 45 + 1e-8 && Math.abs(d) <= 2.15 + 1e-8 ? 'lake' : null;
  return Math.abs(d) <= 3.5 ? 'lower' : Math.abs(d) <= 5 ? 'float' : null;
}
export function nearLip(c, p) {
  return c.pads.find(
    (b) =>
      b.kind === 'ramp' &&
      b.seg === p.seg &&
      b.u + b.length / 2 >= p.u &&
      b.u + b.length / 2 - p.u <= p.speed * 0.15 + 0.35 &&
      Math.abs(b.d - p.d) <= b.width / 2 + 0.3
  );
}
export function airTime(a, height = 0) {
  return (a.v + Math.sqrt(a.v * a.v + 2 * a.g * (a.y - height))) / a.g;
}
export function fly(r, p, old) {
  const c = r.course,
    t = r.tick,
    a = p.air;
  if (a.kind === 'hop') {
    if (p.seg === 'lake' && p.u >= c.lip) {
      p.seg = 'lower';
      locate(c, p);
      p.descent = true;
    }
    const crossed = c.pads.find(
      (b) => b.kind === 'ramp' && b.seg === p.seg && Math.abs(b.u - p.u) <= b.length / 2
    );
    if (crossed) p.blockRamp = p.round + ':' + crossed.id;

    const q = (t - a.start) / 66;
    p.y = p.surface.height + 3.8 * q * (1 - q);
    if (q < 1) return;
    p.air = null;
    p.landed = t;
    return;
  }
  const time = (t - a.start) / 120,
    lake = a.kind === 'lake';
  p.y = a.y + a.v * time - (a.g * time * time) / 2;
  let layer, at;
  function crossing(h, high) {
    const seconds = airTime(a, h),
      f = 1 - (time - seconds) * 120;
    if (f < -1e-7 || f > 1 + 1e-7) return;
    const u = blend(old.u, p.u, f),
      d = blend(old.d, p.d, f);
    const result = catchDeck(high, u - c.lip, d);
    if (result) {
      at = f;
      layer = result;
    }
  }
  if (lake) {
    crossing(1.5, true);
    if (!layer) crossing(0, false);
    if (!layer && p.y <= 0) {
      if (c.water(p.x, p.z)) {
        if (p.y > -0.053) return;
        return resetCar(r, p, '落水');
      }
      layer = 'bank';
      at = 1;
      a.cancel = true;
    }
    if (!layer) return;
    p.seg = layer === 'lake' ? 'lake' : 'lower';
    if (layer === 'float' || layer === 'bank') {
      p.speed *= 0.97;
      p.moveYaw = p.surface.yaw;
      p.d = Math.sign(p.d) * 2.8;
    }
  } else {
    if (p.y > 0) return;
    at = 1 - (time - airTime(a)) * 120;
  }
  p.landU = limit(at, 0, 1);
  const press = p.keys.edges.find((e) => e.action === 'drift' && e.type === 'down' && e.u >= p.landU);
  if (press) {
    if (a.trick === t) a.trick = null;
    if (p.keys.drift) p.pre = t;
  }
  p.landed = t;
  p.air = null;
  locate(c, p);
  const level = a.cancel || a.trick == null ? 0 : grade(a.trick - a.tick, a.center, t - a.trick);
  if (level) {
    landing(p, t, a.id, level);
    p.tricks++;
    p.lastGrade = level;
  }
  r.emit(p, 'land', ['落地', '普通特技 +0.60', '完美特技 +1.00', '超级特技 +1.40'][level]);
}
export function pads(r, p, old) {
  const c = r.course,
    t = r.tick;
  if (p.air) {
    fly(r, p, old);
    return;
  }
  // u is local to its segment. A merge must not sweep all earlier main-road facilities.
  if (old.seg !== p.seg || old.round !== p.round) {
    p.ramp = p.launchKey = null;
    return;
  }
  const active = !p.bus && p.hit <= t;
  let ramp = null;
  for (const b of c.pads) {
    if (b.seg !== p.seg || p.u < b.u - b.length / 2 || old.u > b.u + b.length / 2) continue;
    const lake = b.id === 'timber',
      side = Math.abs(b.d - p.d),
      key = p.round + ':' + b.id;
    const end = b.u + b.length / 2;
    if (side > b.width / 2) continue;
    if (active && p.ds > 0 && !p.used.has(key) && p.blockRamp !== key) {
      p.used.add(key);
      const e = grant(p, t, b.kind, 0, key);
      r.reward(p, e, b.kind === 'green' ? '加速带' : '跳台加速');
      if (b.kind === 'ramp') p.launchKey = key;
    }
    if (b.kind !== 'ramp') continue;
    const edge = lake ? 1 : limit((b.width / 2 - side) / 0.3, 0, 1);
    if (p.u < end) {
      ramp = b;
      p.y = b.height * edge * limit(1 + (p.u - end) / b.length, 0, 1);
    } else if (old.u < end && active && p.launchKey === key && edge > 0.3 && (lake || p.speed > 8)) {
      const f = (end - old.u) / (p.u - old.u);
      const v = p.speed * Math.max(0, Math.cos(p.moveYaw - p.surface.yaw));
      p.air = {
        kind: lake ? 'lake' : 'ramp',
        id: key,
        y: b.height * edge,
        tick: t,
        start: t - 1 + f,
        center: side <= b.width / 4,
        trick: p.trickPre,
        v: lake ? 8.1 * limit(v / (148 / 3.6), 0, 1) : 0.137 * p.speed * edge,
        g: lake ? 18 : 17,
      };
      p.assistSteer = 0;
      p.y = p.air.y;
      p.trickPre = null;
      p.launchKey = null;
    }
  }
  p.ramp = ramp;
  if (!ramp) {
    p.launchKey = p.blockRamp = null;
    if (!nearLip(c, p)) p.trickPre = null;
  }
  if (p.seg === 'lake' && p.u >= c.lip && old.u < c.lip && !p.air) {
    p.seg = 'lower';
    locate(c, p);
    p.descent = true;
  }
  if (p.descent) {
    p.y = 1.5 * limit(1 - (p.u - c.lip) / 12, 0, 1);
    if (!p.y || p.seg !== 'lower') p.descent = false;
  }
}
export function prediction(c, p, t) {
  // Once caught, the upper deck is still named 'lake'. Never forecast a second landing.
  if (p.seg === 'lake' && p.u >= c.lip && !p.air) return;
  const gate = c.segments.lake?.start;
  const approach =
    c.index &&
    p.seg === 'main' &&
    p.u >= gate - (42 - c.lip) &&
    p.u < gate &&
    (p.choice === 'lake' || p.d < -1.65);
  if (!approach && (!c.lakeSeg(p.seg) || p.u > c.anchor || p.seg === 'lower' || p.u < c.lip - 42)) return;
  const remaining = approach ? c.lip + gate - p.u : Math.max(0, c.lip - p.u),
    a = p.surface.yaw - p.moveYaw;
  const speed =
    (p.air
      ? p.speed
      : Math.max(
          p.speed,
          Math.min(
            Math.max(p.energy.target, p.driver.speed + 10.8),
            Math.sqrt(p.speed ** 2 + 62 * Math.min(12, remaining))
          )
        )) * Math.cos(a);
  const flight = p.air?.kind === 'lake' ? p.air : null;
  const arc = flight || { y: 1.5, v: 8.1 * limit(speed / (148 / 3.6), 0, 1), g: 18 };
  const elapsed = flight ? (t - flight.start) / 120 : 0;
  const from = flight ? p.u - c.lip : 0;
  // Check the same two crossings as fly(). Once the car has fallen below
  // the glass it cannot switch back to it by advancing into the catch zone.
  for (const high of [true, false]) {
    const duration = airTime(arc, high ? 1.5 : 0);
    if (high && flight && elapsed >= duration) continue;
    const travel = speed * Math.max(0, duration - elapsed);
    const f = from + travel;
    const d = p.d + Math.tan(a) * (remaining + travel);
    const layer = catchDeck(high, f, d);
    if (layer || !high)
      return { speed, f, d, layer, from, startD: flight ? p.d : 0, elapsed, duration, v: arc.v };
  }
}
