package com.hact.shop.service;

import com.hact.shop.entity.BienTheSanPham;
import com.hact.shop.entity.ChiTietDonHang;
import com.hact.shop.entity.DonHang;
import com.hact.shop.entity.LichSuTonKho;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.BienTheSanPhamRepository;
import com.hact.shop.repository.LichSuTonKhoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

// HN5-1165: Giao dịch trừ tồn kho nguyên tử khi xác nhận đơn — hoàn tác toàn bộ nếu bất kỳ dòng nào thiếu hàng
@Service
public class TonKhoTruDonHangService {
    private final BienTheSanPhamRepository bienTheRepository;
    private final LichSuTonKhoRepository lichSuTonKhoRepository;

    public TonKhoTruDonHangService(
            BienTheSanPhamRepository bienTheRepository,
            LichSuTonKhoRepository lichSuTonKhoRepository) {
        this.bienTheRepository = bienTheRepository;
        this.lichSuTonKhoRepository = lichSuTonKhoRepository;
    }

    @Transactional(rollbackFor = Exception.class)
    public void deductStockForOrder(DonHang donHang, String actorName, String reasonNote) {
        List<ChiTietDonHang> rawLines = donHang.getChitiet();
        if (rawLines == null || rawLines.isEmpty()) {
            throw NghiepVuException.badRequest("Đơn hàng " + donHang.getMadon() + " không có dòng sản phẩm nào để trừ tồn.");
        }

        // Gộp số lượng theo mabienthe và sắp xếp tăng dần để tránh Deadlock khi khóa nhiều dòng SKU
        TreeMap<Long, Integer> qtyByVariantId = new TreeMap<>();
        Map<Long, String> skuByVariantId = new HashMap<>();
        for (ChiTietDonHang ct : rawLines) {
            if (ct.getMabienthe() == null || ct.getSoluong() == null || ct.getSoluong() <= 0) {
                throw NghiepVuException.badRequest("Dòng sản phẩm trong đơn " + donHang.getMadon() + " không hợp lệ.");
            }
            qtyByVariantId.merge(ct.getMabienthe(), ct.getSoluong(), Integer::sum);
            skuByVariantId.put(ct.getMabienthe(), ct.getMasku());
        }

        // Bước 1: Khóa PESSIMISTIC_WRITE toàn bộ SKU và kiểm tra đủ tồn kho trước khi trừ
        Map<Long, BienTheSanPham> lockedVariants = new LinkedHashMap<>();
        for (Map.Entry<Long, Integer> entry : qtyByVariantId.entrySet()) {
            Long variantId = entry.getKey();
            int required = entry.getValue();
            BienTheSanPham bt = bienTheRepository.findByIdForUpdate(variantId)
                    .orElseThrow(() -> NghiepVuException.badRequest(
                            "Không tìm thấy biến thể SKU " + skuByVariantId.getOrDefault(variantId, String.valueOf(variantId))
                    ));
            int available = bt.getSoluongton() == null ? 0 : bt.getSoluongton();
            if (available < required) {
                throw NghiepVuException.badRequest(
                        "Không đủ tồn kho cho SKU " + bt.getMasku() + " (cần " + required + ", kho chỉ còn " + available + "). Giao dịch đã hoàn tác."
                );
            }
            lockedVariants.put(variantId, bt);
        }

        // Bước 2: Cập nhật tồn kho, trạng thái HET_HANG và ghi nhật ký TRU_DON_HANG
        String performer = (actorName == null || actorName.isBlank()) ? "Hệ thống HACT" : actorName.trim();
        String note = (reasonNote == null || reasonNote.isBlank())
                ? "Trừ tồn kho khi xác nhận đơn " + donHang.getMadon()
                : reasonNote.trim();

        for (Map.Entry<Long, BienTheSanPham> entry : lockedVariants.entrySet()) {
            Long variantId = entry.getKey();
            BienTheSanPham bt = entry.getValue();
            int deductQty = qtyByVariantId.get(variantId);
            int before = bt.getSoluongton() == null ? 0 : bt.getSoluongton();
            int after = before - deductQty;

            bt.setSoluongton(after);
            if (!"NGUNG_BAN".equalsIgnoreCase(bt.getTrangthai())) {
                bt.setTrangthai(after > 0 ? "DANG_BAN" : "HET_HANG");
            }
            bienTheRepository.save(bt);

            LichSuTonKho logRow = new LichSuTonKho();
            logRow.setMabienthe(bt.getMabienthe());
            logRow.setMadonhang(donHang.getMadonhang());
            logRow.setLoai("TRU_DON_HANG");
            logRow.setSoluongthaydoi(-deductQty);
            logRow.setTontruoc(before);
            logRow.setTonsau(after);
            logRow.setNguoilam(performer);
            logRow.setGhichu(note);
            lichSuTonKhoRepository.save(logRow);
        }
    }
}
