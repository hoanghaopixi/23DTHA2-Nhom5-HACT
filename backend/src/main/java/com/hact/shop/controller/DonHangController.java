package com.hact.shop.controller;

import com.hact.shop.entity.DonHang;
import com.hact.shop.service.LichSuMuaHangService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// HN5-1193: API lịch sử mua hàng và chi tiết đơn hàng (phân tách dữ liệu theo đúng chủ đơn / vai trò)
@RestController
@RequestMapping("/api/don-hang")
@Tag(name = "Đặt hàng & Lịch sử đơn hàng (YC03, YC09)")
public class DonHangController {
    private final LichSuMuaHangService lichSuMuaHangService;

    public DonHangController(LichSuMuaHangService lichSuMuaHangService) {
        this.lichSuMuaHangService = lichSuMuaHangService;
    }

    @GetMapping
    @Operation(summary = "Lấy danh sách đơn hàng theo quyền phiên đăng nhập (Khách: đơn cá nhân; Nhân sự: toàn bộ đơn)")
    public List<DonHang> getAll(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        return lichSuMuaHangService.getAuthorizedOrders(authHeader);
    }

    @GetMapping("/lich-su")
    @Operation(summary = "Lấy lịch sử mua hàng của tài khoản đang đăng nhập (hỗ trợ lọc theo trạng thái)")
    public ResponseEntity<List<DonHang>> getCustomerHistory(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(required = false) String trangThai) {
        return ResponseEntity.ok(lichSuMuaHangService.getRequiredCustomerHistory(authHeader, trangThai));
    }

    @GetMapping("/{madon}")
    @Operation(summary = "Xem chi tiết đơn hàng theo mã đơn (kiểm tra quyền chủ đơn / nhân viên vận hành)")
    public ResponseEntity<DonHang> getByMaDon(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Ma-Tra-Cuu", required = false) String maTraCuu,
            @PathVariable String madon) {
        return ResponseEntity.ok(lichSuMuaHangService.getAuthorizedOrderByCode(authHeader, maTraCuu, madon));
    }
}
