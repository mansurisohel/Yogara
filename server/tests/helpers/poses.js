// Test fixtures built from the real seed catalog (single source of truth).
import { poses, journeyLocations, slugify } from '../../src/seed/catalog.js';

export const POSES = poses.map((p, i) => ({ ...p, _id: `pose${String(i).padStart(2, '0')}`, slug: slugify(p.name) }));
export const LOCATIONS = journeyLocations.map((l, i) => ({ ...l, _id: `loc${i + 1}` }));

export function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
