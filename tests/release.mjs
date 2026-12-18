import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

await mkdir('artifacts/steering-forks', { recursive: true });
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--disable-extensions'],
});
console.log('Browser', browser.version());
async function play(http) {
  const title = http ? 'web' : 'offline';
  const page = await browser.newPage({ viewport: { width: 1120, height: 680 }, offline: !http });
  const errors = [],
    requests = [];
  const url = http ? 'http://127.0.0.1:4173/' : pathToFileURL('中大飞车.html').href;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => requests.push(r.url()));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text());
  });
  try {
    await page.goto(url);
    await page.locator('#start').waitFor();
    console.log(title, 'cold ms', await page.evaluate(() => performance.now()), 'requests', requests);
    assert.equal(await page.evaluate(() => typeof window.driveTest), 'undefined');
    await page
      .locator('#drivers button')
      .nth(http ? 1 : 2)
      .click();
    await page.click('#time');
    await page.click('#settings');
    for (const option of ['auto', 'assist', 'assist', 'detailed', 'audio'])
      await page.click('[data-option="' + option + '"]');
    assert.match(await page.locator('[data-option=assist]').innerText(), /休闲/);
    await page.click('#dialog .primary');
    await page.click('#start');
    await page.waitForFunction(() => +document.querySelector('#km').innerText > 10);
    await page.keyboard.press('Escape');
    const frozen = await page.locator('#duration').innerText();
    await page.waitForTimeout(220);
    assert.equal(await page.locator('#duration').innerText(), frozen);
    await page.getByText('重新开始', { exact: true }).click();
    await page.waitForFunction(() => document.querySelector('#count').textContent === '3');
    await page.evaluate(() => {
      let last;
      window.intervals = [];
      function record(t) {
        if (last) window.intervals.push(t - last);
        last = t;
        if (document.querySelector('#overlay').hidden) requestAnimationFrame(record);
      }
      requestAnimationFrame(record);
    });
    await page.waitForFunction(() => !document.querySelector('#overlay').hidden, undefined, { timeout: 85000 });
    console.log(
      title,
      'play intervals ms',
      await page.evaluate(() => {
        const gaps = window.intervals.sort((a, b) => a - b);
        return [
          gaps.length,
          gaps[Math.floor(gaps.length * 0.5)],
          gaps[Math.floor(gaps.length * 0.95)],
          gaps.at(-1),
        ];
      })
    );
    assert.equal(await page.locator('#dialogTitle').innerText(), '计时完成');
    assert.match(await page.locator('#dialog').innerText(), /刷新个人最佳/);
    assert.equal(await page.locator('#dialog tr').count(), 5);
    await page.locator('#saveState').filter({ hasText: '影子车已保存' }).waitFor();
    await page.screenshot({ path: 'artifacts/steering-forks/' + title + '-result.png' });
    console.log(
      title,
      await page.locator('#dialog').innerText(),
      await page.evaluate(() => ({ heap: performance.memory?.usedJSHeapSize, keys: Object.keys(localStorage) }))
    );
    assert.deepEqual(
      requests.filter((x) => /^https?:/.test(x) && x !== url),
      []
    );
    assert.deepEqual(errors, []);
    console.log(title, 'PASS', requests, errors);
  } catch (e) {
    console.error(title, await page.locator('body').innerText(), errors);
    await page.screenshot({ path: 'artifacts/steering-forks/' + title + '-diagnostic.png' });
    throw e;
  } finally {
    await page.close();
  }
}
try {
  for (const mode of [true, false]) await play(mode);
} finally {
  await browser.close();
}
