package com.hact.shop.controller;

import com.hact.shop.entity.DanhMuc;
import com.hact.shop.entity.NguoiDung;
import com.hact.shop.repository.DanhMucRepository;
import com.hact.shop.repository.SanPhamRepository;
import com.hact.shop.service.SessionService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.text.Normalizer;
import java.util.*;

@RestController
@RequestMapping("/api/quan-tri/danh-muc")
@Tag(name = "Quản trị Danh mục (YC06)")
public class QuanTriDanhMucController {
    private final DanhMucRepository danhMucRepository;
    private final SanPhamRepository sanPhamRepository;
    private final SessionService sessionService;

    public QuanTriDanhMucController(
            DanhMucRepository danhMucRepository,
            SanPhamRepository sanPhamRepository,
            SessionService sessionService) {
        this.danhMucRepository = danhMucRepository;
        this.sanPhamRepository = sanPhamRepository;
        this.sessionService = sessionService;
    }

    private ResponseEntity<?> requireAdmin(String authHeader) {
        Optional<NguoiDung> u = sessionService.resolveUser(authHeader);
        if (u.isEmpty()) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Vui lòng đăng nhập."));
        if (!sessionService.hasRole(u.get(), "QUAN_TRI")) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Chỉ Quản trị viên được thao tác danh mục."));
        return null;
    }

    private String toSlug(String input) {
        String norm = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .replace('đ', 'd').replace('Đ', 'D')
                .toLowerCase()
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        return norm.isEmpty() ? "danh-muc-" + System.currentTimeMillis() : norm;
    }

    @PostMapping
    public ResponseEntity<?> create(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestBody Map<String, String> body) {
        ResponseEntity<?> g = requireAdmin(auth);
        if (g != null) return g;

        String ten = Optional.ofNullable(body.get("tendanhmuc")).orElse("").trim();
        if (ten.isEmpty()) return ResponseEntity.badRequest().body(Map.of("message", "Tên danh mục không được trống."));

        boolean exists = danhMucRepository.findAll().stream()
                .anyMatch(d -> d.getTendanhmuc().equalsIgnoreCase(ten));
        if (exists) return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Tên danh mục đã tồn tại."));

        DanhMuc dm = new DanhMuc();
        dm.setTendanhmuc(ten);
        dm.setDuongdan(toSlug(ten));
        dm.setMota(Optional.ofNullable(body.get("mota")).orElse(""));
        dm.setTrangthai("HOAT_DONG");
        return ResponseEntity.status(HttpStatus.CREATED).body(danhMucRepository.save(dm));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        ResponseEntity<?> g = requireAdmin(auth);
        if (g != null) return g;

        Optional<DanhMuc> opt = danhMucRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Không tìm thấy danh mục."));

        String ten = Optional.ofNullable(body.get("tendanhmuc")).orElse("").trim();
        if (ten.isEmpty()) return ResponseEntity.badRequest().body(Map.of("message", "Tên danh mục không được trống."));

        DanhMuc dm = opt.get();
        dm.setTendanhmuc(ten);
        dm.setMota(Optional.ofNullable(body.get("mota")).orElse(dm.getMota()));
        if (body.containsKey("trangthai")) dm.setTrangthai(body.get("trangthai"));
        return ResponseEntity.ok(danhMucRepository.save(dm));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable Long id) {
        ResponseEntity<?> g = requireAdmin(auth);
        if (g != null) return g;

        long usedCount = sanPhamRepository.findAll().stream()
                .filter(sp -> sp.getDanhmuc() != null && Objects.equals(sp.getDanhmuc().getMadanhmuc(), id))
                .count();
        if (usedCount > 0) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "message", "Không thể xóa danh mục đang có " + usedCount + " sản phẩm."
            ));
        }
        danhMucRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Đã xóa danh mục thành công."));
    }
}
