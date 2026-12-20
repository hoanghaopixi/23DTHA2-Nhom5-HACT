# Đặc tả Mẫu Tệp & Quy Tắc Dữ Liệu Nhập Đơn Hàng Đa Kênh (`HN5-1177`)

- **Dự án:** Website bán hàng thời trang đa kênh tích hợp Chatbot AI — **HACT.** (Nhóm 5)
- **Sprint:** Sprint 5 — Multichannel Orders (`YC04`, `YC05`)
- **Mã Jira liên quan:** `HN5-1177` (Thiết kế mẫu tệp nhập đơn), `HN5-1180` (Trang kết quả nhập đơn), `POST /api/quan-tri/don-hang/nhap-csv`
- **Tệp mẫu đi kèm:** [mau_nhap_don_hang_HACT.csv](./mau_nhap_don_hang_HACT.csv)
- **Bảng CSDL liên quan:** `donhang`, `chitietdonhang`, `bienthesanpham`, `lichsutonkho`
- **Phân quyền thao tác:** Chỉ `NHAN_VIEN` và `QUAN_TRI` (`KHACH_HANG` trả về `403 Forbidden`)

---

## 1. Quy chuẩn định dạng tệp CSV

| Thuộc tính | Quy chuẩn |
| :--- | :--- |
| **Định dạng tệp** | `.csv` (Comma-Separated Values), dấu phân cách là dấu phẩy `,` |
| **Bảng mã ký tự** | `UTF-8` (khuyến nghị `UTF-8 with BOM` khi mở bằng Microsoft Excel để không lỗi dấu tiếng Việt) |
| **Dòng tiêu đề (Header)** | Bắt buộc ở dòng 1, không phân biệt hoa/thường và khoảng trắng |
| **Bao bọc chuỗi có dấu phẩy** | Các trường có dấu phẩy (ví dụ `diachigiaohang`, `ghichu`) phải đặt trong dấu ngoặc kép `"..."`; dấu `"` bên trong thoát bằng `""` |
| **Giới hạn kích thước** | Khuyến nghị tối đa **500 dòng / lần nhập** (dung lượng tệp ≤ 2 MB) |
| **Cơ chế xử lý lỗi** | **Partial Import (xử lý từng dòng độc lập)**: dòng hợp lệ được tạo đơn và trừ tồn kho trong transaction riêng; dòng lỗi được ghi nhận lý do và trả về trong báo cáo kết quả, **không làm hỏng các dòng hợp lệ khác** |

---

## 2. Cấu trúc cột & Quy tắc kiểm tra dữ liệu (Validation Rules)

### 2.1. Dòng tiêu đề chuẩn

- **Chuẩn đầy đủ (10 cột — có cột `tongtien` đối soát):**
  ```csv
  madonngoai,nguonban,tenkhachhang,sodienthoai,diachigiaohang,masku,soluong,tongtien,trangthaithanhtoan,ghichu
  ```
- **Chuẩn rút gọn (9 cột — tương thích nút *Tải tệp mẫu* trên Frontend `orderHelpers.js`):**
  ```csv
  madonngoai,nguonban,tenkhachhang,sodienthoai,diachigiaohang,masku,soluong,trangthaithanhtoan,ghichu
  ```
  > Backend cần map cột theo **tên header** (không hard-code theo vị trí cột) để hỗ trợ cả 2 mẫu trên và các alias thông dụng.

### 2.2. Bảng đặc tả từng trường dữ liệu

| STT | Tên cột chuẩn | Alias được chấp nhận | Ánh xạ CSDL (`qldacntt`) | Kiểu dữ liệu & Độ dài | Bắt buộc | Quy tắc kiểm tra & Xử lý nghiệp vụ |
| :-: | :--- | :--- | :--- | :--- | :-: | :--- |
| 1 | `madonngoai` | — | `donhang.madonngoai` | `VARCHAR(80)` | Tùy chọn *(Khuyến nghị bắt buộc với `SHOPEE`, `TIKTOK`, `FACEBOOK`, `ZALO`)* | Mã đơn từ kênh bên ngoài (VD: `SP-20261220-001`, `FB-20261220-003`). **Kiểm tra chống trùng lặp:** cặp `(nguonban, madonngoai)` phải duy nhất trong bảng `donhang` (`uq_nguonban_madonngoai`) và trong cùng tệp CSV (không phân biệt hoa/thường). Mã đơn nội bộ `donhang.madon` do hệ thống tự sinh (VD: `HACT-1027`). |
| 2 | `nguonban` | `kenhban` | `donhang.nguonban` | `ENUM` | **Có** | Chỉ chấp nhận 6 giá trị chuẩn: `WEBSITE`, `TAI_CUA_HANG`, `FACEBOOK`, `ZALO`, `SHOPEE`, `TIKTOK`. Hỗ trợ chuẩn hóa alias (không phân biệt hoa/thường): `WEB` → `WEBSITE`; `TẠI CỬA HÀNG`, `CUA HANG`, `POS` → `TAI_CUA_HANG`; `FB` → `FACEBOOK`. |
| 3 | `tenkhachhang` | `khachhang` | `donhang.tenkhachhang` | `VARCHAR(120)` | **Có** | Không được rỗng sau khi `trim()`. Độ dài từ `2` đến `120` ký tự. |
| 4 | `sodienthoai` | `sdt` | `donhang.sodienthoai` | `VARCHAR(20)` | Tùy chọn *(Bắt buộc nếu `nguonban != TAI_CUA_HANG`)* | Nếu có giá trị, phải khớp biểu thức chính quy SĐT Việt Nam: `^(0|\+84)[0-9]{9,10}$` (đã loại bỏ khoảng trắng/dấu gạch ngang). |
| 5 | `diachigiaohang` | `diachi` | `donhang.diachigiaohang` | `VARCHAR(255)` | **Có** | Không được rỗng sau khi `trim()`. Với kênh `TAI_CUA_HANG`, có thể điền `"Mua trực tiếp tại cửa hàng HACT Quận 1"`. |
| 6 | `masku` | `sku` | `bienthesanpham.masku` → `chitietdonhang.masku` | `VARCHAR(50)` | **Có** | Chuẩn hóa in hoa (`toUpperCase()`). Phải tồn tại trong bảng `bienthesanpham` (VD: `SM01-TR-M`, `AT01-TC-S`, `QU01-DE-M`, `VA01-DE-S`). Biến thể phải có `trangthai = 'DANG_BAN'` (từ chối nếu `HET_HANG` hoặc `NGUNG_BAN`). |
| 7 | `soluong` | `sl` | `chitietdonhang.soluong` | `INT` | **Có** | Phải là số nguyên dương (`>= 1`). Phải thỏa `soluong <= bienthesanpham.soluongton` tại thời điểm xử lý dòng đó (cập nhật tồn kho tức thời sau mỗi dòng thành công). |
| 8 | `tongtien` | `tong_tien` | `donhang.tongtien` | `DECIMAL(12,2)` | Tùy chọn | Số nguyên/thập phân `>= 0` (đơn vị VNĐ, không chứa chữ cái hoặc ký hiệu `₫`). **Quy tắc tính tiền:** Hệ thống luôn lấy đơn giá chuẩn `dongia = bienthesanpham.giaban` và tính `tamtinh = dongia * soluong`.<br>• Nếu cột `tongtien` **bỏ trống**: `tiengiam = 0`, `tongtien = tamtinh`.<br>• Nếu cột `tongtien` **có giá trị hợp lệ**: nếu `tongtien <= tamtinh` thì chấp nhận giá trị đối soát từ sàn/kênh và ghi `tiengiam = tamtinh - tongtien`; nếu `tongtien > tamtinh` thì ghi nhận lỗi hoặc bỏ qua và báo lỗi lệch giá (khuyến nghị báo lỗi `Tổng tiền vượt quá tạm tính theo giá SKU`). |
| 9 | `trangthaithanhtoan` | `thanhtoan` | `donhang.trangthaithanhtoan` | `ENUM` | Tùy chọn | Nhận 1 trong 3 giá trị: `CHUA_THANH_TOAN`, `DA_THANH_TOAN`, `THAT_BAI`. Nếu bỏ trống, mặc định `CHUA_THANH_TOAN`. |
| 10 | `ghichu` | `ghi_chu` | `donhang.ghichu` | `TEXT` | Tùy chọn | Ghi chú giao hàng / ghi chú đối soát từ nhân viên (tối đa khuyến nghị 500 ký tự). |

---

## 3. Quy tắc nghiệp vụ khi tạo đơn thành công (Backend Side Effects)

Với mỗi dòng CSV hợp lệ, Backend thực hiện trong **1 transaction độc lập**:

1. **Sinh mã đơn nội bộ (`donhang.madon`):** Định dạng `HACT-XXXX` (tăng dần nối tiếp bản ghi lớn nhất hiện có, VD: `HACT-1027`).
2. **Gán trường hệ thống mặc định:**
   - `cachghinhan = 'EXCEL_CSV'`
   - `trangthaidon = 'DA_XAC_NHAN'` đối với đơn kênh `TAI_CUA_HANG` đã thanh toán (hoặc `'CHO_XAC_NHAN'` mặc định cho các đơn đa kênh cần đóng gói/giao vận — thống nhất mặc định `'CHO_XAC_NHAN'` trừ khi nghiệp vụ POS quy định khác)
   - `dahoanton = FALSE`
   - `ngaydat = CURRENT_TIMESTAMP`
3. **Tạo dòng chi tiết (`chitietdonhang`):**
   - Snapshot đầy đủ: `mabienthe`, `tensanpham`, `masku`, `mausac`, `kichco`, `soluong`, `dongia = bienthesanpham.giaban`, `thanhtien = dongia * soluong`.
4. **Trừ tồn kho (`bienthesanpham`) & Ghi nhật ký (`lichsutonkho`):**
   - Cập nhật `soluongton = soluongton - soluong`.
   - Nếu `soluongton == 0`, tự động chuyển `bienthesanpham.trangthai = 'HET_HANG'`.
   - Chèn 1 bản ghi vào `lichsutonkho`:
     - `loai = 'TRU_DON_HANG'`
     - `soluongthaydoi = -soluong`
     - `tontruoc`, `tonsau` khớp thực tế
     - `madonhang` trỏ tới đơn vừa tạo
     - `nguoilam = <hoten của nhân viên/quản trị đang đăng nhập>`
     - `ghichu = "Trừ tồn kho từ nhập đơn CSV (<madon>)"`

---

## 4. Hợp đồng API dự kiến (Khớp Frontend `AdminImportOrdersPage.jsx`)

- **Endpoint:** `POST /api/quan-tri/don-hang/nhap-csv`
- **Authorization:** `Bearer <token>` (vai trò `NHAN_VIEN` hoặc `QUAN_TRI`)
- **Request Body (`application/json`):**
  ```json
  {
    "csv": "madonngoai,nguonban,tenkhachhang,sodienthoai,diachigiaohang,masku,soluong,tongtien,trangthaithanhtoan,ghichu\nSP-20261220-001,SHOPEE,Nguyễn Minh Anh,0912345678,\"125 Lê Lợi, Quận 1, TP.HCM\",SM01-TR-M,1,399000,DA_THANH_TOAN,Giao giờ hành chính"
  }
  ```
- **Response (`200 OK`):**
  ```json
  {
    "tongDong": 2,
    "soThanhCong": 1,
    "soLoi": 1,
    "ketQua": [
      {
        "dong": 2,
        "madon": "HACT-1027",
        "madonngoai": "SP-20261220-001",
        "nguonban": "SHOPEE",
        "tenkhachhang": "Nguyễn Minh Anh",
        "masku": "SM01-TR-M",
        "soluong": 1,
        "tongtien": 399000,
        "thanhCong": true,
        "lydo": "Nhập thành công"
      },
      {
        "dong": 3,
        "madon": "",
        "madonngoai": "FB-20261218-01",
        "nguonban": "FACEBOOK",
        "tenkhachhang": "Quỳnh Trà",
        "masku": "SM01-TR-L",
        "soluong": 1,
        "tongtien": 399000,
        "thanhCong": false,
        "lydo": "Trùng mã đơn ngoài với đơn HACT-1026; SKU SM01-TR-L hiện đã hết hàng (tồn = 0)"
      }
    ]
  }
  ```

---

## 5. Bộ tình huống kiểm thử dữ liệu lỗi (Negative Cases cho Dev & QA)

| Mã lỗi | Tình huống kiểm thử | Dữ liệu đầu vào mẫu | Thông báo lỗi mong đợi (`lydo`) |
| :--- | :--- | :--- | :--- |
| `ERR-01` | Kênh bán không hợp lệ | `nguonban = "LAZADA"` | `Nguồn bán không hợp lệ (chỉ chấp nhận: WEBSITE, TAI_CUA_HANG, FACEBOOK, ZALO, SHOPEE, TIKTOK)` |
| `ERR-02` | Thiếu tên khách hoặc địa chỉ | `tenkhachhang = ""` hoặc `diachigiaohang = ""` | `Thiếu tên khách hàng` / `Thiếu địa chỉ giao hàng` |
| `ERR-03` | SĐT sai định dạng VN | `sodienthoai = "12345"` | `Số điện thoại sai định dạng Việt Nam` |
| `ERR-04` | SKU không tồn tại | `masku = "XX99-TR-M"` | `Không tìm thấy mã SKU "XX99-TR-M" trong hệ thống` |
| `ERR-05` | SKU hết hàng / không đủ tồn | `masku = "SM01-TR-L", soluong = 1` (tồn = `0`) hoặc `SM01-HO-M, soluong = 5` (tồn = `2`) | `SKU SM01-TR-L chỉ còn 0 chiếc trong kho` |
| `ERR-06` | Số lượng không hợp lệ | `soluong = 0` hoặc `soluong = -2` hoặc `soluong = "abc"` | `Số lượng phải là số nguyên >= 1` |
| `ERR-07` | Trùng mã đơn ngoài trong CSDL | `nguonban = "FACEBOOK", madonngoai = "FB-20261218-01"` (đã có ở `HACT-1026`) | `Trùng mã đơn ngoài với đơn HACT-1026` |
| `ERR-08` | Trùng mã đơn ngoài ngay trong cùng tệp CSV | 2 dòng cùng có `SHOPEE` + `SP-20261220-001` | Dòng đầu thành công; dòng sau báo `Trùng mã đơn ngoài ngay trong tệp CSV` |
| `ERR-09` | Tổng tiền không hợp lệ | `tongtien = -10000` hoặc `tongtien = "399k"` | `Tổng tiền phải là số >= 0` |
| `ERR-10` | Trạng thái thanh toán sai enum | `trangthaithanhtoan = "PAID"` | `Trạng thái thanh toán không hợp lệ (CHUA_THANH_TOAN, DA_THANH_TOAN, THAT_BAI)` |
