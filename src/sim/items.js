import { items } from '../config.js';
import { limit, randomSource } from '../course.js';
import { advance, locate } from './progress.js';
import { grant } from './boost.js';
import { shove } from './contact.js';
import { interruptCar } from './recovery.js';
import { safeSpeed } from './drive.js';
export function tier(rank, gap) {
  return rank === 1 ? 0 : rank <= 4 ? (gap < 40 ? 1 : 2) : gap < 40 ? 2 : gap < 120 ? 3 : 4;
}
export function draw(r, p, row, lap) {
  const col = tier(p.startRank, p.gap),
    first = !lap && row.id === 'start';
  const pool = Object.entries(items)
    .filter(
      ([key]) =>
        key !== p.slots[0]?.kind &&
        !(key === 'shield' && p.shield > r.tick) &&
        !(key === 'bus' && (p.busDrawn || (r.laps - lap) * r.course.length - row.u <= 180))
    )
    .map(([key, spec]) => [key, first ? { sprint: 45, shield: 35, hop: 20 }[key] || 0 : spec.weights[col]]);
  const seed = [...(r.course.key + row.id)].reduce(
    (v, k) => (Math.imul(v, 31) + k.charCodeAt(0)) | 0,
    r.seed + lap * 151 + p.id * 37
  );
  let val = randomSource(seed)() * pool.reduce((n, x) => n + x[1], 0);
  for (const [key, w] of pool) if ((val -= w) < 0) return key;
}
export function pickup(r, p, old) {
  if (p.seg !== 'main' || p.s <= old.s || p.round < 0) return;
  for (const row of r.course.boxes) {
    const id = p.round + ':' + row.id;
    if (old.s >= p.round * r.course.length + row.u || p.u < row.u || p.rows.has(id)) continue;
    p.rows.add(id);
    if (
      p.slots.length === 2 ||
      p.air ||
      p.bus ||
      Math.min(
        ...[-2.05, 0, 2.05].map((x) =>
          Math.abs(
            (old.d ?? p.d) +
              ((p.d - (old.d ?? p.d)) * (row.u + p.round * r.course.length - old.s)) / (p.s - old.s) -
              x
          )
        )
      ) > 1.1
    )
      continue;
    const kind = draw(r, p, row, p.round);
    if (kind === 'bus') p.busDrawn = true;
    p.slots.push({ kind, id, count: kind === 'fish' ? 3 : 1 });
    p.stats.picked++;
    r.emit(p, 'pickup', items[kind].title);
  }
}
function nearest(r, p, plane) {
  let distance = Infinity,
    target;
  for (const b of r.grid) {
    if (b === p || b.finish || b.rescue || b.resetAt === r.tick || (plane && (b.s <= p.s || b.bus))) continue;
    const d = r.course.gap(p, b);
    if (d > 0 && isFinite(d) && (d < distance || (d === distance && b.id < target.id))) {
      target = b;
      distance = d;
    }
  }
  return { target, distance };
}
export function busEligible(r, p) {
  return p.rank >= 5 && r.finishLine - p.s > 120 && nearest(r, p).distance > 25;
}
export function busStep(r, p, k) {
  if (!p.bus) return;
  if (r.tick >= p.bus || p.rank <= 4 || r.finishLine - p.s <= 80 || k.brake || nearest(r, p).distance <= 12) {
    p.bus = 0;
    p.exit = r.tick;
    r.emit(p, 'bus', '巴士到站 · 接管方向');
  }
}
export function plan(r, p, k) {
  const item = p.slots[0],
    t = r.tick;
  const press = k.edges.find((e) => e.action === 'use' && e.type === 'down');
  const discard = k.edges.some((e) => e.action === 'discard' && e.type === 'down');
  if (press || !k.discard || !item || p.hit > t || p.bus) {
    p.discardId = null;
    p.drop = 0;
  }
  if (!item || p.cool > t || p.hit > t || p.bus) {
    if (press) r.emit(p, 'notice', !item ? '暂无道具' : p.cool > t ? '冷却中' : '暂不可用');
    return;
  }
  if (!press && k.discard) {
    if (discard) p.discardId = item.id;
    if (p.discardId === item.id && ++p.drop === 78) return { kind: 'discard', item, u: 1 };
    return;
  }
  let kind = item.kind;
  if (!press) {
    if (!p.human || !r.options.autoItems) return;
    const shield = kind === 'shield' && p.shield <= t && p.immune <= t && p.warning?.first;
    const sprint =
      kind === 'sprint' &&
      !p.air &&
      !p.drift.dir &&
      !p.energy.left &&
      (p.auto || k.gas) &&
      !k.brake &&
      Math.abs(r.course.curveOnPath(p)) < 0.004 &&
      safeSpeed(r.course, p, 30) >= p.speed &&
      !r.course.pads.some(
        (b) => b.kind === 'ramp' && b.seg === p.seg && b.u + 2.5 >= p.u && b.u - p.u - b.length / 2 < 30
      );
    if (!shield && !sprint) return;
  }
  if (kind === 'bus' && !busEligible(r, p)) kind = 'sprint';
  const ground = !p.air && !p.ramp;
  if (
    (kind === 'shield' && p.shield > t) ||
    (['banana', 'book', 'bus', 'hop'].includes(kind) && !ground) ||
    (['hop', 'bus'].includes(kind) && p.drift.dir) ||
    (kind === 'hop' && p.trickPre != null)
  ) {
    r.emit(p, 'notice', '当前无法使用');
    return;
  }
  return { kind, item, u: press?.u ?? 0 };
}
function consume(r, p, action) {
  const { item, kind } = action;
  if (kind === 'discard') {
    p.stats.dropped++;
    p.drop = 0;
    p.slots.shift();
  } else {
    p.stats.used++;
    p.stats.byKind[kind] = (p.stats.byKind[kind] || 0) + 1;
    if (!--item.count) p.slots.shift();
  }
  p.cool = r.tick + (kind === 'fish' && item.count ? 72 : 30);
  r.emit(p, kind, kind === 'discard' ? '已舍弃' : items[kind].title);
}
export function commit(r, p, action) {
  if (!action || p.hit > r.tick) return;
  const { kind } = action,
    t = r.tick,
    c = r.course;
  if (kind === 'shield') {
    p.shield = t + 960;
    p.shieldAt = t;
    p.shieldU = action.u;
  }
  if (kind === 'bell') {
    p.wave = t + 55;
  }
  if (kind === 'sprint' || kind === 'fish') grant(p, t, kind);
  if (kind === 'hop') p.air = { kind, start: t, center: false, y: 0, tick: t };
  if (kind === 'bus') {
    interruptCar(p, 'bus', t);
    p.bus = t + 360;
    r.objects = r.objects.filter((o) => o.target !== p);
  }
  if (['plane', 'banana', 'book'].includes(kind)) {
    const obj = {
      kind,
      id: ++r.serial,
      owner: p,
      born: t,
      seg: p.seg,
      u: p.u,
      d: p.d,
      round: p.round,
      moveYaw: p.bodyYaw,
      paths: new Map(p.paths),
      distance: 0,
    };
    locate(c, obj);
    if (kind === 'plane') {
      const { target, distance } = nearest(r, p, true);
      if (!target || distance > 145) {
        grant(p, t, 'plane');
        consume(r, p, action);
        return;
      }
      Object.assign(obj, { target, unfold: true, seen: t });
      r.emit(target, 'warning', '纸飞机来袭');
    } else {
      if (kind === 'banana') obj.moveYaw = p.surface.yaw;
      advance(c, obj, kind === 'banana' ? -2 : 0.94);
      if (
        c.pads.some(
          (b) =>
            b.kind === 'ramp' &&
            b.seg === obj.seg &&
            Math.abs(obj.u - b.u) <= b.length / 2 &&
            Math.abs(b.d - obj.d) <= b.width / 2
        ) ||
        (kind === 'book' && (obj.d > obj.surface.right || obj.d < -obj.surface.left)) ||
        (obj.seg === 'lake' && obj.u >= c.lip && obj.u < c.lip + 37)
      ) {
        r.emit(p, 'notice', '落点受阻');
        return;
      }
      obj.d = limit(obj.d, -obj.surface.left + 0.15, obj.surface.right - 0.15);
      locate(c, obj);
      const existing = r.objects.filter((o) => o.owner === p && o.kind === 'banana');
      if (kind === 'banana' && existing.length >= 2) existing[0].dead = true;
    }
    r.objects.push(obj);
  }
  consume(r, p, action);
}
const attack = {
  plane: [0.7, 0.5, 42, 288],
  book: [0.8, 0.65, 30, 216],
  banana: [0.85, 0.75, 24, 216],
  bell: [0.92, 1, 0, 144],
};
export function strike(r, p, hits) {
  if (!hits.length || p.immune > r.tick) return;
  const { kind, owner, u } = hits.sort(
    (a, b) => attack[a.kind][0] - attack[b.kind][0] || a.u - b.u || a.owner.id - b.owner.id
  )[0];
  const t = r.tick;
  if (p.shield > t && (p.shieldAt < t || p.shieldU <= u)) {
    const perfect = t - p.shieldAt <= 24;
    p.immune = t + (perfect ? 180 : 144);
    p.shield = 0;
    p.stats.blocked++;
    p.petals = t + 45;
    r.emit(p, 'block', perfect ? '精准格挡' : '花盾格挡');
    return;
  }
  const [keep, control, steps, immune] = attack[kind];
  const speed = p.speed;
  p.speed *= keep;
  p.control = control;
  p.hit = t + steps;
  p.immune = t + immune;
  p.struck = u;
  owner.stats.hits++;
  interruptCar(p, steps ? 'hit' : 'bell', t);
  // A hit before a line shortens the remaining sweep. Keep the new local projection.
  if (p.old && p.old.seg === p.seg && p.s > p.old.s && p.s - p.old.s < 1) {
    const cut = (1 - keep) * (1 - u);
    const step = p.s - p.old.s;
    p.d -= (p.d - p.old.d) * cut;
    if (p.round !== p.old.round && p.u < cut * step) p.round--;
    p.u =
      p.seg === 'main' ? (p.u - cut * step + r.course.length) % r.course.length : p.u - (p.u - p.old.u) * cut;
    const y = p.y;
    locate(r.course, p);
    p.y = y;
    if (p.finishU != null)
      p.finishU = p.s < r.finishLine ? undefined : (r.finishLine - p.old.s) / (p.s - p.old.s);
  }
  if (!steps && !p.air) shove(p, t, 0.32 * (Math.sign(p.d - owner.d) || (p.d > 0 ? -1 : 1)), speed, 0.08);
  r.emit(p, 'hit', items[kind].title + ' · 受击');
}
