const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { HttpError, wrap, wajib } = require('../utils/helpers');
const { authenticate, optionalAuth } = require('../middleware/auth');
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.'
  }
});
// di wawancara kemarin, kader sempat bilang yang isi sistem tidak selalu kader, tapi bisa petugas posyandu
const JABATAN = ['admin', 'kader', 'bidan', 'ahli_gizi'];

// POST /api/auth/register

router.post('/register', optionalAuth, wrap(async (req, res) => {
  wajib(req.body, ['username', 'password']);
  const { username, password, peran = 'ibu', nik, nama_petugas, jabatan, no_hp } = req.body;
  if (password.length < 6) throw new HttpError(400, 'Kata sandi minimal 6 karakter');
  if (!['ibu', 'petugas', 'admin'].includes(peran)) throw new HttpError(400, 'Peran tidak valid');

  const bolehBuat = peran === 'ibu' ? ['admin', 'petugas'] : ['admin'];
  if (!bolehBuat.includes(req.user?.peran))
    throw new HttpError(403, 'Anda tidak berhak membuat akun dengan peran ini');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let idPetugas = null, idIbu = null;
    if (peran === 'ibu') {
      wajib (req.body, ['nik']);
      const ibu = await client.query('SELECT id_ibu FROM ibu WHERE nik = $1', [nik]);
      if (!ibu.rowCount) throw new HttpError(400, 'NIK belum terdaftar sebagai ibu di posyandu');
      idIbu = ibu.rows[0].id_ibu;
    } else {
      wajib(req.body, ['nama_petugas', 'jabatan']);
      if (!JABATAN.includes(jabatan)) throw new HttpError(400, 'Jabatan tidak valid');
      const p = await client.query(
        'INSERT INTO petugas (nama_petugas, jabatan, no_hp) VALUES ($1,$2,$3) RETURNING id_petugas',
        [nama_petugas, jabatan, no_hp || null]
      );
      idPetugas = p.rows[0].id_petugas;
    }
    const hash = await bcrypt.hash(password, 10);
    const a = await client.query(
      `INSERT INTO akun (id_petugas, id_ibu, username, password_hash, peran, wajib_ganti_password)
      VALUES ($1,$2,$3,$4,$5,$6)
      RETURNING id_akun, username, peran, id_petugas, id_ibu, wajib_ganti_password`,
      [idPetugas, idIbu, username, hash, peran, peran === 'ibu']
    );
    await client.query('COMMIT');
    res.status(201).json({ status: 'success', data: a.rows[0] });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}));

// POST /api/auth/login
router.post('/login', loginLimiter, wrap(async (req, res) => {
  wajib(req.body, ['username', 'password']);
  const { username, password } = req.body;
  const r = await pool.query(
    `SELECT a.*, p.nama_petugas, p.jabatan, i.nama AS nama_ibu
    FROM akun a
    LEFT JOIN petugas p ON p.id_petugas = a.id_petugas
    LEFT JOIN ibu i ON i.id_ibu = a.id_ibu
    WHERE a.username = $1`, [username]);
  const akun = r.rows[0];
  if (!akun || !(await bcrypt.compare(password, akun.password_hash)))
    throw new HttpError(401, 'Username atau kata sandi salah');

  const payload = { id_akun: akun.id_akun, username: akun.username, peran: akun.peran, id_petugas: akun.id_petugas, id_ibu: akun.id_ibu };
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });
  res.json({
    status: 'success', token,
    user: { ...payload, nama: akun.nama_petugas || akun.nama_ibu || akun.username,
        jabatan: akun.jabatan || null, wajib_ganti_password: akun.wajib_ganti_password },
  });
}));

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => res.json({ status: 'success', data: req.user }));

// endpoint
router.post('/ganti-password', authenticate, wrap(async (req, res) => {
  wajib(req.body, ['password_lama', 'password_baru']);
  const { password_lama, password_baru } = req.body;
  if (password_baru.length < 6) throw new HttpError(400, 'Kata sandi minimal 6 karakter');
  const r = await pool.query('SELECT password_hash FROM akun WHERE id_akun = $1', [req.user.id_akun]);
  if (!r.rowCount || !(await bcrypt.compare(password_lama, r.rows[0].password_hash)))
    throw new HttpError(401, 'Kata sandi lama salah');
  const hash = await bcrypt.hash(password_baru, 10);
  await pool.query(
    'UPDATE akun SET password_hash = $1, wajib_ganti_password = FALSE WHERE id_akun = $2',
    [hash, req.user.id_akun]);
  res.json({ status: 'success', message: 'Kata sandi diubah' });
}));


module.exports = router;
