-- =====================================================================
-- POSYANDU (daftar posyandu. Dipakai ibu, petugas, dan jadwal)
-- =====================================================================
CREATE TABLE posyandu (
  id_posyandu SERIAL PRIMARY KEY,
  nama        VARCHAR(100) NOT NULL,
  alamat      TEXT,
  desa        VARCHAR(100) NOT NULL,
  kecamatan   VARCHAR(100) NOT NULL,
  kabupaten   VARCHAR(100) NOT NULL,
  UNIQUE (nama, desa)
);

-- =====================================================================
-- TABEL INTI
-- =====================================================================
CREATE TABLE ibu (
  id_ibu           SERIAL PRIMARY KEY,
  nik              CHAR(16) NOT NULL UNIQUE,
  nama             VARCHAR(100) NOT NULL,
  tanggal_lahir    DATE NOT NULL,
  alamat           TEXT,
  nama_ayah        VARCHAR(100), -- pengganti kalo tidak ada ibu
  nik_ayah         CHAR(16) UNIQUE CHECK (nik_ayah ~ '^[0-9]{16}$'), -- pengganti kalo tidak ada ibu
  no_hp            VARCHAR(15),
  id_posyandu      INT NOT NULL REFERENCES posyandu(id_posyandu), -- ini persiapan skema multi-posyandu, tapi saat ini nggk dipake dulu
  created_at       TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE anak (
  id_anak       SERIAL PRIMARY KEY,
  id_ibu        INT NOT NULL REFERENCES ibu(id_ibu) ON DELETE CASCADE,
  nama          VARCHAR(100) NOT NULL,
  nik           CHAR(16) UNIQUE CHECK (nik ~ '^[0-9]{16}$'),
  tempat_lahir  VARCHAR(100),
  punya_buku_kia BOOLEAN NOT NULL DEFAULT FALSE,
  jenis_kelamin CHAR(1) NOT NULL CHECK (jenis_kelamin IN ('L','P')),
  tanggal_lahir DATE NOT NULL,
  berat_lahir   NUMERIC(4,2)
);
CREATE TABLE petugas (
  id_petugas   SERIAL PRIMARY KEY,
  nama_petugas VARCHAR(100) NOT NULL,
  jabatan      VARCHAR(50)  NOT NULL,
  no_hp        VARCHAR(15),
  id_posyandu  INT REFERENCES posyandu(id_posyandu)
);

CREATE TABLE akun (
  id_akun              SERIAL PRIMARY KEY,
  id_petugas           INT REFERENCES petugas(id_petugas) ON DELETE CASCADE,
  id_ibu               INT REFERENCES ibu(id_ibu) ON DELETE CASCADE,
  username             VARCHAR(50) NOT NULL UNIQUE,
  password_hash        TEXT NOT NULL,
  peran                VARCHAR(10) NOT NULL CHECK (peran IN ('admin','petugas','ibu')),
  wajib_ganti_password BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE jadwal_posyandu (
  id_jadwal     SERIAL PRIMARY KEY,
  id_posyandu   INT NOT NULL REFERENCES posyandu(id_posyandu),
  nama_kegiatan VARCHAR(100) NOT NULL,
  tanggal       DATE NOT NULL,
  jam_mulai     TIME NOT NULL,
  jam_selesai   TIME NOT NULL,
  lokasi        VARCHAR(150),
  keterangan    TEXT,
  CHECK (jam_selesai > jam_mulai)
);

-- Tabel kehadiran lupa banget
CREATE TABLE IF NOT EXISTS kehadiran (
  id_kehadiran SERIAL PRIMARY KEY,
  id_anak      INT NOT NULL REFERENCES anak(id_anak) ON DELETE CASCADE,
  id_jadwal    INT NOT NULL REFERENCES jadwal_posyandu(id_jadwal) ON DELETE CASCADE,
  id_petugas   INT REFERENCES petugas(id_petugas),
  dicatat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id_anak, id_jadwal)
);
CREATE INDEX IF NOT EXISTS idx_kehadiran_jadwal ON kehadiran (id_jadwal);

-- =====================================================================
-- STANDAR_WHO: tabel acuan untuk menghitung z-score (diisi dari WHO dan Permenkes 2/2020)
-- indeks: BBU (berat/umur), PBU (panjang/umur, 0-24 bln), TBU (tinggi/umur, 24-60 bln),
--         BBPB (berat/panjang, 0-24 bln), BBTB (berat/tinggi, 24-60 bln)
-- acuan : umur dalam bulan (BBU/PBU/TBU) atau panjang/tinggi dalam cm (BBPB/BBTB)
-- =====================================================================

CREATE TABLE standar_who (
  id_standar    SERIAL PRIMARY KEY,
  indeks        VARCHAR(4) NOT NULL CHECK (indeks IN ('BBU','PBU','TBU','BBPB','BBTB','LKU')),
  jenis_kelamin CHAR(1)    NOT NULL CHECK (jenis_kelamin IN ('L','P')),
  acuan         NUMERIC(5,1) NOT NULL,
  sd_min3       NUMERIC(6,2) NOT NULL,
  sd_min2       NUMERIC(6,2) NOT NULL,
  sd_min1       NUMERIC(6,2) NOT NULL,
  median        NUMERIC(6,2) NOT NULL,
  sd_plus1      NUMERIC(6,2) NOT NULL,
  sd_plus2      NUMERIC(6,2) NOT NULL,
  sd_plus3      NUMERIC(6,2) NOT NULL,
  UNIQUE (indeks, jenis_kelamin, acuan),
  CHECK (sd_min3 < sd_min2 AND sd_min2 < sd_min1 AND sd_min1 < median
         AND median < sd_plus1 AND sd_plus1 < sd_plus2 AND sd_plus2 < sd_plus3)
);

CREATE TABLE pemeriksaan_anak (
  id_periksa     SERIAL PRIMARY KEY,
  id_anak        INT NOT NULL REFERENCES anak(id_anak) ON DELETE CASCADE,
  id_jadwal      INT NOT NULL REFERENCES jadwal_posyandu(id_jadwal),
  id_petugas     INT REFERENCES petugas(id_petugas),
  berat_badan    NUMERIC(5,2) NOT NULL,
  tinggi_badan   NUMERIC(5,1) NOT NULL,
  lingkar_kepala NUMERIC(4,1),
  lila           NUMERIC(4,1),
  cara_ukur      VARCHAR(20) CHECK (cara_ukur IN ('timbangan duduk','timbangan berdiri')),
  status_gizi    VARCHAR(10) CHECK (status_gizi IN ('baik','kurang','buruk','lebih')),
  catatan        TEXT,

  -- kolom di bawah ini diisi otomatis oleh trigger (kader tidak perlu mengisi)
  umur_bulan     INT,
  z_bbu          NUMERIC(5,2), -- z-score berat menurut umur
  z_tbu          NUMERIC(5,2), -- z-score panjang/tinggi menurut umur (stunting)
  z_bbtb         NUMERIC(5,2), -- z-score berat menurut panjang/tinggi
  naik_bb        BOOLEAN,      -- berat naik dibanding bulan lalu? (dasar "N" pada SKDN)
  UNIQUE (id_anak, id_jadwal) -- satu baris = anak hadir pada jadwal tsb
);

CREATE TABLE imunisasi (
  id_imunisasi   SERIAL PRIMARY KEY,
  nama_imunisasi VARCHAR(50) NOT NULL UNIQUE,
  keterangan     TEXT,
  jumlah_dosis   INT CHECK (jumlah_dosis > 0),
  umur_anjuran_bulan INT CHECK (umur_anjuran_bulan >= 0)
);

CREATE TABLE riwayat_imunisasi (
  id_riwayat       SERIAL PRIMARY KEY,
  id_anak          INT NOT NULL REFERENCES anak(id_anak) ON DELETE CASCADE,
  id_imunisasi     INT NOT NULL REFERENCES imunisasi(id_imunisasi),
  id_jadwal        INT REFERENCES jadwal_posyandu(id_jadwal),
  dosis_ke         INT NOT NULL DEFAULT 1 CHECK (dosis_ke > 0),
  tanggal_diberikan DATE NOT NULL,
  UNIQUE (id_anak, id_imunisasi, dosis_ke)
);

-- =====================================================================
-- LAYANAN: pelayanan balita lain di Format 7 ngikutin si tabel Permenkes itu (Vit A, Fe, PMT, oralit, diare)
-- =====================================================================
CREATE TABLE layanan (
  id_layanan   SERIAL PRIMARY KEY,
  kode         VARCHAR(20) NOT NULL UNIQUE,
  nama_layanan VARCHAR(60) NOT NULL,
  jenis        VARCHAR(10) NOT NULL DEFAULT 'layanan' CHECK (jenis IN ('layanan','kasus')),
  keterangan   TEXT
);

CREATE TABLE riwayat_layanan (
  id_riwayat_layanan SERIAL PRIMARY KEY,
  id_layanan  INT NOT NULL REFERENCES layanan(id_layanan),
  id_anak     INT NOT NULL REFERENCES anak(id_anak) ON DELETE CASCADE,
  id_jadwal   INT REFERENCES jadwal_posyandu(id_jadwal),
  id_petugas  INT REFERENCES petugas(id_petugas),
  dosis_ke    INT NOT NULL DEFAULT 1 CHECK (dosis_ke > 0),
  tanggal     DATE NOT NULL DEFAULT CURRENT_DATE,
  keterangan  TEXT
);

-- =====================================================================
-- NOTIFIKASI (jadwal posyandu & pengingat untuk ibu)
-- =====================================================================
CREATE TABLE notifikasi (
  id_notifikasi SERIAL PRIMARY KEY,
  id_akun       INT NOT NULL REFERENCES akun(id_akun) ON DELETE CASCADE,
  id_pengirim   INT REFERENCES akun(id_akun) ON DELETE SET NULL,
  id_jadwal     INT REFERENCES jadwal_posyandu(id_jadwal) ON DELETE CASCADE,
  jenis         VARCHAR(10) NOT NULL CHECK (jenis IN ('jadwal','pengingat','info')),
  judul         VARCHAR(100) NOT NULL,
  isi           TEXT NOT NULL,
  dibaca        BOOLEAN NOT NULL DEFAULT FALSE,
  dibaca_pada   TIMESTAMP,
  dikirim_pada  TIMESTAMP NOT NULL DEFAULT NOW()
);

-- [BARU] Token push notification (React Native). Satu akun bisa punya banyak HP.
CREATE TABLE perangkat_akun (
  id_perangkat SERIAL PRIMARY KEY,
  id_akun      INT NOT NULL REFERENCES akun(id_akun) ON DELETE CASCADE,
  token        TEXT NOT NULL UNIQUE,
  platform     VARCHAR(10) NOT NULL CHECK (platform IN ('android','ios')),
  diperbarui   TIMESTAMP NOT NULL DEFAULT NOW()
);

-- =====================================================================
-- INDEKS
-- =====================================================================
CREATE INDEX idx_anak_ibu ON anak(id_ibu);
CREATE INDEX idx_anak_nama ON anak(LOWER(nama));
CREATE INDEX idx_pa_jadwal ON pemeriksaan_anak(id_jadwal);
CREATE INDEX idx_ibu_posyandu ON ibu(id_posyandu);
CREATE INDEX idx_jadwal_posy_tgl ON jadwal_posyandu(id_posyandu, tanggal);
CREATE INDEX idx_notif_akun ON notifikasi(id_akun, dibaca, dikirim_pada DESC); 
CREATE INDEX idx_rl_anak ON riwayat_layanan(id_anak);
CREATE INDEX idx_rl_jadwal ON riwayat_layanan(id_jadwal);


-- =====================================================================
-- FUNGSI HITUNG Z-SCORE & KATEGORI STATUS GIZI
-- =====================================================================
-- Z-score metode tabel (rumus pada Permenkes 2/2020):
--   nilai < median : z = (nilai - median) / (median - (-1 SD))
--   nilai > median : z = (nilai - median) / ((+1 SD) - median)
-- Hasil NULL bila baris acuan di standar_who belum diisi.
CREATE OR REPLACE FUNCTION fn_hitung_z(p_indeks TEXT, p_jk CHAR, p_acuan NUMERIC, p_nilai NUMERIC)
RETURNS NUMERIC
LANGUAGE plpgsql STABLE AS $$
DECLARE
  s standar_who%ROWTYPE;
  z NUMERIC;
BEGIN
  IF p_nilai IS NULL OR p_acuan IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO s FROM standar_who
   WHERE indeks = p_indeks AND jenis_kelamin = p_jk AND acuan = p_acuan;
  IF NOT FOUND THEN RETURN NULL; END IF;

  IF p_nilai < s.median THEN
    z := (p_nilai - s.median) / (s.median - s.sd_min1);
  ELSIF p_nilai > s.median THEN
    z := (p_nilai - s.median) / (s.sd_plus1 - s.median);
  ELSE
    z := 0;
  END IF;
  RETURN ROUND(z, 2);
END $$;

-- Kategori status gizi menurut ambang batas Permenkes 2/2020
CREATE OR REPLACE FUNCTION fn_kategori_bbu(z NUMERIC) RETURNS TEXT
LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN z IS NULL THEN NULL
    WHEN z < -3 THEN 'Berat badan sangat kurang'
    WHEN z < -2 THEN 'Berat badan kurang'
    WHEN z <= 1 THEN 'Berat badan normal'
    ELSE 'Risiko berat badan lebih'
  END $$;

CREATE OR REPLACE FUNCTION fn_kategori_tbu(z NUMERIC) RETURNS TEXT
LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN z IS NULL THEN NULL
    WHEN z < -3 THEN 'Sangat pendek'
    WHEN z < -2 THEN 'Pendek'
    WHEN z <= 3 THEN 'Normal'
    ELSE 'Tinggi'
  END $$;

CREATE OR REPLACE FUNCTION fn_kategori_bbtb(z NUMERIC) RETURNS TEXT
LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN z IS NULL THEN NULL
    WHEN z < -3 THEN 'Gizi buruk'
    WHEN z < -2 THEN 'Gizi kurang'
    WHEN z <= 1 THEN 'Gizi baik'
    WHEN z <= 2 THEN 'Berisiko gizi lebih'
    WHEN z <= 3 THEN 'Gizi lebih'
    ELSE 'Obesitas' -- > +3 SD (verifikasi dengan lampiran Permenkes)
  END $$;


-- =====================================================================
-- TRIGGER: saat kader menyimpan pemeriksaan anak (cukup isi berat & tinggi),
-- kolom umur_bulan, z_bbu, z_tbu, z_bbtb, dan naik_bb dihitung otomatis.
-- Asumsi:
--  * umur = bulan penuh (2 bulan 29 hari dihitung 2 bulan)
--  * umur < 24 bulan memakai indeks panjang badan (PBU/BBPB); >= 24 bulan memakai tinggi (TBU/BBTB)
--  * panjang/tinggi untuk BB/PB-TB dibulatkan ke 0,5 cm terdekat
--  * naik_bb disederhanakan: berat > berat penimbangan BULAN KALENDER SEBELUMNYA;
--    NULL bila bulan lalu tidak ditimbang
-- =====================================================================
CREATE OR REPLACE FUNCTION trg_pemeriksaan_anak_hitung() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_lahir DATE;
  v_jk    CHAR(1);
  v_tgl   DATE;
  v_umur  INT;
  v_tb_acuan NUMERIC;
  v_prev_bb  NUMERIC;
BEGIN
  SELECT tanggal_lahir, jenis_kelamin INTO v_lahir, v_jk FROM anak WHERE id_anak = NEW.id_anak;
  SELECT tanggal INTO v_tgl FROM jadwal_posyandu WHERE id_jadwal = NEW.id_jadwal;

  IF v_lahir IS NULL OR v_tgl IS NULL THEN RETURN NEW; END IF;

  v_umur := (EXTRACT(YEAR FROM AGE(v_tgl, v_lahir)) * 12
           + EXTRACT(MONTH FROM AGE(v_tgl, v_lahir)))::INT;
  NEW.umur_bulan := v_umur;

  NEW.z_bbu := NULL; NEW.z_tbu := NULL; NEW.z_bbtb := NULL;
  IF v_umur BETWEEN 0 AND 60 THEN
    v_tb_acuan := ROUND(NEW.tinggi_badan * 2) / 2;
    NEW.z_bbu := fn_hitung_z('BBU', v_jk, v_umur, NEW.berat_badan);
    IF v_umur < 24 THEN
      NEW.z_tbu  := fn_hitung_z('PBU',  v_jk, v_umur,     NEW.tinggi_badan);
      NEW.z_bbtb := fn_hitung_z('BBPB', v_jk, v_tb_acuan, NEW.berat_badan);
    ELSE
      NEW.z_tbu  := fn_hitung_z('TBU',  v_jk, v_umur,     NEW.tinggi_badan);
      NEW.z_bbtb := fn_hitung_z('BBTB', v_jk, v_tb_acuan, NEW.berat_badan);
    END IF;
  END IF;

  SELECT pa.berat_badan INTO v_prev_bb
    FROM pemeriksaan_anak pa
    JOIN jadwal_posyandu j ON j.id_jadwal = pa.id_jadwal
   WHERE pa.id_anak = NEW.id_anak
     AND date_trunc('month', j.tanggal) = date_trunc('month', v_tgl) - INTERVAL '1 month'
   ORDER BY j.tanggal DESC
   LIMIT 1;

  NEW.status_gizi := CASE
    WHEN NEW.z_bbu IS NULL THEN NEW.status_gizi
    WHEN NEW.z_bbu < -3 THEN 'buruk'
    WHEN NEW.z_bbu < -2 THEN 'kurang'
    WHEN NEW.z_bbu >  1 THEN 'lebih'
    ELSE 'baik' END;
  NEW.naik_bb := CASE WHEN v_prev_bb IS NULL THEN NULL ELSE NEW.berat_badan > v_prev_bb END;
  RETURN NEW;
END $$;

CREATE TRIGGER trg_pa_hitung
  BEFORE INSERT OR UPDATE OF berat_badan, tinggi_badan, id_anak, id_jadwal
  ON pemeriksaan_anak
  FOR EACH ROW EXECUTE FUNCTION trg_pemeriksaan_anak_hitung();


-- =====================================================================
-- Data KMS per anak per penimbangan (untuk grafik & dashboard)
-- =====================================================================
CREATE VIEW v_kms_anak AS
SELECT
  pa.id_periksa,
  a.id_anak, a.nik AS nik_anak, a.nama AS nama_anak, a.jenis_kelamin, a.tanggal_lahir,
  i.id_ibu,  i.nama AS nama_ibu,
  j.id_posyandu, j.id_jadwal, j.tanggal AS tanggal_periksa,
  pa.umur_bulan,
  pa.berat_badan, pa.tinggi_badan, pa.lingkar_kepala,
  pa.berat_badan - LAG(pa.berat_badan) OVER w AS selisih_bb,
  pa.naik_bb,
  pa.z_bbu, pa.z_tbu, pa.z_bbtb,
  fn_kategori_bbu(pa.z_bbu)   AS kategori_bbu,
  fn_kategori_tbu(pa.z_tbu)   AS kategori_tbu,
  fn_kategori_bbtb(pa.z_bbtb) AS kategori_bbtb,
  (pa.z_tbu < -2)             AS indikasi_stunting,
  -- label ringkas buatan sendiri (bukan istilah Permenkes), untuk tampilan ke ibu
  CASE
    WHEN pa.z_bbu IS NULL AND pa.z_tbu IS NULL AND pa.z_bbtb IS NULL THEN 'Belum dinilai'
    WHEN COALESCE(pa.z_bbu  BETWEEN -2 AND 1, TRUE)
     AND COALESCE(pa.z_tbu  BETWEEN -2 AND 3, TRUE)
     AND COALESCE(pa.z_bbtb BETWEEN -2 AND 1, TRUE) THEN 'Baik'
    ELSE 'Perlu perhatian'
  END AS status_ringkas,
  -- pita referensi BB/U untuk menggambar grafik KMS
  bb.sd_min3 AS bbu_min3, bb.sd_min2 AS bbu_min2, bb.median AS bbu_median, bb.sd_plus1 AS bbu_plus1,
  pa.status_gizi, pa.catatan
FROM pemeriksaan_anak pa
JOIN anak a            ON a.id_anak = pa.id_anak
JOIN ibu i             ON i.id_ibu = a.id_ibu
JOIN jadwal_posyandu j ON j.id_jadwal = pa.id_jadwal
LEFT JOIN standar_who bb
       ON bb.indeks = 'BBU' AND bb.jenis_kelamin = a.jenis_kelamin AND bb.acuan = pa.umur_bulan
WINDOW w AS (PARTITION BY pa.id_anak ORDER BY j.tanggal);

-- Rekap SKDN per posyandu per bulan
--   S = balita (0-59 bln) di wilayah posyandu pada bulan itu
--   K = balita yang sudah pernah punya data KMS (pernah ditimbang) s/d bulan itu
--   D = balita yang ditimbang pada bulan itu
--   N = balita yang ditimbang dan berat badannya naik
CREATE VIEW v_skdn_bulanan AS
WITH bln AS (
  SELECT DISTINCT id_posyandu, date_trunc('month', tanggal)::date AS bulan
  FROM jadwal_posyandu
),
sasaran AS (
  SELECT b.id_posyandu, b.bulan, a.id_anak
  FROM bln b
  JOIN ibu i  ON i.id_posyandu = b.id_posyandu
  JOIN anak a ON a.id_ibu = i.id_ibu
  WHERE a.tanggal_lahir <  (b.bulan + INTERVAL '1 month')
    AND a.tanggal_lahir >  (b.bulan + INTERVAL '1 month' - INTERVAL '60 months')
),
s_agg AS (
  SELECT id_posyandu, bulan, COUNT(*) AS s FROM sasaran GROUP BY id_posyandu, bulan
),
k_agg AS (
  SELECT sa.id_posyandu, sa.bulan, COUNT(*) AS k
  FROM sasaran sa
  WHERE EXISTS (
    SELECT 1 FROM pemeriksaan_anak pa
    JOIN jadwal_posyandu j ON j.id_jadwal = pa.id_jadwal
    WHERE pa.id_anak = sa.id_anak AND j.tanggal < sa.bulan + INTERVAL '1 month')
  GROUP BY sa.id_posyandu, sa.bulan
),
dn_agg AS (
  SELECT j.id_posyandu, date_trunc('month', j.tanggal)::date AS bulan,
         COUNT(DISTINCT pa.id_anak) AS d,
         COUNT(DISTINCT pa.id_anak) FILTER (WHERE pa.naik_bb) AS n
  FROM pemeriksaan_anak pa
  JOIN jadwal_posyandu j ON j.id_jadwal = pa.id_jadwal
  GROUP BY j.id_posyandu, date_trunc('month', j.tanggal)
)
SELECT
  b.id_posyandu, b.bulan,
  COALESCE(sa.s, 0) AS s, COALESCE(ka.k, 0) AS k,
  COALESCE(dn.d, 0) AS d, COALESCE(dn.n, 0) AS n,
  ROUND(100.0 * ka.k / NULLIF(sa.s, 0), 1) AS k_per_s,
  ROUND(100.0 * dn.d / NULLIF(ka.k, 0), 1) AS d_per_k,
  ROUND(100.0 * dn.d / NULLIF(sa.s, 0), 1) AS d_per_s,
  ROUND(100.0 * dn.n / NULLIF(dn.d, 0), 1) AS n_per_d,
  ROUND(100.0 * dn.n / NULLIF(sa.s, 0), 1) AS n_per_s
FROM bln b
LEFT JOIN s_agg  sa ON sa.id_posyandu = b.id_posyandu AND sa.bulan = b.bulan
LEFT JOIN k_agg  ka ON ka.id_posyandu = b.id_posyandu AND ka.bulan = b.bulan
LEFT JOIN dn_agg dn ON dn.id_posyandu = b.id_posyandu AND dn.bulan = b.bulan;