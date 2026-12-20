package com.hact.shop.controller;

import com.hact.shop.service.GioHangXoaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

// HN5-1135: Tạo API xóa dòng giỏ hàng trong phạm vi khách hàng hiện tại
@RestController
@RequestMapping("/api/gio-hang")
@Tag(name = "Giỏ hàng (YC03)")
public class GioHangXoaController {
    private final GioHangXoaService gioHangXoaService;

    public GioHangXoaController(GioHangXoaService gioHangXoaService) {
        this.gioHangXoaService = gioHangXoaService;
    }

    @DeleteMapping("/{idOrSku}")
    @Operation(summary = "Xóa một dòng biến thể SKU khỏi giỏ hàng của khách đang đăng nhập")
    public ResponseEntity<Map<String, Object>> removeCartItem(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String idOrSku) {
        return ResponseEntity.ok(gioHangXoaService.removeLine(authHeader, idOrSku));
    }

    @DeleteMapping
    @Operation(summary = "Xóa toàn bộ các dòng sản phẩm trong giỏ hàng của khách đang đăng nhập")
    public ResponseEntity<Map<String, Object>> clearCart(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        return ResponseEntity.ok(gioHangXoaService.clearCart(authHeader));
    }
}
