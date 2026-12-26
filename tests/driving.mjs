// Real-clock, isolated production play. Read the visible radar arrow and HUD only.
// Match the arrow to the survey to choose key holds. No game state or time injection.
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { writeFileSync, mkdirSync } from 'node:fs';
import { courses } from './setup.mjs';
import { angle } from '../src/course.js';
import assert from 'node:assert/strict';
const dir = 'artifacts/steering-forks/';
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER || 'msedge' });
async function drive(label) {
  const idx = +label.includes('long'),
    cup = label.includes('cup'),
    old = label.includes('before'),
    late = label.includes('late'),
    touch = label.includes('touch');
  const c = courses[idx],
    p = await browser.newPage({
      offline: true,
      viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
      hasTouch: touch,
      isMobile: touch,
    });
  const goal = idx ? '园东路' : '主路';
  console.log(label, '阿橘 标准', touch ? '触屏主路' : '西弯松漂后主路', goal);
  const errors = [],
    log = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('request', (r) => {
    if (/^http/.test(r.url())) errors.push(r.url());
  });
  await p.goto(pathToFileURL(old ? dir + 'before.html' : '中大飞车.html').href);
  await p.waitForSelector('#start');
  if (idx) await p.click('#next');
  if (!cup) await p.click('#time');
  await p.locator('#drivers button').first().click();
  await p.click('#settings');
  for (const name of ['audio', ...(touch ? [] : ['detailed'])]) await p.click('[data-option=' + name + ']');
  assert.match(await p.locator('[data-option=assist]').innerText(), /标准/);
  await p.click('#dialog .primary');
  const [w, h] = await p.evaluate(() => {
    const radar = document.querySelector('#radar'),
      ctx = radar.getContext('2d'),
      rotate = ctx.rotate;
    let seq = 0;
    ctx.rotate = function (t) {
      const { e, f } = ctx.getTransform();
      window.arrow = {
        x: e,
        z: f,
        yaw: -t,
        seq: ++seq,
        km: +document.querySelector('#km').textContent,
        sector: document.querySelector('#sector').textContent,
        hint: document.querySelector('#route').textContent,
        clock: document.querySelector('#duration').textContent,
        meter: document.querySelector('#meterText').textContent,
      };
      return rotate.call(this, t);
    };
    return [radar.width, radar.height];
  });
  const points = c.shape.concat(
    Object.values(c.segments)
      .slice(1)
      .flatMap((f) =>
        Array.from({ length: 101 }, (_, i) => {
          const { x, z } = f.at((f.length * i) / 100, 0);
          return [x, z];
        })
      )
  );
  const ext = (i) => [Math.min(...points.map((a) => a[i])), Math.max(...points.map((a) => a[i]))];
  const [xmin, xmax] = ext(0),
    [zmin, zmax] = ext(1),
    scale = 0.82 * Math.min(w / (xmax - xmin), h / (zmax - zmin));
  await p.click('#start');
  const client = touch ? await p.context().newCDPSession(p) : null,
    buttons = {};
  if (touch)
    for (const [key, btn] of [
      ['a', 'left'],
      ['d', 'right'],
    ]) {
      const b = await p.locator('[data-input=' + btn + ']').boundingBox();
      buttons[key] = { id: 1, x: b.x + b.width / 2, y: b.y + b.height / 2 };
    }
  let active = '',
    drift = false;
  async function press(k, slide) {
    if (k !== active) {
      if (touch)
        await client.send('Input.dispatchTouchEvent', {
          type: k ? (active ? 'touchMove' : 'touchStart') : 'touchEnd',
          touchPoints: k ? [buttons[k]] : [],
        });
      else {
        if (active) await p.keyboard.up(active);
        if (k) await p.keyboard.down(k);
      }
      active = k;
    }
    if (drift !== slide) {
      await p.keyboard[slide ? 'down' : 'up']('Space');
      drift = slide;
    }
  }
  // A long frame during cold startup may legitimately pause the countdown.
  // Record it before resuming via the menu. Never resume a lap in progress.
  for (let attempt = 0; ; attempt++) {
    await p.waitForFunction(
      () => !document.querySelector('#overlay').hidden || document.querySelector('#count').textContent === '2'
    );
    if (await p.locator('#overlay').isHidden()) break;
    console.log('Opening grid interrupted', await p.locator('body').innerText());
    await p.screenshot({ path: dir + label + '-countdown.jpg' });
    assert.equal(attempt, 0);
    assert.equal(await p.locator('#count').textContent(), '3');
    await p.getByText('继续比赛', { exact: true }).click();
  }
  if (!touch) await p.keyboard.down('w');
  try {
    await p.waitForFunction(() => window.arrow?.km > 1, null, { timeout: 7000 });
  } catch (e) {
    console.log(await p.locator('body').innerText(), errors);
    await p.screenshot({ path: dir + label + '-failed.jpg' });
    throw e;
  }
  let last = 0,
    s = 0,
    axis = 0,
    prevTime = 0,
    west = null,
    done = false,
    stops = 0;
  const shots = new Set(),
    gate = idx ? c.segments.lake.start : c.segments.B.start;
  const start = Date.now();
  try {
    while (Date.now() - start < 170000) {
      const a = await p.evaluate(() => (document.querySelector('#overlay').hidden ? window.arrow : null));
      if (!a) {
        done = true;
        break;
      }
      if (a.seq === last) {
        await p.waitForTimeout(9);
        continue;
      }
      last = a.seq;
      const x = (a.x - w / 2) / scale + (xmax + xmin) / 2,
        z = (a.z - h / 2) / scale + (zmax + zmin) / 2;
      const now = Date.now() - start,
        dt = Math.min(25, (now - prevTime) * 0.12);
      prevTime = now;
      let best = Infinity,
        u = s;
      for (let i = s - 18; i <= s + 24; i += 0.25) {
        const q = c.sample(i),
          d = (x - q.x) ** 2 + (z - q.z) ** 2;
        if (d < best) {
          best = d;
          u = i;
        }
      }
      s = u;
      const q = c.sample(s),
        d = (z - q.z) * q.tx - (x - q.x) * q.tz;
      const lane =
        s > c.station(330) && s < c.station(380) ? -0.65 : s > gate - 110 && s < gate + 70 ? 1.25 : 0;
      const look = Math.min(15, Math.max(6, a.km * 0.11)),
        target = c.sample(s + look, lane);
      const sign = active === 'a' ? -1 : active === 'd' ? 1 : 0;
      axis =
        axis * sign < 0
          ? 0
          : sign
            ? sign * Math.min(1, Math.abs(axis) + dt / (old ? 16 : 26))
            : Math.sign(axis) * Math.max(0, Math.abs(axis) - dt / (old ? 10 : 8));
      const err = angle(a.yaw - Math.atan2(target.x - x, target.z - z)) - 0.115 * axis;
      let k = err > 0.028 ? 'd' : err < -0.028 ? 'a' : '',
        slide = false;
      if (s > c.station(55) && s < c.station(61)) k = s < c.station(58) ? 'd' : 'a';
      // Optional second pass at normal speed, starting the drift beneath sign A.
      if (late && s >= c.station(283) && s < c.station(304.5)) k = '';
      if (!touch && s >= c.station(late ? 304.5 : 296) && west == null) west = now;
      if (west != null && now - west < (late ? 1250 : 1280)) {
        slide = true;
        const elapsed = now - west;
        const hold = late ? 1050 : 990;
        const neutral = late ? 58 : 90;
        const counter = late ? 58 : 80;
        if (elapsed < hold) k = 'a';
        else if (elapsed < hold + neutral) k = '';
        else k = elapsed < hold + neutral + counter ? 'd' : '';
      }
      if (a.km < 4 && s > 10) stops++;
      else stops = 0;
      if (stops > 45) k = d > 0 ? 'a' : 'd';
      await press(k, slide);
      log.push({ ...a, s, d, now, k, slide, err });
      for (const pos of [...[279, 343, 371].map(c.station), gate - 83, gate - 17, gate + 8]) {
        if (!shots.has(pos) && s >= pos) {
          shots.add(pos);
          await p.screenshot({ path: dir + label + pos + '.jpg', quality: 87 });
        }
      }
      if ((cup || touch) && s > gate + 18) break;
    }
    if (done) console.log(await p.locator('#dialog').innerText());
    await p.screenshot({ path: dir + label + '-end.jpg' });
    if (!cup && !touch) {
      assert.equal(await p.locator('#dialogTitle').innerText(), '计时完成');
      assert.match(await p.locator('#dialog').innerText(), /刷新个人最佳/);
    } else assert.ok(s > gate);
    assert.deepEqual(errors, []);
  } finally {
    const summary = {
      s,
      done,
      n: log.length,
      elapsed: log.at(-1)?.clock,
      changes: log.filter((a, i) => a.k && a.k !== log[i - 1]?.k).length,
      speedDrops: log.filter((a, i) => a.km < log[i - 1]?.km - 5).length,
      branches: [...new Set(log.map((a) => a.sector))],
      errors,
    };
    console.log(label, summary);
    writeFileSync(dir + label + '.json', JSON.stringify({ summary, log }));
    await p.close();
  }
}
try {
  const labels = process.argv.slice(2);
  for (const label of labels.length ? labels : ['short', 'long', 'cup', 'touch']) await drive(label);
} finally {
  await browser.close();
}
