# Ma trận phân quyền hệ thống HACT (HN5-1144)

| Nhóm chức năng / Endpoint | Khách hàng (`KHACH_HANG`) | Nhân viên (`NHAN_VIEN`) | Quản trị viên (`QUAN_TRI`) |
|---|---|---|---|
| Xem danh mục, tìm kiếm, chi tiết sản phẩm (`/api/san-pham`, `/api/danh-muc`) | Xem | Xem | Xem |
| Đăng ký, đăng nhập, đăng xuất, quên mật khẩu (`/api/auth/*`) | Tạo / Thực hiện | Thực hiện | Thực hiện |
| Xem và sửa hồ sơ cá nhân (`/api/ho-so`) | Xem / Sửa (chính mình) | Xem / Sửa (chính mình) | Xem / Sửa (chính mình) |
| Giỏ hàng, đặt hàng, lịch sử đơn cá nhân | Xem / Tạo / Sửa | — | — |
| Quản lý đơn hàng đa kênh (`/quan-tri/don-hang`) | Không (403) | Xem / Tạo / Sửa | Xem / Tạo / Sửa |
| Quản lý tồn kho, khách hàng, hội thoại | Không (403) | Xem / Sửa | Xem / Sửa |
| Quản lý sản phẩm, danh mục, khuyến mãi | Không (403) | Không (403) | Xem / Tạo / Sửa / Xóa |
| Tổng quan doanh thu & báo cáo | Không (403) | Không (403) | Xem |
| Quản lý tài khoản, khóa/mở khóa, phân quyền (`/api/quan-tri/tai-khoan`) | Không (403) | Không (403) | Xem / Tạo / Sửa / Khóa |
| Bật/tắt cấu hình Chatbot AI | Không (403) | Không (403) | Xem / Sửa |
