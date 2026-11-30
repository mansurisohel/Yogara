import { findDuplicateGroups } from './poseIdentity.js';

/**
 * Merge duplicate poses.
 *
 * For every group of entries that are the same pose (see poseIdentity.js):
 *   1. every reference to a duplicate (sessions, completions, challenges…) is re-pointed to the kept pose,
 *   2. only then are the duplicates removed from the library:
 *        default  -> hidden (isActive=false, duplicateOf=<kept>): fully reversible,
 *        purge    -> deleted for good.
 * Nothing is touched in a dry run. Re-pointing always happens first, so a failure part-way can
 * never leave a session pointing at a pose that no longer exists.
 *
 * `store` is the persistence boundary (see poseStore.mongo.js), which keeps this logic testable.
 *
 * @param {{ listActivePoses(): Promise<object[]>, repoint(dupIds: any[], keeperId: any): Promise<object>, hide(dupIds: any[], keeperId: any): Promise<void>, purge(dupIds: any[]): Promise<void> }} store
 */
export async function cleanupDuplicatePoses(store, { officialNames = new Set(), purge = false, dryRun = false, log = () => {} } = {}) {
  const poses = await store.listActivePoses();
  const groups = findDuplicateGroups(poses, { officialNames });
  const report = { dryRun, purge, groups: [], removed: 0, repointed: {} };

  for (const g of groups) {
    const dupIds = g.duplicates.map((d) => d._id);
    report.groups.push({ key: g.key, keeper: g.keeper.name, removed: g.duplicates.map((d) => d.name) });
    report.removed += dupIds.length;
    if (dryRun) continue;

    const moved = await store.repoint(dupIds, g.keeper._id);
    for (const [k, v] of Object.entries(moved || {})) report.repointed[k] = (report.repointed[k] || 0) + v;
    if (purge) await store.purge(dupIds);
    else await store.hide(dupIds, g.keeper._id);
    log(`Merged ${g.duplicates.map((d) => `"${d.name}"`).join(', ')} into "${g.keeper.name}"`);
  }
  return report;
}
