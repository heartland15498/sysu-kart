import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, start, position } from './setup.mjs';
import { place } from '../src/sim/progress.js';
import {
  finishRecord,
  getRecord,
  history,
  settingsData,
  reference,
  loadReplay,
  recordKey,
  reads,
} from '../src/storage.js';
import { recordFrame, encode, decode, ghostAt } from '../src/replay.js';
import { createRace } from '../src/race.js';
let store;
function storage() {
  store = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) },
  });
}
const blobs = new Map(),
  db = async (op, id, data) =>
    op === 'put' ? blobs.set(id, data) : op === 'get' ? blobs.get(id) : blobs.delete(id);
function result(i, d, assist, seconds) {
  const r = start(i, d, 'time', assist);
  const p = r.player;
  r.elapsed = p.finish = seconds;
  r.ended = true;
  p.splits = Array(r.course.splits.length + 1).fill(seconds / (r.course.splits.length + 1));
  r.replay.push({ ...r.replay[0], time: seconds });
  return r;
}
test('18组摘要、旧版查询、综合最佳、慢圈刷段、练习零写入', async () => {
  storage();
  store.set('sysu-kart.v1.lake.time.2326', JSON.stringify({ time: 12, trace: [1, 2] }));
  store.set('sysu-kart.v1.settings', JSON.stringify({ ghost: false, assist: 'xxx' }));
  assert.equal(history(courses[1], 'time').time, 12);
  assert.deepEqual(settingsData({ ghost: 'self', assist: 'standard' }), { ghost: 'off', assist: 'standard' });
  for (const c of courses)
    for (const assist of ['casual', 'standard', 'pro'])
      for (let id = 0; id < 3; id++) {
        const r = result(c.index, id, assist, 50 + id);
        assert.equal(finishRecord(r, db), 'new');
        assert.equal(await r.saved, true);
        assert.equal(getRecord(c, 'time', assist, id).time, 50 + id);
      }
  assert.equal(store.size, 20);
  assert.equal(blobs.size, 18);
  const c = courses[0],
    best = reference(c, 2, { ghost: 'best', assist: 'standard' });
  assert.equal(best.driver, 0);
  const r = result(0, 0, 'standard', 60);
  r.player.splits = [11, 16, 16, 17];
  assert.equal(finishRecord(r, db), 'split');
  const rec = getRecord(c, 'time');
  assert.equal(rec.time, 50);
  assert.equal(rec.bestSplits[0], 11);
  assert.equal(rec.replayId, best.runId);
  const prev = JSON.stringify([...store]);
  for (const why of ['落水', '手动复位', '运行中断']) {
    const invalid = result(0, 0, 'standard', 45);
    invalid.practice = why;
    assert.equal(finishRecord(invalid, db), 'practice');
    assert.equal(JSON.stringify([...store]), prev);
  }
});
test('先写摘要、异步乱序、坏档、关闭影子与存储失败', async () => {
  storage();
  const r = result(0, 0, 'standard', 50),
    faster = result(0, 0, 'standard', 48);
  let release;
  finishRecord(r, async (...args) => {
    if (args[0] === 'put') await new Promise((resolve) => (release = resolve));
    return db(...args);
  });
  assert.equal(getRecord(courses[0], 'time').replayId, null);
  finishRecord(faster, db);
  assert.ok(await faster.saved);
  release();
  assert.equal(await r.saved, false);
  const rec = getRecord(courses[0], 'time');
  assert.equal(rec.time, 48);
  assert.equal(rec.replayId, rec.runId);
  r.options.ghost = 'off';
  assert.equal(await loadReplay(r, rec, db), null);
  assert.equal(await loadReplay(start(0, 0, 'cup'), rec, db), null);
  assert.equal(reads, 0);
  r.options.ghost = 'self';
  assert.ok(await loadReplay(r, rec, db));
  assert.equal(reads, 1);
  assert.equal(await loadReplay(r, rec, async () => new ArrayBuffer(123)), null);
  assert.equal(await loadReplay(r, { ...rec, track: 'lake' }, db), null);
  const fail = result(0, 0, 'standard', 46);
  finishRecord(fail, async () => {
    throw Error('quota');
  });
  assert.equal(await fail.saved, false);
  assert.equal(getRecord(courses[0], 'time').time, 46);
  delete globalThis.localStorage;
  assert.equal(finishRecord(result(0, 0, 'standard', 40), db), 'unavailable');
});
test('90秒二进制、落层与最短角插值、600秒上限', () => {
  const r = start(1, 1),
    p = r.player;
  for (let i = 1; i <= 10800; i++) {
    r.tick = i;
    r.elapsed = i / 120;
    if (i === 501) position(r, p, 12, 0, 32, 'lake');
    if (i === 801) position(r, p, 74, 0, 32, 'lower');
    p.bodyYaw = i % 8 ? 3.13 : -3.13;
    p.drift.level = Math.floor(i / 150) % 3;
    recordFrame(r);
  }
  const rec = { track: 'lake', driver: 1, time: 90, assist: 'casual', runId: 'a'.repeat(36) };
  const buf = encode(r.replay, rec),
    frames = decode(buf, rec, r.course);
  console.log('90s', r.replay.length, 'frames', buf.byteLength, 'bytes');
  assert.ok(buf.byteLength < 40960);
  for (const [t, seg] of [
    [500.9, 'main'],
    [501, 'lake'],
    [800.9, 'lake'],
    [801, 'lower'],
  ])
    assert.equal(ghostAt(frames, t / 120, r.course).seg, seg);
  assert.ok(Math.abs(ghostAt(frames, 30.015, r.course).yaw) > 3);
  r.elapsed = 601;
  recordFrame(r);
  assert.equal(r.replay, null);
});
test('低帧与中断、重过分段、开关影子不改变计时', () => {
  const runs = [];
  for (const ghost of ['off', 'self']) {
    const r = createRace(courses[0], 0, 'time', 1947, { assist: 'casual', auto: true, ghost });
    r.step({ gas: true });
    r.interrupt();
    assert.equal(r.tick, -360);
    assert.ok(!r.practice);
    for (let j = 0; j < 14000 && !r.ended; j++) r.step({});
    runs.push(r.player.splits);
  }
  assert.deepEqual(runs[0], runs[1]);
  const r = start(),
    p = r.player;
  const before = r.course.splits[0] - 0.1;
  position(r, p, before);
  r.step({ gas: true });
  assert.equal(p.splits.length, 1);
  // Move back across the line without resetting the already-cleared gate.
  place(r.course, p, 'main', before, 0, 30);
  r.step({ gas: true });
  assert.equal(p.splits.length, 1);
  r.interrupt();
  assert.equal(r.practice, '运行中断');
});

test('south-3/4 摘要与最快段只读，south-5 初跑不查旧回放，只写当前分组', async () => {
  storage();
  const r = result(1, 1, 'pro', 77),
    c = r.course;
  const legacy = {
    time: 70,
    driver: 1,
    track: c.key,
    assist: 'pro',
    runId: 'old',
    replayId: 'old',
    splitVersion: 1,
    splits: Array(7).fill(10),
    bestSplits: Array(7).fill(9),
  };
  const key = 'sysu-kart.v2.time.south-3.lake.pro.1';
  store.set(key, JSON.stringify(legacy));
  const prior = 'sysu-kart.v2.time.south-4.lake.pro.1';
  const original = { ...legacy, time: 71 };
  store.set(prior, JSON.stringify(original));
  store.set('sysu-kart.v2.cup.south-3.lake', JSON.stringify(legacy));
  store.set('sysu-kart.v1.settings', '{"assist":"pro"}');
  // A valid v0.3.0 header and checksum. Only the rule token differs.
  const frames = [r.replay[0], { ...r.replay[0], time: 70 }];
  const bytes = encode(frames, legacy);
  assert.ok(decode(bytes, legacy, c));
  const raw = new Uint8Array(bytes);
  raw.set(new TextEncoder().encode('south-3'), 12);
  let hash = 2166136261;
  for (const byte of raw.subarray(4)) hash = Math.imul(hash ^ byte, 16777619);
  new DataView(bytes).setUint32(0, hash >>> 0);
  assert.equal(decode(bytes, legacy, c), null);
  blobs.set('old', bytes);
  const prev = reads,
    past = history(c, 'time', 'pro', 1);
  assert.equal(past.time, 70);
  const prevCourse = history(c, 'time', 'pro', 1, 'south-4');
  assert.equal(prevCourse.time, 71);
  assert.equal(await loadReplay(r, prevCourse, db), null);
  assert.equal(past.bestSplits[0], 9);
  assert.equal(history(c, 'cup', 'pro', 1).time, 70);
  assert.equal(history(c, 'time', 'casual', 1), null);
  assert.equal(getRecord(c, 'time', 'pro', 1), null);
  assert.equal(reference(c, 1, { assist: 'pro', ghost: 'best' }), undefined);
  assert.equal(await loadReplay(r, past, db), null);
  assert.equal(reads, prev);
  assert.equal(finishRecord(r, db), 'new');
  assert.ok(await r.saved);
  assert.equal(recordKey(c, 'time', 'pro', 1), 'v2.time.south-5.lake.pro.1');
  assert.equal(getRecord(c, 'time', 'pro', 1).bestSplits[0], 11);
  assert.equal(store.get(key), JSON.stringify(legacy));
  assert.equal(blobs.get('old'), bytes);
  assert.equal(store.get(prior), JSON.stringify(original));
  assert.equal(store.size, 5);
  assert.equal(settingsData({ assist: 'standard' }).assist, 'pro');
});
