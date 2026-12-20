package com.hact.shop.service;

import com.hact.shop.entity.*;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Pattern;

// HN5-1132: Nghiệp vụ đặt hàng trên website (tính tiền chuẩn từ CSDL, kiểm tra tồn, gắn mã đơn WEBSITE, tạo thông báo)
@Service
public class DatHangWebsiteService {
    private static final Pattern PHONE_PATTERN = Pattern.compile("^(0|\\+84)[0-9]{9,10}$");

    private final BienTheSanPhamRepository bienTheRepository;
    private final KhuyenMaiRepository khuyenMaiRepository;
    private final GioHangRepository gioHangRepository;
    private final ChiTietGioHangRepository chiTietGioHangRepository;
    private final GioHangXoaService gioHangXoaService;
    private final MaDonHangService maDonHangService;
    private final EmailTrangThaiDonHangService emailService;
    private final SessionService sessionService;
    private final ThanhToanSandboxService thanhToanService;
    private final QuyenTruyCapDonHangService quyenTruyCapService;

    public DatHangWebsiteService(
            BienTheSanPhamRepository bienTheRepository,
            KhuyenMaiRepository khuyenMaiRepository,
            GioHangRepository gioHangRepository,
            ChiTietGioHangRepository chiTietGioHangRepository,
            GioHangXoaService gioHangXoaService,
            MaDonHangService maDonHangService,
            EmailTrangThaiDonHangService emailService,
            SessionService sessionService,
            ThanhToanSandboxService thanhToanService,
            QuyenTruyCapDonHangService quyenTruyCapService) {
        this.bienTheRepository = bienTheRepository;
        this.khuyenMaiRepository = khuyenMaiRepository;
        this.gioHangRepository = gioHangRepository;
        this.chiTietGioHangRepository = chiTietGioHangRepository;
        this.gioHangXoaService = gioHangXoaService;
        this.maDonHangService = maDonHangService;
        this.emailService = emailService;
        this.sessionService = sessionService;
        this.thanhToanService = thanhToanService;
        this.quyenTruyCapService = quyenTruyCapService;
    }

    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> placeOrder(String authHeader, Map<String, Object> body) {
        Optional<NguoiDung> userOpt = sessionService.resolveUser(authHeader);

        String tenKhach = stringField(body.get("tenkhachhang"), userOpt.map(NguoiDung::getHoten).orElse(""));
        String soDienThoai = stringField(body.get("sodienthoai"), userOpt.map(NguoiDung::getSodienthoai).orElse(""));
        String diaChi = stringField(body.get("diachigiaohang"), userOpt.map(NguoiDung::getDiachi).orElse(""));
        String ghiChu = stringField(body.get("ghichu"), "");
        String maGiamGia = stringField(body.get("magiamgia"), "").toUpperCase(Locale.ROOT);
        String phuongThuc = stringField(
                body.getOrDefault("phuongthucthanhtoan", body.get("phuongthuc")),
                "SANDBOX_CHUYEN_KHOAN"
        ).toUpperCase(Locale.ROOT);

        if (tenKhach.isEmpty()) {
            throw NghiepVuException.badRequest("Vui lòng nhập họ tên người nhận hàng.");
        }
        if (soDienThoai.isEmpty() || !PHONE_PATTERN.matcher(soDienThoai).matches()) {
            throw NghiepVuException.badRequest("Số điện thoại nhận hàng không hợp lệ (cần 10-11 chữ số, bắt đầu bằng 0 hoặc +84).");
        }
        if (diaChi.isEmpty()) {
            throw NghiepVuException.badRequest("Vui lòng nhập địa chỉ giao hàng chi tiết.");
        }

        if (!thanhToanService.isValidMethod(phuongThuc)) {
            throw NghiepVuException.badRequest(
                    "Phương thức thanh toán không hợp lệ (chỉ hỗ trợ COD, SANDBOX_CHUYEN_KHOAN, SANDBOX_THE).");
        }

        List<Map<String, Object>> requestedLines = extractOrderLines(body, userOpt.orElse(null));
        if (requestedLines.isEmpty()) {
            throw NghiepVuException.badRequest("Giỏ hàng đang trống, không thể tạo đơn hàng.");
        }

        // Gộp các dòng trùng SKU; sắp theo mabienthe tăng dần, cùng thứ tự khóa với lúc xác nhận đơn để tránh deadlock
        Map<Long, Integer> mergedQtyByVariantId = new TreeMap<>();
        Map<Long, BienTheSanPham> variantCache = new LinkedHashMap<>();
        for (Map<String, Object> rawLine : requestedLines) {
            BienTheSanPham bt = resolveVariant(rawLine);
            int qty = parsePositiveInt(rawLine.getOrDefault("soluong", rawLine.get("quantity")), "Số lượng đặt mua");
            mergedQtyByVariantId.merge(bt.getMabienthe(), qty, Integer::sum);
            variantCache.put(bt.getMabienthe(), bt);
        }

        BigDecimal tamTinh = BigDecimal.ZERO;
        List<ChiTietDonHang> orderLines = new ArrayList<>();

        for (Map.Entry<Long, Integer> entry : mergedQtyByVariantId.entrySet()) {
            BienTheSanPham bt = variantCache.get(entry.getKey());
            int qty = entry.getValue();
            SanPham sp = bt.getSanpham();

            if ("NGUNG_BAN".equalsIgnoreCase(bt.getTrangthai())
                    || (sp != null && "NGUNG_BAN".equalsIgnoreCase(sp.getTrangthai()))) {
                throw NghiepVuException.badRequest("Biến thể " + bt.getMasku() + " hiện đã ngừng kinh doanh.");
            }
            int available = bt.getSoluongton() == null ? 0 : bt.getSoluongton();
            if (available < qty) {
                throw NghiepVuException.badRequest(
                        "SKU " + bt.getMasku() + " chỉ còn " + available + " sản phẩm trong kho, không đủ số lượng đặt (" + qty + ")."
                );
            }

            // Luôn lấy đơn giá chuẩn từ CSDL thay vì tin dữ liệu client gửi lên
            BigDecimal unitPrice = bt.getGiaban() == null ? BigDecimal.ZERO : bt.getGiaban();
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(qty));
            tamTinh = tamTinh.add(lineTotal);

            ChiTietDonHang ct = new ChiTietDonHang();
            ct.setMabienthe(bt.getMabienthe());
            ct.setTensanpham(sp != null ? sp.getTensanpham() : bt.getMasku());
            ct.setMasku(bt.getMasku());
            ct.setMausac(bt.getMausac());
            ct.setKichco(bt.getKichco());
            ct.setSoluong(qty);
            ct.setDongia(unitPrice);
            ct.setThanhtien(lineTotal);
            ct.setHinhanh(bt.getHinhanh() != null ? bt.getHinhanh() : (sp != null ? sp.getAnhdaidien() : null));
            orderLines.add(ct);
        }

        BigDecimal tienGiam = BigDecimal.ZERO;
        Long maKhuyenMai = null;
        String appliedCode = null;
        if (!maGiamGia.isEmpty() && !"NULL".equals(maGiamGia)) {
            KhuyenMai km = validateAndConsumeVoucher(maGiamGia, tamTinh);
            tienGiam = calculateDiscount(km, tamTinh);
            maKhuyenMai = km.getMakhuyenmai();
            appliedCode = km.getMagiamgia();
        }

        BigDecimal tongTien = tamTinh.subtract(tienGiam).max(BigDecimal.ZERO);

        DonHang dh = new DonHang();
        maDonHangService.stampWebsiteOrigin(dh);
        dh.setManguoidung(userOpt.map(NguoiDung::getManguoidung).orElse(null));
        dh.setTenkhachhang(tenKhach);
        dh.setSodienthoai(soDienThoai);
        dh.setDiachigiaohang(diaChi);
        dh.setMakhuyenmai(maKhuyenMai);
        dh.setMagiamgia(appliedCode);
        dh.setTamtinh(tamTinh);
        dh.setTiengiam(tienGiam);
        dh.setTongtien(tongTien);
        // Đơn mới khởi tạo ở trạng thái CHUA_THANH_TOAN; bước Sandbox sẽ ghi nhận bảng thanhtoan & đổi sang DA_THANH_TOAN
        dh.setTrangthaithanhtoan("CHUA_THANH_TOAN");
        dh.setGhichu(ghiChu.isEmpty() ? null : ghiChu);

        for (ChiTietDonHang ct : orderLines) {
            ct.setDonhang(dh);
            dh.getChitiet().add(ct);
        }

        DonHang saved = maDonHangService.saveWithNewCode(dh);
        saved.setMagiamgia(appliedCode);

        if ("COD".equals(phuongThuc)) {
            thanhToanService.recordCodOnPlacement(saved);
        }

        // Xóa giỏ hàng CSDL của khách sau khi đặt đơn thành công
        userOpt.ifPresent(u -> gioHangXoaService.clearCartByUserId(u.getManguoidung()));

        // Gửi thông báo tiếp nhận đơn hàng (CHO_XAC_NHAN) không trùng lặp
        String explicitEmail = stringField(body.get("email"), "");
        emailService.notifyOrderStatus(saved, explicitEmail);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Đặt hàng thành công. Mã đơn hàng của bạn là " + saved.getMadon() + ".");
        response.put("madon", saved.getMadon());
        response.put("phuongthucthanhtoan", phuongThuc);
        response.put("trangthaithanhtoan", saved.getTrangthaithanhtoan());
        response.put("tongtien", saved.getTongtien());
        response.put("donHang", saved);
        if (saved.getManguoidung() == null) {
            response.put("maTraCuu", quyenTruyCapService.taoMaTraCuu(saved));
        }
        return response;
    }

    private KhuyenMai validateAndConsumeVoucher(String code, BigDecimal subtotal) {
        KhuyenMai km = khuyenMaiRepository.findByMagiamgiaForUpdate(code)
                .orElseThrow(() -> NghiepVuException.badRequest("Mã giảm giá '" + code + "' không tồn tại."));
        LocalDateTime now = LocalDateTime.now();
        if (!"HOAT_DONG".equalsIgnoreCase(km.getTrangthai())) {
            throw NghiepVuException.badRequest("Mã giảm giá '" + code + "' hiện đang tạm dừng.");
        }
        if (km.getNgaybatdau() != null && km.getNgaybatdau().isAfter(now)) {
            throw NghiepVuException.badRequest("Mã giảm giá '" + code + "' chưa đến thời gian áp dụng.");
        }
        if (km.getNgayketthuc() != null && km.getNgayketthuc().isBefore(now)) {
            throw NghiepVuException.badRequest("Mã giảm giá '" + code + "' đã hết hạn.");
        }
        int used = km.getSoluotdasudung() == null ? 0 : km.getSoluotdasudung();
        int limit = km.getSoluotgiamtoida() == null ? Integer.MAX_VALUE : km.getSoluotgiamtoida();
        if (used >= limit) {
            throw NghiepVuException.badRequest("Mã giảm giá '" + code + "' đã hết lượt sử dụng.");
        }
        BigDecimal minOrder = km.getDonhangtoithieu() == null ? BigDecimal.ZERO : km.getDonhangtoithieu();
        if (subtotal.compareTo(minOrder) < 0) {
            throw NghiepVuException.badRequest(
                    "Đơn hàng cần đạt tối thiểu " + minOrder.longValue() + " ₫ để áp dụng mã " + code + "."
            );
        }
        km.setSoluotdasudung(used + 1);
        return khuyenMaiRepository.save(km);
    }

    public static BigDecimal calculateDiscount(KhuyenMai km, BigDecimal subtotal) {
        BigDecimal raw = "PHAN_TRAM".equalsIgnoreCase(km.getLoaigiam())
                ? subtotal.multiply(km.getGiatrigiam()).divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP)
                : km.getGiatrigiam();
        return raw.min(subtotal).max(BigDecimal.ZERO);
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> extractOrderLines(Map<String, Object> body, NguoiDung user) {
        Object rawList = body.get("chitiet") != null ? body.get("chitiet") : body.get("items");
        List<Map<String, Object>> lines = new ArrayList<>();
        if (rawList instanceof List<?> list) {
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) {
                    lines.add((Map<String, Object>) m);
                }
            }
        }
        if (lines.isEmpty() && user != null) {
            gioHangRepository.findByManguoidung(user.getManguoidung()).ifPresent(cart -> {
                List<ChiTietGioHang> dbRows =
                        chiTietGioHangRepository.findByGiohang_MagiohangOrderByMachitietgiohangAsc(cart.getMagiohang());
                for (ChiTietGioHang r : dbRows) {
                    lines.add(Map.of("mabienthe", r.getMabienthe(), "soluong", r.getSoluong()));
                }
            });
        }
        return lines;
    }

    private BienTheSanPham resolveVariant(Map<String, Object> line) {
        Object idObj = line.get("mabienthe");
        if (idObj != null && !String.valueOf(idObj).isBlank() && !"null".equalsIgnoreCase(String.valueOf(idObj))) {
            long id = Long.parseLong(String.valueOf(idObj).trim());
            Optional<BienTheSanPham> opt = bienTheRepository.findById(id);
            if (opt.isPresent()) return opt.get();
        }
        String sku = stringField(line.getOrDefault("masku", line.get("sku")), "");
        if (!sku.isEmpty()) {
            return bienTheRepository.findByMaskuIgnoreCase(sku)
                    .orElseThrow(() -> NghiepVuException.badRequest("Không tìm thấy biến thể SKU: " + sku));
        }
        throw NghiepVuException.badRequest("Dòng sản phẩm đặt mua thiếu mã biến thể SKU.");
    }

    private int parsePositiveInt(Object raw, String label) {
        if (raw == null) throw NghiepVuException.badRequest(label + " không được để trống.");
        int val = Integer.parseInt(String.valueOf(raw).trim());
        if (val < 1) throw NghiepVuException.badRequest(label + " phải từ 1 trở lên.");
        return val;
    }

    private String stringField(Object val, String fallback) {
        if (val == null) return fallback == null ? "" : fallback.trim();
        String s = String.valueOf(val).trim();
        if ("null".equalsIgnoreCase(s)) return fallback == null ? "" : fallback.trim();
        return s.isEmpty() && fallback != null ? fallback.trim() : s;
    }
}
