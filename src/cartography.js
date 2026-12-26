import { makeCourse } from './course.js';
import context from '../data/south-context.json' with { type: 'json' };
import {
  sites,
  mapPlaces,
  campusPaths,
  museumPlan,
  onAxis,
  axisYaw,
  courts,
  pools,
  fields,
  courtyards,
  lakePalms,
} from './campus-plan.js';

const named = new Set(
  Object.values(mapPlaces)
    .map(([, , id]) => id)
    .filter(Number.isInteger)
);
const tau = Math.PI * 2;

function trace(g, points) {
  g.moveTo(...points[0]);
  for (let j = 1; j < points.length; j++) g.lineTo(...points[j]);
}

function plot(g, [x, z, w, d, yaw], draw) {
  g.save();
  g.translate(x, z);
  g.rotate(-yaw);
  draw(w, d);
  g.restore();
}

function disc(g, x, z, r, color) {
  g.beginPath();
  g.arc(x, z, r, 0, tau);
  g.fillStyle = color;
  g.fill();
}

function footprints(g, data, normal, feature, scale) {
  g.lineWidth = 0.72 / scale;
  g.strokeStyle = '#fbf6e6';
  for (const [id, p] of data.buildings.entries()) {
    if (id === 234 || id === 235 || !p.length) continue;
    g.beginPath();
    trace(g, p);
    g.closePath();
    if (courtyards[id]) plot(g, courtyards[id], (w, d) => g.rect(-w / 2, -d / 2, w, d));
    g.fillStyle = named.has(id) ? feature : normal;
    g.fill('evenodd');
    if (scale > 0.56) g.stroke();
  }
  g.fillStyle = feature;
  for (const [u, v, w, d] of museumPlan)
    plot(g, [...onAxis(u, v), w, d, axisYaw], () => g.fillRect(-w / 2, -d / 2, w, d));
  for (const [name, w, d] of [
    ['北门牌坊', 28, 8],
    ['乙丑进士牌坊', 3, 11],
    ['中山先生像', 9, 6],
  ])
    plot(g, [...sites[name], w, d, axisYaw], () => g.fillRect(-w / 2, -d / 2, w, d));
  disc(g, ...sites.八角亭, 6.2, feature);
  disc(g, ...sites.惺亭, 8.3, feature);
  g.fillStyle = normal;
  g.fillRect(91, -700, 33, 4);
  g.fillRect(97, -698, 4, 13);
  g.fillRect(117, -698, 4, 13);
}

function lakes(g, data, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(-10000, -1120);
  g.lineTo(10000, -1120);
  g.lineTo(10000, -692);
  g.bezierCurveTo(780, -745, 440, -624, 150, -687);
  g.bezierCurveTo(-150, -738, -495, -813, -10000, -821);
  g.closePath();
  g.fill();
  for (const p of data.water) {
    g.beginPath();
    trace(g, p);
    g.fill();
  }
  for (const p of pools) plot(g, p, (w, d) => g.fillRect(-w / 2, -d / 2, w, d));
  disc(g, 269.8, 149.2, 5.83, color);
}

function playingFields(g, scale) {
  for (const f of fields)
    plot(g, f, (w, d) => {
      const length = w - d;
      g.beginPath();
      g.arc(length / 2, 0, d / 2 - 5, -Math.PI / 2, Math.PI / 2);
      g.arc(-length / 2, 0, d / 2 - 5, Math.PI / 2, 1.5 * Math.PI);
      g.closePath();
      g.fillStyle = '#8fbb81';
      g.fill();
      g.lineWidth = 10;
      g.strokeStyle = '#ce7e62';
      g.stroke();
      g.lineWidth = 1.15 / scale;
      g.strokeStyle = '#fff9d9';
      g.strokeRect(-w * 0.285, -d * 0.284, w * 0.57, d * 0.568);
      g.beginPath();
      g.arc(0, 0, 8, 0, tau);
      g.moveTo(0, -d * 0.284);
      g.lineTo(0, d * 0.284);
      g.stroke();
    });
  for (const [kind, x, z, w, d, yaw, cols, rows] of courts) {
    plot(g, [x, z, w, d, yaw], () => {
      g.fillStyle = kind === 'basket' ? '#88bdb0' : kind === 'football' ? '#8cb47d' : '#dcab8d';
      g.fillRect(-w / 2, -d / 2, w, d);
      if (scale < 0.52) return;
      const dx = w / cols,
        dz = d / rows;
      g.fillStyle = kind === 'basket' ? '#64a695' : '#88ad80';
      g.strokeStyle = '#fff9d9';
      g.lineWidth = 0.82 / scale;
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) {
          const a = (i + 0.16) * dx - w / 2,
            b = (j + 0.13) * dz - d / 2;
          g.fillRect(a, b, dx * 0.68, dz * 0.74);
          g.strokeRect(a, b, dx * 0.68, dz * 0.74);
        }
    });
  }
}

export function campusDrawing(data, paths = campusPaths(data)) {
  return (g, scale) => {
    g.save();
    g.lineJoin = g.lineCap = 'round';
    g.fillStyle = '#e2eed9';
    g.strokeStyle = '#98b397';
    g.lineWidth = 1.17 / scale;
    for (const p of [context.campus, context.northSquare]) {
      g.beginPath();
      trace(g, p.points);
      g.fill();
      g.stroke();
    }
    for (const poly of data.greenAndSport) {
      g.beginPath();
      trace(g, poly);
      g.fillStyle = '#c3dfac';
      g.fill();
    }
    for (const [x, z, a, b, w] of paths) {
      g.beginPath();
      g.moveTo(x, z);
      g.lineTo(a, b);
      g.lineWidth = Math.max(1 / scale, w);
      g.strokeStyle = w > 5 ? '#fffdf2' : '#f9f8e9';
      g.stroke();
    }
    if (scale > 0.54) {
      for (const u of [-26, -16, 19, 29]) {
        for (let v = -247; v < 210; v += 9.8) {
          if (Math.abs(v) < 7 || Math.abs(v - 61) < 5) continue;
          disc(g, ...onAxis(u, v), 2.93, '#95bf86');
        }
      }
      for (const [x, z] of lakePalms) disc(g, x, z, 2.73, '#8abd82');
    }
    for (const [r, color] of [
      [8.6, '#ffffff'],
      [6.3, '#78a856'],
      [3.7, '#4d934e'],
    ])
      disc(g, ...sites.环形花坛, r, color);
    playingFields(g, scale);
    lakes(g, data, '#81c9d5');
    footprints(g, data, '#d5cbb8', '#cc8262', scale);
    g.restore();
  };
}

// A restrained background for the HUD. Leave the route, alternate lines,
// start and moving car symbols at their original scale and screen positions.
export function radarTerrain(g, data, project) {
  g.save();
  const [x, y] = project(0, 0),
    [a, b] = project(1, 0),
    [u, v] = project(0, 1);
  g.transform(a - x, b - y, u - x, v - y, x, y);
  lakes(g, data, '#44c9ddab');
  for (const [cx, cz, w, d, yaw] of fields) {
    plot(g, [cx, cz, w, d, yaw], () => {
      g.beginPath();
      g.ellipse(0, 0, w / 2, d / 2, 0, 0, tau);
      g.lineWidth = 7.5;
      g.strokeStyle = '#ef997980';
      g.stroke();
      g.fillStyle = '#78b98775';
      g.fill();
    });
  }
  footprints(g, data, 'transparent', '#ffdbac3d', 0.5);
  g.restore();
}

// Same north-up base layer on the roadside signs. The pin is the sign's
// position, even when the two tracks share a stretch of the campus.
export function boardMap(g, draw, x, z) {
  g.save();
  g.fillStyle = '#dfebd2';
  g.fillRect(20, 129, 352, 273);
  g.beginPath();
  g.rect(20, 129, 352, 273);
  g.clip();
  g.translate(196, 265);
  g.scale(0.94, 0.94);
  g.translate(-x, -z);
  draw(g, 0.94);
  disc(g, x, z, 10, '#fffef0');
  disc(g, x, z, 7, '#c33729');
  g.restore();
}

export function downloadMap(data) {
  const a = document.createElement('a');
  const plan = {
    ...data,
    courses: data.courses.map((survey, index) => {
      const c = makeCourse(data, index);
      return {
        name: c.title,
        widthM: c.half * 2,
        lengthM: c.length,
        centerline: c.shape,
        markersM: survey.markersM.map(c.station),
        shift: c.shift,
        splits: c.splits,
        pads: c.pads,
        boxes: c.boxes,
        sectors: c.sectors,
        forks: Object.values(c.segments)
          .filter((f) => f.id !== 'main')
          .map((f) => ({
            id: f.id,
            title: f.title,
            start: f.start,
            end: f.end,
            lengthM: f.length,
            centerline: Array.from({ length: Math.ceil(f.length * 2) + 1 }, (_, i) => {
              const p = f.at(Math.min(i * 0.5, f.length), 0);
              return [p.x, p.z];
            }),
          })),
        survey,
      };
    }),
    context,
    campusSites: Object.fromEntries(
      Object.entries(mapPlaces).map(([name, [x, z, building, number]]) => [name, { x, z, building, number }])
    ),
    campusPaths: campusPaths(data),
    courts,
    pools,
    fields,
    courtyards,
    lakePalms,
    museum: museumPlan.map(([u, v, w, d]) => [...onAxis(u, v), w, d, axisYaw]),
  };
  a.href = URL.createObjectURL(new Blob([JSON.stringify(plan)], { type: 'application/json' }));
  a.download = 'sysu-south-circuits.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
