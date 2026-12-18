import { limit } from './course.js';

const cues = {
  charge1: [660],
  charge2: [880],
  charge3: [1320],
  combo: [587, 880, 1175],
  warning: [932, 0, 932],
  lock: [1250],
  land: [330, 495],
  bell: [880, 1109, 1319],
  block: [1319, 1568],
  hit: [246, 123],
  bump: [165, 110],
  reset: [392, 261],
  tick: [489],
  go: [659, 988, 1319],
  click: [698, 880],
  pickup: [988, 1245, 1480],
  boost: [294, 440, 659, 880],
  lap: [523, 659, 784, 1047],
  finish: [523, 659, 784, 1047, 784, 1047, 1319, 1568],
  use: [880, 1319],
  alert: [932, 0, 932],
  crash: [240, 126, 75],
  scrape: [168, 112],
  protect: [1568, 1319, 1047, 1319],
};

// Synthesis only. No requests for music or motor samples are made in an offline build.
export function mixer(initial) {
  let enabled = initial,
    ctx,
    master,
    motor,
    hum,
    level,
    lowpass,
    skid;
  function open() {
    if (!enabled) return;
    try {
      if (ctx) {
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        return;
      }
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx = new Audio();
      master = ctx.createGain();
      master.gain.value = 0.42;
      master.connect(ctx.destination);
      level = ctx.createGain();
      level.gain.value = 0;
      level.connect(master);
      lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 350;
      lowpass.connect(level);
      motor = ctx.createOscillator();
      motor.type = 'sawtooth';
      motor.frequency.value = 40;
      motor.connect(lowpass);
      motor.start();
      hum = ctx.createOscillator();
      hum.type = 'triangle';
      hum.frequency.value = 79;
      hum.connect(lowpass);
      hum.start();
      const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 1370;
      band.Q.value = 3;
      skid = ctx.createGain();
      skid.gain.value = 0;
      source.connect(band);
      band.connect(skid);
      skid.connect(master);
      source.start();
    } catch {
      enabled = false;
    }
  }
  function cue(kind) {
    if (!ctx || !enabled || !cues[kind]) return;
    const gap = kind === 'finish' ? 0.124 : kind === 'boost' ? 0.041 : 0.073;
    cues[kind].forEach((f, i) => {
      if (!f) return;
      const osc = ctx.createOscillator(),
        gain = ctx.createGain(),
        t = ctx.currentTime + gap * i;
      osc.type = kind === 'scrape' || kind === 'crash' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, t);
      if (kind === 'boost' || kind === 'crash')
        osc.frequency.exponentialRampToValueAtTime(f * (kind === 'boost' ? 1.45 : 0.55), t + 0.145);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(kind === 'scrape' ? 0.066 : 0.26, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'finish' ? 0.46 : 0.26));
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }
  function engine(k) {
    if (!ctx || !level) return;
    const t = ctx.currentTime;
    if (!k || !enabled) {
      level.gain.setTargetAtTime(0, t, 0.03);
      skid.gain.setTargetAtTime(0, t, 0.03);
      return;
    }
    const revs = 43 + 3.62 * k.speed + 21 * (k.energy.left > 0) + Math.cos(t * 16) * 1.9;
    motor.frequency.setTargetAtTime(revs, t, 0.071);
    hum.frequency.setTargetAtTime(revs * 1.98, t, 0.063);
    lowpass.frequency.setTargetAtTime(revs * 3.2, t, 0.08);
    level.gain.setTargetAtTime(0.039 + k.speed * 0.0012, t, 0.055);
    skid.gain.setTargetAtTime(
      limit(Math.abs(k.drift.dir) * 0.124 + (k.energy.left ? 0.074 : 0), 0, 0.18),
      t,
      0.08
    );
  }
  return {
    open,
    cue,
    engine,
    get enabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      if (enabled) open();
      if (master) master.gain.setTargetAtTime(enabled ? 0.42 : 0, ctx.currentTime, 0.024);
      if (!enabled) engine(null);
      else cue('click');
      return enabled;
    },
  };
}
