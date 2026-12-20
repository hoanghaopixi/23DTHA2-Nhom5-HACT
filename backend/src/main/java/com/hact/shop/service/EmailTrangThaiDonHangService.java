package com.hact.shop.service;

import com.hact.shop.entity.ChiTietDonHang;
import com.hact.shop.entity.DonHang;
import com.hact.shop.entity.NguoiDung;
import com.hact.shop.entity.ThongBaoDonHang;
import com.hact.shop.repository.NguoiDungRepository;
import com.hact.shop.repository.ThongBaoDonHangRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Collectors;

// HN5-1191: Dịch vụ tạo và gửi email trạng thái đơn hàng theo mẫu chuẩn HN5-1190, chống gửi trùng lặp
@Service
public class EmailTrangThaiDonHangService {
    private static final Logger log = LoggerFactory.getLogger(EmailTrangThaiDonHangService.class);
    private static final DateTimeFormatter DT_FMT = DateTimeFormatter.ofPattern("HH:mm '·' dd/MM/yyyy");

    private final ThongBaoDonHangRepository thongBaoRepository;
    private final NguoiDungRepository nguoiDungRepository;

    public EmailTrangThaiDonHangService(
            ThongBaoDonHangRepository thongBaoRepository,
            NguoiDungRepository nguoiDungRepository) {
        this.thongBaoRepository = thongBaoRepository;
        this.nguoiDungRepository = nguoiDungRepository;
    }

    @Transactional
    public Optional<ThongBaoDonHang> notifyOrderStatus(DonHang donHang, String explicitEmail) {
        if (donHang == null || donHang.getMadonhang() == null || donHang.getTrangthaidon() == null) {
            return Optional.empty();
        }

        String status = donHang.getTrangthaidon().trim().toUpperCase(Locale.ROOT);
        // Chống gửi trùng thông báo cho cùng một đơn ở cùng một mốc trạng thái
        if (thongBaoRepository.existsByMadonhangAndTrangthaidon(donHang.getMadonhang(), status)) {
            log.debug("Skipped duplicate notification for order {} status {}", donHang.getMadon(), status);
            return Optional.empty();
        }

        Optional<String> recipientOpt = resolveRecipientEmail(donHang, explicitEmail);
        if (recipientOpt.isEmpty()) {
            log.debug("No recipient email associated with order {} — skipped notification", donHang.getMadon());
            return Optional.empty();
        }

        String emailNhan = recipientOpt.get();
        String tieuDe = buildSubject(donHang.getMadon(), status);
        String noiDung = buildBody(donHang, status);

        ThongBaoDonHang tb = new ThongBaoDonHang();
        tb.setMadonhang(donHang.getMadonhang());
        tb.setManguoidung(donHang.getManguoidung());
        tb.setEmailnhan(emailNhan);
        tb.setTieude(tieuDe);
        tb.setNoidung(noiDung);
        tb.setTrangthaidon(status);
        tb.setDagui(true);
        tb.setNgaygui(LocalDateTime.now());

        ThongBaoDonHang saved = thongBaoRepository.save(tb);
        log.info("[ORDER-EMAIL] Sent '{}' to {} (orderId={}, status={})",
                tieuDe, emailNhan, donHang.getMadonhang(), status);
        return Optional.of(saved);
    }

    private Optional<String> resolveRecipientEmail(DonHang donHang, String explicitEmail) {
        if (explicitEmail != null && !explicitEmail.isBlank() && explicitEmail.contains("@")) {
            return Optional.of(explicitEmail.trim().toLowerCase(Locale.ROOT));
        }
        if (donHang.getManguoidung() != null) {
            Optional<NguoiDung> userOpt = nguoiDungRepository.findById(donHang.getManguoidung());
            if (userOpt.isPresent() && userOpt.get().getEmail() != null && !userOpt.get().getEmail().isBlank()) {
                return Optional.of(userOpt.get().getEmail().trim().toLowerCase(Locale.ROOT));
            }
        }
        return Optional.empty();
    }

    private String buildSubject(String maDon, String status) {
        return switch (status) {
            case "CHO_XAC_NHAN" -> "[HACT] Đã tiếp nhận đơn hàng " + maDon;
            case "DA_XAC_NHAN" -> "[HACT] Đơn hàng " + maDon + " đã được xác nhận";
            case "DANG_GIAO" -> "[HACT] Đơn hàng " + maDon + " đang trên đường giao đến bạn";
            case "GIAO_THANH_CONG" -> "[HACT] Giao thành công đơn hàng " + maDon + " — Cảm ơn bạn!";
            case "DA_HUY" -> "[HACT] Thông báo hủy đơn hàng " + maDon;
            default -> "[HACT] Cập nhật trạng thái đơn hàng " + maDon;
        };
    }

    private String mapStatusLabel(String status) {
        return switch (status) {
            case "CHO_XAC_NHAN" -> "Chờ xác nhận";
            case "DA_XAC_NHAN" -> "Đã xác nhận";
            case "DANG_GIAO" -> "Đang giao hàng";
            case "GIAO_THANH_CONG" -> "Giao thành công";
            case "DA_HUY" -> "Đã hủy";
            default -> status;
        };
    }

    private String mapPaymentLabel(String payStatus) {
        if ("DA_THANH_TOAN".equalsIgnoreCase(payStatus)) return "Đã thanh toán";
        if ("THAT_BAI".equalsIgnoreCase(payStatus)) return "Thanh toán thất bại";
        return "Chưa thanh toán";
    }

    private String formatVnd(BigDecimal amount) {
        BigDecimal safe = amount == null ? BigDecimal.ZERO : amount;
        NumberFormat nf = NumberFormat.getInstance(Locale.forLanguageTag("vi-VN"));
        return nf.format(safe.longValue()) + " ₫";
    }

    private String buildBody(DonHang dh, String status) {
        String tenKhach = dh.getTenkhachhang() == null ? "Quý khách" : dh.getTenkhachhang();
        String trangThai = mapStatusLabel(status);
        String tongTien = formatVnd(dh.getTongtien());
        String ngayDat = dh.getNgaydat() != null ? dh.getNgaydat().format(DT_FMT) : "";
        String capNhat = (dh.getNgaycapnhat() != null ? dh.getNgaycapnhat() : LocalDateTime.now()).format(DT_FMT);
        String linkTheoDoi = "http://localhost:5173/don-hang/" + dh.getMadon();

        List<ChiTietDonHang> lines = dh.getChitiet();
        String dsSanPham = (lines == null || lines.isEmpty())
                ? "Theo chi tiết đơn hàng " + dh.getMadon()
                : lines.stream()
                        .map(ct -> String.format("- %s (%s / %s) × %d — %s",
                                ct.getTensanpham(), ct.getMausac(), ct.getKichco(),
                                ct.getSoluong(), formatVnd(ct.getThanhtien())))
                        .collect(Collectors.joining("\n"));

        String intro = switch (status) {
            case "CHO_XAC_NHAN" -> "HACT. đã tiếp nhận đơn hàng của bạn và đang kiểm tra tồn kho trước khi đóng gói.";
            case "DA_XAC_NHAN" -> "Đơn hàng của bạn đã được xác nhận và đang được chuẩn bị tại kho HACT.";
            case "DANG_GIAO" -> "Kiện hàng của bạn đã được bàn giao cho đơn vị vận chuyển và đang trên đường giao đến địa chỉ nhận hàng.";
            case "GIAO_THANH_CONG" -> "Đơn hàng của bạn đã được giao thành công. HACT. hỗ trợ đổi trả trong 7 ngày với sản phẩm còn nguyên tem mác.";
            case "DA_HUY" -> "Đơn hàng của bạn đã chuyển sang trạng thái Đã hủy. Lý do: "
                    + QuyTacTrangThaiDonHangService.extractCancelReason(dh.getGhichu()).orElse("Theo yêu cầu xử lý đơn hàng.");
            default -> "Trạng thái đơn hàng của bạn vừa được cập nhật.";
        };

        return String.format(
                "Xin chào %s,\n\n%s\n\n" +
                "• Mã đơn hàng: %s\n" +
                "• Trạng thái: %s\n" +
                "• Tổng thanh toán: %s (%s)\n" +
                "• Địa chỉ nhận hàng: %s\n" +
                "• Thời gian đặt: %s | Cập nhật: %s\n\n" +
                "Chi tiết sản phẩm:\n%s\n\n" +
                "Theo dõi tiến trình đơn hàng tại: %s\n" +
                "Trân trọng,\nĐội ngũ HACT. (Hotline: 0989 491 137)",
                tenKhach, intro, dh.getMadon(), trangThai, tongTien,
                mapPaymentLabel(dh.getTrangthaithanhtoan()),
                dh.getDiachigiaohang() == null ? "—" : dh.getDiachigiaohang(),
                ngayDat, capNhat, dsSanPham, linkTheoDoi
        );
    }
}
