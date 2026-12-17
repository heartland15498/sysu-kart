import { chromium } from 'playwright-core';
import { readFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { clearanceScan } from './clearance.mjs';

await mkdir('artifacts', { recursive: true });
const production = await readFile('dist/中大飞车.html', 'utf8');
assert.ok(!production.includes('driveTest'), 'Test hook accidentally bundled');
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
  await p.screenshot({ path: 'artifacts/' + name + '.png' });
};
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
      drift: r?.player.charge,
      boost: r?.player.boost,
      d: r?.player.d,
    };
  });
const advance = (p, seconds, keys = { gas: true }) =>
  p.evaluate(([t, k]) => window.driveTest.advance(t, k), [seconds, keys]);

try {
  const release = await newGame({ viewport: { width: 1440, height: 810 } }, false);
  assert.equal(await release.evaluate(() => typeof window.driveTest), 'undefined');
  await snapshot(release, 'title');
  await release.click('#walkStart');
  await release.locator('#tourPanel').waitFor();
  assert.equal(await release.locator('#tourStops button').count(), 14);
  await release.click('#tourNames');
  assert.equal(await release.locator('#tourName').innerText(), '猜猜这里是哪里');
  await release.click('#tourIndex');
  await release.locator('#tourStops button').nth(3).click();
  await release.keyboard.press('h');
  assert.equal(await release.locator('#tourName').innerText(), '惺亭');
  await release.mouse.move(614, 343);
  await release.mouse.down();
  await release.mouse.move(731, 382, { steps: 6 });
  await release.mouse.up();
  await release.mouse.wheel(0, -140);
  await release.click('#tourReset');
  await release.click('#tourPlay');
  await release.waitForFunction(() => document.getElementById('tourName').innerText === '中山先生像');
  await release.click('#tourPlay');
  await release.keyboard.press('Escape');
  await release.locator('#start').waitFor();
  console.log('✓ Campus tour, manual view, blind labels, autoplay and return');
  await release.click('#help');
  await release.click('#dialog .primary');
  await release.click('#settings');
  await release.click('[data-option="auto"]');
  await release.click('#dialog .primary');
  await release.click('#audio');
  await release.click('#audio');
  await release.click('#start');
  await release.waitForFunction(() => Number(document.getElementById('km').textContent) > 35);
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
    window.originalCampus = window.driveTest.environment.campus;
  });
  await p.keyboard.press('t');
  for (let j = 0; j < 14; j++) {
    if (j) await p.keyboard.press('ArrowRight');
    await p.waitForFunction(
      (j) => document.getElementById('tourCount').innerText.startsWith(String(j + 1).padStart(2, '0')),
      j
    );
    assert.ok(
      await p.evaluate(() => window.driveTest.state === 'tour' && !window.driveTest.environment.track.visible)
    );
    if ([0, 1, 2, 3, 5, 7, 10, 12, 13].includes(j)) await snapshot(p, 'tour-' + j);
  }
  await p.keyboard.press('ArrowRight');
  assert.equal(await p.locator('#tourName').innerText(), '校训草坪');
  await p.click('#tourBack');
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
  await p.click('#start');
  await p.keyboard.down('w');
  await advance(p, 5.2);
  await p.waitForTimeout(130);
  assert.ok((await inspect(p)).v > 10);
  await p.keyboard.down('d');
  await p.keyboard.down('Space');
  await p.waitForFunction(() => window.driveTest.race.player.charge > 0);
  await p.keyboard.up('Space');
  await p.keyboard.up('d');
  await p.keyboard.press('c');
  const cameraHeight = await p.evaluate(() => {
    window.driveTest.preview(9.1 * window.driveTest.environment.course.raceScale);
    return window.driveTest.environment.camera.position.y;
  });
  assert.ok(cameraHeight < 3.68, 'High camera must clear the finish lights');
  await p.keyboard.press('c');
  const sideOffset = await p.evaluate(() => {
    window.driveTest.preview(84, -4.15);
    const { course, camera } = window.driveTest.environment;
    const v = course.sample(84 - 3.5 * course.raceScale);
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
    window.driveTest.race.player.item = 'shield';
  });
  await p.keyboard.press('e');
  assert.ok(await p.evaluate(() => window.driveTest.race.player.shield > 0));
  await p.click('#pause');
  await p.locator('#dialog .action').nth(2).click();
  assert.equal((await inspect(p)).elapsed, 0);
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
  await p.click('#next');
  await p.locator('#drivers button').nth(2).click();
  await p.click('#start');
  await advance(p, 3.5);
  await p.keyboard.press('c');
  await p.evaluate(() => window.driveTest.preview(1100));
  await snapshot(p, 'lake');
  await advance(p, 230);
  await p.waitForFunction(() => window.driveTest.state === 'finished');
  assert.equal((await inspect(p)).laps.length, 2);
  await p.locator('#dialog .secondary').click();
  await p.click('#time');
  await p.click('#start');
  await advance(p, 160);
  await p.waitForFunction(() => window.driveTest.state === 'finished');
  assert.equal((await inspect(p)).laps.length, 1);
  assert.ok(await p.evaluate(() => window.driveTest.race.replay.length > 600));
  await p.click('#dialog .primary');
  await advance(p, 5);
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
  await phone.locator('#walkStart').tap();
  await phone.locator('#tourNames').tap();
  await phone.locator('#tourNext').tap();
  assert.equal(await phone.locator('#tourCount').innerText(), '02 / 14');
  await phone.locator('#tourIndex').tap();
  await phone.locator('#tourStops button').nth(12).tap();
  await phone.locator('#tourNames').tap();
  assert.equal(await phone.locator('#tourName').innerText(), '园东湖');
  await snapshot(phone, 'phone-tour');
  await phone.locator('#tourBack').tap();
  assert.equal((await inspect(phone)).state, 'home');
  await phone.locator('#drivers button').nth(2).tap();
  await phone.locator('#start').tap();
  await advance(phone, 4.1);
  await phone.waitForFunction(() => window.driveTest.race.player.speed > 10);
  const d0 = (await inspect(phone)).d;
  const cdp = await phone.context().newCDPSession(phone);
  const points = [];
  for (const key of ['right', 'drift']) {
    const rect = await phone.locator('[data-input="' + key + '"]').boundingBox();
    assert.ok(rect && rect.width > 36);
    points.push({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, id: points.length + 1 });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points });
  }
  await phone.waitForFunction(() => window.driveTest.race.player.charge > 0.012);
  await phone.waitForTimeout(190);
  assert.ok((await inspect(phone)).d > d0);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await phone.waitForFunction(() => window.driveTest.race.player.charge === 0);
  await snapshot(phone, 'phone-drive');
  await phone.setViewportSize({ width: 844, height: 390 });
  await snapshot(phone, 'landscape');
  await phone.locator('#pause').tap();
  assert.equal((await inspect(phone)).state, 'paused');
  await phone.close();
  console.log('✓ Touch controls, multitouch drift, portrait and landscape');
  assert.deepEqual(remote, []);
  assert.deepEqual(errors, []);
  console.log('✓ No remote requests or browser errors');
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
