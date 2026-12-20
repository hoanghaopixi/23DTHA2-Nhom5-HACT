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
import java.util.Optional;

// HN5-1135: Xóa đúng dòng SKU hoặc làm trống giỏ hàng chỉ trong phạm vi khách hàng hiện tại
@Service
public class GioHangXoaService {
    private final GioHangRepository gioHangRepository;
    private final ChiTietGioHangRepository chiTietGioHangRepository;
    private final GioHangCommandService gioHangCommandService;

    public GioHangXoaService(
            GioHangRepository gioHangRepository,
            ChiTietGioHangRepository chiTietGioHangRepository,
            GioHangCommandService gioHangCommandService) {
        this.gioHangRepository = gioHangRepository;
        this.chiTietGioHangRepository = chiTietGioHangRepository;
        this.gioHangCommandService = gioHangCommandService;
    }

    @Transactional
    public Map<String, Object> removeLine(String authHeader, String idOrSku) {
        NguoiDung user = gioHangCommandService.requireAuthenticatedUser(authHeader);
        GioHang cart = gioHangRepository.findByManguoidung(user.getManguoidung())
                .orElseThrow(() -> NghiepVuException.notFound("Giỏ hàng của bạn hiện đang trống."));

        BienTheSanPham bt = gioHangCommandService.resolveVariantByIdOrSku(idOrSku);
        ChiTietGioHang target = chiTietGioHangRepository
                .findByGiohang_MagiohangAndMabienthe(cart.getMagiohang(), bt.getMabienthe())
                .orElseThrow(() -> NghiepVuException.notFound(
                        "Biến thể " + bt.getMasku() + " không tồn tại trong giỏ hàng của bạn."
                ));

        cart.getChitiet().removeIf(it -> it.getMachitietgiohang().equals(target.getMachitietgiohang()));
        chiTietGioHangRepository.delete(target);
        cart.setNgaycapnhat(LocalDateTime.now());
        gioHangRepository.save(cart);

        List<ChiTietGioHang> remaining = chiTietGioHangRepository
                .findByGiohang_MagiohangOrderByMachitietgiohangAsc(cart.getMagiohang());
        Map<String, Object> res = gioHangCommandService.buildCartPayload(cart.getMagiohang(), remaining);
        res.put("message", "Đã xóa " + bt.getMasku() + " khỏi giỏ hàng.");
        return res;
    }

    @Transactional
    public Map<String, Object> clearCart(String authHeader) {
        NguoiDung user = gioHangCommandService.requireAuthenticatedUser(authHeader);
        clearCartByUserId(user.getManguoidung());
        Map<String, Object> res = gioHangCommandService.buildCartPayload(null, List.of());
        res.put("message", "Đã làm trống giỏ hàng.");
        return res;
    }

    @Transactional
    public void clearCartByUserId(Long manguoidung) {
        if (manguoidung == null) return;
        Optional<GioHang> cartOpt = gioHangRepository.findByManguoidung(manguoidung);
        if (cartOpt.isEmpty()) return;
        GioHang cart = cartOpt.get();
        cart.getChitiet().clear();
        chiTietGioHangRepository.deleteByGiohang_Magiohang(cart.getMagiohang());
        cart.setNgaycapnhat(LocalDateTime.now());
        gioHangRepository.save(cart);
    }
}
