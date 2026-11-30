
const { test } = require('node:test');
const assert = require('node:assert/strict');
const groupsData = require('../data/groups');
const groupsService = require('../services/groups');

test('joining a group that does not exist returns 404', async (t) => {
  t.mock.method(groupsData, 'findById', async () => null);

  await assert.rejects(
    groupsService.join(999999, 1),
    (err) => {
      assert.strictEqual(err.message, 'Group not found');
      assert.strictEqual(err.status, 404);
      return true;
    }
  );
});

test('leaving a group when not a member returns 404', async (t) => {
  t.mock.method(groupsData, 'leave', async () => null);

  await assert.rejects(
    groupsService.leave(999999, 1),
    (err) => {
      assert.strictEqual(
        err.message,
        'You are not a member of this group'
      );
      assert.strictEqual(err.status, 404);
      return true;
    }
  );
});

