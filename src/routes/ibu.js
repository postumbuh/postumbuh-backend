const router = require('express').Router();
const pool = require('../db');
const { HttpError, wrap, wajib, toId, paging } = require('../utils/helpers');
const { authorize } = require('../middleware/auth');

// Ringkasan tampilan ibu: profil, anak + penimbangan terakhir, pemeriksaan ibu, jadwal mendatang
async function ringkasan(idIbu) {
  const ibu = await pool.query('SELECT * FROM ibu WHERE id_ibu = $1', [idIbu]);
  if (!ibu.rowCount) throw new HttpError(404, 'Ibu tidak ditemukan');
  const anak = await pool.query(
    `SELECT a.*, lp.tanggal AS tanggal_timbang, lp.berat_badan, lp.tinggi_badan, lp.status_gizi,
            lp.z_bbu, lp.z_tbu, lp.z_bbtb, lp.naik_bb
    FROM anak a LEFT JOIN LATERAL (
      SELECT j.tanggal, pa.berat_badan, pa.tinggi_badan, pa.status_gizi,
              pa.z_bbu, pa.z_tbu, pa.z_bbtb, pa.naik_bb
      FROM pemeriksaan_anak pa JOIN jadwal_posyandu j USING (id_jadwal)
      WHERE pa.id_anak = a.id_anak ORDER BY j.tanggal DESC LIMIT 1) lp ON true
    WHERE a.id_ibu = $1 ORDER BY a.tanggal_lahir`, [idIbu]);
  const jadwal = await pool.query(
    `SELECT * FROM jadwal_posyandu
    WHERE id_posyandu = $1 AND tanggal >= CURRENT_DATE ORDER BY tanggal, jam_mulai LIMIT 3`,
    [ibu.rows[0].id_posyandu]);
  return { ibu: ibu.rows[0], anak: anak.rows, jadwal_mendatang: jadwal.rows };
}

// GET /api/ibu/saya -> untuk akun berperan "ibu" (username = NIK)
router.get('/saya', authorize('ibu'), wrap(async (req, res) => {
  if (!req.user.id_ibu) throw new HttpError(404, 'Data ibu tidak ditemukan untuk akun ini');
  res.json({ status: 'success', data: await ringkasan(req.user.id_ibu) });
}));

// Sisanya khusus admin/petugas
router.use(authorize('admin', 'petugas'));

router.get('/', wrap(async (req, res) => {
  const { q } = req.query;
  const { page, limit, offset } = paging(req.query);
  const params = [], w = [];
  if (q) { params.push(`%${q}%`); w.push(`(nama ILIKE $1 OR nik LIKE $1)`); }
  const where = w.length ? 'WHERE ' + w.join(' AND ') : '';
  const r = await pool.query(
    `SELECT * FROM ibu ${where} ORDER BY nama LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]);
  res.json({ status: 'success', page, limit, data: r.rows });
}));

router.get('/:id', wrap(async (req, res) => {
  res.json({ status: 'success', data: await ringkasan(toId(req.params.id)) });
}));

router.post('/', wrap(async (req, res) => {
  wajib(req.body, ['nik', 'nama', 'tanggal_lahir']);
  const { nik, nama, tanggal_lahir, alamat, no_hp, nama_ayah, nik_ayah, id_posyandu } = req.body;
  if (!/^\d{16}$/.test(nik)) throw new HttpError(400, 'NIK harus 16 digit angka');
  if (nik_ayah && !/^\d{16}$/.test(nik_ayah)) throw new HttpError(400, 'NIK ayah harus 16 digit angka');
  
  const r = await pool.query(
  `INSERT INTO ibu (nik, nama, tanggal_lahir, alamat, no_hp, nama_ayah, nik_ayah, id_posyandu)
   VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
  [nik, nama, tanggal_lahir, alamat ?? null, no_hp ?? null, nama_ayah ?? null, nik_ayah ?? null,
   id_posyandu ? toId(id_posyandu, 'id_posyandu') : 1]);
  res.status(201).json({ status: 'success', data: r.rows[0] });
}));

router.put('/:id', wrap(async (req, res) => {
  const { nama, tanggal_lahir, alamat, no_hp, nama_ayah, nik_ayah, id_posyandu } = req.body;
  const r = await pool.query(
  `UPDATE ibu SET nama = COALESCE($1, nama), tanggal_lahir = COALESCE($2, tanggal_lahir),
     alamat = COALESCE($3, alamat), no_hp = COALESCE($4, no_hp),
     nama_ayah = COALESCE($5, nama_ayah), nik_ayah = COALESCE($6, nik_ayah),
     id_posyandu = COALESCE($7, id_posyandu)
   WHERE id_ibu = $8 RETURNING *`,
    [nama ?? null, tanggal_lahir ?? null, alamat ?? null, no_hp ?? null, nama_ayah ?? null, nik_ayah ?? null, id_posyandu ? toId(id_posyandu, 'id_posyandu') : null, toId(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Ibu tidak ditemukan');
  res.json({ status: 'success', data: r.rows[0] });
}));

router.delete('/:id', authorize('admin'), wrap(async (req, res) => {
  const r = await pool.query('DELETE FROM ibu WHERE id_ibu = $1 RETURNING id_ibu', [toId(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Ibu tidak ditemukan');
  res.json({ status: 'success', message: 'Data ibu dihapus' });
}));

module.exports = router;
