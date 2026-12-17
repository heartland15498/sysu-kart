import { walkControls } from './walk.js';
import data from '../data/south.json';
import { tracks, drivers, catCount, stepTime } from './config.js';
import { makeCourse, mod } from './course.js';
import { createRace, clockText } from './race.js';
import { createView } from './view.js';
import { $, show, hud, miniMap } from './hud.js';
import { icon, avatar } from './icons.js';
import { controls } from './input.js';
import { mixer } from './audio.js';
import { readData, writeData, getRecord, finishRecord } from './storage.js';

const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;
const prefs = {
  auto: touch,
  audio: true,
  detailed: !touch,
  buttons: touch,
  ghost: true,
  ...readData('settings', {}),
};
const courses = tracks.map((_, i) => makeCourse(data, i));
const sound = mixer(prefs.audio);
let view, game, overlay, walk;
let track = 0,
  driver = 0,
  mode = 'cup',
  state = 'loading';
let last = 0,
  debt = 0,
  menuDt = 0,
  restoreFocus;
const input = controls(() => state === 'racing', command);

function saveSettings() {
  prefs.audio = sound.enabled;
  writeData('settings', prefs);
  document.body.classList.toggle('touch', prefs.buttons);
  $('audio').innerHTML = icon(sound.enabled ? 'audio' : 'mute');
  $('audio').setAttribute('aria-label', sound.enabled ? '关闭声音' : '开启声音');
}
function recordLabel() {
  const course = courses[track],
    rec = getRecord(course, mode);
  $('record').textContent = rec
    ? '个人最佳　' + clockText(rec.time)
    : mode === 'time'
      ? '单圈挑战　·　留下你的第一条影子'
      : '六车同场竞速　·　抢先冲线';
  $('courseNumber').textContent = '南校园　/　' + course.label;
  $('courseTitle').textContent = course.title;
  $('courseStats').textContent =
    (course.length / 1000).toFixed(2) + ' km　·　' + (mode === 'cup' ? course.laps : 1) + ' 圈';
  $('startText').textContent = mode === 'cup' ? '开始比赛' : '开始计时';
  for (const id of ['cup', 'time']) $(id).setAttribute('aria-pressed', String(id === mode));
  [...$('drivers').children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === driver)));
}
function updateHome() {
  view.show(track, driver);
  recordLabel();
  miniMap($('courseMap'), courses[track]);
}
function choose(t, n, nextMode = mode) {
  if (state !== 'home') return;
  sound.open();
  sound.cue('click');
  track = mod(t, courses.length);
  driver = mod(n, catCount);
  mode = nextMode;
  updateHome();
}

function close() {
  $('dialog').replaceChildren();
  show('overlay', false);
  input.clear();
  debt = 0;
  last = performance.now();
}
function home() {
  close();
  sound.engine(null);
  game = null;
  overlay = null;
  state = 'home';
  show('race', false);
  show('home', true);
  updateHome();
}
function dialog(title, body, actions) {
  if ($('overlay').hidden) restoreFocus = document.activeElement;
  input.clear();
  sound.engine(null);
  $('dialog').innerHTML = '<h2 id="dialogTitle">' + title + '</h2>' + body;
  for (const [i, [label, action]] of actions.entries()) {
    const b = document.createElement('button');
    b.className = 'action ' + (i === 0 ? 'primary' : 'secondary');
    b.textContent = label;
    b.onclick = action;
    $('dialog').append(b);
  }
  show('overlay', true);
  $('dialog').scrollTop = 0;
  $('dialog').querySelector('button.primary')?.focus({ preventScroll: true });
}
function returnMenu() {
  close();
  state = 'home';
  restoreFocus?.focus?.({ preventScroll: true });
}

function start() {
  if (!view) return;
  sound.open();
  close();
  game = createRace(courses[track], driver, mode, Math.floor(Math.random() * 2147483647));
  view.start(game, prefs.ghost ? getRecord(courses[track], mode) : null);
  overlay = hud(game);
  overlay.tick(0);
  show('home', false);
  show('race', true);
  state = 'racing';
  sound.cue('tick');
  last = performance.now();
}
function pause() {
  if (state !== 'racing') return;
  state = 'paused';
  dialog('比赛暂停', '<p>' + game.course.title + '　·　' + clockText(game.elapsed) + '</p>', [
    ['继续比赛', resume],
    ['比赛设置', () => settings(true)],
    ['重新开始', start],
    ['返回选车', home],
  ]);
}
function resume() {
  if (state !== 'paused') return;
  close();
  state = 'racing';
  sound.open();
}
function finish() {
  state = 'finished';
  const before = getRecord(game.course, game.mode);
  const result = finishRecord(game);
  const title =
    mode === 'time' ? '计时完成' : game.player.rank === 1 ? '冠军！' : '第 ' + game.player.rank + ' 名';
  const splits = game.player.laps
    .map((t, i) => '<tr><th>第 ' + (i + 1) + ' 圈</th><td>' + clockText(t) + '</td></tr>')
    .join('');
  const improvement =
    before && result === 'new' ? '　快了 ' + (before.time - game.elapsed).toFixed(2) + ' 秒' : '';
  const badge =
    result === 'new'
      ? '<b class="medal">刷新个人最佳' + improvement + '</b>'
      : result === 'unavailable'
        ? '浏览器存储不可用，本次未保存'
        : '个人最佳　' + clockText(before?.time);
  dialog(
    title,
    '<p>' +
      game.course.title +
      '　·　' +
      drivers[driver].name +
      '</p>' +
      '<p class="resultTime">' +
      clockText(game.elapsed) +
      '</p><p>' +
      badge +
      '</p><table>' +
      splits +
      '</table>',
    [
      ['再跑一次', start],
      ['返回选车', home],
    ]
  );
}
function settings(inRace = false) {
  state = inRace ? 'options' : 'settings';
  const rows = [
    ['audio', '声音', sound.enabled ? '开启' : '关闭'],
    ['buttons', '触屏按键', prefs.buttons ? '显示' : '隐藏'],
    ['auto', '自动油门', prefs.auto ? '开启' : '关闭'],
    ['detailed', '画质', prefs.detailed ? '高清 · 含阴影' : '流畅'],
    ['ghost', '计时赛影子车', prefs.ghost ? '开启' : '关闭'],
  ];
  dialog(
    '游戏设置',
    rows
      .map(
        ([key, label, value]) =>
          '<button class="option" data-option="' +
          key +
          '"><span>' +
          label +
          '</span><strong>' +
          value +
          '　›</strong></button>'
      )
      .join('') + '<p class="small">影子车使用本机的最佳单圈记录，下次开始计时赛时生效。</p>',
    [
      [
        '完成',
        () => {
          if (inRace) {
            state = 'racing';
            pause();
          } else returnMenu();
        },
      ],
    ]
  );
  for (const b of $('dialog').querySelectorAll('[data-option]')) {
    b.onclick = () => {
      const k = b.dataset.option;
      if (k === 'audio') sound.toggle();
      else prefs[k] = !prefs[k];
      if (k === 'detailed') view.setQuality(prefs.detailed);
      saveSettings();
      settings(inRace);
      $('dialog')
        .querySelector('[data-option="' + k + '"]')
        .focus({ preventScroll: true });
    };
  }
}
function help() {
  state = 'help';
  dialog(
    '怎么玩',
    '<table>' +
      [
        ['加速 / 刹车', 'W / S　或　↑ / ↓'],
        ['左右转向', 'A / D　或　← / →'],
        ['漂移', '方向键 + 空格'],
        ['使用道具', 'E'],
        ['切换视角', 'C'],
        ['暂停 / 静音', 'Esc / M'],
      ]
        .map(([a, b]) => '<tr><th>' + a + '</th><td>' + b + '</td></tr>')
        .join('') +
      '</table><p>倒数到 1 再按油门可加速起步。赛车会沿路线辅助转向，入弯要压住方向。漂移条变蓝或橙色时松开，就能加速出弯。</p>' +
      '<p>贴近前车可借尾流超车。绿色箭头加速，橙色跳台飞跃。撞问号箱拾取道具，按 E 使用。计时赛保留加速带和跳台，关闭道具与对手。</p>' +
      '<p class="small">触屏可在设置里开启自动油门，点道具图标即可使用。选车时可用左右键切赛道，上下键切车手，回车开始。</p>',
    [['知道了', returnMenu]]
  );
}
function credits() {
  state = 'credits';
  dialog(
    '中大飞车',
    '<p>SYSU Kart　v' +
      __GAME_VERSION__ +
      '　·　康乐园</p>' +
      '<p>个人兴趣作品，与学校官方无关。南校园以公开地图、航拍和地面照片为参考，路线、树位、楼体与视距经过游戏化调整，请勿用于导航。</p>' +
      '<p class="small">实景参照　<a href="https://m.thepaper.cn/newsDetail_forward_23531385" target="_blank" rel="noopener">高空俯瞰康乐园</a>　<a href="https://huacheng.gz-cmc.com/pages/2024/11/11/SF12901525cb9b97328aef476aa1aafc.html" target="_blank" rel="noopener">百年中大图集</a>　<a href="https://www.chinanews.com/sh/2024/04-03/10192895.shtml" target="_blank" rel="noopener">红楼实景</a></p>' +
      '<p>灵感来自 <a href="https://github.com/pei711/xmu-kart" target="_blank" rel="noopener">厦园飞车</a>。场景和校园猫由程序生成，渲染使用 Three.js（MIT）。</p>' +
      '<p class="footnote"><a href="https://openfreemap.org/" target="_blank" rel="noopener">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>。衍生地图数据按 <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL 1.0</a> 提供。</p>',
    [
      ['返回', returnMenu],
      [
        '下载地图数据',
        () => {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
          a.download = 'sysu-south-circuits.json';
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        },
      ],
    ]
  );
}
function toggleAudio() {
  sound.toggle();
  saveSettings();
  if (state === 'racing') overlay.notify(sound.enabled ? '声音已开启' : '已静音');
}
function camera() {
  if (state === 'racing') overlay.notify(['追车视角', '高位视角', '贴地视角'][view.switchCamera()], 0.76);
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen();
  } catch {
    /* Some embedded browsers decline fullscreen requests. */
  }
}
function command(key, event) {
  if (state === 'loading' || state === 'error') return false;
  if (state === 'tour') return walk.key(key);
  if (state === 'home' && key === 'KeyT') {
    $('walkStart').click();
    return true;
  }
  if (key === 'Tab' && !$('overlay').hidden) {
    const controls = [...$('dialog').querySelectorAll('a,button')];
    const current = controls.indexOf(document.activeElement);
    controls[mod(current + (event.shiftKey ? -1 : 1), controls.length)]?.focus();
    return true;
  }
  if (key === 'Escape' || key === 'KeyP') {
    if (state === 'racing') pause();
    else if (state === 'paused') resume();
    else if (state === 'options') {
      state = 'racing';
      pause();
    } else if (state === 'finished') home();
    else if (state !== 'home') returnMenu();
    return true;
  }
  if (key === 'KeyM') {
    toggleAudio();
    if (state === 'settings' || state === 'options') settings(state === 'options');
    return true;
  }
  if (key === 'KeyF') {
    fullscreen();
    return true;
  }
  if (state === 'racing') {
    if (key === 'KeyC') camera();
    else if (key === 'KeyE') game.use();
    else return false;
    return true;
  }
  if (state === 'home') {
    const focused = document.activeElement;
    if (key === 'Enter' && (!focused.matches('button:focus-visible') || focused === $('start'))) start();
    else if (key === 'ArrowLeft' || key === 'ArrowRight') choose(track + (key === 'ArrowLeft' ? -1 : 1), driver);
    else if (key === 'ArrowUp' || key === 'ArrowDown') choose(track, driver + (key === 'ArrowUp' ? -1 : 1));
    else return false;
    return true;
  }
  return false;
}

function bind() {
  document.querySelectorAll('i[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  for (let i = 0; i < catCount; i++) {
    const cat = drivers[i],
      btn = document.createElement('button');
    btn.innerHTML = avatar(cat) + '<span><b>' + cat.name + '</b><small>' + cat.style + '</small></span>';
    btn.onclick = () => choose(track, i);
    $('drivers').append(btn);
  }
  for (const id of ['cup', 'time']) $(id).onclick = () => choose(track, driver, id);
  $('next').onclick = $('course').onclick = () => choose(track + 1, driver);
  $('previous').onclick = () => choose(track - 1, driver);
  $('audio').onclick = toggleAudio;
  $('settings').onclick = () => settings();
  $('fullscreen').onclick = fullscreen;
  $('fullscreen').hidden = !document.fullscreenEnabled;
  $('help').onclick = help;
  $('credit').onclick = credits;
  $('camera').onclick = camera;
  $('pause').onclick = pause;
  $('start').onclick = start;
  walk = walkControls(view, home);
  $('walkStart').onclick = () => {
    if (state !== 'home') return;
    state = 'tour';
    show('home', false);
    input.clear();
    walk.open();
    walk.run(0);
  };
  $('item').onclick = () => {
    if (state === 'racing') game.use();
  };
  window.addEventListener('blur', () => {
    input.clear();
    pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    last = performance.now();
  });
  window.addEventListener('resize', () => {
    view.resize();
    if (state !== 'racing' && state !== 'home') view.render(game, 0);
  });
  $('world').addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    pause();
    $('progress').textContent = '图形设备已暂停，正在尝试恢复…';
    show('loader', true);
  });
  $('world').addEventListener('webglcontextrestored', () => {
    view.setQuality(prefs.detailed);
    view.render(game, 0);
    show('loader', false);
  });
}

function frame(t) {
  const dt = Math.max(0, Math.min(0.125, (t - last) / 1000));
  last = t;
  if (state === 'racing') {
    debt += dt;
    const keys = input.read(prefs.auto && game.countdown <= 0.83);
    while (debt >= stepTime) {
      game.step(keys);
      debt -= stepTime;
    }
    for (const e of game.events) {
      sound.cue(e.kind);
      if (e.message) overlay.notify(e.message, e.duration);
    }
    game.events.length = 0;
    sound.engine(game.player);
    overlay.tick(dt);
    view.render(game, dt);
    if (game.ended) finish();
  } else if (state === 'tour') {
    menuDt += dt;
    if (menuDt >= 1 / 48) {
      walk.run(menuDt);
      menuDt = 0;
    }
  } else if (state === 'home') {
    // The stationary preview does not need to drive a high refresh display at full rate.
    menuDt += dt;
    if (menuDt >= 1 / 36) {
      view.render(null, menuDt);
      menuDt = 0;
    }
  }
  requestAnimationFrame(frame);
}
function boot() {
  try {
    view = createView($('world'), data, courses, prefs.detailed);
    bind();
    saveSettings();
    home();
    view.render(null, 0);
    show('loader', false);
    last = performance.now();
    requestAnimationFrame(frame);
    if (typeof __TEST_BUILD__ !== 'undefined' && __TEST_BUILD__) {
      window.driveTest = {
        get state() {
          return state;
        },
        get race() {
          return game;
        },
        get selected() {
          return [track, driver, mode];
        },
        get environment() {
          return view.environment();
        },
        stats: view.stats,
        advance(seconds, keys) {
          if (state === 'racing') for (let i = 0; i < seconds * 120 && !game.ended; i++) game.step(keys);
        },
        preview(s, off = 0) {
          game.player.s = s;
          game.player.d = off;
          view.render(game, 0);
          overlay.tick(0);
        },
      };
    }
  } catch (error) {
    state = 'error';
    console.error(error);
    $('progress').textContent = '无法启动 3D 画面，请使用支持 WebGL 2 的浏览器并启用硬件加速。';
    document.querySelector('.loadingbar').hidden = true;
  }
}
requestAnimationFrame(() => requestAnimationFrame(boot));
