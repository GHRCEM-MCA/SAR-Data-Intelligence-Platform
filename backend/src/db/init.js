const fs = require('fs');
const path = require('path');
const db = require('../config/db');

(async () => {
  try {
    await db.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
    console.log('Schema applied.');
  } catch (e) {
    console.error('Schema failed:', e.message);
    process.exitCode = 1;
  } finally {
    await db.pool.end();
  }
})();
