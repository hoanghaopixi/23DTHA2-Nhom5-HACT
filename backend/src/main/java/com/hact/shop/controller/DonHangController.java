package com.hact.shop.controller;

import com.hact.shop.entity.DonHang;
import com.hact.shop.repository.DonHangRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/don-hang")
public class DonHangController {
    private final DonHangRepository donHangRepository;

    public DonHangController(DonHangRepository donHangRepository) {
        this.donHangRepository = donHangRepository;
    }

    @GetMapping
    public List<DonHang> getAll() {
        return donHangRepository.findAll();
    }

    @GetMapping("/{madon}")
    public ResponseEntity<DonHang> getByMaDon(@PathVariable String madon) {
        return donHangRepository.findByMadon(madon)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
