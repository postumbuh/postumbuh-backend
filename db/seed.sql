-- Data dummy untuk testing. Kata sandi semua akun: password123
INSERT INTO petugas (nama_petugas, jabatan, no_hp) VALUES
 ('Siti Rahmawati','admin','081200000001'),
 ('Bidan Lestari','bidan','081200000002'),
 ('Kader Wulan','kader','081200000003');

INSERT INTO akun (id_petugas, username, password_hash, peran) VALUES
 (1,'admin','$2b$10$xkjyIVm7WuZvhQVbHzmAwOz8RaBQsdJCN8055j8x0auMQ2VlxSVQi','admin'),
 (2,'bidan.lestari','$2b$10$xkjyIVm7WuZvhQVbHzmAwOz8RaBQsdJCN8055j8x0auMQ2VlxSVQi','petugas'),
 (3,'kader.wulan','$2b$10$xkjyIVm7WuZvhQVbHzmAwOz8RaBQsdJCN8055j8x0auMQ2VlxSVQi','petugas');

INSERT INTO ibu (nik, nama, tanggal_lahir, alamat, no_hp, status_kehamilan, hpl) VALUES
 ('3275010101900001','Ani Susanti','1990-01-01','Jl. Melati No. 5, Bekasi','081311110001','tidak_hamil',NULL),
 ('3275010202920002','Dewi Kartika','1992-02-02','Jl. Mawar No. 12, Bekasi','081311110002','hamil','2027-02-15'),
 ('3275010303950003','Rina Marlina','1995-03-03','Jl. Kenanga No. 8, Bekasi','081311110003','tidak_hamil',NULL);

INSERT INTO anak (id_ibu, nama, jenis_kelamin, tanggal_lahir, berat_lahir) VALUES
 (1,'Budi Pratama','L','2025-03-10',3.20),
 (1,'Citra Anindya','P','2023-06-21',2.90),
 (2,'Dimas Saputra','L','2024-09-05',3.40),
 (3,'Eka Putri','P','2026-01-18',3.00);

INSERT INTO jadwal_posyandu (nama_kegiatan, tanggal, jam_mulai, jam_selesai, lokasi, keterangan) VALUES
 ('Posyandu Melati Oktober','2026-10-15','08:00','11:00','Balai RW 05','Penimbangan dan imunisasi'),
 ('Posyandu Melati November','2026-11-12','08:00','11:00','Balai RW 05','Penimbangan rutin'),
 ('Posyandu Melati Desember','2026-12-10','08:00','11:00','Balai RW 05','Imunisasi lanjutan');

INSERT INTO pemeriksaan_ibu (id_ibu, id_jadwal, id_petugas, berat_badan, tekanan_darah, lila, usia_kehamilan_minggu, catatan) VALUES
 (2,1,2,58.50,'110/70',25.0,20,'Kondisi baik'),
 (2,2,2,60.00,'115/75',25.5,24,'Lanjut kontrol');

INSERT INTO pemeriksaan_anak (id_anak, id_jadwal, id_petugas, berat_badan, tinggi_badan, lingkar_kepala, status_gizi, catatan) VALUES
 (1,1,3,9.20,74.0,45.5,'baik',NULL),
 (1,2,3,9.50,75.5,45.8,'baik',NULL),
 (2,1,3,11.80,86.0,47.5,'baik',NULL),
 (3,2,3,9.20,80.0,46.0,'kurang','Anjuran konsultasi gizi'),
 (4,2,2,7.40,68.0,42.5,'baik',NULL);

INSERT INTO imunisasi (nama_imunisasi, keterangan) VALUES
 ('HB-0','Hepatitis B, usia 0-7 hari'),
 ('BCG','Tuberkulosis, usia 0-1 bulan'),
 ('Polio','Polio tetes/suntik'),
 ('DPT-HB-Hib','Difteri, pertusis, tetanus, hepatitis B, Hib'),
 ('Campak-Rubella','Usia 9 bulan');

INSERT INTO riwayat_imunisasi (id_anak, id_imunisasi, id_jadwal, dosis_ke, tanggal_diberikan) VALUES
 (1,1,NULL,1,'2025-03-10'),
 (1,2,NULL,1,'2025-03-25'),
 (1,5,1,1,'2026-10-15'),
 (4,1,NULL,1,'2026-01-18');
