const jwt = require('jsonwebtoken');
const { HttpError } = require('../utils/helpers');

function ambilToken(req) {
  const h = req.headers.authorization || '';
  return h.startsWith('Bearer ') ? h.slice(7) : null;
}

function authenticate(req, res, next) {
  const token = ambilToken(req);
  if (!token) return next(new HttpError(401, 'Token tidak ditemukan'));
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new HttpError(401, 'Token tidak valid atau kedaluwarsa'));
  }
}

// Seperti authenticate, tetapi tidak gagal bila token tidak ada
function optionalAuth(req, res, next) {
  const token = ambilToken(req);
  if (!token) return next();
  try { req.user = jwt.verify(token, process.env.JWT_SECRET); } catch {}
  next();
}

const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user?.peran) ? next() : next(new HttpError(403, 'Akses ditolak untuk peran ini'));

module.exports = { authenticate, optionalAuth, authorize };
