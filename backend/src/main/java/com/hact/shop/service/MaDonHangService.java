package com.hact.shop.service;

import com.hact.shop.entity.DonHang;
import com.hact.shop.repository.DonHangRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

// HN5-1187: Sinh mã đơn nội bộ tăng dần (HACT-XXXX) và gắn nguồn WEBSITE cho đơn đặt mới
@Service
public class MaDonHangService {
    // Đơn đầu tiên (madonhang = 1) có mã HACT-1024
    private static final long CODE_OFFSET = 1023L;
    private final DonHangRepository donHangRepository;

    public MaDonHangService(DonHangRepository donHangRepository) {
        this.donHangRepository = donHangRepository;
    }

    // HN5-1246: Mã đơn suy ra từ khóa tự tăng madonhang nên các transaction đồng thời không thể nhận trùng mã
    @Transactional
    public DonHang saveWithNewCode(DonHang donHang) {
        donHang.setMadon("TMP-" + UUID.randomUUID().toString().replace("-", "").substring(0, 24));
        DonHang saved = donHangRepository.saveAndFlush(donHang);

        long candidate = CODE_OFFSET + saved.getMadonhang();
        while (donHangRepository.findByMadon("HACT-" + candidate).isPresent()) {
            candidate++;
        }
        saved.setMadon("HACT-" + candidate);
        return donHangRepository.saveAndFlush(saved);
    }

    public void stampWebsiteOrigin(DonHang donHang) {
        donHang.setNguonban("WEBSITE");
        donHang.setCachghinhan("WEBSITE");
        donHang.setMadonngoai(null);
        donHang.setTrangthaidon("CHO_XAC_NHAN");
        donHang.setDahoanton(false);
        LocalDateTime now = LocalDateTime.now();
        if (donHang.getNgaydat() == null) {
            donHang.setNgaydat(now);
        }
        donHang.setNgaycapnhat(now);
    }
}
