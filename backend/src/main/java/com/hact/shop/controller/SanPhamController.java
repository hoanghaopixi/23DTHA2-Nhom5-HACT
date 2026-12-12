package com.hact.shop.controller;

import com.hact.shop.entity.BienTheSanPham;
import com.hact.shop.entity.SanPham;
import com.hact.shop.repository.BienTheSanPhamRepository;
import com.hact.shop.repository.SanPhamRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.Map;

// HN5-1101, HN5-1107, HN5-1112: API danh sách, bộ lọc kết hợp và chi tiết sản phẩm theo mã mẫu / SKU
@RestController
@RequestMapping("/api/san-pham")
@Tag(name = "Danh mục & Sản phẩm (YC02)", description = "Tra cứu, tìm kiếm, lọc sản phẩm và xem chi tiết theo SKU")
public class SanPhamController {
    private final SanPhamRepository sanPhamRepository;
    private final BienTheSanPhamRepository bienTheRepository;

    public SanPhamController(
            SanPhamRepository sanPhamRepository,
            BienTheSanPhamRepository bienTheRepository) {
        this.sanPhamRepository = sanPhamRepository;
        this.bienTheRepository = bienTheRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    @Operation(summary = "Lấy danh sách sản phẩm có hỗ trợ lọc kết hợp theo từ khóa, danh mục, màu sắc, kích cỡ và khoảng giá")
    public List<SanPham> getAll(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String danhMuc,
            @RequestParam(required = false) String mau,
            @RequestParam(required = false) String size,
            @RequestParam(required = false) BigDecimal giaMin,
            @RequestParam(required = false) BigDecimal giaMax) {
        String kw = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        String dmFilter = danhMuc == null ? "" : danhMuc.trim().toLowerCase(Locale.ROOT);
        String mauFilter = mau == null ? "" : mau.trim().toLowerCase(Locale.ROOT);
        String sizeFilter = size == null ? "" : size.trim().toLowerCase(Locale.ROOT);

        return sanPhamRepository.findAll().stream()
                .filter(sp -> kw.isEmpty()
                        || (sp.getTensanpham() != null && sp.getTensanpham().toLowerCase(Locale.ROOT).contains(kw))
                        || (sp.getMamau() != null && sp.getMamau().toLowerCase(Locale.ROOT).contains(kw))
                        || (sp.getChatlieu() != null && sp.getChatlieu().toLowerCase(Locale.ROOT).contains(kw)))
                .filter(sp -> dmFilter.isEmpty() || "all".equals(dmFilter)
                        || (sp.getDanhmuc() != null && (
                                dmFilter.equalsIgnoreCase(sp.getDanhmuc().getDuongdan())
                                || dmFilter.equals(String.valueOf(sp.getDanhmuc().getMadanhmuc())))))
                .filter(sp -> {
                    if (mauFilter.isEmpty() && sizeFilter.isEmpty() && giaMin == null && giaMax == null) {
                        return true;
                    }
                    List<BienTheSanPham> variants = sp.getDanhsachbienthe();
                    if (variants == null || variants.isEmpty()) return false;
                    return variants.stream().anyMatch(bt ->
                            (mauFilter.isEmpty() || (bt.getMausac() != null && bt.getMausac().toLowerCase(Locale.ROOT).contains(mauFilter)))
                            && (sizeFilter.isEmpty() || (bt.getKichco() != null && bt.getKichco().equalsIgnoreCase(sizeFilter)))
                            && (giaMin == null || (bt.getGiaban() != null && bt.getGiaban().compareTo(giaMin) >= 0))
                            && (giaMax == null || (bt.getGiaban() != null && bt.getGiaban().compareTo(giaMax) <= 0))
                    );
                })
                .toList();
    }

    @GetMapping("/{mamau}")
    @Transactional(readOnly = true)
    @Operation(summary = "Xem chi tiết sản phẩm cùng danh sách biến thể SKU theo mã mẫu")
    public ResponseEntity<SanPham> getByMaMau(@PathVariable String mamau) {
        return sanPhamRepository.findByMamau(mamau)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/sku/{masku}")
    @Transactional(readOnly = true)
    @Operation(summary = "Tra cứu chi tiết sản phẩm và biến thể đang chọn theo mã SKU")
    public ResponseEntity<?> getBySku(@PathVariable String masku) {
        return bienTheRepository.findByMaskuIgnoreCase(masku.trim())
                .<ResponseEntity<?>>map(bt -> ResponseEntity.ok(Map.of(
                        "sanPham", bt.getSanpham(),
                        "bienThe", bt
                )))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
