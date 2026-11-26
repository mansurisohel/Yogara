import mongoose from 'mongoose';
import { findStaleUniqueIndexes } from './indexRules.js';

/** Drops stale unique indexes from every registered model's collection. Never throws. */
export async function dropStaleUniqueIndexes() {
  const dropped = [];
  for (const modelName of mongoose.modelNames()) {
    const model = mongoose.model(modelName);
    let indexes;
    try {
      indexes = await model.collection.indexes();
    } catch {
      continue; // collection doesn't exist yet
    }
    const hasPath = (root) => root === '_id' || model.schema.pathType(root) !== 'adhocOrUndefined';
    for (const idx of findStaleUniqueIndexes(indexes, hasPath)) {
      try {
        await model.collection.dropIndex(idx.name);
        dropped.push(`${model.collection.collectionName}.${idx.name}`);
        console.warn(`🧹 Dropped stale unique index "${idx.name}" on ${model.collection.collectionName} (its field is no longer in the schema).`);
      } catch (err) {
        console.error(`Could not drop stale index ${idx.name}:`, err.message);
      }
    }
  }
  return dropped;
}
