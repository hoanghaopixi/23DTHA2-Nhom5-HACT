package com.hact.shop.service;

import com.hact.shop.entity.DonHang;
import com.hact.shop.entity.ThanhToan;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.DonHangRepository;
import com.hact.shop.repository.ThanhToanRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.*;

// HN5-1174: Ghi kết quả giao dịch thanh toán thử nghiệm gắn đúng đơn và đảm bảo tính bất biến (Idempotent) khi gửi lặp
@Service
public class ThanhToanSandboxService {
    private static final Set<String> VALID_METHODS = Set.of("COD", "SANDBOX_CHUYEN_KHOAN", "SANDBOX_THE");

    private final ThanhToanRepository thanhToanRepository;
    private final DonHangRepository donHangRepository;
    private final QuyenTruyCapDonHangService quyenTruyCapService;
    private final SecureRandom secureRandom = new SecureRandom();

    public ThanhToanSandboxService(
            ThanhToanRepository thanhToanRepository,
            DonHangRepository donHangRepository,
            QuyenTruyCapDonHangService quyenTruyCapService) {
        this.thanhToanRepository = thanhToanRepository;
        this.donHangRepository = donHangRepository;
        this.quyenTruyCapService = quyenTruyCapService;
    }

    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> recordSandboxTransaction(String authHeader, String maTraCuu, Map<String, Object> body) {
        String maDon = String.valueOf(body.getOrDefault("madon", body.getOrDefault("maDon", ""))).trim();
        if (maDon.isEmpty()) {
            throw NghiepVuException.badRequest("Vui lòng cung cấp mã đơn hàng cần thanh toán.");
        }

        // Khóa dòng đơn hàng để chống ghi nhận trùng giao dịch khi gửi lặp đồng thời
        DonHang dh = donHangRepository.findByMadonForUpdate(maDon)
                .orElseThrow(() -> NghiepVuException.notFound("Không tìm thấy đơn hàng " + maDon + "."));
        quyenTruyCapService.kiemTra(authHeader, maTraCuu, dh);

        if ("DA_HUY".equalsIgnoreCase(dh.getTrangthaidon())) {
            throw NghiepVuException.badRequest("Đơn hàng " + dh.getMadon() + " đã bị hủy, không thể thực hiện thanh toán.");
        }

        // Idempotency Guard: Nếu đơn đã có giao dịch THANH_CONG, trả về chính giao dịch đã ghi nhận, không tạo dòng trùng
        Optional<ThanhToan> paidOpt = thanhToanRepository
                .findFirstByMadonhangAndTrangthaiOrderByThoigianthanhtoanDescMathanhtoanDesc(dh.getMadonhang(), "THANH_CONG");
        if (paidOpt.isPresent()) {
            ThanhToan existing = paidOpt.get();
            if (!"DA_THANH_TOAN".equalsIgnoreCase(dh.getTrangthaithanhtoan())) {
                dh.setTrangthaithanhtoan("DA_THANH_TOAN");
                donHangRepository.save(dh);
            }
            return buildPaymentResponse(dh, existing, true,
                    "Đơn hàng " + dh.getMadon() + " đã được thanh toán trước đó (chống ghi nhận trùng giao dịch).");
        }

        // HN5-1250: Đơn đã thu tiền (COD đã giao, đơn nhập tay / CSV) không nhận thêm giao dịch làm đảo trạng thái
        if ("DA_THANH_TOAN".equalsIgnoreCase(dh.getTrangthaithanhtoan())) {
            throw NghiepVuException.badRequest("Đơn hàng " + dh.getMadon() + " đã được thanh toán, không thể ghi nhận giao dịch mới.");
        }

        String rawMethod = String.valueOf(
                body.getOrDefault("phuongthuc", body.getOrDefault("phuongThuc", "SANDBOX_CHUYEN_KHOAN"))
        ).trim().toUpperCase(Locale.ROOT);
        if (!VALID_METHODS.contains(rawMethod)) {
            throw NghiepVuException.badRequest(
                    "Phương thức thanh toán không hợp lệ (chỉ hỗ trợ COD, SANDBOX_CHUYEN_KHOAN, SANDBOX_THE)."
            );
        }

        String requestedOutcome = String.valueOf(
                body.getOrDefault("ketqua", body.getOrDefault("trangthai", ""))
        ).trim().toUpperCase(Locale.ROOT);
        boolean simulateFail = Boolean.parseBoolean(String.valueOf(body.getOrDefault("moPhongThatBai", "false")))
                || "THAT_BAI".equals(requestedOutcome)
                || "FAILED".equals(requestedOutcome);

        String txStatus;
        String orderPayStatus;
        String note;
        if ("COD".equals(rawMethod)) {
            txStatus = "CHO_XU_LY";
            orderPayStatus = "CHUA_THANH_TOAN";
            note = "Đơn hàng thanh toán khi nhận hàng (COD).";
        } else if (simulateFail) {
            txStatus = "THAT_BAI";
            orderPayStatus = "THAT_BAI";
            note = String.valueOf(body.getOrDefault("ghichu", "Mô phỏng giao dịch thanh toán Sandbox thất bại."));
        } else {
            txStatus = "THANH_CONG";
            orderPayStatus = "DA_THANH_TOAN";
            note = String.valueOf(body.getOrDefault("ghichu", "Thanh toán thử nghiệm Sandbox thành công."));
        }

        BigDecimal orderAmount = dh.getTongtien() == null ? BigDecimal.ZERO : dh.getTongtien();
        ThanhToan tx = new ThanhToan();
        tx.setMadonhang(dh.getMadonhang());
        tx.setMagiaodich(generateTransactionCode(rawMethod, dh.getMadon()));
        tx.setPhuongthuc(rawMethod);
        tx.setSotien(orderAmount);
        tx.setTrangthai(txStatus);
        tx.setThoigianthanhtoan(LocalDateTime.now());
        tx.setGhichu(note);
        ThanhToan savedTx = thanhToanRepository.save(tx);

        dh.setTrangthaithanhtoan(orderPayStatus);
        donHangRepository.save(dh);

        String msg = "THANH_CONG".equals(txStatus)
                ? "Thanh toán thử nghiệm thành công cho đơn " + dh.getMadon() + "."
                : "THAT_BAI".equals(txStatus)
                ? "Giao dịch thanh toán thử nghiệm thất bại. Bạn có thể thử thanh toán lại."
                : "Đã ghi nhận phương thức thanh toán khi nhận hàng (COD).";
        return buildPaymentResponse(dh, savedTx, false, msg);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getOrderPaymentDetails(String authHeader, String maTraCuu, String maDon) {
        DonHang dh = donHangRepository.findByMadonIgnoreCase(maDon.trim())
                .orElseThrow(() -> NghiepVuException.notFound("Không tìm thấy đơn hàng " + maDon + "."));
        quyenTruyCapService.kiemTra(authHeader, maTraCuu, dh);
        List<ThanhToan> history = thanhToanRepository.findByMadonhangOrderByThoigianthanhtoanDescMathanhtoanDesc(dh.getMadonhang());
        ThanhToan latest = history.isEmpty() ? null : history.get(0);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("madon", dh.getMadon());
        res.put("tongtien", dh.getTongtien());
        res.put("trangthaithanhtoan", dh.getTrangthaithanhtoan());
        res.put("trangthaidon", dh.getTrangthaidon());
        res.put("magiaodich", latest != null ? latest.getMagiaodich() : "");
        res.put("phuongthuc", latest != null ? latest.getPhuongthuc() : "");
        res.put("trangthai", latest != null ? latest.getTrangthai() : "");
        res.put("giaoDichMoiNhat", latest);
        res.put("lichSuGiaoDich", history);
        return res;
    }

    public boolean isValidMethod(String method) {
        return VALID_METHODS.contains(method);
    }

    // HN5-1253: Lưu phương thức COD ngay khi đặt hàng để nhân viên tra cứu được
    @Transactional
    public void recordCodOnPlacement(DonHang dh) {
        ThanhToan tx = new ThanhToan();
        tx.setMadonhang(dh.getMadonhang());
        tx.setMagiaodich(generateTransactionCode("COD", dh.getMadon()));
        tx.setPhuongthuc("COD");
        tx.setSotien(dh.getTongtien() == null ? BigDecimal.ZERO : dh.getTongtien());
        tx.setTrangthai("CHO_XU_LY");
        tx.setGhichu("Đơn hàng thanh toán khi nhận hàng (COD).");
        thanhToanRepository.save(tx);
    }

    // Giao thành công đồng nghĩa đã thu tiền COD: chốt giao dịch COD đang chờ
    @Transactional
    public void completePendingCod(DonHang dh) {
        thanhToanRepository.findByMadonhangOrderByThoigianthanhtoanDescMathanhtoanDesc(dh.getMadonhang()).stream()
                .filter(tx -> "COD".equals(tx.getPhuongthuc()) && "CHO_XU_LY".equals(tx.getTrangthai()))
                .findFirst()
                .ifPresent(tx -> {
                    tx.setTrangthai("THANH_CONG");
                    tx.setThoigianthanhtoan(LocalDateTime.now());
                    thanhToanRepository.save(tx);
                });
    }

    private String generateTransactionCode(String method, String maDon) {
        String prefix = "COD".equals(method) ? "COD" : "SANDBOX_THE".equals(method) ? "CARD" : "SBX";
        String candidate;
        do {
            int suffix = 100000 + secureRandom.nextInt(900000);
            candidate = prefix + "-" + maDon + "-" + suffix;
        } while (thanhToanRepository.existsByMagiaodich(candidate));
        return candidate;
    }

    private Map<String, Object> buildPaymentResponse(DonHang dh, ThanhToan tx, boolean idempotentReplay, String message) {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("message", message);
        res.put("madon", dh.getMadon());
        res.put("mathanhtoan", tx.getMathanhtoan());
        res.put("magiaodich", tx.getMagiaodich());
        res.put("phuongthuc", tx.getPhuongthuc());
        res.put("sotien", tx.getSotien());
        res.put("trangthai", tx.getTrangthai());
        res.put("trangthaithanhtoan", dh.getTrangthaithanhtoan());
        res.put("thoigianthanhtoan", tx.getThoigianthanhtoan());
        res.put("idempotentReplay", idempotentReplay);
        return res;
    }
}
