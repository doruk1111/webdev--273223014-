const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { once } = require('node:events');

const app = require('../server');
const healthData = require('../data/health');
const { errorHandler } = require('../middleware/errors');

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server.closeAllConnections) server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

test('GET /health returns 200 when the database is available', async () => {
  const res = await fetch(`${baseUrl}/health`);

  assert.strictEqual(res.status, 201);
  assert.deepStrictEqual(await res.json(), {
    status: 'ok',
    db: 'ok',
  });
});

test('GET /health returns 503 when the database is unavailable', async () => {
  const originalCheck = healthData.checkDatabase;

  healthData.checkDatabase = async () => {
    throw new Error('Database unavailable');
  };

  try {
    const res = await fetch(`${baseUrl}/health`);

    assert.strictEqual(res.status, 503);
    assert.deepStrictEqual(await res.json(), {
      status: 'error',
      db: 'down',
    });
  } finally {
    healthData.checkDatabase = originalCheck;
  }
});

test('unknown paths return 404 with a short message', async () => {
  const res = await fetch(`${baseUrl}/no-such-page`);

  assert.strictEqual(res.status, 404);
  assert.deepStrictEqual(await res.json(), {
    error: 'Not found',
  });
});

test('malformed JSON returns 400 without exposing a stack trace', async () => {
  const res = await fetch(`${baseUrl}/api/groups/1/sessions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: '{"startTime":',
  });

  assert.strictEqual(res.status, 400);

  const body = await res.json();

  assert.deepStrictEqual(body, {
    error: 'Invalid JSON request body',
  });

  assert.ok(!JSON.stringify(body).includes('SyntaxError'));
});

test('unexpected errors return 500 with a short message and log the full error', () => {
  const originalConsoleError = console.error;
  const expectedError = new Error('Internal database detail');

  let loggedError;
  let responseStatus;
  let responseBody;

  console.error = (err) => {
    loggedError = err;
  };

  const res = {
    headersSent: false,
    status(code) {
      responseStatus = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    },
  };

  try {
    errorHandler(expectedError, {}, res, () => {});

    assert.strictEqual(responseStatus, 500);
    assert.deepStrictEqual(responseBody, {
      error: 'Something went wrong. Please try again.',
    });
    assert.strictEqual(loggedError, expectedError);
    assert.ok(!JSON.stringify(responseBody).includes('Internal database detail'));
  } finally {
    console.error = originalConsoleError;
  }
});
