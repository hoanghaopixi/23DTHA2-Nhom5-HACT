package com.hact.shop.service;

import com.hact.shop.entity.*;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.BienTheSanPhamRepository;
import com.hact.shop.repository.ChiTietGioHangRepository;
import com.hact.shop.repository.GioHangRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

// HN5-1128: Nghiệp vụ đọc giỏ hàng và thêm SKU vào giỏ (gộp cùng SKU, tách hai biến thể khác nhau)
@Service
public class GioHangCommandService {
    private final GioHangRepository gioHangRepository;
    private final ChiTietGioHangRepository chiTietGioHangRepository;
    private final BienTheSanPhamRepository bienTheRepository;
    private final SessionService sessionService;

    public GioHangCommandService(
            GioHangRepository gioHangRepository,
            ChiTietGioHangRepository chiTietGioHangRepository,
            BienTheSanPhamRepository bienTheRepository,
            SessionService sessionService) {
        this.gioHangRepository = gioHangRepository;
        this.chiTietGioHangRepository = chiTietGioHangRepository;
        this.bienTheRepository = bienTheRepository;
        this.sessionService = sessionService;
    }

    public NguoiDung requireAuthenticatedUser(String authHeader) {
        return sessionService.resolveUser(authHeader)
                .orElseThrow(() -> NghiepVuException.unauthorized("Vui lòng đăng nhập để thao tác giỏ hàng."));
    }

    @Transactional
    public GioHang getOrCreateCart(Long manguoidung) {
        return gioHangRepository.findByManguoidung(manguoidung)
                .orElseGet(() -> {
                    GioHang created = new GioHang();
                    created.setManguoidung(manguoidung);
                    return gioHangRepository.save(created);
                });
    }

    public BienTheSanPham resolveVariant(Object mabientheObj, Object maskuObj) {
        if (mabientheObj != null && !String.valueOf(mabientheObj).isBlank() && !"null".equals(String.valueOf(mabientheObj))) {
            long id = Long.parseLong(String.valueOf(mabientheObj).trim());
            Optional<BienTheSanPham> byId = bienTheRepository.findById(id);
            if (byId.isPresent()) return byId.get();
        }
        String sku = maskuObj == null ? "" : String.valueOf(maskuObj).trim();
        if (!sku.isEmpty() && !"null".equalsIgnoreCase(sku)) {
            return bienTheRepository.findByMaskuIgnoreCase(sku)
                    .orElseThrow(() -> NghiepVuException.notFound("Không tìm thấy biến thể SKU: " + sku));
        }
        throw NghiepVuException.badRequest("Vui lòng chọn biến thể sản phẩm (màu sắc và kích cỡ).");
    }

    public BienTheSanPham resolveVariantByIdOrSku(String idOrSku) {
        String key = idOrSku == null ? "" : idOrSku.trim();
        if (key.isEmpty()) {
            throw NghiepVuException.badRequest("Thiếu định danh biến thể SKU.");
        }
        if (key.matches("^\\d+$")) {
            Optional<BienTheSanPham> byId = bienTheRepository.findById(Long.parseLong(key));
            if (byId.isPresent()) return byId.get();
        }
        return bienTheRepository.findByMaskuIgnoreCase(key)
                .orElseThrow(() -> NghiepVuException.notFound("Không tìm thấy biến thể SKU: " + key));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getCartView(String authHeader) {
        NguoiDung user = requireAuthenticatedUser(authHeader);
        Optional<GioHang> cartOpt = gioHangRepository.findByManguoidung(user.getManguoidung());
        if (cartOpt.isEmpty()) {
            return buildCartPayload(null, List.of());
        }
        GioHang cart = cartOpt.get();
        List<ChiTietGioHang> rows = chiTietGioHangRepository.findByGiohang_MagiohangOrderByMachitietgiohangAsc(cart.getMagiohang());
        return buildCartPayload(cart.getMagiohang(), rows);
    }

    @Transactional
    public Map<String, Object> addItem(String authHeader, Map<String, Object> body) {
        NguoiDung user = requireAuthenticatedUser(authHeader);
        BienTheSanPham bt = resolveVariant(body.get("mabienthe"), body.getOrDefault("masku", body.get("sku")));

        int qtyToAdd = parsePositiveQuantity(body.getOrDefault("soluong", body.getOrDefault("quantity", 1)));
        validateSellableVariant(bt);

        GioHang cart = getOrCreateCart(user.getManguoidung());
        Optional<ChiTietGioHang> existingOpt =
                chiTietGioHangRepository.findByGiohang_MagiohangAndMabienthe(cart.getMagiohang(), bt.getMabienthe());

        int currentQty = existingOpt.map(ChiTietGioHang::getSoluong).orElse(0);
        int nextQty = currentQty + qtyToAdd;
        int available = bt.getSoluongton() == null ? 0 : bt.getSoluongton();

        if (nextQty > available) {
            throw NghiepVuException.badRequest(
                    "SKU " + bt.getMasku() + " chỉ còn " + available + " sản phẩm trong kho (trong giỏ đã có " + currentQty + ")."
            );
        }

        ChiTietGioHang line = existingOpt.orElseGet(() -> {
            ChiTietGioHang created = new ChiTietGioHang();
            created.setGiohang(cart);
            created.setMabienthe(bt.getMabienthe());
            return created;
        });
        line.setSoluong(nextQty);
        chiTietGioHangRepository.save(line);

        cart.setNgaycapnhat(LocalDateTime.now());
        gioHangRepository.save(cart);

        List<ChiTietGioHang> rows = chiTietGioHangRepository.findByGiohang_MagiohangOrderByMachitietgiohangAsc(cart.getMagiohang());
        Map<String, Object> res = buildCartPayload(cart.getMagiohang(), rows);
        res.put("message", "Đã thêm " + qtyToAdd + " × " + bt.getMasku() + " vào giỏ hàng.");
        return res;
    }

    public int parsePositiveQuantity(Object raw) {
        if (raw == null) {
            throw NghiepVuException.badRequest("Số lượng sản phẩm không được để trống.");
        }
        int qty = Integer.parseInt(String.valueOf(raw).trim());
        if (qty < 1) {
            throw NghiepVuException.badRequest("Số lượng sản phẩm phải là số nguyên từ 1 trở lên.");
        }
        return qty;
    }

    public void validateSellableVariant(BienTheSanPham bt) {
        SanPham sp = bt.getSanpham();
        if ("NGUNG_BAN".equalsIgnoreCase(bt.getTrangthai())
                || (sp != null && "NGUNG_BAN".equalsIgnoreCase(sp.getTrangthai()))) {
            throw NghiepVuException.badRequest("Biến thể " + bt.getMasku() + " hiện đã ngừng kinh doanh.");
        }
        int stock = bt.getSoluongton() == null ? 0 : bt.getSoluongton();
        if (stock <= 0 || "HET_HANG".equalsIgnoreCase(bt.getTrangthai())) {
            throw NghiepVuException.badRequest("Biến thể " + bt.getMasku() + " hiện đã hết hàng.");
        }
    }

    @Transactional(readOnly = true)
    public Map<String, Object> buildCartPayload(Long magiohang, List<ChiTietGioHang> rows) {
        List<Map<String, Object>> items = new ArrayList<>();
        BigDecimal tamtinh = BigDecimal.ZERO;
        int tongSoLuong = 0;

        for (ChiTietGioHang row : rows) {
            Optional<BienTheSanPham> btOpt = bienTheRepository.findById(row.getMabienthe());
            if (btOpt.isEmpty()) continue;
            BienTheSanPham bt = btOpt.get();
            SanPham sp = bt.getSanpham();
            BigDecimal unitPrice = bt.getGiaban() == null ? BigDecimal.ZERO : bt.getGiaban();
            int qty = row.getSoluong() == null ? 1 : row.getSoluong();
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(qty));

            tamtinh = tamtinh.add(lineTotal);
            tongSoLuong += qty;

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("machitietgiohang", row.getMachitietgiohang());
            item.put("mabienthe", bt.getMabienthe());
            item.put("mamau", sp != null ? sp.getMamau() : "");
            item.put("tensanpham", sp != null ? sp.getTensanpham() : bt.getMasku());
            item.put("masku", bt.getMasku());
            item.put("mausac", bt.getMausac());
            item.put("kichco", bt.getKichco());
            item.put("giaban", unitPrice);
            item.put("soluong", qty);
            item.put("soluongton", bt.getSoluongton() == null ? 0 : bt.getSoluongton());
            item.put("thanhtien", lineTotal);
            item.put("hinhanh", bt.getHinhanh() != null ? bt.getHinhanh() : (sp != null ? sp.getAnhdaidien() : null));
            item.put("trangthai", bt.getTrangthai());
            items.add(item);
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("magiohang", magiohang);
        payload.put("tongSoDong", items.size());
        payload.put("tongSoLuong", tongSoLuong);
        payload.put("tamtinh", tamtinh);
        payload.put("items", items);
        return payload;
    }
}
