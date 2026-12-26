// A sign and its road paint describe the same physical gates as the HUD.
// Distances are main-road metres until each individual lane's gate.
export function junctions(forks) {
  const gates = Object.fromEntries(forks.map((f) => [f.id, f]));
  const lane = (id, arrow, name, symbol, gate, offset, short = name) =>
    Object.freeze({ id, arrow, name, symbol, gate, offset, short });
  function junction(id, first, lanes) {
    const start = gates[first].start;
    const text = (field) => lanes.map((l) => l.arrow + ' ' + l[field]).join('　');
    return Object.freeze({
      id,
      start,
      sign: start - 60,
      paint: start - 35,
      fixed: id === 'B',
      lanes: Object.freeze(lanes),
      text: text('name'),
      compact: lanes.map((l) => l.arrow + l.short).join(' '),
    });
  }
  const a = gates.A.start;
  return Object.freeze([
    junction('A', 'A', [
      lane('main', '↑', '主路', 'road', a, -0.6),
      lane('A', '↗', gates.A.title, 'tree', a, 1.85, '小径'),
    ]),
    gates.B
      ? junction('B', 'B', [
          lane('B', '↖', gates.B.title, 'grass', gates.B.start, -1.85, '穿草'),
          lane('main', '↑', '主路', 'road', gates.B.start, 1),
        ])
      : junction('C', 'lake', [
          lane('lake', '↖', '飞跃', 'jump', gates.lake.start, 0),
          lane('bamboo', '↑', '竹林', 'bamboo', gates.bamboo.start, -1.9),
          lane('main', '↗', '园东路', 'road', gates.bamboo.start, 1),
        ]),
  ]);
}

// Return an offset in the current road's coordinates. On the lake approach the
// guide follows the surveyed arc, projected back to the main road for clipping.
export function guidePoint(course, j, l, u) {
  const seg = u >= l.gate ? l.id : 'main';
  const s = seg === 'main' ? u : u - l.gate;
  let d = l.offset;
  if (l.id === 'lake' && u < l.gate) {
    const v = Math.max(u, j.start - 8);
    const m = course.sample(v),
      a = course.ahead({ seg: 'main', u: v }, 0, 0, 'lake');
    d = (a.z - m.z) * m.tx - (a.x - m.x) * m.tz;
  } else if (l.id === 'bamboo') {
    // Already steering into the middle opening as the timber lane peels off.
    const t = Math.max(0, Math.min(1, (u - j.start + 10) / 10));
    if (u <= j.start) d = -0.2 - 0.7 * t * t * t;
    else if (u <= l.gate) d = -0.9 - 0.2 * (u - j.start);
  } else if (j.id === 'A' && l.id === 'main') {
    // Leave the full pad clear, then ease left into the main opening.
    const t = Math.max(0, Math.min(1, (u - (j.start - 9)) / 8));
    d = 0.48 + (d - 0.48) * t * t * (3 - 2 * t);
  }
  if (l.id === 'main' && u > l.gate) d *= Math.max(0, 1 - (u - l.gate) / 9);
  return { seg, s, d };
}

export function guideDistance(j, speed) {
  return j.fixed ? 120 : Math.max(75, Math.min(120, speed * 2.5));
}
export const stuntPrompt = (p) => p.air && p.air.kind !== 'hop' && !p.air.cancel;

export function updateGuide(c, p, t) {
  p.guide = null;
  const last = p.approach;
  if (
    last &&
    (last.round !== p.round ||
      (p.seg === 'main' && p.u < last.j.start - Math.max(last.range, guideDistance(last.j, p.speed))))
  )
    p.approach = null;
  if (
    p.seg !== 'main' ||
    p.ds < 0 ||
    p.wrong ||
    p.rescue ||
    p.resetAt === t ||
    p.prediction ||
    stuntPrompt(p)
  ) {
    if (p.approach) p.approach.done = true;
    return;
  }
  const j = c.junctions.find((j) => j.start > p.u);
  if (!j) return;
  const L = j.start - p.u,
    D = guideDistance(j, p.speed);
  if (L <= 35) {
    if (p.approach?.j === j) p.approach.done = true;
    return;
  }
  if (p.approach?.j !== j) {
    if (p.u < j.start - D || !(p.ds > 0)) return;
    p.approach = { j, round: p.round, t, range: D };
  }
  if (!p.approach.done && t - p.approach.t < 240) p.guide = j;
}
