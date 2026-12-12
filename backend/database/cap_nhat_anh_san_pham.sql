-- =====================================================================
-- HN5-1054 & HN5-1122: Cap nhat bo anh san pham da dang theo tung ten SP
-- Chay truc tiep tren MySQL QLDACNTT (khong mat don hang / tai khoan)
-- =====================================================================

USE QLDACNTT;

-- 1. Ao so mi (5 anh khac nhau)
UPDATE sanpham SET anhdaidien = '/images/ao-somi-linen-be.jpg' WHERE mamau IN ('SM02', 'SM07', 'SM10');
UPDATE sanpham SET anhdaidien = '/images/ao-somi-soc-nho.jpg'  WHERE mamau IN ('SM03', 'SM11');
UPDATE sanpham SET anhdaidien = '/images/ao-somi-co-dung.jpg'  WHERE mamau IN ('SM04', 'SM08', 'SM13');
UPDATE sanpham SET anhdaidien = '/images/ao-somi-poplin-hong.png' WHERE mamau IN ('SM05', 'SM09', 'SM12');

-- 2. Ao thun (5 anh khac nhau)
UPDATE sanpham SET anhdaidien = '/images/ao-thun-co-tron-trang.jpg' WHERE mamau IN ('AT02', 'AT09', 'AT12');
UPDATE sanpham SET anhdaidien = '/images/ao-thun-gan-min-be.jpg'    WHERE mamau IN ('AT03', 'AT08');
UPDATE sanpham SET anhdaidien = '/images/ao-thun-co-thuyen-den.jpg' WHERE mamau IN ('AT04', 'AT07', 'AT13');
UPDATE sanpham SET anhdaidien = '/images/ao-thun-soc-ngang.jpg'     WHERE mamau IN ('AT05', 'AT11');

-- 3. Quan cong so (5 anh khac nhau)
UPDATE sanpham SET anhdaidien = '/images/quan-ong-dung-xam.jpg'   WHERE mamau IN ('QU02', 'QU04', 'QU10');
UPDATE sanpham SET anhdaidien = '/images/quan-ong-rong-kem.jpg'   WHERE mamau IN ('QU03', 'QU07', 'QU12');
UPDATE sanpham SET anhdaidien = '/images/quan-linen-be.jpg'       WHERE mamau IN ('QU05', 'QU09');
UPDATE sanpham SET anhdaidien = '/images/quan-jeans-nhe-xanh.jpg' WHERE mamau IN ('QU06', 'QU08');

-- 4. Chan vay (5 anh khac nhau)
UPDATE sanpham SET anhdaidien = '/images/vay-xep-ly-be.jpg'        WHERE mamau IN ('VA02', 'VA10');
UPDATE sanpham SET anhdaidien = '/images/vay-lua-mo-champagne.jpg' WHERE mamau IN ('VA03', 'VA08', 'VA12');
UPDATE sanpham SET anhdaidien = '/images/vay-but-chi-xam.jpg'      WHERE mamau IN ('VA04', 'VA05', 'VA11');
UPDATE sanpham SET anhdaidien = '/images/vay-ke-o-cong-so.jpg'     WHERE mamau IN ('VA06', 'VA07');

-- 5. Dong bo anh cho bien the SKU cua 46 san pham (giu nguyen 4 mau chu dao SM01, AT01, QU01, VA01)
UPDATE bienthesanpham bt
JOIN sanpham sp ON sp.masanpham = bt.masanpham
SET bt.hinhanh = sp.anhdaidien
WHERE sp.mamau NOT IN ('SM01', 'AT01', 'QU01', 'VA01');

SELECT madanhmuc, COUNT(DISTINCT anhdaidien) AS so_anh_khac_nhau, COUNT(*) AS tong_sp
FROM sanpham
GROUP BY madanhmuc;
