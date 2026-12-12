# Kịch bản kiểm thử Sprint 4 — Danh mục, Sản phẩm, Biến thể SKU & Tồn kho

**Dự án:** Website bán hàng đa kênh HACT. (Nhóm 5)  
**Mã Jira liên quan:** `HN5-1109` (Kiểm thử bộ lọc kết hợp), `HN5-1047`–`HN5-1055`, `HN5-1073`–`HN5-1074`, `HN5-1168`–`HN5-1173`.

## 1. Kiểm thử bộ lọc kết hợp (`HN5-1107`, `HN5-1108`, `HN5-1109`)

| Mã TC | Kịch bản kiểm thử | Đầu vào / Thao tác | Kết quả mong đợi | Trạng thái |
| :--- | :--- | :--- | :--- | :---: |
| TC-01 | Lọc theo danh mục đơn | `GET /api/san-pham?danhMuc=ao-so-mi` | Chỉ trả về 13 mẫu áo sơ mi (`SM01`–`SM13`). | PASS |
| TC-02 | Lọc kết hợp danh mục + màu + size | `GET /api/san-pham?danhMuc=ao-so-mi&mau=Trắng&size=M` | Chỉ trả về các mẫu áo sơ mi có biến thể màu Trắng, size M. | PASS |
| TC-03 | Lọc kết hợp khoảng giá | `GET /api/san-pham?giaMin=300000&giaMax=450000` | Chỉ trả về sản phẩm có ít nhất 1 SKU trong khoảng `300.000₫–450.000₫`. | PASS |
| TC-04 | Tìm kiếm từ khóa + lọc size | `GET /api/san-pham?q=poplin&size=L` | Trả về đúng mẫu `SM01 Áo sơ mi poplin` có biến thể size L. | PASS |
| TC-05 | Bộ lọc không có kết quả khớp | `GET /api/san-pham?q=khongtontai&giaMin=9999999` | Trả về mảng rỗng `[]`, giao diện hiển thị trạng thái rỗng và nút Xóa bộ lọc. | PASS |

## 2. Kiểm thử chi tiết SKU, yêu thích & quản trị sản phẩm

| Mã TC | Kịch bản kiểm thử | Đầu vào / Thao tác | Kết quả mong đợi | Trạng thái |
| :--- | :--- | :--- | :--- | :---: |
| TC-06 | Tra cứu chi tiết theo SKU | `GET /api/san-pham/sku/SM01-TR-M` | Trả về `200 OK` gồm `sanPham` và `bienThe` khớp SKU. | PASS |
| TC-07 | Thêm / bỏ sản phẩm yêu thích | `POST /api/yeu-thich/SM01` (có Bearer Token) | Lưu/xóa bản ghi trong bảng `sanphamyeuthich`, đồng bộ trên `/yeu-thich`. | PASS |
| TC-08 | Ràng buộc trùng SKU & giá <= 0 | `POST /api/quan-tri/san-pham` với `giaban = 0` hoặc SKU đã tồn tại | Trả về `400 Bad Request` / `409 Conflict`. | PASS |
| TC-09 | Quy tắc xóa biến thể đã có đơn | `DELETE /api/quan-tri/san-pham/SM01/bien-the/{id}` | Không xóa cứng mà chuyển `trangthai = NGUNG_BAN`, giữ nguyên lịch sử đơn hàng. | PASS |
| TC-10 | Truy vấn cảnh báo & điều chỉnh tồn kho | `GET /api/quan-tri/ton-kho/canh-bao` & `PATCH /api/quan-tri/ton-kho/{id}` | Hiển thị đúng nhãn `Hết hàng` / `Sắp hết`, chặn điều chỉnh xuống số âm và ghi `lichsutonkho`. | PASS |
