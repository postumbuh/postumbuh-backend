const router = require('express').Router();
const pool = require('../db');
const { HttpError, wrap, wajib, toId, paging } = require('../utils/helpers');
const { authorize } = require('../middleware/auth');

const JENIS = ['jadwal', 'pengingat', 'info'];

// ---------------------------------------------------------------------
// Untuk semua peran yang login: kotak masuk milik akun sendiri
// ---------------------------------------------------------------------

// GET /api/notifikasi?dibaca=false&page=1&limit=10
router.get('/', wrap(async (req, res) => {
  const { page, limit, offset } = paging(req.query);
  const params = [req.user.id_akun];
  let filter = '';
  if (req.query.dibaca === 'true' || req.query.dibaca === 'false') {
    params.push(req.query.dibaca === 'true');
    filter = ` AND n.dibaca = $${params.length}`;
  }
  const total = await pool.query(
    `SELECT COUNT(*)::int AS n FROM notifikasi n WHERE n.id_akun = $1${filter}`, params);
  const belum = await pool.query(
    'SELECT COUNT(*)::int AS n FROM notifikasi WHERE id_akun = $1 AND dibaca = FALSE', [req.user.id_akun]);
  const data = await pool.query(
    `SELECT n.*, j.tanggal AS tanggal_jadwal
     FROM notifikasi n LEFT JOIN jadwal_posyandu j ON j.id_jadwal = n.id_jadwal
     WHERE n.id_akun = $1${filter}
     ORDER BY n.dikirim_pada DESC, n.id_notifikasi DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]);
  res.json({ status: 'success', page, limit, total: total.rows[0].n, belum_dibaca: belum.rows[0].n, data: data.rows });
}));

// GET /api/notifikasi/jumlah-belum-dibaca -> untuk badge di aplikasi
router.get('/jumlah-belum-dibaca', wrap(async (req, res) => {
  const r = await pool.query(
    'SELECT COUNT(*)::int AS n FROM notifikasi WHERE id_akun = $1 AND dibaca = FALSE', [req.user.id_akun]);
  res.json({ status: 'success', data: { belum_dibaca: r.rows[0].n } });
}));

// PATCH /api/notifikasi/baca-semua
router.patch('/baca-semua', wrap(async (req, res) => {
  const r = await pool.query(
    `UPDATE notifikasi SET dibaca = TRUE, dibaca_pada = NOW()
     WHERE id_akun = $1 AND dibaca = FALSE`, [req.user.id_akun]);
  res.json({ status: 'success', message: 'Semua notifikasi ditandai dibaca', diperbarui: r.rowCount });
}));

// PATCH /api/notifikasi/:id/baca
router.patch('/:id/baca', wrap(async (req, res) => {
  const r = await pool.query(
    `UPDATE notifikasi SET dibaca = TRUE, dibaca_pada = COALESCE(dibaca_pada, NOW())
     WHERE id_notifikasi = $1 AND id_akun = $2 RETURNING *`,
    [toId(req.params.id), req.user.id_akun]);
  if (!r.rowCount) throw new HttpError(404, 'Notifikasi tidak ditemukan');
  res.json({ status: 'success', data: r.rows[0] });
}));

// DELETE /api/notifikasi/:id (hanya milik sendiri)
router.delete('/:id', wrap(async (req, res) => {
  const r = await pool.query(
    'DELETE FROM notifikasi WHERE id_notifikasi = $1 AND id_akun = $2 RETURNING id_notifikasi',
    [toId(req.params.id), req.user.id_akun]);
  if (!r.rowCount) throw new HttpError(404, 'Notifikasi tidak ditemukan');
  res.json({ status: 'success', message: 'Notifikasi dihapus' });
}));

// ---------------------------------------------------------------------
// Khusus admin/petugas: mengirim notifikasi
// ---------------------------------------------------------------------

// POST /api/notifikasi
// body: jenis, judul, isi, id_jadwal?, dan salah satu target:
//   - id_ibu        -> satu ibu
//   - semua_ibu: true (+ id_posyandu? untuk membatasi) -> semua akun ibu
router.post('/', authorize('admin', 'petugas'), wrap(async (req, res) => {
  wajib(req.body, ['jenis', 'judul', 'isi']);
  const { jenis, judul, isi, id_jadwal, id_ibu, semua_ibu, id_posyandu } = req.body;
  if (!JENIS.includes(jenis)) throw new HttpError(400, `jenis harus salah satu dari: ${JENIS.join(', ')}`);
  if (String(judul).length > 100) throw new HttpError(400, 'judul maksimal 100 karakter');
  if (!id_ibu && semua_ibu !== true) throw new HttpError(400, 'Tentukan target: id_ibu atau semua_ibu: true');

  const idJadwal = id_jadwal ? toId(id_jadwal, 'id_jadwal') : null;
  if (idJadwal) {
    const j = await pool.query('SELECT 1 FROM jadwal_posyandu WHERE id_jadwal = $1', [idJadwal]);
    if (!j.rowCount) throw new HttpError(404, 'Jadwal tidak ditemukan');
  }

  let r;
  if (id_ibu) {
    r = await pool.query(
      `INSERT INTO notifikasi (id_akun, id_pengirim, id_jadwal, jenis, judul, isi)
       SELECT a.id_akun, $1::int, $2::int, $3::text, $4::text, $5::text
       FROM akun a WHERE a.id_ibu = $6`,
      [req.user.id_akun, idJadwal, jenis, judul, isi, toId(id_ibu, 'id_ibu')]);
    if (!r.rowCount) throw new HttpError(404, 'Akun untuk ibu tersebut tidak ditemukan');
  } else {
    r = await pool.query(
      `INSERT INTO notifikasi (id_akun, id_pengirim, id_jadwal, jenis, judul, isi)
       SELECT a.id_akun, $1::int, $2::int, $3::text, $4::text, $5::text
       FROM akun a JOIN ibu i ON i.id_ibu = a.id_ibu
       WHERE a.peran = 'ibu' AND ($6::int IS NULL OR i.id_posyandu = $6::int)`,
      [req.user.id_akun, idJadwal, jenis, judul, isi, id_posyandu ? toId(id_posyandu, 'id_posyandu') : null]);
  }
  // TODO (opsional): kirim push ke tabel perangkat_akun lewat Expo/FCM di sini
  res.status(201).json({ status: 'success', message: 'Notifikasi dikirim', jumlah_penerima: r.rowCount });
}));

// POST /api/notifikasi/pengingat/:idJadwal
// Kirim pengingat ke ibu yang anaknya (balita sasaran) belum ditimbang pada jadwal tsb.
router.post('/pengingat/:idJadwal', authorize('admin', 'petugas'), wrap(async (req, res) => {
  const idJadwal = toId(req.params.idJadwal, 'idJadwal');
  const j = await pool.query(
    'SELECT nama_kegiatan, tanggal, id_posyandu FROM jadwal_posyandu WHERE id_jadwal = $1', [idJadwal]);
  if (!j.rowCount) throw new HttpError(404, 'Jadwal tidak ditemukan');
  const { nama_kegiatan, tanggal, id_posyandu } = j.rows[0];

  const r = await pool.query(
    `INSERT INTO notifikasi (id_akun, id_pengirim, id_jadwal, jenis, judul, isi)
     SELECT ak.id_akun, $2::int, $1::int, 'pengingat', 'Pengingat penimbangan',
            string_agg(a.nama, ', ' ORDER BY a.nama) || ' belum ditimbang pada kegiatan ' || $3::text
              || '. Mohon datang ke kegiatan berikutnya.'
     FROM anak a
     JOIN ibu i ON i.id_ibu = a.id_ibu
     JOIN akun ak ON ak.id_ibu = i.id_ibu
     WHERE i.id_posyandu = $4::int
       AND a.tanggal_lahir <= $5::date
       AND a.tanggal_lahir > $5::date - INTERVAL '60 months'
       AND NOT EXISTS (SELECT 1 FROM pemeriksaan_anak pa WHERE pa.id_anak = a.id_anak AND pa.id_jadwal = $1::int)
     GROUP BY ak.id_akun`,
    [idJadwal, req.user.id_akun, nama_kegiatan, id_posyandu, tanggal]);
  res.status(201).json({ status: 'success', message: 'Pengingat dikirim', jumlah_penerima: r.rowCount });
}));

module.exports = router;
