const router = require('express').Router();
const pool = require('../db');
const { HttpError, wrap, wajib } = require('../utils/helpers');

const PLATFORM = ['android', 'ios'];

// GET /api/perangkat -> daftar perangkat milik akun yang login
router.get('/', wrap(async (req, res) => {
  const r = await pool.query(
    'SELECT id_perangkat, platform, diperbarui FROM perangkat_akun WHERE id_akun = $1 ORDER BY diperbarui DESC',
    [req.user.id_akun]);
  res.json({ status: 'success', data: r.rows });
}));

// POST /api/perangkat -> daftarkan / perbarui token push (panggil setelah login & saat token berubah)
// body: token, platform ('android' | 'ios')
// Token sama yang sebelumnya milik akun lain (HP ganti akun) otomatis dialihkan ke akun ini.
router.post('/', wrap(async (req, res) => {
  wajib(req.body, ['token', 'platform']);
  const { token, platform } = req.body;
  if (!PLATFORM.includes(platform)) throw new HttpError(400, `platform harus salah satu dari: ${PLATFORM.join(', ')}`);
  if (typeof token !== 'string' || token.length > 500) throw new HttpError(400, 'Token tidak valid');

  const r = await pool.query(
    `INSERT INTO perangkat_akun (id_akun, token, platform)
     VALUES ($1,$2,$3)
     ON CONFLICT (token) DO UPDATE
       SET id_akun = EXCLUDED.id_akun, platform = EXCLUDED.platform, diperbarui = NOW()
     RETURNING id_perangkat, platform, diperbarui`,
    [req.user.id_akun, token, platform]);
  res.status(201).json({ status: 'success', data: r.rows[0] });
}));

// DELETE /api/perangkat -> lepaskan token saat logout (agar HP tidak menerima notifikasi akun ini)
// body atau query: token
router.delete('/', wrap(async (req, res) => {
  const token = req.body?.token || req.query.token;
  if (!token) throw new HttpError(400, 'Field wajib diisi: token');
  const r = await pool.query(
    'DELETE FROM perangkat_akun WHERE token = $1 AND id_akun = $2 RETURNING id_perangkat',
    [token, req.user.id_akun]);
  if (!r.rowCount) throw new HttpError(404, 'Perangkat tidak ditemukan');
  res.json({ status: 'success', message: 'Perangkat dilepas' });
}));

module.exports = router;
