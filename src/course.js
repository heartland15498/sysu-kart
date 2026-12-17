import { tracks } from './config.js';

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
  const source = data.courses[index],
    shape = source.centerline;
  const distances = [0];
  for (let i = 1; i < shape.length; i++) {
    const [x, z] = shape[i],
      [px, pz] = shape[i - 1];
    distances.push(distances.at(-1) + Math.hypot(x - px, z - pz));
  }
  const length = distances.at(-1);
  if (Math.abs(length - source.lengthM) > 0.1) throw Error('里程与地图数据不一致');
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
  const spec = tracks[index];
  const sector = (s) => {
    const m = mod(s, length);
    let i = 0;
    while (i + 1 < spec.sectors.length && spec.sectors[i + 1][0] <= m) i++;
    return spec.sectors[i][1];
  };
  // The old handling model and replay traces use a nominal ten-metre lane.
  // Compress only lateral race coordinates, leaving the surveyed centreline and scenery in metres.
  const raceScale = 0.72;
  const road = (s, lane = 0) => sample(s, lane * raceScale);
  return { ...spec, index, length, half: source.widthM / 2, sample, curve, sector, shape, raceScale, road };
}
