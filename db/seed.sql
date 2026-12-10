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

-- Sumber: WHO Child Growth Standards, "Simplified field tables - Weight-for-age, Birth to 5 years (z-scores)"
--   https://who.int/tools/child-growth-standards/standards/weight-for-age
-- Kolom: indeks, jenis_kelamin, acuan (umur bulan), -3SD, -2SD, -1SD, median, +1SD, +2SD, +3SD
INSERT INTO standar_who (indeks, jenis_kelamin, acuan, sd_min3, sd_min2, sd_min1, median, sd_plus1, sd_plus2, sd_plus3) VALUES
 ('BBU','L',0, 2.1, 2.5, 2.9, 3.3, 3.9, 4.4, 5.0),
 ('BBU','L',1, 2.9, 3.4, 3.9, 4.5, 5.1, 5.8, 6.6),
 ('BBU','L',2, 3.8, 4.3, 4.9, 5.6, 6.3, 7.1, 8.0),
 ('BBU','L',3, 4.4, 5.0, 5.7, 6.4, 7.2, 8.0, 9.0),
 ('BBU','L',4, 4.9, 5.6, 6.2, 7.0, 7.8, 8.7, 9.7),
 ('BBU','L',5, 5.3, 6.0, 6.7, 7.5, 8.4, 9.3, 10.4),
 ('BBU','L',6, 5.7, 6.4, 7.1, 7.9, 8.8, 9.8, 10.9),
 ('BBU','L',7, 5.9, 6.7, 7.4, 8.3, 9.2, 10.3, 11.4),
 ('BBU','L',8, 6.2, 6.9, 7.7, 8.6, 9.6, 10.7, 11.9),
 ('BBU','L',9, 6.4, 7.1, 8.0, 8.9, 9.9, 11.0, 12.3),
 ('BBU','L',10, 6.6, 7.4, 8.2, 9.2, 10.2, 11.4, 12.7),
 ('BBU','L',11, 6.8, 7.6, 8.4, 9.4, 10.5, 11.7, 13.0),
 ('BBU','L',12, 6.9, 7.7, 8.6, 9.6, 10.8, 12.0, 13.3),
 ('BBU','L',13, 7.1, 7.9, 8.8, 9.9, 11.0, 12.3, 13.7),
 ('BBU','L',14, 7.2, 8.1, 9.0, 10.1, 11.3, 12.6, 14.0),
 ('BBU','L',15, 7.4, 8.3, 9.2, 10.3, 11.5, 12.8, 14.3),
 ('BBU','L',16, 7.5, 8.4, 9.4, 10.5, 11.7, 13.1, 14.6),
 ('BBU','L',17, 7.7, 8.6, 9.6, 10.7, 12.0, 13.4, 14.9),
 ('BBU','L',18, 7.8, 8.8, 9.8, 10.9, 12.2, 13.7, 15.3),
 ('BBU','L',19, 8.0, 8.9, 10.0, 11.1, 12.5, 13.9, 15.6),
 ('BBU','L',20, 8.1, 9.1, 10.1, 11.3, 12.7, 14.2, 15.9),
 ('BBU','L',21, 8.2, 9.2, 10.3, 11.5, 12.9, 14.5, 16.2),
 ('BBU','L',22, 8.4, 9.4, 10.5, 11.8, 13.2, 14.7, 16.5),
 ('BBU','L',23, 8.5, 9.5, 10.7, 12.0, 13.4, 15.0, 16.8),
 ('BBU','L',24, 8.6, 9.7, 10.8, 12.2, 13.6, 15.3, 17.1),
 ('BBU','L',25, 8.8, 9.8, 11.0, 12.4, 13.9, 15.5, 17.5),
 ('BBU','L',26, 8.9, 10.0, 11.2, 12.5, 14.1, 15.8, 17.8),
 ('BBU','L',27, 9.0, 10.1, 11.3, 12.7, 14.3, 16.1, 18.1),
 ('BBU','L',28, 9.1, 10.2, 11.5, 12.9, 14.5, 16.3, 18.4),
 ('BBU','L',29, 9.2, 10.4, 11.7, 13.1, 14.8, 16.6, 18.7),
 ('BBU','L',30, 9.4, 10.5, 11.8, 13.3, 15.0, 16.9, 19.0),
 ('BBU','L',31, 9.5, 10.7, 12.0, 13.5, 15.2, 17.1, 19.3),
 ('BBU','L',32, 9.6, 10.8, 12.1, 13.7, 15.4, 17.4, 19.6),
 ('BBU','L',33, 9.7, 10.9, 12.3, 13.8, 15.6, 17.6, 19.9),
 ('BBU','L',34, 9.8, 11.0, 12.4, 14.0, 15.8, 17.8, 20.2),
 ('BBU','L',35, 9.9, 11.2, 12.6, 14.2, 16.0, 18.1, 20.4),
 ('BBU','L',36, 10.0, 11.3, 12.7, 14.3, 16.2, 18.3, 20.7),
 ('BBU','L',37, 10.1, 11.4, 12.9, 14.5, 16.4, 18.6, 21.0),
 ('BBU','L',38, 10.2, 11.5, 13.0, 14.7, 16.6, 18.8, 21.3),
 ('BBU','L',39, 10.3, 11.6, 13.1, 14.8, 16.8, 19.0, 21.6),
 ('BBU','L',40, 10.4, 11.8, 13.3, 15.0, 17.0, 19.3, 21.9),
 ('BBU','L',41, 10.5, 11.9, 13.4, 15.2, 17.2, 19.5, 22.1),
 ('BBU','L',42, 10.6, 12.0, 13.6, 15.3, 17.4, 19.7, 22.4),
 ('BBU','L',43, 10.7, 12.1, 13.7, 15.5, 17.6, 20.0, 22.7),
 ('BBU','L',44, 10.8, 12.2, 13.8, 15.7, 17.8, 20.2, 23.0),
 ('BBU','L',45, 10.9, 12.4, 14.0, 15.8, 18.0, 20.5, 23.3),
 ('BBU','L',46, 11.0, 12.5, 14.1, 16.0, 18.2, 20.7, 23.6),
 ('BBU','L',47, 11.1, 12.6, 14.3, 16.2, 18.4, 20.9, 23.9),
 ('BBU','L',48, 11.2, 12.7, 14.4, 16.3, 18.6, 21.2, 24.2),
 ('BBU','L',49, 11.3, 12.8, 14.5, 16.5, 18.8, 21.4, 24.5),
 ('BBU','L',50, 11.4, 12.9, 14.7, 16.7, 19.0, 21.7, 24.8),
 ('BBU','L',51, 11.5, 13.1, 14.8, 16.8, 19.2, 21.9, 25.1),
 ('BBU','L',52, 11.6, 13.2, 15.0, 17.0, 19.4, 22.2, 25.4),
 ('BBU','L',53, 11.7, 13.3, 15.1, 17.2, 19.6, 22.4, 25.7),
 ('BBU','L',54, 11.8, 13.4, 15.2, 17.3, 19.8, 22.7, 26.0),
 ('BBU','L',55, 11.9, 13.5, 15.4, 17.5, 20.0, 22.9, 26.3),
 ('BBU','L',56, 12.0, 13.6, 15.5, 17.7, 20.2, 23.2, 26.6),
 ('BBU','L',57, 12.1, 13.7, 15.6, 17.8, 20.4, 23.4, 26.9),
 ('BBU','L',58, 12.2, 13.8, 15.8, 18.0, 20.6, 23.7, 27.2),
 ('BBU','L',59, 12.3, 14.0, 15.9, 18.2, 20.8, 23.9, 27.6),
 ('BBU','L',60, 12.4, 14.1, 16.0, 18.3, 21.0, 24.2, 27.9),
 ('BBU','P',0, 2.0, 2.4, 2.8, 3.2, 3.7, 4.2, 4.8),
 ('BBU','P',1, 2.7, 3.2, 3.6, 4.2, 4.8, 5.5, 6.2),
 ('BBU','P',2, 3.4, 3.9, 4.5, 5.1, 5.8, 6.6, 7.5),
 ('BBU','P',3, 4.0, 4.5, 5.2, 5.8, 6.6, 7.5, 8.5),
 ('BBU','P',4, 4.4, 5.0, 5.7, 6.4, 7.3, 8.2, 9.3),
 ('BBU','P',5, 4.8, 5.4, 6.1, 6.9, 7.8, 8.8, 10.0),
 ('BBU','P',6, 5.1, 5.7, 6.5, 7.3, 8.2, 9.3, 10.6),
 ('BBU','P',7, 5.3, 6.0, 6.8, 7.6, 8.6, 9.8, 11.1),
 ('BBU','P',8, 5.6, 6.3, 7.0, 7.9, 9.0, 10.2, 11.6),
 ('BBU','P',9, 5.8, 6.5, 7.3, 8.2, 9.3, 10.5, 12.0),
 ('BBU','P',10, 5.9, 6.7, 7.5, 8.5, 9.6, 10.9, 12.4),
 ('BBU','P',11, 6.1, 6.9, 7.7, 8.7, 9.9, 11.2, 12.8),
 ('BBU','P',12, 6.3, 7.0, 7.9, 8.9, 10.1, 11.5, 13.1),
 ('BBU','P',13, 6.4, 7.2, 8.1, 9.2, 10.4, 11.8, 13.5),
 ('BBU','P',14, 6.6, 7.4, 8.3, 9.4, 10.6, 12.1, 13.8),
 ('BBU','P',15, 6.7, 7.6, 8.5, 9.6, 10.9, 12.4, 14.1),
 ('BBU','P',16, 6.9, 7.7, 8.7, 9.8, 11.1, 12.6, 14.5),
 ('BBU','P',17, 7.0, 7.9, 8.9, 10.0, 11.4, 12.9, 14.8),
 ('BBU','P',18, 7.2, 8.1, 9.1, 10.2, 11.6, 13.2, 15.1),
 ('BBU','P',19, 7.3, 8.2, 9.2, 10.4, 11.8, 13.5, 15.4),
 ('BBU','P',20, 7.5, 8.4, 9.4, 10.6, 12.1, 13.7, 15.7),
 ('BBU','P',21, 7.6, 8.6, 9.6, 10.9, 12.3, 14.0, 16.0),
 ('BBU','P',22, 7.8, 8.7, 9.8, 11.1, 12.5, 14.3, 16.4),
 ('BBU','P',23, 7.9, 8.9, 10.0, 11.3, 12.8, 14.6, 16.7),
 ('BBU','P',24, 8.1, 9.0, 10.2, 11.5, 13.0, 14.8, 17.0),
 ('BBU','P',25, 8.2, 9.2, 10.3, 11.7, 13.3, 15.1, 17.3),
 ('BBU','P',26, 8.4, 9.4, 10.5, 11.9, 13.5, 15.4, 17.7),
 ('BBU','P',27, 8.5, 9.5, 10.7, 12.1, 13.7, 15.7, 18.0),
 ('BBU','P',28, 8.6, 9.7, 10.9, 12.3, 14.0, 16.0, 18.3),
 ('BBU','P',29, 8.8, 9.8, 11.1, 12.5, 14.2, 16.2, 18.7),
 ('BBU','P',30, 8.9, 10.0, 11.2, 12.7, 14.4, 16.5, 19.0),
 ('BBU','P',31, 9.0, 10.1, 11.4, 12.9, 14.7, 16.8, 19.3),
 ('BBU','P',32, 9.1, 10.3, 11.6, 13.1, 14.9, 17.1, 19.6),
 ('BBU','P',33, 9.3, 10.4, 11.7, 13.3, 15.1, 17.3, 20.0),
 ('BBU','P',34, 9.4, 10.5, 11.9, 13.5, 15.4, 17.6, 20.3),
 ('BBU','P',35, 9.5, 10.7, 12.0, 13.7, 15.6, 17.9, 20.6),
 ('BBU','P',36, 9.6, 10.8, 12.2, 13.9, 15.8, 18.1, 20.9),
 ('BBU','P',37, 9.7, 10.9, 12.4, 14.0, 16.0, 18.4, 21.3),
 ('BBU','P',38, 9.8, 11.1, 12.5, 14.2, 16.3, 18.7, 21.6),
 ('BBU','P',39, 9.9, 11.2, 12.7, 14.4, 16.5, 19.0, 22.0),
 ('BBU','P',40, 10.1, 11.3, 12.8, 14.6, 16.7, 19.2, 22.3),
 ('BBU','P',41, 10.2, 11.5, 13.0, 14.8, 16.9, 19.5, 22.7),
 ('BBU','P',42, 10.3, 11.6, 13.1, 15.0, 17.2, 19.8, 23.0),
 ('BBU','P',43, 10.4, 11.7, 13.3, 15.2, 17.4, 20.1, 23.4),
 ('BBU','P',44, 10.5, 11.8, 13.4, 15.3, 17.6, 20.4, 23.7),
 ('BBU','P',45, 10.6, 12.0, 13.6, 15.5, 17.8, 20.7, 24.1),
 ('BBU','P',46, 10.7, 12.1, 13.7, 15.7, 18.1, 20.9, 24.5),
 ('BBU','P',47, 10.8, 12.2, 13.9, 15.9, 18.3, 21.2, 24.8),
 ('BBU','P',48, 10.9, 12.3, 14.0, 16.1, 18.5, 21.5, 25.2),
 ('BBU','P',49, 11.0, 12.4, 14.2, 16.3, 18.8, 21.8, 25.5),
 ('BBU','P',50, 11.1, 12.6, 14.3, 16.4, 19.0, 22.1, 25.9),
 ('BBU','P',51, 11.2, 12.7, 14.5, 16.6, 19.2, 22.4, 26.3),
 ('BBU','P',52, 11.3, 12.8, 14.6, 16.8, 19.4, 22.6, 26.6),
 ('BBU','P',53, 11.4, 12.9, 14.8, 17.0, 19.7, 22.9, 27.0),
 ('BBU','P',54, 11.5, 13.0, 14.9, 17.2, 19.9, 23.2, 27.4),
 ('BBU','P',55, 11.6, 13.2, 15.1, 17.3, 20.1, 23.5, 27.7),
 ('BBU','P',56, 11.7, 13.3, 15.2, 17.5, 20.3, 23.8, 28.1),
 ('BBU','P',57, 11.8, 13.4, 15.3, 17.7, 20.6, 24.1, 28.5),
 ('BBU','P',58, 11.9, 13.5, 15.5, 17.9, 20.8, 24.4, 28.8),
 ('BBU','P',59, 12.0, 13.6, 15.6, 18.0, 21.0, 24.6, 29.2),
 ('BBU','P',60, 12.1, 13.7, 15.8, 18.2, 21.2, 24.9, 29.5)
ON CONFLICT (indeks, jenis_kelamin, acuan) DO NOTHING;

-- Tabel acuan di atas HARUS sebelum pemeriksaan_anak, karena z-score dihitung saat data dimasukkan.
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
 ('ZINC',    'Zinc untuk balita diare (10 hari)', 'layanan', 'Lintas Diare; tidak ada kolom di Format 7');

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