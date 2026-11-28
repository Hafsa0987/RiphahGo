// =============================================================
// RiphahGo - Database Configuration (MySQL pool, mysql2/promise)
// =============================================================
const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'riphahgo_db',
  port: parseInt(process.env.DB_PORT, 10) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true, // DATETIME/TIME come back as plain strings
});

(async () => {
  try {
    const c = await pool.getConnection();
    console.log('✅ Database connected successfully');
    c.release();
  } catch (e) {
    console.error('❌ Database connection failed:', e.message);
    console.error('   Is MySQL running and is backend/.env correct?');
  }
})();

module.exports = pool;
