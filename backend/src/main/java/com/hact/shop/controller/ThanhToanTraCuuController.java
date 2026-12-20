package com.hact.shop.controller;

import com.hact.shop.service.ThanhToanSandboxService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

// HN5-1075: Tra cứu kết quả giao dịch và lịch sử thanh toán thử nghiệm theo mã đơn hàng
@RestController
@RequestMapping("/api/thanh-toan")
@Tag(name = "Thanh toán Sandbox thử nghiệm (YC03)")
public class ThanhToanTraCuuController {
    private final ThanhToanSandboxService thanhToanSandboxService;

    public ThanhToanTraCuuController(ThanhToanSandboxService thanhToanSandboxService) {
        this.thanhToanSandboxService = thanhToanSandboxService;
    }

    @GetMapping("/{madon}")
    @Operation(summary = "Xem kết quả giao dịch mô phỏng và lịch sử thanh toán theo mã đơn hàng")
    public ResponseEntity<Map<String, Object>> getPaymentResult(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Ma-Tra-Cuu", required = false) String maTraCuu,
            @PathVariable String madon) {
        return ResponseEntity.ok(thanhToanSandboxService.getOrderPaymentDetails(authHeader, maTraCuu, madon));
    }
}
