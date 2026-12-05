package com.hact.shop.controller;

import com.hact.shop.entity.NguoiDung;
import com.hact.shop.repository.NguoiDungRepository;
import com.hact.shop.service.SessionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

// HN5-1137: Tạo API hồ sơ cá nhân (lấy chủ hồ sơ trực tiếp từ phiên đăng nhập)
@RestController
@RequestMapping("/api/ho-so")
@Tag(name = "Hồ sơ cá nhân (YC01)", description = "Xem và cập nhật thông tin cá nhân của tài khoản đang đăng nhập")
public class HoSoController {
    private final SessionService sessionService;
    private final NguoiDungRepository nguoiDungRepository;

    public HoSoController(SessionService sessionService, NguoiDungRepository nguoiDungRepository) {
        this.sessionService = sessionService;
        this.nguoiDungRepository = nguoiDungRepository;
    }

    @GetMapping
    @Operation(summary = "Lấy thông tin hồ sơ của người dùng đang đăng nhập")
    public ResponseEntity<?> getHoSo(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        Optional<NguoiDung> userOpt = sessionService.resolveUser(authHeader);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "message", "Vui lòng đăng nhập để xem hồ sơ cá nhân."
            ));
        }
        return ResponseEntity.ok(userOpt.get());
    }

    @PutMapping
    @Operation(summary = "Cập nhật họ tên, số điện thoại, địa chỉ hồ sơ cá nhân")
    public ResponseEntity<?> updateHoSo(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, String> body) {
        Optional<NguoiDung> userOpt = sessionService.resolveUser(authHeader);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "message", "Vui lòng đăng nhập để cập nhật hồ sơ."
            ));
        }

        NguoiDung user = userOpt.get();
        if (body.containsKey("hoten") && !body.get("hoten").trim().isEmpty()) {
            user.setHoten(body.get("hoten").trim());
        }
        if (body.containsKey("sodienthoai")) {
            user.setSodienthoai(body.get("sodienthoai").trim());
        }
        if (body.containsKey("diachi")) {
            user.setDiachi(body.get("diachi").trim());
        }

        NguoiDung saved = nguoiDungRepository.save(user);
        return ResponseEntity.ok(Map.of(
                "message", "Cập nhật hồ sơ thành công.",
                "nguoiDung", saved
        ));
    }
}
