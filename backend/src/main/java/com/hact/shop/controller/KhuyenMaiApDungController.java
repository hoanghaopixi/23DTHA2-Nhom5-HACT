package com.hact.shop.controller;

import com.hact.shop.entity.KhuyenMai;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.KhuyenMaiRepository;
import com.hact.shop.service.DatHangWebsiteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;

// HN5-1058: Hỗ trợ kiểm tra và tính mức ưu đãi mã giảm giá trên giỏ hàng & trang xác nhận đơn hàng Website
@RestController
@RequestMapping("/api/khuyen-mai")
@Tag(name = "Khuyến mãi & Áp mã khi đặt hàng (YC03, YC06)")
public class KhuyenMaiApDungController {
    private final KhuyenMaiRepository khuyenMaiRepository;

    public KhuyenMaiApDungController(KhuyenMaiRepository khuyenMaiRepository) {
        this.khuyenMaiRepository = khuyenMaiRepository;
    }

    @GetMapping
    @Operation(summary = "Lấy danh sách chương trình khuyến mãi hiện có")
    public List<KhuyenMai> getAll() {
        return khuyenMaiRepository.findAll();
    }

    @PostMapping("/ap-dung")
    @Operation(summary = "Kiểm tra điều kiện áp mã giảm giá và tính số tiền phải trả trước khi đặt hàng")
    public ResponseEntity<Map<String, Object>> applyVoucher(@RequestBody Map<String, Object> body) {
        String code = String.valueOf(body.getOrDefault("magiamgia", "")).trim().toUpperCase(Locale.ROOT);
        if (code.isEmpty()) {
            throw NghiepVuException.badRequest("Vui lòng nhập mã giảm giá.");
        }
        BigDecimal tamTinh = new BigDecimal(String.valueOf(body.getOrDefault("tamtinh", "0")).trim());
        if (tamTinh.compareTo(BigDecimal.ZERO) <= 0) {
            throw NghiepVuException.badRequest("Tổng tạm tính đơn hàng phải lớn hơn 0.");
        }

        KhuyenMai km = khuyenMaiRepository.findByMagiamgiaIgnoreCase(code)
                .orElseThrow(() -> NghiepVuException.notFound("Mã giảm giá '" + code + "' không tồn tại."));

        LocalDateTime now = LocalDateTime.now();
        if (!"HOAT_DONG".equalsIgnoreCase(km.getTrangthai())) {
            throw NghiepVuException.badRequest("Mã giảm giá hiện đang tạm dừng.");
        }
        if (km.getNgaybatdau() != null && km.getNgaybatdau().isAfter(now)) {
            throw NghiepVuException.badRequest("Mã giảm giá chưa đến thời gian áp dụng.");
        }
        if (km.getNgayketthuc() != null && km.getNgayketthuc().isBefore(now)) {
            throw NghiepVuException.badRequest("Mã giảm giá đã hết hạn.");
        }
        int used = km.getSoluotdasudung() == null ? 0 : km.getSoluotdasudung();
        int limit = km.getSoluotgiamtoida() == null ? Integer.MAX_VALUE : km.getSoluotgiamtoida();
        if (used >= limit) {
            throw NghiepVuException.badRequest("Mã giảm giá đã hết lượt sử dụng.");
        }
        BigDecimal minOrder = km.getDonhangtoithieu() == null ? BigDecimal.ZERO : km.getDonhangtoithieu();
        if (tamTinh.compareTo(minOrder) < 0) {
            throw NghiepVuException.badRequest(
                    "Đơn hàng cần đạt tối thiểu " + minOrder.longValue() + " ₫ để áp dụng mã này."
            );
        }

        BigDecimal giam = DatHangWebsiteService.calculateDiscount(km, tamTinh);
        return ResponseEntity.ok(Map.of(
                "makhuyenmai", km.getMakhuyenmai(),
                "magiamgia", km.getMagiamgia(),
                "tiengiam", giam,
                "tongPhaiTra", tamTinh.subtract(giam),
                "message", "Áp dụng mã " + km.getMagiamgia() + " thành công."
        ));
    }
}
