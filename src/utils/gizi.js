// Utilitas validasi pengukuran balita.
// Perhitungan z-score dan acuan WHO dilakukan di database (tabel standar_who + trigger),
function usiaBulan(lahir, acuan) {
  const l = new Date(lahir), a = new Date(acuan);
  let m = (a.getUTCFullYear() - l.getUTCFullYear()) * 12 + (a.getUTCMonth() - l.getUTCMonth());
  if (a.getUTCDate() < l.getUTCDate()) m -= 1;
  return Math.max(m, 0);
}

const CARA_UKUR = ['timbangan duduk', 'timbangan berdiri'];

// Rentang kewajaran pengukuran balita (validasi input, bukan diagnosis)
function cekNilaiWajar({ berat_badan, tinggi_badan, lingkar_kepala, lila }) {
  const err = [];
  if (!(berat_badan >= 1 && berat_badan <= 25)) err.push('berat_badan di luar rentang wajar (1-25 kg)');
  if (!(tinggi_badan >= 35 && tinggi_badan <= 125)) err.push('tinggi_badan di luar rentang wajar (35-125 cm)');
  if (lingkar_kepala != null && !(lingkar_kepala >= 25 && lingkar_kepala <= 55))
    err.push('lingkar_kepala di luar rentang wajar (25-55 cm)');
  if (lila != null && !(lila >= 5 && lila <= 25))
    err.push('lila di luar rentang wajar (5-25 cm)');
  return err;
}

module.exports = { usiaBulan, cekNilaiWajar, CARA_UKUR };