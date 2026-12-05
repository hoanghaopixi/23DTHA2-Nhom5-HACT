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
    hoithoaichatbot ||--o{ tinnhanchatbot : chua
```
