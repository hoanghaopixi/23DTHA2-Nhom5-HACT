# Tài liệu RESTful API — Hệ thống Bán hàng Thời trang Đa kênh HACT. (`v0.7.0`)

- **Phiên bản API:** `v0.7.0-sprint7`
- **Base URL cục bộ:** `http://localhost:8081`
- **Swagger UI trực quan:** `http://localhost:8081/swagger-ui.html`
- **OpenAPI 3.0 JSON:** `http://localhost:8081/v3/api-docs`
- **Danh mục API tra cứu nội bộ:** `GET /api/tai-lieu` (dùng cho màn hình `/quan-tri/tai-lieu-api`)

---

## 1. Quy chuẩn Xác thực, Phiên & Bảo mật

| Cơ chế | Header / Cấu hình | Mục đích sử dụng |
| :--- | :--- | :--- |
| **Bearer Token** | `Authorization: Bearer <token>` | Phiên đăng nhập cho `KHACH_HANG`, `NHAN_VIEN`, `QUAN_TRI` (TTL mặc định 1440 phút). |
| **Phiên chat khách** | `X-Chat-Session: <uuid>` | Định danh phiên hội thoại cho khách vãng lai chưa đăng nhập, cô lập theo trình duyệt (chống BOLA). |
| **Mã tra cứu khách** | `X-Ma-Tra-Cuu: <hmac_token>` | Token chữ ký HMAC cấp một lần sau khi khách vãng lai đặt đơn trên website. |
| **Gemini API Key** | Biến môi trường Windows `GEMINI_API_KEY` *(và tùy chọn `GOOGLE_GEMINI_BASE_URL`)* | Đọc động từ biến môi trường Windows cho dịch vụ tư vấn Gemini AI; không lưu cứng khóa trong mã nguồn hay tệp Git. |

---

## 2. Ma trận Phân quyền (RBAC)

| Vai trò | Phạm vi quyền hạn chính |
| :--- | :--- |
| **Khách vãng lai** | Xem danh mục/sản phẩm, tìm kích cỡ, hỏi đáp sản phẩm qua Chatbot, đặt đơn website, xem thanh toán đơn qua `X-Ma-Tra-Cuu`. |
| **KHACH_HANG** | Toàn bộ quyền khách + Giỏ hàng CSDL, Yêu thích, Hồ sơ, Lịch sử đơn mua & tra cứu đơn hàng cá nhân qua Chatbot. |
| **NHAN_VIEN** | Xem/Tìm kiếm đơn hàng đa kênh, Xác nhận/Giao/Hủy đơn, Nhập đơn thủ công/CSV, Tồn kho SKU, Tiếp nhận & Trả lời hội thoại khách, Tra cứu tài liệu API. |
| **QUAN_TRI** | Toàn quyền hệ thống: Quản lý Sản phẩm, Danh mục, Tài khoản, Bật/Tắt & Cấu hình Chatbot AI (`PATCH /api/quan-tri/chatbot/trang-thai`, `PUT /api/quan-tri/cau-hinh`), Tra cứu tài liệu API. |

---

## 3. Tổng hợp Endpoint theo Nghiệp vụ

### 3.1. Hệ thống & Tài liệu API (`HN5-1163`, `HN5-1071`)
| Method | Endpoint | Quyền | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Công khai | Kiểm tra tình trạng Backend & thống kê MySQL `QLDACNTT`. |
| `GET` | `/api/tai-lieu` | `NHAN_VIEN` / `QUAN_TRI` | Danh mục JSON toàn bộ endpoint REST API hiện hữu trên hệ thống. |

### 3.2. Xác thực & Hồ sơ cá nhân
| Method | Endpoint | Quyền | Mô tả |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/dang-ky` | Công khai | Đăng ký tài khoản khách hàng mới (`BCrypt`). |
| `POST` | `/api/auth/dang-nhap` | Công khai | Đăng nhập nhận `token` và vai trò/quyền hạn. |
| `POST` | `/api/auth/dang-xuat` | Đã đăng nhập | Thu hồi phiên hiện tại. |
| `GET` | `/api/auth/kiem-tra-quyen` | Đã đăng nhập | Lấy thông tin người dùng & danh sách quyền hiện hành. |
| `POST` | `/api/auth/quen-mat-khau` | Công khai | Tạo token đặt lại mật khẩu có thời hạn. |
| `POST` | `/api/auth/dat-lai-mat-khau` | Công khai | Đặt lại mật khẩu mới bằng token hợp lệ. |
| `GET` / `PUT` | `/api/ho-so` | Đã đăng nhập | Xem & cập nhật hồ sơ cá nhân. |

### 3.3. Danh mục, Sản phẩm & Yêu thích
| Method | Endpoint | Quyền | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/danh-muc` | Công khai | Lấy danh sách danh mục đang hoạt động. |
| `GET` | `/api/san-pham` | Công khai | Tìm kiếm & lọc kết hợp (`q`, `danhMuc`, `mau`, `size`, `giaMin`, `giaMax`). |
| `GET` | `/api/san-pham/{mamau}` | Công khai | Chi tiết mẫu sản phẩm & các biến thể SKU. |
| `GET` / `POST` | `/api/yeu-thich`, `/api/yeu-thich/{mamau}` | `KHACH_HANG`+ | Xem danh sách & bật/tắt yêu thích. |

### 3.4. Giỏ hàng, Khuyến mãi, Đặt hàng & Thanh toán Sandbox
| Method | Endpoint | Quyền | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` / `POST` | `/api/gio-hang` | Đã đăng nhập | Xem giỏ hàng & thêm SKU vào giỏ (gộp trùng, kiểm tra tồn). |
| `PATCH` | `/api/gio-hang/{idOrSku}` | Đã đăng nhập | Cập nhật số lượng SKU trong giỏ hàng. |
| `DELETE` | `/api/gio-hang/{idOrSku}` / `/api/gio-hang` | Đã đăng nhập | Xóa 1 dòng SKU hoặc làm trống giỏ hàng. |
| `GET` / `POST` | `/api/khuyen-mai`, `/api/khuyen-mai/ap-dung` | Công khai | Xem ưu đãi & kiểm tra điều kiện áp mã giảm giá. |
| `POST` | `/api/don-hang` | Công khai / KH | Tạo đơn hàng nguồn `WEBSITE` từ giỏ hàng/payload. |
| `POST` | `/api/thanh-toan/sandbox` | Chủ đơn / NV / QT | Ghi nhận thanh toán thử nghiệm (`THANH_CONG` / `THAT_BAI` / `COD`), idempotent. |
| `GET` | `/api/thanh-toan/{madon}` | Chủ đơn / NV / QT | Tra cứu mã giao dịch & lịch sử thanh toán của đơn. |
| `GET` | `/api/don-hang/lich-su` | Đã đăng nhập | Lịch sử đơn mua của tài khoản đang đăng nhập. |
| `GET` | `/api/don-hang/{madon}/thong-bao` | Chủ đơn / NV / QT | Nhật ký thông báo/email trạng thái đơn hàng. |

### 3.5. Quản trị Đơn hàng đa kênh, Sản phẩm, Tồn kho & Tài khoản
| Method | Endpoint | Quyền | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/quan-tri/don-hang` | `NHAN_VIEN`, `QUAN_TRI` | Tìm kiếm đơn đa kênh (`q`, `nguonBan`, `trangThai`, `thanhToan`, `tuNgay`, `denNgay`). |
| `GET` | `/api/quan-tri/don-hang/website-cho-xu-ly` | `NHAN_VIEN`, `QUAN_TRI` | Danh sách đơn Web chờ xác nhận kèm đối chiếu đủ/thiếu tồn kho. |
| `POST` | `/api/quan-tri/don-hang` | `NHAN_VIEN`, `QUAN_TRI` | Tạo đơn hàng thủ công đa kênh (`TAI_CUA_HANG`, `FACEBOOK`, `ZALO`, `SHOPEE`, `TIKTOK`). |
| `POST` | `/api/quan-tri/don-hang/nhap-csv` | `NHAN_VIEN`, `QUAN_TRI` | Nhập đơn hàng hàng loạt từ tệp CSV (Partial Import, chống trùng `(nguonban, madonngoai)`). |
| `PATCH` | `/api/quan-tri/don-hang/{madon}/trang-thai` | `NHAN_VIEN`, `QUAN_TRI` | Chuyển trạng thái theo máy trạng thái, trừ/hoàn tồn nguyên tử & gửi email. |
| `GET` / `PATCH` | `/api/quan-tri/ton-kho`, `/api/quan-tri/ton-kho/{mabienthe}` | `NHAN_VIEN`, `QUAN_TRI` | Xem tồn kho theo SKU & điều chỉnh tăng/giảm có ghi nhật ký. |
| `POST` / `PUT` / `DELETE` | `/api/quan-tri/danh-muc/**`, `/api/quan-tri/san-pham/**` | `QUAN_TRI` | Quản lý danh mục & sản phẩm/biến thể SKU. |
| `GET` / `POST` / `PATCH` | `/api/quan-tri/tai-khoan/**` | `QUAN_TRI` | Quản lý tài khoản, khóa/mở khóa và phân quyền vai trò. |

### 3.6. Trợ lý AI Gemini & Quản lý Hội thoại (`Sprint 7`)
| Method | Endpoint | Quyền | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/chatbot/trang-thai` | Công khai | Kiểm tra trạng thái bật/tạm dừng, lời chào & chính sách chatbot. |
| `POST` | `/api/chatbot/hoi` | Công khai (`X-Chat-Session` / `Bearer`) | Gửi câu hỏi tới Gemini AI (`Function Calling`: tra cứu sản phẩm/giá/tồn kho, hỏi bổ sung số đo & chọn size S/M/L, tra cứu đơn hàng có kiểm tra quyền). |
| `GET` | `/api/chatbot/hoi-thoai/{id}` | Chủ hội thoại / NV / QT | Lấy lại lịch sử tin nhắn hội thoại hiện tại (hiển thị phản hồi nhân viên). |
| `GET` | `/api/chatbot/san-pham/{maMauOrSku}` | Công khai | Tra cứu nhanh giá bán & tồn kho SKU thực tế từ MySQL. |
| `GET` / `POST` | `/api/chatbot/tra-cuu-don` | Chủ đơn / NV / QT | Tra cứu đơn hàng qua Chatbot có xác thực tài khoản hoặc số điện thoại. |
| `POST` | `/api/chatbot/chuyen-nhan-vien` | Công khai (`X-Chat-Session` / `Bearer`) | Chuyển hội thoại hiện tại sang hàng chờ nhân viên CSKH (`CHO_NHAN_VIEN`). |
| `GET` | `/api/quan-tri/hoi-thoai` | `NHAN_VIEN`, `QUAN_TRI` | Xem hàng chờ hội thoại kèm ngữ cảnh sản phẩm, đơn liên quan & lịch sử chat. |
| `POST` | `/api/quan-tri/hoi-thoai/{id}/tiep-nhan` | `NHAN_VIEN`, `QUAN_TRI` | Nhân viên tiếp nhận hội thoại đang chờ (`NHAN_VIEN_DANG_XU_LY`). |
| `POST` | `/api/quan-tri/hoi-thoai/{id}/tra-loi` | `NHAN_VIEN`, `QUAN_TRI` | Nhân viên gửi phản hồi trực tiếp cho khách hàng. |
| `PATCH` | `/api/quan-tri/hoi-thoai/{id}/trang-thai` | `NHAN_VIEN`, `QUAN_TRI` | Hoàn tất đóng hội thoại (`DA_DONG`) hoặc trả lại hàng chờ (`CHO_NHAN_VIEN`). |
| `PATCH` | `/api/quan-tri/chatbot/trang-thai` | `QUAN_TRI` | Bật/tạm dừng Chatbot AI theo thời gian thực (`{ "dangBat": true|false }`). |
| `GET` / `PUT` | `/api/quan-tri/cau-hinh` | `QUAN_TRI` | Đọc và cập nhật lời chào, thông báo tạm dừng, chính sách & thống kê hội thoại. |

---

## 4. Quy chuẩn Mã trạng thái HTTP
- `200 OK` / `201 Created`: Thành công.
- `400 Bad Request`: Dữ liệu đầu vào không hợp lệ, câu hỏi > 500 ký tự, thiếu hàng hoặc chuyển trạng thái sai quy tắc.
- `401 Unauthorized`: Thiếu hoặc hết hạn Bearer token / thiếu xác nhận sở hữu hội thoại.
- `403 Forbidden`: Đã đăng nhập nhưng không đủ vai trò (`QUAN_TRI` / `NHAN_VIEN`) hoặc cố truy cập đơn/hội thoại của người khác.
- `404 Not Found`: Không tìm thấy đơn hàng, sản phẩm, SKU hoặc hội thoại.
- `409 Conflict`: Trùng lặp ràng buộc hoặc tranh chấp khóa đồng thời.
- `503 Service Unavailable`: Chatbot AI đang tạm dừng bởi Quản trị viên (`CHATBOT_BAT = false`).
