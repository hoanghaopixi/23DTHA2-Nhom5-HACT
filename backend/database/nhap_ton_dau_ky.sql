-- =====================================================================
-- HN5-1170 & HN5-1171: Chuan hoa du lieu & Script nhap ton dau ky theo SKU
-- CSDL: QLDACNTT (MySQL 8.0) - Nhom 5 HACT
-- =====================================================================

USE QLDACNTT;

-- 1. Chuan hoa nguong canh bao va trang thai cho toan bo bien the SKU
UPDATE bienthesanpham
SET nguongcanhbao = 2
WHERE nguongcanhbao IS NULL OR nguongcanhbao < 1;

UPDATE bienthesanpham
SET soluongton = 0
WHERE soluongton IS NULL OR soluongton < 0;

UPDATE bienthesanpham
SET trangthai = CASE
    WHEN soluongton <= 0 THEN 'HET_HANG'
    ELSE 'DANG_BAN'
END
WHERE trangthai <> 'NGUNG_BAN';

-- 2. Ghi nhan lich su nhap ton dau ky cho cac SKU chua co ban ghi NHAP_TON_DAU_KY
INSERT INTO lichsutonkho (mabienthe, loai, soluongthaydoi, tontruoc, tonsau, nguoilam, ghichu)
SELECT
    bt.mabienthe,
    'NHAP_TON_DAU_KY',
    bt.soluongton,
    0,
    bt.soluongton,
    'Hệ thống (Script tồn đầu kỳ)',
    CONCAT('Nhập tồn đầu kỳ chuẩn hóa cho SKU ', bt.masku)
FROM bienthesanpham bt
WHERE NOT EXISTS (
    SELECT 1
    FROM lichsutonkho ls
    WHERE ls.mabienthe = bt.mabienthe
      AND ls.loai = 'NHAP_TON_DAU_KY'
);

-- 3. Kiem tra ket qua tong hop ton dau ky va canh bao
SELECT
    COUNT(*) AS tong_sku,
    SUM(soluongton) AS tong_so_luong_ton,
    SUM(CASE WHEN soluongton = 0 THEN 1 ELSE 0 END) AS sku_het_hang,
    SUM(CASE WHEN soluongton > 0 AND soluongton <= nguongcanhbao THEN 1 ELSE 0 END) AS sku_sap_het
FROM bienthesanpham;
