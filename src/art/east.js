import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { group, block, egg, drum, beam, panel, decal, paint } from './primitives.js';
import { inkSign } from './axis.js';
import { waterLight, bankShade, lilies } from './water.js';
import { pane } from './glazing.js';
import { entryLamp, glazedEntry } from './facade-entry.js';
import { site } from './sites.js';
import { exerciseGrounds, soccerGoals, trackPaint } from './sports.js';
import { fields } from '../campus-plan.js';
import { randomSource } from '../course.js';

const buff = 0xebe2c9,
  clay = 0xa7583e,
  slate = 0x527452,
  frame = 0x274640;

function surface(parent, map, x, z, w, d, y = -0.011) {
  const m = decal(parent, paint(map), x, y, z, w, d);
  m.receiveShadow = true;
  return m;
}

function athleticsField(parent) {
  const g = site(parent, '英东体育场', fields[0][4]);
  const [, , w, d] = fields[0];
  surface(g, trackPaint(false), 0, 0, w, d, -0.036);
  const west = site(parent, '西田径场', fields[1][4]);
  surface(west, trackPaint(true), 0, 0, fields[1][2], fields[1][3], -0.032);
  soccerGoals(g, fields[0]);
  soccerGoals(west, fields[1], true);
  // The blue and yellow bank curls around the far bend in the 02:52 view.
  for (let j = -10; j <= 10; j++) {
    const a = j * 0.092;
    const bay = group(g, -41.22 - Math.cos(a) * 45.22, 0, Math.sin(a) * 45.22, a + Math.PI / 2);
    for (let k = 0; k < 5; k++) {
      block(bay, 0xb2a89a, 0, 0.137 + k * 0.17, -k * 0.51, 4.16, 0.338 + k * 0.16, 0.51);
      block(bay, Math.abs(j) < 6 ? 0x316baa : 0xe6a23c, 0, 0.36 + k * 0.25, -k * 0.51, 3.94, 0.112, 0.435);
    }
    block(bay, 0x657272, 0, 2.32, -2.31, 4.45, 0.066, 0.066);
    block(bay, 0x6c7875, 1.93, 1.65, -2.31, 0.067, 1.38, 0.067);
  }
  // The long bank of seats is on the south straight, opposite Kangle Road.
  // A short central structure interrupts it. East and west ends are open.
  for (let j = -10; j <= 10; j++) {
    const bay = group(g, j * 6.51, 0, 50.34);
    if (Math.abs(j) <= 1) {
      block(bay, 0xd4ccbc, 0, 2.17, 4, 6.51, 4.36, 8.1);
      block(bay, 0x324d54, 0, 2.67, -0.08, 6.03, 2.32, 0.17);
      block(bay, 0xa69783, 0, 4.42, 4, 6.51, 0.29, 9.54);
      continue;
    }
    block(bay, 0xac4a3c, 0, 1.21, 4.12, 6.51, 2.5, 3.45);
    block(bay, 0xd7cbc0, 0, 2.54, 4, 6.51, 0.22, 3.8);
    block(bay, 0x5d7966, 0, 0.03, -2.54, 6.51, 0.12, 3.78);
    for (let k = 0; k < 4; k++) {
      block(bay, 0xb9b3aa, 0, 0.139 + k * 0.29, k * 0.54, 6.5, 0.28, 0.52);
      for (let i = -5; i <= 5; i++) {
        const tone = Math.abs(j) <= 3 ? 0x206846 : 0xc04533;
        block(bay, tone, i * 0.558, 0.341 + 0.29 * k, k * 0.54, 0.458, 0.087, 0.39);
        block(bay, tone, i * 0.558, 0.479 + 0.29 * k, k * 0.54 + 0.2, 0.456, 0.31, 0.067).rotation.x = 0.108;
      }
    }
  }
  for (const x of [-74, 74])
    for (const z of [-38, 38]) {
      const p = group(g, x, 0, z, Math.atan2(-x, -z));
      drum(p, 0x9c9c94, 0, 11.2, 0, 0.19, 22.4, 8, 0.36);
      block(p, 0x515a60, 0, 22.718, 0, 4.72, 2.27, 0.327);
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 3; j++)
          block(p, 0xf7edd1, i * 0.766 - 1.92, 21.976 + j * 0.743, 0.207, 0.665, 0.602, 0.157);
    }
}

function gym(root, { mat, windowUnit }) {
  const g = site(root, '英东体育馆', 0.01);
  block(g, mat, 0, 6.226, 0, 58.48, 12.532, 35.67);
  block(g, 0x8f816e, 0, 0.69, 0, 59, 1.54, 36.03);
  for (const e of [-1, 1]) {
    const front = group(g, 0, 0, 0, e > 0 ? 0 : Math.PI);
    for (let j = -6; j <= 6; j++) {
      const x = j * 4.36;
      if (Math.abs(j) > 1) windowUnit(front, x, 3.49, 17.855, 2.67, 2.79, false, 0, 0x315059);
      block(front, pane(j % 3 ? 0x344d53 : 0x405c65), x, 9.189, 17.911, 3.81, 3.333, 0.187);
      for (const u of [-0.95, 0, 0.95]) block(front, buff, x + u, 9.176, 18.064, 0.084, 3.402, 0.097);
      block(front, 0x93a8a0, x, 9.908, 18.079, 3.8, 0.072, 0.113);
      block(front, 0xd5c7aa, x, 7.363, 18.062, 3.949, 0.183, 0.538);
      block(front, 0xa8553b, x + 2.1, 6.34, 18.06, 0.577, 12.157, 0.708);
    }
    block(front, 0x594234, 0, 2.424, 18.387, 12.996, 4.875, 0.512);
    glazedEntry(front, 0, 0.18, 18.681, 12.33, 4.445, 5, 0x9f9781);
    block(front, 0xb2a48f, 0, 0.043, 20.07, 15.88, 0.23, 3.496);
    block(front, 0x655a49, 0, 4.683, 19.59, 16.33, 0.221, 4.03);
    block(front, 0xceccba, 0, 5.014, 19.57, 16.62, 0.486, 4.39);
    for (const s of [-1, 1]) {
      block(front, buff, s * 7.03, 2.398, 20.9, 0.51, 4.693, 0.51);
      block(front, 0xa89980, s * 7.03, 0.472, 20.9, 0.71, 0.72, 0.64);
      entryLamp(front, 6.354 * s, 2.99, 18.62);
    }
    for (let j = -3; j <= 3; j++) block(front, 0xffeac2, j * 2.076, 4.557, 20.99, 0.852, 0.051, 0.257);
    block(front, 0xc4b497, 0, 6.266, 18.391, 12.407, 2.106, 0.161);
    panel(front, inkSign('英 東 體 育 館', '#793e2d', '#e7c097'), 0, 6.29, 18.493, 12.2, 1.99);
    // Long end walls are seen obliquely from the road and tennis courts.
    // Recess the fan grilles below the high clerestory, between the piers.
    const end = group(front, 29.24, 0, 0, Math.PI / 2);
    for (let j = -3; j <= 3; j++) {
      block(end, 0x944834, j * 4.78, 6.305, 0.153, 0.694, 12.544, 0.49);
      if (j === 3) continue;
      const x = (j + 0.5) * 4.78;
      block(end, pane(0x344f5a), x, 9.154, 0.084, 3.774, 3.252, 0.193);
      for (const u of [-1, 0, 1]) block(end, 0xc0b99f, x + u, 9.15, 0.238, 0.082, 3.29, 0.099);
      block(end, buff, x, 7.392, 0.162, 3.993, 0.198, 0.493);
      if (j === -1 || j === 0) {
        block(end, 0x263b35, x, 3.22, 0.13, 2.62, 2.79, 0.292);
        for (let k = 0; k < 8; k++)
          block(end, 0x889286, x, 2.14 + k * 0.31, 0.283, 2.635, 0.191, 0.286).rotation.x = 0.385;
      } else windowUnit(end, x, 3.371, 0.081, 2.394, 2.538, false, 0, 0x2b4549);
    }
  }
  block(g, 0xd3cdb7, 0, 12.651, 0, 60.67, 0.434, 37.775);
  block(g, 0xc9ccc6, 0, 13.315, 0, 60.348, 0.966, 37.18);
  block(g, 0x9d4640, 0, 12.484, 0, 60.877, 0.177, 37.77);
  for (let j = 0; j < 25; j++) block(g, 0xbfbbae, j * 2.468 - 29.62, 13.78, 0, 0.072, 0.145, 37);
  for (const e of [-1, 1]) {
    block(g, 0xc2c8bf, 0, 13.884, e * 18.42, 60.654, 0.354, 0.219);
    block(g, 0x9aaba4, e * 29.883, 13.196, 0, 0.503, 1.387, 37.609);
    for (const x of [-15.89, 15.89]) {
      const vent = group(g, x, 13.847, 8.74 * e);
      block(vent, 0x858e8a, 0, 0.153, 0, 13.89, 0.363, 2.66);
      block(vent, pane(0x698b88), 0, 0.396, 0, 13.64, 0.157, 2.432);
      for (let i = -3; i <= 3; i++) block(vent, 0xcacec2, i * 2.184, 0.49, 0, 0.127, 0.123, 2.51);
    }
  }
}

// The rounded façade on the water is separate from the red colonnaded building
// across Kangle Road. Both are positioned from their plan footprints.
function waterfront(root, { mat, roof, windowUnit }) {
  const club = site(root, '熊德龙学生活动中心', 0.09);
  block(club, 0xcbc5b8, 0, 7.63, 0, 40.2, 15.56, 33.5);
  block(club, 0xd0caba, 11.5, 5.78, 17.71, 18.34, 11.65, 15.47);
  const round = group(club, 11.803, 0, 28.87);
  drum(round, 0xe5dfce, 0, 5.316, 0, 10.573, 10.77, 44);
  for (let j = 0; j < 3; j++) {
    const y = 2.197 + 3.254 * j;
    block(club, pane(0x416169), 0, y, 0, 40.674, 1.742, 33.911);
    drum(round, pane(0x274d50), 0, y, 0, 10.68, 1.812, 44);
    drum(round, 0xe2ded4, 0, y - 0.988, 0, 11.02, 0.35, 44);
    for (let k = -9; k <= 9; k++) {
      const bay = group(round, 0, 0, 0, (k * Math.PI) / 18);
      block(bay, 0xb9c1b7, 0, y, 10.662, 0.128, 1.881, 0.124);
    }
  }
  // A light fascia follows the rounded gallery all the way back to the
  // side entrance. The deeper shade under it separates the three floors.
  const steps = 32;
  for (let n = -steps / 2; n <= steps / 2; n++) {
    const v = group(round, 0, 0, 0, (n * Math.PI) / steps);
    for (const y of [3.37, 6.64, 9.9]) {
      block(v, 0x979a91, 0, y, 10.74, 1.12, 0.12, 0.44);
      block(v, 0xf0e5cf, 0, y + 0.082, 10.99, 1.13, 0.1, 0.14);
    }
  }
  for (const y of [1.23, 4.48, 7.73, 10.94]) {
    block(club, 0x918878, 0, y, 0, 41.28, 0.185, 35.12);
    block(club, 0xe5e2d5, 0, y + 0.167, 0, 41.56, 0.225, 35.44);
  }
  // Continue the horizontal gallery across the previously blind connector.
  // The recessed side entrance faces the street where the lake routes merge.
  const link = group(club, 20.72, 0, 18.345, Math.PI / 2);
  for (const y of [5.47, 8.69]) {
    block(link, pane(0x2d4b51), 0, y, 0.041, 13.645, 1.791, 0.096);
    for (let i = -4; i <= 4; i++) block(link, 0xb5bcb4, i * 1.685, y, 0.137, 0.086, 1.861, 0.151);
    block(link, 0x948e7c, 0, y - 1.027, 0.142, 13.91, 0.158, 0.391);
    block(link, 0xe1dfcf, 0, y - 0.94, 0.197, 13.99, 0.104, 0.474);
  }
  block(link, 0xc8c3ac, 0, 1.89, 0.184, 13.692, 3.91, 0.4);
  glazedEntry(link, 0, 0.178, 0.396, 7.748, 3.296, 3);
  for (const side of [-1, 1]) {
    block(link, pane(0x345459), side * 5.33, 1.976, 0.402, 2.12, 2.675, 0.073);
    block(link, 0xbbbba9, side * 5.33, 1.971, 0.486, 0.081, 2.691, 0.107);
    block(link, 0xebe4cf, side * 4.14, 1.842, 1.768, 0.321, 3.748, 0.355);
    entryLamp(link, 4.063 * side, 2.301, 0.402);
  }
  block(link, 0x999388, 0, 0.044, 1.339, 9.518, 0.215, 2.36);
  block(link, 0x6b7569, 0, 3.62, 1.27, 10.372, 0.175, 2.163);
  block(link, 0xf2e8d7, 0, 3.784, 1.316, 10.577, 0.239, 2.218);
  block(link, 0x346155, 0, 4.054, 2.33, 6.765, 0.821, 0.225);
  panel(link, inkSign('熊德龙学生活动中心', '#346155', '#f1dea1'), 0, 4.06, 2.456, 6.542, 0.766);
  block(club, 0x887e68, 0, 0.379, 0, 40.976, 0.876, 34.239);
  block(club, 0x9c9e93, 0, 15.708, 0, 41.318, 0.579, 34.743);
  block(club, 0xebe3d3, 0, 16.016, 0, 41.632, 0.157, 34.897);
  for (let k = -4; k <= 4; k++) block(club, 0xe5d4bc, k * 4.381, 7.44, 17.101, 0.318, 14.969, 0.417);
  drum(round, 0xb6b8aa, 0, 10.777, 0, 10.92, 0.434, 44);
  drum(round, 0x447746, 0, 11.017, 0, 10.31, 0.058, 44);
  block(club, 0x477344, 11.5, 11.65, 17.71, 17.73, 0.09, 14.82);
  block(club, 0xc1c2b0, 11.5, 11.245, 25.2, 17.93, 0.24, 0.524);
  // A small red canopy overlooks the lake, inset behind the parapet.
  const shade = group(round, -5.3, 11.08, 5.14, 0.36);
  for (const x of [-1.24, 1.24])
    for (const z of [-1.11, 1.11]) drum(shade, 0xc5b99b, x, 1.08, z, 0.055, 2.19, 7);
  for (const k of [-1, 1]) block(shade, 0xbc602d, 0, 2.3, k * 0.78, 3.53, 0.103, 1.72).rotation.x = k * 0.37;
  for (let k = -11; k <= 11; k++) {
    const p = group(round, 0, 0, 0, (k * Math.PI) / 22);
    block(p, 0x979885, 0, 11.416, 10.741, 0.067, 0.829, 0.067);
    for (const y of [11.137, 11.748]) block(p, 0x7f8b82, 0, y, 10.73, 1.565, 0.06, 0.055);
  }
  for (const e of [-1, 1]) {
    const f = group(club, 0, 0, 0, e < 0 ? Math.PI : 0);
    if (e === 1)
      for (const y of [1.144, 4.409, 7.631, 10.946, 15.34]) {
        block(club, 0xdbdacf, 0, y, 0, 41.041, 0.174, 34.633);
      }
    for (let k = -6; k <= 6; k++) {
      block(f, 0xe8e6d8, 20.43, 6.223, k * 2.565, 0.245, 10.184, 0.179);
      for (const y of [2.102, 5.36, 8.66])
        block(f, 0xb4b3a1, 20.419, y + 0.35, k * 2.58, 0.131, 0.072, 2.612);
      block(f, pane(0x416169), 20.14, 13.058, k * 2.557, 0.189, 1.826, 1.465);
    }
    for (let j = -8; j <= 8; j++) {
      block(f, 0xcfd0bc, j * 2.25, 6.153, 16.988, 0.11, 10.09, 0.149);
      if (Math.abs(j) > 4) block(f, pane(0x557478), j * 2.264, 13.226, 16.886, 1.78, 1.69, 0.337);
    }
  }
  block(club, 0x424f48, 0, 2.27, -17.222, 12.097, 4.736, 0.695);
  const north = group(club, 0, 0, -17.612, Math.PI);
  glazedEntry(north, 0, 1.176, 0, 11.308, 3.282, 4, 0x7e887c);
  for (const e of [-1, 1]) entryLamp(north, 5.847 * e, 3.19, 0.027);
  block(north, 0x988e7b, 0, 1.105, 0.309, 13.36, 0.159, 0.982);
  block(club, 0xd5d6c8, 0, 4.764, -18.576, 17.72, 0.462, 4.173);
  for (const e of [-1, 1]) drum(club, 0xe9e3d7, e * 7.393, 2.27, -19.187, 0.294, 4.539, 13);
  for (let j = 0; j < 7; j++)
    block(club, 0xc7c4b4, 0, 0.066 + j * 0.165, -21.03 + j * 0.345, 15.417, 0.167, 0.382);
  drum(club, 0xd3d0bd, 2.97, 16.893, -4.25, 5.46, 6.03, 28);
  drum(club, 0x9e9781, 2.97, 20.051, -4.25, 5.725, 0.295, 28);
  panel(club, inkSign('熊德龙学生活动中心', '#ccc6b5', '#805131'), 0, 13.284, -16.788, 17.74, 2.489, Math.PI);
  // A low footpath and planted edge break up the long straight sea wall.
  const shrubs = randomSource(508);
  for (let i = 0; i < 34; i++) {
    const x = 426 + i * 2.92;
    if ((x > 462 && x < 484) || (x > 494 && x < 517)) continue;
    const z = 173 + Math.min(10, (x - 424) * 0.103);
    for (let j = 0; j < 3; j++)
      egg(
        root,
        [0x5f7939, 0x3e673c, 0x779c48][j],
        x + shrubs(),
        0.34,
        z + shrubs(),
        0.92 + shrubs() * 0.66,
        0.33 + shrubs() * 0.736,
        1.07,
        8
      );
  }
  // No. 210 stands between the stadium and the long blue-roofed buildings.
  // Nos. 205 and 204, nearer the eastern turn, remain ordinary residences.
  const home = site(root, '广寒宫', Math.PI + 0.01);
  block(home, 0xb5ad99, 0, 1.19, -1.32, 41.3, 2.5, 13.15);
  block(home, mat, 0, 7.358, -2.05, 40.5, 12.676, 10.45);
  for (let j = -5; j <= 5; j++) {
    for (const y of [4.37, 8.13, 11.82])
      windowUnit(home, j * 3.365, y, 3.225, 2.31, 2.535, false, 0, 0x393c38);
  }
  for (let j = 0; j < 10; j++) {
    const x = (j - 4.5) * 3.393;
    drum(home, 0xb32823, x, 8.2, 4.242, 0.285, 11.581, 10, 0.311);
    drum(home, 0xc9bfa1, x, 2.58, 4.242, 0.46, 0.61, 10);
    block(home, 0x514737, x, 13.321, 4.282, 0.835, 0.524, 0.86);
    beam(home, 0xc9a158, [x, 10.53, 4.23], [x, 11.05, 5.3], 0.061);
  }
  for (const y of [2.655, 6.556, 10.296]) {
    block(home, 0xd1c4a9, 0, y, 4.224, 37.432, 0.25, 1.852);
    for (let i = -19; i <= 19; i++) block(home, 0xc6b490, i * 0.937, y + 0.57, 4.957, 0.104, 1, 0.094);
    block(home, 0xbeb9a2, 0, y + 1.09, 4.987, 37.45, 0.107, 0.153);
  }
  roof(home, 43.63, 17.95, 5.16, 14.09, slate, 0.36, true);
  for (const e of [-1, 1]) {
    const end = group(home, e * 20.3, 0, -1.83, (e * Math.PI) / 2);
    for (let j = -1; j <= 1; j++)
      for (const y of [4.28, 8.04, 11.82]) windowUnit(end, j * 3.05, y, 0, 1.64, 2.35, false, 0, 0x374b48);
    block(end, buff, 0, 14.11, 0.1, 11.79, 0.32, 0.46);
  }
  panel(home, inkSign('广寒宫', '#5e3026', '#f2e2b1'), 0, 5.94, 5.63, 4.4, 1.08);
  for (let j = 0; j < 10; j++)
    block(home, stepTone(j), 0, 0.12 + j * 0.254, 8.9 - j * 0.403, 8.87, 0.257, 0.407);
  for (const e of [-1, 1]) {
    for (let i = 0; i < 8; i++)
      egg(home, i % 2 ? 0x506f29 : 0x699331, e * (6.236 + i * 1.62), 0.53, 6.812, 1.19, 1.004, 1.46, 10);
    for (let i = 0; i < 6; i++) {
      block(home, 0xac9e85, e * (6.56 + i * 2.14), 1.32, 4.838, 1.324, 1.342, 0.12);
      block(home, 0x3c4143, e * (6.56 + i * 2.14), 1.3, 4.911, 0.931, 0.962, 0.083);
    }
  }
  function stepTone(i) {
    return i % 2 ? 0xb9af96 : 0xc9bda9;
  }
}

export function waterside(root, outline, tick) {
  const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)));
  const source = Reflector.ReflectorShader;
  const bank = bankShade(outline);
  const lake = new Reflector(new T.ShapeGeometry(shape), {
    color: 0x607f66,
    clipBias: 0.001,
    textureWidth: 640,
    textureHeight: 360,
    multisample: 0,
    shader: {
      uniforms: { ...source.uniforms, bank: { value: bank }, clock: { value: 0 }, reflections: { value: 1 } },
      vertexShader: 'varying vec2 place;\n' + source.vertexShader.replace('vUv =', 'place=position.xy;vUv ='),
      fragmentShader: `uniform sampler2D tDiffuse;
      uniform float clock;
      uniform float reflections;
      uniform sampler2D bank;
      varying vec4 vUv;
      varying vec2 place;
      ${waterLight}
      void main(){
        vec2 p=vec2(place.x,-place.y);
        vec2 wind=waves(p,clock);
        vec2 uv=vUv.xy/max(.01,vUv.w)+wind*vec2(.073,.137);
        vec3 mirror=texture2D(tDiffuse,clamp(uv,vec2(.001),vec2(.999))).rgb;
        float shade=texture2D(bank,vec2((p.x-414.)/128.,1.-(p.y-96.)/96.)).r;
        vec3 col=pond(p,-.053,wind,mirror,reflections,shade);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    },
  });
  lake.rotation.x = -Math.PI / 2;
  lake.position.y = -0.053;
  root.add(lake);
  const draw = lake.onBeforeRender;
  lake.userData.mirror = true;
  lake.onBeforeRender = function (r, s, c, ...args) {
    const u = this.material.uniforms;
    u.clock.value = tick.value;
    const reflect = tick.quality !== false && Math.hypot(c.position.x - 483, c.position.z - 140) < 168;
    u.reflections.value = reflect ? 1 : 0;
    if (reflect) draw.call(this, r, s, c, ...args);
  };
  lilies(root);
}

export function eastCampus(root, kit) {
  athleticsField(root);
  exerciseGrounds(root);
  gym(root, kit);
  waterfront(root, kit);
}
