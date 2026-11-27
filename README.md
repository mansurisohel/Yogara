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
focus and environment**. Durations always add up to exactly the chosen time.

Phases: **Warm-up → Main practice (with Breathing resets for 15+ min) → Cooldown** ending in Savasana.
Beginner uses beginner poses with shorter holds; advanced prefers harder poses with longer holds.
Two-sided poses are practised right then left. Very long sessions repeat the best poses in rounds.

## Pose images

`client/public/images/poses` is the single source of truth for pose photos. A small Vite plugin
(`client/vite-plugins/poseImages.js`) lists that folder and `poseImageMatcher.js` pairs each pose with
its photo by slug, name or Sanskrit name (so `Warrior 2`, `Downward Dog` or `Tadasana` all resolve).
To add a pose photo, drop a correctly named file in the folder (e.g. `crow-pose.jpg`), no code change.
A pose with no photo shows the neutral Yogara placeholder; it never borrows another pose's picture.
The folder always wins over a stale `imageUrl` stored in the database.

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

## Session timing

Each session has one **target hold** (from level, intensity and length). Every pose gets that hold times a small,
explainable factor (pose type, difficulty vs. your level, position in the sequence, importance), then times are
fitted so they add up to exactly the chosen duration. Left and right sides always get equal time, the closing
relaxation is about 10% of the session, and no pose is shorter than 30 seconds.

## Tests


```bash
cd server && npm test      # session planner & timing balance, env, refresh tokens, dates, notifications, journey rules
cd client && npm test      # library filtering, pose-image matching, time helpers, journey UI helpers
```
