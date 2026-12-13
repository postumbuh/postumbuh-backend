INSERT INTO posyandu (nama, alamat, desa, kecamatan, kabupaten) VALUES
 ('Posyandu Melati','Balai RW 05','Kelurahan Contoh','Kecamatan Contoh','Kota Bekasi');

INSERT INTO petugas (nama_petugas, jabatan, no_hp, id_posyandu) VALUES
 ('Siti Rahmawati','admin','081200000001',NULL),
 ('Bidan Lestari','bidan','081200000002',1),
 ('Kader Wulan','kader','081200000003',1),
 ('Ahli Gizi Maya','ahli_gizi','081200000004',NULL);

INSERT INTO akun (id_petugas, username, password_hash, peran) VALUES
 (1,'admin','$2b$10$xkjyIVm7WuZvhQVbHzmAwOz8RaBQsdJCN8055j8x0auMQ2VlxSVQi','admin'),
 (2,'bidan.lestari','$2b$10$xkjyIVm7WuZvhQVbHzmAwOz8RaBQsdJCN8055j8x0auMQ2VlxSVQi','petugas'),
 (3,'kader.wulan','$2b$10$xkjyIVm7WuZvhQVbHzmAwOz8RaBQsdJCN8055j8x0auMQ2VlxSVQi','petugas'),
 (4,'ahligizi.maya','$2b$10$xkjyIVm7WuZvhQVbHzmAwOz8RaBQsdJCN8055j8x0auMQ2VlxSVQi','petugas');

INSERT INTO ibu (nik, nama, tanggal_lahir, alamat, no_hp, nama_ayah, nik_ayah, id_posyandu) VALUES
 ('3275010101900001','Ani Susanti','1990-01-01','Jl. Melati No. 5, Bekasi','081311110001','Agus Pratama','3275010101880001',1),
 ('3275010202920002','Dewi Kartika','1992-02-02','Jl. Mawar No. 12, Bekasi','081311110002','Bayu Saputra','3275010202900002',1),
 ('3275010303950003','Rina Marlina','1995-03-03','Jl. Kenanga No. 8, Bekasi','081311110003','Hendra Wijaya',NULL,1);

INSERT INTO akun (id_ibu, username, password_hash, peran, wajib_ganti_password) VALUES
 (1,'ibu.ani','$2b$10$xkjyIVm7WuZvhQVbHzmAwOz8RaBQsdJCN8055j8x0auMQ2VlxSVQi','ibu',TRUE),
 (2,'ibu.dewi','$2b$10$xkjyIVm7WuZvhQVbHzmAwOz8RaBQsdJCN8055j8x0auMQ2VlxSVQi','ibu',TRUE),
 (3,'ibu.rina','$2b$10$xkjyIVm7WuZvhQVbHzmAwOz8RaBQsdJCN8055j8x0auMQ2VlxSVQi','ibu',TRUE);

INSERT INTO anak (id_ibu, nama, jenis_kelamin, tanggal_lahir, berat_lahir, nik, tempat_lahir, punya_buku_kia) VALUES
 (1,'Budi Pratama','L','2025-03-10',3.20,'3275019900000001','Bekasi',TRUE),
 (1,'Citra Anindya','P','2023-06-21',2.90,'3275019900000002','Bekasi',TRUE),
 (2,'Dimas Saputra','L','2024-09-05',3.40,'3275019900000003','Bekasi',TRUE),
 (3,'Eka Putri','P','2026-01-18',3.00,'3275019900000004','Bekasi',FALSE);

INSERT INTO jadwal_posyandu (id_posyandu, nama_kegiatan, tanggal, jam_mulai, jam_selesai, lokasi, keterangan) VALUES
 (1,'Posyandu Melati Oktober','2026-10-15','08:00','11:00','Balai RW 05','Penimbangan dan imunisasi'),
 (1,'Posyandu Melati November','2026-11-12','08:00','11:00','Balai RW 05','Penimbangan rutin'),
 (1,'Posyandu Melati Desember','2026-12-10','08:00','11:00','Balai RW 05','Imunisasi lanjutan');

-- cara_ukur: umur >= 24 bulan 'timbangan berdiri', di bawahnya 'timbangan duduk'.
INSERT INTO pemeriksaan_anak (id_anak, id_jadwal, id_petugas, berat_badan, tinggi_badan, lingkar_kepala, lila, cara_ukur, status_gizi, catatan) VALUES
 (1,1,3,9.20,74.0,45.5,NULL,'timbangan duduk','baik',NULL),
 (2,1,3,11.80,86.0,47.5,NULL,'timbangan berdiri','baik',NULL),
 (1,2,3,9.50,75.5,45.8,14.5,'timbangan duduk','baik',NULL),
 (3,2,3,9.20,80.0,46.0,13.0,'timbangan berdiri','kurang','Anjuran konsultasi gizi'),
 (4,2,2,7.40,68.0,42.5,NULL,'timbangan duduk','baik',NULL);

-- mengikuti KMK HK.01.07/MENKES/1098/2024 (Lampiran A: imunisasi bayi dan baduta)
INSERT INTO imunisasi (nama_imunisasi, keterangan, jumlah_dosis, umur_anjuran_bulan) VALUES
 ('HB-0','Hepatitis B, usia kurang dari 24 jam',1,0),
 ('BCG','Tuberkulosis, usia 1 bulan (kejar paling lambat 11 bulan)',1,1),
 ('Polio tetes (OPV)','Polio tetes, usia 0-1, 2, 3, dan 4 bulan',4,0),
 ('Polio suntik (IPV)','Polio suntik, usia 4 dan 9 bulan',2,4),
 ('DPT-HB-Hib','Difteri, pertusis, tetanus, hepatitis B, Hib. Usia 2, 3, 4 bulan + dosis lanjutan usia 18 bulan',4,2),
 ('Campak-Rubella','Usia 9 bulan, dosis lanjutan usia 18 bulan',2,9),
 ('PCV','Pneumokokus (pencegah pneumonia). Usia 2, 3, dan 12 bulan',3,2),
 ('Rotavirus','Pencegah diare berat akibat rotavirus. Usia 2, 3, dan 4 bulan',3,2);

-- id_imunisasi dicari lewat nama (bukan nomor), supaya tidak salah kalau urutan master berubah
INSERT INTO riwayat_imunisasi (id_anak, id_imunisasi, id_jadwal, dosis_ke, tanggal_diberikan) VALUES
 (1,(SELECT id_imunisasi FROM imunisasi WHERE nama_imunisasi='HB-0'),NULL,1,'2025-03-10'),
 (1,(SELECT id_imunisasi FROM imunisasi WHERE nama_imunisasi='BCG'),NULL,1,'2025-03-25'),
 (1,(SELECT id_imunisasi FROM imunisasi WHERE nama_imunisasi='Campak-Rubella'),1,1,'2026-10-15'),
 (4,(SELECT id_imunisasi FROM imunisasi WHERE nama_imunisasi='HB-0'),NULL,1,'2026-01-18');

INSERT INTO layanan (kode, nama_layanan, jenis, keterangan) VALUES
 ('VITA',    'Vitamin A',                  'layanan', 'Format 7 kolom 15'),
 ('FE_ANAK', 'Tablet/sirup Fe balita',     'layanan', 'Format 7 kolom 17-18; dasar program saat ini belum terkonfirmasi, cek Puskesmas'),
 ('PMT',     'Pemberian Makanan Tambahan', 'layanan', 'Format 7 kolom 19 utk sasaran balita 6-59 bulan kategori kurus'),
 ('DIARE',   'Balita menderita diare',     'kasus',   'Format 7 kolom 34 (dicatat sebagai kejadian, bukan penanganan)'),
 ('ORALIT',  'Oralit untuk balita diare',  'layanan', 'Format 7 kolom 35'),
 ('ZINC',    'Zinc untuk balita diare (10 hari)', 'layanan', 'Lintas Diare; tidak ada kolom di Format 7'),
 ('CACING',  'Obat Cacing (Albendazole)',  'layanan', 'Diberikan setiap 6 bulan sekali');

INSERT INTO riwayat_layanan (id_layanan, id_anak, id_jadwal, id_petugas, dosis_ke, tanggal, keterangan) VALUES
 ((SELECT id_layanan FROM layanan WHERE kode='VITA'),   2, 1, 3, 1, '2026-10-15', NULL),
 ((SELECT id_layanan FROM layanan WHERE kode='PMT'),    3, 2, 3, 1, '2026-11-12', 'Untuk anak berat badan kurang'),
 ((SELECT id_layanan FROM layanan WHERE kode='DIARE'),  1, 2, 2, 1, '2026-11-12', 'Diare ringan'),
 ((SELECT id_layanan FROM layanan WHERE kode='ORALIT'), 1, 2, 2, 1, '2026-11-12', NULL);

INSERT INTO notifikasi (id_akun, id_pengirim, id_jadwal, jenis, judul, isi, dibaca, dibaca_pada, dikirim_pada) VALUES
 (5, NULL, 2, 'jadwal',    'Jadwal Posyandu November', 'Posyandu Melati: 12 Nov 2026, 08.00-11.00 di Balai RW 05.', TRUE,  '2026-11-10 19:30', '2026-11-10 08:00'),
 (5, 3,    2, 'pengingat', 'Pengingat penimbangan',    'Citra belum ditimbang pada kegiatan November. Mohon datang ke kegiatan berikutnya.', FALSE, NULL, '2026-11-12 13:00'),
 (5, NULL, 3, 'jadwal',    'Jadwal Posyandu Desember', 'Posyandu Melati: 10 Des 2026, 08.00-11.00 di Balai RW 05 (imunisasi lanjutan).', FALSE, NULL, '2026-12-03 08:00'),
 (6, NULL, 3, 'jadwal',    'Jadwal Posyandu Desember', 'Posyandu Melati: 10 Des 2026, 08.00-11.00 di Balai RW 05 (imunisasi lanjutan).', FALSE, NULL, '2026-12-03 08:00'),
 (7, NULL, 3, 'jadwal',    'Jadwal Posyandu Desember', 'Posyandu Melati: 10 Des 2026, 08.00-11.00 di Balai RW 05 (imunisasi lanjutan).', TRUE,  '2026-12-03 20:15', '2026-12-03 08:00');

INSERT INTO perangkat_akun (id_akun, token, platform) VALUES
 (5, 'dummy-push-token-ibu-ani-android', 'android');

INSERT INTO kehadiran (id_anak, id_jadwal, id_petugas) SELECT id_anak, id_jadwal, id_petugas FROM pemeriksaan_anak;