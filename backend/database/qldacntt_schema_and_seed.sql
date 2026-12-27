-- =====================================================================
-- CSDL: QLDACNTT - Website ban hang thoi trang da kenh tich hop Chatbot AI
-- Nhom 5 (HACT) - HUTECH
-- Quy uoc: Thuc the va thuoc tinh tieng Viet viet lien khong dau (18 bang)
-- =====================================================================

-- Chỉ cài mới: CREATE sẽ báo lỗi nếu cơ sở dữ liệu đã tồn tại.
-- Không dùng --force; với CSDL đang tồn tại, dùng migration Sprint 7.
CREATE DATABASE QLDACNTT
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE QLDACNTT;

-- 1. Bang nguoidung (YC01 - Tai khoan & phan quyen 3 vai tro)
CREATE TABLE nguoidung (
  manguoidung BIGINT AUTO_INCREMENT PRIMARY KEY,
  hoten VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  matkhaubam VARCHAR(255) NOT NULL,
  sodienthoai VARCHAR(20),
  diachi VARCHAR(255),
  vaitro ENUM('KHACH_HANG', 'NHAN_VIEN', 'QUAN_TRI') NOT NULL DEFAULT 'KHACH_HANG',
  trangthai ENUM('HOAT_DONG', 'BI_KHOA') NOT NULL DEFAULT 'HOAT_DONG',
  ngaytao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ngaycapnhat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Bang tokendatlaimatkhau (YC01 - Khoi phuc mat khau)
CREATE TABLE tokendatlaimatkhau (
  matoken BIGINT AUTO_INCREMENT PRIMARY KEY,
  manguoidung BIGINT NOT NULL,
  chuoitoken VARCHAR(128) NOT NULL UNIQUE,
  thoigianhethan DATETIME NOT NULL,
  dasudung BOOLEAN NOT NULL DEFAULT FALSE,
  ngaytao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_token_nguoidung FOREIGN KEY (manguoidung) REFERENCES nguoidung(manguoidung) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Bang danhmuc (YC02, YC06 - Danh muc san pham)
CREATE TABLE danhmuc (
  madanhmuc BIGINT AUTO_INCREMENT PRIMARY KEY,
  tendanhmuc VARCHAR(120) NOT NULL UNIQUE,
  duongdan VARCHAR(120) NOT NULL UNIQUE,
  mota TEXT,
  trangthai ENUM('HOAT_DONG', 'AN') NOT NULL DEFAULT 'HOAT_DONG',
  ngaytao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 4. Bang sanpham (YC02, YC06 - Mau san pham thoi trang)
CREATE TABLE sanpham (
  masanpham BIGINT AUTO_INCREMENT PRIMARY KEY,
  mamau VARCHAR(20) NOT NULL UNIQUE,
  tensanpham VARCHAR(200) NOT NULL,
  madanhmuc BIGINT NOT NULL,
  chatlieu VARCHAR(200),
  mota TEXT,
  bangsize VARCHAR(255),
  anhdaidien VARCHAR(255),
  noibat BOOLEAN NOT NULL DEFAULT FALSE,
  trangthai ENUM('DANG_BAN', 'NGUNG_BAN') NOT NULL DEFAULT 'DANG_BAN',
  ngaytao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ngaycapnhat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_sanpham_danhmuc FOREIGN KEY (madanhmuc) REFERENCES danhmuc(madanhmuc)
) ENGINE=InnoDB;

-- 5. Bang bienthesanpham (YC02, YC05, YC06 - SKU theo mau sac & kich co)
CREATE TABLE bienthesanpham (
  mabienthe BIGINT AUTO_INCREMENT PRIMARY KEY,
  masanpham BIGINT NOT NULL,
  masku VARCHAR(50) NOT NULL UNIQUE,
  mausac VARCHAR(50) NOT NULL,
  kichco VARCHAR(20) NOT NULL,
  giaban DECIMAL(12,2) NOT NULL CHECK (giaban >= 0),
  soluongton INT NOT NULL DEFAULT 0 CHECK (soluongton >= 0),
  nguongcanhbao INT NOT NULL DEFAULT 2 CHECK (nguongcanhbao >= 0),
  hinhanh VARCHAR(255),
  trangthai ENUM('DANG_BAN', 'HET_HANG', 'NGUNG_BAN') NOT NULL DEFAULT 'DANG_BAN',
  ngaytao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ngaycapnhat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_sanpham_mau_size UNIQUE (masanpham, mausac, kichco),
  CONSTRAINT fk_bienthe_sanpham FOREIGN KEY (masanpham) REFERENCES sanpham(masanpham) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. Bang hinhanhsanpham (YC06 - Quan ly anh san pham & bien the)
CREATE TABLE hinhanhsanpham (
  mahinhanh BIGINT AUTO_INCREMENT PRIMARY KEY,
  masanpham BIGINT NOT NULL,
  mabienthe BIGINT NULL,
  duongdananh VARCHAR(255) NOT NULL,
  anhchinh BOOLEAN NOT NULL DEFAULT FALSE,
  thutu INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_hinhanh_sanpham FOREIGN KEY (masanpham) REFERENCES sanpham(masanpham) ON DELETE CASCADE,
  CONSTRAINT fk_hinhanh_bienthe FOREIGN KEY (mabienthe) REFERENCES bienthesanpham(mabienthe) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 7. Bang giohang (YC03 - Gio hang khach hang)
CREATE TABLE giohang (
  magiohang BIGINT AUTO_INCREMENT PRIMARY KEY,
  manguoidung BIGINT NOT NULL UNIQUE,
  ngaytao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ngaycapnhat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_giohang_nguoidung FOREIGN KEY (manguoidung) REFERENCES nguoidung(manguoidung) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. Bang chitietgiohang (YC03 - Dong san pham trong gio hang)
CREATE TABLE chitietgiohang (
  machitietgiohang BIGINT AUTO_INCREMENT PRIMARY KEY,
  magiohang BIGINT NOT NULL,
  mabienthe BIGINT NOT NULL,
  soluong INT NOT NULL CHECK (soluong > 0),
  ngaythem DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_giohang_bienthe UNIQUE (magiohang, mabienthe),
  CONSTRAINT fk_ctgiohang_giohang FOREIGN KEY (magiohang) REFERENCES giohang(magiohang) ON DELETE CASCADE,
  CONSTRAINT fk_ctgiohang_bienthe FOREIGN KEY (mabienthe) REFERENCES bienthesanpham(mabienthe) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. Bang khuyenmai (YC06 - Ma giam gia, dieu kien & thoi han)
CREATE TABLE khuyenmai (
  makhuyenmai BIGINT AUTO_INCREMENT PRIMARY KEY,
  magiamgia VARCHAR(40) NOT NULL UNIQUE,
  tenkhuyenmai VARCHAR(150) NOT NULL,
  loaigiam ENUM('TIEN_MAT', 'PHAN_TRAM') NOT NULL DEFAULT 'TIEN_MAT',
  giatrigiam DECIMAL(12,2) NOT NULL CHECK (giatrigiam >= 0),
  donhangtoithieu DECIMAL(12,2) NOT NULL DEFAULT 0 CHECK (donhangtoithieu >= 0),
  soluotgiamtoida INT NOT NULL DEFAULT 100,
  soluotdasudung INT NOT NULL DEFAULT 0,
  ngaybatdau DATETIME NOT NULL,
  ngayketthuc DATETIME NOT NULL,
  trangthai ENUM('HOAT_DONG', 'TAM_DUNG', 'HET_HAN') NOT NULL DEFAULT 'HOAT_DONG'
) ENGINE=InnoDB;

-- 10. Bang donhang (YC03, YC04, YC07, YC09 - Don hang da kenh)
CREATE TABLE donhang (
  madonhang BIGINT AUTO_INCREMENT PRIMARY KEY,
  madon VARCHAR(30) NOT NULL UNIQUE,
  manguoidung BIGINT NULL,
  tenkhachhang VARCHAR(120) NOT NULL,
  sodienthoai VARCHAR(20),
  diachigiaohang VARCHAR(255) NOT NULL,
  nguonban ENUM('WEBSITE', 'TAI_CUA_HANG', 'FACEBOOK', 'ZALO', 'SHOPEE', 'TIKTOK') NOT NULL DEFAULT 'WEBSITE',
  cachghinhan ENUM('WEBSITE', 'NHAP_TAY', 'EXCEL_CSV') NOT NULL DEFAULT 'WEBSITE',
  madonngoai VARCHAR(80) NULL,
  makhuyenmai BIGINT NULL,
  tamtinh DECIMAL(12,2) NOT NULL DEFAULT 0,
  tiengiam DECIMAL(12,2) NOT NULL DEFAULT 0,
  tongtien DECIMAL(12,2) NOT NULL DEFAULT 0,
  trangthaidon ENUM('CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DANG_GIAO', 'GIAO_THANH_CONG', 'DA_HUY') NOT NULL DEFAULT 'CHO_XAC_NHAN',
  trangthaithanhtoan ENUM('CHUA_THANH_TOAN', 'DA_THANH_TOAN', 'THAT_BAI') NOT NULL DEFAULT 'CHUA_THANH_TOAN',
  dahoanton BOOLEAN NOT NULL DEFAULT FALSE,
  ghichu TEXT,
  ngaydat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ngaycapnhat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_nguonban_madonngoai UNIQUE (nguonban, madonngoai),
  CONSTRAINT fk_donhang_nguoidung FOREIGN KEY (manguoidung) REFERENCES nguoidung(manguoidung) ON DELETE SET NULL,
  CONSTRAINT fk_donhang_khuyenmai FOREIGN KEY (makhuyenmai) REFERENCES khuyenmai(makhuyenmai) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 11. Bang chitietdonhang (YC03, YC04 - Dong san pham trong don)
CREATE TABLE chitietdonhang (
  machitietdonhang BIGINT AUTO_INCREMENT PRIMARY KEY,
  madonhang BIGINT NOT NULL,
  mabienthe BIGINT NOT NULL,
  tensanpham VARCHAR(200) NOT NULL,
  masku VARCHAR(50) NOT NULL,
  mausac VARCHAR(50) NOT NULL,
  kichco VARCHAR(20) NOT NULL,
  soluong INT NOT NULL CHECK (soluong > 0),
  dongia DECIMAL(12,2) NOT NULL CHECK (dongia >= 0),
  thanhtien DECIMAL(12,2) NOT NULL CHECK (thanhtien >= 0),
  CONSTRAINT fk_ctdonhang_donhang FOREIGN KEY (madonhang) REFERENCES donhang(madonhang) ON DELETE CASCADE,
  CONSTRAINT fk_ctdonhang_bienthe FOREIGN KEY (mabienthe) REFERENCES bienthesanpham(mabienthe)
) ENGINE=InnoDB;

-- 12. Bang thanhtoan (YC03 - Thanh toan sandbox thu nghiem)
CREATE TABLE thanhtoan (
  mathanhtoan BIGINT AUTO_INCREMENT PRIMARY KEY,
  madonhang BIGINT NOT NULL,
  magiaodich VARCHAR(80) NOT NULL UNIQUE,
  phuongthuc ENUM('COD', 'SANDBOX_CHUYEN_KHOAN', 'SANDBOX_THE') NOT NULL DEFAULT 'SANDBOX_CHUYEN_KHOAN',
  sotien DECIMAL(12,2) NOT NULL CHECK (sotien >= 0),
  trangthai ENUM('CHO_XU_LY', 'THANH_CONG', 'THAT_BAI') NOT NULL DEFAULT 'CHO_XU_LY',
  thoigianthanhtoan DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ghichu VARCHAR(255),
  CONSTRAINT fk_thanhtoan_donhang FOREIGN KEY (madonhang) REFERENCES donhang(madonhang) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 13. Bang sanphamyeuthich (YC09 - San pham yeu thich cua khach)
CREATE TABLE sanphamyeuthich (
  mayeuthich BIGINT AUTO_INCREMENT PRIMARY KEY,
  manguoidung BIGINT NOT NULL,
  masanpham BIGINT NOT NULL,
  ngayluu DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_yeuthich_nguoidung_sanpham UNIQUE (manguoidung, masanpham),
  CONSTRAINT fk_yeuthich_nguoidung FOREIGN KEY (manguoidung) REFERENCES nguoidung(manguoidung) ON DELETE CASCADE,
  CONSTRAINT fk_yeuthich_sanpham FOREIGN KEY (masanpham) REFERENCES sanpham(masanpham) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 14. Bang thongbaodonhang (YC10 - Thong bao trang thai don hang)
CREATE TABLE thongbaodonhang (
  mathongbao BIGINT AUTO_INCREMENT PRIMARY KEY,
  madonhang BIGINT NOT NULL,
  manguoidung BIGINT NULL,
  emailnhan VARCHAR(150) NOT NULL,
  tieude VARCHAR(200) NOT NULL,
  noidung TEXT NOT NULL,
  trangthaidon ENUM('CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DANG_GIAO', 'GIAO_THANH_CONG', 'DA_HUY') NOT NULL,
  dagui BOOLEAN NOT NULL DEFAULT TRUE,
  ngaygui DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_thongbao_donhang FOREIGN KEY (madonhang) REFERENCES donhang(madonhang) ON DELETE CASCADE,
  CONSTRAINT fk_thongbao_nguoidung FOREIGN KEY (manguoidung) REFERENCES nguoidung(manguoidung) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 15. Bang lichsutonkho (YC05 - Nhat ky tru/hoan/dieu chinh ton kho)
CREATE TABLE lichsutonkho (
  malichsu BIGINT AUTO_INCREMENT PRIMARY KEY,
  mabienthe BIGINT NOT NULL,
  madonhang BIGINT NULL,
  loai ENUM('NHAP_DAU_KY', 'TRU_DON_HANG', 'HOAN_HUY_DON', 'DIEU_CHINH_TAY') NOT NULL,
  soluongthaydoi INT NOT NULL,
  tontruoc INT NOT NULL,
  tonsau INT NOT NULL,
  nguoilam VARCHAR(120),
  ghichu VARCHAR(255),
  thoigian DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_lichsu_bienthe FOREIGN KEY (mabienthe) REFERENCES bienthesanpham(mabienthe) ON DELETE CASCADE,
  CONSTRAINT fk_lichsu_donhang FOREIGN KEY (madonhang) REFERENCES donhang(madonhang) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 16. Bang hoithoaichatbot (YC08 - Hoi thoai tu van AI & chuyen nhan vien)
CREATE TABLE hoithoaichatbot (
  mahoithoai BIGINT AUTO_INCREMENT PRIMARY KEY,
  manguoidung BIGINT NULL,
  maphien VARCHAR(80) NULL,
  tenkhach VARCHAR(120) NULL,
  lienhe VARCHAR(150) NULL,
  mamau VARCHAR(20) NULL,
  masku VARCHAR(50) NULL,
  lydochuyen VARCHAR(255) NULL,
  trangthai ENUM('AI_DANG_XU_LY', 'CHO_NHAN_VIEN', 'NHAN_VIEN_DANG_XU_LY', 'DA_DONG') NOT NULL DEFAULT 'AI_DANG_XU_LY',
  nhanvientiepnhan BIGINT NULL,
  thoigiantiepnhan DATETIME NULL,
  ngaytao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ngaycapnhat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT ck_hoithoai_mot_ngu_canh CHECK (mamau IS NULL OR masku IS NULL),
  CONSTRAINT fk_hoithoai_mau FOREIGN KEY (mamau) REFERENCES sanpham(mamau),
  CONSTRAINT fk_hoithoai_sku FOREIGN KEY (masku) REFERENCES bienthesanpham(masku),
  CONSTRAINT fk_hoithoai_khach FOREIGN KEY (manguoidung) REFERENCES nguoidung(manguoidung) ON DELETE SET NULL,
  CONSTRAINT fk_hoithoai_nhanvien FOREIGN KEY (nhanvientiepnhan) REFERENCES nguoidung(manguoidung) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 17. Bang tinnhanchatbot (YC08 - Noi dung tin nhan trong hoi thoai)
CREATE TABLE tinnhanchatbot (
  matinnhan BIGINT AUTO_INCREMENT PRIMARY KEY,
  mahoithoai BIGINT NOT NULL,
  nguoigui ENUM('KHACH_HANG', 'CHATBOT_AI', 'NHAN_VIEN', 'HE_THONG') NOT NULL,
  noidung TEXT NOT NULL,
  thoigian DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tinnhan_hoithoai FOREIGN KEY (mahoithoai) REFERENCES hoithoaichatbot(mahoithoai) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 18. Bang cauhinhhethong (YC08, PF05 - Bat/tat chatbot, FAQ, cau hinh)
CREATE TABLE cauhinhhethong (
  khoacauhinh VARCHAR(80) NOT NULL PRIMARY KEY,
  giatri TEXT NOT NULL,
  mota VARCHAR(255),
  ngaycapnhat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Chi muc toi uu truy van loc san pham, don hang & hoi thoai
CREATE INDEX idx_sanpham_danhmuc ON sanpham(madanhmuc);
CREATE INDEX idx_bienthe_loc ON bienthesanpham(mausac, kichco, giaban);
CREATE INDEX idx_donhang_kenh_trangthai ON donhang(nguonban, trangthaidon, ngaydat);
CREATE INDEX idx_hoithoai_trangthai ON hoithoaichatbot(trangthai, ngaycapnhat);
CREATE INDEX idx_hoithoai_maphien ON hoithoaichatbot(maphien);

-- =====================================================================
-- DU LIEU MAU CHUAN THEO FIGMA HACT (50 SAN PHAM + SKU + DON HANG MAU)
-- =====================================================================

-- Tai khoan mau (mat khau demo: 123456 - se bam BCrypt khi chay Spring Boot)
INSERT INTO nguoidung (hoten, email, matkhaubam, sodienthoai, diachi, vaitro, trangthai) VALUES
('Hà Quản Trị', 'admin@hact.vn', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '0989491137', 'Cửa hàng HACT Quận 1, TP.HCM', 'QUAN_TRI', 'HOAT_DONG'),
('Linh Nhân Viên', 'staff@hact.vn', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '0949210932', 'Cửa hàng HACT Quận 1, TP.HCM', 'NHAN_VIEN', 'HOAT_DONG'),
('Mai An', 'maian@gmail.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '0901234567', '24 Nguyễn Huệ, phường Sài Gòn, Thành phố Hồ Chí Minh', 'KHACH_HANG', 'HOAT_DONG'),
('Thu Lan', 'thulan@gmail.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '0902345678', 'Mua trực tiếp tại cửa hàng HACT Quận 1', 'KHACH_HANG', 'HOAT_DONG'),
('Quỳnh Trà', 'quynhtra@gmail.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '0903456789', '118 Điện Biên Phủ, quận Bình Thạnh, TP.HCM', 'KHACH_HANG', 'HOAT_DONG');

-- 4 danh muc chinh
INSERT INTO danhmuc (tendanhmuc, duongdan, mota) VALUES
('Áo sơ mi', 'ao-so-mi', 'Các thiết kế áo sơ mi công sở và dạo phố phom suông'),
('Áo thun', 'ao-thun', 'Áo thun cotton và dệt kim tối giản hằng ngày'),
('Quần công sở', 'quan-cong-so', 'Quần ly suông, ống đứng và quần công sở cao cấp'),
('Chân váy', 'chan-vay', 'Chân váy chữ A, xếp ly và dáng midi thanh lịch');

-- 50 san pham mau (SM01-SM13, AT01-AT13, QU01-QU12, VA01-VA12)
INSERT INTO sanpham (mamau, tensanpham, madanhmuc, chatlieu, mota, bangsize, anhdaidien, noibat) VALUES
('SM01', 'Áo sơ mi poplin', 1, '100% cotton poplin', 'Chất liệu: 100% cotton poplin. Dáng suông, cổ nhọn, tay dài. Giặt nhẹ với màu tương tự.', 'Size S: Ngực 84 · Eo 66 | Size M: Ngực 88 · Eo 70 | Size L: Ngực 92 · Eo 74', '/images/ao-somi-poplin-trang.png', TRUE),
('SM02', 'Áo sơ mi linen', 1, '100% linen tự nhiên', 'Áo sơ mi linen thoáng mát cho ngày làm việc năng động.', 'Size S: Ngực 84 · Eo 66 | Size M: Ngực 88 · Eo 70 | Size L: Ngực 92 · Eo 74', '/images/ao-somi-linen-be.jpg', FALSE),
('SM03', 'Áo sơ mi sọc nhỏ', 1, 'Cotton pha thoáng khí', 'Áo sơ mi họa tiết sọc nhỏ thanh lịch dễ phối quần tây.', 'Size S: Ngực 84 · Eo 66 | Size M: Ngực 88 · Eo 70 | Size L: Ngực 92 · Eo 74', '/images/ao-somi-soc-nho.jpg', FALSE),
('SM04', 'Áo sơ mi cổ đứng', 1, 'Cotton poplin cao cấp', 'Thiết kế cổ đứng tối giản hiện đại.', 'Size S: Ngực 84 · Eo 66 | Size M: Ngực 88 · Eo 70 | Size L: Ngực 92 · Eo 74', '/images/ao-somi-co-dung.jpg', FALSE),
('SM05', 'Áo sơ mi tay lỡ', 1, 'Cotton mềm nhẹ', 'Áo sơ mi tay lỡ trẻ trung, dễ mặc mùa hè.', 'Size S: Ngực 84 · Eo 66 | Size M: Ngực 88 · Eo 70 | Size L: Ngực 92 · Eo 74', '/images/ao-somi-poplin-hong.png', FALSE),
('SM06', 'Áo sơ mi dáng rộng', 1, 'Cotton poplin', 'Phom oversize thoải mái, che khuyết điểm tốt.', 'Size S: Ngực 84 · Eo 66 | Size M: Ngực 88 · Eo 70 | Size L: Ngực 92 · Eo 74', '/images/ao-somi-poplin-trang.png', FALSE),
('SM07', 'Áo sơ mi vải đũi', 1, 'Vải đũi tự nhiên', 'Chất vải đũi nhẹ mát, ít bám mồ hôi.', 'Size S: Ngực 84 · Eo 66 | Size M: Ngực 88 · Eo 70 | Size L: Ngực 92 · Eo 74', '/images/ao-somi-linen-be.jpg', FALSE),
('SM08', 'Áo sơ mi viền tương phản', 1, 'Cotton poplin', 'Điểm nhấn đường viền tương phản ở cổ và tay áo.', 'Size S: Ngực 84 · Eo 66 | Size M: Ngực 88 · Eo 70 | Size L: Ngực 92 · Eo 74', '/images/ao-somi-co-dung.jpg', FALSE),
('SM09', 'Áo sơ mi xếp ly', 1, 'Cotton lụa', 'Chi tiết xếp ly tinh tế phía trước ngực.', 'Size S: Ngực 84 · Eo 66 | Size M: Ngực 88 · Eo 70 | Size L: Ngực 92 · Eo 74', '/images/ao-somi-poplin-hong.png', FALSE),
('SM10', 'Áo sơ mi cổ mềm', 1, 'Lụa pha cotton', 'Cổ mềm nhẹ nhàng phù hợp môi trường công sở.', 'Size S: Ngực 84 · Eo 66 | Size M: Ngực 88 · Eo 70 | Size L: Ngực 92 · Eo 74', '/images/ao-somi-linen-be.jpg', FALSE),
('SM11', 'Áo sơ mi kẻ ô', 1, 'Cotton dệt sợi', 'Họa tiết kẻ ô tinh giản phong cách đương đại.', 'Size S: Ngực 84 · Eo 66 | Size M: Ngực 88 · Eo 70 | Size L: Ngực 92 · Eo 74', '/images/ao-somi-soc-nho.jpg', FALSE),
('SM12', 'Áo sơ mi vải chéo', 1, 'Cotton twill', 'Chất vải chéo đứng phom, ít nhăn.', 'Size S: Ngực 84 · Eo 66 | Size M: Ngực 88 · Eo 70 | Size L: Ngực 92 · Eo 74', '/images/ao-somi-poplin-hong.png', FALSE),
('SM13', 'Áo sơ mi túi hộp', 1, 'Cotton poplin dày', 'Thiết kế túi hộp trước ngực cá tính.', 'Size S: Ngực 84 · Eo 66 | Size M: Ngực 88 · Eo 70 | Size L: Ngực 92 · Eo 74', '/images/ao-somi-co-dung.jpg', FALSE),

('AT01', 'Áo thun cotton', 2, '100% cotton chải kỹ 220gsm', 'Chất liệu: 100% cotton chải kỹ thoáng mát. Phom vừa vặn, cổ tròn giữ dáng tốt.', 'Size S: Ngực 86 · Dài 60 | Size M: Ngực 90 · Dài 62 | Size L: Ngực 94 · Dài 64', '/images/ao-thun-cotton-thanchi.png', TRUE),
('AT02', 'Áo thun cổ tròn', 2, 'Cotton 2 chiều', 'Áo thun cổ tròn cơ bản dễ phối đồ hằng ngày.', 'Size S: Ngực 86 · Dài 60 | Size M: Ngực 90 · Dài 62 | Size L: Ngực 94 · Dài 64', '/images/ao-thun-co-tron-trang.jpg', FALSE),
('AT03', 'Áo thun gân mịn', 2, 'Cotton rib co giãn', 'Chất vải gân mịn ôm nhẹ tôn dáng.', 'Size S: Ngực 86 · Dài 60 | Size M: Ngực 90 · Dài 62 | Size L: Ngực 94 · Dài 64', '/images/ao-thun-gan-min-be.jpg', FALSE),
('AT04', 'Áo thun cổ thuyền', 2, 'Cotton mềm', 'Cổ thuyền nữ tính, thanh lịch.', 'Size S: Ngực 86 · Dài 60 | Size M: Ngực 90 · Dài 62 | Size L: Ngực 94 · Dài 64', '/images/ao-thun-co-thuyen-den.jpg', FALSE),
('AT05', 'Áo thun tay lỡ', 2, 'Cotton 220gsm', 'Áo thun tay lỡ dáng suông thoải mái.', 'Size S: Ngực 86 · Dài 60 | Size M: Ngực 90 · Dài 62 | Size L: Ngực 94 · Dài 64', '/images/ao-thun-soc-ngang.jpg', FALSE),
('AT06', 'Áo thun dáng rộng', 2, 'Cotton cao cấp', 'Áo thun dáng rộng năng động.', 'Size S: Ngực 86 · Dài 60 | Size M: Ngực 90 · Dài 62 | Size L: Ngực 94 · Dài 64', '/images/ao-thun-cotton-thanchi.png', FALSE),
('AT07', 'Áo thun cổ chữ V', 2, 'Cotton pha modal', 'Cổ chữ V tạo hiệu ứng thon gọn.', 'Size S: Ngực 86 · Dài 60 | Size M: Ngực 90 · Dài 62 | Size L: Ngực 94 · Dài 64', '/images/ao-thun-co-thuyen-den.jpg', FALSE),
('AT08', 'Áo thun dệt kim', 2, 'Sợi dệt kim mịn', 'Áo thun dệt kim sang trọng cho môi trường văn phòng.', 'Size S: Ngực 86 · Dài 60 | Size M: Ngực 90 · Dài 62 | Size L: Ngực 94 · Dài 64', '/images/ao-thun-gan-min-be.jpg', FALSE),
('AT09', 'Áo thun cổ vuông', 2, 'Cotton rib', 'Thiết kế cổ vuông hiện đại.', 'Size S: Ngực 86 · Dài 60 | Size M: Ngực 90 · Dài 62 | Size L: Ngực 94 · Dài 64', '/images/ao-thun-co-tron-trang.jpg', FALSE),
('AT10', 'Áo thun xẻ tà', 2, 'Cotton chải kỹ', 'Chi tiết xẻ tà hai bên tạo sự thoải mái.', 'Size S: Ngực 86 · Dài 60 | Size M: Ngực 90 · Dài 62 | Size L: Ngực 94 · Dài 64', '/images/ao-thun-cotton-thanchi.png', FALSE),
('AT11', 'Áo thun sọc ngang', 2, 'Cotton dệt sọc', 'Áo thun sọc ngang cổ điển dễ mặc.', 'Size S: Ngực 86 · Dài 60 | Size M: Ngực 90 · Dài 62 | Size L: Ngực 94 · Dài 64', '/images/ao-thun-soc-ngang.jpg', FALSE),
('AT12', 'Áo thun cotton dày', 2, 'Cotton 260gsm', 'Đứng phom chắc chắn, bền màu.', 'Size S: Ngực 86 · Dài 60 | Size M: Ngực 90 · Dài 62 | Size L: Ngực 94 · Dài 64', '/images/ao-thun-co-tron-trang.jpg', FALSE),
('AT13', 'Áo thun tay dài', 2, 'Cotton mềm mịn', 'Áo thun tay dài thích hợp phòng điều hòa.', 'Size S: Ngực 86 · Dài 60 | Size M: Ngực 90 · Dài 62 | Size L: Ngực 94 · Dài 64', '/images/ao-thun-co-thuyen-den.jpg', FALSE),

('QU01', 'Quần ly suông', 3, 'Vải tuytsi công sở ít nhăn', 'Chất liệu: Vải tuytsi mềm rũ, xếp ly đôi phía trước giúp tôn dáng.', 'Size S: Eo 66 · Mông 90 | Size M: Eo 70 · Mông 94 | Size L: Eo 74 · Mông 98', '/images/quan-ly-suong-den.png', TRUE),
('QU02', 'Quần ống đứng', 3, 'Tuytsi cao cấp', 'Quần tây ống đứng chuẩn công sở.', 'Size S: Eo 66 · Mông 90 | Size M: Eo 70 · Mông 94 | Size L: Eo 74 · Mông 98', '/images/quan-ong-dung-xam.jpg', FALSE),
('QU03', 'Quần ống rộng', 3, 'Tuytsi rũ nhẹ', 'Quần ống rộng thời thượng, thoải mái di chuyển.', 'Size S: Eo 66 · Mông 90 | Size M: Eo 70 · Mông 94 | Size L: Eo 74 · Mông 98', '/images/quan-ong-rong-kem.jpg', FALSE),
('QU04', 'Quần ống côn', 3, 'Vải co giãn nhẹ', 'Quần ống côn gọn gàng, lịch sự.', 'Size S: Eo 66 · Mông 90 | Size M: Eo 70 · Mông 94 | Size L: Eo 74 · Mông 98', '/images/quan-ong-dung-xam.jpg', FALSE),
('QU05', 'Quần linen', 3, 'Linen pha cotton', 'Quần linen thoáng mát cho ngày nắng.', 'Size S: Eo 66 · Mông 90 | Size M: Eo 70 · Mông 94 | Size L: Eo 74 · Mông 98', '/images/quan-linen-be.jpg', FALSE),
('QU06', 'Quần jeans nhẹ', 3, 'Denim mềm 10oz', 'Quần jeans nhẹ mặc êm cả ngày.', 'Size S: Eo 66 · Mông 90 | Size M: Eo 70 · Mông 94 | Size L: Eo 74 · Mông 98', '/images/quan-jeans-nhe-xanh.jpg', FALSE),
('QU07', 'Quần cạp cao', 3, 'Tuytsi đứng phom', 'Quần cạp cao giúp kéo dài đôi chân.', 'Size S: Eo 66 · Mông 90 | Size M: Eo 70 · Mông 94 | Size L: Eo 74 · Mông 98', '/images/quan-ong-rong-kem.jpg', FALSE),
('QU08', 'Quần gấu lật', 3, 'Tuytsi cao cấp', 'Chi tiết gấu lật tạo điểm nhấn tinh tế.', 'Size S: Eo 66 · Mông 90 | Size M: Eo 70 · Mông 94 | Size L: Eo 74 · Mông 98', '/images/quan-jeans-nhe-xanh.jpg', FALSE),
('QU09', 'Quần túi hộp', 3, 'Kaki mềm', 'Quần túi hộp hiện đại, tiện dụng.', 'Size S: Eo 66 · Mông 90 | Size M: Eo 70 · Mông 94 | Size L: Eo 74 · Mông 98', '/images/quan-linen-be.jpg', FALSE),
('QU10', 'Quần cạp chun', 3, 'Tuytsi pha spandex', 'Cạp chun sau lưng mặc cực kỳ dễ chịu.', 'Size S: Eo 66 · Mông 90 | Size M: Eo 70 · Mông 94 | Size L: Eo 74 · Mông 98', '/images/quan-ong-dung-xam.jpg', FALSE),
('QU11', 'Quần ống loe', 3, 'Vải co giãn 4 chiều', 'Quần ống loe tôn dáng thanh mảnh.', 'Size S: Eo 66 · Mông 90 | Size M: Eo 70 · Mông 94 | Size L: Eo 74 · Mông 98', '/images/quan-ly-suong-den.png', FALSE),
('QU12', 'Quần vải chéo', 3, 'Vải chéo dày dặn', 'Quần vải chéo giữ ly chuẩn suốt ngày.', 'Size S: Eo 66 · Mông 90 | Size M: Eo 70 · Mông 94 | Size L: Eo 74 · Mông 98', '/images/quan-ong-rong-kem.jpg', FALSE),

('VA01', 'Váy chữ A', 4, 'Vải chéo dày dặn có lớp lót', 'Chất liệu: Vải chéo cao cấp giữ phom chữ A thanh lịch, khóa kéo ẩn phía sau.', 'Size S: Eo 64 · Dài 70 | Size M: Eo 68 · Dài 72 | Size L: Eo 72 · Dài 74', '/images/vay-chu-a-den.png', TRUE),
('VA02', 'Váy xếp ly', 4, 'Vải tuytsi mềm', 'Chân váy xếp ly uyển chuyển khi di chuyển.', 'Size S: Eo 64 · Dài 70 | Size M: Eo 68 · Dài 72 | Size L: Eo 72 · Dài 74', '/images/vay-xep-ly-be.jpg', FALSE),
('VA03', 'Váy lụa mờ', 4, 'Lụa mờ cao cấp', 'Bề mặt lụa mờ sang trọng, mềm mại.', 'Size S: Eo 64 · Dài 70 | Size M: Eo 68 · Dài 72 | Size L: Eo 72 · Dài 74', '/images/vay-lua-mo-champagne.jpg', FALSE),
('VA04', 'Váy dáng bút chì', 4, 'Tuytsi co giãn', 'Chân váy bút chì tôn đường nét công sở.', 'Size S: Eo 64 · Dài 70 | Size M: Eo 68 · Dài 72 | Size L: Eo 72 · Dài 74', '/images/vay-but-chi-xam.jpg', FALSE),
('VA05', 'Váy cạp cao', 4, 'Vải chéo có lót', 'Chân váy cạp cao dễ sơ vin cùng áo sơ mi.', 'Size S: Eo 64 · Dài 70 | Size M: Eo 68 · Dài 72 | Size L: Eo 72 · Dài 74', '/images/vay-but-chi-xam.jpg', FALSE),
('VA06', 'Váy kẻ ô', 4, 'Vải dệt kẻ ô', 'Chân váy kẻ ô trẻ trung, thanh lịch.', 'Size S: Eo 64 · Dài 70 | Size M: Eo 68 · Dài 72 | Size L: Eo 72 · Dài 74', '/images/vay-ke-o-cong-so.jpg', FALSE),
('VA07', 'Váy dáng quấn', 4, 'Tuytsi mềm', 'Thiết kế dáng quấn đắp chéo tinh tế.', 'Size S: Eo 64 · Dài 70 | Size M: Eo 68 · Dài 72 | Size L: Eo 72 · Dài 74', '/images/vay-ke-o-cong-so.jpg', FALSE),
('VA08', 'Váy linen', 4, 'Linen tự nhiên', 'Chân váy linen thoáng nhẹ cho mùa hè.', 'Size S: Eo 64 · Dài 70 | Size M: Eo 68 · Dài 72 | Size L: Eo 72 · Dài 74', '/images/vay-lua-mo-champagne.jpg', FALSE),
('VA09', 'Váy xẻ trước', 4, 'Vải chéo cao cấp', 'Đường xẻ trước tinh tế giúp bước đi thoải mái.', 'Size S: Eo 64 · Dài 70 | Size M: Eo 68 · Dài 72 | Size L: Eo 72 · Dài 74', '/images/vay-chu-a-den.png', FALSE),
('VA10', 'Váy midi', 4, 'Tuytsi rũ', 'Chân váy midi dài qua gối thanh lịch.', 'Size S: Eo 64 · Dài 70 | Size M: Eo 68 · Dài 72 | Size L: Eo 72 · Dài 74', '/images/vay-xep-ly-be.jpg', FALSE),
('VA11', 'Váy túi ẩn', 4, 'Vải chéo có lót', 'Tích hợp hai túi ẩn tiện lợi bên hông.', 'Size S: Eo 64 · Dài 70 | Size M: Eo 68 · Dài 72 | Size L: Eo 72 · Dài 74', '/images/vay-but-chi-xam.jpg', FALSE),
('VA12', 'Váy dáng dài', 4, 'Tuytsi cao cấp', 'Chân váy dáng dài chuẩn phong cách tối giản.', 'Size S: Eo 64 · Dài 70 | Size M: Eo 68 · Dài 72 | Size L: Eo 72 · Dài 74', '/images/vay-lua-mo-champagne.jpg', FALSE);

-- Bien the SKU cho 4 san pham chu dao (khop 100% du lieu giao dich Figma 6:188)
INSERT INTO bienthesanpham (masanpham, masku, mausac, kichco, giaban, soluongton, nguongcanhbao, hinhanh, trangthai) VALUES
(1, 'SM01-TR-M', 'Trắng', 'M', 399000, 5, 2, '/images/ao-somi-poplin-trang.png', 'DANG_BAN'),
(1, 'SM01-TR-L', 'Trắng', 'L', 399000, 0, 2, '/images/ao-somi-poplin-trang.png', 'HET_HANG'),
(1, 'SM01-HO-M', 'Hồng', 'M', 419000, 2, 2, '/images/ao-somi-poplin-hong.png', 'DANG_BAN'),
(14, 'AT01-TC-S', 'Than chì', 'S', 279000, 8, 2, '/images/ao-thun-cotton-thanchi.png', 'DANG_BAN'),
(14, 'AT01-TC-M', 'Than chì', 'M', 279000, 11, 2, '/images/ao-thun-cotton-thanchi.png', 'DANG_BAN'),
(27, 'QU01-DE-M', 'Đen', 'M', 549000, 6, 2, '/images/quan-ly-suong-den.png', 'DANG_BAN'),
(27, 'QU01-DE-L', 'Đen', 'L', 549000, 4, 2, '/images/quan-ly-suong-den.png', 'DANG_BAN'),
(39, 'VA01-DE-S', 'Đen', 'S', 509000, 7, 2, '/images/vay-chu-a-den.png', 'DANG_BAN'),
(39, 'VA01-DE-M', 'Đen', 'M', 509000, 5, 2, '/images/vay-chu-a-den.png', 'DANG_BAN');

-- Tu dong sinh bien the SKU size M cho 46 san pham con lai
INSERT INTO bienthesanpham (masanpham, masku, mausac, kichco, giaban, soluongton, nguongcanhbao, hinhanh, trangthai)
SELECT
  s.masanpham,
  CONCAT(s.mamau, '-', CASE s.madanhmuc WHEN 1 THEN 'TR' WHEN 2 THEN 'TC' ELSE 'DE' END, '-M'),
  CASE s.madanhmuc WHEN 1 THEN 'Trắng' WHEN 2 THEN 'Than chì' ELSE 'Đen' END,
  'M',
  CASE s.madanhmuc
    WHEN 1 THEN 279000 + (s.masanpham * 20000)
    WHEN 2 THEN 259000 + ((s.masanpham - 13) * 20000)
    WHEN 3 THEN 529000 + ((s.masanpham - 26) * 20000)
    ELSE 489000 + ((s.masanpham - 38) * 20000)
  END,
  6,
  2,
  s.anhdaidien,
  'DANG_BAN'
FROM sanpham s
WHERE s.masanpham NOT IN (1, 14, 27, 39);

-- Hinh anh san pham mau
INSERT INTO hinhanhsanpham (masanpham, mabienthe, duongdananh, anhchinh, thutu) VALUES
(1, 1, '/images/ao-somi-poplin-trang.png', TRUE, 1),
(1, 3, '/images/ao-somi-poplin-hong.png', FALSE, 2),
(14, 4, '/images/ao-thun-cotton-thanchi.png', TRUE, 1),
(27, 6, '/images/quan-ly-suong-den.png', TRUE, 1),
(39, 8, '/images/vay-chu-a-den.png', TRUE, 1);

-- Khuyen mai mau (HACT50)
INSERT INTO khuyenmai (magiamgia, tenkhuyenmai, loaigiam, giatrigiam, donhangtoithieu, soluotgiamtoida, soluotdasudung, ngaybatdau, ngayketthuc, trangthai) VALUES
('HACT50', 'Ưu đãi giảm 50.000đ cho đơn từ 500.000đ', 'TIEN_MAT', 50000, 500000, 200, 1, '2026-12-01 00:00:00', '2027-01-31 23:59:59', 'HOAT_DONG'),
('HACT10', 'Giảm 10% cho bộ sưu tập mới', 'PHAN_TRAM', 10, 300000, 100, 0, '2026-12-01 00:00:00', '2027-01-31 23:59:59', 'HOAT_DONG');

-- Gio hang mau cho khach Mai An
INSERT INTO giohang (manguoidung) VALUES (3);
INSERT INTO chitietgiohang (magiohang, mabienthe, soluong) VALUES (1, 1, 2);

-- 3 don hang mau (HACT-1024, HACT-1025, HACT-1026)
INSERT INTO donhang (madon, manguoidung, tenkhachhang, sodienthoai, diachigiaohang, nguonban, cachghinhan, madonngoai, makhuyenmai, tamtinh, tiengiam, tongtien, trangthaidon, trangthaithanhtoan, ngaydat) VALUES
('HACT-1024', 3, 'Mai An', '0901234567', '24 Nguyễn Huệ, phường Sài Gòn, Thành phố Hồ Chí Minh', 'WEBSITE', 'WEBSITE', NULL, 1, 798000, 50000, 748000, 'CHO_XAC_NHAN', 'DA_THANH_TOAN', '2026-12-18 14:35:00'),
('HACT-1025', 4, 'Thu Lan', '0902345678', 'Mua trực tiếp tại cửa hàng HACT Quận 1', 'TAI_CUA_HANG', 'NHAP_TAY', NULL, NULL, 419000, 0, 419000, 'GIAO_THANH_CONG', 'DA_THANH_TOAN', '2026-12-18 15:00:00'),
('HACT-1026', 5, 'Quỳnh Trà', '0903456789', '118 Điện Biên Phủ, quận Bình Thạnh, Thành phố Hồ Chí Minh', 'FACEBOOK', 'NHAP_TAY', 'FB-20261218-01', NULL, 399000, 0, 399000, 'DA_HUY', 'CHUA_THANH_TOAN', '2026-12-18 15:20:00');

INSERT INTO chitietdonhang (madonhang, mabienthe, tensanpham, masku, mausac, kichco, soluong, dongia, thanhtien) VALUES
(1, 1, 'Áo sơ mi poplin', 'SM01-TR-M', 'Trắng', 'M', 2, 399000, 798000),
(2, 3, 'Áo sơ mi poplin', 'SM01-HO-M', 'Hồng', 'M', 1, 419000, 419000),
(3, 1, 'Áo sơ mi poplin', 'SM01-TR-M', 'Trắng', 'M', 1, 399000, 399000);

INSERT INTO thanhtoan (madonhang, magiaodich, phuongthuc, sotien, trangthai, thoigianthanhtoan, ghichu) VALUES
(1, 'SBX-HACT-1024', 'SANDBOX_CHUYEN_KHOAN', 748000, 'THANH_CONG', '2026-12-18 14:35:12', 'Thanh toán thử nghiệm thành công'),
(2, 'POS-HACT-1025', 'COD', 419000, 'THANH_CONG', '2026-12-18 15:05:00', 'Thu tiền tại cửa hàng');

INSERT INTO sanphamyeuthich (manguoidung, masanpham) VALUES (3, 1), (3, 27);

INSERT INTO thongbaodonhang (madonhang, manguoidung, emailnhan, tieude, noidung, trangthaidon, dagui) VALUES
(1, 3, 'maian@gmail.com', '[HACT] Đã tiếp nhận đơn hàng HACT-1024', 'Cảm ơn Mai An đã đặt đơn HACT-1024 trị giá 748.000 ₫. Đơn hàng đang chờ xác nhận.', 'CHO_XAC_NHAN', TRUE);

INSERT INTO lichsutonkho (mabienthe, madonhang, loai, soluongthaydoi, tontruoc, tonsau, nguoilam, ghichu) VALUES
(1, NULL, 'NHAP_DAU_KY', 5, 0, 5, 'Hà Quản Trị', 'Nhập tồn đầu kỳ SKU SM01-TR-M'),
(3, NULL, 'NHAP_DAU_KY', 2, 0, 2, 'Hà Quản Trị', 'Nhập tồn đầu kỳ SKU SM01-HO-M');

INSERT INTO hoithoaichatbot (manguoidung, masku, trangthai) VALUES (3, 'SM01-TR-M', 'AI_DANG_XU_LY');
INSERT INTO tinnhanchatbot (mahoithoai, nguoigui, noidung) VALUES
(1, 'KHACH_HANG', 'Áo sơ mi poplin màu trắng size M còn hàng không shop?'),
(1, 'CHATBOT_AI', 'Dạ Áo sơ mi poplin (SM01-TR-M, Trắng / M) hiện còn 5 chiếc với giá 399.000 ₫ ạ.');

INSERT INTO cauhinhhethong (khoacauhinh, giatri, mota) VALUES
('CHATBOT_BAT', 'true', 'Bật hoặc tắt dịch vụ Chatbot AI trên website'),
('CHATBOT_TEN_HIEN_THI', 'Trợ lý HACT', 'Tên hiển thị trợ lý tư vấn trên website'),
('CHATBOT_LOI_CHAO', 'Bạn cần tư vấn gì?', 'Lời chào mở đầu khi khách mở khung chat'),
('CHATBOT_THONG_BAO_TAM_DUNG', 'Trợ lý đang tạm dừng. Bạn có thể nhắn cho nhân viên.', 'Thông báo hiển thị khi Chatbot AI tạm dừng'),
('CHINH_SACH_DOI_TRA', 'Miễn phí đổi trả trong vòng 7 ngày đối với sản phẩm còn nguyên tem mác, chưa qua sử dụng.', 'Chính sách đổi trả dùng cho Chatbot AI'),
('CHINH_SACH_GIAO_HANG', 'Giao hàng toàn quốc từ 2–4 ngày làm việc, miễn phí vận chuyển đơn website.', 'Chính sách giao hàng HACT'),
('HOTLINE_CSKH', '0989 491 137', 'Số điện thoại hotline hỗ trợ khách hàng HACT');
