import { angle, limit, mod } from '../course.js';
export function locate(c, p) {
  const q = (p.surface = c.surface(p.seg, p.u, p.d));
  p.x = q.x;
  p.z = q.z;
  p.s = p.round * c.length + c.progress(p.seg, p.u);
  if (!p.air) p.y = q.height;
}
export function place(c, p, seg, u, d = 0, speed = 0, round = 0) {
  Object.assign(p, { seg, u, d, speed, round, air: null });
  locate(c, p);
  p.moveYaw = p.bodyYaw = p.surface.yaw;
}
export function select(c, p, k) {
  if (p.seg !== 'main') {
    p.choice = null;
    return;
  }
  const f = c.forks.find((f) => p.u < f.start && p.u >= f.start - 35 && k.steer * f.side >= 0.35);
  if (!f || p.drift.dir * k.steer < 0) {
    p.intent = 0;
    if (p.choice && k.steer * c.segments[p.choice].side < -0.35) p.choice = null;
    return;
  }
  if (++p.intent >= 15 && f.side * (p.d + Math.sin(p.surface.yaw - p.moveYaw) * (f.start - p.u)) >= f.threshold)
    p.choice = f.id;
}
export function advance(c, p, dist, push = 0, forced) {
  const q = p.surface,
    a = q.yaw - p.moveYaw,
    prev = p.u;
  const ds = dist * Math.cos(a),
    lat = dist * Math.sin(a) + push;
  let u = prev + ds,
    d = p.d + lat;
  if (p.d && Math.abs(ds) > 0.0001) u = prev + ds / limit(1 - c.curveOnPath(p, 2) * p.d, 0.55, 1.65);
  // Refine the projection against the local tangent, retaining the current branch.
  if ((Math.abs(ds) > 1e-7 || push) && u > 0 && u < c.segments[p.seg].length && p.air?.kind !== 'lake') {
    const x = p.x + Math.sin(p.moveYaw) * dist - q.tz * push,
      z = p.z + Math.cos(p.moveYaw) * dist + q.tx * push;
    const next = c.segments[p.seg].at(u, 0);
    const dx = x - next.x,
      dz = z - next.z;
    const correction = dx * next.tx + dz * next.tz;
    if (Math.abs(ds) > 1e-7) u += limit(correction, -0.04, 0.04);
    d = dz * next.tx - dx * next.tz;
  }
  p.ds = ds;
  p.merge = false;
  if (p.seg === 'main') {
    for (const f of c.forks) {
      if (prev < f.start && u >= f.start) {
        const cross = p.d + (lat * (f.start - prev)) / (u - prev);
        const take =
          forced !== undefined
            ? forced === f.id
            : cross * f.side > f.threshold ||
              (cross * f.side === f.threshold &&
                Math.abs(angle(p.moveYaw - f.at(0, 0).yaw)) < Math.abs(angle(a)));
        p.choice = null;
        p.intent = 0;
        if (!take || p.bus) continue;
        p.seg = f.id;
        u -= f.start;
        const entry = c.surface('main', f.start, cross),
          branch = f.at(0, 0);
        d =
          (branch.x - entry.x) * branch.tz +
          (entry.z - branch.z) * branch.tx +
          lat * (u / (u + f.start - prev));
        p.paths?.set(p.round + ':' + f.end, f.id);
        break;
      }
      if (prev >= f.end && u < f.end) {
        const id = p.paths?.get(p.round + ':' + f.end);
        if (id) {
          p.seg = id;
          u += c.segments[id].length - f.end;
          break;
        }
      }
    }
    if (p.seg === 'main' && (u >= c.length || u < 0)) {
      p.round += u < 0 ? -1 : 1;
      u = mod(u, c.length);
    }
  } else {
    const f = c.segments[p.seg];
    if (u < 0 || u >= f.length) {
      if (u < 0) {
        if (p.seg === 'lake' || p.seg === 'lower') d -= 3.59;
        p.paths?.delete(p.round + ':' + f.end);
        u += f.start;
      } else {
        p.paths?.set(p.round + ':' + f.end, p.seg);
        u += f.end - f.length;
        p.merge = true;
      }
      p.seg = 'main';
    }
  }
  p.u = u;
  p.d = d;
  locate(c, p);
}
export function rank(grid) {
  const order = grid
    .slice()
    .sort((a, b) =>
      a.finish != null || b.finish != null
        ? (a.finish ?? Infinity) - (b.finish ?? Infinity) || a.id - b.id
        : b.s - a.s || a.rank - b.rank
    );
  order.forEach((p, i) => (p.rank = i + 1));
  return order;
}
export function gates(r, p, old) {
  const c = r.course;
  for (; p.gate <= c.splits.length;) {
    const end = p.gate === c.splits.length;
    const mark = p.laps.length * c.length + (end ? c.length : c.splits[p.gate]);
    if (!(old < mark && p.s >= mark)) break;
    const u = (mark - old) / (p.s - old),
      time = (r.tick - 1 + u) / 120;
    if (end) {
      p.laps.push(time - p.lapStart);
      p.lapStart = time;
      p.gate = 0;
      if (p.laps.length === r.laps) {
        p.finish = time;
        p.finishU = u;
      } else r.emit(p, 'lap', '第 ' + (p.laps.length + 1) + ' 圈');
    } else p.gate++;
    if (r.mode === 'time') {
      p.splits.push(time - p.lastLine);
      p.lastLine = time;
      const ref = r.reference?.splits?.slice(0, p.splits.length).reduce((a, b) => a + b, 0);
      p.splitText =
        'S' +
        p.splits.length +
        '  ' +
        (ref ? (time > ref ? '落后 ' : '领先 ') + Math.abs(time - ref).toFixed(3) : time.toFixed(3)) +
        ' 秒';
      p.splitUntil = r.tick + 240;
    }
    if (end) break;
  }
}
