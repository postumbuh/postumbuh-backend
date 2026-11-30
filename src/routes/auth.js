const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { HttpError, wrap, wajib } = require('../utils/helpers');
const { authenticate, optionalAuth } = require('../middleware/auth');

// POST /api/auth/register
// - peran "ibu": terbuka, username HARUS sama dengan NIK ibu yang sudah terdaftar
// - peran "petugas"/"admin": hanya boleh dibuat oleh admin (Bearer token admin)
router.post('/register', optionalAuth, wrap(async (req, res) => {
  wajib(req.body, ['username', 'password']);
  const { username, password, peran = 'ibu', nama_petugas, jabatan, no_hp } = req.body;
  if (password.length < 6) throw new HttpError(400, 'Kata sandi minimal 6 karakter');
  if (!['ibu', 'petugas', 'admin'].includes(peran)) throw new HttpError(400, 'Peran tidak valid');

  if (peran !== 'ibu' && req.user?.peran !== 'admin')
    throw new HttpError(403, 'Hanya admin yang boleh membuat akun petugas/admin');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let idPetugas = null;
    if (peran === 'ibu') {
      const ibu = await client.query('SELECT 1 FROM ibu WHERE nik = $1', [username]);
      if (!ibu.rowCount) throw new HttpError(400, 'NIK belum terdaftar sebagai ibu di posyandu');
    } else {
      wajib(req.body, ['nama_petugas', 'jabatan']);
      const p = await client.query(
        'INSERT INTO petugas (nama_petugas, jabatan, no_hp) VALUES ($1,$2,$3) RETURNING id_petugas',
        [nama_petugas, jabatan, no_hp || null]
      );
      idPetugas = p.rows[0].id_petugas;
    }
    const hash = await bcrypt.hash(password, 10);
    const a = await client.query(
      `INSERT INTO akun (id_petugas, username, password_hash, peran)
       VALUES ($1,$2,$3,$4) RETURNING id_akun, username, peran, id_petugas`,
      [idPetugas, username, hash, peran]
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
router.post('/login', wrap(async (req, res) => {
  wajib(req.body, ['username', 'password']);
  const { username, password } = req.body;
  const r = await pool.query(
    `SELECT a.*, p.nama_petugas, p.jabatan FROM akun a
     LEFT JOIN petugas p USING (id_petugas) WHERE a.username = $1`, [username]);
  const akun = r.rows[0];
  if (!akun || !(await bcrypt.compare(password, akun.password_hash)))
    throw new HttpError(401, 'Username atau kata sandi salah');

  const payload = { id_akun: akun.id_akun, username: akun.username, peran: akun.peran, id_petugas: akun.id_petugas };
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });
  res.json({
    status: 'success', token,
    user: { ...payload, nama: akun.nama_petugas || akun.username, jabatan: akun.jabatan || null },
  });
}));

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => res.json({ status: 'success', data: req.user }));

module.exports = router;
