import { angle, blend, limit } from '../course.js';
import { cap, kartSize } from '../config.js';
const approach = (a, b, delta) => (Math.abs(a - b) <= delta + 1e-10 ? b : a + Math.sign(b - a) * delta);
function nextAxis(x, target, full, center) {
  const reverse = x * target < 0;
  const closing = reverse || Math.abs(x) > Math.abs(target);
  return approach(x, reverse ? 0 : target, 1 / (closing ? center : full));
}
const response = (x) => x * (0.4 + 0.6 * Math.abs(x));
const keyDriving = (p) => p.human && p.steerSource === 'key' && !p.air && !p.bus && !p.drift.dir;
export function clearSteering(p) {
  p.steerSource = null;
  p.rawSteer = p.driverSteer = p.finalSteer = p.assistSteer = p.axis = p.fade = 0;
}
export function steering(p, k) {
  const v = p.driver,
    d = p.drift,
    r = k.steer,
    s = p.driverSteer;
  // An empty timeline sample releases the last device. Bare numeric input uses the continuous curve.
  if (k.steerSource !== null) p.steerSource = k.steerSource ?? 'analog';
  let x = p.axis;
  if (d.dir && r * d.dir > 0.15 && s * d.dir >= 0) {
    const n = ++d.steps;
    d.unlock ||= k.brake;
    let target = Math.max(
      d.initial,
      n <= 60 ? blend(d.initial, 0.6, n / 60) : 0.6 + 0.4 * limit((n - 132) / 36, 0, 1)
    );
    if (d.unlock) target = 1;
    p.driverSteer = approach(s, target * r, 1 / v.full);
  } else if (d.dir && (!r || s * r < 0)) {
    d.unlock = false;
    p.driverSteer = approach(s, 0, 1 / v.center);
  } else {
    d.unlock = false;
    x = keyDriving(p) ? nextAxis(x, r, v.keyFull, v.keyCenter) : nextAxis(x, r, v.full, v.center);
    p.driverSteer = response(x);
  }
  p.axis = d.dir
    ? (Math.sign(p.driverSteer) * (Math.sqrt(0.16 + 2.4 * Math.abs(p.driverSteer)) - 0.4)) / 1.2
    : x;
  if (!p.axis && !r) p.steerSource = null;
  return p.driverSteer;
}
export function curvature(v, speed, slip = 0, grip = 1) {
  const k = speed * 3.6;
  const c =
    k <= 60
      ? 0.116
      : k <= 110
        ? blend(0.116, 0.084, (k - 60) / 50)
        : k <= 150
          ? blend(0.084, 0.064, (k - 110) / 40)
          : blend(0.064, 0.058, limit((k - 150) / 20.4, 0, 1));
  return c * v.handling * blend(1, v.driftGrip, Math.min(1, Math.abs(slip) / 16)) * grip;
}
export function brakeForce(p, k, wasDrifting) {
  if (!k.brake) {
    if (++p.offBrake >= 24) p.taps = 0;
    p.light = false;
    return 0;
  }
  if (p.offBrake) p.light = wasDrifting && !!p.drift.dir && !p.air;
  p.offBrake = 0;
  if (!p.drift.dir || p.air) p.light = false;
  return p.light && ++p.taps <= 18 ? p.driver.tap : p.driver.brake * (p.air ? 0.4 : 1);
}
export function pursuit(
  c,
  p,
  dist,
  lane = 0,
  choice,
  curv = curvature(p.driver, p.speed, p.slip, p.surface.grip)
) {
  let dest = c.ahead(p, dist, lane, choice);
  if (dest.left < 0 || dest.right < 0)
    dest = c.ahead(p, dist, limit(lane, -dest.left + 0.8, dest.right - 0.8), choice);
  const dx = dest.x - p.x,
    dz = dest.z - p.z;
  const right = -Math.cos(p.moveYaw) * dx + Math.sin(p.moveYaw) * dz;
  return limit((2 * right) / (Math.max(1, dx * dx + dz * dz) * curv), -1, 1);
}
export function safeSpeed(c, p, look, choice) {
  let max = 0,
    prev = p.surface.yaw;
  for (let i = 4; i <= look + 3; i += 4) {
    const y = c.ahead(p, i, 0, choice).yaw;
    max = Math.max(max, Math.abs(angle(prev - y)) / 4);
    prev = y;
  }
  for (let s = cap; s > 12; s -= 1)
    if (curvature(p.driver, s, p.slip, p.surface.grip) >= max * 1.04) return s;
  return 12;
}
// The drift allowance scales with the car. Wall contact and steering
// prediction must agree on the space left beside each shoulder.
export const extent = (yaw) =>
  kartSize.halfWidth * Math.abs(Math.cos(yaw)) + kartSize.driftMargin * Math.abs(Math.sin(yaw));
export function riskScale(t, T) {
  const r = limit(1 - t / T, 0, 1);
  return r * (2 - r);
}
export function assist(c, p, k, curv) {
  p.risk = Infinity;
  p.limit = cap;
  if (p.assist === 'pro' || p.air || p.bus) return 0;
  const easy = p.assist === 'casual',
    T = easy ? 54 : 30,
    drift = p.drift.dir,
    a = Math.abs(k.steer),
    counter = drift * k.steer < -0.15;
  const max = easy ? (drift ? 0.4 : 1) : drift ? 0.15 : 0.35;
  const look = limit(p.speed * 0.65, 5, 31);
  const follow = easy && !counter ? pursuit(c, p, look, 0, p.choice, curv) * (1 - a) : 0;
  const keys = keyDriving(p);
  let axis = p.axis,
    yaw = p.moveYaw,
    side = 0,
    steer = p.driverSteer;
  // Forward sweep in road coordinates. Only sample the present channel.
  let d = p.d,
    u = p.u;
  for (let i = 1; i <= T; i++) {
    const q = c.ahead(p, u - p.u, 0, p.choice);
    const ds = p.speed / 120;
    if (keys) {
      axis = nextAxis(axis, k.steer, p.driver.keyFull, p.driver.keyCenter);
      steer = response(axis);
    } else steer = approach(steer, k.steer, 1 / p.driver.full);
    yaw -= curv * ds * steer;
    const diff = angle(q.yaw - yaw),
      vel = Math.sin(diff) * ds;
    d += vel;
    u += Math.cos(diff) * ds;
    if (d * vel > 0 && Math.abs(d) + extent(diff + (p.slip * Math.PI) / 180) > (d < 0 ? q.left : q.right)) {
      p.risk = i;
      side = Math.sign(d);
      break;
    }
  }
  let avoid = -side * max * riskScale(p.risk, T) * (1 - 0.65 * a) * (counter ? 0.5 : 1);
  if (side) {
    p.lastAvoid = avoid;
    p.fade = 12;
  } else if (p.fade > 0) {
    avoid = (p.lastAvoid * --p.fade) / 12;
    // After contact the wall has already turned the kart inward. Dampen
    // only the residual assist away from that same edge, never live input.
    if (avoid * p.wallSide < 0) avoid *= 0.18;
  }
  let result =
    (avoid && Math.sign(avoid) !== Math.sign(follow)) || Math.abs(avoid) > Math.abs(follow) ? avoid : follow;
  if (result * p.driverSteer < 0)
    result = Math.sign(result) * Math.min(Math.abs(result), Math.abs(p.driverSteer) / 2);
  if (easy && p.slow) {
    const safe = side ? safeSpeed(c, p, look, p.choice) : cap;
    if (side && safe < p.speed + 2) {
      p.safety = safe;
      p.safeSteps = 0;
    } else p.safeSteps++;
    p.limit = blend(p.safety, cap, limit((p.safeSteps - 12) / 24, 0, 1));
  }
  return limit(result, -max, max);
}
export function motion(c, p, k, t, wasDrifting) {
  const v = p.driver,
    air = !!p.air,
    b = p.energy;
  p.rawSteer = k.steer;
  steering(p, k);
  const grip = air ? 0.3 : p.surface.grip * blend(0.3, 1, limit((t - p.landed) / 12, 0, 1));
  const curv = curvature(v, p.speed, p.slip, grip) * (p.hit > t ? p.control : 1);
  p.assistSteer = assist(c, p, k, curv) * limit((t - p.switched) / 24, 0, 1);
  p.finalSteer = limit(p.driverSteer + p.assistSteer, -1, 1);
  const grass = !air && p.surface.material === 'grass';
  const target = p.bus
    ? Math.min((165 / 3.6) * (grass ? 0.55 : 1), safeSpeed(c, p, 30))
    : Math.min(p.limit, (b.target - (p.drift.dir ? 1.2 : 0)) * (grass ? b.grass : 1));
  const brake = brakeForce(p, k, wasDrifting),
    gas = k.gas || p.auto || p.bus;
  p.target = target;
  const accel = brake
    ? -brake
    : p.speed > target
      ? -18
      : p.bus
        ? 31
        : b.left
          ? b.acceleration
          : gas
            ? 15.8 - 0.19 * p.speed
            : -v.coast;
  const speed = p.speed + accel / 120;
  p.speed = limit(
    accel > 0 ? Math.min(target, speed) : !brake && p.speed > target ? Math.max(target, speed) : speed,
    0,
    cap
  );
  p.moveYaw -= (p.finalSteer * (p.stuck >= 42 && p.speed < 5 / 3.6 ? Math.PI / 2 : p.speed * curv)) / 120;
  p.bodyYaw = p.moveYaw - (p.slip * Math.PI) / 180;
  return p.speed / 120;
}
