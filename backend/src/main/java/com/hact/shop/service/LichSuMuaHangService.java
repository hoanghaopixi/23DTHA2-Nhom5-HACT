package com.hact.shop.service;

import com.hact.shop.entity.*;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.BienTheSanPhamRepository;
import com.hact.shop.repository.DonHangRepository;
import com.hact.shop.repository.KhuyenMaiRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

// HN5-1193: Lọc lịch sử đơn hàng đúng chủ đơn (chống lộ thông tin cá nhân IDOR) và bổ sung ảnh SKU / mã giảm giá
@Service
public class LichSuMuaHangService {
    private final DonHangRepository donHangRepository;
    private final BienTheSanPhamRepository bienTheRepository;
    private final KhuyenMaiRepository khuyenMaiRepository;
    private final SessionService sessionService;
    private final QuyenTruyCapDonHangService quyenTruyCapService;

    public LichSuMuaHangService(
            DonHangRepository donHangRepository,
            BienTheSanPhamRepository bienTheRepository,
            KhuyenMaiRepository khuyenMaiRepository,
            SessionService sessionService,
            QuyenTruyCapDonHangService quyenTruyCapService) {
        this.donHangRepository = donHangRepository;
        this.bienTheRepository = bienTheRepository;
        this.khuyenMaiRepository = khuyenMaiRepository;
        this.sessionService = sessionService;
        this.quyenTruyCapService = quyenTruyCapService;
    }

    @Transactional(readOnly = true)
    public List<DonHang> getAuthorizedOrders(String authHeader) {
        Optional<NguoiDung> userOpt = sessionService.resolveUser(authHeader);
        if (userOpt.isEmpty()) {
            // Khách vãng lai chưa đăng nhập không được xem danh sách đơn hàng của hệ thống
            return List.of();
        }
        NguoiDung user = userOpt.get();
        if (sessionService.hasRole(user, "QUAN_TRI", "NHAN_VIEN")) {
            return enrichOrders(donHangRepository.findAllByOrderByNgaydatDesc());
        }
        return getCustomerOwnOrders(user);
    }

    @Transactional(readOnly = true)
    public List<DonHang> getRequiredCustomerHistory(String authHeader, String trangThai) {
        NguoiDung user = sessionService.resolveUser(authHeader)
                .orElseThrow(() -> NghiepVuException.unauthorized("Vui lòng đăng nhập để xem lịch sử mua hàng."));
        List<DonHang> own = getCustomerOwnOrders(user);
        if (trangThai == null || trangThai.isBlank() || "ALL".equalsIgnoreCase(trangThai)) {
            return own;
        }
        String filter = trangThai.trim().toUpperCase(Locale.ROOT);
        return own.stream()
                .filter(d -> filter.equalsIgnoreCase(d.getTrangthaidon()))
                .toList();
    }

    @Transactional(readOnly = true)
    public DonHang getAuthorizedOrderByCode(String authHeader, String maTraCuu, String maDon) {
        DonHang dh = donHangRepository.findByMadonIgnoreCase(maDon.trim())
                .orElseThrow(() -> NghiepVuException.notFound("Không tìm thấy đơn hàng " + maDon + "."));

        quyenTruyCapService.kiemTra(authHeader, maTraCuu, dh);
        return enrichSingleOrder(dh);
    }

    @Transactional(readOnly = true)
    public List<DonHang> enrichOrders(List<DonHang> orders) {
        if (orders == null || orders.isEmpty()) return List.of();

        Map<Long, String> variantImageMap = new HashMap<>();
        for (BienTheSanPham bt : bienTheRepository.findAll()) {
            String img = bt.getHinhanh();
            if ((img == null || img.isBlank()) && bt.getSanpham() != null) {
                img = bt.getSanpham().getAnhdaidien();
            }
            if (img != null && !img.isBlank()) {
                variantImageMap.put(bt.getMabienthe(), img);
            }
        }

        Map<Long, String> promoCodeMap = new HashMap<>();
        for (KhuyenMai km : khuyenMaiRepository.findAll()) {
            promoCodeMap.put(km.getMakhuyenmai(), km.getMagiamgia());
        }

        for (DonHang dh : orders) {
            if (dh.getMakhuyenmai() != null) {
                dh.setMagiamgia(promoCodeMap.get(dh.getMakhuyenmai()));
            }
            if (dh.getChitiet() != null) {
                for (ChiTietDonHang ct : dh.getChitiet()) {
                    if (ct.getMabienthe() != null) {
                        ct.setHinhanh(variantImageMap.get(ct.getMabienthe()));
                    }
                }
            }
        }
        return orders;
    }

    @Transactional(readOnly = true)
    public DonHang enrichSingleOrder(DonHang dh) {
        enrichOrders(List.of(dh));
        return dh;
    }

    private List<DonHang> getCustomerOwnOrders(NguoiDung user) {
        List<DonHang> own = donHangRepository.findByManguoidungOrderByNgaydatDesc(user.getManguoidung());
        return enrichOrders(own);
    }
}
