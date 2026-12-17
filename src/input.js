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
};

export function controls(run, command) {
  const pressed = new Map();
  const buttons = [...document.querySelectorAll('#touch button')];
  function clear() {
    pressed.clear();
    buttons.forEach((b) => b.classList.remove('held'));
  }
  const input = { gas: false, brake: false, drift: false, steer: 0 };
  function read(auto) {
    const held = new Set(pressed.values());
    input.gas = held.has('gas') || auto;
    input.brake = held.has('brake');
    input.drift = held.has('drift');
    input.steer = Number(held.has('right')) - Number(held.has('left'));
    return input;
  }
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.code;
    if (run() && mapping[key]) {
      event.preventDefault();
      pressed.set(key, mapping[key]);
      return;
    }
    if (!event.repeat && command(key, event)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => pressed.delete(event.code));
  for (const button of buttons) {
    button.addEventListener('pointerdown', (event) => {
      if (!run()) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      pressed.set(event.pointerId, button.dataset.input);
      button.classList.add('held');
    });
    function release(event) {
      pressed.delete(event.pointerId);
      if (![...pressed.values()].includes(button.dataset.input)) button.classList.remove('held');
    }
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      button.addEventListener(type, release);
    button.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  return { read, clear };
}
