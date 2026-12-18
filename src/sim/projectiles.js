import { advance, locate } from './progress.js';
import { grant } from './boost.js';
import { blend, limit } from '../course.js';
import { strike, commit } from './items.js';
const path = (o) => ({ seg: o.seg, d: o.d, u: o.u, round: o.round, y: o.y, s: o.s });
function plane(r, o) {
  const { course: c, tick: t } = r,
    b = o.target;
  if (b.bus || b.finish || b.rescue || b.resetAt === t) return (o.dead = true);
  if (o.unfold) {
    const a = o.owner;
    if (a.s >= b.s) return (o.dead = true);
    Object.assign(o, path(a));
    locate(c, o);
  }
  const d = c.gap(o, b),
    closing = 62 - b.speed * Math.cos(b.surface.yaw - b.moveYaw);
  if (d <= 0 || (!isFinite(d) && o.s >= b.s && o.seg === 'main' && o.u >= (c.segments[b.seg]?.end ?? 0)))
    return (o.dead = true);
  const eta = closing > 0 ? d / closing : Infinity,
    age = t - o.born;
  if (o.unfold) {
    if (age < 36 || age + eta * 120 < 66) return;
    o.unfold = false;
    o.fire = t;
  }
  if (t - o.fire > 960) return (o.dead = true);
  if (!o.locked) {
    if (isFinite(d)) o.d = b.d;
    o.route = b.seg === 'lower' ? 'lake' : b.seg;
    if (eta <= 0.5) {
      o.locked = t;
      r.emit(b, 'lock', '纸飞机定线 · 变线躲避');
    }
  }
  o.moveYaw = o.surface.yaw;
  advance(c, o, 62 / 120, 0, o.route);
  if (o.seg === 'lake' && o.u >= c.lip) {
    o.seg = 'lower';
    locate(c, o);
  }
  o.d = limit(o.d, -o.surface.left, o.surface.right);
  locate(c, o);
}
function move(r, o) {
  const c = r.course,
    t = r.tick;
  if (o.kind === 'plane') return plane(r, o);
  if (o.kind === 'banana') {
    o.dead = t - o.born >= 1002;
    return;
  }
  if (t - o.born > 360 || o.distance >= 120) return (o.dead = true);
  const step = Math.min(56 / 120, 120 - o.distance);
  advance(c, o, step);
  o.distance += step;
  if (o.seg === 'lake' && o.u >= c.lip) {
    o.seg = 'lower';
    locate(c, o);
  }
  if (o.d > o.surface.right || o.d < -o.surface.left) {
    if (o.bounced) return (o.dead = true);
    o.bounced = true;
    o.moveYaw = 2 * o.surface.yaw - o.moveYaw;
    o.d = 2 * (o.d > o.surface.right ? o.surface.right : -o.surface.left) - o.d;
    locate(c, o);
  }
}
export function crossing(c, a, b) {
  const x = c.gap(a.old, b.old),
    y = c.gap(a, b);
  if (!isFinite(x) || !isFinite(y) || x * y > 0 || Math.abs(x - y) > 2) return null;
  return x === y ? 0 : x / (x - y);
}
const lateral = (a, b, u) => Math.abs(blend(a.old.d - b.old.d, a.d - b.d, u));
export function resolve(r, cars, plans) {
  const c = r.course,
    t = r.tick,
    events = [],
    hits = new Map(cars.map((p) => [p, []]));
  const valid = (p, u) => u < (p.finishU ?? Infinity);
  const inReach = (a, b, u) => {
    const start = c.gap(a.old || a, b.old || b),
      end = c.gap(a, b);
    return Math.abs(isFinite(start) && isFinite(end) ? blend(start, end, u) : u < 0.5 ? start : end) <= 12;
  };
  for (const p of cars) {
    const action = plans.get(p);
    if (!action || !valid(p, action.u)) continue;
    if (action.kind === 'bell' || action.kind === 'shield')
      events.push({ u: action.u, priority: 0, p, action });
  }
  for (const o of r.objects) {
    o.old = path(o);
    if (o.born < t) move(r, o);
  }
  const active = r.objects.filter((o) => !o.dead && !o.unfold && o.born < t);
  for (const o of active) {
    for (const b of active) {
      if (b.id <= o.id || b.owner === o.owner) continue;
      const banana = o.kind === 'banana' || b.kind === 'banana';
      if (banana ? o.kind === b.kind : o.kind !== 'book' || b.kind !== 'book') continue;
      const u = crossing(c, o, b);
      if (u !== null && lateral(o, b, u) <= (banana ? 0.85 : 0.9)) events.push({ u, priority: 1, o, b });
    }
    if (o.kind === 'banana' && t - o.born < 42) continue;
    for (const p of cars) {
      if (p.bus || p === o.owner || (o.target && o.target !== p)) continue;
      const u = crossing(c, o, p);
      if (u == null || !valid(p, u)) continue;
      const sec = p.air ? (t - 1 + u - p.air.start) / 120 : 0;
      const h =
        p.air?.kind === 'hop'
          ? p.surface.height + 3.8 * (sec / 0.55) * (1 - sec / 0.55)
          : p.air
            ? p.air.y + p.air.v * sec - (p.air.g * sec * sec) / 2
            : blend(p.old.y, p.y, u);
      const height = h - blend(o.old.y, o.y, u);
      const touch =
        lateral(o, p, u) <= (o.target ? 0.95 : o.kind === 'book' ? 0.9 : 0.85) &&
        height <= (o.target ? 0.65 : 0.35);
      if (touch || o.target)
        events.push({ u, priority: 2, o, p, touch: touch && (!o.target || t - o.born >= 66) });
    }
  }
  events.sort(
    (a, b) => a.u - b.u || a.priority - b.priority || (a.o?.id ?? 0) - (b.o?.id ?? 0) || a.p?.id - b.p?.id
  );
  for (const { u, priority, o, b, p, action, touch } of events) {
    if (priority === 0) {
      if (hits.get(p).some((h) => h.u < u && h.kind !== 'bell') && p.shield <= t && p.immune <= t) continue;
      commit(r, p, action);
      if (action.kind === 'shield') continue;
      let any = false;
      for (const q of cars)
        if (q !== p && valid(q, u) && !q.bus && q.immune <= t && inReach(p, q, u)) {
          hits.get(q).push({ owner: p, kind: 'bell', u });
          any = true;
        }
      for (const m of r.objects)
        if (!m.dead && m.owner !== p && inReach(p, m, u)) {
          m.dead = true;
          any = true;
          p.stats.intercepts++;
        }
      if (!any) grant(p, t, 'bell');
      continue;
    }
    if (o.dead || !valid(o.owner, u)) continue;
    if (priority === 1) {
      if (b.dead || !valid(b.owner, u)) continue;
      b.dead = o.dead = true;
      b.owner.stats.intercepts++;
      o.owner.stats.intercepts++;
    } else {
      o.dead = true;
      if (touch) hits.get(p).push({ owner: o.owner, kind: o.kind, u });
    }
  }
  for (const p of cars) {
    strike(r, p, hits.get(p));
    const action = plans.get(p);
    if (action && action.kind !== 'bell' && action.kind !== 'shield' && valid(p, action.u))
      commit(r, p, action);
  }
  r.objects = r.objects.filter((o) => !o.dead);
}
export function warnings(r) {
  for (const p of r.grid) {
    const list = r.objects
      .filter((o) => o.target === p)
      .map((o) => {
        const d = r.course.gap(o, p),
          eta = Math.max(
            d / (62 - p.speed * Math.cos(p.surface.yaw - p.moveYaw)),
            (66 + o.born - r.tick) / 120
          );
        const first = eta <= 0.5 && !o.close;
        o.close = eta <= 0.5;
        return { id: o.id, d, eta, first, locked: o.locked, line: o.d, seen: o.seen };
      })
      .sort((a, b) => a.eta - b.eta);
    p.warning = list.length ? { ...list[0], count: list.length } : null;
  }
}
