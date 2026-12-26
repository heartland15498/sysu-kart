import assert from 'node:assert/strict';

async function crowded(p, id, u) {
  return p.evaluate(
    ([id, u]) => {
      const r = driveTest.race,
        c = r.course;
      u = c.station(u);
      driveTest.preview(u, 0, 'main', 150 / 3.6);
      driveTest.pump(1);
      // Deliberate sightline stress case, after the physics tick.
      r.grid.slice(1).forEach((car, i) => {
        const s = u + 4 + Math.floor(i / 2) * 3,
          d = i % 2 ? 1 : -1;
        const q = c.surface('main', s, d);
        Object.assign(car, {
          x: q.x,
          z: q.z,
          y: 0,
          bodyYaw: q.yaw,
          moveYaw: q.yaw,
          s,
          u: s,
          d,
          surface: q,
          seg: 'main',
        });
      });
      Object.assign(r.player, {
        warning: { locked: false, d: 43, count: 2 },
        splitText: 'S1  12.345 秒',
        splitUntil: r.tick + 240,
      });
      driveTest.render();
      const names = [
        'route',
        'sector',
        'rank',
        'lap',
        'duration',
        'inventory',
        'split',
        'warning',
        'recover',
        'camera',
        'pause',
      ];
      const bounds = names.map((name) => document.getElementById(name).getBoundingClientRect());
      const route = document.querySelector('#route');
      const overlaps = [];
      for (let i = 0; i < names.length; i++)
        for (let j = i + 1; j < names.length; j++) {
          const a = bounds[i],
            b = bounds[j];
          if (
            a.width &&
            b.width &&
            a.left < b.right &&
            b.left < a.right &&
            a.top < b.bottom &&
            b.top < a.bottom
          )
            overlaps.push(names[i] + '-' + names[j]);
        }
      const frame = driveTest.environment.track.getObjectByName('junction-' + id);
      const face = frame.children.at(-1).children.at(-1);
      const center = face.getWorldPosition(face.position.clone());
      const normal = face.getWorldDirection(face.position.clone());
      const front = normal.dot(driveTest.environment.camera.position.clone().sub(center));
      return {
        overlaps,
        front,
        guide: r.player.guide?.id,
        text: route.textContent,
        warning: document.querySelector('#warning').textContent,
        fits: route.scrollWidth <= route.clientWidth && bounds[0].left >= 0 && bounds[0].right <= innerWidth,
      };
    },
    [id, u]
  );
}
async function driveGate(p, goal, sequence, snapshot) {
  await p.click('#pause');
  await p.getByText('重新开始', { exact: true }).click();
  const long = goal.startsWith('C'),
    a = goal.startsWith('A');
  await p.evaluate(
    ([long, a]) => {
      driveTest.pump(500);
      driveTest.preview(
        driveTest.environment.course.station(long ? 935 : a ? 260 : 820),
        0,
        'main',
        110 / 3.6
      );
      window.contacts = [];
      const r = driveTest.race,
        step = r.step;
      r.step = (k) => {
        step(k);
        if (r.player.wall) contacts.push([r.tick, r.player.u, r.player.seg]);
      };
    },
    [long, a]
  );
  await p.keyboard.down('w');
  const frames = [];
  let held = '';
  for (const [key, n] of sequence) {
    for (const k of held) if (!key.includes(k)) await p.keyboard.up(k === 'x' ? 'Space' : k);
    for (const k of key) if (!held.includes(k)) await p.keyboard.down(k === 'x' ? 'Space' : k);
    const data = await p.evaluate((n) => {
      driveTest.pump(n);
      const { tick, route, local, d, speed, walls, guide, layer, energy } = driveTest.sample();
      return {
        tick,
        route,
        local,
        d,
        speed,
        walls,
        guide,
        layer,
        boost: energy.left,
        hint: document.querySelector('#route').textContent,
      };
    }, n);
    held = key;
    frames.push(data);
    if (data.layer === 'ramp' || (data.route === 'lake' && data.layer === 'lake'))
      await snapshot(p, goal + '-air');
  }
  await p.keyboard.up('w');
  const contacts = await p.evaluate(() => window.contacts);
  console.log('gate', goal, JSON.stringify({ frames, contacts }));
  await snapshot(p, goal);
  assert.equal(frames.at(-1).route, goal.split('-')[1]);
  assert.equal(contacts.length, 0);
  if (goal === 'B-B') assert.ok(frames.some((row) => row.hint.includes('特技')));
  if (goal === 'C-lake') {
    assert.ok(frames.some((row) => row.layer === 'lake' && row.hint.includes('上层')));
    assert.equal(frames.at(-1).layer, 'wood');
    assert.equal(frames.at(-1).hint, '');
  }
  if (long) {
    const gate = await p.evaluate(() => driveTest.environment.course.segments.lake.start);
    assert.ok(!frames.some((row) => row.local > gate && row.guide));
  }
  return frames;
}

async function checkSteering(p, snapshot) {
  const pump = (n) =>
    p.evaluate((n) => {
      driveTest.pump(n);
      const { axis, source, d, speed, wall, walls } = driveTest.sample();
      return { axis, source, d, speed, wall, walls };
    }, n);
  for (const [id, full] of [26, 32, 29].entries()) {
    await p.locator('#drivers button').nth(id).click();
    await p.click('#start');
    await pump(500);
    await p.keyboard.down('w');
    await p.evaluate(() => driveTest.preview(driveTest.environment.course.station(1460), 0, 'main', 30));
    await p.keyboard.down('ArrowRight');
    const tap = await pump(12);
    assert.equal(tap.source, 'key');
    await p.keyboard.up('ArrowRight');
    const released = await pump(24);
    assert.equal(released.axis, 0);
    assert.ok(Math.abs(released.d - [0.375, 0.253, 0.296][id]) < 0.002);
    // Pick up a green boost before positioning on the long straight.
    await p.evaluate(() => driveTest.preview(driveTest.environment.course.station(87), 1.224, 'main', 31));
    await pump(6);
    await p.evaluate(() =>
      driveTest.preview(driveTest.environment.course.station(1460), 0, 'main', 150 / 3.6)
    );
    const weave = [];
    for (const key of ['d', 'a', 'a', 'd']) {
      await p.keyboard.down(key);
      weave.push(await pump(12));
      await p.keyboard.up(key);
      weave.push(await pump(8));
    }
    assert.ok(weave.every((s) => s.speed >= 150 / 3.6 && !s.walls && !s.wall && Math.abs(s.d) < 0.4));
    await snapshot(p, 'steer-' + id);
    await p.evaluate(() => driveTest.preview(driveTest.environment.course.station(1460), 0, 'main', 31));
    await p.keyboard.down('a');
    const held = await pump(full);
    assert.equal(held.axis, -1);
    await p.keyboard.press('Escape');
    await p.keyboard.up('a');
    await p.keyboard.up('w');
    await p.keyboard.press('Escape');
    const center = [8, 12, 10][id];
    assert.ok((await pump(center - 1)).axis < 0);
    assert.equal((await pump(1)).axis, 0);
    console.log('keyboard', id, JSON.stringify({ tap, released, weave, held }));
    await p.click('#pause');
    await p.getByText('返回选车', { exact: true }).click();
  }
  await p.locator('#drivers button').first().click();
}

export async function checkGuidance(newGame, snapshot) {
  for (const long of [false, true]) {
    const p = await newGame({ viewport: { width: 1280, height: 720 } });
    if (long) await p.click('#next');
    await p.evaluate(() => driveTest.manual());
    await p.click('#start');
    await p.evaluate(() => driveTest.pump(500));
    if (!long) {
      // First box before the A countdown. Keep the pickup from covering the sign.
      await p.evaluate(() => {
        driveTest.preview(driveTest.environment.course.station(279), 0, 'main', 31.5);
        driveTest.pump(1);
        const r = driveTest.race;
        r.emit(r.player, 'pickup', '小鱼干');
      });
      await p.waitForFunction(() => document.querySelector('#notice').textContent === '小鱼干');
      assert.equal(await p.locator('#route').textContent(), '');
      assert.ok((await p.locator('#notice').boundingBox()).y > 500);
      await snapshot(p, 'A-pickup');
    }
    for (const quality of ['high', 'low']) {
      if (quality === 'low') {
        await p.click('#pause');
        await p.getByText('比赛设置', { exact: true }).click();
        await p.click('[data-option=detailed]');
        await p.click('#dialog .primary');
        await p.click('#dialog .primary');
      }
      for (let cam = 0; cam < 3; cam++) {
        for (const [id, u] of long
          ? [['C', 971]]
          : [
              ['A', 278],
              ['B', 859],
            ]) {
          const info = await crowded(p, id, u);
          await snapshot(p, id + '-' + quality + cam);
          assert.equal(info.guide, id);
          assert.ok(info.fits && info.front > 0);
          assert.ok(info.warning.includes('来袭'));
          assert.deepEqual(info.overlaps, []);
          if (cam === 0 && quality === 'high') {
            const frozen = await p.evaluate(() => [
              driveTest.race.tick,
              document.querySelector('#route').textContent,
            ]);
            await p.keyboard.press('Escape');
            await p.waitForTimeout(150);
            await p.keyboard.press('Escape');
            assert.deepEqual(
              await p.evaluate(() => [driveTest.race.tick, document.querySelector('#route').textContent]),
              frozen
            );
          }
          if (id === 'B') {
            const clearance = await p.evaluate(() => {
              driveTest.race.player.used.delete('0:north');
              driveTest.preview(driveTest.environment.course.station(868.4), -1.224, 'main', 170.4 / 3.6);
              let min = Infinity;
              for (let i = 0; i < 88; i += 4) {
                driveTest.pump(4);
                if (!i && !driveTest.race.player.air) throw Error('ramp launch');
                const { camera } = driveTest.environment;
                min = Math.min(min, 7.15 - camera.position.y);
              }
              return min;
            });
            console.log('B camera clearance', quality, cam, clearance);
            assert.ok(clearance > 0.1);
          }
          await p.evaluate(
            (u) => {
              driveTest.preview(driveTest.environment.course.station(u), 0, 'main', 31);
              driveTest.pump(1);
            },
            id === 'A' ? 350 : id === 'B' ? 931 : 1044
          );
          await snapshot(p, id + '-paint-' + quality + cam);
        }
        await p.keyboard.press('c');
      }
    }
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 844, height: 390 },
    ]) {
      await p.setViewportSize(viewport);
      const far = await crowded(p, long ? 'C' : 'B', long ? 955 : 828);
      assert.ok(far.fits);
      assert.deepEqual(far.overlaps, []);
      const info = await crowded(p, long ? 'C' : 'B', long ? 971 : 859);
      console.log('HUD', viewport.width, info);
      await snapshot(p, 'hud-' + viewport.width + (long ? 'C' : 'B'));
      assert.ok(info.fits);
      assert.deepEqual(info.overlaps, []);
    }
    await p.setViewportSize({ width: 1280, height: 720 });
    await p.click('#pause');
    await p.getByText('返回选车', { exact: true }).click();
    await p.click('#time');
    if (long) await checkSteering(p, snapshot);
    await p.click('#start');
    if (long) {
      // Real key holds through the sports-ground S, then commit to one
      // of the three channels with the same approach speed and heading.
      const approach = [
        ['', 14],
        ['a', 24],
        ['', 65],
        ['d', 37],
        ['', 62],
        ['a', 24],
        ['', 134],
      ];
      await driveGate(p, 'C-main', [...approach, ['', 153]], snapshot);
      await driveGate(
        p,
        'C-bamboo',
        [...approach, ['', 65], ['a', 24], ['', 37], ['d', 17], ['', 23]],
        snapshot
      );
      const lake = [
        ...approach,
        ['', 40],
        ['a', 24],
        ['', 28],
        ['a', 44],
        ['', 14],
        ['', 45],
        ['', 58],
        ['', 67],
      ];
      const first = await driveGate(p, 'C-lake', lake, snapshot);
      await p.click('#pause');
      await p.getByText('比赛设置', { exact: true }).click();
      await p.click('[data-option=detailed]');
      await p.click('#dialog .primary');
      await p.click('#dialog .primary');
      assert.deepEqual(await driveGate(p, 'C-lake', lake, snapshot), first);
    } else {
      await driveGate(
        p,
        'B-B',
        [
          ['', 28],
          ['', 174],
          ['', 111],
          ['a', 9],
          ['', 50],
          ['d', 9],
          ['', 64],
        ],
        snapshot
      );
      await driveGate(
        p,
        'B-main',
        [
          ['', 28],
          ['d', 11],
          ['', 96],
          ['a', 11],
          ['', 354],
        ],
        snapshot
      );
      // Keep Space down across the neutral and countersteer phases.
      const west = (n) => [
        ['', 171],
        ['ax', n],
        ['x', 7],
        ['dx', 7],
        ['x', 10],
        ['', 209 - n],
      ];
      await driveGate(p, 'A-A', west(120), snapshot);
      await driveGate(p, 'A-main', west(126), snapshot);
    }
    await p.close();
  }
}
