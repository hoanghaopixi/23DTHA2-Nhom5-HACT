package com.hact.shop.controller;

import com.hact.shop.service.NhapDonHangCsvService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

// HN5-1076: REST API nhập đơn hàng đa kênh từ tệp CSV / Excel
@RestController
@RequestMapping("/api/quan-tri/don-hang")
@Tag(name = "09. Đơn hàng Đa kênh & Vận hành", description = "Quản lý đơn hàng đa kênh cho Nhân viên & Quản trị viên")
public class QuanTriNhapDonCsvController {
    private final NhapDonHangCsvService nhapDonHangCsvService;

    public QuanTriNhapDonCsvController(NhapDonHangCsvService nhapDonHangCsvService) {
        this.nhapDonHangCsvService = nhapDonHangCsvService;
    }

    @PostMapping("/nhap-csv")
    @Operation(summary = "Nhập đơn hàng đa kênh theo lô từ nội dung CSV (HN5-1076, HN5-1178, HN5-1179)")
    public ResponseEntity<Map<String, Object>> importCsv(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body) {
        String csv = body == null || body.get("csv") == null ? "" : body.get("csv").toString();
        return ResponseEntity.ok(nhapDonHangCsvService.importCsvOrders(authHeader, csv));
    }
}
