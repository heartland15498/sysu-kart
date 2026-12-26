// All distances are in metres. Campus data has its own, independent licence.
const southSectors = [
  [0, '惺亭'],
  [53, '化学南楼'],
  [99, '中山先生像'],
  [156, '林荫小径'],
  [215, '永芳堂'],
  [325, '草坪西弯'],
  [391, '怀士堂'],
  [438, '校训草坪'],
  [521, '怀士堂'],
];
const northSectors = [
  [653, '马丁堂'],
  [735, '惺亭'],
  [805, '北草坪'],
  [914, '第一教学楼'],
  [987, '岭南喷泉'],
  [1043, '哲生堂'],
  [1115, '逸仙路'],
  [1206, '惺亭'],
];
export const tracks = [
  {
    key: 'hall',
    laps: 3,
    label: '01',
    title: '怀士堂短环',
    sectors: [...southSectors, [576, '黑石屋'], [622, '中央草坪'], ...northSectors],
    pads: [
      [90, 1.7],
      [354, -1.7],
      [565, 1.7],
      [866, -1.7, true],
      [1115, 0],
    ],
    boxes: [52, 274, 533, 780, 1148],
  },
  {
    key: 'lake',
    laps: 2,
    label: '02',
    title: '园东湖长环',
    sectors: [
      ...southSectors,
      [575, '黑石屋'],
      [636, '康乐路'],
      [782, '英东体育馆'],
      [872, '英东体育场'],
      [994, '广寒宫'],
      [1047, '园东湖'],
      [1148, '园东路'],
      [1205, '熊德龙学生活动中心'],
      [1320, '岭南路'],
      [1377, '篮球场'],
      [1443, '网球场'],
      [1522, '岭南路'],
      [1625, '格兰堂'],
      [1728, '马丁堂'],
      ...northSectors.slice(1).map(([s, name]) => [s + 1089.04, name]),
    ],
    pads: [
      [90, 1.7],
      [354, -1.7],
      [658, 1.6],
      [897, -1.7, true],
      [1156, 1.6],
      [1453, -1.7, true],
      [1636, 1.7],
      [1912, 0],
      [2211, -1.5],
    ],
    boxes: [52, 274, 539, 828, 982, 1324, 1588, 1834, 2152],
  },
];

export const drivers = [
  {
    id: 'ginger',
    keyFull: 26,
    keyCenter: 8,
    name: '阿橘',
    style: '灵巧型',
    fur: 0xff9d31,
    stripe: 0xba4e18,
    bib: 0xfff4d7,
    paint: 0x008f78,
    scarf: 0xf13e22,
    speed: 31.5,
    handling: 1.14,
    turbo: 1,
  },
  {
    id: 'tux',
    keyFull: 32,
    keyCenter: 12,
    name: '芝麻',
    style: '极速型',
    fur: 0x292945,
    stripe: 0x161627,
    bib: 0xfffaf1,
    paint: 0xe34438,
    scarf: 0xffbf22,
    speed: 33,
    handling: 0.95,
    turbo: 0.98,
  },
  {
    id: 'cream',
    keyFull: 29,
    keyCenter: 10,
    name: '椰奶',
    style: '漂移型',
    fur: 0xfff6e1,
    stripe: 0xb98461,
    bib: 0xffffff,
    paint: 0x4d64d2,
    scarf: 0xd94979,
    speed: 31.8,
    handling: 1.01,
    turbo: 1.25,
  },
  {
    id: 'silver',
    name: '灰仔',
    fur: 0x8492a8,
    stripe: 0x484e63,
    bib: 0xfff9e9,
    paint: 0xf59a15,
    scarf: 0x26378e,
  },
  {
    id: 'mocha',
    name: '可可',
    fur: 0xc37a45,
    stripe: 0x713b2a,
    bib: 0xffeac8,
    paint: 0xb447a5,
    scarf: 0x8debfa,
  },
  {
    id: 'pear',
    name: '雪梨',
    fur: 0xffead8,
    stripe: 0x74695f,
    bib: 0xfffdf2,
    paint: 0x3188dd,
    scarf: 0xf5385b,
  },
];

export const rules = 'south-5';
// Keep world metres and the chase cameras independent of the kart model.
// The complete race model spans 0.596 m across the outer wheel hubs.
export const kartSize = Object.freeze({
  scale: 0.28,
  halfWidth: 0.3,
  halfLength: 0.345,
  driftMargin: 0.47,
  tireRadius: 0.323,
});
export const stepTime = 1 / 120,
  catCount = 3,
  cap = 170.4 / 3.6;
const tuning = [
  [16, 10, 1.1, 8, 25, 12, 25, 144, 200, 180, 45, 0.94, 157.68, 84, 264, 36, 165, 132, 336, 0.15],
  [24, 16, 1.12, 6, 27, 14, 24, 108, 150, 135, 35, 1.06, 163.08, 78, 252, 31, 170.4, 126, 324, 0.22],
  [20, 12, 1.18, 7, 24, 10, 28, 120, 170, 150, 25, 1, 158.76, 90, 300, 29, 166.08, 138, 372, 0.18],
];
drivers.forEach((v, i) => {
  const [
    full,
    center,
    driftGrip,
    coast,
    brake,
    tap,
    angle,
    inward,
    counter,
    release,
    neutral,
    mass,
    solo,
    soloPeak,
    soloTime,
    thrust,
    combo,
    comboPeak,
    comboTime,
    camera,
  ] = tuning[Math.min(i, 2)];
  Object.assign(v, {
    full,
    center,
    driftGrip,
    coast,
    brake,
    tap,
    angle,
    inward,
    counter,
    release,
    neutral,
    mass,
    solo,
    soloPeak,
    soloTime,
    thrust,
    combo,
    comboPeak,
    comboTime,
    camera,
  });
  if (i >= 3) Object.assign(v, { speed: 31.8, handling: 1.01, turbo: 1 });
});
export const items = {
  sprint: { title: '柠檬汽水', icon: 'bolt', weights: [20, 19, 24, 30, 32] },
  shield: { title: '木棉花盾', icon: 'flower', weights: [32, 17, 13, 10, 8] },
  plane: { title: '纸飞机', icon: 'plane', weights: [0, 19, 18, 14, 11] },
  bell: { title: '下课铃', icon: 'bell', weights: [12, 12, 10, 8, 6] },
  fish: { title: '小鱼干', icon: 'fish', weights: [0, 6, 13, 22, 23] },
  banana: { title: '香蕉皮', icon: 'banana', weights: [22, 9, 6, 3, 1] },
  book: { title: '高数课本', icon: 'book', weights: [4, 10, 9, 6, 4] },
  hop: { title: '猫咪弹跳', icon: 'hop', weights: [10, 8, 7, 7, 5] },
  bus: { title: '穿梭巴士', icon: 'bus', weights: [0, 0, 0, 0, 10] },
};
export function layout(index, shift, lip, station) {
  const t = tracks[index],
    at = (s) => station(s > 1550 ? s + shift : s);
  const ids = index
    ? ['lawn', 'west', 'east', 'stadium', 'garden', 'lingnan', 'grant', 'north', 'avenue']
    : ['lawn', 'west', 'hall', 'north', 'avenue'];
  const pads = t.pads.map(([s, d, j], i) => ({
    id: ids[i],
    kind: j ? 'ramp' : 'green',
    seg: 'main',
    u: at(s),
    d: d * 0.72,
    width: 3.47 * 0.72,
    length: 5,
    height: j ? 0.425 : 0,
  }));
  if (index)
    pads.push({
      id: 'timber',
      kind: 'ramp',
      seg: 'lake',
      u: lip - 6,
      d: 0,
      width: 5,
      length: 12,
      height: 1.5,
    });
  const rowNames = index
    ? ['start', 'west', 'hall', 'sport', 'lake', 'return', 'grant', 'martin', 'north']
    : ['start', 'west', 'hall', 'martin', 'north'];
  const boxes = t.boxes.map((s, i) => ({
    id: rowNames[i],
    kind: 'row',
    seg: 'main',
    u: at(s),
    d: 0,
    width: 6.3,
    length: 0,
  }));
  return {
    ...t,
    sectors: t.sectors.map(([s, name]) => [at(s), name]),
    pads,
    boxes,
    splits: (index ? [365, 735, 1050, 1360, 1700, 2010] : [365, 610, 935]).map(at),
  };
}
