import { limit, blend } from '../course.js';
const standard = {
  start: [117.6, 0, 0.65, 'start'],
  draft: [108, 0, 0.65, 'draft'],
  green: [138, 0.1, 0.75, 'facility'],
  ramp: [138, 0.1, 0.75, 'facility'],
  sprint: [288, 0.3, 1, 'sprint'],
  fish: [90, 0.1, 1, 'item'],
  bell: [108, 0.1, 0.75, 'item'],
  plane: [150, 0.1, 0.75, 'item'],
};
const merge = (a, b, r) => Math.min(480, Math.max(a, b) + Math.min(a, b) * r);
export function boostState() {
  return { log: [], end: 0, peak: 0, level: 0, combo: false, group: 0 };
}
function recount(b) {
  let end = 0,
    start = -Infinity,
    base = 0,
    group = [],
    ordered = 0;
  for (const e of b.log) {
    const t = e.t;
    if (e.append) {
      end = t + Math.min(480, Math.max(0, end - t) + e.duration);
      start = -Infinity;
      continue;
    }
    if (t - start >= 12 || group[0].group !== e.group) {
      start = t;
      base = ordered = end;
      group = [];
    }
    group.push(e);
    ordered = t + merge(Math.max(0, ordered - t), e.duration, e.ratio);
    const sorted = group
      .slice()
      .sort((a, b) => a.ratio - b.ratio || a.until - b.until || a.kind.localeCompare(b.kind));
    const simultaneous =
      t + sorted.reduce((s, x) => merge(s, Math.max(0, x.until - t), x.ratio), Math.max(0, base - t));
    end = Math.max(end, blend(simultaneous, ordered, limit((t - start - 6) / 6, 0, 1)));
  }
  b.end = end;
}
export function grant(p, t, kind, level = 0, id = '') {
  const b = p.power,
    v = p.driver;
  if (t >= b.end && t - b.end > 30) b.log = [];
  const locked = b.combo && b.peak > t;
  const drift = kind === 'drift',
    purple = level === 3;
  let [duration, ratio, grass, layer] = standard[kind] || [
    purple ? v.soloTime : (level === 1 ? 102 : 198) * v.turbo,
    purple ? 0.25 : 0.2,
    [0, 0.7, 0.8, 0.9][level],
    'drift',
  ];
  const pairable = !locked && (drift || kind === 'green');
  const match = pairable && b.log.findLast((e) => e.pairable && e.kind !== kind && t - e.t <= 30);
  if (match) {
    b.log.splice(b.log.indexOf(match), 1);
    if (!drift) level = match.level;
    const spent = drift ? 0 : t - match.t;
    duration =
      level === 3
        ? v.comboTime - spent
        : Math.min(312, Math.max(duration, match.until - t) + (level === 1 ? 36 : 60));
    ratio = level === 3 ? 0.25 : 0.2;
    grass = 0.95;
    layer = 'drift';
    kind = 'combo';
    b.combo = true;
    b.level = level;
    b.peak = t + [0, 78, 108, v.comboPeak - spent][level];
    b.log.forEach((e) => (e.pairable = false));
  } else if (purple && !locked && b.peak <= t) {
    b.combo = false;
    b.level = 3;
    b.peak = t + v.soloPeak;
  }
  const e = {
    kind,
    t,
    level,
    ratio,
    grass,
    layer,
    duration,
    until: t + duration,
    id,
    pairable: pairable && !match,
    group: b.group,
  };
  b.log.push(e);
  recount(b);
  return e;
}
export function separate(p) {
  p.power.group++;
  for (const e of p.power.log) e.pairable = false;
}
export function landing(p, t, id, grade) {
  const b = p.power,
    duration = [0, 72, 120, 168][grade];
  const ramp = b.log.findLast((e) => e.kind === 'ramp' && e.id === id);
  b.log.push({
    t,
    duration,
    append: true,
    group: b.group++,
    layer: 'facility',
    grass: [0, 0.75, 0.85, 0.95][grade],
    until: Math.max(t, ramp?.until || 0) + duration,
  });
  recount(b);
  b.log.at(-1).until = Math.min(b.end, b.log.at(-1).until);
}
export function evaluate(p, t) {
  const b = p.power,
    v = p.driver,
    left = Math.max(0, b.end - t),
    peak = Math.max(0, b.peak - t);
  const layers = new Set();
  let grass = 0.55,
    pair = 0;
  for (const e of b.log)
    if (e.until > t && left) {
      layers.add(e.layer);
      grass = Math.max(grass, e.grass);
      if (e.pairable) pair = Math.max(pair, 31 + e.t - t);
    }
  const n = layers.size,
    normal = v.speed + 10.8,
    level = peak ? b.level : 0;
  const target = level === 3 ? (b.combo ? v.combo : v.solo) / 3.6 : normal + [0, 1.2, 2][level];
  return {
    left,
    peak,
    level,
    combo: !!peak && b.combo,
    layers: n,
    grass,
    pair,
    target: left ? Math.max(target, normal * [1, 1, 1.01, 1.018, 1.024][Math.min(n, 4)]) : v.speed,
    acceleration: level === 3 ? v.thrust : 31,
    weight: level === 3 && b.combo ? 1.2 : level >= 2 ? 1.12 : level ? 1.08 : left ? 1.04 : 1,
  };
}
