package com.hact.shop.service;

import com.hact.shop.entity.DonHang;
import com.hact.shop.repository.LichSuTonKhoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

// HN5-1072: Điều phối vòng đời trừ và hoàn tồn kho theo đơn hàng trên mọi kênh bán (chống trừ kép & hoàn kép)
@Service
public class TonKhoDonHangCoordinator {
    private static final Set<String> STOCK_COMMITTED_STATES =
            Set.of("DA_XAC_NHAN", "DANG_GIAO", "GIAO_THANH_CONG");

    private final TonKhoTruDonHangService truService;
    private final TonKhoHoanDonHangService hoanService;
    private final LichSuTonKhoRepository lichSuRepository;

    public TonKhoDonHangCoordinator(
            TonKhoTruDonHangService truService,
            TonKhoHoanDonHangService hoanService,
            LichSuTonKhoRepository lichSuRepository) {
        this.truService = truService;
        this.hoanService = hoanService;
        this.lichSuRepository = lichSuRepository;
    }

    public boolean requiresImmediateDeduction(String initialStatus) {
        return initialStatus != null && STOCK_COMMITTED_STATES.contains(initialStatus.toUpperCase());
    }

    @Transactional(rollbackFor = Exception.class)
    public boolean ensureDeducted(DonHang donHang, String actorName, String reasonNote) {
        if (donHang.getMadonhang() != null
                && lichSuRepository.existsByMadonhangAndLoai(donHang.getMadonhang(), "TRU_DON_HANG")) {
            return false;
        }
        truService.deductStockForOrder(donHang, actorName, reasonNote);
        return true;
    }

    @Transactional(rollbackFor = Exception.class)
    public boolean ensureRestoredIfPreviouslyDeducted(
            DonHang donHang,
            String previousStatus,
            String actorName,
            String reasonNote) {
        if (Boolean.TRUE.equals(donHang.getDahoanton())) {
            return false;
        }
        if (donHang.getMadonhang() != null
                && lichSuRepository.existsByMadonhangAndLoai(donHang.getMadonhang(), "HOAN_HUY_DON")) {
            donHang.setDahoanton(true);
            return false;
        }
        boolean wasCommittedState = previousStatus != null && STOCK_COMMITTED_STATES.contains(previousStatus.toUpperCase());
        boolean hasDeductLog = donHang.getMadonhang() != null
                && lichSuRepository.existsByMadonhangAndLoai(donHang.getMadonhang(), "TRU_DON_HANG");

        if (!wasCommittedState && !hasDeductLog) {
            // Đơn hủy ngay từ CHO_XAC_NHAN khi chưa từng trừ tồn -> không cộng thừa hàng vào kho
            return false;
        }
        return hoanService.restoreStockOnCancel(donHang, actorName, reasonNote);
    }
}
