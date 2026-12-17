const key = 'sysu-kart.v1.';
export function readData(name, fallback) {
  try {
    const str = localStorage.getItem(key + name);
    return str ? JSON.parse(str) : fallback;
  } catch {
    return fallback;
  }
}

export function writeData(name, value) {
  try {
    localStorage.setItem(key + name, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function recordKey(track, mode) {
  return track.key + '.' + mode + '.' + Math.round(track.length);
}
export function getRecord(track, mode) {
  const record = readData(recordKey(track, mode), null);
  if (!record || !Number.isFinite(record.time) || record.time <= 0) return null;
  if (!Array.isArray(record.trace) || !record.trace.every(Number.isFinite)) record.trace = [];
  return record;
}

export function finishRecord(race) {
  const key = recordKey(race.course, race.mode);
  if (!race.ended) return false;
  const best = getRecord(race.course, race.mode);
  if (best && best.time <= race.elapsed) return 'old';
  const data = { time: race.elapsed, driver: race.player.id, trace: race.replay };
  return writeData(key, data) ? 'new' : 'unavailable';
}
