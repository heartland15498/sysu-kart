import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import data from '../data/south.json' with { type: 'json' };
import { mapPlaces, sites, campusPaths, inPlot, sportPlots, courtyards } from '../src/campus-plan.js';
import { makeCourse } from '../src/course.js';
import { pathTest } from '../src/art/planting.js';

const atlas = '.atlas canvas';
const locator = '.atlas select';
const aria = (p) => p.locator(atlas).getAttribute('aria-label');

export async function checkPlanting(page) {
  const { groups, roots } = await page.evaluate(() => {
    const root = window.driveTest.environment.campus;
    const groups = [];
    root.traverse((obj) => {
      if (obj.name) groups.push([obj.name, obj.position.x, obj.position.z]);
    });
    return { groups, roots: root.userData.treeBases };
  });
  for (const name of [
    '十友堂',
    '化学南楼',
    '黑石屋',
    '陈寅恪故居',
    '广寒宫',
    '英东体育馆',
    '体育馆',
    '北门牌坊',
    '岭南喷泉',
    '岭南堂',
    '图书馆',
    '马丁堂',
    '格兰堂',
    '博物馆',
  ]) {
    assert.deepEqual(
      groups.filter(([label]) => label === name),
      [[name, ...sites[name].slice(0, 2)]],
      name
    );
  }
  assert.equal(groups.filter(([n]) => n === '泳池').length, 3);
  const paved = pathTest(campusPaths(data));
  function inside(p, x, z) {
    let odd = false;
    for (let j = 1; j < p.length; j++) {
      const [u, v] = p[j - 1],
        [a, b] = p[j];
      if (v > z !== b > z && x < u + ((a - u) * (z - v)) / (b - v)) odd = !odd;
    }
    return odd;
  }
  const positions = [...data.water, ...data.buildings].map((p) => {
    const xs = p.map((q) => q[0]),
      zs = p.map((q) => q[1]);
    return [p, Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  });
  assert.ok(roots.length > 600);
  let courtyard = 0;
  for (const [x, z] of roots) {
    assert.ok(!paved(x, z) && !sportPlots.some((p) => inPlot(x, z, p)), '树干进入铺装 ' + [x, z]);
    for (const [p, west, east, north, south] of positions) {
      if (x < west || x > east || z < north || z > south || !inside(p, x, z)) continue;
      if (p === data.buildings[sites.图书馆[2]] && inPlot(x, z, courtyards[sites.图书馆[2]])) {
        courtyard++;
        continue;
      }
      assert.fail('树干进入楼体或水面 ' + [x, z]);
    }
  }
  assert.ok(courtyard > 0);
  console.log('✓ Actual landmark positions, courtyard and clear tree bases', roots.length);
}

export async function checkHomeAtlas(p, snapshot, touch = false) {
  if (touch) await p.locator('#openAtlas').tap();
  else await p.click('#openAtlas');
  await p.locator(atlas).waitFor();
  const count = await p.locator(locator + ' option').count();
  assert.equal(count, Object.keys(mapPlaces).length + 1);
  assert.match(await aria(p), /怀士堂短环/);
  if (!touch) await snapshot(p, 'atlas');
  for (const [name, number] of [
    ['十友堂', 537],
    ['黑石屋', 306],
    ['广寒宫', 210],
  ]) {
    await p.selectOption(locator, name);
    assert.ok((await aria(p)).includes(name + ' · ' + number + ' 栋'));
  }
  await p.getByRole('button', { name: '北门', exact: true }).click();
  assert.match(await aria(p), /园北湖/);
  await p.getByRole('button', { name: '东区', exact: true }).click();
  assert.match(await aria(p), /园东湖/);
  await p.getByRole('button', { name: '全校', exact: true }).click();
  assert.ok(await p.locator('.atlasRegions button[aria-pressed=true]').count());
  await p.getByRole('button', { name: '放大地图' }).click();
  assert.equal(await p.locator('.atlasRegions button[aria-pressed=true]').count(), 0);
  const bounds = await p
    .locator('#dialog')
    .evaluate((d) => [d.scrollHeight - d.clientHeight, d.scrollWidth - d.clientWidth]);
  assert.ok(
    bounds.every((n) => n <= 1),
    bounds.join()
  );
  if (touch) {
    await p.getByRole('button', { name: '赛道', exact: true }).tap();
    await snapshot(p, 'atlas-phone');
    const cdp = await p.context().newCDPSession(p);
    const box = await p.locator(atlas).boundingBox();
    const pinch = (offset) =>
      [-1, 1].map((k, id) => ({
        id: id + 1,
        x: box.x + box.width / 2 + k * offset,
        y: box.y + box.height / 2,
      }));
    const metres = async () => parseInt(await p.locator('.atlasRuler').innerText(), 10);
    const initial = await metres();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pinch(28) });
    for (const offset of [48, 82, 108])
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pinch(offset) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
    assert.ok((await metres()) < initial, '双指放大后比例尺应缩短');
    await p.setViewportSize({ width: 844, height: 390 });
    await p.getByRole('button', { name: '东区', exact: true }).tap();
    assert.match(await aria(p), /广寒宫/);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.locator('#dialog .primary').tap();
  } else {
    const box = await p.locator(atlas).boundingBox();
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    const before = await aria(p);
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x + box.width / 3, y - box.height / 3, { steps: 4 });
    await p.mouse.up();
    assert.notEqual(await aria(p), before, '拖动后应更新可见地标');
    await p.locator(atlas).focus();
    await p.keyboard.press('Home');
    assert.equal(await p.locator('.atlasRegions button[aria-pressed=true]').innerText(), '赛道');
    await p.keyboard.press('Escape');
  }
  assert.ok(await p.locator('#overlay').isHidden());
  assert.ok(await p.locator('#start').isVisible());
}

export async function checkPausedAtlas(p, snapshot) {
  const getState = () =>
    p.evaluate(() => {
      const r = driveTest.race;
      return [r.tick, r.elapsed, r.player.x, r.player.z, r.player.seg, r.practice];
    });
  const initial = await getState();
  await p.click('#pausedAtlas');
  assert.match(await aria(p), /园东湖长环/);
  assert.ok((await p.locator('.atlasKey').innerText()).includes('当前位置'));
  await snapshot(p, 'atlas-paused');
  await p.selectOption(locator, '岭南堂');
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(() => driveTest.state), 'paused');
  assert.deepEqual(await getState(), initial);
}

export async function checkGuide(browser) {
  const page = await browser.newPage({ offline: true, viewport: { width: 1366, height: 850 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  try {
    assert.equal(await readFile('docs/circuits.html', 'utf8'), await readFile('dist/circuits.html', 'utf8'));
    await page.goto(pathToFileURL('docs/circuits.html').href);
    await page.click('#long');
    const east = makeCourse(data, 1);
    assert.equal(await page.locator('#long .length').innerText(), (east.length / 1000).toFixed(2) + ' km');
    await page.click('#play');
    await page.waitForFunction(() => document.querySelector('#range').valueAsNumber > 5);
    await page.click('#play');
    await page.selectOption(locator, '广寒宫');
    assert.match(await aria(page), /广寒宫 · 210 栋/);
    await page.locator('#stages button').filter({ hasText: '格兰堂' }).click();
    assert.equal(await page.locator('#range').inputValue(), String(Math.round(east.station(1702))));
    assert.match(await page.locator('#tip').innerText(), /钟楼/);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('#short');
    assert.equal(await page.locator('#range').inputValue(), '0');
    for (const name of Object.keys(mapPlaces)) {
      await page.selectOption(locator, name);
      assert.ok((await aria(page)).includes(name), name + ' 定位失败');
    }
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#save')]);
    const doc = JSON.parse(await readFile(await download.path(), 'utf8'));
    for (const [index, layout] of doc.courses.entries()) {
      const course = makeCourse(data, index);
      assert.deepEqual(layout.survey, data.courses[index]);
      assert.deepEqual(layout.centerline, course.shape);
      assert.equal(layout.lengthM, course.length);
      assert.deepEqual(layout.splits, course.splits);
      assert.deepEqual(layout.pads, course.pads);
      assert.deepEqual(layout.boxes, course.boxes);
      assert.deepEqual(makeCourse(doc, index).shape, course.shape);
    }
    assert.deepEqual(doc.branches, data.branches);
    assert.deepEqual(doc.campusPaths, campusPaths(data));
    assert.equal(doc.campusSites.十友堂.number, 537);
    assert.equal(doc.campusSites.广寒宫.building, 290);
    assert.equal(doc.context.campus.way, data.campusWay);
    assert.deepEqual(errors, []);
    console.log('✓ Offline campus map, preview, labels and exported JSON');
  } finally {
    await page.close();
  }
}
