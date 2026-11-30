class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function wajib(body, fields) {
  const kosong = fields.filter((f) => body[f] === undefined || body[f] === null || body[f] === '');
  if (kosong.length) throw new HttpError(400, `Field wajib diisi: ${kosong.join(', ')}`);
}
function toId(v, nama = 'id') {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, `${nama} tidak valid`);
  return n;
}
function paging(q) {
  const page = Math.max(parseInt(q.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(q.limit) || 10, 1), 100);
  return { page, limit, offset: (page - 1) * limit };
}
module.exports = { HttpError, wrap, wajib, toId, paging };
