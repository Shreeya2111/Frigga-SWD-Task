const { test } = require('node:test');
const assert = require('node:assert');
const { normalise, jaccard, findSimilar } = require('../src/utils/similarity');

test('normalise lowercases and keeps each word once', () => {
  assert.deepStrictEqual(normalise('Error: ERROR failed, failed!'), ['error', 'failed']);
  assert.deepStrictEqual(normalise("Can't connect"), ['cant', 'connect']);
});

test('normalise removes file paths, line numbers and hex values', () => {
  const message = [
    'TypeError at run (C:\\app\\src\\index.js:10:5)',
    'at /usr/lib/node/loader:3',
    'at ./src/db and node_modules/express/lib',
    "in 'app.js:7:2'. See http://example.com/help",
    'line 42, column 7, <anonymous>:1:9',
    'address 0x7FFEE4 id 507f1f77bcf86cd799439011',
  ].join('\n');

  assert.deepStrictEqual(normalise(message), [
    'typeerror', 'at', 'run', 'and', 'in', 'see', 'anonymous', 'address', 'id',
  ]);
});

test('normalise keeps other numbers and ordinary words', () => {
  assert.deepStrictEqual(normalise('status 500 read/write deadbeef'), [
    'status', '500', 'read', 'write', 'deadbeef',
  ]);
});

test('normalise handles empty and very long messages', () => {
  assert.deepStrictEqual(normalise(''), []);
  assert.deepStrictEqual(normalise(undefined), []);

  const start = Date.now();
  for (const piece of ['.', ':1', 'line ', '/', 'a1', '.js:1']) {
    normalise(`${piece.repeat(50000)}x`);
  }
  assert.ok(Date.now() - start < 2000);
});

test('jaccard divides shared words by total unique words', () => {
  assert.strictEqual(jaccard(['a', 'b', 'c'], ['b', 'c', 'd']), 0.5);
  assert.strictEqual(jaccard(['a'], ['a']), 1);
  assert.strictEqual(jaccard([], []), 0);
});

test('findSimilar excludes itself, applies 0.3 and returns the best 3', () => {
  const words = 'a b c d e f g h i j';
  const make = (id, errorMessage) => ({ _id: id, title: id, errorMessage, rootCause: 'r', fixNote: 'f' });

  const result = findSimilar(make('self', words), [
    make('self', words),
    make('at-limit', 'a b c'), // 0.3
    make('below', 'a b'), // 0.2
    make('half', 'a b c d e'), // 0.5
    make('same', words), // 1
    make('most', 'a b c d e f g h'), // 0.8
    make('empty', ''),
  ]);

  assert.deepStrictEqual(result.map((match) => match._id), ['same', 'most', 'half']);
  assert.deepStrictEqual(result[0], { _id: 'same', title: 'same', score: 1, rootCause: 'r', fixNote: 'f' });
  assert.strictEqual(findSimilar(make('self', words), [make('at-limit', 'a b c')]).length, 1);
  assert.deepStrictEqual(findSimilar(make('self', 'app.js:1:2'), [make('x', words)]), []);
});
