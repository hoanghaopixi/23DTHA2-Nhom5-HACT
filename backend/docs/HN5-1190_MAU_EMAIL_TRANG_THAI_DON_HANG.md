# Đặc tả & Mẫu Email Thông Báo Trạng Thái Đơn Hàng (`HN5-1190`)

- **Dự án:** Website bán hàng thời trang đa kênh tích hợp Chatbot AI — **HACT.** (Nhóm 5)
- **Sprint:** Sprint 5 — Order Tracking (`YC10`)
- **Mã Jira liên quan:** `HN5-1190` (Thiết kế mẫu email trạng thái đơn)
- **Bảng CSDL liên quan:** `donhang`, `chitietdonhang`, `nguoidung`, `thongbaodonhang`
- **Nhận diện thương hiệu:** Bảng màu chuẩn HACT (`#b51232` đỏ thương hiệu, `#f8f5f3` nền ấm, `#211c1e` chữ chính, `#62575b` chữ phụ, `#e6dde0` viền)

---

## 1. Bảng ánh xạ trạng thái đơn hàng & sự kiện gửi email

| STT | Enum CSDL (`donhang.trangthaidon`) | Nhãn `{{trang_thai}}` | Sự kiện kích hoạt (Trigger) | Tiêu đề email mẫu (`thongbaodonhang.tieude`) | Màu huy hiệu (Badge) |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `CHO_XAC_NHAN` | **Chờ xác nhận** | Khách đặt hàng thành công trên Website hoặc nhân viên tạo/nhập đơn mới ở trạng thái chờ xác nhận | `[HACT] Đã tiếp nhận đơn hàng {{ma_don_hang}}` | Nền `#fff8e1`, chữ `#8d6e00` |
| 2 | `DA_XAC_NHAN` | **Đã xác nhận** | Nhân viên/Quản trị xác nhận đơn và chuyển sang bước đóng gói | `[HACT] Đơn hàng {{ma_don_hang}} đã được xác nhận` | Nền `#f3f0ff`, chữ `#5b21b6` |
| 3 | `DANG_GIAO` | **Đang giao hàng** | Nhân viên bàn giao kiện hàng cho đơn vị vận chuyển | `[HACT] Đơn hàng {{ma_don_hang}} đang trên đường giao đến bạn` | Nền `#eef4ff`, chữ `#1d4ed8` |
| 4 | `GIAO_THANH_CONG` | **Giao thành công** | Đơn hàng được giao thành công tới khách hàng | `[HACT] Giao thành công đơn hàng {{ma_don_hang}} — Cảm ơn bạn!` | Nền `#eef6ef`, chữ `#1b5e20` |
| 5 | `DA_HUY` | **Đã hủy** | Khách hàng hoặc nhân viên/quản trị thực hiện hủy đơn hàng | `[HACT] Thông báo hủy đơn hàng {{ma_don_hang}}` | Nền `#fff0f3`, chữ `#b51232` |

---

## 2. Danh mục biến thay thế (Template Placeholders)

### 2.1. Biến bắt buộc (Core Variables)

| Biến | Nguồn dữ liệu CSDL | Định dạng hiển thị | Ví dụ |
| :--- | :--- | :--- | :--- |
| `{{ten_khach_hang}}` | `donhang.tenkhachhang` | Chuỗi thuần (HTML-escaped) | `Mai An` |
| `{{ma_don_hang}}` | `donhang.madon` | Chuỗi in hoa | `HACT-1024` |
| `{{trang_thai}}` | Ánh xạ từ `donhang.trangthaidon` | Nhãn tiếng Việt theo mục 1 | `Chờ xác nhận` |
| `{{tong_tien}}` | `donhang.tongtien` | Dấu chấm phân cách hàng nghìn + `₫` | `748.000 ₫` |

### 2.2. Biến bổ sung (Optional Context Variables)

| Biến | Nguồn dữ liệu CSDL | Ví dụ |
| :--- | :--- | :--- |
| `{{ngay_dat}}` | `donhang.ngaydat` (`HH:mm · dd/MM/yyyy`) | `14:35 · 18/12/2026` |
| `{{thoi_gian_cap_nhat}}` | `donhang.ngaycapnhat` (`HH:mm · dd/MM/yyyy`) | `15:10 · 18/12/2026` |
| `{{so_dien_thoai}}` | `donhang.sodienthoai` | `0901234567` |
| `{{dia_chi_giao_hang}}` | `donhang.diachigiaohang` | `24 Nguyễn Huệ, phường Sài Gòn, TP.HCM` |
| `{{trang_thai_thanh_toan}}` | Ánh xạ `donhang.trangthaithanhtoan` | `Đã thanh toán` / `Chưa thanh toán` |
| `{{danh_sach_san_pham}}` | Tổng hợp từ `chitietdonhang` | `Áo sơ mi poplin (Trắng / M) × 2` |
| `{{ly_do_huy}}` | `donhang.ghichu` (mặc định: `Theo yêu cầu xử lý đơn hàng`) | `Khách thay đổi màu sắc sản phẩm` |
| `{{link_theo_doi_don}}` | URL trang chi tiết đơn hàng frontend | `http://localhost:5173/don-hang/HACT-1024` |

---

## 3. Mẫu Email cho 5 trạng thái đơn hàng

> **Hướng dẫn tích hợp Backend:**
> - **Bản rút gọn (Text/Markdown):** Lưu trực tiếp vào cột `thongbaodonhang.noidung` hoặc gửi làm fallback `text/plain`.
> - **Bản HTML:** Dùng trực tiếp cho SMTP / Spring Mail (`MimeMessageHelper` với `html = true`), toàn bộ CSS viết inline để tương thích Gmail, Outlook, Apple Mail.
> - **Lưu nhật ký:** Mỗi lần chuyển trạng thái hợp lệ (và đơn có email nhận từ `nguoidung.email`), tạo 1 bản ghi trong bảng `thongbaodonhang`. Nếu gửi SMTP lỗi (hoặc đang chạy chế độ log thử nghiệm), vẫn lưu bản ghi với `dagui = FALSE` (hoặc `TRUE` khi giả lập thành công ở môi trường dev).

---

### 3.1. Trạng thái 1: Chờ xác nhận (`CHO_XAC_NHAN`)

- **Tiêu đề (`tieude`):** `[HACT] Đã tiếp nhận đơn hàng {{ma_don_hang}}`
- **Nội dung tóm tắt (Markdown / Plain-text):**
  > Xin chào **{{ten_khach_hang}}**, cảm ơn bạn đã đặt hàng tại **HACT.**! Đơn hàng **{{ma_don_hang}}** (tổng giá trị **{{tong_tien}}**) đang ở trạng thái **{{trang_thai}}**. Chúng tôi sẽ xác nhận và thông báo đến bạn trong thời gian sớm nhất.

- **Mẫu HTML:**
```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>[HACT] Đã tiếp nhận đơn hàng {{ma_don_hang}}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8f5f3;font-family:'Be Vietnam Pro',Arial,Helvetica,sans-serif;color:#211c1e;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8f5f3;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e6dde0;border-radius:12px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background-color:#211c1e;padding:24px 32px;text-align:left;">
              <span style="font-size:22px;font-weight:800;letter-spacing:1.5px;color:#ffffff;">HACT<span style="color:#b51232;">.</span></span>
              <span style="float:right;font-size:12px;color:#e6dde0;line-height:26px;">Thời trang tối giản đa kênh</span>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:32px;">
              <span style="display:inline-block;padding:6px 14px;border-radius:9999px;background-color:#fff8e1;color:#8d6e00;font-size:12px;font-weight:700;">
                Trạng thái: {{trang_thai}}
              </span>
              <h1 style="margin:16px 0 8px;font-size:22px;line-height:1.35;color:#211c1e;">
                Cảm ơn bạn đã đặt hàng tại HACT.!
              </h1>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#62575b;">
                Xin chào <strong style="color:#211c1e;">{{ten_khach_hang}}</strong>, chúng tôi đã tiếp nhận đơn hàng
                <strong style="color:#211c1e;">{{ma_don_hang}}</strong> của bạn. Đội ngũ HACT. đang kiểm tra tồn kho và sẽ xác nhận đơn hàng trong thời gian sớm nhất.
              </p>

              <!-- Order Summary Card -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8f5f3;border:1px solid #e6dde0;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Mã đơn hàng</td>
                  <td align="right" style="font-size:13px;font-weight:700;color:#211c1e;padding:6px 0;">{{ma_don_hang}}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Thời gian đặt</td>
                  <td align="right" style="font-size:13px;color:#211c1e;padding:6px 0;">{{ngay_dat}}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Sản phẩm</td>
                  <td align="right" style="font-size:13px;color:#211c1e;padding:6px 0;">{{danh_sach_san_pham}}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Địa chỉ giao hàng</td>
                  <td align="right" style="font-size:13px;color:#211c1e;padding:6px 0;">{{dia_chi_giao_hang}}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Thanh toán</td>
                  <td align="right" style="font-size:13px;color:#211c1e;padding:6px 0;">{{trang_thai_thanh_toan}}</td>
                </tr>
                <tr>
                  <td style="border-top:1px solid #e6dde0;padding-top:12px;font-size:14px;font-weight:700;color:#211c1e;">Tổng tiền</td>
                  <td align="right" style="border-top:1px solid #e6dde0;padding-top:12px;font-size:16px;font-weight:800;color:#b51232;">{{tong_tien}}</td>
                </tr>
              </table>

              <div style="text-align:center;margin:24px 0 8px;">
                <a href="{{link_theo_doi_don}}" style="display:inline-block;background-color:#b51232;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:12px 28px;border-radius:8px;">
                  Theo dõi đơn hàng
                </a>
              </div>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#f8f5f3;border-top:1px solid #e6dde0;padding:18px 32px;font-size:12px;line-height:1.6;color:#62575b;text-align:center;">
              HACT. — Cửa hàng Quận 1, TP.HCM · Hotline: 0989 491 137<br />
              Email này được gửi tự động từ hệ thống quản lý đơn hàng HACT.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

### 3.2. Trạng thái 2: Đã xác nhận (`DA_XAC_NHAN`)

- **Tiêu đề (`tieude`):** `[HACT] Đơn hàng {{ma_don_hang}} đã được xác nhận`
- **Nội dung tóm tắt (Markdown / Plain-text):**
  > Xin chào **{{ten_khach_hang}}**, đơn hàng **{{ma_don_hang}}** trị giá **{{tong_tien}}** đã chuyển sang trạng thái **{{trang_thai}}**. Bộ phận kho HACT. đang tiến hành kiểm tra chất lượng và đóng gói sản phẩm cho bạn.

- **Mẫu HTML:**
```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>[HACT] Đơn hàng {{ma_don_hang}} đã được xác nhận</title>
</head>
<body style="margin:0;padding:0;background-color:#f8f5f3;font-family:'Be Vietnam Pro',Arial,Helvetica,sans-serif;color:#211c1e;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8f5f3;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e6dde0;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background-color:#211c1e;padding:24px 32px;">
              <span style="font-size:22px;font-weight:800;letter-spacing:1.5px;color:#ffffff;">HACT<span style="color:#b51232;">.</span></span>
              <span style="float:right;font-size:12px;color:#e6dde0;line-height:26px;">Cập nhật đơn hàng</span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <span style="display:inline-block;padding:6px 14px;border-radius:9999px;background-color:#f3f0ff;color:#5b21b6;font-size:12px;font-weight:700;">
                Trạng thái: {{trang_thai}}
              </span>
              <h1 style="margin:16px 0 8px;font-size:22px;line-height:1.35;color:#211c1e;">
                Đơn hàng của bạn đã được xác nhận!
              </h1>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#62575b;">
                Xin chào <strong style="color:#211c1e;">{{ten_khach_hang}}</strong>, đơn hàng
                <strong style="color:#211c1e;">{{ma_don_hang}}</strong> đã được nhân viên HACT. xác nhận vào lúc {{thoi_gian_cap_nhat}}.
                Sản phẩm đang được kiểm tra kỹ lưỡng và đóng gói để bàn giao cho đơn vị vận chuyển.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8f5f3;border:1px solid #e6dde0;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Mã đơn hàng</td>
                  <td align="right" style="font-size:13px;font-weight:700;color:#211c1e;padding:6px 0;">{{ma_don_hang}}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Trạng thái hiện tại</td>
                  <td align="right" style="font-size:13px;font-weight:700;color:#5b21b6;padding:6px 0;">{{trang_thai}}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Sản phẩm</td>
                  <td align="right" style="font-size:13px;color:#211c1e;padding:6px 0;">{{danh_sach_san_pham}}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Địa chỉ nhận hàng</td>
                  <td align="right" style="font-size:13px;color:#211c1e;padding:6px 0;">{{dia_chi_giao_hang}}</td>
                </tr>
                <tr>
                  <td style="border-top:1px solid #e6dde0;padding-top:12px;font-size:14px;font-weight:700;color:#211c1e;">Tổng tiền</td>
                  <td align="right" style="border-top:1px solid #e6dde0;padding-top:12px;font-size:16px;font-weight:800;color:#b51232;">{{tong_tien}}</td>
                </tr>
              </table>

              <div style="text-align:center;margin:24px 0 8px;">
                <a href="{{link_theo_doi_don}}" style="display:inline-block;background-color:#b51232;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:12px 28px;border-radius:8px;">
                  Xem chi tiết đơn hàng
                </a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8f5f3;border-top:1px solid #e6dde0;padding:18px 32px;font-size:12px;line-height:1.6;color:#62575b;text-align:center;">
              Dự kiến giao hàng toàn quốc từ 2–4 ngày làm việc.<br />
              HACT. — Cửa hàng Quận 1, TP.HCM · Hotline: 0989 491 137
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

### 3.3. Trạng thái 3: Đang giao hàng (`DANG_GIAO`)

- **Tiêu đề (`tieude`):** `[HACT] Đơn hàng {{ma_don_hang}} đang trên đường giao đến bạn`
- **Nội dung tóm tắt (Markdown / Plain-text):**
  > Xin chào **{{ten_khach_hang}}**, đơn hàng **{{ma_don_hang}}** (tổng giá trị **{{tong_tien}}**) hiện đang ở trạng thái **{{trang_thai}}**. Vui lòng chú ý điện thoại ({{so_dien_thoai}}) để nhận kiện hàng thuận tiện nhất.

- **Mẫu HTML:**
```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>[HACT] Đơn hàng {{ma_don_hang}} đang giao hàng</title>
</head>
<body style="margin:0;padding:0;background-color:#f8f5f3;font-family:'Be Vietnam Pro',Arial,Helvetica,sans-serif;color:#211c1e;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8f5f3;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e6dde0;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background-color:#211c1e;padding:24px 32px;">
              <span style="font-size:22px;font-weight:800;letter-spacing:1.5px;color:#ffffff;">HACT<span style="color:#b51232;">.</span></span>
              <span style="float:right;font-size:12px;color:#e6dde0;line-height:26px;">Thông báo vận chuyển</span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <span style="display:inline-block;padding:6px 14px;border-radius:9999px;background-color:#eef4ff;color:#1d4ed8;font-size:12px;font-weight:700;">
                Trạng thái: {{trang_thai}}
              </span>
              <h1 style="margin:16px 0 8px;font-size:22px;line-height:1.35;color:#211c1e;">
                Kiện hàng của bạn đang trên đường giao!
              </h1>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#62575b;">
                Xin chào <strong style="color:#211c1e;">{{ten_khach_hang}}</strong>, đơn hàng
                <strong style="color:#211c1e;">{{ma_don_hang}}</strong> đã được bàn giao cho đơn vị vận chuyển.
                Bạn vui lòng giữ liên lạc qua số <strong style="color:#211c1e;">{{so_dien_thoai}}</strong> để nhân viên giao hàng liên hệ khi tới nơi.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8f5f3;border:1px solid #e6dde0;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Mã đơn hàng</td>
                  <td align="right" style="font-size:13px;font-weight:700;color:#211c1e;padding:6px 0;">{{ma_don_hang}}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Trạng thái</td>
                  <td align="right" style="font-size:13px;font-weight:700;color:#1d4ed8;padding:6px 0;">{{trang_thai}}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Địa chỉ giao hàng</td>
                  <td align="right" style="font-size:13px;color:#211c1e;padding:6px 0;">{{dia_chi_giao_hang}}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Tình trạng thanh toán</td>
                  <td align="right" style="font-size:13px;color:#211c1e;padding:6px 0;">{{trang_thai_thanh_toan}}</td>
                </tr>
                <tr>
                  <td style="border-top:1px solid #e6dde0;padding-top:12px;font-size:14px;font-weight:700;color:#211c1e;">Tổng giá trị đơn</td>
                  <td align="right" style="border-top:1px solid #e6dde0;padding-top:12px;font-size:16px;font-weight:800;color:#b51232;">{{tong_tien}}</td>
                </tr>
              </table>

              <div style="text-align:center;margin:24px 0 8px;">
                <a href="{{link_theo_doi_don}}" style="display:inline-block;background-color:#b51232;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:12px 28px;border-radius:8px;">
                  Kiểm tra hành trình đơn hàng
                </a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8f5f3;border-top:1px solid #e6dde0;padding:18px 32px;font-size:12px;line-height:1.6;color:#62575b;text-align:center;">
              Lưu ý: Bạn được kiểm tra ngoại quan kiện hàng trước khi ký nhận.<br />
              HACT. — Cửa hàng Quận 1, TP.HCM · Hotline: 0989 491 137
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

### 3.4. Trạng thái 4: Giao thành công (`GIAO_THANH_CONG`)

- **Tiêu đề (`tieude`):** `[HACT] Giao thành công đơn hàng {{ma_don_hang}} — Cảm ơn bạn!`
- **Nội dung tóm tắt (Markdown / Plain-text):**
  > Xin chào **{{ten_khach_hang}}**, đơn hàng **{{ma_don_hang}}** (tổng giá trị **{{tong_tien}}**) đã cập nhật trạng thái **{{trang_thai}}**. Cảm ơn bạn đã tin chọn **HACT.**! Hỗ trợ đổi size/đổi trả miễn phí trong vòng 7 ngày với sản phẩm còn nguyên tem mác.

- **Mẫu HTML:**
```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>[HACT] Giao thành công đơn hàng {{ma_don_hang}}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8f5f3;font-family:'Be Vietnam Pro',Arial,Helvetica,sans-serif;color:#211c1e;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8f5f3;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e6dde0;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background-color:#211c1e;padding:24px 32px;">
              <span style="font-size:22px;font-weight:800;letter-spacing:1.5px;color:#ffffff;">HACT<span style="color:#b51232;">.</span></span>
              <span style="float:right;font-size:12px;color:#e6dde0;line-height:26px;">Hoàn tất đơn hàng</span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <span style="display:inline-block;padding:6px 14px;border-radius:9999px;background-color:#eef6ef;color:#1b5e20;font-size:12px;font-weight:700;">
                Trạng thái: {{trang_thai}}
              </span>
              <h1 style="margin:16px 0 8px;font-size:22px;line-height:1.35;color:#211c1e;">
                Đơn hàng đã giao thành công!
              </h1>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#62575b;">
                Xin chào <strong style="color:#211c1e;">{{ten_khach_hang}}</strong>, đơn hàng
                <strong style="color:#211c1e;">{{ma_don_hang}}</strong> đã được giao hoàn tất.
                HACT. hy vọng bạn hài lòng với chất liệu và phom dáng của sản phẩm.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8f5f3;border:1px solid #e6dde0;border-radius:8px;padding:16px 20px;margin-bottom:20px;">
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Mã đơn hàng</td>
                  <td align="right" style="font-size:13px;font-weight:700;color:#211c1e;padding:6px 0;">{{ma_don_hang}}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Trạng thái</td>
                  <td align="right" style="font-size:13px;font-weight:700;color:#1b5e20;padding:6px 0;">{{trang_thai}}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Sản phẩm đã nhận</td>
                  <td align="right" style="font-size:13px;color:#211c1e;padding:6px 0;">{{danh_sach_san_pham}}</td>
                </tr>
                <tr>
                  <td style="border-top:1px solid #e6dde0;padding-top:12px;font-size:14px;font-weight:700;color:#211c1e;">Tổng tiền đã thanh toán</td>
                  <td align="right" style="border-top:1px solid #e6dde0;padding-top:12px;font-size:16px;font-weight:800;color:#b51232;">{{tong_tien}}</td>
                </tr>
              </table>

              <!-- Policy box aligned with cauhinhhethong.CHINH_SACH_DOI_TRA -->
              <div style="background-color:#fff0f3;border-left:4px solid #b51232;padding:12px 16px;border-radius:6px;font-size:13px;line-height:1.6;color:#211c1e;margin-bottom:24px;">
                <strong>Chính sách đổi trả HACT.:</strong> Miễn phí đổi trả trong vòng <strong>7 ngày</strong> đối với sản phẩm còn nguyên tem mác, chưa qua sử dụng. Nếu cần tư vấn đổi size, hãy nhắn ngay cho Chatbot AI hoặc nhân viên CSKH trên website.
              </div>

              <div style="text-align:center;margin:20px 0 8px;">
                <a href="{{link_theo_doi_don}}" style="display:inline-block;background-color:#b51232;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:12px 28px;border-radius:8px;">
                  Xem lại đơn hàng
                </a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8f5f3;border-top:1px solid #e6dde0;padding:18px 32px;font-size:12px;line-height:1.6;color:#62575b;text-align:center;">
              Cảm ơn bạn đã đồng hành cùng HACT.!<br />
              Cửa hàng Quận 1, TP.HCM · Hotline: 0989 491 137
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

### 3.5. Trạng thái 5: Đã hủy (`DA_HUY`)

- **Tiêu đề (`tieude`):** `[HACT] Thông báo hủy đơn hàng {{ma_don_hang}}`
- **Nội dung tóm tắt (Markdown / Plain-text):**
  > Xin chào **{{ten_khach_hang}}**, đơn hàng **{{ma_don_hang}}** (tổng giá trị **{{tong_tien}}**) đã chuyển sang trạng thái **{{trang_thai}}** (Lý do: {{ly_do_huy}}). Nếu đơn hàng đã thanh toán trước, bộ phận CSKH HACT. sẽ liên hệ hỗ trợ hoàn tiền trong 1–3 ngày làm việc.

- **Mẫu HTML:**
```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>[HACT] Thông báo hủy đơn hàng {{ma_don_hang}}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8f5f3;font-family:'Be Vietnam Pro',Arial,Helvetica,sans-serif;color:#211c1e;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8f5f3;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e6dde0;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background-color:#211c1e;padding:24px 32px;">
              <span style="font-size:22px;font-weight:800;letter-spacing:1.5px;color:#ffffff;">HACT<span style="color:#b51232;">.</span></span>
              <span style="float:right;font-size:12px;color:#e6dde0;line-height:26px;">Thông báo đơn hàng</span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <span style="display:inline-block;padding:6px 14px;border-radius:9999px;background-color:#fff0f3;color:#b51232;font-size:12px;font-weight:700;">
                Trạng thái: {{trang_thai}}
              </span>
              <h1 style="margin:16px 0 8px;font-size:22px;line-height:1.35;color:#211c1e;">
                Đơn hàng {{ma_don_hang}} đã được hủy
              </h1>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#62575b;">
                Xin chào <strong style="color:#211c1e;">{{ten_khach_hang}}</strong>, chúng tôi xác nhận đơn hàng
                <strong style="color:#211c1e;">{{ma_don_hang}}</strong> của bạn đã được cập nhật sang trạng thái
                <strong style="color:#b51232;">{{trang_thai}}</strong> vào lúc {{thoi_gian_cap_nhat}}.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8f5f3;border:1px solid #e6dde0;border-radius:8px;padding:16px 20px;margin-bottom:20px;">
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Mã đơn hàng</td>
                  <td align="right" style="font-size:13px;font-weight:700;color:#211c1e;padding:6px 0;">{{ma_don_hang}}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Trạng thái</td>
                  <td align="right" style="font-size:13px;font-weight:700;color:#b51232;padding:6px 0;">{{trang_thai}}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Lý do hủy</td>
                  <td align="right" style="font-size:13px;color:#211c1e;padding:6px 0;">{{ly_do_huy}}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#62575b;padding:6px 0;">Tình trạng thanh toán</td>
                  <td align="right" style="font-size:13px;color:#211c1e;padding:6px 0;">{{trang_thai_thanh_toan}}</td>
                </tr>
                <tr>
                  <td style="border-top:1px solid #e6dde0;padding-top:12px;font-size:14px;font-weight:700;color:#211c1e;">Tổng giá trị đơn</td>
                  <td align="right" style="border-top:1px solid #e6dde0;padding-top:12px;font-size:16px;font-weight:800;color:#211c1e;">{{tong_tien}}</td>
                </tr>
              </table>

              <p style="margin:0 0 24px;font-size:13px;line-height:1.65;color:#62575b;">
                Nếu bạn đã hoàn tất thanh toán trước cho đơn hàng này, bộ phận CSKH HACT. sẽ liên hệ xác nhận và hoàn tiền trong vòng <strong>1–3 ngày làm việc</strong>. Nếu có nhầm lẫn hoặc cần đặt lại sản phẩm khác, bạn có thể liên hệ hotline <strong>0989 491 137</strong>.
              </p>

              <div style="text-align:center;margin:20px 0 8px;">
                <a href="{{link_theo_doi_don}}" style="display:inline-block;background-color:#211c1e;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:12px 28px;border-radius:8px;">
                  Xem chi tiết đơn hàng
                </a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8f5f3;border-top:1px solid #e6dde0;padding:18px 32px;font-size:12px;line-height:1.6;color:#62575b;text-align:center;">
              HACT. rất mong được phục vụ bạn trong những lần mua sắm tiếp theo.<br />
              Cửa hàng Quận 1, TP.HCM · Hotline: 0989 491 137
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

## 4. Quy tắc nghiệp vụ gửi & ghi nhật ký (`thongbaodonhang`)

1. **Chống gửi trùng:** Chỉ phát sinh thông báo khi `trangthaidon` thực sự thay đổi so với trạng thái trước đó (VD: `CHO_XAC_NHAN` → `DA_XAC_NHAN`). Không gửi lại nếu gọi API cập nhật cùng trạng thái hiện tại.
2. **Đơn đa kênh không có email khách (`manguoidung IS NULL`):**
   - Với các đơn nhập từ `FACEBOOK`, `ZALO`, `SHOPEE`, `TIKTOK`, `TAI_CUA_HANG` không gắn tài khoản `nguoidung`, hệ thống bỏ qua bước gửi SMTP (không báo lỗi cập nhật trạng thái đơn).
3. **Bảo toàn giao dịch chính:** Việc gửi email nên thực hiện bất đồng bộ hoặc bọc trong `try/catch` để lỗi SMTP không làm rollback thao tác cập nhật `donhang.trangthaidon`. Kết quả gửi thực tế được phản ánh qua cột `thongbaodonhang.dagui` (`TRUE`/`FALSE`).
4. **Bảo mật nội dung:** Mọi biến người dùng nhập (`{{ten_khach_hang}}`, `{{dia_chi_giao_hang}}`, `{{ly_do_huy}}`) phải được HTML-escape trước khi render vào mẫu HTML để tránh chèn mã HTML/XSS.
