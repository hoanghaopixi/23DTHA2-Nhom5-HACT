# Báo cáo Kiểm thử Sprint 3 (HN5-1143 & HN5-1146)

## 1. Kiểm thử liên kết đặt lại mật khẩu (HN5-1143)
- **TC-01:** Gửi `POST /api/auth/quen-mat-khau` với email hợp lệ → Trả mã `RST-XXXXXXXX`, hạn 15 phút.
- **TC-02:** Gửi `POST /api/auth/dat-lai-mat-khau` với token hợp lệ + mật khẩu mới ≥ 6 ký tự → Đổi mật khẩu thành công, đánh dấu `dasudung = true`.
- **TC-03:** Dùng lại cùng token đã sử dụng → Trả `400 Bad Request` (`Liên kết đặt lại mật khẩu này đã được sử dụng.`).
- **TC-04:** Gửi token sai / không tồn tại → Trả `400 Bad Request` (`Mã đặt lại mật khẩu không hợp lệ.`).

## 2. Kiểm thử quyền truy cập theo vai trò (HN5-1146)
- **TC-05:** Không gửi `Authorization` gọi `GET /api/quan-tri/tai-khoan` → Trả `401 Unauthorized`.
- **TC-06:** Tài khoản `KHACH_HANG` (`maian@gmail.com`) gọi `GET /api/quan-tri/tai-khoan` → Trả `403 Forbidden`.
- **TC-07:** Tài khoản `NHAN_VIEN` (`staff@hact.vn`) gọi `GET /api/quan-tri/tai-khoan` → Trả `403 Forbidden`, nhưng đăng nhập thấy đúng 5 mục menu nhân viên.
- **TC-08:** Tài khoản `QUAN_TRI` (`admin@hact.vn` / `ha.admin@hact.vn`) gọi `GET /api/quan-tri/tai-khoan` → Trả `200 OK` đủ danh sách tài khoản.
- **TC-09:** Gọi `POST /api/auth/dang-xuat`, sau đó dùng lại token cũ gọi `GET /api/ho-so` → Trả `401 Unauthorized`.

## 3. Issue Bug phát hiện trong Sprint 3 (Dùng để tạo Bug trên Jira)
- **Tiêu đề Bug gợi ý:** `[BUG] Quản trị viên có thể tự khóa chính tài khoản đang đăng nhập của mình`
- **Liên quan task:** `HN5-1139` / `HN5-1140` / `HN5-1146`
- **Mức độ:** Medium
- **Bước tái hiện:**
  1. Đăng nhập cổng quản trị bằng tài khoản `ha.admin@hact.vn` (`QUAN_TRI`).
  2. Vào menu **Tài khoản** (`/quan-tri/tai-khoan`).
  3. Bấm nút **Khóa** ngay trên dòng tài khoản `ha.admin@hact.vn` đang đăng nhập và xác nhận.
- **Kết quả thực tế:** Hệ thống cho phép chuyển trạng thái tài khoản `ha.admin@hact.vn` sang `BI_KHOA` khiến quản trị viên tự văng khỏi phiên làm việc.
- **Kết quả mong đợi:** API `PATCH /api/quan-tri/tai-khoan/{id}/trang-thai` và giao diện phải chặn tự khóa chính tài khoản đang đăng nhập (`400 Bad Request`).
