-- Skema basis data: Web App Monitoring Kesehatan Ibu & Anak + Jadwal Posyandu
-- Target: PostgreSQL (kompatibel Neon / Supabase)

DROP TABLE IF EXISTS riwayat_imunisasi, imunisasi, pemeriksaan_anak, pemeriksaan_ibu,
  akun, petugas, jadwal_posyandu, anak, ibu CASCADE;

CREATE TABLE ibu (
  id_ibu           SERIAL PRIMARY KEY,
  nik              CHAR(16) NOT NULL UNIQUE,
  nama             VARCHAR(100) NOT NULL,
  tanggal_lahir    DATE NOT NULL,
  alamat           TEXT,
  no_hp            VARCHAR(15),
  status_kehamilan VARCHAR(15) NOT NULL DEFAULT 'tidak_hamil'
                   CHECK (status_kehamilan IN ('hamil','tidak_hamil')),
  hpl              DATE,
  created_at       TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE anak (
  id_anak       SERIAL PRIMARY KEY,
  id_ibu        INT NOT NULL REFERENCES ibu(id_ibu) ON DELETE CASCADE,
  nama          VARCHAR(100) NOT NULL,
  jenis_kelamin CHAR(1) NOT NULL CHECK (jenis_kelamin IN ('L','P')),
  tanggal_lahir DATE NOT NULL,
  berat_lahir   NUMERIC(4,2)
);

CREATE TABLE jadwal_posyandu (
  id_jadwal     SERIAL PRIMARY KEY,
  nama_kegiatan VARCHAR(100) NOT NULL,
  tanggal       DATE NOT NULL,
  jam_mulai     TIME NOT NULL,
  jam_selesai   TIME NOT NULL,
  lokasi        VARCHAR(150),
  keterangan    TEXT,
  CHECK (jam_selesai > jam_mulai)
);

CREATE TABLE petugas (
  id_petugas   SERIAL PRIMARY KEY,
  nama_petugas VARCHAR(100) NOT NULL,
  jabatan      VARCHAR(10) NOT NULL CHECK (jabatan IN ('admin','kader','bidan')),
  no_hp        VARCHAR(15)
);

CREATE TABLE akun (
  id_akun       SERIAL PRIMARY KEY,
  id_petugas    INT UNIQUE REFERENCES petugas(id_petugas) ON DELETE CASCADE,
  username      VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  peran         VARCHAR(10) NOT NULL CHECK (peran IN ('admin','petugas','ibu'))
);

CREATE TABLE pemeriksaan_ibu (
  id_periksa           SERIAL PRIMARY KEY,
  id_ibu               INT NOT NULL REFERENCES ibu(id_ibu) ON DELETE CASCADE,
  id_jadwal            INT NOT NULL REFERENCES jadwal_posyandu(id_jadwal),
  id_petugas           INT REFERENCES petugas(id_petugas),
  berat_badan          NUMERIC(5,2),
  tekanan_darah        VARCHAR(10) CHECK (tekanan_darah ~ '^[0-9]{2,3}/[0-9]{2,3}$'),
  lila                 NUMERIC(4,1),
  usia_kehamilan_minggu INT CHECK (usia_kehamilan_minggu BETWEEN 0 AND 45),
  catatan              TEXT,
  UNIQUE (id_ibu, id_jadwal)
);

CREATE TABLE pemeriksaan_anak (
  id_periksa     SERIAL PRIMARY KEY,
  id_anak        INT NOT NULL REFERENCES anak(id_anak) ON DELETE CASCADE,
  id_jadwal      INT NOT NULL REFERENCES jadwal_posyandu(id_jadwal),
  id_petugas     INT REFERENCES petugas(id_petugas),
  berat_badan    NUMERIC(5,2) NOT NULL,
  tinggi_badan   NUMERIC(5,1) NOT NULL,
  lingkar_kepala NUMERIC(4,1),
  status_gizi    VARCHAR(10) CHECK (status_gizi IN ('baik','kurang','buruk','lebih')),
  catatan        TEXT,
  UNIQUE (id_anak, id_jadwal)  -- satu baris = anak hadir pada jadwal tsb
);

CREATE TABLE imunisasi (
  id_imunisasi   SERIAL PRIMARY KEY,
  nama_imunisasi VARCHAR(50) NOT NULL UNIQUE,
  keterangan     TEXT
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

CREATE INDEX idx_anak_ibu ON anak(id_ibu);
CREATE INDEX idx_anak_nama ON anak(LOWER(nama));
CREATE INDEX idx_pa_jadwal ON pemeriksaan_anak(id_jadwal);
CREATE INDEX idx_pi_jadwal ON pemeriksaan_ibu(id_jadwal);
