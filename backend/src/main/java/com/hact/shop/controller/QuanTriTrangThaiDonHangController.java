package com.hact.shop.controller;

import com.hact.shop.service.CapNhatTrangThaiDonHangService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

// HN5-1079: REST API cập nhật trạng thái đơn hàng đa kênh (Xác nhận / Giao hàng / Đã giao / Hủy đơn)
@RestController
@RequestMapping("/api/quan-tri/don-hang")
@Tag(name = "09. Đơn hàng Đa kênh & Vận hành", description = "Quản lý đơn hàng đa kênh cho Nhân viên & Quản trị viên")
public class QuanTriTrangThaiDonHangController {
    private final CapNhatTrangThaiDonHangService capNhatTrangThaiService;

    public QuanTriTrangThaiDonHangController(CapNhatTrangThaiDonHangService capNhatTrangThaiService) {
        this.capNhatTrangThaiService = capNhatTrangThaiService;
    }

    @PatchMapping("/{madon}/trang-thai")
    @Operation(summary = "Cập nhật trạng thái đơn hàng kèm giao dịch trừ/hoàn tồn kho và thông báo email (HN5-1079, HN5-1185)")
    public ResponseEntity<Map<String, Object>> updateStatus(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable("madon") String maDon,
            @RequestBody Map<String, Object> body) {
        String nextStatus = body == null || body.get("trangthaidon") == null
                ? (body != null && body.get("trangThai") != null ? body.get("trangThai").toString() : "")
                : body.get("trangthaidon").toString();
        String ghichu = body == null || body.get("ghichu") == null
                ? (body != null && body.get("lydo") != null ? body.get("lydo").toString() : null)
                : body.get("ghichu").toString();

        return ResponseEntity.ok(capNhatTrangThaiService.updateOrderStatus(
                authHeader,
                maDon,
                nextStatus,
                ghichu
        ));
    }
}
