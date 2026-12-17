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
  const xs = course.shape.map((v) => v[0]),
    zs = course.shape.map((v) => v[1]);
  const l = Math.min(...xs),
    r = Math.max(...xs),
    t = Math.min(...zs),
    b = Math.max(...zs);
  const vertical = (b - t) / (r - l) > 1.48 && canvas.id === 'courseMap';
  const scale = vertical ? Math.min(h / (r - l), w / (b - t)) * 0.79 : Math.min(w / (r - l), h / (b - t)) * 0.82;
  function point(x, z) {
    const a = x - (l + r) / 2,
      d = z - (t + b) / 2;
    return [w / 2 + (vertical ? d : a) * scale, h / 2 + (vertical ? -a : d) * scale];
  }
  const small = w < 400;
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
    for (let i = race.grid.length - 1; i >= 0; i--) {
      const car = race.grid[i],
        p = course.sample(car.s);
      const [x, z] = point(p.x, p.z);
      ctx.save();
      ctx.translate(x, z);
      ctx.beginPath();
      if (i === 0) {
        ctx.rotate(-p.yaw);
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

export function hud(race) {
  const draw = miniMap($('radar'), race.course);
  let lastRank = -1,
    oldItem = '-',
    countText = '',
    flash = 0,
    timer = 0;
  const time = race.mode === 'time';
  $('rank').classList.toggle('time', time);
  show('item', !time);
  display('notice', '');
  display('count', '');
  show('startHint', false);
  function notify(text, duration = 1) {
    if (!text) return;
    flash = duration;
    display('notice', text);
  }
  function tick(dt) {
    const player = race.player;
    const touch = document.body.classList.contains('touch');
    const waiting = race.countdown === 0 && race.elapsed > 1 && player.s < 0 && player.speed < 0.1;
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
    display('duration', clockText(race.elapsed));
    display('sector', race.course.sector(player.s < 0 ? 0 : player.s));
    display('km', String(Math.round(player.speed * 3.6)));
    $('charge').style.width = (player.boost ? Math.min(1, player.boost / 1.2) : player.charge / 2.2) * 100 + '%';
    $('charge').style.background = player.boost
      ? '#9cffed'
      : player.charge >= 1.32
        ? '#ff9b2b'
        : player.charge >= 0.48
          ? '#28e5ff'
          : '#fff9d7';
    display(
      'meterText',
      player.boost
        ? '加速中'
        : player.charge >= 1.32
          ? '完美 · 松开加速'
          : player.charge >= 0.48
            ? '松开加速'
            : '漂移蓄力'
    );
    $('wind').classList.toggle('fast', player.boost > 0);
    const count = race.countdown > 0 ? String(Math.ceil(race.countdown)) : race.elapsed < 0.72 ? 'GO!' : '';
    if (count !== countText) {
      countText = count;
      display('count', count);
      $('count').classList.remove('pop');
      void $('count').offsetWidth;
      $('count').classList.add('pop');
    }
    const held = player.item || (player.shield > 0 ? 'active' : '');
    if (oldItem !== held) {
      oldItem = held;
      $('item').classList.toggle('ready', !!player.item);
      $('itemImage').innerHTML = player.item
        ? icon(items[player.item].icon)
        : player.shield
          ? icon('flower')
          : '?';
      $('item').title = player.item ? items[player.item].hint : '撞问号箱收集道具';
    }
    display(
      'itemText',
      player.item
        ? items[player.item].title
        : player.shield > 0
          ? '花盾 ' + Math.ceil(player.shield) + 's'
          : '道具'
    );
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
