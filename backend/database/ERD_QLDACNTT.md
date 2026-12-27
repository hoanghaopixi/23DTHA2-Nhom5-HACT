# Thiết kế Cơ sở dữ liệu MySQL — QLDACNTT (HACT)

- **Hệ quản trị:** MySQL 8.0 (`utf8mb4_unicode_ci`)
- **Quy ước đặt tên:** Thực thể và thuộc tính bằng tiếng Việt viết liền không dấu.
- **Tổng số bảng:** **18 bảng** (vượt tiêu chí tối thiểu 8 bảng của PF04), nạp sẵn **50 sản phẩm mẫu** và **55 biến thể SKU**.

## Danh sách 18 bảng theo nhóm nghiệp vụ

| STT | Tên bảng | Yêu cầu | Mô tả |
|---|---|---|---|
| 1 | `nguoidung` | YC01 | Tài khoản khách hàng, nhân viên, quản trị viên |
| 2 | `tokendatlaimatkhau` | YC01 | Token xác minh đặt lại mật khẩu có thời hạn |
| 3 | `danhmuc` | YC02, YC06 | Danh mục sản phẩm thời trang |
| 4 | `sanpham` | YC02, YC06 | Thông tin mẫu sản phẩm thời trang (50 mẫu) |
| 5 | `bienthesanpham` | YC02, YC05, YC06 | Biến thể SKU theo màu sắc, kích cỡ, giá bán, tồn kho |
| 6 | `hinhanhsanpham` | YC06 | Danh sách hình ảnh mẫu và ảnh theo biến thể |
| 7 | `giohang` | YC03 | Giỏ hàng gắn với người dùng |
| 8 | `chitietgiohang` | YC03 | Dòng SKU và số lượng trong giỏ |
| 9 | `khuyenmai` | YC06 | Mã giảm giá, ngưỡng tối thiểu, giới hạn lượt, thời hạn |
| 10 | `donhang` | YC03, YC04, YC07 | Đơn hàng đa kênh (Website, Cửa hàng, Facebook, Zalo, Sàn) |
| 11 | `chitietdonhang` | YC03, YC04 | Chi tiết dòng SKU và đơn giá tại thời điểm đặt |
| 12 | `thanhtoan` | YC03 | Giao dịch thanh toán thử nghiệm (Sandbox) |
| 13 | `sanphamyeuthich` | YC09 | Danh sách sản phẩm yêu thích của khách hàng |
| 14 | `thongbaodonhang` | YC10 | Nhật ký thông báo/email theo trạng thái đơn |
| 15 | `lichsutonkho` | YC05 | Lịch sử nhập, trừ, hoàn, điều chỉnh tồn kho |
| 16 | `hoithoaichatbot` | YC08 | Phiên hội thoại Chatbot AI & chuyển tiếp nhân viên |
| 17 | `tinnhanchatbot` | YC08 | Chi tiết tin nhắn khách hàng / AI / nhân viên |
| 18 | `cauhinhhethong` | YC08, PF05 | Cấu hình bật/tắt Chatbot và chính sách cửa hàng |

## Sơ đồ quan hệ cốt lõi (ERD)

```mermaid
erDiagram
    nguoidung ||--o{ tokendatlaimatkhau : co
    nguoidung ||--o| giohang : sohuu
    nguoidung ||--o{ donhang : dat
    nguoidung ||--o{ sanphamyeuthich : luu
    nguoidung ||--o{ hoithoaichatbot : tao
    danhmuc ||--o{ sanpham : chua
    sanpham ||--o{ bienthesanpham : co
    sanpham ||--o{ hinhanhsanpham : co
    sanpham ||--o{ sanphamyeuthich : duocluu
    giohang ||--o{ chitietgiohang : gom
    bienthesanpham ||--o{ chitietgiohang : thuoc
    bienthesanpham ||--o{ chitietdonhang : thuoc
    bienthesanpham ||--o{ lichsutonkho : ghinhan
    khuyenmai ||--o{ donhang : apdung
    donhang ||--o{ chitietdonhang : gom
    donhang ||--o{ thanhtoan : co
    donhang ||--o{ thongbaodonhang : gui
    sanpham o|--o{ hoithoaichatbot : mau_dang_tu_van
    bienthesanpham o|--o{ hoithoaichatbot : sku_dang_tu_van
    hoithoaichatbot ||--o{ tinnhanchatbot : chua
```

## Ngữ cảnh tư vấn và cấu hình

- `hoithoaichatbot` có thể không gắn sản phẩm, gắn một mẫu (`mamau`), **hoặc** gắn một biến thể (`masku`). Hai mã không cùng có giá trị. Với SKU, lấy mẫu qua `bienthesanpham.masanpham`; không lưu bản sao mã mẫu.
- Khóa ngoại chặn xóa hoặc đổi mã mẫu/SKU đang được tham chiếu. Để ngừng bán, đổi trạng thái thay vì xóa lịch sử tư vấn.
- `cauhinhhethong.khoacauhinh` (`VARCHAR(80)`) là khóa chính duy nhất; mỗi cài đặt chỉ có một dòng.

## Cài mới, nâng cấp và khôi phục (MySQL ≥ 8.0.16)

1. **Cài mới:** chỉ chạy `qldacntt_schema_and_seed.sql` trên máy chủ mới, chưa có `QLDACNTT`. Dùng mysql ở chế độ batch, **không dùng `--force`**: nếu CSDL đã tồn tại, `CREATE DATABASE` báo lỗi và quá trình phải dừng.
2. **Nâng cấp:** dừng mọi tác vụ ghi, sao lưu toàn bộ `QLDACNTT` (bao gồm routine, trigger, event). Ví dụ dùng `mysqldump --single-transaction --routines --triggers --events --databases QLDACNTT --result-file=backup.sql` với thông tin kết nối của quản trị viên. Kiểm tra bản sao bằng cách phục hồi trên một máy chủ thử nghiệm độc lập.
3. Trên bản sao, dùng mysql batch chạy `chuan_hoa_csdl_chatbot_sprint7.sql` (không dùng `--force`). Migration dừng nếu mã mồ côi, quá dài, SKU không thuộc mẫu, khóa chính không đúng hoặc có FK đến ID cấu hình cũ. Đối chiếu nguồn và sửa bản ghi lỗi có xác nhận; không tự xóa hoặc đoán mã. Cặp hợp lệ chuyển thành SKU duy nhất và giữ nguyên thời điểm cập nhật. Cài đặt hiện có không bị ghi đè.
4. So sánh số dòng, giá trị cấu hình và lịch sử trước/sau; kiểm tra `SHOW CREATE TABLE` của ba bảng chatbot/cấu hình. Chỉ sau khi bản sao đạt kiểm tra mới lên lịch triển khai migration và backend tương ứng; giữ bản sao lưu và không mở lại ghi trước khi kiểm tra xong.
5. **Nếu lỗi:** DDL MySQL có implicit commit, nên `ROLLBACK` không hoàn tác toàn bộ. Giữ hệ thống ngừng ghi; khôi phục dump vào máy chủ sạch riêng, kiểm tra số dòng/cấu hình/lịch sử rồi chuyển kết nối về bản phục hồi và phiên bản ứng dụng cũ. Không chạy seed để khôi phục.
