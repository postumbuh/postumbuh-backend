const router = require('express').Router();
const pool = require('../db');
const { HttpError, wrap, toId } = require('../utils/helpers');
const { authorize } = require('../middleware/auth');

router.use(authorize('admin', 'petugas'));

// GET /api/rekap/jadwal/:id -> rekap satu kegiatan posyandu
router.get('/jadwal/:id', wrap(async (req, res) => {
  const id = toId(req.params.id);
  const j = await pool.query('SELECT * FROM jadwal_posyandu WHERE id_jadwal = $1', [id]);
  if (!j.rowCount) throw new HttpError(404, 'Jadwal tidak ditemukan');
  const tgl = j.rows[0].tanggal;

  const sasaran = await pool.query(
    `SELECT COUNT(*)::int AS n FROM anak
     WHERE tanggal_lahir <= $1::date AND tanggal_lahir > $1::date - INTERVAL '60 months'`, [tgl]);
  const hadir = await pool.query('SELECT COUNT(*)::int AS n FROM pemeriksaan_anak WHERE id_jadwal = $1', [id]);
  const gizi = await pool.query(
    `SELECT status_gizi, COUNT(*)::int AS jumlah FROM pemeriksaan_anak
     WHERE id_jadwal = $1 GROUP BY status_gizi`, [id]);
  const ibu = await pool.query('SELECT COUNT(*)::int AS n FROM pemeriksaan_ibu WHERE id_jadwal = $1', [id]);
  const imun = await pool.query('SELECT COUNT(*)::int AS n FROM riwayat_imunisasi WHERE id_jadwal = $1', [id]);

  const s = sasaran.rows[0].n, h = hadir.rows[0].n;
  const distribusi = { baik: 0, kurang: 0, buruk: 0, lebih: 0 };
  gizi.rows.forEach((g) => { if (g.status_gizi) distribusi[g.status_gizi] = g.jumlah; });

  res.json({
    status: 'success',
    data: {
      jadwal: j.rows[0],
      balita_sasaran: s, balita_hadir: h, balita_tidak_hadir: Math.max(s - h, 0),
      persentase_kehadiran: s ? Math.round((h / s) * 1000) / 10 : 0,
      distribusi_status_gizi: distribusi,
      ibu_diperiksa: ibu.rows[0].n,
      imunisasi_diberikan: imun.rows[0].n,
    },
  });
}));

// GET /api/rekap/tahunan?tahun=2026 -> tren seluruh jadwal pada satu tahun
router.get('/tahunan', wrap(async (req, res) => {
  const tahun = Number(req.query.tahun) || new Date().getFullYear();
  const r = await pool.query(
    `SELECT j.id_jadwal, j.nama_kegiatan, j.tanggal,
       (SELECT COUNT(*) FROM pemeriksaan_anak pa WHERE pa.id_jadwal = j.id_jadwal)::int AS balita_hadir,
       (SELECT COUNT(*) FROM pemeriksaan_anak pa WHERE pa.id_jadwal = j.id_jadwal
          AND pa.status_gizi IN ('kurang','buruk'))::int AS gizi_bermasalah,
       (SELECT COUNT(*) FROM pemeriksaan_ibu pib WHERE pib.id_jadwal = j.id_jadwal)::int AS ibu_diperiksa,
       (SELECT COUNT(*) FROM riwayat_imunisasi ri WHERE ri.id_jadwal = j.id_jadwal)::int AS imunisasi_diberikan
     FROM jadwal_posyandu j WHERE EXTRACT(YEAR FROM j.tanggal) = $1 ORDER BY j.tanggal`, [tahun]);
  res.json({ status: 'success', tahun, data: r.rows });
}));

module.exports = router;
