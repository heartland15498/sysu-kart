// Metres, X east / Z south. The third value is an index in south.json's
// buildings array. The fourth, where present, is the university's door number.
// Never use the latter as an array index. The plan is shared by the 3D scene,
// the race map, the printable route guide and the on-campus information boards.
export const sites = {
  惺亭: [17.07, -34.99],
  怀士堂: [-25.74, 184.63, 173, 492],
  马丁堂: [65.78, 18.79, 165, 334],
  格兰堂: [128.065, 33.88, 225, 333],
  十友堂: [-119.4, -16.95, 163, 537],
  化学南楼: [-45.59, -3.16, 164, 536],
  化学北楼: [-30, -89, 161, 550],
  图书馆: [159.7, -53.1, 220, 335],
  黑石屋: [39.6, 132.2, 169, 306],
  陈寅恪故居: [116, 91.1, 168, 309],
  永芳堂: [-182, 99.05, 115, 503],
  梁銶琚堂: [-118.3, 242.4, 176, 487],
  博物馆: [-169.2, -72.4],
  八角亭: [-149.5, -68.3],
  乙丑进士牌坊: [-55.7, -49.68],
  中山先生像: [2.04, 46.75],
  校训草坪: [-31, 220],
  哲生堂: [16, -275, 150, 571],
  荣光堂: [112, -257, 151, 350],
  第一教学楼: [116, -216, 153, 348],
  激光光学大楼: [-5, -176, 155, 558],
  北草坪: [46, -159],
  岭南喷泉: [67.6, -289.85],
  环形花坛: [30.64, -102.64],
  岭南堂: [84.3, -355.2, 146, 577],
  伍舜德图书馆: [20.1, -329.4, 147, 576],
  第二教学楼: [164, -410, 194, 389],
  园北湖: [113, -512],
  学人馆: [63.6, -526, 142, 588],
  北门牌坊: [145, -670],
  松园湖: [232, -312],
  体育馆: [377.7, -401.6, 195, 369],
  英东体育馆: [268, 116, 231, 302],
  英东体育场: [302.5, 236.5],
  园东湖: [478, 144],
  熊德龙学生活动中心: [506, 85, 280, 301],
  广寒宫: [450.45, 274, 290, 210],
  游泳池: [399, -66],
  篮球场: [387.7, 124.5],
  网球场: [332, 149],
  西田径场: [-310.8, 232.3],
  中山楼: [-140, 348, 180, 474],
  中文堂: [81, 303, 178, 274],
  文科楼: [11.3, 303, 179, 275],
  南门: [-136, 681],
  西门: [-716, 495],
  东门: [560, 289],
  园西湖: [-544, 402],
  珠江: [150, -738],
  中大码头: [105, -697],
};

// Hand-modelled halls replace the matching generic footprint, including
// their old OSM outline when it contains no separate courtyard.
export const anchors = Object.fromEntries(
  Object.values(sites)
    .filter(([, , id]) => id != null)
    .map(([x, z, id]) => [id, [x, z]])
);
Object.assign(anchors, {
  121: [-198, 182],
  154: [99, -185],
  162: [79, -71],
  166: [-93, 53],
  167: [-145, 71],
  170: [-161, 144],
  171: [104, 149],
  // Low stands along the south straight, not two classroom blocks.
  234: [269, 296],
  235: [339, 300],
});

// Additional labels on ordinary map footprints, without changing their mesh type.
export const mapPlaces = {
  ...sites,
  // The model origin sits inside the courtyard. Put its marker on the tower.
  中山楼: [-123.7, 373.8, 180, 474],
  陆祐堂: [-54, -218, 152, 565],
  第三教学楼: [-6, 405, 182, 262],
  松涛园: [356, -284, 199, 359],
  爪哇堂: [-67.8, -155.9, 157, 555],
  伍沾德堂: [40.2, -423.8, 143, 586],
  善衡堂: [121, -310.7, 148, 387],
  丰盛堂: [-19, -389.8, 144, 583],
  岭南学院: [122.9, -359.9, 145, 388],
  数学楼: [79.4, -70.7, 162, 336],
  陈嘉庚堂: [146.4, -150.1, 215],
  第五教学楼: [-198.2, 181.3, 121, 494],
  测试大楼: [-139.4, 445.4, 183, 471],
  生物博物馆: [-221.9, 430.7, 136],
  生命科学楼: [-211, 586, 141, 408],
  曾宪梓堂: [-264.8, 482.2, 138, 427],
  外国语学院: [-61.1, 556.9, 189, 258],
  冼为坚堂: [-22.2, 472.6, 185, 260],
  锡昌堂: [100.2, 377.6, 181, 269],
  紫荆园: [65.8, 484.6, 186, 259],
  康乐园餐厅: [-483.5, 436.8, 98],
  蒲园: [-474, 280],
  园东区宿舍: [596, -210],
  研究生公寓: [492, -420, 245, 364],
  学五饭堂: [642.5, 59.8, 278, 105],
};

// Local coordinates on the tilted lawn. Origin is the centre of Xing Pavilion.
// Positive u goes towards the library, positive v towards Swasey Hall.
export const axisYaw = -0.198;
const c = Math.cos(axisYaw),
  s = Math.sin(axisYaw);
export function onAxis(u, v) {
  return [sites.惺亭[0] + u * c + v * s, sites.惺亭[1] - u * s + v * c];
}
export function fromAxis(x, z) {
  const a = x - sites.惺亭[0],
    b = z - sites.惺亭[1];
  return [a * c - b * s, a * s + b * c];
}

// Centre, size, yaw, columns, rows. Each enclosure contains a single sport.
// Keep the south margins of the courts clear of the two playable roads.
export const courts = [
  ['volley', 331, 88, 45, 13.8, 0.018, 2, 1],
  ['tennis', 331.9, 113.2, 45.5, 34.5, 0.018, 2, 1],
  ['tennis', 332.6, 148.7, 45.5, 36.5, 0.018, 2, 1],
  ['basket', 387.7, 124.5, 40.5, 97, 0.073, 2, 3],
  ['tennis', 302.4, -1.1, 57.5, 33.8, 0.082, 3, 1],
  ['tennis', 442, -1.8, 54, 32, 0.078, 3, 1],
  ['football', 506.5, -5.6, 35, 47, 0.09, 1, 1],
  ['basket', 498, -67, 41, 68, 0.096, 2, 2],
  ['basket', 442, 310, 73, 31, 0.01, 4, 1],
  ['basket', 482.6, -361.8, 74, 32, -0.101, 4, 1],
  ['tennis', 478.5, -321.2, 74, 32, -0.101, 4, 1],
];
export const pools = [
  [367, -72, 25, 50, -0.19],
  [403, -78.3, 22, 28, -0.19],
  [437, -58, 25, 50, -0.19],
];
// Use the actual long axes of the playing fields, independently of map north.
export const fields = [
  [302.5, 236.5, 173.5, 98, -0.098],
  [-310.8, 232.3, 163, 88, 1.844],
];
export function inPlot(x, z, [a, b, w, d, yaw], margin = 0) {
  const dx = x - a,
    dz = z - b,
    co = Math.cos(yaw),
    si = Math.sin(yaw);
  return Math.abs(dx * co - dz * si) < w / 2 + margin && Math.abs(dx * si + dz * co) < d / 2 + margin;
}

export const sportPlots = [...fields, ...pools, ...courts.map((q) => q.slice(1, 6))];

// These open courts are inside the outer-only polygons in the vector tiles.
export const courtyards = {
  [sites.图书馆[2]]: [161, -22, 36, 21, -0.224],
  [sites.文科楼[2]]: [11.3, 303, 32, 11, -0.21],
  [sites.第二教学楼[2]]: [177.6, -407.5, 14.8, 22, axisYaw],
};

export const lakePalms = Array.from({ length: 12 }, (_, i) => {
  const z = -563 + i * 10.4;
  return [-1, 1].map((side) => [11.61 - z * 0.2009 + side * 19.02, z]);
}).flat();

// Museum and Gate Plaza extend beyond the simplified building layer.
export const museumPlan = [
  [-238, 0, 25, 108],
  [-190, 0, 19, 60],
  [-214, -41, 72, 26],
  [-214, 41, 72, 26],
];

// Merge the actual paved network with the missing small-scale garden paths.
// Three.js and the route viewer both consume these segments.
export function campusPaths(data) {
  const out = [],
    seen = new Set();
  function add(a, b, width) {
    const k = [a.join(','), b.join(',')].sort().join('/');
    if (seen.has(k) || Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.1) return;
    seen.add(k);
    out.push([...a, ...b, width]);
  }
  for (const list of [data.roads, data.paths]) {
    const road = list === data.roads;
    for (const path of list) {
      // The two coarse, isolated chords cut through West Lake and the
      // south court of Tsang Hin-chi Hall. Use short approaches below.
      if (path === data.paths[62] || path === data.paths[113]) continue;
      if (path === data.roads[72]) continue;
      for (let j = 1; j < path.length; j++) {
        const a = path[j - 1],
          b = path[j];
        const x = (a[0] + b[0]) / 2,
          z = (a[1] + b[1]) / 2;
        const [u, v] = fromAxis(x, z);
        const axial = Math.abs(u) < 30 && Math.abs(a[1] - b[1]) > Math.abs(a[0] - b[0]) * 2.5;
        if (z > 195 && z < 255 && x > -60 && x < 0) continue;
        if (!road && !axial && v > -33 && v < 32 && u > -175 && u < 95) continue;
        if (!road && v > -91 && v < -32 && u < -155 && u > -235) continue;
        if (!road && sportPlots.some((p) => inPlot(x, z, p))) continue;
        add(a, b, road ? 5.78 : axial ? 4.14 : 2.58);
      }
    }
  }
  const path = (width, ...p) => {
    for (let j = 1; j < p.length; j++) add(p[j - 1], p[j], width);
  };
  const line = (width, ...p) => path(width, ...p.map(([u, v]) => onAxis(u, v)));
  path(2.58, data.paths[113][0], [-277, 524.1]);
  path(2.58, data.paths[113][1], [-282.37, 543.3]);
  path(2.5, [-596, 429], [-564, 444], [-554, 440], [-535, 438], [-519, 452], [-510, 469]);
  line(4.1, [-177, 0], [0, 0], [100, 0]);
  line(4.1, [0, -31], [0, 83]);
  line(2.8, [-21, -69], [25, -69]);
  // The garden has four radial paths flanking each arm, with a gridded court
  // between the stone arch and the old octagonal pavilion to the west.
  for (const side of [-1, 1]) {
    const edge = side < 0 ? -21 : 25,
      mid = side < 0 ? -54 : 58,
      end = side < 0 ? -94 : 89;
    line(2.9, [mid, -31], [mid, 31]);
    line(2.7, [end, -31], [end, 31]);
    for (const v of [-30, 30]) {
      line(3, [side < 0 ? -176 : 100, v], [0, v]);
      line(2.15, [edge, v * 0.57], [mid, v], [end, 0]);
    }
  }
  for (const u of [-157, -127, -104]) line(2.25, [u, -30], [u, 30]);
  for (const v of [-17, 17]) line(2.25, [-157, v], [-104, v]);
  line(2.6, [-21, 83], [25, 83]);
  for (const v of [41, 54]) line(2, [-21, v], [25, v]);
  for (const u of [-9, 9]) line(1.65, [u, 41], [u, 54]);
  // The path in front of the twin towers curves into both sides of the avenue.
  const arc = Array.from({ length: 17 }, (_, i) => {
    const u = (i - 8) * 2.82;
    return [u + 1, 205 + u * u * 0.016];
  });
  line(5.2, ...arc);
  path(4.35, [-55, 206], [-39.3, 248], [-7.5, 213], [-0.46, 174.88]);
  path(4.6, [-49.56, 165], [-54.82, 206]);
  path(4.1, [-31, 213], [-35, 233]);
  path(12.2, [62.83, 27], [59.64, 41.6]);
  path(4.6, [59.64, 41.6], [56, 53]);
  path(10, [126.4, 42], [124, 52.5]);
  path(2.1, [87, 70], [118, 77], [141, 82]);
  path(2.1, [118, 77], [119, 85]);
  path(2.1, [47, 115.5], [44, 128]);
  // A real promenade runs along the south shore, with a walk to No. 210.
  path(
    2.75,
    [415, 157],
    [422, 176],
    [438, 181],
    [461, 178],
    [480, 179],
    [500, 187],
    [517, 186],
    [535, 171],
    [550, 169]
  );
  path(2.5, [449, 180], data.roads[72][0]);
  path(5.78, ...data.roads[72], [450.35, 262.1], [450.35, 265.3]);
  path(2.4, [482, 179], [497, 205], [528, 209], [552, 187]);
  path(2.3, [421, 196], [447, 189], [481, 192], [517, 186]);
  path(2.3, [416, 118], [443, 95], [468, 91], [484.42, 83]);
  path(2.3, [445, 64], [453, 82], [443, 95], [454, 117]);
  path(3.2, [352, 19], [340, -15], [342, -38], [399, -26], [472.14, -24]);
  path(3, [404, 19], [428, 20], [477.7, 18]);
  // The northern approach is a square of paving and clipped hedges, not a through road.
  line(13, [-14, -647], [14, -647]);
  line(3.6, [0, -406], [0, -343]);
  line(3.6, [0, -311], [0, -271]);
  line(3.3, [-24, -381], [25, -381]);
  line(3.8, [-24, -258], [-9, -258]);
  line(3.8, [9, -258], [27, -258]);
  line(3.2, [-27, -592], [-26, -647], [26, -647], [26, -592], [-27, -592]);
  line(6, [0, -565], [0, -662]);
  for (const v of [-606, -628]) line(3.2, [-26, v], [26, v]);
  return out;
}
