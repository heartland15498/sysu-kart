import { alignCircuit } from './circuit-line.js';
import { junctions } from './junctions.js';
import { layout, kartSize } from './config.js';

export const limit = (val, low, high) => Math.max(low, Math.min(val, high));
export const mod = (x, period) => ((x % period) + period) % period;
export const blend = (a, b, progress) => a + (b - a) * progress;
export const decay = (a, b, rate, dt) => blend(a, b, -Math.expm1(-rate * dt));
export function randomSource(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Keep the original fillets. Interpolate by arc length, including across the finish line.
// x is east, z is south. Positive side offsets are always on the driver's right.
export function makeCourse(data, index) {
  const source = data.courses[index];
  const { shape, station, surveyLength, distances, length } = alignCircuit(source.survey ?? source, index);
  const count = Math.ceil(length * 2);
  const xs = new Float64Array(count),
    zs = new Float64Array(count);
  const ts = new Float64Array(count),
    us = new Float64Array(count);
  let edge = 0;
  for (let k = 0; k < count; k++) {
    const dist = (length * k) / count;
    while (distances[edge + 1] <= dist) edge++;
    const u = (dist - distances[edge]) / (distances[edge + 1] - distances[edge]);
    xs[k] = blend(shape[edge][0], shape[edge + 1][0], u);
    zs[k] = blend(shape[edge][1], shape[edge + 1][1], u);
  }
  for (let k = 0; k < count; k++) {
    const before = (k + count - 4) % count,
      after = (k + 4) % count;
    const dx = xs[after] - xs[before],
      dz = zs[after] - zs[before];
    const scale = 1 / Math.hypot(dx, dz);
    ts[k] = dx * scale;
    us[k] = dz * scale;
  }
  function sample(s, offset = 0) {
    const f = (mod(s, length) * count) / length;
    const i = Math.floor(f) % count,
      j = (i + 1) % count,
      k = f - Math.floor(f);
    const tx = blend(ts[i], ts[j], k),
      tz = blend(us[i], us[j], k);
    return {
      x: blend(xs[i], xs[j], k) - tz * offset,
      z: blend(zs[i], zs[j], k) + tx * offset,
      tx,
      tz,
      yaw: Math.atan2(tx, tz),
    };
  }
  // Signed change in heading per metre. Sampling on both sides softens short corners.
  function curve(s, window = 7) {
    const i = Math.round((mod(s - window, length) / length) * count) % count;
    const j = Math.round((mod(s + window, length) / length) * count) % count;
    return Math.atan2(ts[i] * us[j] - us[i] * ts[j], ts[i] * ts[j] + us[i] * us[j]) / (window * 2);
  }
  const shift = source.shift || 0;
  const sector = (s) => {
    const m = mod(s, length);
    let i = 0;
    while (i + 1 < spec.sectors.length && spec.sectors[i + 1][0] <= m) i++;
    return spec.sectors[i][1];
  };

  const routes = network(data, index, sample, length, station);
  const spec = layout(index, shift, routes.lip, station);
  return {
    ...spec,
    index,
    length,
    station,
    surveyLength,
    half: source.widthM / 2,
    sample,
    curve,
    sector,
    shape,
    raceScale: 0.72,
    kartScale: kartSize.scale,
    road: sample,
    shift,
    ...routes,
  };
}

export const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x));
function bezier(points) {
  const line = [points[0]];
  for (let j = 0; j + 3 < points.length; j += 3)
    for (let i = 1; i <= 120; i++) {
      const t = i / 120,
        h = 1 - t;
      line.push(
        [0, 1].map(
          (a) =>
            points[j][a] * h ** 3 +
            3 * h * h * t * points[j + 1][a] +
            3 * h * t * t * points[j + 2][a] +
            t ** 3 * points[j + 3][a]
        )
      );
    }
  return line;
}
function openLine(line) {
  const dist = [0];
  for (let i = 1; i < line.length; i++)
    dist.push(dist[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const length = dist.at(-1);
  function point(u) {
    let i = 0,
      j = dist.length - 1;
    while (j > i + 1) {
      const m = (i + j) >> 1;
      if (u < dist[m]) j = m;
      else i = m;
    }
    const t = (u - dist[i]) / (dist[j] - dist[i]);
    return [blend(line[i][0], line[j][0], t), blend(line[i][1], line[j][1], t)];
  }
  const n = Math.ceil(length * 4),
    table = [];
  for (let i = 0; i <= n; i++) {
    const u = (i * length) / n,
      [x, z] = point(u),
      a = point(u - 0.4),
      b = point(u + 0.4);
    table.push({ x, z, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) });
  }
  return {
    length,
    at(u, d) {
      const f = limit((u * n) / length, 0, n),
        i = Math.min(n - 1, Math.floor(f)),
        a = table[i],
        b = table[i + 1],
        t = f - i,
        yaw = a.yaw + angle(b.yaw - a.yaw) * t,
        tx = Math.sin(yaw),
        tz = Math.cos(yaw);
      return { x: blend(a.x, b.x, t) - tz * d, z: blend(a.z, b.z, t) + tx * d, tx, tz, yaw };
    },
  };
}
function network(data, index, sample, length, station) {
  const branches = data.branches,
    segments = { main: { id: 'main', length, at: sample } },
    forks = [];
  function add(id, start, end, side, title, line, threshold = 0.8) {
    const seg = { id, start, end, side, title, threshold, ...openLine(line) };
    segments[id] = seg;
    if (id !== 'lower') forks.push(seg);
    return seg;
  }
  add('A', station(366), station(450), 1, '林荫小径', bezier(branches.A));
  let lip, anchor, approach;
  if (!index) add('B', station(947), station(1088), -1, '穿草内线', bezier(branches.B));
  else {
    const { radius: r, axis, offset, straight, span } = branches.lake;
    const lakeStart = station(1058),
      lakeEnd = station(1220);
    const origin = sample(lakeStart - 8, offset),
      y = origin.yaw;
    const arc = (a) => [
      origin.x + r * (Math.cos(y) - Math.cos(a)),
      origin.z + r * (Math.sin(a) - Math.sin(y)),
    ];
    approach = (m) => {
      const a = y + Math.asin(limit((m - (lakeStart - 8)) / r, 0, 0.5));
      const [x, z] = arc(a);
      return { yaw: a, x, z };
    };
    const start = y + Math.asin(8 / r),
      line = [];
    for (let i = 0; i <= 80; i++) line.push(arc(blend(start, axis, i / 80)));
    const [x, z] = arc(axis),
      along = (t) => [x + t * Math.sin(axis), z + t * Math.cos(axis)];
    lip = openLine(line).length + straight;
    anchor = lip + span;
    const a = along(straight + span),
      end = sample(lakeEnd),
      b = [end.x, end.z],
      exit = (k) => [end.x - end.tx * k, end.z - end.tz * k];
    line.push(along(straight), a);
    add(
      'lake',
      lakeStart,
      lakeEnd,
      -1,
      '东湖飞跃',
      line.concat(bezier([a, along(straight + span + 12), exit(13), b]).slice(1)),
      1.65
    );
    add('lower', lakeStart, lakeEnd, -1, '下层浮桥', line.concat(bezier(branches.lake.shore).slice(1)));
    add('bamboo', station(1063), station(1200), -1, '竹林线', bezier(branches.bamboo), 0.15);
  }
  const lakeSeg = (id) => id === 'lake' || id === 'lower';
  // At a fork the two centre lines share paving. Partition the overlap
  // at the same surveyed edge used by the meshes and contact solver.
  const dividers = new Map();
  for (const f of forks) {
    if (f.id === 'lake') continue;
    const strip = [];
    for (let i = 0; i <= Math.ceil(f.length * 4); i++) {
      const u = Math.min(f.length, i / 4),
        a = f.at(u, 0);
      let m = blend(f.start, f.end, u / f.length);
      for (let j = 0; j < 4; j++) {
        const b = sample(m);
        m = limit(m + (a.x - b.x) * b.tx + (a.z - b.z) * b.tz, f.start, f.end);
      }
      const b = sample(m),
        dist = Math.hypot(a.x - b.x, a.z - b.z);
      const margin = blend(Math.max(0.85, f.threshold), 0.4, u / f.length);
      const divider = margin + dist * 0.52;
      const inner = dist - divider;
      strip.push({ divider, inner, dist });
      const k = Math.round(m * 4);
      if (dist < 7) dividers.set(k, { side: f.side, divider, start: f.start, end: f.end });
    }
    f.strip = strip;
  }
  function surface(id, u, d = 0) {
    const p = segments[id].at(u, d);
    p.height = 0;
    p.half = 3.6;
    p.grip = 1;
    p.material = 'road';
    if (id === 'main') {
      for (const f of forks) {
        if (u > f.end - 12 && u < f.end + 20)
          p.half = Math.max(p.half, 4.8 - (1.2 * Math.abs(u - f.end)) / (u < f.end ? 12 : 20));
        if (u > f.start - 15 && u < f.start + 12)
          p.half = Math.max(p.half, 3.6 + 1.15 * (1 - Math.abs(u - f.start) / (u < f.start ? 15 : 12)));
      }
    } else if (lakeSeg(id)) {
      const t = u - lip;
      p.material = 'wood';
      p.grip = 0.98;
      p.half = t < 0 ? 2.5 : id === 'lower' ? 3.5 : 2.75;
      p.height =
        t < 0
          ? 1.5 * limit(1 + t / 12, 0, 1)
          : id === 'lower'
            ? 0
            : 1.5 * limit((segments.lake.length - u) / (segments.lake.length - anchor), 0, 1);
    } else {
      p.half = id === 'A' ? 2.1 + 0.5 * limit(1 - u / 14, 0, 1) : 2.5;
      const grass = id === 'B' && u < 18;
      p.grip = grass ? 0.85 : 0.97;
      p.material = grass ? 'grass' : 'stone';
    }
    p.left = p.right = p.half;
    if (id === 'main') {
      const split = dividers.get(Math.round(u * 4));
      if (split && u >= split.start && u < split.end) {
        const side = split.side < 0 ? 'left' : 'right';
        p[side] = Math.min(p.half, split.divider);
      }
    } else if (segments[id].strip) {
      const f = segments[id],
        a = f.strip[limit(Math.round(u * 4), 0, f.strip.length - 1)];
      const inner = f.side < 0 ? 'right' : 'left',
        outer = f.side < 0 ? 'left' : 'right';
      p[inner] = Math.min(p.half, a.inner);
      p[outer] = Math.max(p.half, 4.15 - a.dist);
    }
    return p;
  }
  function progress(id, u) {
    if (id === 'main') return u;
    const f = segments[id];
    if (lakeSeg(id)) {
      const w = anchor / segments.lake.length;
      return blend(
        f.start,
        f.end,
        u <= anchor ? u / segments.lake.length : w + ((1 - w) * (u - anchor)) / (f.length - anchor)
      );
    }
    return blend(f.start, f.end, u / f.length);
  }
  function ahead(p, meters, d = 0, choice) {
    const f = segments[p.seg],
      u = p.u + meters;
    if (p.seg === 'main') {
      const next = segments[choice];
      if (next && p.u <= next.start && u > next.start) return surface(choice, u - next.start, d);
      if (choice === 'lake' && next && u >= next.start - 8 && u <= next.start) {
        const a = approach(u);
        return { ...surface('main', u), ...a, x: a.x - Math.cos(a.yaw) * d, z: a.z + Math.sin(a.yaw) * d };
      }
      return surface('main', u, d);
    }
    if (u < 0 || u > f.length) return surface('main', u < 0 ? f.start + u : f.end + u - f.length, d);
    return surface(p.seg, u, d);
  }
  function curveOnPath(p, w = 6) {
    if (p.seg === 'main') return angle(sample(p.u - w).yaw - sample(p.u + w).yaw) / (2 * w);
    return angle(ahead(p, -w).yaw - ahead(p, w).yaw) / (2 * w);
  }
  // A flying kart shares the lower interaction channel until it actually lands.
  function channel(p) {
    return p.seg === 'lake' && p.air?.kind === 'lake' ? { seg: 'lower', u: p.u } : p;
  }
  function gap(a, b) {
    a = channel(a);
    b = channel(b);
    if (a.seg === b.seg)
      return a.seg === 'main' ? mod(b.u - a.u + length / 2, length) - length / 2 : b.u - a.u;
    if (lakeSeg(a.seg) && lakeSeg(b.seg) && Math.min(a.u, b.u) < lip) return b.u - a.u;
    if (a.seg !== 'main' && b.seg !== 'main') return Infinity;
    if (a.seg === 'main') {
      const v = gap(b, a);
      return isFinite(v) ? -v : Infinity;
    }
    const f = segments[a.seg];
    if (b.u <= f.start) return b.u - f.start - a.u;
    if (b.u >= f.end) return f.length - a.u + b.u - f.end;
    return Infinity;
  }
  function water(x, z) {
    return data.water.some((poly) => {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [a, b] = poly[i],
          [c, d] = poly[j];
        if (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b)) inside = !inside;
      }
      return inside;
    });
  }
  return {
    segments,
    forks,
    junctions: junctions(forks),
    lip,
    anchor,
    lakeSeg,
    surface,
    progress,
    ahead,
    curveOnPath,
    gap,
    water,
  };
}
