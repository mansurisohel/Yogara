#!/usr/bin/env node
/**
 * One-off database repair: drops UNIQUE indexes whose field no longer exists in the
 * current schema.  Usage:  npm run db:repair
 *
 * Fixes errors like "An account with this slug already exists" when generating a session:
 * an older version of a model had a unique `slug`, the field was later removed, but
 * MongoDB kept the index. Every new document then has slug = null and the second insert
 * collides with the first. The server also does this automatically on start-up.
 */
import '../src/config/env.js';
import '../src/models/User.js';
import '../src/models/YogaPose.js';
import '../src/models/YogaSession.js';
import '../src/models/UserSession.js';
import '../src/models/Recommendation.js';
import '../src/models/Notification.js';
import '../src/models/JourneyLocation.js';
import '../src/models/UserJourneyProgress.js';
import '../src/models/Badge.js';
import '../src/models/Challenge.js';
import '../src/models/UserChallenge.js';
import '../src/models/MoodLog.js';
import '../src/models/JournalEntry.js';
import '../src/models/AIConversation.js';
import '../src/models/PoseAnalysis.js';
import '../src/models/NewsletterSubscriber.js';
import '../src/models/ContactMessage.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { dropStaleUniqueIndexes } from '../src/config/indexes.js';

await connectDB();
const dropped = await dropStaleUniqueIndexes();
console.log(dropped.length ? `Dropped: ${dropped.join(', ')}` : 'No stale unique indexes found. Nothing to repair.');
await disconnectDB();
