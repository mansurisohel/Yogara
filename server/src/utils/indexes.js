import mongoose from 'mongoose';

/**
 * Find (and optionally drop) UNIQUE indexes that exist in the database but are not
 * declared by any Mongoose schema.
 *
 * Why: Mongoose only ever *adds* indexes. If an older version of a schema had
 * `unique: true` on a field (e.g. `slug`) that was later removed, the index stays in
 * MongoDB forever. MongoDB indexes a missing field as null, so the second document
 * written without that field fails with E11000 - which is how "duplicate slug" errors
 * show up on a collection whose current schema has no slug at all.
 *
 * Non-unique stale indexes are harmless and left alone.
 */
export async function reconcileIndexes({ fix = true, log = console } = {}) {
  const report = [];
  for (const Model of Object.values(mongoose.models)) {
    try {
      const existing = await Model.collection.indexes().catch((e) => {
        if (e.codeName === 'NamespaceNotFound' || e.code === 26) return [];
        throw e;
      });
      const { toDrop } = await Model.diffIndexes();
      const stale = existing.filter((i) => toDrop.includes(i.name) && i.unique && i.name !== '_id_');
      for (const idx of stale) {
        const entry = { collection: Model.collection.name, index: idx.name, key: idx.key, dropped: false };
        if (fix) {
          await Model.collection.dropIndex(idx.name);
          entry.dropped = true;
          log.warn?.(`🧹 Dropped stale unique index "${idx.name}" on "${entry.collection}" (not in schema)`);
        }
        report.push(entry);
      }
    } catch (err) {
      log.warn?.(`⚠  Could not audit indexes for ${Model.modelName}: ${err.message}`);
    }
  }
  return report;
}
