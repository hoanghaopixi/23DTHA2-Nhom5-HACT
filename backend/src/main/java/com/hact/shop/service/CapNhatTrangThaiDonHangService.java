package com.hact.shop.service;

import com.hact.shop.repository.KhuyenMaiRepository;
import com.hact.shop.entity.DonHang;
import com.hact.shop.entity.NguoiDung;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.DonHangRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;

// HN5-1079: Dịch vụ cập nhật trạng thái đơn hàng đa kênh (phối hợp máy trạng thái, trừ/hoàn tồn kho nguyên tử & gửi email)
@Service
public class CapNhatTrangThaiDonHangService {
    private static final int MAX_NOTE_LENGTH = 200;

    private final DonHangRepository donHangRepository;
    private final QuyTacTrangThaiDonHangService quyTacService;
    private final TonKhoDonHangCoordinator tonKhoCoordinator;
    private final EmailTrangThaiDonHangService emailService;
    private final LichSuMuaHangService lichSuMuaHangService;
    private final SessionService sessionService;
    private final KhuyenMaiRepository khuyenMaiRepository;
    private final ThanhToanSandboxService thanhToanService;

    public CapNhatTrangThaiDonHangService(
            DonHangRepository donHangRepository,
            QuyTacTrangThaiDonHangService quyTacService,
            TonKhoDonHangCoordinator tonKhoCoordinator,
            EmailTrangThaiDonHangService emailService,
            LichSuMuaHangService lichSuMuaHangService,
            SessionService sessionService,
            KhuyenMaiRepository khuyenMaiRepository,
            ThanhToanSandboxService thanhToanService) {
        this.donHangRepository = donHangRepository;
        this.quyTacService = quyTacService;
        this.tonKhoCoordinator = tonKhoCoordinator;
        this.emailService = emailService;
        this.lichSuMuaHangService = lichSuMuaHangService;
        this.sessionService = sessionService;
        this.khuyenMaiRepository = khuyenMaiRepository;
        this.thanhToanService = thanhToanService;
    }

    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> updateOrderStatus(
            String authHeader,
            String maDon,
            String nextStatusRaw,
            String ghichu) {
        NguoiDung actor = sessionService.resolveUser(authHeader)
                .orElseThrow(() -> NghiepVuException.unauthorized("Vui lòng đăng nhập cổng quản trị."));
        if (!sessionService.hasRole(actor, "QUAN_TRI", "NHAN_VIEN")) {
            throw NghiepVuException.forbidden("Chỉ Nhân viên và Quản trị viên được phép cập nhật trạng thái đơn hàng.");
        }
        if (maDon == null || maDon.isBlank()) {
            throw NghiepVuException.badRequest("Thiếu mã đơn hàng cần cập nhật.");
        }

        if (ghichu != null && ghichu.trim().length() > MAX_NOTE_LENGTH) {
            throw NghiepVuException.badRequest("Ghi chú / lý do tối đa " + MAX_NOTE_LENGTH + " ký tự.");
        }

        // Khóa bi quan dòng đơn hàng để chống hai nhân viên xác nhận hoặc hủy cùng lúc
        DonHang dh = donHangRepository.findByMadonForUpdate(maDon.trim())
                .orElseThrow(() -> NghiepVuException.notFound("Không tìm thấy đơn hàng " + maDon + "."));

        String previousStatus = dh.getTrangthaidon();
        String targetStatus = quyTacService.normalizeAndValidateTarget(previousStatus, nextStatusRaw);

        boolean stockDeducted = false;
        boolean stockRestored = false;

        if ("DA_XAC_NHAN".equals(targetStatus)) {
            stockDeducted = tonKhoCoordinator.ensureDeducted(
                    dh,
                    actor.getHoten(),
                    "Trừ tồn kho khi xác nhận đơn " + dh.getMadon()
            );
        } else if ("DA_HUY".equals(targetStatus)) {
            // HN5-1255: Hoàn lượt mã giảm giá trước khi khóa SKU (cùng thứ tự khóa với lúc đặt hàng)
            if (dh.getMakhuyenmai() != null) {
                khuyenMaiRepository.restoreUsage(dh.getMakhuyenmai());
            }
            String cancelNote = (ghichu != null && !ghichu.isBlank())
                    ? "Hoàn tồn kho khi hủy đơn " + dh.getMadon() + " (" + ghichu.trim() + ")"
                    : "Hoàn tồn kho khi hủy đơn " + dh.getMadon();
            stockRestored = tonKhoCoordinator.ensureRestoredIfPreviouslyDeducted(
                    dh,
                    previousStatus,
                    actor.getHoten(),
                    cancelNote
            );
        }

        if ("GIAO_THANH_CONG".equals(targetStatus)
                && !"DA_THANH_TOAN".equalsIgnoreCase(dh.getTrangthaithanhtoan())) {
            thanhToanService.completePendingCod(dh);
        }

        quyTacService.applyTransition(dh, targetStatus, ghichu);
        DonHang saved = donHangRepository.saveAndFlush(dh);

        // Kích hoạt thông báo email trạng thái đơn cho khách hàng (HN5-1191 & HN5-1081)
        emailService.notifyOrderStatus(saved, null);

        DonHang enriched = lichSuMuaHangService.enrichSingleOrder(saved);
        String label = quyTacService.formatStatusLabel(targetStatus);
        String suffix = stockDeducted
                ? " (đã trừ tồn kho SKU)."
                : stockRestored
                ? " (đã hoàn lại tồn kho SKU)."
                : ".";

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Đã chuyển đơn hàng " + saved.getMadon() + " sang trạng thái " + label + suffix);
        response.put("madon", saved.getMadon());
        response.put("trangthaidon", saved.getTrangthaidon());
        response.put("trangthaithanhtoan", saved.getTrangthaithanhtoan());
        response.put("daTruTon", stockDeducted);
        response.put("daHoanTon", stockRestored);
        response.put("donHang", enriched);
        return response;
    }
}
