import { mapPlaces as sites } from './campus-plan.js';
import { campusDrawing } from './cartography.js';
import { limit } from './course.js';

const regions = {
  赛道: null,
  中轴: [-13, 12, 484, 466],
  北门: [133, -447, 492, 573],
  东区: [375, 106, 498, 452],
  南门: [-95, 432, 512, 580],
  西区: [-546, 229, 787, 743],
  全校: [-51, -21, 1760, 1545],
};
const mainLabels = [
  '惺亭',
  '怀士堂',
  '园东湖',
  '永芳堂',
  '岭南喷泉',
  '十友堂',
  '马丁堂',
  '黑石屋',
  '图书馆',
  '英东体育场',
  '英东体育馆',
  '广寒宫',
  '博物馆',
  '格兰堂',
  '岭南堂',
  '园北湖',
  '北门牌坊',
  '陈寅恪故居',
  '熊德龙学生活动中心',
  '西田径场',
  '中山楼',
  '中山先生像',
  '松园湖',
  '体育馆',
  '第一教学楼',
  '南门',
  '东门',
  '西门',
  '园西湖',
  '乙丑进士牌坊',
  '游泳池',
  '蒲园',
  '康乐园餐厅',
  '学人馆',
  '中文堂',
  '文科楼',
  '珠江',
  '第三教学楼',
  '园东区宿舍',
];
const water = new Set(['珠江', '园东湖', '园北湖', '园西湖', '松园湖', '岭南喷泉', '游泳池']);
const labels = [...new Set([...mainLabels, ...Object.keys(sites)])];
const short = { 熊德龙学生活动中心: '熊德龙活动中心' };
// Points on named OSM streets. The racing line occasionally leaves these
// streets, particularly on the westbound stretch near the courts.
const streets = [
  ['逸仙路', 45, -157, true],
  ['逸仙路', -73.6, 407, true],
  ['康乐路', 198, 165.6],
  ['康乐路', 365, 185.2],
  ['岭南路', -111, 1.5],
  ['岭南路', 368, 70],
  ['松园路', 285, -251.6],
  ['园北路', 313, -470.2],
  ['园东路', 533.5, -30, true],
  ['园西路', -677, 342, true],
  ['园南路', -406, 444],
  ['蒲园路', -563, 226],
];

function road(g, course, scale) {
  const width = Math.max(4.8 / scale, 7.2);
  function stroke(path, color, w) {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.stroke(path);
  }
  g.lineCap = g.lineJoin = 'round';
  const main = new Path2D();
  for (const [x, z] of course.shape) main.lineTo(x, z);
  main.closePath();
  stroke(main, '#fffcf0', width + 3.9 / scale);
  stroke(main, '#0b5849', width);
  for (const seg of Object.values(course.segments)) {
    if (seg.id === 'main') continue;
    const route = new Path2D();
    for (let i = 0; i <= 100; i++) {
      const p = seg.at((i * seg.length) / 100, 0);
      route.lineTo(p.x, p.z);
    }
    stroke(route, '#fff7df', width * 0.67 + 1.6 / scale);
    stroke(route, '#dd812a', width * 0.67);
    if (seg.id === 'lake') {
      g.setLineDash([5 / scale, 6 / scale]);
      stroke(route, '#fff3bb', width * 0.25);
      g.setLineDash([]);
    }
  }
  for (let m = 57; m < course.length - 10; m += Math.max(42, 94 / scale)) {
    const p = course.sample(m);
    g.save();
    g.translate(p.x, p.z);
    g.rotate(Math.atan2(p.tz, p.tx));
    g.scale(width / 7, width / 7);
    g.fillStyle = '#ecffca';
    g.beginPath();
    g.moveTo(-3.6, -2.65);
    g.lineTo(3.9, 0);
    g.lineTo(-3.6, 2.65);
    g.lineTo(-1.9, 0);
    g.fill();
    g.restore();
  }
}

function marker(g, x, y, start) {
  g.save();
  g.translate(x, y);
  g.fillStyle = '#fffdf2';
  g.strokeStyle = '#0a453f';
  g.lineWidth = 2.2;
  g.beginPath();
  g.arc(0, 0, 8.3, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  if (start) {
    g.fillStyle = '#10453f';
    for (let i = 0; i < 9; i++)
      if (i % 2 === 0) g.fillRect(((i % 3) - 1.5) * 3.3, (Math.floor(i / 3) - 1.5) * 3.3, 3.4, 3.4);
  } else {
    g.fillStyle = '#ec5432';
    g.beginPath();
    g.arc(0, 0, 5.53, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

// Labels are laid out in CSS pixels, independent of the world scale or DPR.
// Preserve space for the moving player, controls and already placed names.
function annotate(g, w, h, scale, xy, course, player, selected) {
  const font = w < 480 || h < 340 ? 11 : 13;
  const boxes = [
    [0, 0, selected ? 232 : 134, 49],
    [w - 61, 0, w, 78],
    [w - 63, h - 113, w, h],
    [0, h - 42, 131, h],
  ];
  const visible = [];
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  g.lineJoin = 'round';
  function reserve(x, y) {
    boxes.push([x - 10, y - 10, x + 10, y + 10]);
  }
  const route = course.sample(0);
  const [sx, sy] = xy(route.x, route.z);
  const lanes = [];
  for (const seg of Object.values(course.segments)) {
    for (let m = 0; m < seg.length; m += 6 / scale) {
      const p = seg.at(m, 0);
      const [x, y] = xy(p.x, p.z);
      if (x > -10 && x < w + 10 && y > -10 && y < h + 10) lanes.push(x, y);
    }
  }
  const blocksLane = (l, t, r, b) => {
    const margin = Math.max(3, 3.7 * scale);
    for (let i = 0; i < lanes.length; i += 2)
      if (
        lanes[i] > l - margin &&
        lanes[i] < r + margin &&
        lanes[i + 1] > t - margin &&
        lanes[i + 1] < b + margin
      )
        return true;
    return false;
  };
  reserve(sx, sy);
  if (player) reserve(...xy(player.x, player.z));
  if (selected) {
    const [x, z, , no] = sites[selected];
    const [a, b] = xy(x, z);
    const text = selected + (no ? ' · ' + no + ' 栋' : '');
    g.font = '800 ' + (font + 1) + 'px "Microsoft YaHei UI",sans-serif';
    const width = g.measureText(text).width + 24;
    const u = limit(a, width / 2 + 7, w - width / 2 - 7);
    const v = b < 60 ? b + 36 : b - 36;
    g.fillStyle = '#0d5147';
    g.beginPath();
    g.roundRect(u - width / 2, v - 15, width, 30, 8);
    g.fill();
    g.fillStyle = '#fffcef';
    g.fillText(text, u, v);
    g.strokeStyle = '#0d5147';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(u, v + Math.sign(b - v) * 15);
    g.lineTo(a, b);
    g.stroke();
    g.fillStyle = '#ffcf35';
    g.beginPath();
    g.arc(a, b, 7.6, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    boxes.push([u - width / 2 - 4, v - 19, u + width / 2 + 4, v + 19]);
    reserve(a, b);
    visible.push(text);
  }
  for (const name of ['起终点', ...labels]) {
    if (name === selected) continue;
    const start = name === '起终点';
    const [x, z, , no] = start ? [route.x, route.z] : sites[name];
    const [a, b] = xy(x, z);
    if (a < 3 || a > w - 3 || b < 2 || b > h - 2) continue;
    const high = start || mainLabels.includes(name);
    if (
      scale < 0.32 &&
      ['黑石屋', '马丁堂', '中山先生像', '格兰堂', '乙丑进士牌坊', '陈寅恪故居'].includes(name)
    )
      continue;
    if (!high && scale < (w < 480 ? 0.68 : 0.92)) continue;
    const size = font + (high ? 0 : -1);
    const title = (scale > 1.18 ? name : short[name] || name) + (scale > 1.83 && no ? ' ' + no : '');
    g.font = (high ? '800 ' : '600 ') + size + 'px "Microsoft YaHei UI","PingFang SC",sans-serif';
    const half = g.measureText(title).width / 2;
    const color = start ? '#063932' : water.has(name) ? '#135773' : high ? '#59392e' : '#445b41';
    const off = half + 10;
    const side = x < 15 || (x > 450 && x < 540) ? -1 : 1;
    const offsets = start
      ? [
          [-off, -7],
          [off, -12],
          [0, -23],
        ]
      : [
          [0, 0],
          [side * off, 0],
          [-side * off, 0],
          [0, -19],
          [0, 19],
          [side * off, -20],
          [-side * off, 20],
          [side * off, 20],
          [-side * off, -20],
        ];
    for (const sign of [side, -side]) {
      for (const n of [0, -22, 22]) offsets.push([sign * (off + 20), n]);
    }
    for (const [dx, dy] of offsets) {
      const u = a + dx,
        v = b + dy;
      const l = u - half - 4,
        r = u + half + 4,
        t = v - size / 2 - 3,
        d = v + size / 2 + 3;
      if (l < 2 || r > w - 2 || t < 2 || d > h - 3) continue;
      if (boxes.some(([x0, y0, x1, y1]) => x0 < r && x1 > l && y0 < d && y1 > t)) continue;
      if (blocksLane(l, t, r, d)) continue;
      boxes.push([l, t, r, d]);
      visible.push(name);
      if (dx || dy) {
        g.beginPath();
        g.moveTo(a, b);
        g.lineTo(u - Math.sign(dx) * (half + 2), v);
        g.strokeStyle = '#52654e';
        g.lineWidth = 1.12;
        g.stroke();
        g.beginPath();
        g.arc(a, b, 2, 0, Math.PI * 2);
        g.fillStyle = color;
        g.fill();
      }
      g.strokeStyle = '#fffef2';
      g.lineWidth = 3.6;
      g.strokeText(title, u, v);
      g.fillStyle = color;
      g.fillText(title, u, v);
      break;
    }
  }
  if (scale > 0.53) {
    g.font = '600 ' + (font - 1) + 'px "Microsoft YaHei UI",sans-serif';
    g.fillStyle = '#3a635b';
    g.strokeStyle = '#fffdf1';
    g.lineWidth = 3.1;
    for (const [name, x, z, vertical] of streets) {
      if (visible.includes(name)) continue;
      const [a, b] = xy(x, z);
      const dx = vertical ? 9 : 29,
        dy = vertical ? 29 : 9;
      if (a < dx || b < dy || a + dx > w || b + dy > h) continue;
      if (blocksLane(a - dx, b - dy, a + dx, b + dy)) continue;
      if (boxes.some(([l, t, r, d]) => l < a + dx && r > a - dx && t < b + dy && d > b - dy)) continue;
      for (let i = -1; i <= 1; i++) {
        const u = a + i * (vertical ? -2.7 : 16),
          v = b + i * (vertical ? 16 : 0);
        g.strokeText(name[i + 1], u, v);
        g.fillText(name[i + 1], u, v);
      }
      visible.push(name);
      boxes.push([a - dx, b - dy, a + dx, b + dy]);
    }
  }
  marker(g, sx, sy, true);
  return visible;
}

// Mount a north-up, offline map. Only the moving dot is redrawn each frame
// in the standalone preview. Closing an in-game map removes its observer.
export function mountAtlas(host, data, course, player = null) {
  host.innerHTML =
    '<div class="atlasRegions" role="group" aria-label="地图范围"></div>' +
    '<div class="atlasView"><canvas role="img" tabindex="0"></canvas>' +
    '<select aria-label="定位校园地标"><option value="">查找地标</option></select>' +
    '<span class="atlasNorth" aria-hidden="true">北<i></i></span>' +
    '<div class="atlasZoom"><button aria-label="放大地图">＋</button><button aria-label="缩小地图">−</button></div>' +
    '<span class="atlasRuler"></span></div>' +
    '<div class="atlasKey"><span>主路</span><span>支路</span><span>地标</span>' +
    (player ? '<span>当前位置</span>' : '') +
    '<small>拖动平移 · 双指或滚轮缩放</small></div>';
  const canvas = host.querySelector('canvas'),
    g = canvas.getContext('2d');
  const layer = document.createElement('canvas'),
    base = layer.getContext('2d');
  const draw = campusDrawing(data);
  const picker = host.querySelector('select');
  for (const name of [...labels].sort((a, b) => a.localeCompare(b, 'zh-CN'))) {
    const no = sites[name][3];
    picker.add(new Option(name + (no ? ' · ' + no + ' 栋' : ''), name));
  }
  picker.onchange = () => {
    if (!picker.value) return fit('赛道');
    region = null;
    [cx, cz] = sites[picker.value];
    scale = Math.max(1.88, Math.min(w / 279, h / 198, 4));
    paint();
  };
  let cx,
    cz,
    scale,
    w,
    h,
    ratio,
    region = '赛道',
    cursor = player;
  const xy = (x, z) => [w / 2 + (x - cx) * scale, h / 2 + (z - cz) * scale];
  function position(point) {
    cursor = point;
    g.drawImage(layer, 0, 0);
    if (!point) return;
    g.save();
    g.scale(ratio, ratio);
    marker(g, ...xy(point.x, point.z), false);
    g.restore();
  }
  function paint() {
    cx = limit(cx, -900, 800);
    cz = limit(cz, -745, 711);
    if (picker.value) {
      const [px, py] = xy(...sites[picker.value]);
      if (px < 3 || px > w - 3 || py < 3 || py > h - 3) picker.value = '';
    }
    picker.style.width = picker.value ? Math.min(218, picker.value.length * 13 + 92) + 'px' : '112px';
    base.setTransform(ratio, 0, 0, ratio, 0, 0);
    base.fillStyle = '#f7f4e9';
    base.fillRect(0, 0, w, h);
    base.save();
    base.translate(w / 2, h / 2);
    base.scale(scale, scale);
    base.translate(-cx, -cz);
    draw(base, scale);
    road(base, course, scale);
    base.restore();
    const names = annotate(base, w, h, scale, xy, course, player, picker.value);
    canvas.setAttribute(
      'aria-label',
      course.title + ' · ' + names.join('、') + '。方向键移动，按加减键缩放。'
    );
    const ruler = host.querySelector('.atlasRuler');
    const unit = [500, 200, 100, 50, 20, 10, 5].find((n) => n * scale <= 98);
    ruler.style.width = unit * scale + 'px';
    ruler.textContent = unit + ' m';
    for (const b of host.querySelectorAll('.atlasRegions button'))
      b.setAttribute('aria-pressed', String(b.textContent === region));
    position(cursor);
  }
  function fit(key) {
    picker.value = '';
    region = key;
    const box = regions[key] ?? (course.index ? [193, 6, 851, 635] : [-7, -4, 495, 621]);
    cx = box[0];
    cz = box[1];
    scale = Math.min((w - 24) / box[2], (h - 22) / box[3]);
    paint();
  }
  function zoom(amount, x = w / 2, z = h / 2) {
    const old = scale;
    scale = limit(scale * amount, Math.min((w - 24) / 1760, (h - 22) / 1545), 5);
    cx += (x - w / 2) * (1 / old - 1 / scale);
    cz += (z - h / 2) * (1 / old - 1 / scale);
    region = null;
    paint();
  }
  for (const key of Object.keys(regions)) {
    const b = document.createElement('button');
    b.textContent = key;
    b.onclick = () => fit(key);
    host.querySelector('.atlasRegions').append(b);
  }
  host.querySelectorAll('.atlasZoom button').forEach((b, i) => {
    b.onclick = () => zoom(i ? 1 / 1.5 : 1.5);
  });
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom(Math.exp(-limit(e.deltaY, -200, 200) * 0.0027), e.offsetX, e.offsetY);
  };
  const contacts = new Map();
  function measure() {
    const [a, b = a] = [...contacts.values()];
    return [(a.x + b.x) / 2, (a.y + b.y) / 2, Math.hypot(b.x - a.x, b.y - a.y)];
  }
  canvas.onpointerdown = (e) => {
    if (contacts.size === 2 || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    contacts.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
  };
  canvas.onpointermove = (e) => {
    if (!contacts.has(e.pointerId)) return;
    const [u, v, d] = measure();
    contacts.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    const [a, b, n] = measure();
    cx += (u - a) / scale;
    cz += (v - b) / scale;
    zoom(d > 2 && n > 2 ? n / d : 1, a, b);
  };
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => contacts.delete(e.pointerId);
  canvas.onkeydown = (e) => {
    const dx = { ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0;
    const dz = { ArrowUp: -1, ArrowDown: 1 }[e.key] || 0;
    if (dx || dz) {
      cx += (dx * 56) / scale;
      cz += (dz * 56) / scale;
      region = null;
      paint();
    } else if (e.key === '+' || e.key === '=') zoom(1.5);
    else if (e.key === '-') zoom(1 / 1.5);
    else if (e.key === 'Home') fit('赛道');
    else return;
    e.preventDefault();
  };
  const resize = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    ratio = Math.min(2.5, Math.max(1.5, devicePixelRatio || 1));
    canvas.width = layer.width = Math.round(w * ratio);
    canvas.height = layer.height = Math.round(h * ratio);
    if (region) fit(region);
    else paint();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return { position, fit, dispose: () => observer.disconnect() };
}
