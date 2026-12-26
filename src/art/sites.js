import { sites } from '../campus-plan.js';
import { group } from './primitives.js';

export function site(parent, name, yaw = 0) {
  const [x, z] = sites[name];
  const g = group(parent, x, 0, z, yaw);
  g.name = name;
  return g;
}
