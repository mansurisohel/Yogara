import test from 'node:test';
import assert from 'node:assert/strict';
import { findStaleUniqueIndexes } from '../src/config/indexRules.js';

const has = (...fields) => (root) => fields.includes(root);

test('a leftover unique slug index is flagged when the schema has no slug', () => {
  const indexes = [
    { name: '_id_', key: { _id: 1 }, unique: true },
    { name: 'slug_1', key: { slug: 1 }, unique: true },
    { name: 'generatedFor_1', key: { generatedFor: 1 } },
  ];
  assert.deepEqual(findStaleUniqueIndexes(indexes, has('_id', 'generatedFor', 'title')).map((i) => i.name), ['slug_1']);
});

test('current unique indexes (email, user+key, nested subdocument paths) are never touched', () => {
  const indexes = [
    { name: 'email_1', key: { email: 1 }, unique: true },
    { name: 'user_1_key_1', key: { user: 1, key: 1 }, unique: true },
    { name: 'refreshTokens.tokenHash_1', key: { 'refreshTokens.tokenHash': 1 }, unique: true },
  ];
  assert.deepEqual(findStaleUniqueIndexes(indexes, has('email', 'user', 'key', 'refreshTokens')), []);
});

test('non-unique stale indexes are left alone (harmless), and _id is always safe', () => {
  const indexes = [{ name: 'old_1', key: { old: 1 } }, { name: '_id_', key: { _id: 1 }, unique: true }];
  assert.deepEqual(findStaleUniqueIndexes(indexes, has()), []);
});

test('a compound unique index with one removed field is stale', () => {
  const indexes = [{ name: 'user_1_slug_1', key: { user: 1, slug: 1 }, unique: true }];
  assert.equal(findStaleUniqueIndexes(indexes, has('user')).length, 1);
});
