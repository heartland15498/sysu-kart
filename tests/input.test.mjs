import test from 'node:test';
import assert from 'node:assert/strict';
import { timeline, simulationClock } from '../src/input.js';
test('30/60/120 FPS 同帧轻点和多指释放', () => {
  for (const fps of [30, 60, 120]) {
    const q = timeline(),
      clock = simulationClock(),
      events = [];
    q.push(5, 1, 'drift');
    q.push(6, 2, 'drift');
    q.push(7, 1, null, 'cancel');
    q.push(8, 2, null, 'up');
    q.push(9, 2, null, 'cancel');
    q.push(33, 3, 'use');
    q.push(34, 3, null, 'up');
    clock.reset(0);
    for (let i = 1; i <= fps; i++)
      clock.frame((i * 1000) / fps, (t) =>
        events.push(...q.read(t).edges.map((e) => [Math.round(t * 0.12), e.type]))
      );
    assert.deepEqual(events, [
      [1, 'down'],
      [1, 'up'],
      [4, 'down'],
      [5, 'up'],
    ]);
  }
});
test('积欠、补步与异常', () => {
  const c = simulationClock();
  c.reset(0);
  let n = 0,
    f = 0;
  for (const [t, v] of [
    [200, 12],
    [200, 24],
    [500, 24],
  ]) {
    c.frame(
      t,
      () => n++,
      () => f++
    );
    assert.equal(n, v);
  }
  assert.equal(f, 1);
});

test('输入合并前区分触屏、同按回中、混合限幅、摇杆半幅与满幅、断触', () => {
  const q = timeline();
  const check = (t, v, source) => {
    const k = q.read(t);
    assert.equal(k.steer, v);
    assert.equal(k.steerSource, source);
  };
  q.push(1, 1, 'left');
  check(1, -1, 'key');
  q.push(2, 'KeyD', 'right');
  check(2, 0, 'key');
  q.push(3, 1, null, 'up');
  q.push(3, 1, 'right');
  check(3, 1, 'key');
  q.push(4, 'axis', 'steer', 'down', 0.5);
  check(4, 1, 'stick');
  q.push(5, 1, null, 'cancel');
  q.push(5, 'KeyD', null, 'up');
  check(5, 0.5, 'stick');
  q.push(6, 'axis', 'steer', 'down', -1);
  check(6, -1, 'stick');
  q.push(7, 'axis', 'steer', 'up');
  check(7, 0, null);
});
