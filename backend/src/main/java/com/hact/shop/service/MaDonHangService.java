package com.hact.shop.service;

import com.hact.shop.entity.DonHang;
import com.hact.shop.repository.DonHangRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

// HN5-1187: Sinh mã đơn nội bộ tuần tự an toàn luồng (HACT-XXXX) và gắn nguồn WEBSITE cho đơn đặt mới
@Service
public class MaDonHangService {
    private static final long BASE_SEQUENCE = 1024L;
    private final DonHangRepository donHangRepository;

    public MaDonHangService(DonHangRepository donHangRepository) {
        this.donHangRepository = donHangRepository;
    }

    public synchronized String nextOrderCode() {
        List<String> existingCodes = donHangRepository.findAllInternalOrderCodes();
        long maxNumber = BASE_SEQUENCE - 1;
        for (String code : existingCodes) {
            if (code == null || !code.startsWith("HACT-")) continue;
            try {
                long num = Long.parseLong(code.substring(5).trim());
                if (num > maxNumber) {
                    maxNumber = num;
                }
            } catch (NumberFormatException ignored) {
                // bỏ qua mã không theo hậu tố số
            }
        }
        long candidate = maxNumber + 1;
        String next = "HACT-" + candidate;
        while (donHangRepository.findByMadonIgnoreCase(next).isPresent()) {
            candidate++;
            next = "HACT-" + candidate;
        }
        return next;
    }

    public void stampWebsiteOrigin(DonHang donHang) {
        if (donHang.getMadon() == null || donHang.getMadon().isBlank()) {
            donHang.setMadon(nextOrderCode());
        }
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
