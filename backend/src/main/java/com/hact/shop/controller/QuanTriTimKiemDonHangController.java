package com.hact.shop.controller;

import com.hact.shop.entity.DonHang;
import com.hact.shop.service.TimKiemDonHangService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// HN5-1181: REST API tìm kiếm và lọc đơn hàng đa kênh cho Nhân viên & Quản trị viên
@RestController
@RequestMapping("/api/quan-tri/don-hang")
@Tag(name = "09. Đơn hàng Đa kênh & Vận hành", description = "Quản lý đơn hàng đa kênh cho Nhân viên & Quản trị viên")
public class QuanTriTimKiemDonHangController {
    private final TimKiemDonHangService timKiemDonHangService;

    public QuanTriTimKiemDonHangController(TimKiemDonHangService timKiemDonHangService) {
        this.timKiemDonHangService = timKiemDonHangService;
    }

    @GetMapping
    @Operation(summary = "Tìm kiếm và lọc đơn hàng đa kênh theo từ khóa, nguồn bán, trạng thái và ngày đặt (HN5-1181, HN5-1077)")
    public ResponseEntity<List<DonHang>> searchAdminOrders(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(value = "q", required = false) String q,
            @RequestParam(value = "tuKhoa", required = false) String tuKhoa,
            @RequestParam(value = "nguonBan", required = false) String nguonBan,
            @RequestParam(value = "nguonban", required = false) String nguonbanLower,
            @RequestParam(value = "trangThai", required = false) String trangThai,
            @RequestParam(value = "trangthaidon", required = false) String trangThaiLower,
            @RequestParam(value = "thanhToan", required = false) String thanhToan,
            @RequestParam(value = "trangthaithanhtoan", required = false) String thanhToanLower,
            @RequestParam(value = "tuNgay", required = false) String tuNgay,
            @RequestParam(value = "denNgay", required = false) String denNgay) {
        String effectiveQ = (q != null && !q.isBlank()) ? q : tuKhoa;
        String effectiveChannel = (nguonBan != null && !nguonBan.isBlank()) ? nguonBan : nguonbanLower;
        String effectiveStatus = (trangThai != null && !trangThai.isBlank()) ? trangThai : trangThaiLower;
        String effectivePayment = (thanhToan != null && !thanhToan.isBlank()) ? thanhToan : thanhToanLower;

        return ResponseEntity.ok(timKiemDonHangService.searchOrders(
                authHeader,
                effectiveQ,
                effectiveChannel,
                effectiveStatus,
                effectivePayment,
                tuNgay,
                denNgay
        ));
    }
}
