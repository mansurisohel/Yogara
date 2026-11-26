/**
 * Environment validation — pure functions only.
 *
 * Nothing in here reads `process.env` or touches the filesystem, which keeps it
 * trivially unit-testable. `env.js` is the thin wrapper that loads `.env`,
 * feeds `process.env` in here, and exits the process when there are errors.
 */

const MIN_SECRET_LENGTH = 32;

/** Values people paste from docs/examples without replacing them. */
const PLACEHOLDER_PATTERN =
  /^(<.*>|your[_-]|change[_-]?me|replace[_-]?me|secret$|password$|jwt[_-]?secret|dev(elopment)?[_-]?(secret|default)|insecure|test(ing)?$|example)/i;

const LOCAL_HOST_PATTERN = /^mongodb(\+srv)?:\/\/([^/]*@)?(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)(:|\/|\?|$)/i;

const GENERATE_HINT =
  `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`;

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/** Redacts the password in a MongoDB URI so it is safe to print. */
export function maskMongoUri(uri) {
  return String(uri || '').replace(/\/\/([^:/@\s]+):([^@\s]+)@/, '//$1:****@');
}

function validateSecret(name, value, errors) {
  if (!value) {
    errors.push(
      `${name} is not set.\n` +
        `    Generate one with:  ${GENERATE_HINT}\n` +
        `    Then add it to server/.env (local) or your host's environment variables (production).`
    );
    return;
  }
  if (PLACEHOLDER_PATTERN.test(value)) {
    errors.push(`${name} still looks like a placeholder value. Replace it with a long random string.`);
    return;
  }
  if (value.length < MIN_SECRET_LENGTH) {
    errors.push(
      `${name} is too short (${value.length} characters). Use at least ${MIN_SECRET_LENGTH}; ` +
        `the generator command above produces 128.`
    );
  }
}

function validateMongoUri(uri, isProduction, errors, warnings) {
  if (!uri) {
    errors.push(
      'MONGODB_URI is not set.\n' +
        '    Paste your MongoDB Atlas connection string, e.g.\n' +
        '    mongodb+srv://<user>:<password>@<cluster>.mongodb.net/yogara?retryWrites=true&w=majority'
    );
    return;
  }

  if (!/^mongodb(\+srv)?:\/\//i.test(uri)) {
    errors.push('MONGODB_URI must start with "mongodb://" or "mongodb+srv://".');
    return;
  }

  if (/<\s*(user|username|password|db_password|cluster)[^>]*>/i.test(uri)) {
    errors.push(
      'MONGODB_URI still contains a <placeholder>. Replace <user>/<password> with your Atlas database user ' +
        '(Atlas → Database Access) and remove the angle brackets.'
    );
    return;
  }

  if (LOCAL_HOST_PATTERN.test(uri)) {
    if (isProduction) {
      errors.push(
        'MONGODB_URI points at a local MongoDB (localhost). Production must use MongoDB Atlas ' +
          '(or another hosted MongoDB) — the deployed server cannot reach a database on your laptop.'
      );
    } else {
      warnings.push(
        'MONGODB_URI points at a local MongoDB. That works for development, but the project is set up ' +
          'for MongoDB Atlas — switch to your Atlas connection string before deploying.'
      );
    }
  }
}

function parseOrigins(raw) {
  return clean(raw)
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

/**
 * @param {Record<string, string | undefined>} source  Usually `process.env`.
 * @returns {{ errors: string[], warnings: string[], values: object }}
 */
export function validateEnv(source) {
  const errors = [];
  const warnings = [];

  const NODE_ENV = clean(source.NODE_ENV) || 'development';
  const isProduction = NODE_ENV === 'production';

  const MONGODB_URI = clean(source.MONGODB_URI);
  const JWT_SECRET = clean(source.JWT_SECRET);
  const JWT_REFRESH_SECRET = clean(source.JWT_REFRESH_SECRET);

  validateMongoUri(MONGODB_URI, isProduction, errors, warnings);
  validateSecret('JWT_SECRET', JWT_SECRET, errors);
  validateSecret('JWT_REFRESH_SECRET', JWT_REFRESH_SECRET, errors);

  if (JWT_SECRET && JWT_REFRESH_SECRET && JWT_SECRET === JWT_REFRESH_SECRET) {
    errors.push(
      'JWT_SECRET and JWT_REFRESH_SECRET must be different values. Sharing one secret lets a refresh ' +
        'token be accepted as an access token.'
    );
  }

  const CLIENT_URLS = parseOrigins(source.CLIENT_URL || 'http://localhost:5173');
  if (isProduction && CLIENT_URLS.every((u) => /localhost|127\.0\.0\.1/.test(u))) {
    warnings.push(
      'CLIENT_URL is still a localhost address. Set it to your deployed frontend URL or browsers will ' +
        'block API requests (CORS).'
    );
  }

  const port = parseInt(clean(source.PORT) || '5000', 10);
  const emailPort = parseInt(clean(source.EMAIL_PORT) || '587', 10);

  const values = {
    NODE_ENV,
    isProduction,
    PORT: Number.isFinite(port) ? port : 5000,
    MONGODB_URI,
    JWT_SECRET,
    JWT_REFRESH_SECRET,
    JWT_EXPIRE: clean(source.JWT_EXPIRE) || '15m',
    JWT_REFRESH_EXPIRE: clean(source.JWT_REFRESH_EXPIRE) || '7d',
    GEMINI_API_KEY: clean(source.GEMINI_API_KEY),
    CLOUDINARY_CLOUD_NAME: clean(source.CLOUDINARY_CLOUD_NAME),
    CLOUDINARY_API_KEY: clean(source.CLOUDINARY_API_KEY),
    CLOUDINARY_API_SECRET: clean(source.CLOUDINARY_API_SECRET),
    EMAIL_HOST: clean(source.EMAIL_HOST) || 'smtp.gmail.com',
    EMAIL_PORT: Number.isFinite(emailPort) ? emailPort : 587,
    EMAIL_USER: clean(source.EMAIL_USER),
    EMAIL_PASS: clean(source.EMAIL_PASS),
    CLIENT_URLS,
    CLIENT_URL: CLIENT_URLS[0] || 'http://localhost:5173',
    // `true` unless explicitly disabled. Only ever seeds an EMPTY pose library.
    AUTO_SEED: clean(source.AUTO_SEED).toLowerCase() !== 'false',
    // Number of reverse proxies in front of the app (Render/Railway/Heroku = 1).
    TRUST_PROXY: clean(source.TRUST_PROXY) || (isProduction ? '1' : ''),
  };

  return { errors, warnings, values };
}
