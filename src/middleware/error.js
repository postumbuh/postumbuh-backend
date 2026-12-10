// Pemetaan galat PostgreSQL ke respons HTTP yang ramah
module.exports = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Terjadi kesalahan pada server';
  switch (err.code) {
    case '23505': status = 409; message = 'Data sudah ada (duplikat)'; break;
    case '23503': status = 400; message = 'Data terkait tidak ditemukan atau masih dipakai'; break;
    case '23514': status = 400; message = 'Nilai melanggar aturan data (constraint)'; break;
    case '22P02': case '22007': case '22008': status = 400; message = 'Format data tidak valid'; break;
    case '23502': status = 400; message = 'Data wajib tidak boleh kosong (belum diisi)'; break;
  }
  if (status >= 500) console.error(err);
  res.status(status).json({ status: 'error', message });
};
