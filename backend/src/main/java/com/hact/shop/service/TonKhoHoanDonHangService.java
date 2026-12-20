package com.hact.shop.service;

import com.hact.shop.entity.BienTheSanPham;
import com.hact.shop.entity.ChiTietDonHang;
import com.hact.shop.entity.DonHang;
import com.hact.shop.entity.LichSuTonKho;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.BienTheSanPhamRepository;
import com.hact.shop.repository.DonHangRepository;
import com.hact.shop.repository.LichSuTonKhoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

// HN5-1166: Xử lý hoàn trả tồn kho khi hủy đơn đã xác nhận — chặn cộng tồn lặp khi gửi lại yêu cầu nhiều lần
@Service
public class TonKhoHoanDonHangService {
    private final BienTheSanPhamRepository bienTheRepository;
    private final LichSuTonKhoRepository lichSuTonKhoRepository;
    private final DonHangRepository donHangRepository;

    public TonKhoHoanDonHangService(
            BienTheSanPhamRepository bienTheRepository,
            LichSuTonKhoRepository lichSuTonKhoRepository,
            DonHangRepository donHangRepository) {
        this.bienTheRepository = bienTheRepository;
        this.lichSuTonKhoRepository = lichSuTonKhoRepository;
        this.donHangRepository = donHangRepository;
    }

    @Transactional(rollbackFor = Exception.class)
    public boolean restoreStockOnCancel(DonHang donHang, String actorName, String reasonNote) {
        if (Boolean.TRUE.equals(donHang.getDahoanton())) {
            // Đã hoàn tồn trước đó — tuyệt đối không cộng lặp
            return false;
        }

        List<ChiTietDonHang> lines = donHang.getChitiet();
        if (lines == null || lines.isEmpty()) {
            donHang.setDahoanton(true);
            donHangRepository.save(donHang);
            return false;
        }

        // Khóa các biến thể theo thứ tự mabienthe tăng dần để phòng tránh Deadlock
        TreeMap<Long, Integer> qtyByVariantId = new TreeMap<>();
        for (ChiTietDonHang ct : lines) {
            if (ct.getMabienthe() != null && ct.getSoluong() != null && ct.getSoluong() > 0) {
                qtyByVariantId.merge(ct.getMabienthe(), ct.getSoluong(), Integer::sum);
            }
        }

        String performer = (actorName == null || actorName.isBlank()) ? "Hệ thống HACT" : actorName.trim();
        String note = (reasonNote == null || reasonNote.isBlank())
                ? "Hoàn tồn kho khi hủy đơn " + donHang.getMadon()
                : reasonNote.trim();

        for (Map.Entry<Long, Integer> entry : qtyByVariantId.entrySet()) {
            BienTheSanPham bt = bienTheRepository.findByIdForUpdate(entry.getKey())
                    .orElseThrow(() -> NghiepVuException.notFound("Không tìm thấy biến thể ID " + entry.getKey() + " để hoàn tồn."));
            int restoreQty = entry.getValue();
            int before = bt.getSoluongton() == null ? 0 : bt.getSoluongton();
            int after = before + restoreQty;

            bt.setSoluongton(after);
            if ("HET_HANG".equalsIgnoreCase(bt.getTrangthai()) && after > 0) {
                bt.setTrangthai("DANG_BAN");
            }
            bienTheRepository.save(bt);

            LichSuTonKho logRow = new LichSuTonKho();
            logRow.setMabienthe(bt.getMabienthe());
            logRow.setMadonhang(donHang.getMadonhang());
            logRow.setLoai("HOAN_HUY_DON");
            logRow.setSoluongthaydoi(restoreQty);
            logRow.setTontruoc(before);
            logRow.setTonsau(after);
            logRow.setNguoilam(performer);
            logRow.setGhichu(note);
            lichSuTonKhoRepository.save(logRow);
        }

        donHang.setDahoanton(true);
        donHangRepository.save(donHang);
        return true;
    }
}
