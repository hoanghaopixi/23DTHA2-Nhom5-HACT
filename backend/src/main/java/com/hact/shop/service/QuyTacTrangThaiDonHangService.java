package com.hact.shop.service;

import com.hact.shop.entity.DonHang;
import com.hact.shop.exception.NghiepVuException;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

// HN5-1185: Máy trạng thái (State Machine) kiểm soát quy tắc chuyển trạng thái đơn hàng đa kênh
@Service
public class QuyTacTrangThaiDonHangService {
    private static final String CANCEL_NOTE_PREFIX = "[Lý do hủy] ";
    private static final String STAFF_NOTE_PREFIX = "[Ghi chú xử lý] ";

    private static final Set<String> KNOWN_STATUSES = Set.of(
            "CHO_XAC_NHAN", "DA_XAC_NHAN", "DANG_GIAO", "GIAO_THANH_CONG", "DA_HUY"
    );

    private static final Map<String, List<String>> ALLOWED_TRANSITIONS = Map.of(
            "CHO_XAC_NHAN", List.of("DA_XAC_NHAN", "DA_HUY"),
            "DA_XAC_NHAN", List.of("DANG_GIAO", "DA_HUY"),
            "DANG_GIAO", List.of("GIAO_THANH_CONG", "DA_HUY"),
            "GIAO_THANH_CONG", List.of(),
            "DA_HUY", List.of()
    );

    public String normalizeAndValidateTarget(String currentStatusRaw, String nextStatusRaw) {
        if (nextStatusRaw == null || nextStatusRaw.isBlank()) {
            throw NghiepVuException.badRequest("Vui lòng cung cấp trạng thái đơn hàng cần cập nhật.");
        }
        String target = nextStatusRaw.trim().toUpperCase(Locale.ROOT);
        if (!KNOWN_STATUSES.contains(target)) {
            throw NghiepVuException.badRequest("Trạng thái đơn hàng không hợp lệ: " + nextStatusRaw);
        }

        String current = currentStatusRaw == null || currentStatusRaw.isBlank()
                ? "CHO_XAC_NHAN"
                : currentStatusRaw.trim().toUpperCase(Locale.ROOT);

        if (current.equals(target)) {
            throw NghiepVuException.badRequest(
                    "Đơn hàng hiện đã ở trạng thái " + formatStatusLabel(current) + ".");
        }

        List<String> allowed = ALLOWED_TRANSITIONS.getOrDefault(current, List.of());
        if (allowed.isEmpty()) {
            throw NghiepVuException.badRequest(
                    "Đơn hàng đã ở trạng thái kết thúc (" + formatStatusLabel(current)
                            + "), không thể chuyển trạng thái tiếp.");
        }
        if (!allowed.contains(target)) {
            String allowedLabels = String.join(" hoặc ",
                    allowed.stream().map(this::formatStatusLabel).toList());
            throw NghiepVuException.badRequest(
                    "Không thể chuyển trực tiếp từ \"" + formatStatusLabel(current)
                            + "\" sang \"" + formatStatusLabel(target)
                            + "\" (chỉ được chuyển sang: " + allowedLabels + ").");
        }
        return target;
    }

    public void applyTransition(DonHang donHang, String validatedTargetStatus, String noteOrReason) {
        donHang.setTrangthaidon(validatedTargetStatus);
        if ("GIAO_THANH_CONG".equals(validatedTargetStatus)) {
            donHang.setTrangthaithanhtoan("DA_THANH_TOAN");
        }
        if (noteOrReason != null && !noteOrReason.isBlank()) {
            // HN5-1254: Nối thêm thay vì ghi đè để giữ ghi chú của khách
            String prefix = "DA_HUY".equals(validatedTargetStatus) ? CANCEL_NOTE_PREFIX : STAFF_NOTE_PREFIX;
            String existing = donHang.getGhichu();
            donHang.setGhichu((existing == null || existing.isBlank() ? "" : existing.trim() + "\n")
                    + prefix + noteOrReason.trim());
        }
        donHang.setNgaycapnhat(LocalDateTime.now());
    }

    public static Optional<String> extractCancelReason(String ghichu) {
        int at = ghichu == null ? -1 : ghichu.lastIndexOf(CANCEL_NOTE_PREFIX);
        return at < 0 ? Optional.empty() : Optional.of(ghichu.substring(at + CANCEL_NOTE_PREFIX.length()).trim());
    }

    public String formatStatusLabel(String status) {
        return switch (status) {
            case "CHO_XAC_NHAN" -> "Chờ xác nhận";
            case "DA_XAC_NHAN" -> "Đã xác nhận";
            case "DANG_GIAO" -> "Đang giao";
            case "GIAO_THANH_CONG" -> "Giao thành công";
            case "DA_HUY" -> "Đã hủy";
            default -> status;
        };
    }
}
