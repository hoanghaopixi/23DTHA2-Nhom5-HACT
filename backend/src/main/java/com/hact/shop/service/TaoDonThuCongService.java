package com.hact.shop.service;

import com.hact.shop.entity.BienTheSanPham;
import com.hact.shop.entity.ChiTietDonHang;
import com.hact.shop.entity.DonHang;
import com.hact.shop.entity.NguoiDung;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.BienTheSanPhamRepository;
import com.hact.shop.repository.DonHangRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;
import java.util.regex.Pattern;

// HN5-1183: Dịch vụ tạo đơn hàng thủ công đa kênh cho Nhân viên & Quản trị viên
@Service
public class TaoDonThuCongService {
    private static final Pattern VN_PHONE_PATTERN = Pattern.compile("^(0|\\+84)[0-9]{9,10}$");
    private static final Set<String> ALLOWED_INITIAL_STATUSES = Set.of(
            "CHO_XAC_NHAN", "DA_XAC_NHAN", "DANG_GIAO", "GIAO_THANH_CONG"
    );
    private static final Set<String> ALLOWED_PAYMENT_STATUSES = Set.of(
            "CHUA_THANH_TOAN", "DA_THANH_TOAN"
    );

    private final DonHangRepository donHangRepository;
    private final BienTheSanPhamRepository bienTheRepository;
    private final ChongTrungDonNgoaiService chongTrungService;
    private final MaDonHangService maDonHangService;
    private final TonKhoDonHangCoordinator tonKhoCoordinator;
    private final EmailTrangThaiDonHangService emailService;
    private final LichSuMuaHangService lichSuMuaHangService;
    private final SessionService sessionService;

    public TaoDonThuCongService(
            DonHangRepository donHangRepository,
            BienTheSanPhamRepository bienTheRepository,
            ChongTrungDonNgoaiService chongTrungService,
            MaDonHangService maDonHangService,
            TonKhoDonHangCoordinator tonKhoCoordinator,
            EmailTrangThaiDonHangService emailService,
            LichSuMuaHangService lichSuMuaHangService,
            SessionService sessionService) {
        this.donHangRepository = donHangRepository;
        this.bienTheRepository = bienTheRepository;
        this.chongTrungService = chongTrungService;
        this.maDonHangService = maDonHangService;
        this.tonKhoCoordinator = tonKhoCoordinator;
        this.emailService = emailService;
        this.lichSuMuaHangService = lichSuMuaHangService;
        this.sessionService = sessionService;
    }

    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> createManualOrder(String authHeader, Map<String, Object> body) {
        NguoiDung actor = sessionService.resolveUser(authHeader)
                .orElseThrow(() -> NghiepVuException.unauthorized("Vui lòng đăng nhập cổng quản trị."));
        if (!sessionService.hasRole(actor, "QUAN_TRI", "NHAN_VIEN")) {
            throw NghiepVuException.forbidden("Chỉ Nhân viên và Quản trị viên được phép tạo đơn hàng thủ công.");
        }
        if (body == null) {
            throw NghiepVuException.badRequest("Dữ liệu đơn hàng thủ công không hợp lệ.");
        }

        String rawChannel = str(body.get("nguonban"));
        String nguonban = chongTrungService.normalizeChannel(rawChannel.isEmpty() ? "TAI_CUA_HANG" : rawChannel);
        if (!chongTrungService.isValidChannel(nguonban)) {
            throw NghiepVuException.badRequest(
                    "Nguồn bán không hợp lệ (chỉ chấp nhận: WEBSITE, TAI_CUA_HANG, FACEBOOK, ZALO, SHOPEE, TIKTOK).");
        }

        String tenkhachhang = str(body.get("tenkhachhang"));
        if (tenkhachhang.isEmpty()) {
            throw NghiepVuException.badRequest("Vui lòng nhập tên khách hàng.");
        }

        String sodienthoai = str(body.get("sodienthoai")).replaceAll("[\\s.\\-]+", "");
        if (sodienthoai.isEmpty()) {
            throw NghiepVuException.badRequest("Vui lòng nhập số điện thoại khách hàng.");
        }
        if (!VN_PHONE_PATTERN.matcher(sodienthoai).matches()) {
            throw NghiepVuException.badRequest("Số điện thoại cần 10–11 chữ số, bắt đầu bằng 0 hoặc +84.");
        }

        String diachi = str(body.get("diachigiaohang"));
        if (diachi.isEmpty()) {
            diachi = "TAI_CUA_HANG".equals(nguonban) ? "Mua trực tiếp tại cửa hàng HACT Quận 1" : "";
        }
        if (diachi.isEmpty()) {
            throw NghiepVuException.badRequest("Vui lòng nhập địa chỉ giao hàng hoặc địa điểm mua.");
        }

        String madonngoai = str(body.get("madonngoai"));
        if (!madonngoai.isEmpty()) {
            chongTrungService.assertUniqueExternalOrderOrThrow(nguonban, madonngoai);
        }

        String trangthaidon = str(body.get("trangthaidon")).toUpperCase(Locale.ROOT);
        if (trangthaidon.isEmpty()) {
            trangthaidon = "DA_XAC_NHAN";
        }
        if (!ALLOWED_INITIAL_STATUSES.contains(trangthaidon)) {
            throw NghiepVuException.badRequest("Trạng thái đơn ban đầu không hợp lệ: " + trangthaidon);
        }

        String trangthaithanhtoan = str(body.get("trangthaithanhtoan")).toUpperCase(Locale.ROOT);
        if (trangthaithanhtoan.isEmpty()) {
            trangthaithanhtoan = "CHUA_THANH_TOAN";
        }
        if (!ALLOWED_PAYMENT_STATUSES.contains(trangthaithanhtoan)) {
            throw NghiepVuException.badRequest("Trạng thái thanh toán ban đầu không hợp lệ: " + trangthaithanhtoan);
        }
        if ("GIAO_THANH_CONG".equals(trangthaidon)) {
            trangthaithanhtoan = "DA_THANH_TOAN";
        }

        Map<Long, Integer> requestedByVariantId = parseRequestedVariants(body);
        if (requestedByVariantId.isEmpty()) {
            throw NghiepVuException.badRequest("Vui lòng thêm ít nhất 1 biến thể SKU vào đơn hàng.");
        }

        // Sắp xếp theo mabienthe tăng dần để tránh deadlock khi khóa kiểm tra tồn kho
        List<Long> sortedIds = new ArrayList<>(requestedByVariantId.keySet());
        Collections.sort(sortedIds);

        BigDecimal tamtinh = BigDecimal.ZERO;
        List<ChiTietDonHang> orderLines = new ArrayList<>();

        for (Long variantId : sortedIds) {
            int qty = requestedByVariantId.get(variantId);
            BienTheSanPham bt = bienTheRepository.findByIdForUpdate(variantId)
                    .orElseThrow(() -> NghiepVuException.badRequest("Không tìm thấy biến thể sản phẩm #" + variantId + "."));

            if ("NGUNG_BAN".equalsIgnoreCase(bt.getTrangthai())
                    || (bt.getSanpham() != null && "NGUNG_BAN".equalsIgnoreCase(bt.getSanpham().getTrangthai()))) {
                throw NghiepVuException.badRequest("Biến thể SKU " + bt.getMasku() + " hiện đã ngừng kinh doanh.");
            }

            int stock = bt.getSoluongton() == null ? 0 : bt.getSoluongton();
            if (stock < qty) {
                throw NghiepVuException.badRequest(
                        "SKU " + bt.getMasku() + " chỉ còn " + stock + " chiếc trong kho (yêu cầu " + qty + ").");
            }

            BigDecimal unitPrice = bt.getGiaban() == null ? BigDecimal.ZERO : bt.getGiaban();
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(qty));
            tamtinh = tamtinh.add(lineTotal);

            ChiTietDonHang ct = new ChiTietDonHang();
            ct.setMabienthe(bt.getMabienthe());
            ct.setTensanpham(bt.getSanpham() != null ? bt.getSanpham().getTensanpham() : bt.getMasku());
            ct.setMasku(bt.getMasku());
            ct.setMausac(bt.getMausac());
            ct.setKichco(bt.getKichco());
            ct.setSoluong(qty);
            ct.setDongia(unitPrice);
            ct.setThanhtien(lineTotal);
            orderLines.add(ct);
        }

        BigDecimal tiengiam = parseDiscount(body.get("tiengiam"), tamtinh);
        BigDecimal tongtien = tamtinh.subtract(tiengiam);

        DonHang dh = new DonHang();
        dh.setMadon(maDonHangService.nextOrderCode());
        dh.setTenkhachhang(tenkhachhang);
        dh.setSodienthoai(sodienthoai);
        dh.setDiachigiaohang(diachi);
        dh.setNguonban(nguonban);
        dh.setCachghinhan("NHAP_TAY");
        dh.setMadonngoai(madonngoai.isEmpty() ? null : madonngoai);
        dh.setTamtinh(tamtinh);
        dh.setTiengiam(tiengiam);
        dh.setTongtien(tongtien);
        dh.setTrangthaidon(trangthaidon);
        dh.setTrangthaithanhtoan(trangthaithanhtoan);
        dh.setDahoanton(false);
        String ghichu = str(body.get("ghichu"));
        dh.setGhichu(ghichu.isEmpty() ? null : ghichu);

        for (ChiTietDonHang ct : orderLines) {
            ct.setDonhang(dh);
            dh.getChitiet().add(ct);
        }

        DonHang saved = donHangRepository.saveAndFlush(dh);

        // Nếu đơn thủ công được tạo thẳng ở trạng thái đã xác nhận trở lên, trừ tồn kho ngay trong cùng transaction
        if (tonKhoCoordinator.requiresImmediateDeduction(trangthaidon)) {
            tonKhoCoordinator.ensureDeducted(
                    saved,
                    actor.getHoten(),
                    "Trừ tồn kho khi tạo đơn thủ công " + saved.getMadon()
            );
        }

        String explicitEmail = str(body.get("email"));
        emailService.notifyOrderStatus(saved, explicitEmail.isEmpty() ? null : explicitEmail);

        DonHang enriched = lichSuMuaHangService.enrichSingleOrder(saved);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("message", "Đã tạo đơn hàng thủ công " + saved.getMadon() + " thành công.");
        result.put("madon", saved.getMadon());
        result.put("donHang", enriched);
        return result;
    }

    private Map<Long, Integer> parseRequestedVariants(Map<String, Object> body) {
        Map<Long, Integer> map = new LinkedHashMap<>();
        Object rawItems = body.get("chitiet");
        if (rawItems instanceof List<?> list && !list.isEmpty()) {
            for (Object itemObj : list) {
                if (!(itemObj instanceof Map<?, ?> itemMap)) continue;
                BienTheSanPham bt = resolveVariant(itemMap.get("mabienthe"), itemMap.get("masku"));
                int qty = parsePositiveQuantity(itemMap.get("soluong"));
                map.merge(bt.getMabienthe(), qty, Integer::sum);
            }
            return map;
        }
        if (body.get("mabienthe") != null || body.get("masku") != null) {
            BienTheSanPham bt = resolveVariant(body.get("mabienthe"), body.get("masku"));
            int qty = parsePositiveQuantity(body.get("soluong"));
            map.put(bt.getMabienthe(), qty);
        }
        return map;
    }

    private BienTheSanPham resolveVariant(Object mabientheObj, Object maskuObj) {
        if (mabientheObj != null && !mabientheObj.toString().isBlank()) {
            try {
                long id = Long.parseLong(mabientheObj.toString().trim());
                Optional<BienTheSanPham> byId = bienTheRepository.findById(id);
                if (byId.isPresent()) return byId.get();
            } catch (NumberFormatException ignored) {
                // thử tìm tiếp theo masku
            }
        }
        String sku = maskuObj == null ? "" : maskuObj.toString().trim().toUpperCase(Locale.ROOT);
        if (sku.isEmpty()) {
            throw NghiepVuException.badRequest("Dòng sản phẩm thiếu mã SKU hoặc mã biến thể.");
        }
        return bienTheRepository.findByMaskuIgnoreCase(sku)
                .orElseThrow(() -> NghiepVuException.badRequest("Không tìm thấy mã SKU \"" + sku + "\" trong hệ thống."));
    }

    private int parsePositiveQuantity(Object qtyObj) {
        if (qtyObj == null) {
            throw NghiepVuException.badRequest("Số lượng sản phẩm phải là số nguyên >= 1.");
        }
        try {
            int qty = Integer.parseInt(qtyObj.toString().trim());
            if (qty < 1) {
                throw NghiepVuException.badRequest("Số lượng sản phẩm phải là số nguyên >= 1.");
            }
            return qty;
        } catch (NumberFormatException ex) {
            throw NghiepVuException.badRequest("Số lượng sản phẩm phải là số nguyên >= 1.");
        }
    }

    private BigDecimal parseDiscount(Object rawDiscount, BigDecimal subtotal) {
        if (rawDiscount == null || rawDiscount.toString().isBlank()) {
            return BigDecimal.ZERO;
        }
        try {
            BigDecimal discount = new BigDecimal(rawDiscount.toString().trim());
            if (discount.compareTo(BigDecimal.ZERO) < 0) {
                throw NghiepVuException.badRequest("Tiền giảm giá không được âm.");
            }
            if (discount.compareTo(subtotal) > 0) {
                throw NghiepVuException.badRequest("Tiền giảm giá không được vượt quá tạm tính đơn hàng.");
            }
            return discount;
        } catch (NumberFormatException ex) {
            throw NghiepVuException.badRequest("Tiền giảm giá không hợp lệ.");
        }
    }

    private String str(Object obj) {
        return obj == null ? "" : obj.toString().trim();
    }
}
