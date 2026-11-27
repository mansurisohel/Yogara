# Yogara — what changed and why

## 1. "An account with this slug already exists"
- **Cause:** that message was produced for *any* MongoDB duplicate-key error. Session generation writes no slug, so the
  failing write was a stale unique index left in the database by an older schema (Mongoose never removes indexes; MongoDB
  indexes a missing field as `null`, so the second document collides).
- **Fix:** stale *unique* indexes not declared in any schema are dropped on server start (`src/utils/indexes.js`).
  Run `npm run db:indexes` to see them, `npm run db:indexes -- --fix` to drop them manually.
  Duplicate errors now say "That record already exists" and log the real collection/index. Only a duplicate email says "account".
- **Please confirm** on your database: `npm run db:indexes`. If it reports nothing, send the server log line starting `[duplicate key]`.

## 2. Levels (server is the authority)
| Level | Unlocks after |
|---|---|
| 1 Beginner | always |
| 2 Intermediate | 5 qualifying sessions |
| 3 Advanced | 15 qualifying sessions |

Thresholds live in `server/src/config/constants.js` (`PROGRESSION_TIERS`).
- A session *qualifies* if the user spent >= 50% of its planned time (server clock). Shorter sessions are saved but earn no XP/streak/unlock.
- Locked levels return `403 LEVEL_LOCKED` on `/sessions/generate`, `/sessions/:id/start`, and `PUT /users/me`.
  The assessment is validated; answering "advanced" is stored as beginner. Defaults are capped at the unlocked level.
- Levels never go down. "Clear history" resets to Level 1.
- Accounts that existed before this change keep their saved level (set on first access). New accounts start at Level 1.
- `GET /api/progression` returns lock state, requirements and progress.

## 3. Session start/complete hardening
- `/start` checks the session exists, is yours (or a template) and is at an unlocked level; a refresh resumes the open attempt.
- `/complete` validates input. The player no longer runs a session that failed to register its start
  (previously it posted completion to the wrong id and silently lost progress).

## 4. Client
- Dashboard: locked options in the level selector, requirement hint, "Your practice level" card, real server badges in Achievements.
- Profile / Assessment: locked levels shown; assessment explains everyone starts at Level 1.
- Completion page: shows unlocked levels and a "too short to count" notice.
- Landing page (`/`): no notification bell / user menu / toasts; auth-aware "Dashboard" button (header from `sm` up, hero, closing CTA);
  signed-out users go to login and return to the dashboard; footer no longer lists dashboard pages; "7 session types".
- Yoga Library: all 31 poses verified to use the matching photo from `public/images/poses`; oversized photos resized (8.8 MB -> 4.4 MB, same filenames).

## Verifying
```
cd server && npm test                       # 61 tests
cd server && node scripts/verify-flow.mjs   # live API checks (server must be running)
cd client && npm test                       # 25 tests
```
