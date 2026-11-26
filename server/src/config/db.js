import mongoose from 'mongoose';
import { env, maskMongoUri } from './env.js';

/**
 * Turns the driver's raw connection errors into something a person can act on.
 * The three that account for nearly every first-time Atlas failure are
 * covered explicitly: IP allowlist, credentials, and DNS/hostname.
 */
export function explainConnectionError(error) {
  const msg = String(error?.message || error);
  const lines = [`❌ MongoDB connection failed (${maskMongoUri(env.MONGODB_URI)})`, `   ${msg}`, ''];

  if (/bad auth|authentication failed|auth failed/i.test(msg)) {
    lines.push(
      '   → The username or password is wrong.',
      '     • Atlas → Database Access: confirm the database user exists and the password matches.',
      '     • If the password contains special characters (@ : / ? # %), URL-encode them in MONGODB_URI.'
    );
  } else if (/ENOTFOUND|querySrv|EAI_AGAIN|getaddrinfo/i.test(msg)) {
    lines.push(
      '   → The cluster hostname could not be resolved.',
      '     • Re-copy the connection string from Atlas → Connect → Drivers.',
      '     • Check this machine has internet/DNS access (mongodb+srv:// needs SRV DNS lookups).'
    );
  } else if (/ECONNREFUSED/i.test(msg) && /localhost|127\.0\.0\.1/.test(env.MONGODB_URI)) {
    lines.push(
      '   → Nothing is listening on the local MongoDB port. The project now uses MongoDB Atlas —',
      '     put your Atlas connection string in MONGODB_URI instead of a localhost URI.'
    );
  } else if (/Server selection timed out|ReplicaSetNoPrimary|MongoServerSelectionError|ETIMEDOUT/i.test(msg)) {
    lines.push(
      '   → The cluster is unreachable from this machine. Most often Atlas is blocking the IP address.',
      '     • Atlas → Network Access → Add IP Address. For local dev use "Add Current IP Address".',
      '     • For a hosting platform with changing IPs, allow 0.0.0.0/0 (and rely on a strong DB password),',
      '       or use the platform\'s static/outbound IPs.',
      '     • Make sure the cluster is not paused (free clusters pause after inactivity).'
    );
  }
  return lines.join('\n');
}

let listenersAttached = false;
function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;
  mongoose.connection.on('error', (err) => console.error('MongoDB connection error:', err.message));
  mongoose.connection.on('disconnected', () =>
    console.warn('MongoDB disconnected — the driver will try to reconnect automatically.')
  );
  mongoose.connection.on('reconnected', () => console.log('MongoDB reconnected.'));
}

export const connectDB = async () => {
  attachConnectionListeners();
  mongoose.set('strictQuery', true);

  try {
    const conn = await mongoose.connect(env.MONGODB_URI, {
      // Fail fast with a useful error instead of hanging for 30s on a blocked IP.
      serverSelectionTimeoutMS: 15_000,
      socketTimeoutMS: 45_000,
      maxPoolSize: 10,
    });

    const { host, name } = conn.connection;
    console.log(`📦 MongoDB connected: ${host} (database "${name}")`);

    // A URI with no database name silently uses the "test" database on Atlas.
    if (name === 'test') {
      console.warn(
        '⚠  Connected to the default "test" database. Add a database name to MONGODB_URI ' +
          '(…mongodb.net/yogara?retryWrites=true&w=majority) so Yogara data lives in its own database.'
      );
    }
    return conn;
  } catch (error) {
    console.error(explainConnectionError(error));
    process.exit(1);
  }
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
};
