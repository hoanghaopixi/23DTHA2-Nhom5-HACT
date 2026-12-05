package com.hact.shop.controller;

import com.hact.shop.entity.SanPham;
import com.hact.shop.repository.SanPhamRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/san-pham")
public class SanPhamController {
    private final SanPhamRepository sanPhamRepository;

    public SanPhamController(SanPhamRepository sanPhamRepository) {
        this.sanPhamRepository = sanPhamRepository;
    }

    @GetMapping
    public List<SanPham> getAll() {
        return sanPhamRepository.findAll();
    }

    @GetMapping("/{mamau}")
    public ResponseEntity<SanPham> getByMaMau(@PathVariable String mamau) {
        return sanPhamRepository.findByMamau(mamau)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
