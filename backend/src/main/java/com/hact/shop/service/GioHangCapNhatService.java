package com.hact.shop.service;

import com.hact.shop.entity.BienTheSanPham;
import com.hact.shop.entity.ChiTietGioHang;
import com.hact.shop.entity.GioHang;
import com.hact.shop.entity.NguoiDung;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.ChiTietGioHangRepository;
import com.hact.shop.repository.GioHangRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

// HN5-1126: Sửa số lượng biến thể trong giỏ hàng và tính lại thành tiền từ giá hiện hành
@Service
public class GioHangCapNhatService {
    private final GioHangRepository gioHangRepository;
    private final ChiTietGioHangRepository chiTietGioHangRepository;
    private final GioHangCommandService gioHangCommandService;

    public GioHangCapNhatService(
            GioHangRepository gioHangRepository,
            ChiTietGioHangRepository chiTietGioHangRepository,
            GioHangCommandService gioHangCommandService) {
        this.gioHangRepository = gioHangRepository;
        this.chiTietGioHangRepository = chiTietGioHangRepository;
        this.gioHangCommandService = gioHangCommandService;
    }

    @Transactional
    public Map<String, Object> updateQuantity(String authHeader, String idOrSku, Map<String, Object> body) {
        NguoiDung user = gioHangCommandService.requireAuthenticatedUser(authHeader);
        int nextQty = gioHangCommandService.parsePositiveQuantity(
                body.getOrDefault("soluong", body.get("quantity"))
        );

        BienTheSanPham bt = gioHangCommandService.resolveVariantByIdOrSku(idOrSku);
        gioHangCommandService.validateSellableVariant(bt);

        int available = bt.getSoluongton() == null ? 0 : bt.getSoluongton();
        if (nextQty > available) {
            throw NghiepVuException.badRequest(
                    "Số lượng yêu cầu vượt quá tồn kho hiện tại (" + bt.getMasku() + " chỉ còn " + available + " sản phẩm)."
            );
        }

        GioHang cart = gioHangCommandService.getOrCreateCart(user.getManguoidung());
        ChiTietGioHang line = chiTietGioHangRepository
                .findByGiohang_MagiohangAndMabienthe(cart.getMagiohang(), bt.getMabienthe())
                .orElseGet(() -> {
                    ChiTietGioHang created = new ChiTietGioHang();
                    created.setGiohang(cart);
                    created.setMabienthe(bt.getMabienthe());
                    return created;
                });

        line.setSoluong(nextQty);
        chiTietGioHangRepository.save(line);

        cart.setNgaycapnhat(LocalDateTime.now());
        gioHangRepository.save(cart);

        List<ChiTietGioHang> rows = chiTietGioHangRepository
                .findByGiohang_MagiohangOrderByMachitietgiohangAsc(cart.getMagiohang());
        Map<String, Object> res = gioHangCommandService.buildCartPayload(cart.getMagiohang(), rows);
        res.put("message", "Đã cập nhật số lượng " + bt.getMasku() + " thành " + nextQty + ".");
        return res;
    }
}
