#!/usr/bin/env node
/**
 * Restart a user's Yoga Journey from Rishikesh (XP, sessions, rank and badges are kept).
 *
 *   npm run db:reset-journey -- --email you@example.com
 *   npm run db:reset-journey -- --all
 *
 * Users can also do this themselves: Journey page → "Restart journey".
 */
import '../src/config/env.js';
import User from '../src/models/User.js';
import '../src/models/UserSession.js';
import '../src/models/UserChallenge.js';
import '../src/models/UserJourneyProgress.js';
import '../src/models/JourneyLocation.js';
import '../src/models/Badge.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { resetJourney } from '../src/services/achievements.service.js';

const argv = process.argv.slice(2);
const emailIdx = argv.indexOf('--email');
const email = emailIdx >= 0 ? argv[emailIdx + 1]?.trim().toLowerCase() : null;
const all = argv.includes('--all');

if (!email && !all) {
  console.error('Usage: npm run db:reset-journey -- --email you@example.com   (or --all)');
  process.exit(1);
}

await connectDB();
const users = await User.find(all ? {} : { email }).select('_id email').lean();
if (!users.length) console.error(`No user found for ${email}.`);
for (const u of users) {
  const r = await resetJourney(u._id);
  console.log(`✓ ${u.email}: journey restarted at Rishikesh (baseline ${r.xp} XP, ${r.sessions} sessions)`);
}
await disconnectDB();
