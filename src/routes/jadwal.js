const router = require('express').Router();
const pool = require('../db');
const { HttpError, wrap, wajib, toId } = require('../utils/helpers');
const { authorize } = require('../middleware/auth');

router.get('/', wrap(async (req, res) => {
  const where = [], params = [];
  if (req.query.id_posyandu) { params.push(toId(req.query.id_posyandu, 'id_posyandu')); where.push(`id_posyandu = $${params.length}`); }
  if (req.query.mendatang === 'true') where.push('tanggal >= CURRENT_DATE');
  if (req.query.tahun) { params.push(Number(req.query.tahun)); where.push(`EXTRACT(YEAR FROM tanggal) = $${params.length}`); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const r = await pool.query(`SELECT * FROM jadwal_posyandu ${w} ORDER BY tanggal, jam_mulai`, params);
  res.json({ status: 'success', data: r.rows });
}));

router.get('/:id', wrap(async (req, res) => {
  const r = await pool.query('SELECT * FROM jadwal_posyandu WHERE id_jadwal = $1', [toId(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Jadwal tidak ditemukan');
  res.json({ status: 'success', data: r.rows[0] });
}));

router.get('/:id/kehadiran', authorize('admin', 'petugas'), wrap(async (req, res) => {
  const id = toId(req.params.id);
  const j = await pool.query('SELECT tanggal, id_posyandu FROM jadwal_posyandu WHERE id_jadwal = $1', [id]);
  if (!j.rowCount) throw new HttpError(404, 'Jadwal tidak ditemukan');
  const r = await pool.query(
    `SELECT a.id_anak, a.nama, a.tanggal_lahir, a.jenis_kelamin, i.nama AS nama_ibu,
            (k.id_kehadiran IS NOT NULL OR pa.id_periksa IS NOT NULL) AS hadir,
            (pa.id_periksa IS NOT NULL) AS diperiksa, pa.id_periksa,
            pa.umur_bulan, pa.berat_badan, pa.tinggi_badan, pa.status_gizi,
            pa.z_bbu, pa.z_tbu, pa.z_bbtb, pa.naik_bb
    FROM anak a JOIN ibu i USING (id_ibu)
    LEFT JOIN kehadiran k ON k.id_anak = a.id_anak AND k.id_jadwal = $1
    LEFT JOIN pemeriksaan_anak pa ON pa.id_anak = a.id_anak AND pa.id_jadwal = $1
    WHERE i.id_posyandu = $3
      AND a.tanggal_lahir <= $2::date AND a.tanggal_lahir > $2::date - INTERVAL '60 months'
    ORDER BY a.nama`, [id, j.rows[0].tanggal, j.rows[0].id_posyandu]);
  const hadir = r.rows.filter((x) => x.hadir).length;
  const diperiksa = r.rows.filter((x) => x.diperiksa).length;
  res.json({ status: 'success', ringkasan: { total: r.rowCount, hadir, diperiksa, tidak_hadir: r.rowCount - hadir }, data: r.rows });
}));

router.post('/', authorize('admin', 'petugas'), wrap(async (req, res) => {
  wajib(req.body, ['nama_kegiatan', 'tanggal', 'jam_mulai', 'jam_selesai']);
  const { nama_kegiatan, tanggal, jam_mulai, jam_selesai, lokasi, keterangan, id_posyandu } = req.body;
  const r = await pool.query(
    `INSERT INTO jadwal_posyandu (id_posyandu, nama_kegiatan, tanggal, jam_mulai, jam_selesai, lokasi, keterangan)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
  [id_posyandu ? toId(id_posyandu, 'id_posyandu') : 1, nama_kegiatan, tanggal, jam_mulai, jam_selesai,
   lokasi ?? null, keterangan ?? null]);
  res.status(201).json({ status: 'success', data: r.rows[0] });
}));

router.put('/:id', authorize('admin', 'petugas'), wrap(async (req, res) => {
  const { nama_kegiatan, tanggal, jam_mulai, jam_selesai, lokasi, keterangan, id_posyandu } = req.body;
  const r = await pool.query(
    `UPDATE jadwal_posyandu SET nama_kegiatan = COALESCE($1, nama_kegiatan), tanggal = COALESCE($2, tanggal),
       jam_mulai = COALESCE($3, jam_mulai), jam_selesai = COALESCE($4, jam_selesai),
       lokasi = COALESCE($5, lokasi), keterangan = COALESCE($6, keterangan), id_posyandu = COALESCE($7, id_posyandu)
     WHERE id_jadwal = $8 RETURNING *`,
    [nama_kegiatan ?? null, tanggal ?? null, jam_mulai ?? null, jam_selesai ?? null, lokasi ?? null, keterangan ?? null, id_posyandu ? toId(id_posyandu, 'id_posyandu') : null, toId(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Jadwal tidak ditemukan');
  res.json({ status: 'success', data: r.rows[0] });
}));

router.delete('/:id', authorize('admin'), wrap(async (req, res) => {
  const r = await pool.query('DELETE FROM jadwal_posyandu WHERE id_jadwal = $1 RETURNING id_jadwal', [toId(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Jadwal tidak ditemukan');
  res.json({ status: 'success', message: 'Jadwal dihapus' });
}));

module.exports = router;