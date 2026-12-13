const router = require('express').Router();
const pool = require('../db');
const { HttpError, wrap, wajib, toId, paging } = require('../utils/helpers');
const { authorize } = require('../middleware/auth');

// Ibu boleh GET /:id/riwayat untuk anaknya sendiri (grafik KMS); sisanya khusus admin/petugas
router.use(wrap(async (req, res, next) => {
  const m = req.method === 'GET' && req.path.match(/^\/(\d+)\/riwayat$/);
  if (req.user?.peran !== 'ibu' || !m) return authorize('admin', 'petugas')(req, res, next);
  const a = await pool.query('SELECT 1 FROM anak WHERE id_anak = $1 AND id_ibu = $2', [m[1], req.user.id_ibu]);
  if (!a.rowCount) throw new HttpError(403, 'Akses ditolak untuk anak ini');
  next();
}));

const USIA = `(EXTRACT(YEAR FROM age(a.tanggal_lahir))*12 + EXTRACT(MONTH FROM age(a.tanggal_lahir)))::int`;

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

router.get('/:id', wrap(async (req, res) => {
  const r = await pool.query(
    `SELECT a.*, i.nama AS nama_ibu, ${USIA} AS usia_bulan
     FROM anak a JOIN ibu i USING (id_ibu) WHERE a.id_anak = $1`, [toId(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Balita tidak ditemukan');
  res.json({ status: 'success', data: r.rows[0] });
}));

router.get('/:id/riwayat', wrap(async (req, res) => {
  const id = toId(req.params.id);
  const tumbuh = await pool.query(
    `SELECT tanggal_periksa AS tanggal, umur_bulan, berat_badan, tinggi_badan, lingkar_kepala,
            selisih_bb, naik_bb, z_bbu, z_tbu, z_bbtb, kategori_bbu, kategori_tbu, kategori_bbtb,
            indikasi_stunting, status_ringkas, status_gizi, catatan,
            bbu_min3, bbu_min2, bbu_median, bbu_plus1
    FROM v_kms_anak WHERE id_anak = $1 ORDER BY tanggal_periksa`, [id]);
  const layanan = await pool.query(
    `SELECT l.kode, l.nama_layanan, rl.dosis_ke, rl.tanggal, rl.keterangan
    FROM riwayat_layanan rl JOIN layanan l USING (id_layanan)
    WHERE rl.id_anak = $1 ORDER BY rl.tanggal`, [id]);
  const imun = await pool.query(
    `SELECT i.nama_imunisasi, r.dosis_ke, r.tanggal_diberikan
    FROM riwayat_imunisasi r JOIN imunisasi i USING (id_imunisasi)
    WHERE r.id_anak = $1 ORDER BY r.tanggal_diberikan`, [id]);
  res.json({ status: 'success', data: { penimbangan: tumbuh.rows, imunisasi: imun.rows, layanan: layanan.rows } });
}));

router.post('/', wrap(async (req, res) => {
  wajib(req.body, ['id_ibu', 'nama', 'jenis_kelamin', 'tanggal_lahir']);
  const { id_ibu, nama, jenis_kelamin, tanggal_lahir, berat_lahir, nik, tempat_lahir, punya_buku_kia = false } = req.body;
  if (!['L', 'P'].includes(jenis_kelamin)) throw new HttpError(400, 'jenis_kelamin harus L atau P');
  if (nik && !/^\d{16}$/.test(nik)) throw new HttpError(400, 'NIK anak harus 16 digit angka');
  const r = await pool.query(
    `INSERT INTO anak (id_ibu, nama, jenis_kelamin, tanggal_lahir, berat_lahir, nik, tempat_lahir, punya_buku_kia)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [toId(id_ibu, 'id_ibu'), nama, jenis_kelamin, tanggal_lahir, berat_lahir ?? null, nik ?? null, tempat_lahir ?? null, punya_buku_kia]);
  res.status(201).json({ status: 'success', data: r.rows[0] });
}));

router.put('/:id', wrap(async (req, res) => {
  const { id_ibu, nama, jenis_kelamin, tanggal_lahir, berat_lahir, nik, tempat_lahir, punya_buku_kia } = req.body;
  const r = await pool.query(
    `UPDATE anak SET id_ibu = COALESCE($1, id_ibu), nama = COALESCE($2, nama),
       jenis_kelamin = COALESCE($3, jenis_kelamin), tanggal_lahir = COALESCE($4, tanggal_lahir),
       berat_lahir = COALESCE($5, berat_lahir), nik = COALESCE($6, nik), tempat_lahir = COALESCE($7, tempat_lahir), punya_buku_kia = COALESCE($8, punya_buku_kia)
     WHERE id_anak = $9 RETURNING *`,
    [id_ibu ?? null, nama ?? null, jenis_kelamin ?? null, tanggal_lahir ?? null, berat_lahir ?? null, nik ?? null, tempat_lahir ?? null, punya_buku_kia ?? null, toId(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Balita tidak ditemukan');
  res.json({ status: 'success', data: r.rows[0] });
}));

router.delete('/:id', authorize('admin'), wrap(async (req, res) => {
  const r = await pool.query('DELETE FROM anak WHERE id_anak = $1 RETURNING id_anak', [toId(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Balita tidak ditemukan');
  res.json({ status: 'success', message: 'Balita dihapus' });
}));

module.exports = router;
