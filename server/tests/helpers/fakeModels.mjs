// In-memory stand-ins for the Mongoose models used by progression/notification services.
// Supports only the query shapes those services use. Test-only.
const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
const get = (obj, path) => path.split('.').reduce((a, k) => (a == null ? undefined : a[k]), obj);
const set = (obj, path, value) => {
  const keys = path.split('.');
  let cur = obj;
  keys.slice(0, -1).forEach((k) => { cur = cur[k] ??= {}; });
  cur[keys.at(-1)] = value;
};

export const db = { users: [], sessions: [], notifications: [] };
export const resetDb = () => { db.users.length = 0; db.sessions.length = 0; db.notifications.length = 0; };

function matches(doc, filter) {
  return Object.entries(filter).every(([k, v]) => {
    if (k === '$or') return v.some((f) => matches(doc, f));
    const actual = get(doc, k);
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      if ('$exists' in v) return (actual !== undefined) === v.$exists;
      if ('$lt' in v) return actual !== undefined && actual < v.$lt;
      if ('$in' in v) return v.$in.includes(actual);
    }
    return actual === v;
  });
}

export const User = {
  findById: (id) => ({ lean: async () => clone(db.users.find((u) => u._id === id)) }),
  updateOne: async (filter, update) => {
    const doc = db.users.find((u) => matches(u, filter));
    if (!doc) return { modifiedCount: 0 };
    for (const [path, value] of Object.entries(update.$set || {})) set(doc, path, value);
    return { modifiedCount: 1 };
  },
};

export const UserSession = {
  countDocuments: async (filter) => db.sessions.filter((s) => matches(s, filter)).length,
};

export const Notification = {
  updateOne: async (filter, update, opts = {}) => {
    const existing = db.notifications.find((n) => matches(n, filter));
    if (existing) return { upsertedCount: 0 };
    if (opts.upsert) { db.notifications.push({ ...(update.$setOnInsert || {}) }); return { upsertedCount: 1 }; }
    return { upsertedCount: 0 };
  },
};

export default { User, UserSession, Notification };
