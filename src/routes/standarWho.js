const router = require('express').Router();
const pool = require('../db');
const { HttpError, wrap, toId } = require('../utils/helpers');

const BARIS = (r) => r && {
  indeks: r.indeks, acuan: Number(r.acuan),
  sd_min3: Number(r.sd_min3), sd_min2: Number(r.sd_min2), sd_min1: Number(r.sd_min1), median: Number(r.median),
  sd_plus1: Number(r.sd_plus1), sd_plus2: Number(r.sd_plus2), sd_plus3: Number(r.sd_plus3),
};
const cari = async (indeks, jk, acuan) => BARIS((await pool.query(
  'SELECT * FROM standar_who WHERE indeks = $1 AND jenis_kelamin = $2 AND acuan = $3', [indeks, jk, acuan])).rows[0]);

// GET /api/standar-who/anak?id_anak=1&id_jadwal=2&tinggi=88
// Acuan WHO untuk satu anak pada satu jadwal (umur dihitung sama persis seperti trigger di database).
// Dipakai form pemeriksaan untuk "rentang wajar" sebelum data disimpan. tinggi opsional (untuk BB/TB).
router.get('/anak', wrap(async (req, res) => {
  const r = await pool.query(
    `SELECT a.jenis_kelamin,
            (EXTRACT(YEAR FROM age(j.tanggal, a.tanggal_lahir))*12 + EXTRACT(MONTH FROM age(j.tanggal, a.tanggal_lahir)))::int AS umur
     FROM anak a, jadwal_posyandu j WHERE a.id_anak = $1 AND j.id_jadwal = $2`,
    [toId(req.query.id_anak, 'id_anak'), toId(req.query.id_jadwal, 'id_jadwal')]);
  if (!r.rowCount) throw new HttpError(404, 'Balita atau jadwal tidak ditemukan');
  const { jenis_kelamin: jk, umur } = r.rows[0];
  if (umur < 0 || umur > 60) return res.json({ status: 'success', data: { jenis_kelamin: jk, umur_bulan: umur, bbu: null, tbu: null, bbtb: null, lku: null } });
  const baby = umur < 24;
  const tinggi = Number(req.query.tinggi);
  const data = {
    jenis_kelamin: jk, umur_bulan: umur,
    bbu: await cari('BBU', jk, umur),
    tbu: await cari(baby ? 'PBU' : 'TBU', jk, umur),
    bbtb: tinggi > 0 ? await cari(baby ? 'BBPB' : 'BBTB', jk, Math.round(tinggi * 2) / 2) : null,
    lku: await cari('LKU', jk, umur),
  };
  res.json({ status: 'success', data });
}));

// GET /api/standar-who/kurva?indeks=BBU&jk=L&dari=19&sampai=24  -> pita SD per bulan untuk grafik KMS
router.get('/kurva', wrap(async (req, res) => {
  const indeks = String(req.query.indeks || 'BBU').toUpperCase();
  if (!['BBU', 'PBU', 'TBU', 'LKU'].includes(indeks)) throw new HttpError(400, 'indeks harus BBU, PBU, TBU, atau LKU');
  const jk = String(req.query.jk || '').toUpperCase();
  if (!['L', 'P'].includes(jk)) throw new HttpError(400, 'jk harus L atau P');
  const dari = Math.max(parseInt(req.query.dari) || 0, 0), sampai = Math.min(parseInt(req.query.sampai) || 60, 60);
  const r = await pool.query(
    `SELECT * FROM standar_who WHERE indeks = $1 AND jenis_kelamin = $2 AND acuan BETWEEN $3 AND $4 ORDER BY acuan`,
    [indeks, jk, dari, sampai]);
  res.json({ status: 'success', data: r.rows.map(BARIS) });
}));

module.exports = router;
