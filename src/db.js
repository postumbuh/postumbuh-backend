require('dotenv').config();
const { Pool, types } = require('pg');

// Kolom DATE dikembalikan sebagai teks 'YYYY-MM-DD' agar tidak bergeser zona waktu
types.setTypeParser(1082, (v) => v);

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL belum diisi di file .env');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false }, // Neon mewajibkan SSL
});

module.exports = pool;
