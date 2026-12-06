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
import java.util.regex.Pattern;

// HN5-1137 & HN5-1242: API hồ sơ cá nhân có kiểm tra hợp lệ họ tên và định dạng số điện thoại
@RestController
@RequestMapping("/api/ho-so")
@Tag(name = "Hồ sơ cá nhân (YC01)", description = "Xem và cập nhật thông tin cá nhân của tài khoản đang đăng nhập")
public class HoSoController {
    private static final Pattern PHONE_PATTERN = Pattern.compile("^(0|\\+84)[0-9]{9,10}$");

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

        if (body.containsKey("hoten")) {
            String hoten = Optional.ofNullable(body.get("hoten")).orElse("").trim();
            if (hoten.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "message", "Họ tên không được để trống."
                ));
            }
            user.setHoten(hoten);
        }

        if (body.containsKey("sodienthoai")) {
            String sodienthoai = Optional.ofNullable(body.get("sodienthoai")).orElse("").trim();
            if (!sodienthoai.isEmpty() && !PHONE_PATTERN.matcher(sodienthoai).matches()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "message", "Số điện thoại không hợp lệ (cần 10-11 chữ số, bắt đầu bằng 0 hoặc +84)."
                ));
            }
            user.setSodienthoai(sodienthoai.isEmpty() ? null : sodienthoai);
        }

        if (body.containsKey("diachi")) {
            String diachi = Optional.ofNullable(body.get("diachi")).orElse("").trim();
            user.setDiachi(diachi.isEmpty() ? null : diachi);
        }

        NguoiDung saved = nguoiDungRepository.save(user);
        return ResponseEntity.ok(Map.of(
                "message", "Cập nhật hồ sơ thành công.",
                "nguoiDung", saved
        ));
    }
}
