const { test } = require('node:test');
const assert = require('node:assert/strict');
const db = require('../db');
const groupsData = require('../data/groups');

test('listByMember returns groups belonging to a user', async (t) => {
  const expectedGroups = [
    { id: 1, name: 'Programming', course: 'CSE' },
    { id: 2, name: 'Databases', course: 'CSE' }
  ];

  t.mock.method(db, 'query', async (sql, params) => {
    assert.match(sql, /group_memberships/);
    assert.deepStrictEqual(params, [7]);

    return { rows: expectedGroups };
  });

  const result = await groupsData.listByMember(7);

  assert.deepStrictEqual(result, expectedGroups);
});
