package com.hact.shop.controller;

import com.hact.shop.service.TaoDonThuCongService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

// HN5-1183: REST API tạo đơn hàng thủ công đa kênh
@RestController
@RequestMapping("/api/quan-tri/don-hang")
@Tag(name = "09. Đơn hàng Đa kênh & Vận hành", description = "Quản lý đơn hàng đa kênh cho Nhân viên & Quản trị viên")
public class QuanTriDonThuCongController {
    private final TaoDonThuCongService taoDonThuCongService;

    public QuanTriDonThuCongController(TaoDonThuCongService taoDonThuCongService) {
        this.taoDonThuCongService = taoDonThuCongService;
    }

    @PostMapping
    @Operation(summary = "Tạo đơn hàng thủ công cho các kênh tại cửa hàng, MXH và sàn TMĐT (HN5-1183, HN5-1078)")
    public ResponseEntity<Map<String, Object>> createManualOrder(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body) {
        Map<String, Object> created = taoDonThuCongService.createManualOrder(authHeader, body);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }
}
