package com.hact.shop.service;

import com.hact.shop.entity.ChiTietDonHang;
import com.hact.shop.entity.DonHang;
import com.hact.shop.entity.NguoiDung;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.DonHangRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

// HN5-1210: Kiểm tra quyền truy cập nghiêm ngặt (chống IDOR/BOLA) khi tra cứu đơn hàng qua Chatbot AI
@Service
public class ChatbotQuyenDonHangService {
    private final DonHangRepository donHangRepository;
    private final SessionService sessionService;
    private final QuyenTruyCapDonHangService quyenTruyCapDonHangService;
    private final GeminiDataFilterService filterService;

    public ChatbotQuyenDonHangService(
            DonHangRepository donHangRepository,
            SessionService sessionService,
            QuyenTruyCapDonHangService quyenTruyCapDonHangService,
            GeminiDataFilterService filterService) {
        this.donHangRepository = donHangRepository;
        this.sessionService = sessionService;
        this.quyenTruyCapDonHangService = quyenTruyCapDonHangService;
        this.filterService = filterService;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> traCuuDonHangChoChatbot(
            String authHeader,
            String guestLookupToken,
            String maDonRaw,
            String soDienThoaiXacThuc) {
        Optional<NguoiDung> callerOpt = sessionService.resolveUser(authHeader);
        String maDon = maDonRaw == null ? "" : maDonRaw.trim().toUpperCase(Locale.ROOT);

        // Trường hợp khách chưa nêu mã đơn cụ thể
        if (maDon.isEmpty()) {
            if (callerOpt.isEmpty()) {
                Map<String, Object> res = new LinkedHashMap<>();
                res.put("choPhep", false);
                res.put("trangThaiTraCuu", "REQUIRE_ORDER_CODE");
                res.put("thongBao", "Vui lòng nhập mã đơn hàng (VD: HACT-1024) hoặc đăng nhập tài khoản để tra cứu đơn hàng của bạn.");
                return res;
            }
            NguoiDung caller = callerOpt.get();
            List<DonHang> ownOrders = donHangRepository.findByManguoidungOrderByNgaydatDesc(caller.getManguoidung());
            if (ownOrders.isEmpty()) {
                Map<String, Object> res = new LinkedHashMap<>();
                res.put("choPhep", true);
                res.put("trangThaiTraCuu", "EMPTY");
                res.put("danhSachDon", List.of());
                res.put("thongBao", "Tài khoản của bạn hiện chưa có đơn hàng nào trên hệ thống HACT.");
                return res;
            }
            List<Map<String, Object>> sanitizedList = ownOrders.stream()
                    .limit(3)
                    .map(this::buildSafeOrderDto)
                    .toList();
            Map<String, Object> res = new LinkedHashMap<>();
            res.put("choPhep", true);
            res.put("trangThaiTraCuu", "FOUND");
            res.put("maDonTraCuu", ownOrders.get(0).getMadon());
            res.put("donHang", sanitizedList.get(0));
            res.put("danhSachDon", sanitizedList);
            return res;
        }

        Optional<DonHang> dhOpt = donHangRepository.findByMadonIgnoreCase(maDon);
        if (dhOpt.isEmpty()) {
            Map<String, Object> res = new LinkedHashMap<>();
            res.put("choPhep", false);
            res.put("trangThaiTraCuu", "NOT_FOUND");
            res.put("thongBao", "Không tìm thấy đơn hàng có mã " + maDon + " trong hệ thống HACT.");
            return res;
        }

        DonHang dh = dhOpt.get();
        if (!isAuthorized(authHeader, guestLookupToken, callerOpt, dh, soDienThoaiXacThuc)) {
            Map<String, Object> res = new LinkedHashMap<>();
            res.put("choPhep", false);
            if (dh.getManguoidung() != null && callerOpt.isEmpty()) {
                res.put("trangThaiTraCuu", "REQUIRE_LOGIN");
                res.put("thongBao", "Đơn hàng " + dh.getMadon() + " gắn với tài khoản thành viên. Vui lòng đăng nhập đúng tài khoản đã đặt hàng để tra cứu.");
            } else if (dh.getManguoidung() == null) {
                res.put("trangThaiTraCuu", "REQUIRE_PHONE");
                res.put("thongBao", "Để bảo mật thông tin đơn hàng " + dh.getMadon() + ", vui lòng cung cấp đúng số điện thoại nhận hàng hoặc mở từ trình duyệt đã đặt đơn.");
            } else {
                res.put("trangThaiTraCuu", "FORBIDDEN");
                res.put("thongBao", "Bạn không có quyền tra cứu đơn hàng " + dh.getMadon() + " của tài khoản khác.");
            }
            return res;
        }

        Map<String, Object> safeOrder = buildSafeOrderDto(dh);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("choPhep", true);
        res.put("trangThaiTraCuu", "FOUND");
        res.put("maDonTraCuu", dh.getMadon());
        res.put("donHang", safeOrder);
        return res;
    }

    private boolean isAuthorized(
            String authHeader,
            String guestLookupToken,
            Optional<NguoiDung> callerOpt,
            DonHang dh,
            String soDienThoaiXacThuc) {
        if (callerOpt.isPresent()) {
            NguoiDung caller = callerOpt.get();
            if (sessionService.hasRole(caller, "QUAN_TRI", "NHAN_VIEN")) {
                return true;
            }
            if (dh.getManguoidung() != null && Objects.equals(dh.getManguoidung(), caller.getManguoidung())) {
                return true;
            }
            if (dh.getManguoidung() != null) {
                // Khách hàng A tuyệt đối không được tra cứu đơn tài khoản khách hàng B dù biết SĐT hay mã đơn
                return false;
            }
        }

        if (dh.getManguoidung() == null) {
            // Đơn khách vãng lai: kiểm tra X-Ma-Tra-Cuu hoặc đối khớp chính xác số điện thoại nhận hàng
            if (guestLookupToken != null && !guestLookupToken.isBlank()) {
                try {
                    quyenTruyCapDonHangService.kiemTra(authHeader, guestLookupToken, dh);
                    return true;
                } catch (NghiepVuException ignored) {
                    // thử tiếp đối khớp SĐT
                }
            }
            String inputPhone = normalizePhone(soDienThoaiXacThuc);
            String orderPhone = normalizePhone(dh.getSodienthoai());
            return !inputPhone.isEmpty() && inputPhone.equals(orderPhone);
        }
        return false;
    }

    private Map<String, Object> buildSafeOrderDto(DonHang dh) {
        Map<String, Object> raw = new LinkedHashMap<>();
        raw.put("madonhang", dh.getMadonhang());
        raw.put("manguoidung", dh.getManguoidung());
        raw.put("madon", dh.getMadon());
        raw.put("tenkhachhang", dh.getTenkhachhang());
        raw.put("sodienthoai", dh.getSodienthoai());
        raw.put("diachigiaohang", dh.getDiachigiaohang());
        raw.put("nguonban", dh.getNguonban());
        raw.put("trangthaidon", dh.getTrangthaidon());
        raw.put("trangThaiHienThi", mapOrderStatus(dh.getTrangthaidon()));
        raw.put("trangthaithanhtoan", dh.getTrangthaithanhtoan());
        raw.put("thanhToanHienThi", mapPayStatus(dh.getTrangthaithanhtoan()));
        raw.put("tongtien", dh.getTongtien() != null ? dh.getTongtien().longValue() : 0);
        raw.put("ngaydat", dh.getNgaydat() != null ? dh.getNgaydat().toString() : "");
        raw.put("ngaycapnhat", dh.getNgaycapnhat() != null ? dh.getNgaycapnhat().toString() : "");
        raw.put("linkTheoDoi", "/don-mua/" + dh.getMadon());

        List<Map<String, Object>> lines = new ArrayList<>();
        if (dh.getChitiet() != null) {
            for (ChiTietDonHang ct : dh.getChitiet()) {
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("tensanpham", ct.getTensanpham());
                item.put("masku", ct.getMasku());
                item.put("mausac", ct.getMausac());
                item.put("kichco", ct.getKichco());
                item.put("soluong", ct.getSoluong());
                item.put("dongia", ct.getDongia() != null ? ct.getDongia().longValue() : 0);
                lines.add(item);
            }
        }
        raw.put("sanPham", lines);
        return filterService.sanitizeOrderForGemini(raw);
    }

    private String normalizePhone(String phone) {
        if (phone == null) return "";
        String clean = phone.replaceAll("[^0-9+]", "");
        if (clean.startsWith("+84")) return "0" + clean.substring(3);
        return clean;
    }

    private String mapOrderStatus(String status) {
        if (status == null) return "Chờ xác nhận";
        return switch (status.toUpperCase(Locale.ROOT)) {
            case "CHO_XAC_NHAN" -> "Chờ xác nhận";
            case "DA_XAC_NHAN" -> "Đã xác nhận";
            case "DANG_GIAO" -> "Đang giao hàng";
            case "GIAO_THANH_CONG" -> "Giao thành công";
            case "DA_HUY" -> "Đã hủy";
            default -> status;
        };
    }

    private String mapPayStatus(String status) {
        if ("DA_THANH_TOAN".equalsIgnoreCase(status)) return "Đã thanh toán";
        if ("THAT_BAI".equalsIgnoreCase(status)) return "Thanh toán thất bại";
        return "Chưa thanh toán";
    }
}
