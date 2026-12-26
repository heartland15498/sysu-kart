import { limit, angle } from '../course.js';
import { cap, kartSize } from '../config.js';
import { extent } from './drive.js';
import { locate } from './progress.js';
import { grant } from './boost.js';
export function loss(v) {
  return v < 2 ? v * 0.015 : v < 6 ? 0.03 + (v - 2) * 0.03 : Math.min(0.3, 0.15 + (v - 6) * 0.0375);
}
export function boundary(p, side = 1) {
  return (side < 0 ? p.surface.left : p.surface.right) - extent(p.surface.yaw - p.bodyYaw);
}
export function wall(r, p) {
  if (p.air?.kind === 'lake') return;
  const side = p.d > boundary(p) ? 1 : p.d < -boundary(p, -1) ? -1 : Math.sign(p.d) || 1,
    edge = boundary(p, side),
    diff = p.surface.yaw - p.moveYaw;
  p.wall = p.d * side >= edge;
  if (!p.wall) {
    if (p.d * side <= edge - 0.1) {
      if (++p.clearWall >= 12) p.wallSide = 0;
    } else p.clearWall = 0;
    p.grind = 0;
    return;
  }
  p.clearWall = 0;
  const normal = Math.max(0, side * Math.sin(diff) * p.speed);
  if (p.wallSide !== side && normal > 0) {
    const forced = p.forced,
      credit = forced && r.tick - forced.at <= 30 && forced.side === side && p.rawSteer * side <= 0;
    const amount = loss(normal);
    p.speed = Math.max(
      0,
      p.speed - (credit ? forced.speed * Math.max(0, amount - forced.loss) : p.speed * amount)
    );
    if (credit) p.forced = null;
    r.emit(p, 'bump');
    p.walls++;
  }
  p.wallSide = side;
  if (normal > 0) {
    // Light touches slide along the tangent. A hard hit deflects at most 1.6 degrees.
    const reverse = Math.cos(diff) < 0;
    const rebound = limit((normal - 2) * 0.0035, 0, 0.028);
    p.moveYaw = p.surface.yaw + (reverse ? Math.PI - side * rebound : side * rebound);
    p.bodyYaw = p.moveYaw - (p.slip * Math.PI) / 180;
  }
  p.grind = p.rawSteer * side > 0 ? p.grind + 1 : 0;
  p.speed = Math.max(0, p.speed - (limit((p.grind - 30) / 30, 0, 1) * 6) / 120);
  p.d = side * Math.min(edge, boundary(p, side));
  locate(r.course, p);
}
export function shove(p, t, signed, speed = p.speed, paid = 0) {
  if (t < p.unpin) return;
  p.budget = p.budget.filter((e) => t - e.at < 72);
  const amount = Math.min(Math.abs(signed), Math.max(0, 0.54 - p.budget.reduce((n, e) => n + e.amount, 0)));
  if (!amount) return;
  const e = { at: t, amount, side: Math.sign(signed), speed, loss: paid };
  p.budget.push(e);
  p.pushes.push(e);
  p.forced = e;
  p.stun = Math.max(p.stun, t + 18);
}
export function impulse(p, t) {
  let n = 0;
  p.pushes = p.pushes.filter((e) => t - e.at < 22);
  for (const e of p.pushes) n += (e.side * e.amount * (22 - t + e.at)) / 253;
  return p.wallSide * n > 0 ? 0 : n;
}
export function sidePush(v, a, b) {
  return Math.min(0.45, 0.08 * Math.max(0, v - 1) * limit(b / a, 0.8, 1.25)) * 1.2;
}
export function rear(front, back, first = true) {
  return Math.min(cap, front + (first ? Math.min(5 / 3.6, Math.max(0, back - front) * 0.2) : 0));
}
// Vehicle-to-vehicle contact uses the actual bumpers. The road's drift
// margin must never make a following kart hit empty space behind a rival.
const bodySpan = (yaw) =>
  kartSize.halfWidth * Math.abs(Math.cos(yaw)) + kartSize.halfLength * Math.abs(Math.sin(yaw));
export function overlap(a, b) {
  const x = b.x - a.x,
    z = b.z - a.z;
  for (const p of [a, b]) {
    const sin = Math.sin(p.bodyYaw),
      cos = Math.cos(p.bodyYaw),
      diff = a.bodyYaw - b.bodyYaw;
    if (
      Math.abs(x * cos - z * sin) > kartSize.halfWidth + bodySpan(diff) ||
      Math.abs(x * sin + z * cos) > kartSize.halfLength + bodySpan(diff + Math.PI / 2)
    )
      return false;
  }
  return true;
}
export function contacts(r, grid) {
  const c = r.course,
    t = r.tick,
    changes = new Map();
  for (const p of grid) changes.set(p, { speed: p.speed, d: 0, push: 0 });
  for (const a of grid)
    for (const b of grid) {
      if (a.id >= b.id || a.bus || b.bus) continue;
      const key = a.id * 10 + b.id,
        ds = c.gap(a, b),
        dd = b.d - a.d;
      if (Math.abs(ds) > 3 || !overlap(a, b)) continue;
      const startA = a.old ?? a,
        startB = b.old ?? b;
      let u = 0;
      if (!overlap(startA, startB)) {
        // Find first contact for this pair along the predicted step, before the finish plane.
        let lo = 0,
          hi = 1;
        for (let n = 0; n < 10; n++) {
          const f = (lo + hi) / 2;
          const at = (old, p) => ({
            x: old.x + (p.x - old.x) * f,
            z: old.z + (p.z - old.z) * f,
            bodyYaw: p.bodyYaw,
          });
          if (overlap(at(startA, a), at(startB, b))) hi = f;
          else lo = f;
        }
        u = hi;
      }
      if (
        u >= Math.min(a.finishU ?? Infinity, b.finishU ?? Infinity) ||
        Math.abs((startA.y - startB.y) * (1 - u) + (a.y - b.y) * u) > 0.8
      )
        continue;
      const pair = (r.pairs[key] ??= { last: -999, side: -999 });
      const first = t - pair.last > 18;
      pair.last = t;
      const A = changes.get(a),
        B = changes.get(b);
      const soft = a.merge || b.merge || [a, b].some((p) => p.landed === t || p.exit === t);
      if (Math.abs(ds) > 1.35 * Math.abs(dd) && Math.abs(ds) > kartSize.halfLength * 0.94) {
        const [f, h, F, H] = ds > 0 ? [b, a, B, A] : [a, b, A, B];
        if (h.speed > f.speed && !soft) {
          const s = rear(f.speed, h.speed, first);
          F.speed = Math.max(F.speed, s);
          H.speed = Math.min(H.speed, s);
        }
        if (!soft && Math.abs(ds) > 1.6 * kartSize.halfLength) continue;
      }
      const side = dd >= 0 ? 1 : -1;
      const distance = Math.max(
        0,
        bodySpan(a.bodyYaw - a.surface.yaw) + bodySpan(b.bodyYaw - b.surface.yaw) - Math.abs(dd)
      );
      const left = boundary(a, -side) + a.d * side,
        right = boundary(b, side) - b.d * side;
      const shift = limit(distance / 2, Math.max(0, distance - right), Math.max(0, left));
      A.d -= shift * side;
      B.d += (distance - shift) * side;
      const lat = (p) => p.speed * Math.sin(p.surface.yaw - p.moveYaw);
      const closing = (lat(a) - lat(b)) * side;
      if (!soft && first && t - pair.side >= 72 && closing > 1) {
        pair.side = t;
        const x = a.driver.mass * a.energy.weight,
          y = b.driver.mass * b.energy.weight;
        A.push -= side * sidePush(closing, x, y);
        B.push += side * sidePush(closing, y, x);
        r.emit(a, 'bump');
        r.emit(b, 'bump');
      }
    }
  for (const [p, m] of changes) {
    p.speed = m.speed;
    if (m.push) shove(p, t, m.push);
    if (m.d) {
      p.d = limit(p.d + m.d, -boundary(p, -1), boundary(p));
      locate(c, p);
    }
  }
}
export function draft(r, p, grid) {
  if (p.air || p.bus || p.finishU != null || p.hit > r.tick || p.draftRest > r.tick) {
    p.draft = 0;
    return;
  }
  const q = grid.find((b) => {
    const d = r.course.gap(p, b);
    return !b.air && !b.bus && b.finishU == null && d > 2.1 && d < 12 && Math.abs(p.d - b.d) < 1.55;
  });
  if (!q) {
    p.draft =
      p.follow && (!isFinite(r.course.gap(p, p.follow)) || p.follow.air || p.follow.bus)
        ? 0
        : Math.max(0, p.draft - 1.5);
    return;
  }
  p.follow = q;
  if (++p.draft >= 120) {
    p.draft = 0;
    p.draftRest = r.tick + 204;
    grant(p, r.tick, 'draft');
    r.emit(p, 'boost', '尾流超车');
  }
}
