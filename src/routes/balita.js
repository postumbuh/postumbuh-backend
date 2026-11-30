const router = require('express').Router();
const pool = require('../db');
const { HttpError, wrap, wajib, toId, paging } = require('../utils/helpers');
const { authorize } = require('../middleware/auth');

router.use(authorize('admin', 'petugas'));

const USIA = `(EXTRACT(YEAR FROM age(a.tanggal_lahir))*12 + EXTRACT(MONTH FROM age(a.tanggal_lahir)))::int`;

// GET /api/balita?q=nama&id_ibu=1&page=1&limit=10
router.get('/', wrap(async (req, res) => {
  const { q, id_ibu } = req.query;
  const { page, limit, offset } = paging(req.query);
  const where = [], params = [];
  if (q) { params.push(`%${q}%`); where.push(`(a.nama ILIKE $${params.length} OR i.nama ILIKE $${params.length})`); }
  if (id_ibu) { params.push(toId(id_ibu, 'id_ibu')); where.push(`a.id_ibu = $${params.length}`); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';

  const total = await pool.query(`SELECT COUNT(*)::int AS n FROM anak a JOIN ibu i USING (id_ibu) ${w}`, params);
  const data = await pool.query(
    `SELECT a.*, i.nama AS nama_ibu, ${USIA} AS usia_bulan
     FROM anak a JOIN ibu i USING (id_ibu) ${w}
     ORDER BY a.nama LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]);
  res.json({ status: 'success', page, limit, total: total.rows[0].n, data: data.rows });
}));

// GET /api/balita/:id
router.get('/:id', wrap(async (req, res) => {
  const r = await pool.query(
    `SELECT a.*, i.nama AS nama_ibu, ${USIA} AS usia_bulan
     FROM anak a JOIN ibu i USING (id_ibu) WHERE a.id_anak = $1`, [toId(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Balita tidak ditemukan');
  res.json({ status: 'success', data: r.rows[0] });
}));

// GET /api/balita/:id/riwayat  (grafik pertumbuhan + imunisasi)
router.get('/:id/riwayat', wrap(async (req, res) => {
  const id = toId(req.params.id);
  const tumbuh = await pool.query(
    `SELECT j.tanggal, pa.berat_badan, pa.tinggi_badan, pa.lingkar_kepala, pa.status_gizi, pa.catatan
     FROM pemeriksaan_anak pa JOIN jadwal_posyandu j USING (id_jadwal)
     WHERE pa.id_anak = $1 ORDER BY j.tanggal`, [id]);
  const imun = await pool.query(
    `SELECT i.nama_imunisasi, r.dosis_ke, r.tanggal_diberikan
     FROM riwayat_imunisasi r JOIN imunisasi i USING (id_imunisasi)
     WHERE r.id_anak = $1 ORDER BY r.tanggal_diberikan`, [id]);
  res.json({ status: 'success', data: { penimbangan: tumbuh.rows, imunisasi: imun.rows } });
}));

// POST /api/balita
router.post('/', wrap(async (req, res) => {
  wajib(req.body, ['id_ibu', 'nama', 'jenis_kelamin', 'tanggal_lahir']);
  const { id_ibu, nama, jenis_kelamin, tanggal_lahir, berat_lahir } = req.body;
  const r = await pool.query(
    `INSERT INTO anak (id_ibu, nama, jenis_kelamin, tanggal_lahir, berat_lahir)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [toId(id_ibu, 'id_ibu'), nama, jenis_kelamin, tanggal_lahir, berat_lahir ?? null]);
  res.status(201).json({ status: 'success', data: r.rows[0] });
}));

// PUT /api/balita/:id
router.put('/:id', wrap(async (req, res) => {
  const { id_ibu, nama, jenis_kelamin, tanggal_lahir, berat_lahir } = req.body;
  const r = await pool.query(
    `UPDATE anak SET id_ibu = COALESCE($1, id_ibu), nama = COALESCE($2, nama),
       jenis_kelamin = COALESCE($3, jenis_kelamin), tanggal_lahir = COALESCE($4, tanggal_lahir),
       berat_lahir = COALESCE($5, berat_lahir)
     WHERE id_anak = $6 RETURNING *`,
    [id_ibu ?? null, nama ?? null, jenis_kelamin ?? null, tanggal_lahir ?? null, berat_lahir ?? null, toId(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Balita tidak ditemukan');
  res.json({ status: 'success', data: r.rows[0] });
}));

// DELETE /api/balita/:id (admin)
router.delete('/:id', authorize('admin'), wrap(async (req, res) => {
  const r = await pool.query('DELETE FROM anak WHERE id_anak = $1 RETURNING id_anak', [toId(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Balita tidak ditemukan');
  res.json({ status: 'success', message: 'Balita dihapus' });
}));

module.exports = router;
