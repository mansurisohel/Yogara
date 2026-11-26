import { fileURLToPath } from 'node:url';
import { connectDB, disconnectDB } from '../config/db.js';
import YogaPose from '../models/YogaPose.js';
import Challenge from '../models/Challenge.js';
import JourneyLocation from '../models/JourneyLocation.js';
import Badge from '../models/Badge.js';
import {
  poses, challenges, journeyLocations, badges, BILATERAL_POSES, slugify, JOURNEY_CONTENT_VERSION, OFFICIAL_POSE_NAMES,
} from './catalog.js';
import { canonicalKey } from '../services/poseIdentity.js';
import { cleanupDuplicatePoses } from '../services/poseCleanup.js';
import { mongoPoseStore } from '../services/poseStore.mongo.js';

export { OFFICIAL_POSE_NAMES };

const upsertAll = (Model, docs, key) =>
  Model.bulkWrite(docs.map((doc) => ({ updateOne: { filter: { [key]: doc[key] }, update: { $setOnInsert: doc }, upsert: true } })));

/**
 * Poses are matched by IDENTITY, not just by name: a catalogue pose is only inserted when no
 * entry with the same canonical key exists. (Matching by exact name alone is how "Happy Baby Pose"
 * ended up next to "Happy Baby Pose (60 seconds)".) Existing entries are never overwritten, so admin
 * edits and the ids that user history points at survive; only the new `bilateral` flag is backfilled.
 */
async function seedPoses() {
  const existing = await YogaPose.find().select('name bilateral').lean();
  const have = new Set(existing.map((p) => canonicalKey(p)));
  const missing = poses.filter((p) => !have.has(canonicalKey(p)));
  if (missing.length) {
    await YogaPose.bulkWrite(
      missing.map((p) => ({
        updateOne: {
          filter: { name: p.name },
          update: { $setOnInsert: { ...p, slug: slugify(p.name), bilateral: BILATERAL_POSES.has(p.name) } },
          upsert: true,
        },
      }))
    );
  }
  await YogaPose.bulkWrite(
    poses.map((p) => ({
      updateOne: { filter: { name: p.name, bilateral: { $exists: false } }, update: { $set: { bilateral: BILATERAL_POSES.has(p.name) } } },
    }))
  );
  return missing.length;
}

/**
 * Bring the shipped journey destinations (name, region, description, cultural/educational content,
 * unlock criteria, order) back in line with the catalogue ONCE per content version. Older databases
 * keep whatever an earlier seed wrote, because inserts never update; this is what restores the
 * original descriptions and criteria. Edits made after the sync are respected.
 */
export async function syncJourneyLocations() {
  let updated = 0;
  for (const loc of journeyLocations) {
    const existing = await JourneyLocation.findOne({ $or: [{ slug: loc.slug }, { name: loc.name }] }).select('contentVersion').lean();
    if (!existing) {
      await JourneyLocation.create({ ...loc, isActive: true, contentVersion: JOURNEY_CONTENT_VERSION });
      updated++;
    } else if ((existing.contentVersion || 0) < JOURNEY_CONTENT_VERSION) {
      await JourneyLocation.updateOne({ _id: existing._id }, { $set: { ...loc, isActive: true, contentVersion: JOURNEY_CONTENT_VERSION } });
      updated++;
    }
  }
  if (updated) console.log(`🗺  Journey destinations brought up to date (${updated}).`);
  return updated;
}

/** Insert any reference data that is missing. Never deletes and never overwrites existing documents. */
export async function seedReferenceData({ dedupe = true } = {}) {
  await seedPoses();
  await upsertAll(Challenge, challenges, 'title');
  await upsertAll(Badge, badges, 'name');
  await syncJourneyLocations();
  const cleanup = dedupe
    ? await cleanupDuplicatePoses(mongoPoseStore, { officialNames: OFFICIAL_POSE_NAMES, log: console.log })
    : null;

  const [p, c, j, b] = await Promise.all([
    YogaPose.countDocuments({ isActive: true }), Challenge.countDocuments(), JourneyLocation.countDocuments(), Badge.countDocuments(),
  ]);
  return { poses: p, challenges: c, journeyLocations: j, badges: b, duplicatePosesHidden: cleanup?.removed || 0 };
}

/** Called on server start: seeds only when the pose library is completely empty. */
export async function ensureReferenceData() {
  if ((await YogaPose.estimatedDocumentCount()) > 0) return false;
  console.log('🌱 Pose library is empty (new database?) — seeding reference data…');
  const counts = await seedReferenceData();
  console.log(`✅ Seeded: ${JSON.stringify(counts)}`);
  return true;
}

// `npm run seed` — safe to run repeatedly.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  (async () => {
    try {
      await connectDB();
      console.log('🌱 Seeding reference data (idempotent — nothing is deleted)…');
      const counts = await seedReferenceData();
      console.log(`🎉 Done. ${JSON.stringify(counts)}`);
      await disconnectDB();
      process.exit(0);
    } catch (error) {
      console.error('❌ Seed failed:', error);
      process.exit(1);
    }
  })();
}
