const db = require('../db');

async function checkDatabase() {
  await db.query('SELECT 1');
}

module.exports = { checkDatabase };
