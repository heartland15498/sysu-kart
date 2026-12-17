// All distances are in metres. Campus data has its own, independent licence.
export const tracks = [
  {
    key: 'hall',
    laps: 3,
    label: '01',
    title: '怀士堂短环',
    sectors: ['惺亭', '林荫小径', '草坪西弯', '怀士堂', '逸仙路', '马丁堂', '北草坪'],
    pads: [
      [90, 1.7],
      [354, -1.7],
      [565, 1.7],
      [860, -1.7, true],
      [1115, 0],
    ],
    boxes: [52, 274, 533, 780, 1148],
  },
  {
    key: 'lake',
    laps: 2,
    label: '02',
    title: '园东湖长环',
    sectors: ['惺亭', '林荫小径', '草坪西弯', '怀士堂', '康乐路', '园东湖', '岭南路', '马丁堂', '北草坪'],
    pads: [
      [90, 1.7],
      [354, -1.7],
      [658, 1.6],
      [897, -1.7, true],
      [1156, 1.6],
      [1455, -1.7, true],
      [1636, 1.7],
      [1912, 0],
      [2211, -1.5],
    ],
    boxes: [52, 274, 539, 828, 1050, 1324, 1588, 1834, 2152],
  },
];

export const drivers = [
  {
    id: 'ginger',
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
  { id: 'silver', name: '灰仔', fur: 0x8492a8, stripe: 0x484e63, bib: 0xfff9e9, paint: 0xf59a15, scarf: 0x26378e },
  { id: 'mocha', name: '可可', fur: 0xc37a45, stripe: 0x713b2a, bib: 0xffeac8, paint: 0xb447a5, scarf: 0x8debfa },
  { id: 'pear', name: '雪梨', fur: 0xffead8, stripe: 0x74695f, bib: 0xfffdf2, paint: 0x3188dd, scarf: 0xf5385b },
];

export const items = {
  sprint: { title: '柠檬汽水', icon: 'bolt', hint: '立即加速' },
  bell: { title: '下课铃', icon: 'bell', hint: '震开附近对手' },
  plane: { title: '纸飞机', icon: 'plane', hint: '追击前车' },
  shield: { title: '木棉花盾', icon: 'flower', hint: '抵挡一次攻击' },
};
export const stepTime = 1 / 120;
export const catCount = 3;
