package com.hact.shop.controller;

import com.hact.shop.service.DatHangWebsiteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

// HN5-1132: Tạo API đặt hàng trên website (kiểm tra dữ liệu, tồn kho, ghi đơn nguồn WEBSITE và trả mã đơn HACT-XXXX)
@RestController
@RequestMapping("/api/don-hang")
@Tag(name = "Đặt hàng & Lịch sử đơn hàng (YC03, YC09)")
public class DatHangWebsiteController {
    private final DatHangWebsiteService datHangWebsiteService;

    public DatHangWebsiteController(DatHangWebsiteService datHangWebsiteService) {
        this.datHangWebsiteService = datHangWebsiteService;
    }

    @PostMapping
    @Operation(summary = "Khách hàng xác nhận đặt hàng trên Website (kiểm tra tồn kho, tính tiền chuẩn từ CSDL, trả mã đơn)")
    public ResponseEntity<Map<String, Object>> placeWebsiteOrder(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(datHangWebsiteService.placeOrder(authHeader, body));
    }
}
