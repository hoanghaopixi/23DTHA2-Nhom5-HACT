package com.hact.shop.controller;

import com.hact.shop.service.ThanhToanSandboxService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

// HN5-1174: Tạo API ghi kết quả thanh toán thử (gắn thành công hoặc thất bại với đúng đơn, chống ghi nhận lặp)
@RestController
@RequestMapping("/api/thanh-toan")
@Tag(name = "Thanh toán Sandbox thử nghiệm (YC03)", description = "Mô phỏng giao dịch chuyển khoản/thẻ Sandbox và chống thanh toán trùng lặp")
public class ThanhToanSandboxController {
    private final ThanhToanSandboxService thanhToanSandboxService;

    public ThanhToanSandboxController(ThanhToanSandboxService thanhToanSandboxService) {
        this.thanhToanSandboxService = thanhToanSandboxService;
    }

    @PostMapping("/sandbox")
    @Operation(summary = "Ghi nhận kết quả thanh toán thử nghiệm Sandbox (hỗ trợ THANH_CONG / THAT_BAI và chống gửi lặp)")
    public ResponseEntity<Map<String, Object>> processSandboxPayment(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Ma-Tra-Cuu", required = false) String maTraCuu,
            @RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(thanhToanSandboxService.recordSandboxTransaction(authHeader, maTraCuu, body));
    }
}
