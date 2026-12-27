-- =====================================================================
-- HN5-1202: Chuẩn hóa bảng lịch sử hội thoại, tin nhắn & cấu hình AI (MySQL 8.0)
-- Chạy an toàn nhiều lần (idempotent), giữ nguyên dữ liệu hiện có.
-- =====================================================================

USE QLDACNTT;

DROP PROCEDURE IF EXISTS hact_upgrade_sprint7_chatbot;
DELIMITER $$

CREATE PROCEDURE hact_upgrade_sprint7_chatbot()
BEGIN
    DECLARE settings_pk VARCHAR(255);
    DECLARE redundant_idx VARCHAR(64);
    DECLARE has_model, has_sku, has_id INT;

    -- Preflight trước mọi thay đổi dữ liệu/DDL. Chạy khi ứng dụng đã ngừng ghi.
    SELECT GROUP_CONCAT(column_name ORDER BY seq_in_index) INTO settings_pk
      FROM information_schema.statistics WHERE table_schema=DATABASE()
      AND table_name='cauhinhhethong' AND index_name='PRIMARY';
    SELECT COUNT(*) INTO has_id FROM information_schema.columns WHERE table_schema=DATABASE()
      AND table_name='cauhinhhethong' AND column_name='macauhinh';
    IF settings_pk IS NULL OR (has_id=1 AND settings_pk <> 'macauhinh')
       OR (has_id=0 AND settings_pk <> 'khoacauhinh') THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Unexpected primary key on cauhinhhethong';
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.key_column_usage WHERE referenced_table_schema=DATABASE()
               AND referenced_table_name='cauhinhhethong' AND referenced_column_name='macauhinh') THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Foreign key references legacy macauhinh';
    END IF;
    IF EXISTS (SELECT 1 FROM cauhinhhethong GROUP BY khoacauhinh HAVING COUNT(*)>1 OR khoacauhinh IS NULL) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Invalid or duplicate setting key';
    END IF;
    SELECT COUNT(*) INTO has_model FROM information_schema.columns WHERE table_schema=DATABASE()
      AND table_name='hoithoaichatbot' AND column_name='mamau';
    SELECT COUNT(*) INTO has_sku FROM information_schema.columns WHERE table_schema=DATABASE()
      AND table_name='hoithoaichatbot' AND column_name='masku';
    IF has_model=1 THEN
        IF EXISTS (SELECT 1 FROM hoithoaichatbot h LEFT JOIN sanpham p ON p.mamau=h.mamau
                   WHERE h.mamau IS NOT NULL AND (CHAR_LENGTH(h.mamau)>20 OR p.masanpham IS NULL OR TRIM(h.mamau)='')) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Invalid conversation product code';
        END IF;
    END IF;
    IF has_sku=1 THEN
        IF EXISTS (SELECT 1 FROM hoithoaichatbot h LEFT JOIN bienthesanpham b ON b.masku=h.masku
                   WHERE h.masku IS NOT NULL AND (CHAR_LENGTH(h.masku)>50 OR b.mabienthe IS NULL OR TRIM(h.masku)='')) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Invalid conversation SKU';
        END IF;
    END IF;
    IF has_model=1 AND has_sku=1 THEN
        IF EXISTS (SELECT 1 FROM hoithoaichatbot h JOIN bienthesanpham b ON b.masku=h.masku
                   JOIN sanpham p ON p.masanpham=b.masanpham WHERE h.mamau <> p.mamau) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Conversation product and SKU disagree';
        END IF;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hoithoaichatbot' AND COLUMN_NAME = 'maphien'
    ) THEN
        ALTER TABLE hoithoaichatbot ADD COLUMN maphien VARCHAR(80) NULL AFTER manguoidung;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hoithoaichatbot' AND COLUMN_NAME = 'tenkhach'
    ) THEN
        ALTER TABLE hoithoaichatbot ADD COLUMN tenkhach VARCHAR(120) NULL AFTER maphien;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hoithoaichatbot' AND COLUMN_NAME = 'lienhe'
    ) THEN
        ALTER TABLE hoithoaichatbot ADD COLUMN lienhe VARCHAR(150) NULL AFTER tenkhach;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hoithoaichatbot' AND COLUMN_NAME = 'mamau'
    ) THEN
        ALTER TABLE hoithoaichatbot ADD COLUMN mamau VARCHAR(20) NULL AFTER lienhe;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hoithoaichatbot' AND COLUMN_NAME = 'masku'
    ) THEN
        ALTER TABLE hoithoaichatbot ADD COLUMN masku VARCHAR(50) NULL AFTER mamau;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hoithoaichatbot' AND COLUMN_NAME = 'lydochuyen'
    ) THEN
        ALTER TABLE hoithoaichatbot ADD COLUMN lydochuyen VARCHAR(255) NULL AFTER masku;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hoithoaichatbot' AND INDEX_NAME = 'idx_hoithoai_trangthai'
    ) THEN
        CREATE INDEX idx_hoithoai_trangthai ON hoithoaichatbot(trangthai, ngaycapnhat);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hoithoaichatbot' AND INDEX_NAME = 'idx_hoithoai_maphien'
    ) THEN
        CREATE INDEX idx_hoithoai_maphien ON hoithoaichatbot(maphien);
    END IF;

    UPDATE hoithoaichatbot SET mamau=NULL, ngaycapnhat=ngaycapnhat
      WHERE mamau IS NOT NULL AND masku IS NOT NULL;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='hoithoaichatbot'
               AND column_name='mamau' AND character_maximum_length<>20) THEN
        ALTER TABLE hoithoaichatbot MODIFY mamau VARCHAR(20) NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema=DATABASE()
                   AND table_name='hoithoaichatbot' AND constraint_name='ck_hoithoai_mot_ngu_canh') THEN
        ALTER TABLE hoithoaichatbot ADD CONSTRAINT ck_hoithoai_mot_ngu_canh CHECK (mamau IS NULL OR masku IS NULL);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema=DATABASE()
                   AND table_name='hoithoaichatbot' AND constraint_name='fk_hoithoai_mau') THEN
        ALTER TABLE hoithoaichatbot ADD CONSTRAINT fk_hoithoai_mau FOREIGN KEY (mamau) REFERENCES sanpham(mamau);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema=DATABASE()
                   AND table_name='hoithoaichatbot' AND constraint_name='fk_hoithoai_sku') THEN
        ALTER TABLE hoithoaichatbot ADD CONSTRAINT fk_hoithoai_sku FOREIGN KEY (masku) REFERENCES bienthesanpham(masku);
    END IF;
    IF has_id=1 THEN
        ALTER TABLE cauhinhhethong DROP PRIMARY KEY, DROP COLUMN macauhinh, ADD PRIMARY KEY (khoacauhinh);
    END IF;
    -- Chỉ bỏ chỉ mục UNIQUE đơn cột trùng đúng toàn bộ khóa chính.
    deduplicate: LOOP
        SELECT MIN(i.index_name) INTO redundant_idx FROM (
            SELECT index_name FROM information_schema.statistics WHERE table_schema=DATABASE()
            AND table_name='cauhinhhethong' AND index_name <> 'PRIMARY' AND non_unique=0
            GROUP BY index_name HAVING COUNT(*)=1 AND MAX(column_name)='khoacauhinh' AND COUNT(sub_part)=0
        ) i;
        IF redundant_idx IS NULL THEN LEAVE deduplicate; END IF;
        SET @drop_idx=CONCAT('ALTER TABLE cauhinhhethong DROP INDEX `', REPLACE(redundant_idx,'`','``'), '`');
        PREPARE drop_stmt FROM @drop_idx; EXECUTE drop_stmt; DEALLOCATE PREPARE drop_stmt;
    END LOOP;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='tinnhanchatbot'
               AND column_name='nguoigui' AND LOCATE('HE_THONG',column_type)=0) THEN
        ALTER TABLE tinnhanchatbot MODIFY nguoigui ENUM('KHACH_HANG','CHATBOT_AI','NHAN_VIEN','HE_THONG') NOT NULL;
    END IF;
END$$
DELIMITER ;
CALL hact_upgrade_sprint7_chatbot();
DROP PROCEDURE hact_upgrade_sprint7_chatbot;

-- Bổ sung khóa còn thiếu, giữ nguyên giá trị, mô tả và thời điểm cập nhật hiện có.
INSERT INTO cauhinhhethong (khoacauhinh, giatri, mota) VALUES
('CHATBOT_BAT', 'true', 'Bật hoặc tắt dịch vụ Chatbot AI trên website'),
('CHATBOT_TEN_HIEN_THI', 'Trợ lý HACT', 'Tên hiển thị trợ lý tư vấn trên website'),
('CHATBOT_LOI_CHAO', 'Bạn cần tư vấn gì?', 'Lời chào mở đầu khi khách mở khung chat'),
('CHATBOT_THONG_BAO_TAM_DUNG', 'Trợ lý đang tạm dừng. Bạn có thể nhắn cho nhân viên.', 'Thông báo hiển thị khi Chatbot AI tạm dừng'),
('CHINH_SACH_DOI_TRA', 'Miễn phí đổi trả trong vòng 7 ngày đối với sản phẩm còn nguyên tem mác, chưa qua sử dụng.', 'Chính sách đổi trả dùng cho Chatbot AI'),
('CHINH_SACH_GIAO_HANG', 'Giao hàng toàn quốc từ 2–4 ngày làm việc, miễn phí vận chuyển đơn website.', 'Chính sách giao hàng HACT'),
('HOTLINE_CSKH', '0989 491 137', 'Số điện thoại hotline hỗ trợ khách hàng HACT')
ON DUPLICATE KEY UPDATE khoacauhinh=cauhinhhethong.khoacauhinh;
