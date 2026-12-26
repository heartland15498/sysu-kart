import { checkGuidance } from './guidance.mjs';
import { chromium } from 'playwright-core';
import { readFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { clearanceScan } from './clearance.mjs';
import { checkGuide, checkHomeAtlas, checkPausedAtlas, checkPlanting } from './atlas.mjs';

await mkdir('artifacts/steering-forks', { recursive: true });
const production = await readFile('dist/中大飞车.html', 'utf8');
assert.ok(!production.includes('driveTest'), 'Test hook accidentally bundled');
assert.equal(production.split('vectorSource').length - 1, 1, '地图底图只应内嵌一次');
assert.equal(production, await readFile('dist/index.html', 'utf8'));
assert.equal(production, await readFile('中大飞车.html', 'utf8'));
assert.ok(production.includes('three.js authors'));

async function launch() {
  const channels = process.env.BROWSER ? [process.env.BROWSER] : ['msedge', 'chrome', 'chromium'];
  let last;
  for (const channel of channels) {
    try {
      return await chromium.launch({ headless: true, channel, args: ['--disable-extensions'] });
    } catch (err) {
      last = err;
    }
  }
  throw last;
}
const browser = await launch();
const errors = [],
  remote = [];
async function newGame(options, qa = true) {
  const p = await browser.newPage({ offline: true, ...options });
  p.setDefaultTimeout(20000);
  p.on('pageerror', (err) => errors.push(err.stack));
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) remote.push(r.url());
  });
  p.on('console', (msg) => {
    if (msg.type() === 'error' || msg.text().includes('GL_INVALID')) errors.push(msg.text());
  });
  await p.goto(pathToFileURL(qa ? 'artifacts/qa.html' : 'dist/中大飞车.html').href);
  await p.locator('#start').waitFor();
  return p;
}
const snapshot = async (p, name) => {
  await p.waitForTimeout(220);
  await p.screenshot({ path: 'artifacts/steering-forks/' + name + '.png' });
};
async function profile(page, label) {
  const result = await page.evaluate(async () => {
    const dt = [];
    let previous = await new Promise(requestAnimationFrame);
    for (let i = 0; i < 45; i++) {
      const next = await new Promise(requestAnimationFrame);
      dt.push(next - previous);
      previous = next;
    }
    dt.sort((a, b) => a - b);
    return {
      p50: dt[22],
      p95: dt[42],
      heap: performance.memory?.usedJSHeapSize,
      ...driveTest.stats(),
      state: driveTest.sample(),
    };
  });
  console.log('performance', label, JSON.stringify(result));
}
const inspect = (p) =>
  p.evaluate(() => {
    const { race: r, state, selected } = window.driveTest;
    return {
      state,
      selected,
      rank: r?.player.rank,
      v: r?.player.speed,
      laps: r?.player.laps,
      elapsed: r?.elapsed,
      drift: r?.player.drift.base,
      boost: r?.player.energy.left,
      d: r?.player.d,
    };
  });
const advance = (p, seconds, keys = { gas: true }) =>
  p.evaluate(([t, k]) => window.driveTest.advance(t, k), [seconds, keys]);

try {
  console.log(browser.version());
  await checkGuide(browser);
  const release = await newGame({ viewport: { width: 1440, height: 810 } }, false);
  assert.equal(await release.evaluate(() => typeof window.driveTest), 'undefined');
  await snapshot(release, 'title');
  await checkHomeAtlas(release, snapshot);
  assert.deepEqual(await release.locator('#home nav button').evaluateAll((list) => list.map((b) => b.id)), [
    'audio',
    'settings',
    'fullscreen',
    'help',
  ]);
  await release.keyboard.press('t');
  assert.ok(await release.locator('#start').isVisible());
  await release.click('#help');
  await release.click('#dialog .primary');
  await release.click('#time');
  await release.evaluate(() => {
    localStorage.setItem(
      'sysu-kart.v2.time.south-4.hall.standard.0',
      JSON.stringify({
        time: 42,
        assist: 'standard',
        track: 'hall',
        driver: 0,
        splitVersion: 1,
        splits: [10, 10, 10, 12],
        bestSplits: [9, 9, 9, 11],
        runId: 'former',
        replayId: 'former',
      })
    );
    localStorage.setItem(
      'sysu-kart.v2.time.south-3.hall.standard.0',
      JSON.stringify({
        time: 48,
        assist: 'standard',
        track: 'hall',
        driver: 0,
        splitVersion: 1,
        splits: [12, 12, 12, 12],
        bestSplits: [11, 11, 11, 11],
      })
    );
  });
  await release.click('#settings');
  await release.getByText('查看旧版纪录', { exact: true }).click();
  assert.match(await release.locator('#dialog').innerText(), /原路线.*阿橘.*标准.*00:42.000/);
  assert.match(await release.locator('#dialog').innerText(), /v0.3.0.*阿橘.*标准.*00:48.000/);
  assert.match(await release.locator('#dialog').innerText(), /最快单段.*00:11.000/);
  await snapshot(release, 'history');
  await release.getByText('返回', { exact: true }).click();
  await release.click('#dialog .primary');
  await release.click('#cup');
  await release.click('#settings');
  await release.click('[data-option="auto"]');
  await release.click('#dialog .primary');
  await release.click('#audio');
  await release.click('#audio');
  await release.click('#start');
  try {
    await release.waitForFunction(() => Number(document.getElementById('km').textContent) > 35);
  } catch (error) {
    console.error('Start state', await release.locator('body').innerText());
    await snapshot(release, 'start-diagnostic');
    throw error;
  }
  await snapshot(release, 'start');
  await release.keyboard.press('Escape');
  const stopped = await release.locator('#duration').innerText();
  await release.waitForTimeout(150);
  assert.equal(await release.locator('#duration').innerText(), stopped);
  await release.keyboard.press('Escape');
  await release.waitForFunction((t) => document.getElementById('duration').textContent !== t, stopped);
  await release.close();
  console.log('✓ Offline release, sound switch, keyboard pause and resume');

  const p = await newGame({ viewport: { width: 1280, height: 720 } });
  await p.evaluate(() => {
    window.driveTest.manual();
    window.originalCampus = window.driveTest.environment.campus;
  });
  await checkPlanting(p);
  await p.keyboard.press('t');
  assert.equal((await inspect(p)).state, 'home');
  for (let i = 0; i < 2; i++) {
    if (i) await p.click('#next');
    assert.ok(await p.evaluate(() => window.originalCampus === window.driveTest.environment.campus));
    const collisions = await p.evaluate(clearanceScan);
    assert.deepEqual(collisions, [], 'Model intrusions ' + JSON.stringify(collisions.slice(0, 6)));
    console.log('✓ Campus geometry clear at six sampled heights, course', i + 1);
  }
  await p.click('#previous');
  await p.locator('#drivers button').nth(1).click();
  assert.deepEqual((await inspect(p)).selected, [0, 1, 'cup']);
  assert.equal(await p.evaluate(() => driveTest.reads), 0);
  await p.click('#settings');
  for (let i = 0; i < 2; i++) await p.click('[data-option="assist"]');
  await p.click('#dialog .primary');
  await p.click('#start');
  await profile(p, 'six');
  const gridSize = await p.evaluate(() => {
    const { racers, course } = driveTest.environment;
    // Inspect the rendered silhouette as well as the scalar. A wider bumper
    // or hub would invalidate the side-by-side spacing even at the same scale.
    const { root, suspension } = racers[0];
    const inverse = root.matrixWorld.clone().invert(),
      point = root.position.clone();
    let left = Infinity,
      right = -Infinity;
    suspension.traverseVisible((node) => {
      if (!node.isMesh) return;
      const positions = node.geometry.attributes.position;
      for (let i = 0; i < positions.count; i++) {
        point.fromBufferAttribute(positions, i).applyMatrix4(node.matrixWorld).applyMatrix4(inverse);
        if (point.y > 1.22) continue;
        left = Math.min(left, point.x);
        right = Math.max(right, point.x);
      }
    });
    const body = (right - left) * root.scale.x;
    const { player, grid } = driveTest.race;
    const other = grid.find((q) => q !== player && Math.abs(q.s - player.s) < 0.01);
    return {
      cars: racers.map(({ root }) => root.scale.toArray()),
      width: 2 * course.surface('main', 0).half,
      cameraScale: course.raceScale,
      body,
      space: Math.hypot(player.x - other.x, player.z - other.z) - body,
    };
  });
  assert.deepEqual(gridSize.cars, Array(6).fill([0.28, 0.28, 0.28]));
  assert.equal(gridSize.width, 7.2);
  assert.equal(gridSize.cameraScale, 0.72);
  assert.ok(gridSize.body > 0.59 && gridSize.body <= 0.6 && gridSize.space > 1.63, JSON.stringify(gridSize));
  await p.keyboard.down('w');
  await p.evaluate(() => driveTest.pump(624));
  assert.ok((await inspect(p)).v > 10);
  await p.evaluate(() => driveTest.preview(driveTest.environment.course.station(303), 0, 'main', 31));
  await p.keyboard.down('a');
  await p.keyboard.down('Space');
  await p.evaluate(() => driveTest.pump(56));
  assert.ok((await inspect(p)).drift >= 0.48);
  await p.keyboard.up('a');
  await p.evaluate(() => driveTest.pump(26));
  assert.equal(await p.evaluate(() => driveTest.race.player.drift.dir), -1);
  await p.keyboard.down('d');
  await p.evaluate(() => driveTest.pump(6));
  assert.ok((await inspect(p)).drift >= 0.48);
  await p.keyboard.up('Space');
  await p.keyboard.up('d');
  await p.evaluate(() => driveTest.pump(1));
  assert.ok((await inspect(p)).boost > 0);
  await snapshot(p, 'west');
  await profile(p, 'drift');
  await p.keyboard.press('c');
  const cameraHeight = await p.evaluate(() => {
    window.driveTest.preview(9.1 * window.driveTest.environment.course.raceScale);
    return window.driveTest.environment.camera.position.y;
  });
  assert.ok(cameraHeight < 3.68, 'High camera must clear the finish lights');
  await p.keyboard.press('c');
  const sideOffset = await p.evaluate(() => {
    const pos = driveTest.environment.course.station(84);
    window.driveTest.preview(pos, -2.8);
    const { course, camera } = window.driveTest.environment;
    const v = course.sample(pos - 3.5 * course.raceScale);
    return Math.hypot(camera.position.x - v.x, camera.position.z - v.z);
  });
  assert.ok(sideOffset < 3.08, 'Low camera must remain between the barriers');
  await p.keyboard.press('c');
  await p.keyboard.up('w');
  await p.click('#pause');
  const before = await inspect(p);
  await p.waitForTimeout(250);
  assert.equal(before.elapsed, (await inspect(p)).elapsed);
  await p.locator('#dialog .action').nth(1).click();
  await p.click('[data-option="detailed"]');
  await p.click('#dialog .primary');
  assert.equal((await inspect(p)).state, 'paused');
  await p.click('#dialog .primary');
  await p.evaluate(() => {
    driveTest.race.player.slots = [
      { kind: 'shield', count: 1, id: '1' },
      { kind: 'fish', count: 3, id: '2' },
    ];
    driveTest.race.player.cool = 0;
  });
  await p.keyboard.press('e');
  await p.evaluate(() => driveTest.pump(1));
  assert.ok(await p.evaluate(() => window.driveTest.race.player.shield > 0));
  await p.click('#pause');
  await p.locator('#dialog .action').nth(2).click();
  assert.equal((await inspect(p)).elapsed, 0);
  const first = await p.evaluate(() => {
    driveTest.advance(2.1, {});
    driveTest.advance(1.8, { gas: true });
    return driveTest.sample();
  });
  await profile(p, 'boost');
  await p.click('#pause');
  await p.locator('#dialog .action').nth(1).click();
  await p.click('[data-option="detailed"]');
  await p.click('#dialog .primary');
  await p.locator('#dialog .action').nth(2).click();
  const second = await p.evaluate(() => {
    driveTest.advance(2.1, {});
    driveTest.advance(1.8, { gas: true });
    return driveTest.sample();
  });
  assert.deepEqual(second, first);
  console.log('✓ Equal input, exact step state at two quality settings');
  await advance(p, 210);
  await p.waitForFunction(() => window.driveTest.state === 'finished');
  assert.equal((await inspect(p)).laps.length, 3);
  assert.match(await p.locator('#dialog').innerText(), /个人最佳/);
  await p.locator('#dialog .secondary').click();
  const record = await p.locator('#record').innerText();
  await p.reload();
  await p.locator('#start').waitFor();
  assert.match(record, /个人最佳/);
  assert.equal(await p.locator('#record').innerText(), record);
  console.log('✓ Race controls, three laps, restart, items and local record', record);
  await p.evaluate(() => driveTest.manual());
  await p.click('#next');
  await p.locator('#drivers button').nth(2).click();
  await p.click('#start');
  await advance(p, 4);
  const jump = await p.evaluate(() => {
    const { course, racers, camera } = driveTest.environment,
      p = driveTest.race.player;
    driveTest.preview(course.lip - 12.1, 0, 'lake', 26);
    let shadow, under, tilt;
    for (let i = 0; i < 220 && p.landed < 0; i++) {
      driveTest.race.step({ gas: true });
      if (p.ramp && !tilt && p.u > course.lip - 5) {
        driveTest.render();
        tilt = racers[0].suspension.rotation.x;
      }
      if (p.air?.kind === 'lake' && p.y > 2.6 && !shadow) {
        driveTest.render();
        const { contact, root } = racers[0];
        shadow = { y: contact.getWorldPosition(root.position.clone()).y, opacity: contact.material.opacity };
      }
      if (p.air?.kind === 'lake' && p.y < 1 && p.u > course.lip + 37 && !under) {
        driveTest.render();
        under = {
          beam: driveTest.environment.track.getObjectByName('东湖桥边梁').visible,
          arm: Math.hypot(p.x - camera.position.x, p.z - camera.position.z),
        };
      }
    }
    return { shadow, under, tilt, landing: p.seg };
  });
  assert.ok(
    jump.tilt < -0.1 && jump.shadow.y > 0.04 && jump.shadow.y < 0.09 && jump.shadow.opacity < 0.3,
    JSON.stringify(jump)
  );
  assert.ok(jump.under && !jump.under.beam && jump.under.arm > 2.3, JSON.stringify(jump));
  assert.equal(jump.landing, 'lower');
  for (const [seg, u] of [
    ['main', 1040],
    ['bamboo', 62],
    ['lake', 20],
    ['lake', 69],
    ['lower', 69],
    ['main', 1218],
    ['main', 1453],
  ]) {
    await p.evaluate(
      ([seg, u]) =>
        driveTest.preview(seg === 'main' ? driveTest.environment.course.station(u) : u, 0, seg, 30),
      [seg, u]
    );
    await snapshot(p, seg + u);
  }
  for (let camera = 0; camera < 3; camera++) {
    await p.keyboard.press('c');
    const frames = await p.evaluate(() => {
      const { course, camera } = driveTest.environment;
      const result = [];
      for (const [seg, u] of [
        ['main', 6],
        ['main', 366],
        ['A', 39],
        ['lake', 29],
        ['lake', 69],
        ['lower', 70],
        ['bamboo', 61],
        ['main', 1204],
        ['main', 1220],
        ['main', 1453],
      ]) {
        driveTest.preview(seg === 'main' ? course.station(u) : u, 0, seg, 32);
        result.push([seg, u, ...camera.position.toArray()]);
      }
      return result;
    });
    assert.ok(frames.every((f) => f.slice(2).every(Number.isFinite) && f[3] > 0.25));
    console.log('camera', camera, JSON.stringify(frames));
  }
  await p.click('#pause');
  await checkPausedAtlas(p, snapshot);
  await p.locator('#dialog .action').nth(2).click();
  await advance(p, 230);
  await p.waitForFunction(() => window.driveTest.state === 'finished');
  assert.equal((await inspect(p)).laps.length, 2);
  await p.locator('#dialog .secondary').click();
  await p.click('#time');
  await p.click('#start');
  await p.click('#pause');
  await p.locator('#dialog .action').nth(1).click();
  assert.ok(await p.locator('[data-option="assist"]').isDisabled());
  await p.click('#dialog .primary');
  await p.click('#dialog .primary');
  assert.equal(await p.locator('#item').isVisible(), false);
  await advance(p, 160);
  await p.waitForFunction(() => window.driveTest.state === 'finished');
  assert.equal((await inspect(p)).laps.length, 1);
  assert.ok(await p.evaluate(() => window.driveTest.race.replay.length > 600));
  await p.waitForFunction(() => document.querySelector('#saveState')?.textContent.includes('影子车已保存'));
  await p.click('#dialog .primary');
  await p.waitForFunction(() => !!driveTest.race.ghost);
  assert.equal(await p.evaluate(() => driveTest.reads), 1);
  await p.evaluate(() => {
    driveTest.advance(3.7, {});
    driveTest.advance(1.3, { gas: true });
  });
  await snapshot(p, 'ghost');
  await profile(p, 'time-ghost');
  assert.deepEqual(
    await p.evaluate(() => driveTest.environment.ghost.root.scale.toArray()),
    [0.28, 0.28, 0.28]
  );
  await p.click('#pause');
  await p.locator('#dialog .action').nth(3).click();
  await p.click('#setup');
  while (!/关闭/.test(await p.locator('[data-option=ghost]').innerText()))
    await p.click('[data-option=ghost]');
  await p.click('#dialog .primary');
  await p.click('#start');
  await advance(p, 5);
  assert.equal(await p.evaluate(() => driveTest.reads), 1);
  assert.ok(await p.evaluate(() => !driveTest.race.ghost));
  assert.equal((await inspect(p)).state, 'racing');
  await p.close();
  console.log('✓ Long course, time trial and ghost rematch');

  const phone = await newGame({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
  });
  await snapshot(phone, 'phone');
  await checkHomeAtlas(phone, snapshot, true);
  assert.equal(await phone.locator('#home nav button').count(), 4);
  assert.equal((await inspect(phone)).state, 'home');
  await phone.locator('#drivers button').nth(2).tap();
  await phone.evaluate(() => driveTest.manual());
  await phone.locator('#start').tap();
  await advance(phone, 3);
  await phone.evaluate(() => driveTest.preview(driveTest.environment.course.station(300), 0, 'main', 31));
  const cdp = await phone.context().newCDPSession(phone);
  async function point(key, id) {
    const b = await phone.locator('[data-input="' + key + '"]').boundingBox();
    assert.ok(b && b.width > 36);
    return { id, x: b.x + b.width / 2, y: b.y + b.height / 2 };
  }
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const left = await point('left', 1),
    right = await point('right', 1),
    drift = await point('drift', 2);
  await touch('touchStart', left, drift);
  await phone.evaluate(() => driveTest.pump(58));
  assert.ok((await inspect(phone)).drift >= 0.48);
  await touch('touchMove', { ...left, y: left.y - 115 }, drift);
  await phone.waitForFunction(() => !document.querySelector('[data-input=left]').classList.contains('held'));
  await phone.evaluate(() => driveTest.pump(26));
  assert.equal(await phone.evaluate(() => driveTest.race.player.rawSteer), 0);
  assert.equal((await inspect(phone)).boost, 0);
  await touch('touchMove', right, drift);
  await phone.locator('[data-input=right].held').waitFor({ timeout: 2000 });
  await phone.evaluate(() => driveTest.pump(6));
  assert.equal(await phone.evaluate(() => driveTest.race.player.rawSteer), 1);
  await touch('touchCancel');
  await phone.evaluate(() => driveTest.pump(19));
  assert.equal((await inspect(phone)).drift, 0);
  assert.equal((await inspect(phone)).boost, 0);
  await phone.evaluate(() => {
    driveTest.race.player.slots = [
      { kind: 'shield', count: 1, id: 's' },
      { kind: 'fish', count: 3, id: 'f' },
    ];
    driveTest.render();
  });
  await phone.locator('#item').tap();
  await phone.evaluate(() => driveTest.pump(30));
  assert.ok(await phone.evaluate(() => driveTest.race.player.shield > driveTest.race.tick));
  await touch('touchStart', await point('discard', 4));
  await phone.evaluate(() => driveTest.pump(78));
  await touch('touchEnd');
  assert.equal(await phone.evaluate(() => driveTest.race.player.slots.length), 0);
  await touch('touchStart', await point('reset', 5));
  await phone.evaluate(() => driveTest.pump(72));
  await touch('touchEnd');
  assert.equal((await inspect(phone)).v, 0);
  await phone.evaluate(() => {
    driveTest.preview(driveTest.environment.course.station(300), 0, 'main', 31);
    driveTest.pump(2);
  });
  await touch('touchStart', left, drift);
  await phone.evaluate(() => driveTest.pump(54));
  await touch('touchEnd');
  await phone.evaluate(() => driveTest.pump(1));
  assert.ok((await inspect(phone)).boost > 0);
  await snapshot(phone, 'phone-drive');
  await phone.setViewportSize({ width: 844, height: 390 });
  await snapshot(phone, 'landscape');
  await phone.locator('#pause').tap();
  assert.equal((await inspect(phone)).state, 'paused');
  await phone.close();
  console.log('✓ Touch controls, multitouch drift, portrait and landscape');
  await checkGuidance(newGame, snapshot);
  assert.deepEqual(remote, []);
  assert.deepEqual(errors, []);
  console.log('✓ No remote requests or browser errors');
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
