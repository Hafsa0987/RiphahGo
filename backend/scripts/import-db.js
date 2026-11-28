// Loads database/riphahgo_db.sql and database/seed.sql into MySQL using the settings in backend/.env
// Usage (from the backend folder):  node scripts/import-db.js
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    multipleStatements: true,
  });
  const dir = path.join(__dirname, '..', '..', 'database');
  for (const file of ['riphahgo_db.sql', 'seed.sql']) {
    console.log(`Running ${file} ...`);
    await conn.query(fs.readFileSync(path.join(dir, file), 'utf8'));
  }
  const [rows] = await conn.query('SELECT COUNT(*) AS n FROM riphahgo_db.timetable_entries');
  console.log(`Done. timetable_entries: ${rows[0].n}`);
  await conn.end();
})().catch((e) => {
  console.error('Import failed:', e.code, e.message);
  process.exit(1);
});
