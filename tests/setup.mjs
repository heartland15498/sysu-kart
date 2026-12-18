import data from '../data/south.json' with { type: 'json' };
import { makeCourse } from '../src/course.js';
import { createRace } from '../src/race.js';
import { place } from '../src/sim/progress.js';
export const courses = data.courses.map((_, i) => makeCourse(data, i));
export function start(i = 0, id = 0, mode = 'time', assist = 'casual', difficulty = 'normal') {
  const r = createRace(courses[i], id, mode, 1947, { assist, difficulty });
  for (let j = 0; j < 360; j++) r.step({});
  return r;
}
export function position(r, p, u, d = 0, speed = 30, seg = 'main', round = 0) {
  place(r.course, p, seg, u, d, speed, round);
  p.old = { x: p.x, z: p.z, u: p.u, d: p.d, bodyYaw: p.bodyYaw, seg: p.seg, s: p.s, y: p.y, round: p.round };
  p.gate = r.course.splits.filter((s) => s <= r.course.progress(seg, u)).length;
}
