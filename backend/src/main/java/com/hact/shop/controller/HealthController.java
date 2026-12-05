package com.hact.shop.controller;

import com.hact.shop.repository.BienTheSanPhamRepository;
import com.hact.shop.repository.DanhMucRepository;
import com.hact.shop.repository.DonHangRepository;
import com.hact.shop.repository.SanPhamRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {
    private final DanhMucRepository danhMucRepository;
    private final SanPhamRepository sanPhamRepository;
    private final BienTheSanPhamRepository bienTheRepository;
    private final DonHangRepository donHangRepository;

    public HealthController(
            DanhMucRepository danhMucRepository,
            SanPhamRepository sanPhamRepository,
            BienTheSanPhamRepository bienTheRepository,
            DonHangRepository donHangRepository) {
        this.danhMucRepository = danhMucRepository;
        this.sanPhamRepository = sanPhamRepository;
        this.bienTheRepository = bienTheRepository;
        this.donHangRepository = donHangRepository;
    }

    @GetMapping
    public Map<String, Object> checkHealth() {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("status", "UP");
        res.put("database", "QLDACNTT");
        res.put("tongDanhMuc", danhMucRepository.count());
        res.put("tongSanPham", sanPhamRepository.count());
        res.put("tongBienTheSku", bienTheRepository.count());
        res.put("tongDonHang", donHangRepository.count());
        return res;
    }
}
