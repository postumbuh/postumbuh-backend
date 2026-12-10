const router = require('express').Router();
const pool = require('../db');
const { HttpError, wrap, wajib, toId } = require('../utils/helpers');
const { authorize } = require('../middleware/auth');
const { cekNilaiWajar, cekNilaiWajar, CARA_UKUR } = require('../utils/gizi');

router.use(authorize('admin', 'petugas'));

async function proses({ id_anak, id_jadwal, berat_badan, tinggi_badan, lingkar_kepala, lila }) {
  const a = await pool.query('SELECT tanggal_lahir FROM anak WHERE id_anak = $1', [id_anak]);
  if (!a.rowCount) throw new HttpError(404, 'Balita tidak ditemukan');
  const j = await pool.query('SELECT tanggal FROM jadwal_posyandu WHERE id_jadwal = $1', [id_jadwal]);
  if (!j.rowCount) throw new HttpError(404, 'Jadwal tidak ditemukan');
  const galat = cekNilaiWajar({ berat_badan, tinggi_badan, lingkar_kepala, lila });
  if (galat.length) throw new HttpError(400, galat.join('; '));
  const usia_bulan = usiaBulan(a.rows[0].tanggal_lahir, j.rows[0].tanggal);
  if (usia_bulan >= 60) throw new HttpError(400, 'Anak berusia 60 bulan atau lebih, bukan sasaran balita');
  return { usia_bulan };
}

// POST /api/pemeriksaan-anak  (mencatat kehadiran sekaligus penimbangan)
router.post('/', wrap(async (req, res) => {
  wajib(req.body, ['id_anak', 'id_jadwal', 'berat_badan', 'tinggi_badan']);
  const b = {
    id_anak: toId(req.body.id_anak, 'id_anak'), id_jadwal: toId(req.body.id_jadwal, 'id_jadwal'),
    berat_badan: Number(req.body.berat_badan), tinggi_badan: Number(req.body.tinggi_badan),
    lingkar_kepala: req.body.lingkar_kepala != null ? Number(req.body.lingkar_kepala) : null,
    lila: req.body.lila != null ? Number(req.body.lila) : null,
  };
  const { usia_bulan } = await proses(b);
  const caraUkur = req.body.cara_ukur ?? (usia_bulan >= 24 ? 'timbangan berdiri' : 'timbangan duduk');
  if (!CARA_UKUR.includes(caraUkur)) throw new HttpError(400, 'cara_ukur tidak valid');

  const r = await pool.query(
    `INSERT INTO pemeriksaan_anak (id_anak, id_jadwal, id_petugas, berat_badan, tinggi_badan,
                                  lingkar_kepala, lila, cara_ukur, catatan)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [b.id_anak, b.id_jadwal, req.user.id_petugas, b.berat_badan, b.tinggi_badan, b.lingkar_kepala, b.lila, caraUkur, req.body.catatan ?? null]);
  res.status(201).json({ status: 'success', usia_bulan, data: r.rows[0] });
}));

// GET /api/pemeriksaan-anak?id_jadwal=1&id_anak=2
router.get('/', wrap(async (req, res) => {
  const where = [], params = [];
  if (req.query.id_jadwal) { params.push(toId(req.query.id_jadwal)); where.push(`pa.id_jadwal = $${params.length}`); }
  if (req.query.id_anak) { params.push(toId(req.query.id_anak)); where.push(`pa.id_anak = $${params.length}`); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const r = await pool.query(
    `SELECT pa.*, a.nama AS nama_anak, j.tanggal FROM pemeriksaan_anak pa
     JOIN anak a USING (id_anak) JOIN jadwal_posyandu j USING (id_jadwal) ${w} ORDER BY j.tanggal DESC, a.nama`, params);
  res.json({ status: 'success', data: r.rows });
}));

router.put('/:id', wrap(async (req, res) => {
  const id = toId(req.params.id);
  const lama = await pool.query('SELECT * FROM pemeriksaan_anak WHERE id_periksa = $1', [id]);
  if (!lama.rowCount) throw new HttpError(404, 'Data pemeriksaan tidak ditemukan');
  const o = lama.rows[0];
  const b = {
    id_anak: o.id_anak, id_jadwal: o.id_jadwal,
    berat_badan: Number(req.body.berat_badan ?? o.berat_badan),
    tinggi_badan: Number(req.body.tinggi_badan ?? o.tinggi_badan),
    lingkar_kepala: req.body.lingkar_kepala != null ? Number(req.body.lingkar_kepala) : o.lingkar_kepala != null ? Number(o.lingkar_kepala) : null,
    lila: req.body.lila != null ? Number(req.body.lila) : o.lila != null ? Number(o.lila) : null
  };
  const { usia_bulan } = await proses(b);
  const caraUkur = req.body.cara_ukur ?? o.cara_ukur;
  if (caraUkur && !CARA_UKUR.includes(caraUkur)) throw new HttpError(400, 'cara_ukur tidak valid');
  const r = await pool.query(
    `UPDATE pemeriksaan_anak SET berat_badan=$1, tinggi_badan=$2, lingkar_kepala=$3, lila=$4, cara_ukur=$5, catatan=COALESCE($6, catatan)
     WHERE id_periksa=$7 RETURNING *`,
    [b.berat_badan, b.tinggi_badan, b.lingkar_kepala, b.lila, caraUkur, req.body.catatan ?? null, id]);
  res.json({ status: 'success', usia_bulan, data: r.rows[0] });
}));

router.delete('/:id', wrap(async (req, res) => {
  const r = await pool.query('DELETE FROM pemeriksaan_anak WHERE id_periksa = $1 RETURNING id_periksa', [toId(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Data pemeriksaan tidak ditemukan');
  res.json({ status: 'success', message: 'Data pemeriksaan dihapus' });
}));

module.exports = router;
