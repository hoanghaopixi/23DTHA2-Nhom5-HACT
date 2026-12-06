package com.hact.shop.controller;

import com.hact.shop.entity.NguoiDung;
import com.hact.shop.entity.TokenDatLaiMatKhau;
import com.hact.shop.repository.NguoiDungRepository;
import com.hact.shop.repository.TokenDatLaiMatKhauRepository;
import com.hact.shop.service.SessionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Pattern;

// HN5-1147, HN5-1149, HN5-1151, HN5-1141, HN5-1145 + Fix HN5-1233, HN5-1235, HN5-1236, HN5-1237, HN5-1238, HN5-1239
@RestController
@RequestMapping("/api/auth")
@Tag(name = "Xác thực & Phân quyền (YC01)", description = "Đăng ký, đăng nhập, đăng xuất, quên mật khẩu và kiểm tra quyền")
public class AuthController {
    private static final Logger log = LoggerFactory.getLogger(AuthController.class);
    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");
    private static final Pattern PHONE_PATTERN =
            Pattern.compile("^(0|\\+84)[0-9]{9,10}$");
    private static final String FORGOT_PASSWORD_NEUTRAL_MESSAGE =
            "Nếu email tồn tại và tài khoản đang hoạt động, hướng dẫn đặt lại mật khẩu đã được gửi.";

    private final NguoiDungRepository nguoiDungRepository;
    private final TokenDatLaiMatKhauRepository tokenRepository;
    private final SessionService sessionService;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthController(
            NguoiDungRepository nguoiDungRepository,
            TokenDatLaiMatKhauRepository tokenRepository,
            SessionService sessionService) {
        this.nguoiDungRepository = nguoiDungRepository;
        this.tokenRepository = tokenRepository;
        this.sessionService = sessionService;
    }

    // HN5-1147 & HN5-1237: Tạo API đăng ký tài khoản (kiểm tra định dạng email & số điện thoại)
    @PostMapping("/dang-ky")
    @Operation(summary = "Đăng ký tài khoản khách hàng (băm BCrypt, kiểm tra email/SĐT, chặn email trùng)")
    public ResponseEntity<?> dangKy(@RequestBody Map<String, String> body) {
        String hoten = Optional.ofNullable(body.get("hoten")).orElse("").trim();
        String email = Optional.ofNullable(body.get("email")).orElse("").trim().toLowerCase(Locale.ROOT);
        String matkhau = Optional.ofNullable(body.get("matkhau")).orElse("");
        String sodienthoai = Optional.ofNullable(body.get("sodienthoai")).orElse("").trim();

        if (hoten.isEmpty() || email.isEmpty() || matkhau.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Họ tên, email không được trống và mật khẩu tối thiểu 6 ký tự."
            ));
        }
        if (!EMAIL_PATTERN.matcher(email).matches()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Định dạng email không hợp lệ."
            ));
        }
        if (!sodienthoai.isEmpty() && !PHONE_PATTERN.matcher(sodienthoai).matches()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Số điện thoại không hợp lệ (cần 10-11 chữ số, bắt đầu bằng 0 hoặc +84)."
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
        user.setSodienthoai(sodienthoai.isEmpty() ? null : sodienthoai);
        user.setVaitro("KHACH_HANG");
        user.setTrangthai("HOAT_DONG");
        NguoiDung saved = nguoiDungRepository.save(user);

        String token = sessionService.createSession(saved.getManguoidung());
        Instant expiresAt = sessionService.getSessionExpiresAt(token);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "message", "Đăng ký tài khoản thành công.",
                "token", token,
                "hetHanPhien", expiresAt != null ? expiresAt.toString() : "",
                "nguoiDung", saved,
                "quyen", sessionService.getPermissionsForRole(saved.getVaitro())
        ));
    }

    // HN5-1149: Tạo API đăng nhập
    @PostMapping("/dang-nhap")
    @Operation(summary = "Đăng nhập và mở phiên làm việc có thời hạn cho tài khoản đang hoạt động")
    public ResponseEntity<?> dangNhap(@RequestBody Map<String, String> body) {
        String email = Optional.ofNullable(body.get("email")).orElse("").trim().toLowerCase(Locale.ROOT);
        String matkhau = Optional.ofNullable(body.get("matkhau")).orElse("");

        Optional<NguoiDung> opt = nguoiDungRepository.findByEmailIgnoreCase(email);
        if (opt.isEmpty() || !sessionService.verifyPassword(matkhau, opt.get().getMatkhaubam())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "message", "Email hoặc mật khẩu không chính xác."
            ));
        }

        NguoiDung user = opt.get();
        if (!"HOAT_DONG".equalsIgnoreCase(user.getTrangthai())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "message", "Tài khoản đang bị khóa. Vui lòng liên hệ quản trị viên."
            ));
        }
        if (!sessionService.isValidRole(user.getVaitro())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "message", "Vai trò tài khoản không hợp lệ. Vui lòng liên hệ quản trị viên."
            ));
        }

        String token = sessionService.createSession(user.getManguoidung());
        Instant expiresAt = sessionService.getSessionExpiresAt(token);
        return ResponseEntity.ok(Map.of(
                "message", "Đăng nhập thành công.",
                "token", token,
                "hetHanPhien", expiresAt != null ? expiresAt.toString() : "",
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

    // HN5-1145 & HN5-1239: Tạo API kiểm tra quyền theo vai trò (từ chối vai trò không hợp lệ)
    @GetMapping("/kiem-tra-quyen")
    @Operation(summary = "Kiểm tra phiên hiện tại và danh sách quyền theo vai trò")
    public ResponseEntity<?> kiemTraQuyen(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        Optional<NguoiDung> userOpt = sessionService.resolveUser(authHeader);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "message", "Phiên đăng nhập không hợp lệ, đã hết hạn hoặc đã đăng xuất."
            ));
        }
        NguoiDung user = userOpt.get();
        if (!sessionService.isValidRole(user.getVaitro())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "message", "Vai trò tài khoản không hợp lệ.",
                    "quyen", List.of()
            ));
        }
        return ResponseEntity.ok(Map.of(
                "nguoiDung", user,
                "vaitro", user.getVaitro(),
                "quyen", sessionService.getPermissionsForRole(user.getVaitro())
        ));
    }

    // HN5-1141, HN5-1233, HN5-1235, HN5-1236: Không trả token trong response, phản hồi đồng nhất chống dò email, không tạo token cho tài khoản bị khóa
    @PostMapping("/quen-mat-khau")
    @Operation(summary = "Gửi yêu cầu đặt lại mật khẩu (không tiết lộ token hay trạng thái tồn tại email)")
    public ResponseEntity<?> quenMatKhau(@RequestBody Map<String, String> body) {
        String email = Optional.ofNullable(body.get("email")).orElse("").trim().toLowerCase(Locale.ROOT);
        if (email.isEmpty() || !EMAIL_PATTERN.matcher(email).matches()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Vui lòng nhập địa chỉ email hợp lệ."
            ));
        }

        Optional<NguoiDung> opt = nguoiDungRepository.findByEmailIgnoreCase(email);
        if (opt.isPresent()) {
            NguoiDung user = opt.get();
            if ("HOAT_DONG".equalsIgnoreCase(user.getTrangthai())) {
                // Vô hiệu hóa các token đặt lại cũ chưa sử dụng của tài khoản này
                List<TokenDatLaiMatKhau> oldTokens = tokenRepository.findByManguoidungAndDasudungFalse(user.getManguoidung());
                for (TokenDatLaiMatKhau old : oldTokens) {
                    old.setDasudung(true);
                }
                if (!oldTokens.isEmpty()) {
                    tokenRepository.saveAll(oldTokens);
                }

                byte[] randomBytes = new byte[24];
                secureRandom.nextBytes(randomBytes);
                String resetCode = "RST-" + Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);

                TokenDatLaiMatKhau token = new TokenDatLaiMatKhau();
                token.setManguoidung(user.getManguoidung());
                token.setChuoitoken(resetCode);
                token.setThoigianhethan(LocalDateTime.now().plusMinutes(15));
                token.setDasudung(false);
                tokenRepository.save(token);

                // Chỉ ghi log phía server (mô phỏng kênh gửi email), tuyệt đối không trả về trong HTTP response
                log.info("[MAIL-SIMULATION] Password reset token created for userId={} (valid 15m): {}",
                        user.getManguoidung(), resetCode);
            } else {
                log.info("[SECURITY] Skipped password reset token creation for locked userId={}",
                        user.getManguoidung());
            }
        }

        return ResponseEntity.ok(Map.of("message", FORGOT_PASSWORD_NEUTRAL_MESSAGE));
    }

    // HN5-1141, HN5-1143, HN5-1236, HN5-1238: Chặn tài khoản bị khóa đặt lại mật khẩu và thu hồi toàn bộ phiên cũ
    @PostMapping("/dat-lai-mat-khau")
    @Operation(summary = "Đặt lại mật khẩu mới bằng token hợp lệ (chỉ dùng 1 lần, thu hồi toàn bộ phiên cũ)")
    public ResponseEntity<?> datLaiMatKhau(@RequestBody Map<String, String> body) {
        String chuoitoken = Optional.ofNullable(body.get("token")).orElse("").trim();
        String matKhauMoi = Optional.ofNullable(body.get("matKhauMoi")).orElse("");

        if (chuoitoken.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Vui lòng nhập mã đặt lại mật khẩu."
            ));
        }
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

        Optional<NguoiDung> userOpt = nguoiDungRepository.findById(token.getManguoidung());
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                    "message", "Tài khoản không tồn tại."
            ));
        }

        NguoiDung user = userOpt.get();
        if (!"HOAT_DONG".equalsIgnoreCase(user.getTrangthai())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "message", "Tài khoản đang bị khóa, không thể đặt lại mật khẩu."
            ));
        }

        user.setMatkhaubam(sessionService.hashPassword(matKhauMoi));
        nguoiDungRepository.save(user);

        // Đánh dấu toàn bộ token đặt lại mật khẩu của người dùng đã sử dụng
        List<TokenDatLaiMatKhau> activeTokens = tokenRepository.findByManguoidungAndDasudungFalse(user.getManguoidung());
        for (TokenDatLaiMatKhau t : activeTokens) {
            t.setDasudung(true);
        }
        token.setDasudung(true);
        tokenRepository.saveAll(activeTokens);
        tokenRepository.save(token);

        // HN5-1238: Thu hồi toàn bộ phiên đăng nhập cũ của người dùng sau khi đổi mật khẩu
        sessionService.revokeAllSessionsForUser(user.getManguoidung());

        return ResponseEntity.ok(Map.of(
                "message", "Đặt lại mật khẩu thành công. Tất cả phiên đăng nhập cũ đã được đăng xuất."
        ));
    }
}
