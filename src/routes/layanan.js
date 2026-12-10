const router = require('express').Router();
const pool = require('../db');
const { HttpError, wrap, wajib, toId, paging } = require('../utils/helpers');
const { authorize } = require('../middleware/auth');

router.use(authorize('admin', 'petugas'));

// GET /api/layanan -> daftar jenis layanan (master)
router.get('/', wrap(async (req, res) => {
  const r = await pool.query('SELECT * FROM layanan ORDER BY id_layanan');
  res.json({ status: 'success', data: r.rows });
}));

// GET /api/layanan/riwayat?id_anak=1&id_jadwal=2&kode=VITA&page=1&limit=10
router.get('/riwayat', wrap(async (req, res) => {
  const { page, limit, offset } = paging(req.query);
  const where = [], params = [];
  if (req.query.id_anak) { params.push(toId(req.query.id_anak, 'id_anak')); where.push(`rl.id_anak = $${params.length}`); }
  if (req.query.id_jadwal) { params.push(toId(req.query.id_jadwal, 'id_jadwal')); where.push(`rl.id_jadwal = $${params.length}`); }
  if (req.query.kode) { params.push(String(req.query.kode).toUpperCase()); where.push(`l.kode = $${params.length}`); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';

  const total = await pool.query(
    `SELECT COUNT(*)::int AS n FROM riwayat_layanan rl JOIN layanan l USING (id_layanan) ${w}`, params);
  const data = await pool.query(
    `SELECT rl.*, l.kode, l.nama_layanan, l.jenis, a.nama AS nama_anak
     FROM riwayat_layanan rl
     JOIN layanan l USING (id_layanan)
     JOIN anak a USING (id_anak)
     ${w}
     ORDER BY rl.tanggal DESC, rl.id_riwayat_layanan DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]);
  res.json({ status: 'success', page, limit, total: total.rows[0].n, data: data.rows });
}));

// POST /api/layanan/riwayat -> catat layanan yang diberikan / kasus yang terjadi
// body: id_anak, (kode ATAU id_layanan), id_jadwal?, dosis_ke?, tanggal? (default hari ini), keterangan?
router.post('/riwayat', wrap(async (req, res) => {
  wajib(req.body, ['id_anak']);
  const { id_anak, kode, id_layanan, id_jadwal, dosis_ke = 1, tanggal, keterangan } = req.body;
  if (!kode && !id_layanan) throw new HttpError(400, 'Field wajib diisi: kode atau id_layanan');

  const idAnak = toId(id_anak, 'id_anak');
  const dosis = toId(dosis_ke, 'dosis_ke');

  const anak = await pool.query('SELECT 1 FROM anak WHERE id_anak = $1', [idAnak]);
  if (!anak.rowCount) throw new HttpError(404, 'Balita tidak ditemukan');

  const l = id_layanan
    ? await pool.query('SELECT id_layanan FROM layanan WHERE id_layanan = $1', [toId(id_layanan, 'id_layanan')])
    : await pool.query('SELECT id_layanan FROM layanan WHERE kode = $1', [String(kode).toUpperCase()]);
  if (!l.rowCount) throw new HttpError(404, 'Jenis layanan tidak ditemukan');

  if (id_jadwal) {
    const j = await pool.query('SELECT 1 FROM jadwal_posyandu WHERE id_jadwal = $1', [toId(id_jadwal, 'id_jadwal')]);
    if (!j.rowCount) throw new HttpError(404, 'Jadwal tidak ditemukan');
  }

  const r = await pool.query(
    `INSERT INTO riwayat_layanan (id_layanan, id_anak, id_jadwal, id_petugas, dosis_ke, tanggal, keterangan)
     VALUES ($1,$2,$3,$4,$5,COALESCE($6::date, CURRENT_DATE),$7) RETURNING *`,
    [l.rows[0].id_layanan, idAnak, id_jadwal ? toId(id_jadwal, 'id_jadwal') : null,
     req.user.id_petugas, dosis, tanggal ?? null, keterangan ?? null]);
  res.status(201).json({ status: 'success', data: r.rows[0] });
}));

// DELETE /api/layanan/riwayat/:id -> koreksi salah input
router.delete('/riwayat/:id', wrap(async (req, res) => {
  const r = await pool.query(
    'DELETE FROM riwayat_layanan WHERE id_riwayat_layanan = $1 RETURNING id_riwayat_layanan', [toId(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Riwayat layanan tidak ditemukan');
  res.json({ status: 'success', message: 'Riwayat layanan dihapus' });
}));

module.exports = router;
