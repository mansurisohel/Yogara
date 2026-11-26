/**
 * Central, validated configuration.
 *
 * WHY THIS FILE LOADS dotenv ITSELF
 * ---------------------------------
 * ES module `import` statements are hoisted: every imported module is fully
 * evaluated *before* the importing file's own body runs. The old `server.js`
 * called `dotenv.config()` in its body, but this file (pulled in through
 * `db.js`) was evaluated first — so `process.env.JWT_SECRET` and
 * `process.env.MONGODB_URI` were still empty when they were read, and the
 * server behaved as if `.env` didn't exist (insecure fallbacks, local MongoDB).
 *
 * Loading `.env` here, at the top of the module that reads the variables,
 * guarantees the ordering no matter who imports this file first (server,
 * seed script, tests, scripts).
 *
 * Precedence: real environment variables (set by Render/Railway/Vercel/etc.)
 * always win over `.env`, because dotenv never overrides an existing variable.
 * On a host there is normally no `.env` file at all, which is fine.
 */
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateEnv, maskMongoUri } from './envValidation.js';

const SERVER_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ENV_FILE = path.join(SERVER_ROOT, '.env');

const loaded = dotenv.config({ path: ENV_FILE });
const hasEnvFile = !loaded.error;

const { errors, warnings, values } = validateEnv(process.env);

if (errors.length > 0) {
  const lines = [
    '',
    '❌ Yogara server cannot start — configuration problem(s):',
    '',
    ...errors.map((e, i) => `  ${i + 1}. ${e}`),
    '',
    hasEnvFile
      ? `  (Read ${ENV_FILE})`
      : `  No .env file found at ${ENV_FILE}.\n` +
        '  Local development:  copy server/.env.example to server/.env and fill it in.\n' +
        '  Production:         set these as environment variables in your hosting dashboard.',
    '',
  ];
  console.error(lines.join('\n'));
  process.exit(1);
}

for (const w of warnings) console.warn(`⚠  ${w}`);

export const env = Object.freeze(values);
export const isProduction = env.isProduction;
export { maskMongoUri };
