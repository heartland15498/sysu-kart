import data from '../data/south.json' with { type: 'json' };
import { makeCourse } from './course.js';
import { mountAtlas } from './atlas.js';
import { downloadMap } from './cartography.js';

const $ = (id) => document.getElementById(id);
const courses = data.courses.map((_, i) => makeCourse(data, i));
const opening = [
  [0, '惺亭发车', '从逸仙路西侧向南，左边是惺亭，右边沿横路可望向牌坊和博物馆。'],
  [72, '化学南楼', '出发后先向草坪侧转，再往 536 栋方向回切。留出右侧空间，为下一弯加速。'],
  [145, '中央草坪', '沿南草坪向西转，随后向南进入永芳堂前的林荫路。'],
  [269, '永芳堂', '五道拱门朝东，经过后向左转，回到怀士堂西面。'],
  [390, '林荫小径', '主路继续向东，右侧小径从梁銶琚堂一侧绕向校训草坪。'],
  [473, '怀士堂', '从礼堂南面绕过校训花坛，出弯进入逸仙路东侧。'],
];
function stages(course) {
  const extra = course.surveyLength - courses[0].surveyLength;
  const middle = course.index
    ? [
        [609, '黑石屋', '进入康乐路后，黑石屋在左侧，位于中轴线与陈寅恪故居之间。'],
        [832, '英东体育馆', '康乐路在两片场地之间连续换向。出弯摆正车头，准备前方的跳台。'],
        [1025, '广寒宫', '康乐路两侧分别是园东湖和通往 210 栋的小路。'],
        [1118, '园东湖', '主路沿岸转入园东路。另有竹林线、东湖飞跃和下层浮桥。'],
        [1253, '熊德龙活动中心', '湖东北岸的弧形楼面朝向水面，前方左转进入回程。'],
        [1455, '岭南路', '岭南路跳台后先留直线落地，再沿体育馆后侧的弯道回到格兰堂。'],
        [1702, '格兰堂', '校史馆的钟楼位于右手边，再往前便是马丁堂。'],
      ]
    : [[608, '黑石屋', '出怀士堂后，路线经过黑石屋与中央草坪之间的连续弯。先走外侧，再收向草坪。']];
  return opening
    .concat(middle, [
      [709 + extra, '马丁堂', '马丁堂在惺亭东南方，继续向北可看到图书馆方向的横路。'],
      [877 + extra, '北草坪', '驶过圆形花坛后，两边分别是第一教学楼和激光光学大楼。'],
      [1020 + extra, '岭南喷泉', '沿喷泉南侧折返，再沿逸仙路西侧返回起终点。'],
      [1150 + extra, '西侧回程弯', '先绕向草坪，再从榕树间切回终点直道。留好最后一次漂移的出弯角度。'],
    ])
    .map(([s, ...rest]) => [course.station(s), ...rest]);
}

let atlas, course, points, distance, current, request, previous;
function position(m) {
  distance = Math.min(course.length, m);
  atlas.position(course.sample(distance));
  $('range').value = distance;
  $('readout').textContent = Math.round(distance).toLocaleString('en-US') + ' m';
  let index = 0;
  while (index + 1 < points.length && points[index + 1][0] <= distance) index++;
  if (current === index) return;
  current = index;
  const [, title, note] = points[index];
  $('tip').innerHTML = '<b>' + title + '</b>' + note;
  Array.from($('stages').children).forEach((b, i) => {
    b.classList.toggle('active', i === index);
    b.setAttribute('aria-pressed', String(i === index));
  });
}
function pause() {
  cancelAnimationFrame(request);
  request = null;
  $('play').textContent = '▶';
  $('play').setAttribute('aria-label', '播放路线预览');
}
function frame(t) {
  if (previous) position(distance + Math.min(80, t - previous) * 0.065);
  previous = t;
  if (distance >= course.length) pause();
  else request = requestAnimationFrame(frame);
}
function pick(i) {
  pause();
  atlas?.dispose();
  course = courses[i];
  points = stages(course);
  current = -1;
  $('range').max = Math.ceil(course.length);
  $('desc').textContent = i
    ? '绕过怀士堂，沿康乐路去园东湖，经体育场和岭南路回到中轴线。'
    : '从惺亭出发，经永芳堂、怀士堂和马丁堂，在岭南喷泉南面折返。';
  ['short', 'long'].forEach((id, j) => $(id).setAttribute('aria-pressed', String(i === j)));
  $('stages').replaceChildren();
  for (const [m, title] of points) {
    const b = document.createElement('button');
    b.innerHTML = title + '<small>' + Math.round(m) + ' m</small>';
    b.onclick = () => {
      pause();
      atlas.fit('赛道');
      position(m);
    };
    $('stages').append(b);
  }
  atlas = mountAtlas(document.querySelector('.atlas'), data, course);
  position(0);
}
['short', 'long'].forEach((id, i) => {
  $(id).onclick = () => pick(i);
  $(id).querySelector('.length').textContent = (courses[i].length / 1000).toFixed(2) + ' km';
});
$('play').onclick = () => {
  if (request != null) return pause();
  atlas.fit('赛道');
  if (distance >= course.length) position(0);
  previous = 0;
  $('play').textContent = 'Ⅱ';
  $('play').setAttribute('aria-label', '暂停预览');
  request = requestAnimationFrame(frame);
};
$('range').oninput = (e) => {
  pause();
  if (document.querySelector('.atlasRegions button[aria-pressed="true"]')?.textContent !== '赛道')
    atlas.fit('赛道');
  position(+e.target.value);
};
$('save').onclick = () => downloadMap(data);
for (const type of ['pointerdown', 'keydown', 'wheel'])
  document.querySelector('.atlas').addEventListener(type, pause);
pick(0);
