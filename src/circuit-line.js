// Each row is a sequence of [survey distance, signed right offset], in metres.
// End tangents and the untouched stretches keep the actual gates in place.
// The racing line is remeasured after fitting, never stretched back onto the
// old lap clock. Both circuits share the opening and finishing bends.
const start = [
  [40, 0],
  [69, -6.4],
  [101, 3.3],
  [128, 0],
];
const finish = [
  [1106, 0],
  [1134, -6.5],
  [1170, 4.6],
  [1200, 0],
];

function bends(index) {
  if (!index)
    return [
      start,
      // From the east façade of Swasey to the big lawn and Martin Hall.
      [
        [558, 0],
        [597, 7],
        [643, -9.2],
        [688, 6.5],
        [730, -5.8],
        [775, 4.7],
        [815, 0],
      ],
      finish,
    ];
  return [
    start,
    // Two changes of rhythm before the sports ground and its take-off.
    [
      [628, 0],
      [669, -4.7],
      [713, 8.2],
      [759, -6.1],
      [804, 6.8],
      [846, -3.7],
      [883, 0],
    ],
    [
      [934, 0],
      [966, -5.7],
      [999, 0],
    ],
    // Give the lakeside shortcut some separation from the outer road.
    [
      [1139, 0],
      [1164, 4.1],
      [1193, 0],
    ],
    [
      [1297, 0],
      [1332, 5.4],
      [1364, 0],
    ],
    // The second ramp has a straight runout. The turns restart at the gym.
    [
      [1587, 0],
      [1618, 5.4],
      [1656, -6.2],
      [1688, 0.8],
      [1721, -6.9],
      [1757, 4.7],
      [1785, 0],
    ],
    [
      [1844, 0],
      [1876, 4.5],
      [1913, -5.8],
      [1956, 5.3],
      [1998, -7.8],
      [2045, 0.6],
      [2075, 0],
    ],
    finish.map(([s, d]) => [s + 1100, d]),
  ];
}

function locate(a, s) {
  let lo = 0,
    hi = a.length - 1;
  while (hi - lo > 1) {
    const i = (lo + hi) >> 1;
    if (a[i] <= s) lo = i;
    else hi = i;
  }
  return lo;
}

export function alignCircuit(source, index) {
  const base = source.centerline;
  const chain = [0];
  for (let i = 1; i < base.length; i++) {
    const [x, z] = base[i],
      [a, b] = base[i - 1];
    chain.push(chain[i - 1] + Math.hypot(x - a, z - b));
  }
  const surveyLength = chain.at(-1);
  if (Math.abs(surveyLength - source.lengthM) > 0.1) throw Error('里程与地图数据不一致');
  function point(s) {
    const i = locate(chain, s),
      f = (s - chain[i]) / (chain[i + 1] - chain[i]);
    return [0, 1].map((k) => base[i][k] + f * (base[i + 1][k] - base[i][k]));
  }
  function anchor([s, d]) {
    const [x, z] = point(s),
      [a, b] = point(s - 1.65),
      [u, v] = point(s + 1.65);
    const len = Math.hypot(u - a, v - b),
      tx = (u - a) / len,
      tz = (v - b) / len;
    return { s, x: x - tz * d, z: z + tx * d, tx, tz };
  }
  const shape = [],
    survey = [],
    actual = [];
  function push(s, x, z) {
    const prev = shape.at(-1);
    if (prev && s - survey.at(-1) < 1e-7) return;
    actual.push(prev ? actual.at(-1) + Math.hypot(x - prev[0], z - prev[1]) : 0);
    survey.push(s);
    shape.push([x, z]);
  }
  let next = 0;
  function original(end) {
    while (next < chain.length && chain[next] < end) {
      push(chain[next], ...base[next]);
      next++;
    }
  }
  for (const line of bends(index)) {
    const anchors = line.map(anchor);
    original(anchors[0].s);
    for (let i = 1; i < anchors.length; i++) {
      const a = anchors[i - 1],
        b = anchors[i],
        span = b.s - a.s;
      const steps = Math.ceil(span * 2);
      for (let j = 0; j < steps; j++) {
        const t = j / steps,
          w = 1 - t,
          h = t * t * (3 - 2 * t),
          left = span * t * w * w,
          right = -span * t * t * w;
        push(
          a.s + t * span,
          a.x + h * (b.x - a.x) + left * a.tx + right * b.tx,
          a.z + h * (b.z - a.z) + left * a.tz + right * b.tz
        );
      }
    }
    const end = anchors.at(-1);
    push(end.s, end.x, end.z);
    while (next < chain.length && chain[next] <= end.s) next++;
  }
  original(Infinity);
  function station(s) {
    if (s <= 0) return s;
    if (s >= surveyLength) return actual.at(-1) + (s - surveyLength);
    const i = locate(survey, s);
    return actual[i] + ((s - survey[i]) * (actual[i + 1] - actual[i])) / (survey[i + 1] - survey[i]);
  }
  return { shape, station, surveyLength, distances: actual, length: actual.at(-1) };
}
