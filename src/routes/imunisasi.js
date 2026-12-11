const router = require('express').Router();
const pool = require('../db');
const { HttpError, wrap, wajib, toId } = require('../utils/helpers');
const { authorize } = require('../middleware/auth');

// GET /api/imunisasi  -> daftar jenis imunisasi
router.get('/', wrap(async (req, res) => {
  const r = await pool.query('SELECT * FROM imunisasi ORDER BY id_imunisasi');
  res.json({ status: 'success', data: r.rows });
}));

// POST /api/imunisasi/riwayat -> catat imunisasi yang diberikan
router.post('/riwayat', authorize('admin', 'petugas'), wrap(async (req, res) => {
  wajib(req.body, ['id_anak', 'id_imunisasi', 'tanggal_diberikan']);
  const { id_anak, id_imunisasi, id_jadwal, dosis_ke = 1, tanggal_diberikan } = req.body;

  // validasi dosis
  const idImun = toId(id_imunisasi, 'id_imunisasi');
  const dosis = toId(dosis_ke, 'dosis_ke');
  const im = await pool.query('SELECT jumlah_dosis FROM imunisasi WHERE id_imunisasi = $1', [idImun]);
  if (!im.rowCount) throw new HttpError(404, 'Jenis imunisasi tidak ditemukan');
  if (im.rows[0].jumlah_dosis && dosis > im.rows[0].jumlah_dosis)
    throw new HttpError(400, `dosis_ke melebihi jumlah dosis (${im.rows[0].jumlah_dosis})`);

  const r = await pool.query(
    `INSERT INTO riwayat_imunisasi (id_anak, id_imunisasi, id_jadwal, dosis_ke, tanggal_diberikan)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [toId(id_anak, 'id_anak'), idImun, id_jadwal ? toId(id_jadwal, 'id_jadwal') : null, dosis, tanggal_diberikan]);
  res.status(201).json({ status: 'success', data: r.rows[0] });
}));

module.exports = router;