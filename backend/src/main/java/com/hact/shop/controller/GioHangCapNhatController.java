package com.hact.shop.controller;

import com.hact.shop.service.GioHangCapNhatService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

// HN5-1126: Tạo API sửa số lượng sản phẩm trong giỏ (tính lại thành tiền từ giá hiện hành)
@RestController
@RequestMapping("/api/gio-hang")
@Tag(name = "Giỏ hàng (YC03)")
public class GioHangCapNhatController {
    private final GioHangCapNhatService gioHangCapNhatService;

    public GioHangCapNhatController(GioHangCapNhatService gioHangCapNhatService) {
        this.gioHangCapNhatService = gioHangCapNhatService;
    }

    @PatchMapping("/{idOrSku}")
    @Operation(summary = "Cập nhật số lượng biến thể SKU trong giỏ và tính lại thành tiền từ đơn giá hiện hành")
    public ResponseEntity<Map<String, Object>> updateCartQuantity(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String idOrSku,
            @RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(gioHangCapNhatService.updateQuantity(authHeader, idOrSku, body));
    }
}
