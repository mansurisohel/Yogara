// Loads the real seed poses (without needing mongoose) for planner tests.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(dir, '../../src/seed/seedData.js'), 'utf8');
const start = src.indexOf('const poses = [') + 'const poses = '.length;
const end = src.indexOf('\nconst challenges');
const raw = new Function(`return ${src.slice(start, end).trim().replace(/;$/, '')}`)();

const slugify = (n) => n.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
export const POSES = raw.map((p, i) => ({ ...p, _id: `pose${String(i).padStart(2, '0')}`, slug: slugify(p.name) }));

export function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Real seeded journey locations, for journey-rule tests.
{
  const a = src.indexOf('const journeyLocations') + 'const journeyLocations = '.length;
  const b = src.indexOf('const badges');
  var journeyRaw = new Function(`return ${src.slice(a, b).trim().replace(/;$/, '')}`)();
}
export const LOCATIONS = journeyRaw.map((l, i) => ({ ...l, _id: `loc${i + 1}` }));
