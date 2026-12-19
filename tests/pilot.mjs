import { limit, angle } from '../src/course.js';
import { pursuit } from '../src/sim/drive.js';
export function pilot(r, path, opts = {}) {
  const p = r.player,
    c = r.course;
  const f = p.seg === 'main' && c.forks.find((f) => p.u < f.start && f.start - p.u < 48);
  let lane = 0,
    choice,
    brake = false,
    drift = false;
  if (f) {
    choice = path.find((x) => x === f.id || (f.id === 'lake' && x === 'bamboo'));
    lane =
      choice === 'lake'
        ? (opts.lane ?? -1)
        : choice === 'bamboo'
          ? -0.85
          : choice
            ? 1.68 * f.side
            : f.id === 'lake' || f.id === 'bamboo'
              ? 1.2
              : 0;
  }
  let look = limit(p.speed * 0.31 + 1, 5, 13);
  if (choice === 'lake' && f.start - p.u < look + 8) {
    lane = opts.inward ?? (p.assist === 'standard' && p.id === 0 ? 0.5 : 1);
    look += opts.lead ?? 0;
  }
  if (p.seg === 'lake' && p.u < c.lip) look = limit(c.lip - p.u, 7, 11);
  if (p.seg === 'lake' && p.u > c.lip - 14 && p.u < c.lip && opts.low) brake = p.speed > 29;
  if (p.air?.kind === 'lake' && opts.low) brake = true;
  const pad = p.ramp || c.pads.find((b) => b.seg === p.seg && b.u > p.u && b.u - p.u < 32);
  if (pad && p.seg === 'main' && !f && opts.pads) lane = pad.d;
  if (opts.tricks && p.air && p.air.trick == null) drift = true;
  if (opts.combo && p.seg === 'main' && p.u > 1110 && p.u < 1153.5) drift = true;
  let aim = pursuit(c, p, look, lane, choice);
  if (p.air?.kind === 'lake') {
    const error = angle(p.surface.yaw - p.moveYaw),
      m = Math.max(4, c.lip + 38 - p.u);
    aim = limit((-2 * (p.d + Math.tan(error) * m)) / (0.023 * m * m), -1, 1);
  }
  if (p.assist === 'casual' && !f && !p.air && p.seg === 'main' && !pad && !drift)
    return { gas: true, steer: 0 };
  if (p.assist === 'casual' && Math.abs(lane) > 0.1) aim = Math.sign(aim) * Math.max(0.1, Math.abs(aim));
  let steer = (Math.sign(aim) * (Math.sqrt(0.16 + 2.4 * Math.abs(aim)) - 0.4)) / 1.2;
  if (drift && !p.air) steer = limit(aim * 1.85, -1, 1);
  return { gas: true, steer, brake, drift };
}
