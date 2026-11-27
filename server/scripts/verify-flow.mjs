// End-to-end check of the level / session flow against a RUNNING server.
//   node scripts/verify-flow.mjs            (uses BASE=http://localhost:5000, MONGODB_URI from .env)
import 'dotenv/config';
import mongoose from 'mongoose';

const BASE = process.env.BASE || 'http://localhost:5000';
const DB = process.env.MONGODB_URI;
let pass = 0, fail = 0;
const check = (name, ok, extra = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '   <-- ' + extra}`); };

async function call(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body ? JSON.stringify(body) : undefined });
  let json = null; try { json = await res.json(); } catch {}
  return { status: res.status, body: json, data: json?.data };
}
async function newUser(tag) {
  const email = `${tag}${Date.now()}${Math.floor(Math.random() * 1e4)}@test.dev`;
  const r = await call('POST', '/api/auth/register', { body: { name: 'Verify User', email, password: 'secret123' } });
  return { email, id: r.data.user._id, token: r.data.accessToken, user: r.data.user };
}
await mongoose.connect(DB);
const UserSession = mongoose.connection.collection('usersessions');
const Users = mongoose.connection.collection('users');
const oid = (s) => new mongoose.Types.ObjectId(s);

/** Generate -> start -> (pretend `minutesAgo` passed) -> complete. */
async function practise(u, { minutesAgo = 0, body = { time: 5, difficulty: 'beginner' } } = {}) {
  const g = await call('POST', '/api/sessions/generate', { token: u.token, body });
  const sid = g.data.session._id;
  const s = await call('POST', `/api/sessions/${sid}/start`, { token: u.token, body: {} });
  if (minutesAgo) await UserSession.updateOne({ _id: oid(s.data._id) }, { $set: { startedAt: new Date(Date.now() - minutesAgo * 60000) } });
  const c = await call('POST', `/api/sessions/${s.data._id}/complete`, { token: u.token, body: { posesCompleted: [], posesSkipped: [] } });
  return { g, s, c };
}

console.log('\n— 1. New user starts at Level 1 —');
const u = await newUser('lvl');
let p = await call('GET', '/api/progression', { token: u.token });
check('new user: unlocked level is 1', p.data.unlockedLevel === 1 && p.data.currentKey === 'beginner', JSON.stringify(p.data));
check('new user: levels 2 and 3 are locked', p.data.tiers[1].unlocked === false && p.data.tiers[2].unlocked === false);
check('new user: experience is beginner', u.user.experience === 'beginner');

console.log('\n— 2. Locked levels cannot be reached by any route —');
let r = await call('POST', '/api/sessions/generate', { token: u.token, body: { time: 10, difficulty: 'intermediate' } });
check('generate intermediate -> 403 LEVEL_LOCKED', r.status === 403 && r.body.code === 'LEVEL_LOCKED', JSON.stringify(r.body));
r = await call('POST', '/api/sessions/generate', { token: u.token, body: { time: 10, difficulty: 'advanced' } });
check('generate advanced -> 403 LEVEL_LOCKED', r.status === 403 && r.body.code === 'LEVEL_LOCKED');
r = await call('PUT', '/api/users/me', { token: u.token, body: { experience: 'advanced' } });
check('profile: saving "advanced" -> 403', r.status === 403 && r.body.code === 'LEVEL_LOCKED', r.status);
r = await call('PUT', '/api/users/me/assessment', { token: u.token, body: { experience: 'advanced', goals: ['flexibility'], preferredDuration: 10, preferredTime: 'morning', environment: 'home', sessionType: 'mixed', intensity: 'moderate' } });
check('assessment answering "advanced" is stored as beginner', r.status === 200 && r.data.experience === 'beginner', JSON.stringify(r.data?.experience));
r = await call('PUT', '/api/users/me/assessment', { token: u.token, body: { experience: 'god-mode' } });
check('assessment: invalid value rejected (400)', r.status === 400, r.status);
r = await call('GET', '/api/sessions/recommended', { token: u.token });
check('recommended session defaults to beginner', r.data?.session?.difficulty === 'beginner', r.data?.session?.difficulty);
r = await call('POST', '/api/sessions/generate', { token: u.token, body: { time: 10 } });
check('generate with no difficulty -> beginner', r.data?.session?.difficulty === 'beginner');

console.log('\n— 3. Generation matches duration / difficulty / preferences, no duplicates —');
const usersBefore = await Users.countDocuments({ email: u.email });
let allOk = true, detail = '';
for (const [time, intensity, sessionType] of [[5, 'gentle', 'relaxation'], [10, 'moderate', 'mixed'], [15, 'moderate', 'flexibility'], [20, 'intense', 'strength'], [30, 'gentle', 'meditation'], [45, 'moderate', 'mixed']]) {
  const g = await call('POST', '/api/sessions/generate', { token: u.token, body: { time, difficulty: 'beginner', intensity, sessionType } });
  const ex = g.data?.session?.exercises || [];
  const total = ex.reduce((a, e) => a + e.duration * (e.sides || 1), 0);
  const total1 = ex.reduce((a, e) => a + e.duration, 0);
  const ok = g.status === 200 && (total === time * 60 || total1 === time * 60) && g.data.session.difficulty === 'beginner';
  if (!ok) { allOk = false; detail += ` [${time}m -> ${total1}s/${total}s status ${g.status}]`; }
}
check('6 sessions: every one sums to the requested minutes and is beginner', allOk, detail);
let again = true;
for (let i = 0; i < 6; i++) { const g = await call('POST', '/api/sessions/generate', { token: u.token, body: { time: 10, difficulty: 'beginner' } }); if (g.status !== 200) again = false; }
check('generating repeatedly never errors (no duplicate-slug error)', again);
check('still exactly one user record for this account', (await Users.countDocuments({ email: u.email })) === usersBefore && usersBefore === 1);

console.log('\n— 4. Start / complete —');
const g1 = await call('POST', '/api/sessions/generate', { token: u.token, body: { time: 10, difficulty: 'beginner' } });
const sid = g1.data.session._id;
r = await call('POST', '/api/sessions/not-an-id/start', { token: u.token, body: {} });
check('start with bad id -> 404', r.status === 404, r.status);
const other = await newUser('other');
r = await call('POST', `/api/sessions/${sid}/start`, { token: other.token, body: {} });
check("cannot start someone else's session (404)", r.status === 404, r.status);
const st = await call('POST', `/api/sessions/${sid}/start`, { token: u.token, body: {} });
const st2 = await call('POST', `/api/sessions/${sid}/start`, { token: u.token, body: {} });
check('start works; a refresh resumes the same attempt', st.status === 200 && st2.data._id === st.data._id && st2.body.resumed === true);
r = await call('POST', `/api/sessions/${sid}/complete`, { token: u.token, body: {} });
check('completing with the YogaSession id (old client bug) -> 404, not a crash', r.status === 404, r.status);
r = await call('POST', `/api/sessions/${st.data._id}/complete`, { token: u.token, body: { rating: 99 } });
check('complete: invalid payload rejected (400)', r.status === 400, r.status);
r = await call('POST', `/api/sessions/${st.data._id}/complete`, { token: u.token, body: { posesCompleted: [], posesSkipped: [] } });
check('instant completion is saved but earns 0 XP and does not qualify', r.status === 200 && r.body.qualified === false && r.data.xpEarned === 0, JSON.stringify({ q: r.body.qualified, xp: r.data?.xpEarned }));
r = await call('POST', `/api/sessions/${st.data._id}/complete`, { token: u.token, body: {} });
check('completing twice is idempotent', r.status === 200 && /already/i.test(r.body.message || ''));

console.log('\n— 5. Anti-farming: scripted instant sessions cannot unlock levels —');
for (let i = 0; i < 8; i++) await practise(u);
p = await call('GET', '/api/progression', { token: u.token });
check('9 instant sessions -> still Level 1, 0 qualifying', p.data.unlockedLevel === 1 && p.data.qualifyingSessions === 0, JSON.stringify({ l: p.data.unlockedLevel, q: p.data.qualifyingSessions }));
r = await call('GET', '/api/users/me', { token: u.token });
check('...and XP stayed at 0', (r.data.gamification?.xp || 0) === 0, r.data.gamification?.xp);

console.log('\n— 6. Real practice unlocks Level 2, then Level 3 —');
let last;
for (let i = 1; i <= 4; i++) last = await practise(u, { minutesAgo: 20 });
check('4 qualifying sessions: earns XP', last.c.data.xpEarned > 0, last.c.data.xpEarned);
p = await call('GET', '/api/progression', { token: u.token });
check('4 qualifying sessions -> Intermediate still locked (1 to go)', p.data.unlockedLevel === 1 && p.data.next.remainingSessions === 1, JSON.stringify(p.data.next));
last = await practise(u, { minutesAgo: 20 });
check('5th qualifying session reports levelsUnlocked: Intermediate', last.c.body.levelsUnlocked?.[0]?.key === 'intermediate', JSON.stringify(last.c.body.levelsUnlocked));
r = await call('POST', '/api/sessions/generate', { token: u.token, body: { time: 10, difficulty: 'intermediate' } });
check('intermediate session can now be generated and matches', r.status === 200 && r.data.session.difficulty === 'intermediate', r.status);
r = await call('POST', '/api/sessions/generate', { token: u.token, body: { time: 10, difficulty: 'advanced' } });
check('advanced is still locked', r.status === 403);
for (let i = 0; i < 10; i++) last = await practise(u, { minutesAgo: 20, body: { time: 5, difficulty: i % 2 ? 'intermediate' : 'beginner' } });
check('15th qualifying session unlocks Advanced', last.c.body.levelsUnlocked?.[0]?.key === 'advanced' || (await call('GET', '/api/progression', { token: u.token })).data.unlockedLevel === 3);
r = await call('POST', '/api/sessions/generate', { token: u.token, body: { time: 15, difficulty: 'advanced', intensity: 'intense' } });
check('advanced session generated', r.status === 200 && r.data.session.difficulty === 'advanced');
// started session above level can't be opened: create an advanced session as another user is impossible, so test via clear-history reset below

console.log('\n— 7. Persistence across logout / login / refresh —');
const login = await call('POST', '/api/auth/login', { body: { email: u.email, password: 'secret123' } });
const t2 = login.data.accessToken;
p = await call('GET', '/api/progression', { token: t2 });
const me = await call('GET', '/api/users/me', { token: t2 });
const completedInDb = await UserSession.countDocuments({ user: oid(u.id), status: 'completed' });
check('after re-login: still Level 3 / Advanced', p.data.unlockedLevel === 3 && me.data.progression.unlockedLevel === 3);
check('after re-login: completed sessions + qualifying count are consistent', completedInDb === 24 && p.data.qualifyingSessions === 15, JSON.stringify({ completed: completedInDb, q: p.data.qualifyingSessions }));
check('XP level is persisted', me.data.gamification.xp > 0 && me.data.gamification.totalSessions === 15, JSON.stringify(me.data.gamification));

console.log('\n— 8. Existing (pre-feature) accounts keep their saved level —');
const legacyAdv = await newUser('legacy-adv');
await Users.updateOne({ _id: oid(legacyAdv.id) }, { $unset: { progression: '' }, $set: { experience: 'advanced', assessmentCompleted: true } });
p = await call('GET', '/api/progression', { token: legacyAdv.token });
check('legacy user saved as Advanced (assessed) keeps Advanced', p.data.unlockedLevel === 3, p.data.unlockedLevel);
const legacyBlank = await newUser('legacy-blank');
await Users.updateOne({ _id: oid(legacyBlank.id) }, { $unset: { progression: '' }, $set: { experience: '' } });
p = await call('GET', '/api/progression', { token: legacyBlank.token });
check('legacy user with nothing saved is Level 1', p.data.unlockedLevel === 1);
const legacyMid = await newUser('legacy-mid');
await Users.updateOne({ _id: oid(legacyMid.id) }, { $unset: { progression: '' }, $set: { experience: 'intermediate', assessmentCompleted: true } });
await call('GET', '/api/users/me', { token: legacyMid.token });
r = await call('POST', '/api/sessions/generate', { token: legacyMid.token, body: { time: 10, difficulty: 'intermediate' } });
const r2 = await call('POST', '/api/sessions/generate', { token: legacyMid.token, body: { time: 10, difficulty: 'advanced' } });
check('legacy Intermediate user: intermediate OK, advanced locked', r.status === 200 && r2.status === 403);

console.log('\n— 9. Clear history = fresh start at Level 1 —');
r = await call('DELETE', '/api/users/me/history', { token: t2 });
p = await call('GET', '/api/progression', { token: t2 });
check('after clearing history: back to Level 1', p.data.unlockedLevel === 1 && p.data.qualifyingSessions === 0, JSON.stringify(p.data.unlockedLevel));

console.log(`\n${fail === 0 ? '✅' : '❌'}  ${pass} passed, ${fail} failed`);
await mongoose.disconnect();
process.exit(fail ? 1 : 0);
