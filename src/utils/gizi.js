// Penentuan status gizi balita berdasarkan Berat Badan menurut Umur (BB/U).
// CATATAN: batas di bawah adalah pendekatan dari tabel standar WHO pada umur
// tertentu (bulan) lalu diinterpolasi linear. Untuk tugas kuliah ini memadai,
// tetapi cocokkan ulang dengan tabel resmi Permenkes No. 2 Tahun 2020 bila perlu.
// Format baris: [umur_bulan, -3SD, -2SD, median, +2SD]
const TABEL = {
  L: [
    [0, 2.1, 2.5, 3.3, 4.4], [6, 5.7, 6.4, 7.9, 9.8], [12, 6.9, 7.7, 9.6, 12.0],
    [24, 8.6, 9.7, 12.2, 15.3], [36, 10.0, 11.3, 14.3, 18.3], [48, 11.2, 12.7, 16.3, 21.2],
    [60, 12.4, 14.1, 18.3, 24.2],
  ],
  P: [
    [0, 2.0, 2.4, 3.2, 4.2], [6, 5.1, 5.7, 7.3, 9.3], [12, 6.3, 7.0, 8.9, 11.5],
    [24, 8.1, 9.0, 11.5, 14.8], [36, 9.6, 10.8, 13.9, 18.1], [48, 10.8, 12.3, 16.1, 21.5],
    [60, 11.8, 13.7, 18.2, 24.9],
  ],
};

function usiaBulan(lahir, acuan) {
  const l = new Date(lahir), a = new Date(acuan);
  let m = (a.getUTCFullYear() - l.getUTCFullYear()) * 12 + (a.getUTCMonth() - l.getUTCMonth());
  if (a.getUTCDate() < l.getUTCDate()) m -= 1;
  return Math.max(m, 0);
}

function batas(jk, bulan) {
  const t = TABEL[jk];
  if (bulan >= 60) return t[t.length - 1].slice(1);
  let i = 0;
  while (t[i + 1][0] <= bulan) i++;
  const [b0, ...v0] = t[i];
  const [b1, ...v1] = t[i + 1];
  const f = (bulan - b0) / (b1 - b0);
  return v0.map((x, k) => x + (v1[k] - x) * f);
}

// Rentang kewajaran pengukuran balita (validasi input, bukan diagnosis)
function cekNilaiWajar({ berat_badan, tinggi_badan, lingkar_kepala }) {
  const err = [];
  if (!(berat_badan >= 1 && berat_badan <= 25)) err.push('berat_badan di luar rentang wajar (1-25 kg)');
  if (!(tinggi_badan >= 35 && tinggi_badan <= 125)) err.push('tinggi_badan di luar rentang wajar (35-125 cm)');
  if (lingkar_kepala != null && !(lingkar_kepala >= 25 && lingkar_kepala <= 55))
    err.push('lingkar_kepala di luar rentang wajar (25-55 cm)');
  return err;
}

function tentukanStatusGizi({ jenis_kelamin, tanggal_lahir, tanggal_acuan, berat_badan }) {
  const bulan = usiaBulan(tanggal_lahir, tanggal_acuan);
  const [m3, m2, , p2] = batas(jenis_kelamin, bulan);
  let status = 'baik';
  if (berat_badan < m3) status = 'buruk';
  else if (berat_badan < m2) status = 'kurang';
  else if (berat_badan > p2) status = 'lebih';
  return { usia_bulan: bulan, status_gizi: status };
}

module.exports = { usiaBulan, cekNilaiWajar, tentukanStatusGizi };
