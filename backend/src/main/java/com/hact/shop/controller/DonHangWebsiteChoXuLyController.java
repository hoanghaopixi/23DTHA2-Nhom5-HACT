package com.hact.shop.controller;

import com.hact.shop.entity.BienTheSanPham;
import com.hact.shop.entity.ChiTietDonHang;
import com.hact.shop.entity.DonHang;
import com.hact.shop.entity.NguoiDung;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.BienTheSanPhamRepository;
import com.hact.shop.repository.DonHangRepository;
import com.hact.shop.service.LichSuMuaHangService;
import com.hact.shop.service.SessionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;

// HN5-1080: Nhân viên và Quản trị viên xem danh sách đơn mới đặt từ Website chờ xác nhận kèm tình trạng đủ/thiếu tồn kho
@RestController
@RequestMapping("/api/quan-tri/don-hang")
@Tag(name = "Quản trị Đơn hàng đa kênh (YC04, YC05)")
public class DonHangWebsiteChoXuLyController {
    private final DonHangRepository donHangRepository;
    private final BienTheSanPhamRepository bienTheRepository;
    private final LichSuMuaHangService lichSuMuaHangService;
    private final SessionService sessionService;

    public DonHangWebsiteChoXuLyController(
            DonHangRepository donHangRepository,
            BienTheSanPhamRepository bienTheRepository,
            LichSuMuaHangService lichSuMuaHangService,
            SessionService sessionService) {
        this.donHangRepository = donHangRepository;
        this.bienTheRepository = bienTheRepository;
        this.lichSuMuaHangService = lichSuMuaHangService;
        this.sessionService = sessionService;
    }

    @GetMapping("/website-cho-xu-ly")
    @Transactional(readOnly = true)
    @Operation(summary = "Lấy danh sách đơn mới từ Website đang ở trạng thái Chờ xác nhận kèm kiểm tra khả năng đáp ứng tồn kho")
    public ResponseEntity<Map<String, Object>> getPendingWebsiteOrders(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        NguoiDung actor = sessionService.resolveUser(authHeader)
                .orElseThrow(() -> NghiepVuException.unauthorized("Vui lòng đăng nhập cổng quản trị."));
        if (!sessionService.hasRole(actor, "QUAN_TRI", "NHAN_VIEN")) {
            throw NghiepVuException.forbidden("Chỉ Nhân viên và Quản trị viên được xem danh sách đơn chờ xử lý.");
        }

        List<DonHang> pending = lichSuMuaHangService.enrichOrders(
                donHangRepository.findByNguonbanAndTrangthaidonOrderByNgaydatDesc("WEBSITE", "CHO_XAC_NHAN")
        );

        Map<Long, Integer> stockMap = new HashMap<>();
        for (BienTheSanPham bt : bienTheRepository.findAll()) {
            stockMap.put(bt.getMabienthe(), bt.getSoluongton() == null ? 0 : bt.getSoluongton());
        }

        int readyCount = 0;
        List<Map<String, Object>> rows = new ArrayList<>();
        for (DonHang dh : pending) {
            boolean enoughStock = true;
            List<String> shortages = new ArrayList<>();
            if (dh.getChitiet() != null) {
                for (ChiTietDonHang ct : dh.getChitiet()) {
                    int stock = stockMap.getOrDefault(ct.getMabienthe(), 0);
                    if (stock < ct.getSoluong()) {
                        enoughStock = false;
                        shortages.add(ct.getMasku() + " (cần " + ct.getSoluong() + ", còn " + stock + ")");
                    }
                }
            }
            if (enoughStock) readyCount++;
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("donHang", dh);
            item.put("duTonKho", enoughStock);
            item.put("dongThieuTon", shortages);
            rows.add(item);
        }

        return ResponseEntity.ok(Map.of(
                "tongDonCho", pending.size(),
                "soDonDuTon", readyCount,
                "soDonThieuTon", pending.size() - readyCount,
                "danhSach", rows
        ));
    }
}
