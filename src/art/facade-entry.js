import { group, block } from './primitives.js';
import { pane } from './glazing.js';

// All pieces face local +Z and are baked into the existing static geometry
// and glass batches. The origin is the centre of the entrance threshold.
export function glazedEntry(parent, x, y, z, w, h, pairs = 1, frame = 0x485653) {
  const g = group(parent, x, y, z);
  const bay = w / pairs;
  const header = Math.min(2.79, h * 0.805);
  block(g, 0x142525, 0, h / 2, 0, w, h, 0.108);
  block(g, pane(0x4e6a70), 0, (header + h) / 2, 0.065, w - 0.15, h - header - 0.12, 0.045);
  block(g, frame, 0, header, 0.137, w, 0.12, 0.15);
  for (let i = 0; i <= pairs; i++) {
    const off = i * bay - w / 2;
    block(g, frame, off, h / 2, 0.134, 0.119, h, 0.157);
    if (i === pairs) break;
    const center = off + bay / 2;
    for (const side of [-1, 1]) {
      const u = center + (side * bay) / 4;
      block(g, pane(i % 2 ? 0x183739 : 0x213c40), u, header / 2, 0.09, bay / 2 - 0.102, header - 0.16, 0.041);
      block(g, frame, u, 0.168, 0.121, bay / 2 - 0.093, 0.221, 0.072);
      block(g, 0xacb4a7, u, 1.005, 0.121, bay / 2 - 0.091, 0.045, 0.062);
      block(g, 0xd1ae6a, center + side * 0.166, 1.22, 0.201, 0.038, 0.67, 0.059);
    }
    block(g, frame, center, header * 0.5, 0.132, 0.109, header, 0.083);
  }
}

// A transom, paired timber panels and brass pulls separate a doorway
// from the tall fanlight windows on either side of a flight of steps.
export function timberEntry(parent, x, y, z, w, h) {
  const g = group(parent, x, y, z);
  const frame = 0x462a20;
  block(g, frame, 0, h * 0.5, 0, w, h, 0.123);
  for (const side of [-1, 1]) {
    const u = w * 0.247 * side;
    block(g, 0x805038, u, h * 0.498, 0.071, w * 0.436, h - 0.155, 0.068);
    block(g, 0x4e2c1f, u, h * 0.205, 0.109, w * 0.353, h * 0.251, 0.019);
    block(g, 0x74422e, u, h * 0.205, 0.126, w * 0.298, h * 0.2, 0.018);
    block(g, pane(0x203c36), u, h * 0.655, 0.118, w * 0.36, h * 0.522, 0.041);
    block(g, frame, u, h * 0.655, 0.145, 0.044, h * 0.522, 0.048);
    for (const t of [0.573, 0.758]) block(g, frame, u, h * t, 0.146, w * 0.36, 0.046, 0.05);
    block(g, 0xd2ae67, side * 0.132, h * 0.405, 0.174, 0.046, 0.385, 0.055);
    block(g, 0xc5a662, u, 0.11, 0.116, w * 0.395, 0.084, 0.038);
  }
  block(g, 0x895034, 0, h, 0.101, w + 0.147, 0.138, 0.218);
}

export function entryLamp(parent, x, y, z) {
  const g = group(parent, x, y, z);
  block(g, 0x344440, 0, 0, 0.035, 0.174, 0.55, 0.077);
  block(g, 0xf1d7a2, 0, 0, 0.185, 0.191, 0.367, 0.197);
  for (const e of [-1, 1]) block(g, 0x31413d, 0, e * 0.207, 0.185, 0.269, 0.078, 0.27);
}
