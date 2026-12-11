// Menjalankan db/schema.sql lalu db/seed.sql ke database Neon: npm run db:init
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../db');

(async () => {
  try {
    for (const f of ['schema.sql', 'standar_who.sql', 'seed.sql']) {
      const sql = fs.readFileSync(path.join(__dirname, '../../db', f), 'utf8');
      await pool.query(sql);
      console.log(`OK: ${f}`);
    }
  } catch (e) {
    console.error('Gagal:', e.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
