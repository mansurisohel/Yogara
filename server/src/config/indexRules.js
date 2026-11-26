/**
 * Pure: given a collection's indexes, return the UNIQUE ones that reference a
 * field the current schema no longer has.
 *
 * Why: Mongoose creates indexes but never removes them. If an older version of a
 * model had `slug: { unique: true }` and the field was later dropped, the old
 * index stays in the database. Every new document then has slug = null, and the
 * second insert fails with "E11000 duplicate key { slug: null }".
 *
 * @param {{ name: string, key: Record<string, any>, unique?: boolean }[]} indexes
 * @param {(rootPath: string) => boolean} schemaHasPath
 */
export function findStaleUniqueIndexes(indexes, schemaHasPath) {
  return indexes.filter((idx) => {
    if (idx.name === '_id_' || !idx.unique) return false;
    return Object.keys(idx.key).some((field) => !schemaHasPath(field.split('.')[0]));
  });
}
