# Yogara

AI-guided yoga: personalised sessions, a pose library, progress tracking and a Time Capsule of your practice.

```
yogara-demo/
├── client/   React 19 + Vite + Tailwind 4 (SPA)
└── server/   Node + Express 4 + Mongoose (MongoDB Atlas) + JWT auth
```

## Quick start (local development)

Requirements: Node 18.18+ and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

```bash
# 1. Backend
cd server
npm install
cp .env.example .env          # then edit .env — see "Configuration" below
npm run generate:secrets      # prints JWT_SECRET / JWT_REFRESH_SECRET — paste into .env
npm run dev                   # http://localhost:5000

# 2. Frontend (new terminal)
cd client
npm install
npm run dev                   # http://localhost:5173  (proxies /api to :5000)
```

On first start against an empty database the server seeds the pose library, badges,
challenges and journey data automatically (`AUTO_SEED=true`, only when there are **no** poses;
it never deletes or overwrites). You can also run `npm run seed` manually — it is idempotent.

## Configuration

All server configuration is read from environment variables by `server/src/config/env.js`.
There are **no fallback/default secrets anywhere in the code**; the server refuses to start and
prints exactly what is wrong if a required value is missing, still a placeholder, too short,
or (in production) points at `localhost`.

| Variable | Required | Notes |
|---|---|---|
| `MONGODB_URI` | **yes** | Atlas `mongodb+srv://…` string **including the database name** (`…mongodb.net/yogara?…`). |
| `JWT_SECRET` | **yes** | ≥ 32 chars. `npm run generate:secrets` |
| `JWT_REFRESH_SECRET` | **yes** | ≥ 32 chars and **different** from `JWT_SECRET`. |
| `JWT_EXPIRE` / `JWT_REFRESH_EXPIRE` | no | Default `15m` / `7d`. |
| `CLIENT_URL` | prod | Frontend origin(s) for CORS; comma-separate several. |
| `NODE_ENV` | prod | `production` enables stricter checks (rejects localhost DB). |
| `AUTO_SEED`, `TRUST_PROXY`, `GEMINI_API_KEY`, `CLOUDINARY_*`, `EMAIL_*` | no | See `server/.env.example`. |
| `VITE_API_URL` (client, build-time) | prod | Public URL of the API, no trailing slash, no `/api`. Leave empty locally. |

> `.env` files are git-ignored. Never commit real secrets. If a secret was ever committed or
> shared, generate a new one — rotating a JWT secret simply signs everyone out once.

## MongoDB Atlas setup

1. Atlas → **Database Access** → add a database user (username + password).
2. Atlas → **Network Access** → add your IP (local dev) and your host's outbound IPs, or `0.0.0.0/0`
   for platforms with changing IPs (rely on a strong DB password).
3. Atlas → **Connect → Drivers** → copy the connection string, replace `<db_password>`
   (URL-encode special characters) and add the DB name: `…mongodb.net/yogara?retryWrites=true&w=majority`.
4. Put it in `server/.env` as `MONGODB_URI`.

### Bringing your existing local data across (optional)

A new Atlas database starts empty (reference data is auto-seeded, but **users and session history
are not**). To keep what is in your local MongoDB:

```bash
mongodump    --uri="mongodb://localhost:27017/yogara" --out=./yogara-dump
mongorestore --uri="<your Atlas URI>" --nsFrom="yogara.*" --nsTo="yogara.*" ./yogara-dump
```

Users who existed before this update must **log in once more** (token format and secrets changed).
Nothing else about their data changes.

## Deployment

**Backend (Render / Railway / Fly / Heroku)** — start command `npm start`, root `server/`.
Add the environment variables **in the host's dashboard** (not a `.env` file):

| Host | Where |
|---|---|
| Render | Service → **Environment** → Add Environment Variable |
| Railway | Service → **Variables** |
| Fly.io | `fly secrets set JWT_SECRET=… JWT_REFRESH_SECRET=… MONGODB_URI=…` |
| Heroku | **Settings → Config Vars** |

Minimum: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL`.
Use **new** secrets for production (don't reuse local ones). Health probe: `GET /api/health`
(returns 503 if the database is down).

**Frontend (Vercel / Netlify / Cloudflare Pages)** — root `client/`, build `npm run build`, output `dist`.
Set `VITE_API_URL=https://<your-api-host>` in the host's build environment and redeploy.
SPA rewrites are included (`vercel.json`, `public/_redirects`) so refreshing `/time-capsule` etc. works.

## Authentication model

* Short-lived **access token** (15 min) + **refresh token** (7 d), both JWT (HS256, pinned algorithm).
* Refresh tokens are stored **hashed**, per device (up to 10), and **rotated** on every refresh with a
  60-second grace window so two tabs refreshing together don't log each other out.
* The client refreshes silently (one shared request for any number of concurrent calls), shows your
  cached profile instantly on reload, and signs you out **only** when the server definitively rejects
  the session — never because of a network blip, `5xx` or rate limit.
* Logout revokes that device's token; **Sign out of all devices** and password change/reset revoke the rest.
* Login/register are rate-limited on *failed* attempts only; token refresh has its own looser limit.

## Session generation

`server/src/services/sessionPlanner.js` builds sessions from your chosen **duration, level, intensity,
focus and environment**.

* **7 to 9 poses, never more.** 5-10 min → 7 poses, 11-20 min → 8, longer → 9. A longer session means longer
  holds, not more poses (long holds are coached with a breath count).
* **No duplicates.** Every pose appears once. A pose practised on both sides is a single entry
  (`side: "both"`); the player gives the first half of its time to the right side and the second half to the left.
* **Exact duration.** Hold lengths always add up to precisely the chosen time (Savasana ≈ 10%, the rest shared by
  pose type, difficulty vs. your level, position in the flow and how well the pose matches your goal and mood).
* **Structure:** warm-up (2) → main practice (3-4, ordered standing → balance → floor → inversions, spread across
  pose families, at most two two-sided poses) → a Child's-pose rest in the middle of 20+ min sessions → cooldown
  ending in Savasana. Beginner uses beginner poses only; recently practised poses are used less often.
* `validatePlan()` re-checks count, duplicates and total before anything is saved. If the library has fewer eligible
  poses than the target, the plan is shorter rather than repeating a pose.

## Pose images

`client/public/images/poses` is the single source of truth for pose photos. A small Vite plugin
(`client/vite-plugins/poseImages.js`) lists that folder and `poseImageMatcher.js` pairs each pose with
its photo by slug, name or Sanskrit name (so `Warrior 2`, `Downward Dog` or `Tadasana` all resolve).
To add a pose photo, drop a correctly named file in the folder (e.g. `crow-pose.jpg`), no code change.
A pose with no photo shows the neutral Yogara placeholder; it never borrows another pose's picture.
The folder always wins over a stale `imageUrl` stored in the database.

### Image performance

Run `python3 scripts/optimize_images.py` (needs `pip install pillow`) from `client/` after adding or replacing photos.
It shrinks the originals (no pose photo is bigger than ~600 KB; some used to be 7 MB), writes WebP copies at several
widths into `optimized/`, and writes `optimized/manifest.json` with each photo's size and a tiny blurred placeholder.
The app then loads a ~10 KB card image instead of the full photo, shows the blurred placeholder instantly, lazy-loads
off-screen images, and shows photos whole (blurred backdrop) instead of cropping them when the frame's shape doesn't match.
Hashed build files and images are cached long-term (`vercel.json`, `public/_headers`). The pose library API sends a
compact `?view=card` list, gzip-compresses responses, caches for a minute server-side and in the browser, and the client
shares one cached copy between the Library, landing page and pose pages.

## Notifications

Server-backed (`/api/notifications`), shown in the header bell on every signed-in page with a live
unread badge, toasts for new arrivals, mark-read / delete / clear, and optimistic updates.
The app polls the unread count about every 45 seconds while the tab is visible and again when you return to it.
Sources: reminders at your preferred practice time (in your timezone), streak-at-risk, "welcome back",
a tip every third day, plus event notifications (level-ups, session milestones, streak milestones, journey
unlocks, badges). Every notification has an idempotency key, so nothing is ever duplicated. They expire after 60 days.

## Yoga Journey

`GET /api/journey/overview` powers the page: level and XP progress, journey stages (unlock automatically when
both XP and session requirements are met), milestones, badges, a 12-week activity heatmap, weekly minutes and
recent practice. Badges are awarded automatically after each completed session. Streaks and "today" use
your own timezone, and a streak you let lapse is shown as 0 rather than a stale number.

## Practice levels

Every new account starts at **Level 1 · Beginner**. Higher levels are earned, and both requirements must be met:

| Level | Requirement |
|---|---|
| 1 · Beginner | always unlocked |
| 2 · Intermediate | 10 completed sessions **and** 300 XP |
| 3 · Advanced | 30 completed sessions **and** 1,000 XP |

The unlocked level is stored on the server (`user.progression.unlockedLevel`), only ever goes up, and no API accepts
it from the client. It is enforced on the backend everywhere a level is used: generating a session, starting a session,
saving your profile, and the onboarding assessment (a self-reported "Advanced" is saved but capped at what you have
unlocked). Locked levels return `403 LEVEL_LOCKED` with a message saying what is still needed. Accounts that existed
before levels were introduced keep the level they were already practising at. "Start fresh" resets you to Level 1.
The tiers are defined in `server/src/services/levelRules.js`. The XP ladder (Seedling, Sprout, ...) is shown as **Rank**.

## Troubleshooting

**"This slug is already in use" / duplicate-key error when generating a session.** Generated sessions have no
`slug`. This error means MongoDB still holds a unique `slug` index from an older version of the schema, so every new
session collides on `slug: null`. The server now drops such stale unique indexes on start-up (and retries once if one
is hit while generating). To do it by hand: `cd server && npm run db:repair`.

## Session timing

Sessions are built around a fixed **number of steps** that depends on the length you choose, so they never turn
into a rushed parade of poses:

| Length | Steps | Typical hold |
|---|---|---|
| 5 min | 6 | 40–60 s |
| 10 min | 8 | 50–110 s |
| 15 min | 8 | 75–170 s |
| 20 min | 8 | 90–210 s |
| 30 / 45 / 60 min | 14 / 20 / 26 | longer sessions add steps gradually |

A step is one timed pose, and a pose practised on both sides counts as two (right, then left). The structure is
warm-up (opening breath + gentle mobiliser) → main practice → cooldown → closing relaxation. Because fewer steps
mean longer holds, longer sessions prefer slow floor-based poses that are naturally held for a couple of minutes,
and each kind of pose has its own sensible maximum. Durations always add up to exactly the time you chose,
left and right sides get equal time, no pose is shorter than 30 s, and a pose is never repeated in a session
of up to 20 minutes. Level decides which poses are eligible; the structure is in `structureFor()` in
`server/src/services/sessionPlanner.js`.

## Duplicate poses

Poses are matched by **identity**, not just name: `"Happy Baby Pose (60 seconds)"`, `"Seated Cat-Cow"`,
`"Equal Breathing"` and similar variants are recognised as poses already in the library
(`server/src/services/poseIdentity.js`). The library API never returns duplicates, a pose can't be picked twice in a
session, the admin API refuses to create one (`409 DUPLICATE_POSE`), and the server hides existing duplicates on
start-up (the official entry is kept; sessions and history are re-pointed to it first). To preview or do it by hand:
`npm run db:dedupe -- --dry-run`, `npm run db:dedupe`, and `npm run db:dedupe -- --purge` to delete them for good.

## Journey

Destinations unlock strictly in order (Rishikesh → Himalayas → Mysore → Kerala → Tamil Nadu), each needing both
XP and sessions. Journey progress counts from a **baseline**: "Restart journey" on the Journey page (or
`npm run db:reset-journey -- --email you@example.com`) moves it to your current totals, so the road starts again at
Rishikesh while XP, rank, badges and history are kept. The destination text and unlock criteria come from
`server/src/seed/catalog.js` and are brought back in line once per `JOURNEY_CONTENT_VERSION`.

## Tests


```bash
cd server && npm test      # session planner & timing, levels & progression (incl. service-level), env, refresh tokens, notifications, journey, stale-index repair
cd client && npm test      # library filtering, pose-image matching, time helpers, journey UI helpers
```
