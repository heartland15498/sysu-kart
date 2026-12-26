import { rules } from './config.js';
import { decode, encode } from './replay.js';
function key(name) {
  return 'sysu-kart.' + (name.startsWith('v2.') ? '' : 'v1.') + name;
}
export function readData(name, fallback = null) {
  try {
    return JSON.parse(localStorage.getItem(key(name))) ?? fallback;
  } catch {
    return fallback;
  }
}
export function writeData(name, value) {
  try {
    localStorage.setItem(key(name), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function settingsData(defaults) {
  const data = readData('settings', {});
  if (typeof data.ghost === 'boolean') data.ghost = data.ghost ? 'self' : 'off';
  const choices = {
    assist: ['standard', 'casual', 'pro'],
    difficulty: ['normal', 'easy', 'hard'],
    ghost: ['self', 'best', 'off', '0', '1', '2'],
  };
  return Object.fromEntries(
    Object.entries(defaults).map(([k, v]) => [
      k,
      (choices[k] ? choices[k].includes(data[k]) : typeof data[k] === typeof v) ? data[k] : v,
    ])
  );
}
export const recordKey = (c, mode, assist, driver, version = rules) =>
  ['v2', mode, version, c.key, ...(mode === 'time' ? [assist, driver] : [])].join('.');
export function getRecord(c, mode, assist = 'standard', driver = 0, version = rules) {
  const rec = readData(recordKey(c, mode, assist, driver, version));
  if (!rec || rec.track !== c.key || !(rec.time > 0 && Number.isFinite(rec.time))) return null;
  if (mode === 'time') {
    if (rec.assist !== assist || rec.driver !== driver) return null;
    for (const k of ['splits', 'bestSplits'])
      if (
        rec.splitVersion !== 1 ||
        !Array.isArray(rec[k]) ||
        rec[k].length !== c.splits.length + 1 ||
        !rec[k].every((x) => Number.isFinite(x) && x > 0)
      )
        rec[k] = [];
  }
  return rec;
}
export function reference(c, driver, prefs) {
  const all = [0, 1, 2].map((i) => getRecord(c, 'time', prefs.assist, i));
  return prefs.ghost === 'best'
    ? all.filter(Boolean).sort((a, b) => a.time - b.time)[0]
    : all[['self', 'off'].includes(prefs.ghost) ? driver : +prefs.ghost];
}
export function history(c, mode, assist, driver, version = 'south-3') {
  if (assist) {
    const rec = getRecord(c, mode, assist, driver, version);
    if (!rec) return null;
    return {
      time: rec.time,
      driver: rec.driver,
      assist: rec.assist,
      splits: mode === 'time' ? rec.splits : [],
      bestSplits: mode === 'time' ? rec.bestSplits : [],
    };
  }
  const rec = readData(c.key + '.' + mode + '.' + (c.index ? 2326 : 1237));
  return Number.isFinite(rec?.time) ? rec : null;
}
export let reads = 0;
function transaction(op, id, data) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('sysu-kart-replays', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('laps');
    req.onblocked = req.onerror = () => reject(Error('回放存储不可用'));
    req.onsuccess = () => {
      const db = req.result;
      try {
        const tx = db.transaction('laps', op === 'get' ? 'readonly' : 'readwrite'),
          store = tx.objectStore('laps');
        const request = op === 'put' ? store.put(data, id) : store[op](id);
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = () => reject(tx.error);
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}
export async function loadReplay(r, rec, db = transaction) {
  if (!rec?.replayId || r.options.ghost === 'off' || r.mode !== 'time' || rec.replayId !== rec.runId)
    return null;
  try {
    reads++;
    return decode(await db('get', rec.replayId), rec, r.course);
  } catch {
    return null;
  }
}
export function finishRecord(r, db = transaction) {
  const { course: c, mode, options: o, player: p, elapsed: time } = r,
    solo = mode === 'time';
  if (!r.ended || r.practice || !p.finish || (solo && p.splits.length !== c.splits.length + 1))
    return 'practice';
  const name = recordKey(c, mode, o.assist, p.id),
    best = getRecord(c, mode, o.assist, p.id);
  const faster = !best || time < best.time;
  const bestSplits = p.splits.map((s, i) => Math.min(s, best?.bestSplits[i] ?? Infinity));
  if (!faster && (!solo || bestSplits.every((s, i) => s === best.bestSplits[i]))) return 'old';
  const runId = globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random();
  const rec = faster
    ? {
        time,
        runId,
        driver: p.id,
        track: c.key,
        assist: o.assist,
        auto: o.auto,
        slow: o.slow,
        splitVersion: 1,
        splits: p.splits,
        bestSplits,
        replayId: null,
      }
    : { ...best, bestSplits };
  if (!writeData(name, rec)) return 'unavailable';
  if (!faster) return 'split';
  if (solo)
    r.saved = (async () => {
      try {
        if (best?.replayId) db('delete', best.replayId).catch(() => {});
        if (!r.replay) return false;
        await db('put', runId, encode(r.replay, rec));
        const current = readData(name);
        if (current?.runId === runId && writeData(name, { ...current, replayId: runId })) return true;
        await db('delete', runId);
      } catch {}
      return false;
    })();
  return 'new';
}
