package com.hact.shop.service;

import com.hact.shop.entity.ChiTietDonHang;
import com.hact.shop.entity.DonHang;
import com.hact.shop.entity.NguoiDung;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.DonHangRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;

// HN5-1181: Dịch vụ tìm kiếm và lọc đơn hàng đa kênh theo từ khóa, nguồn bán, trạng thái, thanh toán và khoảng ngày
@Service
public class TimKiemDonHangService {
    private final DonHangRepository donHangRepository;
    private final ChongTrungDonNgoaiService chongTrungService;
    private final LichSuMuaHangService lichSuMuaHangService;
    private final SessionService sessionService;

    public TimKiemDonHangService(
            DonHangRepository donHangRepository,
            ChongTrungDonNgoaiService chongTrungService,
            LichSuMuaHangService lichSuMuaHangService,
            SessionService sessionService) {
        this.donHangRepository = donHangRepository;
        this.chongTrungService = chongTrungService;
        this.lichSuMuaHangService = lichSuMuaHangService;
        this.sessionService = sessionService;
    }

    @Transactional(readOnly = true)
    public List<DonHang> searchOrders(
            String authHeader,
            String q,
            String nguonBan,
            String trangThai,
            String thanhToan,
            String tuNgay,
            String denNgay) {
        NguoiDung actor = sessionService.resolveUser(authHeader)
                .orElseThrow(() -> NghiepVuException.unauthorized("Vui lòng đăng nhập cổng quản trị."));
        if (!sessionService.hasRole(actor, "QUAN_TRI", "NHAN_VIEN")) {
            throw NghiepVuException.forbidden("Chỉ Nhân viên và Quản trị viên được phép tra cứu đơn hàng đa kênh.");
        }

        String keyword = normalize(q);
        String channelFilter = normalizeEnum(nguonBan);
        if (!channelFilter.isEmpty()) {
            String mapped = chongTrungService.normalizeChannel(channelFilter);
            channelFilter = mapped.isEmpty() ? channelFilter : mapped;
        }
        String statusFilter = normalizeEnum(trangThai);
        String paymentFilter = normalizeEnum(thanhToan);

        LocalDateTime startDt = parseDateBound(tuNgay, false);
        LocalDateTime endDt = parseDateBound(denNgay, true);
        if (startDt != null && endDt != null && startDt.isAfter(endDt)) {
            throw NghiepVuException.badRequest("Ngày bắt đầu tìm kiếm không được lớn hơn ngày kết thúc.");
        }

        final String finalChannel = channelFilter;
        final String finalStatus = statusFilter;
        final String finalPayment = paymentFilter;

        List<DonHang> matched = donHangRepository.findAllByOrderByNgaydatDesc().stream()
                .filter(dh -> finalChannel.isEmpty() || finalChannel.equalsIgnoreCase(dh.getNguonban()))
                .filter(dh -> finalStatus.isEmpty() || finalStatus.equalsIgnoreCase(dh.getTrangthaidon()))
                .filter(dh -> finalPayment.isEmpty() || finalPayment.equalsIgnoreCase(dh.getTrangthaithanhtoan()))
                .filter(dh -> startDt == null || (dh.getNgaydat() != null && !dh.getNgaydat().isBefore(startDt)))
                .filter(dh -> endDt == null || (dh.getNgaydat() != null && !dh.getNgaydat().isAfter(endDt)))
                .filter(dh -> keyword.isEmpty() || matchesKeyword(dh, keyword))
                .toList();

        return lichSuMuaHangService.enrichOrders(matched);
    }

    private boolean matchesKeyword(DonHang dh, String kw) {
        if (contains(dh.getMadon(), kw)
                || contains(dh.getMadonngoai(), kw)
                || contains(dh.getTenkhachhang(), kw)
                || contains(dh.getSodienthoai(), kw)
                || contains(dh.getDiachigiaohang(), kw)
                || contains(dh.getNguonban(), kw)) {
            return true;
        }
        if (dh.getChitiet() != null) {
            for (ChiTietDonHang ct : dh.getChitiet()) {
                if (contains(ct.getMasku(), kw) || contains(ct.getTensanpham(), kw)) {
                    return true;
                }
            }
        }
        return false;
    }

    private boolean contains(String field, String lowerKeyword) {
        return field != null && field.toLowerCase(Locale.ROOT).contains(lowerKeyword);
    }

    private String normalize(String raw) {
        return raw == null ? "" : raw.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizeEnum(String raw) {
        if (raw == null) return "";
        String trimmed = raw.trim().toUpperCase(Locale.ROOT);
        return "ALL".equals(trimmed) ? "" : trimmed;
    }

    private LocalDateTime parseDateBound(String rawDate, boolean endOfDay) {
        if (rawDate == null || rawDate.isBlank()) return null;
        try {
            LocalDate d = LocalDate.parse(rawDate.trim());
            return endOfDay ? d.atTime(LocalTime.MAX) : d.atStartOfDay();
        } catch (DateTimeParseException ex) {
            throw NghiepVuException.badRequest("Định dạng ngày lọc không hợp lệ (cần YYYY-MM-DD): " + rawDate);
        }
    }
}
