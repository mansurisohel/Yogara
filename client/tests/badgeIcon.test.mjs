import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Every icon name the server can send for a badge or milestone must map to a real icon,
// otherwise the name itself ("footprints") shows up as text inside the badge.
const src = readFileSync(new URL('../src/components/ui/BadgeIcon.jsx', import.meta.url), 'utf8');
const mapped = new Set([...src.slice(src.indexOf('export const BADGE_ICONS'), src.indexOf('export const isIconName')).matchAll(/\b([a-z]+):\s*[A-Z]/g)].map((m) => m[1]));

const seeds = ['../../server/src/seed/seedData.js', '../../server/src/seed/catalog.js', '../../server/src/services/journey.rules.js'];
const used = new Set(seeds.flatMap((f) => [...readFileSync(new URL(f, import.meta.url), 'utf8').matchAll(/icon:\s*'([^']+)'/g)].map((m) => m[1])));

test('every badge / milestone icon name used by the server has an icon', () => {
  assert.ok(used.size > 5);
  for (const name of used) assert.ok(mapped.has(name), `no icon mapped for "${name}"`);
});
