package com.hact.shop.controller;

import com.hact.shop.service.GioHangCommandService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

// HN5-1128: Tạo API xem giỏ hàng và thêm sản phẩm vào giỏ (gộp cùng SKU, tách hai biến thể khác nhau)
@RestController
@RequestMapping("/api/gio-hang")
@Tag(name = "Giỏ hàng (YC03)", description = "Quản lý giỏ hàng theo biến thể SKU cho khách hàng")
public class GioHangThemController {
    private final GioHangCommandService gioHangCommandService;

    public GioHangThemController(GioHangCommandService gioHangCommandService) {
        this.gioHangCommandService = gioHangCommandService;
    }

    @GetMapping
    @Operation(summary = "Lấy danh sách biến thể SKU và tổng tạm tính trong giỏ của người dùng hiện tại")
    public ResponseEntity<Map<String, Object>> getCart(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        return ResponseEntity.ok(gioHangCommandService.getCartView(authHeader));
    }

    @PostMapping
    @Operation(summary = "Thêm biến thể SKU vào giỏ hàng (gộp số lượng nếu trùng SKU, tách dòng nếu khác biến thể)")
    public ResponseEntity<Map<String, Object>> addToCart(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(gioHangCommandService.addItem(authHeader, body));
    }
}
