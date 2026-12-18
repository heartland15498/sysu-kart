import { angle, blend } from './course.js';
import { rules } from './config.js';
const names = ['main', 'A', 'B', 'bamboo', 'lake', 'lower'];
export function recordFrame(r) {
  if (!r.replay) return;
  if (r.elapsed > 600) {
    r.replay = null;
    return;
  }
  const p = r.player;
  const state =
    p.drift.level |
    (p.air ? 4 : 0) |
    (p.air?.trick != null ? 8 : 0) |
    (p.energy.level << 4) |
    (p.energy.combo ? 64 : 0) |
    (p.energy.left ? 128 : 0);
  const last = r.replay.at(-1);
  if (r.tick % 4 && last?.state === state && last.seg === p.seg && !r.ended) return;
  const f = r.ended ? p.finishU : 1;
  r.replay.push({
    time: r.elapsed,
    seg: p.seg,
    u: r.ended ? 0 : p.u,
    d: r.ended ? blend(p.old.d, p.d, f) : p.d,
    y: p.y,
    yaw: p.bodyYaw,
    slip: p.slip,
    state,
  });
}
function checksum(data) {
  let s = 2166136261;
  for (let n = 4; n < data.length; n++) s = Math.imul(s ^ data[n], 16777619);
  return s >>> 0;
}
export function encode(frames, rec) {
  const meta = new TextEncoder().encode(
    JSON.stringify([rules, rec.runId, rec.time, rec.track, rec.driver, rec.assist])
  );
  const extra = frames.filter((f) => Math.round(f.time * 120) % 4 && f.time !== rec.time);
  const data = new Uint8Array(10 + meta.length + 12 * frames.length + 6 * extra.length),
    v = new DataView(data.buffer);
  v.setUint16(4, meta.length);
  v.setUint16(6, frames.length);
  v.setUint16(8, extra.length);
  data.set(meta, 10);
  let i = 10 + meta.length;
  frames.forEach((f, n) => {
    if (Math.round(f.time * 120) % 4 && f.time !== rec.time) {
      v.setUint16(i, n);
      v.setUint32(i + 2, Math.round(f.time * 120));
      i += 6;
    }
  });
  for (const f of frames) {
    if (
      !names.includes(f.seg) ||
      f.u < 0 ||
      f.u >= 167772 ||
      Math.abs(f.d) > 327 ||
      Math.abs(f.y) > 327 ||
      Math.abs(f.slip) > 31 ||
      ![f.u, f.y, f.d, f.slip, f.yaw].every(Number.isFinite)
    )
      throw Error('回放越界');
    v.setUint32(i, names.indexOf(f.seg) * 16777216 + Math.round(f.u * 100));
    v.setInt16(i + 4, Math.round(f.d * 100));
    v.setInt16(i + 6, Math.round(f.y * 100));
    v.setInt16(i + 8, Math.round((angle(f.yaw) * 32767) / Math.PI));
    v.setInt8(i + 10, Math.round(f.slip * 4));
    v.setUint8(i + 11, f.state);
    i += 12;
  }
  v.setUint32(0, checksum(data));
  return data.buffer;
}
export function decode(buffer, rec, c) {
  try {
    const data = new Uint8Array(buffer),
      v = new DataView(buffer);
    if (v.getUint32(0) !== checksum(data)) return null;
    let i = 10 + v.getUint16(4);
    if (
      new TextDecoder().decode(data.subarray(10, i)) !==
      JSON.stringify([rules, rec.runId, rec.time, rec.track, rec.driver, rec.assist])
    )
      return null;
    const n = v.getUint16(6),
      k = v.getUint16(8),
      extra = new Map(),
      frames = [];
    if (i + 6 * k + 12 * n !== data.length || n < 2 || rec.track !== c.key) return null;
    for (let j = 0; j < k; j++, i += 6) extra.set(v.getUint16(i), v.getUint32(i + 2));
    let normal = 0;
    for (let j = 0; j < n; j++, i += 12) {
      const time = j === n - 1 ? rec.time : extra.has(j) ? extra.get(j) / 120 : normal++ / 30;
      const seg = names[v.getUint8(i)],
        u = (v.getUint32(i) & 0xffffff) / 100;
      if (!c.segments[seg] || u > c.segments[seg].length + 0.006 || time <= (frames.at(-1)?.time ?? -1))
        return null;
      frames.push({
        seg,
        u,
        time,
        d: v.getInt16(i + 4) / 100,
        y: v.getInt16(i + 6) / 100,
        yaw: (v.getInt16(i + 8) * Math.PI) / 32767,
        slip: v.getInt8(i + 10) / 4,
        state: v.getUint8(i + 11),
      });
    }
    return frames;
  } catch {
    return null;
  }
}
export function ghostAt(frames, time, c) {
  if (!frames || time < 0 || time > frames.at(-1).time) return null;
  let i = 0,
    j = frames.length - 1;
  while (i + 1 < j) {
    const m = (i + j) >> 1;
    if (frames[m].time <= time) i = m;
    else j = m;
  }
  const a = frames[i],
    b = frames[j],
    f = (time - a.time) / (b.time - a.time);
  const seg = f >= 1 ? b.seg : a.seg;
  let end = b.u;
  if (a.seg !== b.seg) {
    if (c.lakeSeg(a.seg) && c.lakeSeg(b.seg)) end = b.u;
    else if (a.seg === 'main') end = b.u < 5 ? c.segments[b.seg].start : c.segments[b.seg].end;
    else end = a.u < 5 ? 0 : c.segments[a.seg].length;
  } else if (seg === 'main' && Math.abs(a.u - b.u) > c.length / 2) end += a.u > b.u ? c.length : -c.length;
  const u = f >= 1 ? b.u : blend(a.u, end, f),
    d = blend(a.d, b.d, f);
  return {
    ...c.surface(seg, u, d),
    seg,
    u,
    d,
    s: c.progress(seg, u),
    state: f >= 1 ? b.state : a.state,
    y: blend(a.y, b.y, f),
    yaw: a.yaw + angle(b.yaw - a.yaw) * f,
    slip: blend(a.slip, b.slip, f),
  };
}
