const router = require('express').Router();
const pool = require('../db');
const { HttpError, wrap, wajib, toId } = require('../utils/helpers');
const { authorize } = require('../middleware/auth');

router.use(authorize('admin', 'petugas'));

router.post('/', wrap(async (req, res) => {
  wajib(req.body, ['id_ibu', 'id_jadwal']);
  const { id_ibu, id_jadwal, berat_badan, tekanan_darah, lila, usia_kehamilan_minggu, catatan } = req.body;
  const r = await pool.query(
    `INSERT INTO pemeriksaan_ibu (id_ibu, id_jadwal, id_petugas, berat_badan, tekanan_darah, lila, usia_kehamilan_minggu, catatan)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [toId(id_ibu, 'id_ibu'), toId(id_jadwal, 'id_jadwal'), req.user.id_petugas, berat_badan ?? null,
     tekanan_darah ?? null, lila ?? null, usia_kehamilan_minggu ?? null, catatan ?? null]);
  res.status(201).json({ status: 'success', data: r.rows[0] });
}));

router.get('/', wrap(async (req, res) => {
  const where = [], params = [];
  if (req.query.id_jadwal) { params.push(toId(req.query.id_jadwal)); where.push(`p.id_jadwal = $${params.length}`); }
  if (req.query.id_ibu) { params.push(toId(req.query.id_ibu)); where.push(`p.id_ibu = $${params.length}`); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const r = await pool.query(
    `SELECT p.*, i.nama AS nama_ibu, j.tanggal FROM pemeriksaan_ibu p
     JOIN ibu i USING (id_ibu) JOIN jadwal_posyandu j USING (id_jadwal) ${w} ORDER BY j.tanggal DESC`, params);
  res.json({ status: 'success', data: r.rows });
}));

router.delete('/:id', wrap(async (req, res) => {
  const r = await pool.query('DELETE FROM pemeriksaan_ibu WHERE id_periksa = $1 RETURNING id_periksa', [toId(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Data pemeriksaan tidak ditemukan');
  res.json({ status: 'success', message: 'Data pemeriksaan dihapus' });
}));

module.exports = router;
