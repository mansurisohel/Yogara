// Usage:  npm run db:indexes            -> report stale unique indexes
//         npm run db:indexes -- --fix   -> drop them
import { connectDB, disconnectDB } from '../src/config/db.js';
import '../src/models/index.js';
import { reconcileIndexes } from '../src/utils/indexes.js';

const fix = process.argv.includes('--fix');
await connectDB();
const report = await reconcileIndexes({ fix });
if (!report.length) console.log('✅ No stale unique indexes found.');
for (const r of report) console.log(`${r.dropped ? 'dropped' : 'STALE  '}  ${r.collection}.${r.index}  ${JSON.stringify(r.key)}`);
if (report.length && !fix) console.log('\nRe-run with  -- --fix  to drop them (they are also dropped automatically on server start).');
await disconnectDB();
