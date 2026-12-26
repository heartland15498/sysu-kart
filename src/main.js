import { clearSteering } from './sim/drive.js';
import { place } from './sim/progress.js';
import { fresh } from './sim/drift.js';
import { evaluate } from './sim/boost.js';
import data from '../data/south.json' with { type: 'json' };
import { tracks, drivers, catCount, stepTime } from './config.js';
import { makeCourse, mod } from './course.js';
import { createRace, clockText } from './race.js';
import { createView } from './view.js';
import { texturePack } from './art/texture-pack.js';
import { decodeTextures } from './art/textures.js';
import { $, show, hud, miniMap } from './hud.js';
import { mountAtlas } from './atlas.js';
import { downloadMap } from './cartography.js';
import { icon, avatar } from './icons.js';
import { controls, simulationClock } from './input.js';
import { mixer } from './audio.js';
import {
  settingsData,
  writeData,
  getRecord,
  finishRecord,
  history,
  reference,
  loadReplay,
  reads,
} from './storage.js';

const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;
const prefs = settingsData({
  auto: touch,
  audio: true,
  detailed: !touch,
  buttons: touch,
  ghost: 'self',
  autoItems: false,
  assist: 'standard',
  difficulty: 'normal',
  slow: true,
  reduced: false,
  predict: true,
});
const courses = tracks.map((_, i) => makeCourse(data, i));
const sound = mixer(prefs.audio);
let view, game, overlay, atlas;
let track = 0,
  driver = 0,
  mode = 'cup',
  state = 'loading';
let last = 0,
  clock = simulationClock(),
  menuDt = 0,
  restoreFocus;
let manual = false,
  warmFrames = 0;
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
    rec = getRecord(course, mode, prefs.assist, driver);
  $('record').textContent = rec
    ? '个人最佳　' + clockText(rec.time, mode === 'time')
    : mode === 'time'
      ? '单圈挑战　·　留下你的第一条影子'
      : '六车同场竞速　·　抢先冲线';
  const overall = mode === 'time' ? reference(course, driver, { ...prefs, ghost: 'best' }) : null;
  if (overall)
    $('record').textContent +=
      ' · 综合 ' + drivers[overall.driver].name + ' ' + clockText(overall.time, true);
  $('setup').textContent =
    labels.assist[prefs.assist] +
    '辅助　·　' +
    (prefs.auto ? '自动油门' : '手动油门') +
    '　·　' +
    (mode === 'time' ? '影子 ' + labels.ghost[prefs.ghost] : '电脑 ' + labels.difficulty[prefs.difficulty]) +
    '　›';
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
  clock.reset(performance.now());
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
  game = createRace(
    courses[track],
    driver,
    mode,
    __TEST_BUILD__ && manual ? 1947 : Math.floor(Math.random() * 2147483647),
    prefs
  );
  const current = game;
  if (mode === 'time') {
    game.reference = reference(game.course, driver, prefs);
    loadReplay(game, game.reference).then((frames) => {
      if (game === current && current.tick < 0 && frames) current.ghost = frames;
    });
  }
  view.start(game);
  view.render(game, 0);
  view.warm();
  overlay = hud(game);
  overlay.tick(0);
  show('home', false);
  show('race', true);
  state = 'racing';
  sound.cue('tick');
  // The first callback can still belong to the click. Warm the first
  // composited frame before starting the countdown clock.
  warmFrames = 2;
  last = performance.now();
}
function pause() {
  if (state !== 'racing') return;
  game.suspend();
  pauseMenu();
}
function pauseMenu() {
  state = 'paused';
  dialog(
    game.practice === '运行中断' ? '运行中断 · 本圈仅供练习' : '比赛暂停',
    '<p>' +
      game.course.title +
      '　·　' +
      clockText(game.elapsed) +
      '<button id="pausedAtlas">查看地图</button></p>',
    [
      ['继续比赛', resume],
      ['比赛设置', () => settings(true)],
      ['重新开始', start],
      ['返回选车', home],
    ]
  );
  $('pausedAtlas').onclick = openAtlas;
}
function openAtlas() {
  if (state !== 'paused' && state !== 'home') return;
  const paused = state === 'paused';
  state = 'map';
  $('dialog').classList.add('campusMap');
  dialog(courses[track].title, '<div class="atlas"></div>', [
    [paused ? '返回暂停菜单' : '返回选车', exitAtlas],
  ]);
  atlas = mountAtlas($('dialog').querySelector('.atlas'), data, courses[track], paused ? game.player : null);
}
function exitAtlas() {
  atlas?.dispose();
  atlas = null;
  $('dialog').classList.remove('campusMap');
  if (game) {
    pauseMenu();
    $('pausedAtlas').focus({ preventScroll: true });
  } else returnMenu();
}
function resume() {
  if (state !== 'paused') return;
  close();
  state = 'racing';
  clock.reset(performance.now());
  sound.open();
}
function finish() {
  state = 'finished';
  const r = game,
    p = r.player,
    time = mode === 'time',
    assist = r.options.assist;
  const before = getRecord(r.course, mode, assist, p.id);
  const result = finishRecord(r),
    fmt = (v) => clockText(v, time);
  const title = time ? '计时完成' : p.rank === 1 ? '冠军！' : '第 ' + p.rank + ' 名';
  const faster = before && result === 'new' ? before.time - r.elapsed : 0;
  const text = {
    practice: (r.practice || '未完成') + ' · 仅供练习，不更新纪录',
    new:
      '刷新个人最佳' +
      (faster ? '　快了 ' + (faster < 0.001 ? '不足 0.001' : faster.toFixed(time ? 3 : 2)) + ' 秒' : ''),
    old: '个人最佳　' + fmt(before?.time),
    split: '刷新最快单段',
    unavailable: '浏览器存储不可用，本次未保存',
  };
  const best = getRecord(r.course, mode, assist, p.id);
  const detail = time
    ? '<tr><th>分段</th><td>本圈</td><td>赛前最佳圈</td><td>最快段</td></tr>' +
      p.splits
        .map(
          (t, i) =>
            '<tr><th>S' +
            (i + 1) +
            '</th><td>' +
            fmt(t) +
            '</td><td>' +
            fmt(before?.splits[i]) +
            '</td><td>' +
            fmt(best?.bestSplits[i]) +
            '</td></tr>'
        )
        .join('')
    : p.laps.map((t, i) => '<tr><th>第 ' + (i + 1) + ' 圈</th><td>' + fmt(t) + '</td></tr>').join('');
  const theoretical = best?.bestSplits?.reduce((a, b) => a + b, 0);
  const stats = p.stats;
  dialog(
    title,
    '<p>' +
      r.course.title +
      ' · ' +
      p.driver.name +
      ' · ' +
      labels.assist[assist] +
      '</p><p class="resultTime">' +
      fmt(r.elapsed) +
      '</p><p class="medal">' +
      text[result] +
      '</p><table>' +
      detail +
      '</table>' +
      (time
        ? (theoretical
            ? '<p>理论最佳 ' +
              fmt(theoretical) +
              ' · 相差 ' +
              Math.abs(r.elapsed - theoretical).toFixed(3) +
              ' 秒</p>'
            : '') + '<p id="saveState" class="small"></p>'
        : '<details><summary>竞速统计</summary><p>拾取 ' +
          stats.picked +
          '　使用 ' +
          stats.used +
          '　舍弃 ' +
          stats.dropped +
          '<br>命中 ' +
          stats.hits +
          '　拦截 ' +
          stats.intercepts +
          '　格挡 ' +
          stats.blocked +
          '<br>最大追近 ' +
          stats.closed.toFixed(1) +
          ' 米</p></details>'),
    [
      ['再跑一次', start],
      ['返回选车', home],
    ]
  );
  r.saved?.then((ok) => {
    if (game === r && $('saveState'))
      $('saveState').textContent = ok ? '本圈影子车已保存' : '已保存成绩，回放不可用';
  });
}
const labels = {
  assist: { standard: '标准', pro: '专业', casual: '休闲' },
  difficulty: { normal: '普通', hard: '困难', easy: '简单' },
  ghost: { self: '本人最佳', best: '综合最佳', off: '关闭', 0: '阿橘', 1: '芝麻', 2: '椰奶' },
};
function settings(inRace = false) {
  state = inRace ? 'options' : 'settings';
  const rows = {
    assist: '驾驶辅助',
    auto: '自动油门',
    ...(prefs.assist === 'casual' ? { slow: '急弯收油' } : {}),
    ...(mode === 'cup' ? { difficulty: '电脑难度', autoItems: '自动道具' } : { ghost: '影子车参考' }),
    predict: '飞跃预测',
    buttons: '触屏按键',
    audio: '声音',
    detailed: '高清画质',
    reduced: '减弱动态效果',
  };
  const locked = (k) =>
    inRace &&
    (k === 'difficulty' || k === 'ghost' || (mode === 'time' && ['assist', 'auto', 'slow'].includes(k)));
  const back = () => {
    if (inRace) {
      state = 'racing';
      pause();
    } else {
      returnMenu();
      recordLabel();
    }
  };
  dialog(
    '游戏设置',
    Object.entries(rows)
      .map(
        ([k, title]) =>
          '<button class="option" data-option="' +
          k +
          '" ' +
          (locked(k) ? 'disabled' : '') +
          '><span>' +
          title +
          '</span><strong>' +
          (labels[k]?.[prefs[k]] ?? (prefs[k] ? '开启' : '关闭')) +
          (locked(k) ? ' · 已锁定' : '　›') +
          '</strong></button>'
      )
      .join('') +
      '<p class="small">休闲自动跟弯，标准仅防撞，专业可蓄紫漂。计时赛按赛道、车手和辅助分组。</p>',
    [
      ['完成', back],
      ...(!inRace
        ? [
            [
              '查看旧版纪录',
              () => {
                const c = courses[track],
                  old = history(c, mode),
                  previous = history(c, mode, prefs.assist, driver, 'south-4'),
                  rec = history(c, mode, prefs.assist, driver, 'south-3');
                const times = (values) => values.map((v) => clockText(v, true)).join('　');
                const line = (label, entry) => {
                  const group =
                    mode === 'time' ? ' · ' + drivers[driver].name + ' · ' + labels.assist[prefs.assist] : '';
                  const splits = entry?.splits?.length
                    ? '<p>最佳圈分段　' +
                      times(entry.splits) +
                      '</p><p>最快单段　' +
                      times(entry.bestSplits) +
                      '</p>'
                    : '';
                  return '<p>' + label + group + '　' + clockText(entry?.time, true) + '</p>' + splits;
                };
                dialog(
                  '旧版纪录',
                  '<p>' +
                    c.title +
                    (mode === 'cup' ? ' · 竞速赛' : ' · 计时赛') +
                    '</p>' +
                    line('原路线 · v0.3.1', previous) +
                    line('v0.3.0', rec) +
                    '<p>v0.2.1　' +
                    clockText(old?.time) +
                    '</p>' +
                    (Array.isArray(old?.splits) ? old.splits.map((v) => clockText(v)).join('　') : '') +
                    '<p>旧路线纪录仅供查看。新路线单独计时，影子车从新路线的首个有效成绩开始。</p>',
                  [['返回', () => settings()]]
                );
              },
            ],
          ]
        : []),
    ]
  );
  for (const b of $('dialog').querySelectorAll('[data-option]'))
    b.onclick = () => {
      const k = b.dataset.option;
      if (labels[k]) {
        const opts = Object.keys(labels[k]);
        prefs[k] = opts[(opts.indexOf(prefs[k]) + 1) % opts.length];
      } else if (k === 'audio') sound.toggle();
      else prefs[k] = !prefs[k];
      if (k === 'detailed') view.setQuality(prefs.detailed);
      if (inRace) game.configure(prefs);
      saveSettings();
      settings(inRace);
      $('dialog')
        .querySelector('[data-option="' + k + '"]')
        .focus({ preventScroll: true });
    };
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
        ['使用前格 / 舍弃', 'E / 按住 Q 0.65 秒'],
        ['复位', '按住 R 0.60 秒'],
        ['切换视角', 'C'],
        ['暂停 / 静音', 'Esc / M'],
      ]
        .map(([a, b]) => '<tr><th>' + a + '</th><td>' + b + '</td></tr>')
        .join('') +
      '</table><p>倒数到 1 再按油门可加速起步。标准档需自己转弯，休闲档自动跟弯。按住空格可以反打，蓝、橙或专业紫档松手喷射。松漂和压绿带相差不超过 0.25 秒即可组合。</p>' +
      '<p>贴近前车可借尾流超车。绿色箭头加速，橙色跳台离地时点按空格做特技，中央起跳可做超级特技。东湖上层建议 148 km/h。撞问号箱拾取道具，按 E 使用。计时赛保留加速带和跳台，关闭道具与对手。复位或落水后仅供练习。</p>' +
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
      '<p class="small">实景参照　<a href="https://www.sysu.edu.cn/xxg/zdxq.htm" target="_blank" rel="noopener">南校园地图</a>　<a href="https://m.thepaper.cn/newsDetail_forward_23531385" target="_blank" rel="noopener">高空俯瞰康乐园</a>　<a href="https://huacheng.gz-cmc.com/pages/2024/11/11/SF12901525cb9b97328aef476aa1aafc.html" target="_blank" rel="noopener">百年中大图集</a>　<a href="https://www.chinanews.com/sh/2024/04-03/10192895.shtml" target="_blank" rel="noopener">红楼实景</a></p>' +
      '<p>灵感来自 <a href="https://github.com/pei711/xmu-kart" target="_blank" rel="noopener">厦园飞车</a>。校园与猫车由程序建模。部分地表、红砖、树皮和叶片材质来自 <a href="https://polyhaven.com/license" target="_blank" rel="noopener">Poly Haven（CC0）</a>。渲染使用 Three.js（MIT）。</p>' +
      '<p class="footnote"><a href="https://openfreemap.org/" target="_blank" rel="noopener">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>。衍生地图数据按 <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL 1.0</a> 提供。</p>',
    [
      ['返回', returnMenu],
      ['下载地图数据', () => downloadMap(data)],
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
  if (state === 'map' && event.target?.tagName === 'SELECT' && key !== 'Escape' && key !== 'Tab')
    return false;
  if (key === 'Tab' && !$('overlay').hidden) {
    const controls = [
      ...$('dialog').querySelectorAll('a,button:not(:disabled),summary,canvas[tabindex],select'),
    ];
    const current = controls.indexOf(document.activeElement);
    controls[mod(current + (event.shiftKey ? -1 : 1), controls.length)]?.focus();
    return true;
  }
  if (key === 'Escape' || key === 'KeyP') {
    if (state === 'map') exitAtlas();
    else if (state === 'racing') pause();
    else if (state === 'paused') resume();
    else if (state === 'options') {
      state = 'racing';
      pause();
    } else if (state === 'finished') home();
    else if (state !== 'home') {
      returnMenu();
      recordLabel();
    }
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
    else return false;
    return true;
  }
  if (state === 'home') {
    const focused = document.activeElement;
    if (key === 'Enter' && (!focused.matches('button:focus-visible') || focused === $('start'))) start();
    else if (key === 'ArrowLeft' || key === 'ArrowRight')
      choose(track + (key === 'ArrowLeft' ? -1 : 1), driver);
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
  $('openAtlas').onclick = openAtlas;
  $('audio').onclick = toggleAudio;
  $('setup').onclick = () => settings();
  $('settings').onclick = () => settings();
  $('fullscreen').onclick = fullscreen;
  $('fullscreen').hidden = !document.fullscreenEnabled;
  $('help').onclick = help;
  $('credit').onclick = credits;
  $('camera').onclick = camera;
  $('pause').onclick = pause;
  $('start').onclick = start;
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
  const dt = Math.max(0, (t - last) / 1000);
  last = t;
  if (state === 'racing') {
    if (warmFrames) {
      view.render(game, 0);
      if (--warmFrames === 0) clock.reset(performance.now());
      requestAnimationFrame(frame);
      return;
    }
    if (!manual)
      clock.frame(
        t,
        (end) => {
          game.step(input.read(end));
          return !game.ended;
        },
        () => {
          // The driver can stall the first visible draw even after warm().
          // The clock has just resynchronised and no input or time has
          // elapsed if the countdown is still at its initial tick.
          if (game.tick === -360) return;
          game.interrupt();
          pause();
        }
      );
    if (state !== 'racing') {
      requestAnimationFrame(frame);
      return;
    }
    for (const e of game.events) {
      sound.cue(e.kind);
      if (e.message) overlay.notify(e.message, e.duration, e.kind);
    }
    game.events.length = 0;
    sound.engine(game.player);
    overlay.tick(dt);
    view.render(game, dt);
    if (game.ended) finish();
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
async function boot() {
  try {
    await decodeTextures(texturePack);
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
        sample() {
          const p = game.player;
          return {
            tick: game.tick,
            route: p.seg,
            layer: p.air?.kind || p.surface.material,
            local: p.u,
            d: p.d,
            s: p.s,
            raw: p.rawSteer,
            source: p.steerSource,
            axis: p.axis,
            wall: !!p.wall,
            walls: p.walls,
            guide: p.guide?.id,
            steer: p.finalSteer,
            speed: p.speed,
            charge: p.drift.base,
            purple: p.drift.purple,
            level: p.drift.level,
            energy: p.energy,
            sources: p.power.log.map((e) => [e.kind, e.t, e.until]),
            contact: p.struck,
            practice: game.practice,
          };
        },
        get reads() {
          return reads;
        },
        manual(value = true) {
          manual = value;
          clock.reset(performance.now());
        },
        render() {
          view.render(game, 0);
          overlay.tick(0);
        },
        pump(n) {
          for (let i = 0; i < n; i++) game.step(input.read(performance.now()));
          this.render();
        },
        settle() {
          this.render();
          if (game.ended && state === 'racing') finish();
        },
        advance(seconds, keys) {
          if (state === 'racing') for (let i = 0; i < seconds * 120 && !game.ended; i++) game.step(keys);
        },
        preview(s, off = 0, seg = 'main', speed = 0) {
          const p = game.player;
          place(game.course, p, seg, s, off, speed);
          p.gate = game.course.splits.filter((m) => p.s >= m).length;
          p.landed = -999;
          p.ramp = null;
          p.drift = fresh();
          p.slip = p.intent = 0;
          p.choice = p.prediction = p.approach = p.guide = null;
          clearSteering(p);
          p.energy = evaluate(p, game.tick);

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
