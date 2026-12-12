const router = require('express').Router();
const pool = require('../db');
const { HttpError, wrap, wajib, toId } = require('../utils/helpers');
const { authorize } = require('../middleware/auth');

router.use(authorize('admin', 'petugas'));

// POST /api/kehadiran  body: id_anak, id_jadwal  -> "Tandai Hadir" (aman diklik berulang)
router.post('/', wrap(async (req, res) => {
  wajib(req.body, ['id_anak', 'id_jadwal']);
  const idAnak = toId(req.body.id_anak, 'id_anak'), idJadwal = toId(req.body.id_jadwal, 'id_jadwal');
  const a = await pool.query('SELECT 1 FROM anak WHERE id_anak = $1', [idAnak]);
  if (!a.rowCount) throw new HttpError(404, 'Balita tidak ditemukan');
  const j = await pool.query('SELECT 1 FROM jadwal_posyandu WHERE id_jadwal = $1', [idJadwal]);
  if (!j.rowCount) throw new HttpError(404, 'Jadwal tidak ditemukan');
  const r = await pool.query(
    `INSERT INTO kehadiran (id_anak, id_jadwal, id_petugas) VALUES ($1,$2,$3)
     ON CONFLICT (id_anak, id_jadwal) DO UPDATE SET id_anak = EXCLUDED.id_anak
     RETURNING *`, [idAnak, idJadwal, req.user.id_petugas]);
  res.status(201).json({ status: 'success', data: r.rows[0] });
}));

// DELETE /api/kehadiran?id_anak=1&id_jadwal=2  -> batal hadir (ditolak bila sudah ada hasil ukur)
router.delete('/', wrap(async (req, res) => {
  const idAnak = toId(req.query.id_anak, 'id_anak'), idJadwal = toId(req.query.id_jadwal, 'id_jadwal');
  const p = await pool.query('SELECT 1 FROM pemeriksaan_anak WHERE id_anak = $1 AND id_jadwal = $2', [idAnak, idJadwal]);
  if (p.rowCount) throw new HttpError(409, 'Anak sudah diperiksa, hapus data pemeriksaan dulu untuk membatalkan kehadiran');
  const r = await pool.query('DELETE FROM kehadiran WHERE id_anak = $1 AND id_jadwal = $2 RETURNING id_kehadiran', [idAnak, idJadwal]);
  if (!r.rowCount) throw new HttpError(404, 'Kehadiran tidak ditemukan');
  res.json({ status: 'success', message: 'Kehadiran dibatalkan' });
}));

module.exports = router;
