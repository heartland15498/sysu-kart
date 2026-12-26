import data from '../data/south.json' with { type: 'json' };
import { radarTerrain } from './cartography.js';
import { stuntPrompt } from './junctions.js';
import { drivers, items } from './config.js';
import { icon } from './icons.js';
import { clockText } from './race.js';

export const $ = (id) => document.getElementById(id);
export function show(id, value) {
  $(id).hidden = !value;
}
function display(id, content) {
  if ($(id).textContent !== content) $(id).textContent = content;
}

export function miniMap(canvas, course) {
  const w = canvas.width,
    h = canvas.height;
  const buffer = document.createElement('canvas');
  buffer.width = w;
  buffer.height = h;
  const g = buffer.getContext('2d');
  const lines = Object.values(course.segments)
    .slice(1)
    .map((f) => ({ id: f.id, points: Array.from({ length: 101 }, (_, i) => f.at((f.length * i) / 100, 0)) }));
  const points = course.shape.concat(lines.flatMap((l) => l.points.map((p) => [p.x, p.z])));
  const xs = points.map((p) => p[0]),
    zs = points.map((p) => p[1]);
  const l = Math.min(...xs),
    r = Math.max(...xs),
    t = Math.min(...zs),
    b = Math.max(...zs);
  const vertical = (b - t) / (r - l) > 1.48 && canvas.id === 'courseMap';
  const scale = vertical
    ? Math.min(h / (r - l), w / (b - t)) * 0.79
    : Math.min(w / (r - l), h / (b - t)) * 0.82;
  function point(x, z) {
    const a = x - (l + r) / 2,
      d = z - (t + b) / 2;
    return [w / 2 + (vertical ? d : a) * scale, h / 2 + (vertical ? -a : d) * scale];
  }
  const small = w < 400;
  radarTerrain(g, data, point);
  g.beginPath();
  g.lineCap = g.lineJoin = 'round';
  for (const [x, z] of course.shape) g.lineTo(...point(x, z));
  g.closePath();
  g.strokeStyle = '#052f30ed';
  g.lineWidth = small ? 22 : 26;
  g.stroke();
  g.strokeStyle = small ? '#b9f7cf' : '#fffade';
  g.lineWidth = small ? 11 : 13;
  g.stroke();
  function branch(ctx, l, color) {
    ctx.beginPath();
    for (const q of l.points) ctx.lineTo(...point(q.x, q.z));
    ctx.strokeStyle = color;
    ctx.lineWidth = small ? 4 : 7;
    ctx.stroke();
  }
  lines.forEach((l) => branch(g, l, '#ffbc45'));
  const start = course.sample(0);
  const [sx, sy] = point(start.x, start.z);
  g.beginPath();
  g.arc(sx, sy, small ? 12 : 9, 0, Math.PI * 2);
  g.fillStyle = '#ffcc26';
  g.fill();
  g.strokeStyle = '#09332f';
  g.lineWidth = 5;
  g.stroke();
  const ctx = canvas.getContext('2d');
  function draw(race) {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(buffer, 0, 0);
    if (!race) return;
    for (const l of lines)
      if (race.player.choice === l.id || race.player.seg === l.id) {
        ctx.save();
        if (race.player.choice) ctx.setLineDash([5, 5]);
        branch(ctx, l, '#ff6225');
        ctx.restore();
      }
    for (let i = race.grid.length - 1; i >= 0; i--) {
      const car = race.grid[i],
        p = car;
      const [x, z] = point(p.x, p.z);
      ctx.save();
      ctx.translate(x, z);
      ctx.beginPath();
      if (i === 0) {
        ctx.rotate(-p.bodyYaw);
        ctx.moveTo(0, 23);
        ctx.lineTo(15, -15);
        ctx.lineTo(0, -10);
        ctx.lineTo(-15, -15);
        ctx.closePath();
        ctx.fillStyle = '#ffe22a';
        ctx.strokeStyle = '#082d27';
        ctx.lineWidth = 6;
        ctx.lineJoin = 'round';
      } else {
        ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
        ctx.fillStyle = '#' + drivers[car.id].paint.toString(16).padStart(6, '0');
        ctx.strokeStyle = '#fff6df';
        ctx.lineWidth = 3;
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
  draw();
  return draw;
}

// Rasterize the feathered speed lines once. The compositor only scales
// a texture when a boost starts, even at high display resolutions.
function drawWind() {
  const canvas = $('wind');
  if (canvas.dataset.ready) return;
  const ctx = canvas.getContext('2d');
  ctx.translate(512, 512);
  for (let i = 0; i < 48; i++) {
    const length = 285 + ((i * 59) % 117);
    const gradient = ctx.createLinearGradient(length, 0, 730, 0);
    gradient.addColorStop(0, '#ffffee00');
    gradient.addColorStop(1, '#ffffeeb5');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(length, 0);
    ctx.lineTo(730, 4 + (i % 6));
    ctx.lineTo(730, -3);
    ctx.fill();
    ctx.rotate(Math.PI / 24);
  }
  canvas.dataset.ready = 'true';
}
export function hud(race) {
  drawWind();
  const draw = miniMap($('radar'), race.course);
  let lastRank = -1,
    oldItem = '-',
    countText = '',
    flash = 0,
    timer = 0;
  const time = race.mode === 'time';
  $('rank').classList.toggle('time', time);
  show('inventory', !time);
  display('notice', '');
  display('count', '');
  show('startHint', false);
  let priority = 0;
  function notify(text, duration = 1, kind) {
    const n = { finish: 6, warning: 5, lock: 5, hit: 4, block: 4, combo: 3, land: 3, pickup: 1 }[kind] || 2;
    if (flash > 0 && n < priority) return;
    priority = n;
    if (!text) return;
    flash = duration;
    display('notice', text);
  }
  function tick(dt) {
    const player = race.player;
    const touch = document.body.classList.contains('touch');
    const waiting = race.countdown === 0 && race.elapsed > 1 && player.s <= 0 && player.speed < 0.1;
    show('startHint', race.countdown > 0 || waiting);
    if (race.countdown > 0 || waiting) {
      const hint = touch ? '按住方向和漂移，松开加速' : 'W 加速　A / D 转向　空格漂移';
      display('startHint', waiting ? (touch ? '按住油门出发' : '按住 W 或 ↑ 出发') : hint);
    }
    if (lastRank !== player.rank) {
      lastRank = player.rank;
      $('rank').innerHTML = time ? '计时赛' : player.rank + '<span> / ' + race.grid.length + '</span>';
    }
    display('lap', 'LAP　' + race.lap + ' / ' + race.laps);
    display('duration', clockText(race.elapsed, time));
    const p = player,
      t = Math.max(0, race.tick),
      b = p.energy,
      d = p.drift,
      c = race.course;
    const f = p.guide;
    display('sector', p.seg === 'main' ? c.sector(Math.max(0, p.s)) : c.segments[p.seg].title);
    display('km', String(Math.round(p.speed * 3.6)));
    display(
      'split',
      race.practice
        ? race.practice + ' · 练习圈'
        : p.splitUntil > t
          ? p.splitText + (race.reference ? ' · ' + drivers[race.reference.driver].name : '')
          : ''
    );
    const w = p.warning;
    display(
      'warning',
      p.rescue
        ? (p.rescue > 108 ? '落水' : '救援中') + ' · ' + (p.rescue / 120).toFixed(1) + ' s'
        : p.wrong >= 120
          ? '逆行 · 请掉头'
          : w
            ? (w.locked ? '▲ 定线' : '△ 来袭') +
              ' ' +
              (isFinite(w.d) ? Math.max(0, Math.ceil(w.d)) + ' m' : '岔路') +
              (w.count > 1 ? ' ×' + w.count : '')
            : p.bus
              ? '巴士 · ' + ((p.bus - t) / 120).toFixed(1) + ' s'
              : ''
    );
    const pred = p.prediction;
    display(
      'route',
      pred
        ? (pred.layer === 'lake' ? '▰ 上层' : pred.layer ? '≋ 浮桥' : '⚠ 偏航') +
            ' · ' +
            Math.round(pred.speed * 3.6) +
            ' km/h'
        : stuntPrompt(p)
          ? p.air.trick != null
            ? '特技 · 等待落地'
            : '点按漂移做特技'
          : f
            ? (window.innerWidth < 600 ? f.compact : f.text) + ' · ' + Math.ceil(f.start - p.u) + ' m'
            : ''
    );
    // A pickup can arrive before the speed-dependent countdown (e.g. the
    // 274 m box row). Leave the view of the overhead board clear already.
    const nearSign = p.seg === 'main' && c.junctions.some((j) => p.u >= j.sign - 65 && p.u <= j.sign);
    $('race').classList.toggle('clear-sign', nearSign || !!$('route').textContent);
    const colors = ['#fff9d7', '#28e5ff', '#ff9b2b', '#ce72ff'];
    $('charge').style.width =
      (p.assist === 'pro' ? (Math.min(1, d.base / 1.32) * 2 + d.purple) / 3 : Math.min(1, d.base / 1.32)) *
        100 +
      '%';
    $('charge').style.background = colors[d.level];
    $('charge').classList.toggle(
      'blink',
      d.invalid > 0 && [73, 121, 169].some((v) => v - d.invalid > 0 && v - d.invalid <= 18)
    );
    $('boost').style.width = b.left / 4.8 + '%';
    $('boost').style.background =
      'linear-gradient(90deg,' + colors[b.level] + ' ' + (b.peak / (b.left || 1)) * 100 + '%,#38c4a0 0)';
    display(
      'meterText',
      (b.pair ? '可组合 ' : '') +
        (d.dir ? ['蓄力', '蓝漂', '橙漂', '紫漂'][d.level] : b.combo ? '组合' : b.left ? '加速' : '漂移蓄力') +
        (b.left ? ' ' + (b.left / 120).toFixed(2) + 's ×' + b.layers : '')
    );
    $('wind').classList.toggle('fast', b.left > 0 && !race.options.reduced);
    $('recover').style.setProperty('--pct', (p.reset / 72) * 100 + '%');
    const count = race.countdown > 0 ? String(Math.ceil(race.countdown)) : race.elapsed < 0.72 ? 'GO!' : '';
    if (count !== countText) {
      countText = count;
      display('count', count);
      $('count').classList.remove('pop');
      void $('count').offsetWidth;
      $('count').classList.add('pop');
    }
    if (!time) {
      const item = p.slots[0],
        held = item?.kind === 'bus' && !p.busReady ? 'sprint' : item?.kind;
      if (oldItem !== held) {
        oldItem = held;
        $('item').classList.toggle('ready', !!held);
        $('itemImage').innerHTML = held ? icon(items[held].icon) : '?';
      }
      const back = p.slots[1];
      display('rear', back ? '② ' + items[back.kind].title : '② 空');
      display(
        'itemText',
        (held ? items[held].title + (held === 'fish' ? ' ×' + item.count : '') : '道具') +
          (p.cool > t ? ' ' + ((p.cool - t) / 120).toFixed(1) : '')
      );
      display(
        'protection',
        p.shield > t ? '✿ ' + Math.ceil((p.shield - t) / 120) + 's' : p.immune > t ? '保护中' : ''
      );
      $('protection').classList.toggle('blink', p.shield > t && p.shield - t < 240);
      $('drop').style.setProperty('--pct', (p.drop / 78) * 100 + '%');
      $('item').style.setProperty(
        '--cd',
        Math.max(0, (p.cool - t) / (held === 'fish' ? 72 : 30)) * 360 + 'deg'
      );
    }
    flash -= dt;
    if (flash <= 0) display('notice', '');
    timer -= dt;
    if (timer <= 0) {
      draw(race);
      timer = 1 / 28;
    }
  }
  return { tick, notify };
}
