package com.hact.shop.controller;

import com.hact.shop.entity.NguoiDung;
import com.hact.shop.entity.SanPham;
import com.hact.shop.entity.SanPhamYeuThich;
import com.hact.shop.repository.SanPhamRepository;
import com.hact.shop.repository.SanPhamYeuThichRepository;
import com.hact.shop.service.SessionService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/yeu-thich")
@Tag(name = "Sản phẩm yêu thích (YC09)")
public class YeuThichController {
    private final SanPhamYeuThichRepository yeuThichRepository;
    private final SanPhamRepository sanPhamRepository;
    private final SessionService sessionService;

    public YeuThichController(
            SanPhamYeuThichRepository yeuThichRepository,
            SanPhamRepository sanPhamRepository,
            SessionService sessionService) {
        this.yeuThichRepository = yeuThichRepository;
        this.sanPhamRepository = sanPhamRepository;
        this.sessionService = sessionService;
    }

    @GetMapping
    public ResponseEntity<?> getMyFavorites(@RequestHeader(value = "Authorization", required = false) String auth) {
        Optional<NguoiDung> u = sessionService.resolveUser(auth);
        if (u.isEmpty()) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Vui lòng đăng nhập."));

        List<SanPhamYeuThich> rows = yeuThichRepository.findByManguoidung(u.get().getManguoidung());
        List<String> maMauList = new ArrayList<>();
        for (SanPhamYeuThich r : rows) {
            sanPhamRepository.findById(r.getMasanpham()).ifPresent(sp -> maMauList.add(sp.getMamau()));
        }
        return ResponseEntity.ok(maMauList);
    }

    @PostMapping("/{mamau}")
    public ResponseEntity<?> toggleFavorite(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable String mamau) {
        Optional<NguoiDung> u = sessionService.resolveUser(auth);
        if (u.isEmpty()) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Vui lòng đăng nhập."));

        Optional<SanPham> spOpt = sanPhamRepository.findByMamau(mamau);
        if (spOpt.isEmpty()) return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Không tìm thấy sản phẩm."));

        Long uid = u.get().getManguoidung();
        Long spId = spOpt.get().getMasanpham();
        Optional<SanPhamYeuThich> existing = yeuThichRepository.findByManguoidungAndMasanpham(uid, spId);
        if (existing.isPresent()) {
            yeuThichRepository.delete(existing.get());
            return ResponseEntity.ok(Map.of("liked", false, "mamau", mamau));
        }
        SanPhamYeuThich row = new SanPhamYeuThich();
        row.setManguoidung(uid);
        row.setMasanpham(spId);
        yeuThichRepository.save(row);
        return ResponseEntity.ok(Map.of("liked", true, "mamau", mamau));
    }
}
