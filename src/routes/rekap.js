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
    `SELECT COUNT(*)::int AS n FROM anak a JOIN ibu i USING (id_ibu)
    WHERE i.id_posyandu = $2
      AND a.tanggal_lahir <= $1::date AND a.tanggal_lahir > $1::date - INTERVAL '60 months'`,
    [tgl, j.rows[0].id_posyandu]);
  const stunting = await pool.query(
  'SELECT COUNT(*)::int AS n FROM pemeriksaan_anak WHERE id_jadwal = $1 AND z_tbu < -2', [id]);
  const layanan = await pool.query(
  `SELECT l.kode, COUNT(*)::int AS jumlah FROM riwayat_layanan rl
   JOIN layanan l USING (id_layanan) WHERE rl.id_jadwal = $1 GROUP BY l.kode`, [id]);
  // hadir = ditandai hadir ATAU sudah ditimbang; diperiksa (dasar "D" SKDN) = sudah ada hasil ukur
  const hadir = await pool.query(
    `SELECT COUNT(*)::int AS n FROM (
       SELECT id_anak FROM kehadiran WHERE id_jadwal = $1
       UNION SELECT id_anak FROM pemeriksaan_anak WHERE id_jadwal = $1) h`, [id]);
  const diperiksa = await pool.query('SELECT COUNT(*)::int AS n FROM pemeriksaan_anak WHERE id_jadwal = $1', [id]);
  const gizi = await pool.query(
    `SELECT status_gizi, COUNT(*)::int AS jumlah FROM pemeriksaan_anak
     WHERE id_jadwal = $1 GROUP BY status_gizi`, [id]);
  const imun = await pool.query('SELECT COUNT(*)::int AS n FROM riwayat_imunisasi WHERE id_jadwal = $1', [id]);

  const s = sasaran.rows[0].n, h = hadir.rows[0].n;
  const distribusi = { baik: 0, kurang: 0, buruk: 0, lebih: 0 };
  gizi.rows.forEach((g) => { if (g.status_gizi) distribusi[g.status_gizi] = g.jumlah; });

  res.json({
    status: 'success',
    data: {
      jadwal: j.rows[0],
      balita_sasaran: s, balita_hadir: h, balita_diperiksa: diperiksa.rows[0].n, balita_tidak_hadir: Math.max(s - h, 0),
      persentase_kehadiran: s ? Math.round((h / s) * 1000) / 10 : 0,
      distribusi_status_gizi: distribusi,
      stunting: stunting.rows[0].n,
      imunisasi_diberikan: imun.rows[0].n,
      layanan_diberikan: layanan.rows,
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
       (SELECT COUNT(*) FROM pemeriksaan_anak pa WHERE pa.id_jadwal = j.id_jadwal AND pa.z_tbu < -2)::int AS indikasi_stunting,
       (SELECT COUNT(*) FROM riwayat_layanan rl WHERE rl.id_jadwal = j.id_jadwal)::int AS layanan_diberikan,
       (SELECT COUNT(*) FROM riwayat_imunisasi ri WHERE ri.id_jadwal = j.id_jadwal)::int AS imunisasi_diberikan
     FROM jadwal_posyandu j WHERE EXTRACT(YEAR FROM j.tanggal) = $1 ORDER BY j.tanggal`, [tahun]);
  res.json({ status: 'success', tahun, data: r.rows });
}));

// endpoint skdn
router.get('/skdn', wrap(async (req, res) => {
  const tahun = Number(req.query.tahun) || new Date().getFullYear();
  const params = [tahun];
  let w = '';
  if (req.query.id_posyandu) { params.push(toId(req.query.id_posyandu, 'id_posyandu')); w = ' AND id_posyandu = $2'; }
  const r = await pool.query(
    `SELECT * FROM v_skdn_bulanan WHERE EXTRACT(YEAR FROM bulan) = $1${w} ORDER BY bulan`, params);
  res.json({ status: 'success', tahun, data: r.rows });
}));

// GET /api/rekap/format7?tahun=2026 -> angka per bulan untuk Format 7
router.get('/format7', wrap(async (req, res) => {
  const tahun = Number(req.query.tahun) || new Date().getFullYear();
  const pos = req.query.id_posyandu ? toId(req.query.id_posyandu, 'id_posyandu') : 1;
  const q = async (sql) => (await pool.query(sql, [tahun, pos])).rows;

  const info = await pool.query(
    'SELECT nama, desa, kecamatan, kabupaten FROM posyandu WHERE id_posyandu = $1',
    [pos]
  );

  const skdn = await q(`SELECT EXTRACT(MONTH FROM bulan)::int AS b, s::int, k::int, d::int, n::int
    FROM v_skdn_bulanan WHERE EXTRACT(YEAR FROM bulan) = $1 AND id_posyandu = $2`);

  const bgm = await q(`SELECT EXTRACT(MONTH FROM j.tanggal)::int AS b, COUNT(DISTINCT pa.id_anak)::int AS n
    FROM pemeriksaan_anak pa JOIN jadwal_posyandu j ON j.id_jadwal = pa.id_jadwal
    WHERE EXTRACT(YEAR FROM j.tanggal) = $1 AND j.id_posyandu = $2 AND pa.z_bbu < -3 GROUP BY 1`);

  const baru = await q(`SELECT EXTRACT(MONTH FROM f.tgl)::int AS b, COUNT(*)::int AS n FROM (
      SELECT pa.id_anak, MIN(j.tanggal) AS tgl FROM pemeriksaan_anak pa
      JOIN jadwal_posyandu j ON j.id_jadwal = pa.id_jadwal WHERE j.id_posyandu = $2 GROUP BY pa.id_anak) f
    WHERE EXTRACT(YEAR FROM f.tgl) = $1 GROUP BY 1`);

  const lay = await q(`SELECT EXTRACT(MONTH FROM rl.tanggal)::int AS b, l.kode, rl.dosis_ke AS dosis, COUNT(DISTINCT rl.id_anak)::int AS n
    FROM riwayat_layanan rl JOIN layanan l ON l.id_layanan = rl.id_layanan
    JOIN anak a ON a.id_anak = rl.id_anak JOIN ibu i ON i.id_ibu = a.id_ibu
    WHERE EXTRACT(YEAR FROM rl.tanggal) = $1 AND i.id_posyandu = $2 GROUP BY 1, 2, 3`);

  const imun = await q(`SELECT EXTRACT(MONTH FROM r.tanggal_diberikan)::int AS b, m.nama_imunisasi AS nama, r.dosis_ke AS dosis, COUNT(*)::int AS n
    FROM riwayat_imunisasi r JOIN imunisasi m ON m.id_imunisasi = r.id_imunisasi
    JOIN anak a ON a.id_anak = r.id_anak JOIN ibu i ON i.id_ibu = a.id_ibu
    WHERE EXTRACT(YEAR FROM r.tanggal_diberikan) = $1 AND i.id_posyandu = $2 GROUP BY 1, 2, 3`);

  const KEYS = ['s', 'k', 'd', 'n', 'bgm', 'vita', 'kms_baru', 'fe1', 'fe2', 'pmt', 'bcg', 'dpt1', 'dpt2', 'dpt3',
    'polio1', 'polio2', 'polio3', 'polio4', 'campak', 'hep1', 'hep2', 'hep3', 'diare', 'oralit'];

  const rows = Array.from({ length: 12 }, (_, i) => ({
    bulan: i + 1,
    ada: false,
    ...Object.fromEntries(KEYS.map((k) => [k, 0]))
  }));

  const add = (b, k, v) => {
    if (rows[b - 1] && k) rows[b - 1][k] += v;
  };

  skdn.forEach((r) => Object.assign(rows[r.b - 1], {
    ada: true, s: r.s, k: r.k, d: r.d, n: r.n
  }));

  bgm.forEach((r) => add(r.b, 'bgm', r.n));
  baru.forEach((r) => add(r.b, 'kms_baru', r.n));

  const LAY = {
    VITA: () => 'vita',
    PMT: () => 'pmt',
    DIARE: () => 'diare',
    ORALIT: () => 'oralit',
    FE_ANAK: (d) => (d === 1 ? 'fe1' : d === 2 ? 'fe2' : null)
  };

  lay.forEach((r) => add(r.b, LAY[r.kode]?.(r.dosis), r.n));

  imun.forEach((r) => {
    if (r.nama === 'BCG') add(r.b, 'bcg', r.n);
    else if (r.nama === 'Campak-Rubella' && r.dosis === 1) add(r.b, 'campak', r.n);
    else if (r.nama === 'Polio tetes (OPV)' && r.dosis <= 4) add(r.b, 'polio' + r.dosis, r.n);
    else if (r.nama === 'DPT-HB-Hib' && r.dosis <= 3) {
      add(r.b, 'dpt' + r.dosis, r.n);
      add(r.b, 'hep' + r.dosis, r.n);
    }
  });

  res.json({
    status: 'success',
    tahun,
    posyandu: info.rows[0] || null,
    data: rows
  });
}));

module.exports = router;
