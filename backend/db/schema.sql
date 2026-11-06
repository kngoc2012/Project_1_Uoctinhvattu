-- Schema CSDL: Hệ thống Ước tính Vật tư và Chi phí Xây dựng
-- Chuỗi tính toán: cong_trinh -> hang_muc -> cau_kien -> cong_tac -> dinh_muc -> vat_tu -> don_gia

PRAGMA foreign_keys = ON;

-- ===== Dữ liệu người dùng và công trình =====

CREATE TABLE IF NOT EXISTS nguoi_dung (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  ho_ten        TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  so_dien_thoai TEXT NOT NULL UNIQUE,   -- 10 chữ số, bắt đầu bằng 0
  tinh_thanh    TEXT,
  mat_khau_hash TEXT NOT NULL,
  vai_tro       TEXT NOT NULL DEFAULT 'chu_thau' CHECK (vai_tro IN ('admin', 'chu_thau')),
  tao_luc       TEXT NOT NULL DEFAULT (datetime('now'))
);

-- R1: diện tích sàn > 0 và <= 1000 m2, số tầng 1-5
-- R7: vòng đời nhap -> dang_bao_gia -> dang_thi_cong -> hoan_thanh (hoặc luu_tru)
CREATE TABLE IF NOT EXISTS cong_trinh (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  nguoi_dung_id INTEGER NOT NULL REFERENCES nguoi_dung(id),
  ten           TEXT NOT NULL,
  chu_nha       TEXT,
  dia_chi       TEXT,
  dien_tich_san REAL CHECK (dien_tich_san > 0 AND dien_tich_san <= 1000),
  so_tang       INTEGER CHECK (so_tang BETWEEN 1 AND 5),
  loai_mong     TEXT CHECK (loai_mong IN ('don', 'bang', 'coc')),
  loai_mai      TEXT CHECK (loai_mai IN ('ton', 'btct', 'ngoi')),
  co_tang_ham   INTEGER NOT NULL DEFAULT 0 CHECK (co_tang_ham IN (0, 1)),
  trang_thai    TEXT NOT NULL DEFAULT 'nhap'
                CHECK (trang_thai IN ('nhap', 'dang_bao_gia', 'dang_thi_cong', 'hoan_thanh', 'luu_tru')),
  tao_luc       TEXT NOT NULL DEFAULT (datetime('now')),
  cap_nhat_luc  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS hang_muc (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  cong_trinh_id INTEGER NOT NULL REFERENCES cong_trinh(id) ON DELETE CASCADE,
  ten           TEXT NOT NULL,          -- Móng, Tầng 1, Tầng 2, Mái...
  thu_tu        INTEGER NOT NULL DEFAULT 0
);

-- R3: kích thước, số lượng > 0; R4: diện tích trừ (cửa) < diện tích tường (kiểm tra ở tầng ứng dụng)
CREATE TABLE IF NOT EXISTS cau_kien (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  hang_muc_id    INTEGER NOT NULL REFERENCES hang_muc(id) ON DELETE CASCADE,
  loai           TEXT NOT NULL CHECK (loai IN ('mong', 'cot', 'dam', 'san', 'tuong', 'hoan_thien')),
  ten            TEXT NOT NULL,         -- VD: Cột C1
  dai            REAL NOT NULL CHECK (dai > 0),   -- m
  rong           REAL CHECK (rong > 0),           -- m (sàn, hoàn thiện có thể để trống nếu nhập diện tích vào dai)
  cao            REAL CHECK (cao > 0),            -- m
  so_luong       INTEGER NOT NULL DEFAULT 1 CHECK (so_luong > 0),
  cong_tac_id    INTEGER NOT NULL REFERENCES cong_tac(id),
  ham_luong_thep REAL CHECK (ham_luong_thep >= 0), -- kg thép / m3 bê tông
  dien_tich_tru  REAL NOT NULL DEFAULT 0 CHECK (dien_tich_tru >= 0) -- m2 cửa trừ khỏi tường
);

-- ===== Dữ liệu nền (định mức, vật tư, giá) =====

CREATE TABLE IF NOT EXISTS vat_tu (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  ma           TEXT NOT NULL UNIQUE,
  ten          TEXT NOT NULL,
  don_vi       TEXT NOT NULL,           -- đơn vị tính trong định mức
  quy_cach     TEXT,
  don_vi_mua   TEXT,                    -- VD: bao
  he_so_mua    REAL NOT NULL DEFAULT 1 CHECK (he_so_mua > 0), -- số đơn vị tính / 1 đơn vị mua (1 bao = 50 kg)
  ty_le_hao_hut REAL NOT NULL DEFAULT 0 CHECK (ty_le_hao_hut BETWEEN 0 AND 0.10) -- R5
);

CREATE TABLE IF NOT EXISTS cong_tac (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  ma      TEXT NOT NULL UNIQUE,
  ten     TEXT NOT NULL,                -- VD: Bê tông M250 đá 1x2
  don_vi  TEXT NOT NULL,                -- m3, m2, kg
  nhom    TEXT NOT NULL,                -- be_tong, cot_thep, van_khuon, xay, hoan_thien
  nguon   TEXT
);

CREATE TABLE IF NOT EXISTS dinh_muc (
  cong_tac_id INTEGER NOT NULL REFERENCES cong_tac(id) ON DELETE CASCADE,
  vat_tu_id   INTEGER NOT NULL REFERENCES vat_tu(id),
  so_luong    REAL NOT NULL CHECK (so_luong > 0), -- lượng vật tư / 1 đơn vị công tác
  nguon       TEXT,
  da_xac_nhan INTEGER NOT NULL DEFAULT 0 CHECK (da_xac_nhan IN (0, 1)), -- chủ thầu đã xác nhận
  ghi_chu     TEXT,
  PRIMARY KEY (cong_tac_id, vat_tu_id)
);

-- R6: khi tính, dùng bản giá có ngay_ap_dung gần nhất <= ngày tính
CREATE TABLE IF NOT EXISTS don_gia (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  vat_tu_id    INTEGER NOT NULL REFERENCES vat_tu(id),
  gia          REAL NOT NULL CHECK (gia >= 0),  -- đồng / đơn vị tính
  ngay_ap_dung TEXT NOT NULL,                   -- YYYY-MM-DD
  nha_cung_cap TEXT,
  nguon        TEXT
);

-- R2: hệ số quy đổi diện tích theo loại móng, mái, phần phụ (sân, ban công, tum) (chế độ 1)
CREATE TABLE IF NOT EXISTS he_so_quy_doi (
  nhom    TEXT NOT NULL CHECK (nhom IN ('mong', 'mai', 'tang', 'tang_ham', 'phu')),
  loai    TEXT NOT NULL,
  he_so   REAL NOT NULL CHECK (he_so > 0),
  ghi_chu TEXT,
  PRIMARY KEY (nhom, loai)
);

CREATE TABLE IF NOT EXISTS don_gia_m2 (
  goi     TEXT NOT NULL CHECK (goi IN ('xay_tho', 'tron_goi')),
  muc     TEXT NOT NULL CHECK (muc IN ('pho_thong', 'kha', 'cao_cap')),
  don_gia REAL NOT NULL CHECK (don_gia > 0), -- đồng / m2 quy đổi
  nguon   TEXT,
  PRIMARY KEY (goi, muc)
);

-- Tham số chung khi tính chi phí: đơn giá nhân công, tỷ lệ dự phòng...
CREATE TABLE IF NOT EXISTS tham_so (
  ma      TEXT PRIMARY KEY,
  gia_tri REAL NOT NULL,
  don_vi  TEXT,
  mo_ta   TEXT,
  nguon   TEXT
);

CREATE INDEX IF NOT EXISTS idx_cong_trinh_nguoi_dung ON cong_trinh(nguoi_dung_id);
CREATE INDEX IF NOT EXISTS idx_hang_muc_cong_trinh ON hang_muc(cong_trinh_id);
CREATE INDEX IF NOT EXISTS idx_cau_kien_hang_muc ON cau_kien(hang_muc_id);
CREATE INDEX IF NOT EXISTS idx_don_gia_vat_tu_ngay ON don_gia(vat_tu_id, ngay_ap_dung);
