const bcrypt = require('bcrypt');
const { OAuth2Client } = require('google-auth-library');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const db = require('../db');
const usersData = require('../data/users');
const authService = require('../services/auth');

test('AC-7: Google sign-in links an existing account without creating a duplicate', async () => {
  const email = 'ac7-google-test@example.com';
  const googleId = 'google-subject-ac7-test';

  await db.query('DELETE FROM users WHERE email = $1', [email]);

  const inserted = await db.query(
    `INSERT INTO users (email, password_hash)
     VALUES ($1, $2)
     RETURNING id`,
    [email, 'test-password-hash']
  );

  const originalUserId = inserted.rows[0].id;

  try {
    const before = await db.query(
      'SELECT COUNT(*)::int AS count FROM users'
    );

    const user = await authService.googleLogin(
      'fake-test-credential',
      async (credential) => {
        assert.equal(credential, 'fake-test-credential');

        return {
          sub: googleId,
          email,
          email_verified: true,
        };
      }
    );

    assert.ok(user);
    assert.equal(user.id, originalUserId);
    assert.equal(user.email, email);
    assert.equal(user.google_id, googleId);
    assert.equal(user.password_hash, undefined);

    const after = await db.query(
      'SELECT COUNT(*)::int AS count FROM users'
    );

    assert.equal(after.rows[0].count, before.rows[0].count);

    const linked = await db.query(
      'SELECT google_id FROM users WHERE id = $1',
      [originalUserId]
    );

    assert.equal(linked.rows[0].google_id, googleId);
  } finally {
    await db.query('DELETE FROM users WHERE id = $1', [originalUserId]);
  }
});

test('Google login rejects a missing credential', async () => {
  const user = await authService.googleLogin(null);
  assert.equal(user, null);
});

test('Google login rejects an invalid payload', async () => {
  const invalidPayloads = [
    null,
    {},
    { email: 'test@example.com', email_verified: true },
    { sub: 'google-123', email_verified: true },
    { sub: 'google-123', email: 'test@example.com', email_verified: false },
  ];

  for (const payload of invalidPayloads) {
    const user = await authService.googleLogin(
      'fake-credential',
      async () => payload
    );

    assert.equal(user, null);
  }
});

test('Google login rejects an email that does not exist', async () => {
  const user = await authService.googleLogin(
    'fake-credential',
    async () => ({
      sub: 'google-missing',
      email: 'missing-account@example.com',
      email_verified: true,
    })
  );

  assert.equal(user, null);
});

test('Google login rejects a different already-linked Google ID', async () => {
  const email = 'ac7-google-conflict@example.com';

  await db.query('DELETE FROM users WHERE email = $1', [email]);

  const inserted = await db.query(
    `INSERT INTO users (email, password_hash, google_id)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [email, 'test-password-hash', 'original-google-id']
  );

  try {
    const user = await authService.googleLogin(
      'fake-credential',
      async () => ({
        sub: 'different-google-id',
        email,
        email_verified: true,
      })
    );

    assert.equal(user, null);
  } finally {
    await db.query('DELETE FROM users WHERE id = $1', [
      inserted.rows[0].id,
    ]);
  }
});

test('Google login returns null when linking the Google ID fails', async () => {
  const originalFindByEmail = usersData.findByEmail;
  const originalLinkGoogleId = usersData.linkGoogleId;

  usersData.findByEmail = async () => ({
    id: 123,
    email: 'existing@example.com',
    google_id: null,
    password_hash: 'test-hash'
  });

  usersData.linkGoogleId = async () => null;

  try {
    const user = await authService.googleLogin(
      'fake-credential',
      async () => ({
        sub: 'google-link-fail',
        email: 'existing@example.com',
        email_verified: true
      })
    );

    assert.equal(user, null);
  } finally {
    usersData.findByEmail = originalFindByEmail;
    usersData.linkGoogleId = originalLinkGoogleId;
  }
});

test('Google token verification fails when sign-in is not configured', async () => {
  const originalClientId = process.env.GOOGLE_CLIENT_ID;

  delete process.env.GOOGLE_CLIENT_ID;

  try {
    await assert.rejects(
      authService.verifyGoogleToken('fake-credential'),
      {
        message: 'Google sign-in is not configured',
      }
    );
  } finally {
    if (originalClientId === undefined) {
      delete process.env.GOOGLE_CLIENT_ID;
    } else {
      process.env.GOOGLE_CLIENT_ID = originalClientId;
    }
  }
});

test('Google token verification returns the verified payload', async (t) => {
  const originalClientId = process.env.GOOGLE_CLIENT_ID;

  process.env.GOOGLE_CLIENT_ID = 'test-client-id';

  const expectedPayload = {
    sub: 'google-123',
    email: 'student@example.com',
    email_verified: true,
  };

  t.mock.method(
    OAuth2Client.prototype,
    'verifyIdToken',
    async (options) => {
      assert.equal(options.idToken, 'fake-credential');
      assert.equal(options.audience, 'test-client-id');

      return {
        getPayload: () => expectedPayload,
      };
    }
  );

  try {
    const payload = await authService.verifyGoogleToken('fake-credential');

    assert.deepEqual(payload, expectedPayload);
  } finally {
    if (originalClientId === undefined) {
      delete process.env.GOOGLE_CLIENT_ID;
    } else {
      process.env.GOOGLE_CLIENT_ID = originalClientId;
    }
  }
});

test('Google login accepts the same already-linked Google ID', async (t) => {
  const email = 'ac7-google-same-id@example.com';
  const googleId = 'same-google-id';

  await db.query('DELETE FROM users WHERE email = $1', [email]);

  const inserted = await db.query(
    `INSERT INTO users (email, password_hash, google_id)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [email, 'test-password-hash', googleId]
  );

  try {
    const user = await authService.googleLogin(
      'fake-credential',
      async () => ({
        sub: googleId,
        email,
        email_verified: true,
      })
    );

    assert.ok(user);
    assert.equal(user.id, inserted.rows[0].id);
    assert.equal(user.google_id, googleId);
    assert.equal(user.password_hash, undefined);
  } finally {
    await db.query('DELETE FROM users WHERE id = $1', [
      inserted.rows[0].id,
    ]);
  }
});

test('password login handles missing users, wrong passwords and successful login', async (t) => {
  let foundUser = null;
  let passwordMatches = false;

  t.mock.method(usersData, 'findByEmail', async () => foundUser);
  t.mock.method(bcrypt, 'compare', async () => passwordMatches);

  const missingUser = await authService.login(
    'missing@example.com',
    'password'
  );

  assert.equal(missingUser, null);

  foundUser = {
    id: 123,
    email: 'student@example.com',
    password_hash: 'hashed-password',
  };

  passwordMatches = false;

  const wrongPassword = await authService.login(
    'student@example.com',
    'wrong-password'
  );

  assert.equal(wrongPassword, null);

  passwordMatches = true;

  const loggedInUser = await authService.login(
    'student@example.com',
    'correct-password'
  );

  assert.deepEqual(loggedInUser, {
    id: 123,
    email: 'student@example.com',
  });

  assert.equal(loggedInUser.password_hash, undefined);
});
test('Google login rejects a payload without email verification', async () => {
  const user = await authService.googleLogin(
    'fake-credential',
    async () => ({
      sub: 'google-123',
      email: 'student@example.com'
    })
  );

  assert.equal(user, null);
});

test('Google login uses the default token verifier', async (t) => {
  const originalClientId = process.env.GOOGLE_CLIENT_ID;
  process.env.GOOGLE_CLIENT_ID = 'test-client-id';

  t.mock.method(
    OAuth2Client.prototype,
    'verifyIdToken',
    async () => ({
      getPayload: () => ({
        sub: 'google-default-verifier',
        email: 'missing-default-verifier@example.com',
        email_verified: true
      })
    })
  );

  try {
    const user = await authService.googleLogin('fake-credential');
    assert.equal(user, null);
  } finally {
    if (originalClientId === undefined) {
      delete process.env.GOOGLE_CLIENT_ID;
    } else {
      process.env.GOOGLE_CLIENT_ID = originalClientId;
    }
  }
});
