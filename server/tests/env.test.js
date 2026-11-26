import test from 'node:test';
import assert from 'node:assert/strict';
import { validateEnv, maskMongoUri } from '../src/config/envValidation.js';

const good = {
  NODE_ENV: 'development',
  MONGODB_URI: 'mongodb+srv://yogi:pa55@cluster0.abcde.mongodb.net/yogara?retryWrites=true&w=majority',
  JWT_SECRET: 'a'.repeat(64),
  JWT_REFRESH_SECRET: 'b'.repeat(64),
};

test('a complete configuration is valid and has no insecure defaults', () => {
  const { errors, values } = validateEnv(good);
  assert.deepEqual(errors, []);
  assert.equal(values.JWT_SECRET, good.JWT_SECRET);
  assert.equal(values.JWT_EXPIRE, '15m');
});

test('missing JWT secrets are errors in every environment (no fallback)', () => {
  for (const NODE_ENV of ['development', 'production', 'test']) {
    const { errors } = validateEnv({ ...good, NODE_ENV, JWT_SECRET: '', JWT_REFRESH_SECRET: undefined });
    assert.equal(errors.filter((e) => /JWT_(REFRESH_)?SECRET is not set/.test(e)).length, 2);
  }
});

test('placeholder, short and duplicated secrets are rejected', () => {
  assert.ok(validateEnv({ ...good, JWT_SECRET: 'your_jwt_secret_here_please_change_it_now' }).errors.some((e) => /placeholder/.test(e)));
  assert.ok(validateEnv({ ...good, JWT_SECRET: 'short' }).errors.some((e) => /too short/.test(e)));
  assert.ok(validateEnv({ ...good, JWT_REFRESH_SECRET: good.JWT_SECRET }).errors.some((e) => /must be different/.test(e)));
});

test('MONGODB_URI is required and placeholders are caught', () => {
  assert.ok(validateEnv({ ...good, MONGODB_URI: '' }).errors.some((e) => /MONGODB_URI is not set/.test(e)));
  assert.ok(validateEnv({ ...good, MONGODB_URI: 'mongodb+srv://<user>:<password>@c.mongodb.net/y' }).errors.some((e) => /placeholder/.test(e)));
  assert.ok(validateEnv({ ...good, MONGODB_URI: 'http://nope' }).errors.some((e) => /must start with/.test(e)));
});

test('localhost MongoDB: warning in development, hard error in production', () => {
  const local = 'mongodb://localhost:27017/yogara';
  const dev = validateEnv({ ...good, MONGODB_URI: local });
  assert.equal(dev.errors.length, 0);
  assert.ok(dev.warnings.some((w) => /local MongoDB/.test(w)));
  const prod = validateEnv({ ...good, NODE_ENV: 'production', MONGODB_URI: local });
  assert.ok(prod.errors.some((e) => /localhost/.test(e)));
  assert.ok(validateEnv({ ...good, NODE_ENV: 'production', MONGODB_URI: 'mongodb://127.0.0.1/y' }).errors.length > 0);
});

test('CLIENT_URL accepts a comma-separated list and strips trailing slashes', () => {
  const { values } = validateEnv({ ...good, CLIENT_URL: 'https://a.app/, https://b.app' });
  assert.deepEqual(values.CLIENT_URLS, ['https://a.app', 'https://b.app']);
});

test('passwords are masked before a URI is logged', () => {
  assert.equal(maskMongoUri('mongodb+srv://yogi:s3cret@c.mongodb.net/y'), 'mongodb+srv://yogi:****@c.mongodb.net/y');
});
