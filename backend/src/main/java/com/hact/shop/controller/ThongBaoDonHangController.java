package com.hact.shop.controller;

import com.hact.shop.entity.DonHang;
import com.hact.shop.entity.NguoiDung;
import com.hact.shop.entity.ThongBaoDonHang;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.DonHangRepository;
import com.hact.shop.repository.ThongBaoDonHangRepository;
import com.hact.shop.service.SessionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Objects;

// HN5-1081: Khách hàng và nhân viên tra cứu lịch sử thông báo trạng thái đơn hàng
@RestController
@Tag(name = "Thông báo trạng thái đơn hàng (YC10)", description = "Tra cứu thông báo email xác nhận, đang giao, giao thành công hoặc hủy đơn")
public class ThongBaoDonHangController {
    private final ThongBaoDonHangRepository thongBaoRepository;
    private final DonHangRepository donHangRepository;
    private final SessionService sessionService;

    public ThongBaoDonHangController(
            ThongBaoDonHangRepository thongBaoRepository,
            DonHangRepository donHangRepository,
            SessionService sessionService) {
        this.thongBaoRepository = thongBaoRepository;
        this.donHangRepository = donHangRepository;
        this.sessionService = sessionService;
    }

    @GetMapping("/api/thong-bao-don-hang")
    @Operation(summary = "Lấy danh sách thông báo trạng thái đơn hàng của tài khoản đang đăng nhập")
    public ResponseEntity<List<ThongBaoDonHang>> getMyNotifications(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        NguoiDung user = sessionService.resolveUser(authHeader)
                .orElseThrow(() -> NghiepVuException.unauthorized("Vui lòng đăng nhập để xem thông báo đơn hàng."));
        if (sessionService.hasRole(user, "QUAN_TRI", "NHAN_VIEN")) {
            return ResponseEntity.ok(thongBaoRepository.findAllByOrderByNgayguiDescMathongbaoDesc());
        }
        return ResponseEntity.ok(thongBaoRepository.findByManguoidungOrderByNgayguiDescMathongbaoDesc(user.getManguoidung()));
    }

    @GetMapping("/api/don-hang/{madon}/thong-bao")
    @Operation(summary = "Lấy nhật ký email thông báo trạng thái của một mã đơn hàng cụ thể")
    public ResponseEntity<List<ThongBaoDonHang>> getNotificationsByOrderCode(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String madon) {
        NguoiDung user = sessionService.resolveUser(authHeader)
                .orElseThrow(() -> NghiepVuException.unauthorized("Vui lòng đăng nhập để xem thông báo đơn hàng."));
        DonHang dh = donHangRepository.findByMadonIgnoreCase(madon.trim())
                .orElseThrow(() -> NghiepVuException.notFound("Không tìm thấy đơn hàng " + madon + "."));

        boolean isStaffOrAdmin = sessionService.hasRole(user, "QUAN_TRI", "NHAN_VIEN");
        if (!isStaffOrAdmin && !Objects.equals(dh.getManguoidung(), user.getManguoidung())) {
            throw NghiepVuException.forbidden("Bạn không có quyền xem thông báo của đơn hàng này.");
        }
        return ResponseEntity.ok(thongBaoRepository.findByMadonhangOrderByNgayguiDescMathongbaoDesc(dh.getMadonhang()));
    }
}
