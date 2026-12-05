package com.hact.shop.controller;

import com.hact.shop.entity.NguoiDung;
import com.hact.shop.entity.TokenDatLaiMatKhau;
import com.hact.shop.repository.NguoiDungRepository;
import com.hact.shop.repository.TokenDatLaiMatKhauRepository;
import com.hact.shop.service.SessionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

// HN5-1147, HN5-1149, HN5-1151, HN5-1141, HN5-1145: Auth, Token đặt lại mật khẩu & Kiểm tra quyền
@RestController
@RequestMapping("/api/auth")
@Tag(name = "Xác thực & Phân quyền (YC01)", description = "Đăng ký, đăng nhập, đăng xuất, quên mật khẩu và kiểm tra quyền")
public class AuthController {
    private final NguoiDungRepository nguoiDungRepository;
    private final TokenDatLaiMatKhauRepository tokenRepository;
    private final SessionService sessionService;

    public AuthController(
            NguoiDungRepository nguoiDungRepository,
            TokenDatLaiMatKhauRepository tokenRepository,
            SessionService sessionService) {
        this.nguoiDungRepository = nguoiDungRepository;
        this.tokenRepository = tokenRepository;
        this.sessionService = sessionService;
    }

    // HN5-1147: Tạo API đăng ký tài khoản
    @PostMapping("/dang-ky")
    @Operation(summary = "Đăng ký tài khoản khách hàng (băm BCrypt, chặn email trùng)")
    public ResponseEntity<?> dangKy(@RequestBody Map<String, String> body) {
        String hoten = Optional.ofNullable(body.get("hoten")).orElse("").trim();
        String email = Optional.ofNullable(body.get("email")).orElse("").trim().toLowerCase();
        String matkhau = Optional.ofNullable(body.get("matkhau")).orElse("");
        String sodienthoai = Optional.ofNullable(body.get("sodienthoai")).orElse("").trim();

        if (hoten.isEmpty() || email.isEmpty() || matkhau.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Họ tên, email không được trống và mật khẩu tối thiểu 6 ký tự."
            ));
        }
        if (nguoiDungRepository.existsByEmailIgnoreCase(email)) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "message", "Email đã được sử dụng. Vui lòng chọn email khác."
            ));
        }

        NguoiDung user = new NguoiDung();
        user.setHoten(hoten);
        user.setEmail(email);
        user.setMatkhaubam(sessionService.hashPassword(matkhau));
        user.setSodienthoai(sodienthoai);
        user.setVaitro("KHACH_HANG");
        user.setTrangthai("HOAT_DONG");
        NguoiDung saved = nguoiDungRepository.save(user);

        String token = sessionService.createSession(saved.getManguoidung());
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "message", "Đăng ký tài khoản thành công.",
                "token", token,
                "nguoiDung", saved,
                "quyen", sessionService.getPermissionsForRole(saved.getVaitro())
        ));
    }

    // HN5-1149: Tạo API đăng nhập
    @PostMapping("/dang-nhap")
    @Operation(summary = "Đăng nhập và mở phiên làm việc cho tài khoản đang hoạt động")
    public ResponseEntity<?> dangNhap(@RequestBody Map<String, String> body) {
        String email = Optional.ofNullable(body.get("email")).orElse("").trim().toLowerCase();
        String matkhau = Optional.ofNullable(body.get("matkhau")).orElse("");

        Optional<NguoiDung> opt = nguoiDungRepository.findByEmailIgnoreCase(email);
        if (opt.isEmpty() || !sessionService.verifyPassword(matkhau, opt.get().getMatkhaubam())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "message", "Email hoặc mật khẩu không chính xác."
            ));
        }

        NguoiDung user = opt.get();
        if ("BI_KHOA".equalsIgnoreCase(user.getTrangthai())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "message", "Tài khoản đang bị khóa. Vui lòng liên hệ quản trị viên."
            ));
        }

        String token = sessionService.createSession(user.getManguoidung());
        return ResponseEntity.ok(Map.of(
                "message", "Đăng nhập thành công.",
                "token", token,
                "nguoiDung", user,
                "quyen", sessionService.getPermissionsForRole(user.getVaitro())
        ));
    }

    // HN5-1151: Tạo API đăng xuất (từ chối dùng lại phiên cũ)
    @PostMapping("/dang-xuat")
    @Operation(summary = "Đăng xuất và thu hồi token phiên hiện tại")
    public ResponseEntity<?> dangXuat(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        boolean revoked = sessionService.revokeSession(authHeader);
        if (!revoked) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "message", "Phiên đăng nhập không hợp lệ hoặc đã kết thúc."
            ));
        }
        return ResponseEntity.ok(Map.of("message", "Đã đăng xuất thành công."));
    }

    // HN5-1145: Tạo API kiểm tra quyền theo vai trò
    @GetMapping("/kiem-tra-quyen")
    @Operation(summary = "Kiểm tra phiên hiện tại và danh sách quyền theo vai trò")
    public ResponseEntity<?> kiemTraQuyen(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        Optional<NguoiDung> userOpt = sessionService.resolveUser(authHeader);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "message", "Phiên đăng nhập không hợp lệ hoặc đã đăng xuất."
            ));
        }
        NguoiDung user = userOpt.get();
        return ResponseEntity.ok(Map.of(
                "nguoiDung", user,
                "vaitro", user.getVaitro(),
                "quyen", sessionService.getPermissionsForRole(user.getVaitro())
        ));
    }

    // HN5-1141: Tạo token đặt lại mật khẩu (ràng buộc tài khoản + hạn dùng 15 phút)
    @PostMapping("/quen-mat-khau")
    @Operation(summary = "Tạo token xác minh đặt lại mật khẩu (hạn 15 phút)")
    public ResponseEntity<?> quenMatKhau(@RequestBody Map<String, String> body) {
        String email = Optional.ofNullable(body.get("email")).orElse("").trim().toLowerCase();
        Optional<NguoiDung> opt = nguoiDungRepository.findByEmailIgnoreCase(email);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                    "message", "Không tìm thấy tài khoản gắn với email này."
            ));
        }

        TokenDatLaiMatKhau token = new TokenDatLaiMatKhau();
        token.setManguoidung(opt.get().getManguoidung());
        token.setChuoitoken("RST-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        token.setThoigianhethan(LocalDateTime.now().plusMinutes(15));
        token.setDasudung(false);
        tokenRepository.save(token);

        return ResponseEntity.ok(Map.of(
                "message", "Đã tạo liên kết đặt lại mật khẩu (hiệu lực 15 phút).",
                "maXacMinhDemo", token.getChuoitoken(),
                "thoigianhethan", token.getThoigianhethan().toString()
        ));
    }

    // HN5-1141 & HN5-1143: Xác minh token & đặt mật khẩu mới
    @PostMapping("/dat-lai-mat-khau")
    @Operation(summary = "Đặt lại mật khẩu mới bằng token hợp lệ (chỉ dùng 1 lần)")
    public ResponseEntity<?> datLaiMatKhau(@RequestBody Map<String, String> body) {
        String chuoitoken = Optional.ofNullable(body.get("token")).orElse("").trim();
        String matKhauMoi = Optional.ofNullable(body.get("matKhauMoi")).orElse("");

        if (matKhauMoi.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Mật khẩu mới phải có tối thiểu 6 ký tự."
            ));
        }

        Optional<TokenDatLaiMatKhau> tokenOpt = tokenRepository.findByChuoitoken(chuoitoken);
        if (tokenOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                    "message", "Mã đặt lại mật khẩu không hợp lệ."
            ));
        }

        TokenDatLaiMatKhau token = tokenOpt.get();
        if (Boolean.TRUE.equals(token.getDasudung())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                    "message", "Liên kết đặt lại mật khẩu này đã được sử dụng."
            ));
        }
        if (token.getThoigianhethan().isBefore(LocalDateTime.now())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                    "message", "Liên kết đặt lại mật khẩu đã hết hạn."
            ));
        }

        NguoiDung user = nguoiDungRepository.findById(token.getManguoidung()).orElseThrow();
        user.setMatkhaubam(sessionService.hashPassword(matKhauMoi));
        nguoiDungRepository.save(user);

        token.setDasudung(true);
        tokenRepository.save(token);

        return ResponseEntity.ok(Map.of(
                "message", "Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới."
        ));
    }
}
