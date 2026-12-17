// API tests. The database calls are stubbed, so no MongoDB is needed.
const { test, before, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');
const { Bug } = require('../src/models/Bug');

const ID = '507f1f77bcf86cd799439011';
let server;
let baseUrl;
let stored; // the bug that "is in the database"

before(async () => {
  server = app.listen(0); // any free port
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://localhost:${server.address().port}/api/bugs`;

  // Saving only validates; finding returns the stored bug
  async function fakeSave() {
    await this.validate();
    return this;
  }
  mock.method(Bug.prototype, 'save', fakeSave); // used by update
  mock.method(Bug.prototype, '$save', fakeSave); // used by Bug.create
  mock.method(Bug, 'findById', async () => (stored ? Bug.hydrate({ ...stored }) : null));
});

after(() => server.close());

beforeEach(() => {
  stored = { _id: ID, title: 'Crash', description: 'App crashes', severity: 'low', status: 'Open' };
});

async function send(method, path, body) {
  const response = await fetch(baseUrl + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

test('create uses the defaults and ignores fixedAt', async () => {
  const res = await send('POST', '', { title: 'A', description: 'B', fixedAt: '2020-01-01' });
  assert.strictEqual(res.status, 201);
  assert.strictEqual(res.body.status, 'Open');
  assert.strictEqual(res.body.severity, 'medium');
  assert.strictEqual(res.body.fixedAt, null);
});

test('create rejects missing fields, bad severity and a later status', async () => {
  const missing = await send('POST', '', { severity: 'urgent' });
  assert.strictEqual(missing.status, 400);
  assert.deepStrictEqual(Object.keys(missing.body.details).sort(), ['description', 'severity', 'title']);

  const later = await send('POST', '', { title: 'A', description: 'B', status: 'Fixed' });
  assert.strictEqual(later.status, 400);
});

test('status cannot skip a step or go back', async () => {
  const skip = await send('PATCH', `/${ID}`, { status: 'Fixed', rootCause: 'r', fixNote: 'f' });
  assert.strictEqual(skip.status, 400);

  stored.status = 'Investigating';
  const back = await send('PATCH', `/${ID}`, { status: 'Open' });
  assert.strictEqual(back.status, 400);
});

test('Fixed requires rootCause and fixNote, and sets fixedAt', async () => {
  stored.status = 'Investigating';

  const without = await send('PATCH', `/${ID}`, { status: 'Fixed', rootCause: '   ' });
  assert.strictEqual(without.status, 400);
  assert.deepStrictEqual(Object.keys(without.body.details).sort(), ['fixNote', 'rootCause']);

  const ok = await send('PATCH', `/${ID}`, { status: 'Fixed', rootCause: 'r', fixNote: 'f' });
  assert.strictEqual(ok.status, 200);
  assert.ok(ok.body.fixedAt);
});

test('Verified requires testNote, and notes cannot be blanked', async () => {
  Object.assign(stored, { status: 'Fixed', rootCause: 'r', fixNote: 'f' });

  const without = await send('PATCH', `/${ID}`, { status: 'Verified' });
  assert.strictEqual(without.status, 400);

  const blanked = await send('PATCH', `/${ID}`, { rootCause: '' });
  assert.strictEqual(blanked.status, 400);

  const ok = await send('PATCH', `/${ID}`, { status: 'Verified', testNote: 't' });
  assert.strictEqual(ok.status, 200);
});

test('bad requests get a clear error', async () => {
  assert.strictEqual((await send('PATCH', '/123', {})).status, 400);
  assert.strictEqual((await send('PATCH', `/${ID}`, '{bad json')).status, 400);
  assert.strictEqual((await send('PATCH', `/${ID}`, { severity: null })).status, 400);
  assert.strictEqual((await send('GET', '?status=Closed')).status, 400);

  stored = null;
  assert.strictEqual((await send('GET', `/${ID}`)).status, 404);
});
