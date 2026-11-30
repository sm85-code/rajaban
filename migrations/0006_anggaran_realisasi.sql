-- Additive: budget entries are separate from iuran and payment data.
CREATE TABLE anggaran_realisasi_baris (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  urutan INTEGER NOT NULL UNIQUE,
  uraian TEXT NOT NULL DEFAULT '',
  anggaran_qty REAL NOT NULL DEFAULT 0 CHECK(anggaran_qty >= 0),
  anggaran_satuan TEXT NOT NULL DEFAULT '',
  anggaran_harga INTEGER NOT NULL DEFAULT 0 CHECK(anggaran_harga >= 0),
  realisasi_qty REAL NOT NULL DEFAULT 0 CHECK(realisasi_qty >= 0),
  realisasi_satuan TEXT NOT NULL DEFAULT '',
  realisasi_harga INTEGER NOT NULL DEFAULT 0 CHECK(realisasi_harga >= 0)
);
CREATE TABLE rekonsiliasi_baris (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  urutan INTEGER NOT NULL UNIQUE,
  sumber_dana TEXT CHECK(sumber_dana IN ('KHATAMAN', 'NON KHATAMAN - ULA', 'NON KHATAMAN - WUSTHO') OR sumber_dana IS NULL),
  dana_keluar INTEGER NOT NULL DEFAULT 0 CHECK(dana_keluar >= 0)
);
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 20)
INSERT INTO anggaran_realisasi_baris(urutan) SELECT i FROM n;
INSERT INTO rekonsiliasi_baris(urutan,sumber_dana) VALUES
  (1,'KHATAMAN'), (2,'NON KHATAMAN - ULA'), (3,'NON KHATAMAN - WUSTHO');
