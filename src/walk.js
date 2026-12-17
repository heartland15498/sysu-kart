import { limit, mod } from './course.js';

// Pose anchors are expressed in the same east/up/south metre system as the race.
// These viewpoints hide the game-only signs and cars; they use the live campus meshes.
export const views = [
  ['校训草坪', '怀士堂南面', [-40.94, 1.76, 263.5], [-30.28, 5.94, 207.8], 32],
  ['怀士堂', '中央草坪南端', [-15.81, 1.62, 120.38], [-25.27, 6.812, 183.3], 29.9],
  ['逸仙路', '西侧林荫道', [12.41, 1.78, -118.77], [-0.715, 2.159, -51.63], 53],
  ['惺亭', '中轴线与东西步道交会处', [11.04, 1.689, -4.57], [17.07, 3.79, -34.99], 37],
  ['中山先生像', '中央草坪北端', [7.1, 1.889, 23.9], [2.04, 4.561, 46.75], 41],
  ['乙丑进士牌坊', '惺亭西侧', [-31.017, 1.835, -44.6], [-55.7, 3.89, -49.68], 39],
  ['博物馆', '八角亭与博物馆广场', [-103.39, 3.61, -59.11], [-186.78, 7.749, -76.361], 48],
  ['永芳堂', '东侧的五道拱门', [-111.76, 2.447, 112.85], [-168.45, 7.813, 100.8], 42],
  ['十友堂', '中轴线西侧', [-55, 1.747, 30.71], [-45.67, 6.53, -3.41], 53],
  ['马丁堂', '中轴线东侧', [58.76, 1.743, 53.216], [65.64, 5.85, 18.7], 49],
  ['格兰堂', '校史馆', [120.88, 1.68, 68.7], [128.03, 8.66, 33.71], 49],
  ['英东体育场', '康乐路南侧', [341.5, 4.49, 188.542], [302.03, 1.71, 247], 57],
  ['园东湖', '临水的熊德龙学生活动中心', [445.41, 2.714, 174.52], [510.17, 5.55, 110.76], 33],
  ['广寒宫', '园东湖南畔', [526.1, 1.67, 195.4], [524, 6.99, 232.9], 44],
];

export function walkControls(view, back) {
  const $ = (k) => document.getElementById(k);
  const controls = $('tourPanel');
  let index = 0,
    dragging,
    last,
    showNames = true,
    playing = false,
    elapsed = 0;
  let pan = 0,
    tilt = 0,
    zoom = 1,
    active = false;
  function refresh() {
    $('tourName').textContent = showNames ? views[index][0] : '猜猜这里是哪里';
    $('tourPlace').textContent = showNames ? views[index][1] : '康乐园';
    $('tourNames').textContent = showNames ? '隐藏地名' : '显示地名';
    $('tourCount').textContent = String(index + 1).padStart(2, '0') + ' / ' + views.length;
    $('tourPlay').textContent = playing ? '暂停导览' : '自动导览';
    $('tourPlay').setAttribute('aria-pressed', String(playing));
    $('tourNames').setAttribute('aria-pressed', String(!showNames));
    for (const [n, b] of [...$('tourStops').children].entries()) {
      b.textContent = showNames ? views[n][0] : String(n + 1).padStart(2, '0');
      b.setAttribute('aria-pressed', String(n === index));
    }
  }
  function pose() {
    view.walk(views[index], pan, tilt, zoom);
  }
  function go(j) {
    index = mod(j, views.length);
    pan = tilt = elapsed = 0;
    zoom = 1;
    refresh();
    pose();
  }
  function stopMotion() {
    if (playing) {
      playing = false;
      refresh();
    }
  }
  function open() {
    active = true;
    playing = false;
    controls.hidden = false;
    $('tourStops').hidden = true;
    go(index);
  }
  function exit() {
    active = false;
    playing = false;
    dragging = null;
    controls.hidden = true;
    back();
  }
  function run(dt) {
    if (!active) return;

    if (playing) {
      elapsed += dt;
      if (elapsed >= 6.5) go(index + 1);
      else
        view.walk(
          views[index],
          pan + Math.sin(elapsed * 0.66) * 0.057,
          tilt,
          zoom * (1 - (0.057 * elapsed) / 6.5)
        );
    }
    view.render(null, dt);
    $('tourBar').style.transform = 'scaleX(' + (playing ? elapsed / 6.5 : 0) + ')';
  }
  $('tourPrevious').onclick = () => go(index - 1);
  $('tourNext').onclick = () => go(index + 1);
  $('tourBack').onclick = exit;
  $('tourReset').onclick = () => go(index);
  $('tourNames').onclick = () => {
    showNames = !showNames;
    refresh();
  };
  $('tourPlay').onclick = () => {
    playing = !playing;
    elapsed = 0;
    refresh();
    $('tourStops').hidden = true;
    if (playing) {
      zoom = 1;
      pan = tilt = 0;
    }
  };
  $('tourIndex').onclick = () => {
    stopMotion();
    $('tourStops').hidden = !$('tourStops').hidden;
  };
  for (let n = 0; n < views.length; n++) {
    const b = document.createElement('button');
    b.onclick = () => {
      go(n);
      $('tourStops').hidden = true;
    };
    $('tourStops').append(b);
  }
  const stage = $('tourSurface');
  stage.onpointerdown = (e) => {
    if (dragging != null) return;
    $('tourStops').hidden = true;
    stopMotion();
    dragging = e.pointerId;
    last = [e.clientX, e.clientY];
    stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove = (e) => {
    if (e.pointerId !== dragging) return;
    pan -= ((e.clientX - last[0]) * zoom * 2.2) / innerWidth;
    tilt = limit(tilt + ((e.clientY - last[1]) * zoom * 1.54) / innerHeight, -0.78, 0.93);
    last = [e.clientX, e.clientY];
    pose();
  };
  stage.onpointercancel =
    stage.onpointerup =
    stage.onlostpointercapture =
      (e) => {
        if (e.pointerId === dragging) dragging = null;
      };
  stage.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      stopMotion();
      zoom = limit(zoom * Math.exp(e.deltaY * 0.00084), 0.48, 1.77);
      pose();
    },
    { passive: false }
  );
  stage.ondblclick = () => go(index);
  function key(code) {
    if (code === 'ArrowLeft') go(index - 1);
    else if (code === 'ArrowRight') go(index + 1);
    else if (code === 'Escape') {
      if (!$('tourStops').hidden) $('tourStops').hidden = true;
      else exit();
    } else if (code === 'KeyH') $('tourNames').click();
    else if (code === 'Space') $('tourPlay').click();
    else if (code === 'KeyR') go(index);
    else return false;
    return true;
  }
  return { open, run, key, exit, pose };
}
