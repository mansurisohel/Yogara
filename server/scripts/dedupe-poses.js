#!/usr/bin/env node
/**
 * Find and merge duplicate yoga poses.
 *
 *   npm run db:dedupe                 hide duplicates (reversible); sessions are re-pointed first
 *   npm run db:dedupe -- --dry-run    only print what would change
 *   npm run db:dedupe -- --purge      delete the duplicates for good (after re-pointing references)
 *
 * The same cleanup (hide mode) also runs automatically every time the server starts.
 */
import '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { cleanupDuplicatePoses } from '../src/services/poseCleanup.js';
import { mongoPoseStore } from '../src/services/poseStore.mongo.js';
import { OFFICIAL_POSE_NAMES } from '../src/seed/catalog.js';

const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');
const purge = args.has('--purge');

await connectDB();
const r = await cleanupDuplicatePoses(mongoPoseStore, { officialNames: OFFICIAL_POSE_NAMES, dryRun, purge, log: console.log });

if (!r.groups.length) console.log('No duplicate poses found.');
for (const g of r.groups) console.log(`• keep "${g.keeper}"  ←  ${g.removed.map((n) => `"${n}"`).join(', ')}`);
if (r.groups.length) {
  console.log(dryRun ? `\nDry run: ${r.removed} entr${r.removed === 1 ? 'y' : 'ies'} would be ${purge ? 'deleted' : 'hidden'}.` : `\n${r.removed} entr${r.removed === 1 ? 'y' : 'ies'} ${purge ? 'deleted' : 'hidden'}. References moved: ${JSON.stringify(r.repointed)}`);
}
await disconnectDB();
