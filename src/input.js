const mapping = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyW: 'gas',
  ArrowUp: 'gas',
  KeyS: 'brake',
  ArrowDown: 'brake',
  Space: 'drift',
  KeyE: 'use',
  KeyQ: 'discard',
  KeyR: 'reset',
};
export function timeline() {
  const pending = [],
    held = new Map();
  let seq = 0;
  function push(time, id, action, type = 'down', value = 1) {
    pending.push({ time, id, action, type, value, seq: seq++ });
    pending.sort((a, b) => a.time - b.time || a.seq - b.seq);
  }
  function read(end) {
    const edges = [];
    const active = (a) => [...held.values()].some((e) => e.action === a);
    while (pending.length && pending[0].time <= end + 1e-6) {
      const e = pending.shift(),
        old = held.get(e.id);
      if (e.type === 'down') {
        const first = !active(e.action);
        held.set(e.id, e);
        if (!first) continue;
      } else {
        if (!old) continue;
        held.delete(e.id);
        e.action = old.action;
        if (active(e.action)) continue;
      }
      edges.push({ ...e, u: Math.max(0, Math.min(1, 1 - (end - e.time) * 0.12)) });
    }
    const out = { edges, steer: 0 };
    for (const e of held.values()) out[e.action] = e.value;
    // Preserve the source before mixing. Even a full stick deflection is analog.
    out.steerSource = out.steer ? 'stick' : out.left || out.right ? 'key' : null;
    out.steer = Math.max(-1, Math.min(1, out.steer + (out.right || 0) - (out.left || 0)));
    return out;
  }
  return {
    push,
    read,
    clear() {
      pending.length = 0;
      held.clear();
    },
  };
}
export function simulationClock() {
  let last, end, late;
  function reset(t) {
    last = end = t;
    late = 0;
  }
  function frame(t, step, interrupt) {
    if (t - last > 250) {
      reset(t);
      interrupt();
      return;
    }
    last = t;
    for (let i = 0; i < 12 && end + 1000 / 120 <= t + 1e-6; i++) {
      end += 1000 / 120;
      if (step(end) === false) return;
    }
    late = t - end > 250 ? late + 1 : 0;
    if (late >= 3) {
      reset(t);
      interrupt();
    }
  }
  return { reset, frame };
}
export function controls(run, command) {
  const q = timeline(),
    pointers = new Map(),
    buttons = [...document.querySelectorAll('[data-input]')];
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (run() && mapping[e.code]) {
      e.preventDefault();
      if (!e.repeat) q.push(e.timeStamp, e.code, mapping[e.code]);
    } else if (!e.repeat && command(e.code, e)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => q.push(e.timeStamp, e.code, null, 'up'));
  function change(e, b, type) {
    const id = e.pointerId,
      old = pointers.get(id);
    if (old === b) return;
    if (old) {
      q.push(e.timeStamp, id, null, type);
      pointers.delete(id);
      if (![...pointers.values()].includes(old)) old.classList.remove('held');
    }
    if (b) {
      q.push(e.timeStamp, id, b.dataset.input);
      pointers.set(id, b);
      b.classList.add('held');
    }
  }
  for (const b of buttons) {
    b.addEventListener('pointerdown', (e) => {
      if (run()) {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        change(e, b);
      }
    });
    b.addEventListener('pointermove', (e) => {
      if (!run() || !b.hasPointerCapture(e.pointerId)) return;
      const to = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-input]');
      if (['left', 'right'].includes(b.dataset.input))
        change(e, ['left', 'right'].includes(to?.dataset.input) ? to : null, 'up');
      else if (to !== b && ['discard', 'reset'].includes(b.dataset.input)) change(e, null, 'cancel');
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      b.addEventListener(type, (e) => change(e, null, type === 'pointerup' ? 'up' : 'cancel'));
    b.oncontextmenu = (e) => e.preventDefault();
    b.onclick = (e) => {
      if (!e.detail && run()) {
        q.push(e.timeStamp, b, b.dataset.input);
        q.push(e.timeStamp, b, null, 'up');
      }
    };
  }
  let axis = 0;
  return {
    read(end) {
      let pad;
      // Some embedded browsers disallow gamepad access even for the active document.
      try {
        pad = navigator.getGamepads?.()?.[0];
      } catch {}
      const next = pad && Math.abs(pad.axes[0]) > 0.08 ? pad.axes[0] : 0;
      if (next !== axis) {
        q.push(performance.now(), 'axis', 'steer', next ? 'down' : 'up', next);
        axis = next;
      }
      return q.read(end);
    },
    clear() {
      axis = 0;
      pointers.clear();
      q.clear();
      buttons.forEach((b) => b.classList.remove('held'));
    },
  };
}
