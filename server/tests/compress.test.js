import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { compress } from '../src/middleware/compress.js';
import { getCachedPoses, setCachedPoses, invalidatePoseCache, poseCacheSize } from '../src/services/poseCache.js';

function run({ accept = 'gzip, br', type = 'application/json', body, method = 'GET', headers = {} }) {
  return new Promise((resolve) => {
    const h = { 'content-type': type, ...headers };
    const res = {
      headersSent: false,
      getHeader: (k) => h[k.toLowerCase()],
      setHeader: (k, v) => { h[k.toLowerCase()] = v; },
      vary(v) { h.vary = v; },
      send(b) { resolve({ h, b }); return this; },
    };
    compress()({ headers: { 'accept-encoding': accept }, method }, res, () => res.send(body));
  });
}

test('large JSON is gzipped, with Vary and Content-Encoding', async () => {
  const body = JSON.stringify({ data: Array.from({ length: 400 }, (_, i) => ({ name: `Pose ${i}`, description: 'x'.repeat(40) })) });
  const { h, b } = await run({ body });
  assert.equal(h['content-encoding'], 'gzip');
  assert.equal(h.vary, 'Accept-Encoding');
  assert.ok(b.length < body.length / 4);
  assert.equal(zlib.gunzipSync(b).toString(), body);
});

test('small bodies, non-text types, HEAD, no gzip support and no-transform are left alone', async () => {
  const big = 'a'.repeat(5000);
  assert.equal((await run({ body: '{"a":1}' })).h['content-encoding'], undefined);
  assert.equal((await run({ body: big, type: 'image/png' })).h['content-encoding'], undefined);
  assert.equal((await run({ body: big, method: 'HEAD' })).h['content-encoding'], undefined);
  assert.equal((await run({ body: big, accept: 'identity' })).h['content-encoding'], undefined);
  assert.equal((await run({ body: big, headers: { 'cache-control': 'no-transform' } })).h['content-encoding'], undefined);
});

test('pose cache returns fresh entries, expires them, invalidates and stays bounded', () => {
  invalidatePoseCache();
  setCachedPoses('k', '{"a":1}', 1000);
  assert.equal(getCachedPoses('k', 1000 + 59_000), '{"a":1}');
  assert.equal(getCachedPoses('k', 1000 + 61_000), null);
  setCachedPoses('k2', 'x');
  invalidatePoseCache();
  assert.equal(getCachedPoses('k2'), null);
  for (let i = 0; i < 200; i++) setCachedPoses(`q${i}`, 'x');
  assert.ok(poseCacheSize() <= 50);
});
