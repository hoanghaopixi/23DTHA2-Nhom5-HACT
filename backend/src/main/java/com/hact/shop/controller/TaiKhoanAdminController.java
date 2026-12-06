package com.hact.shop.controller;

import com.hact.shop.entity.NguoiDung;
import com.hact.shop.repository.NguoiDungRepository;
import com.hact.shop.service.SessionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

// HN5-1139, HN5-1145 & HN5-1239: API quản lý tài khoản, khóa/mở khóa và kiểm tra vai trò hợp lệ
@RestController
@RequestMapping("/api/quan-tri/tai-khoan")
@Tag(name = "Quản trị tài khoản & Phân quyền (YC01)", description = "Chỉ Quản trị viên (QUAN_TRI) được truy cập")
public class TaiKhoanAdminController {
    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    private final NguoiDungRepository nguoiDungRepository;
    private final SessionService sessionService;

    public TaiKhoanAdminController(NguoiDungRepository nguoiDungRepository, SessionService sessionService) {
        this.nguoiDungRepository = nguoiDungRepository;
        this.sessionService = sessionService;
    }

    private ResponseEntity<?> requireAdmin(String authHeader) {
        Optional<NguoiDung> userOpt = sessionService.resolveUser(authHeader);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "message", "Chưa đăng nhập hoặc phiên đã hết hạn."
            ));
        }
        if (!sessionService.hasRole(userOpt.get(), "QUAN_TRI")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "message", "Từ chối truy cập: Chức năng chỉ dành cho Quản trị viên."
            ));
        }
        return null;
    }

    @GetMapping
    @Operation(summary = "Lấy danh sách toàn bộ tài khoản hệ thống (chỉ Quản trị viên)")
    public ResponseEntity<?> getAll(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        ResponseEntity<?> guard = requireAdmin(authHeader);
        if (guard != null) return guard;
        List<NguoiDung> list = nguoiDungRepository.findAll();
        return ResponseEntity.ok(list);
    }

    // HN5-1239: Kiểm tra vai trò và email hợp lệ trước khi lưu, tránh lỗi 500 từ ENUM MySQL
    @PostMapping
    @Operation(summary = "Quản trị viên cấp tài khoản mới và gán vai trò")
    public ResponseEntity<?> createAccount(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, String> body) {
        ResponseEntity<?> guard = requireAdmin(authHeader);
        if (guard != null) return guard;

        String hoten = Optional.ofNullable(body.get("hoten")).orElse("").trim();
        String email = Optional.ofNullable(body.get("email")).orElse("").trim().toLowerCase(Locale.ROOT);
        String matkhau = Optional.ofNullable(body.get("matkhau")).orElse("123456");
        String vaitro = Optional.ofNullable(body.get("vaitro")).orElse("NHAN_VIEN").trim().toUpperCase(Locale.ROOT);

        if (hoten.isEmpty() || email.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Vui lòng nhập họ tên và email."));
        }
        if (!EMAIL_PATTERN.matcher(email).matches()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Định dạng email không hợp lệ."));
        }
        if (matkhau.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("message", "Mật khẩu phải có tối thiểu 6 ký tự."));
        }
        if (!sessionService.isValidRole(vaitro)) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Vai trò không hợp lệ. Chỉ chấp nhận: KHACH_HANG, NHAN_VIEN, QUAN_TRI."
            ));
        }
        if (nguoiDungRepository.existsByEmailIgnoreCase(email)) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Email đã tồn tại."));
        }

        NguoiDung u = new NguoiDung();
        u.setHoten(hoten);
        u.setEmail(email);
        u.setMatkhaubam(sessionService.hashPassword(matkhau));
        u.setVaitro(vaitro);
        u.setTrangthai("HOAT_DONG");
        return ResponseEntity.status(HttpStatus.CREATED).body(nguoiDungRepository.save(u));
    }

    // HN5-1139 & HN5-1240: API khóa và mở khóa tài khoản (chặn tự khóa chính mình)
    @PatchMapping("/{id}/trang-thai")
    @Operation(summary = "Khóa hoặc mở khóa tài khoản (chỉ Quản trị viên)")
    public ResponseEntity<?> updateStatus(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        ResponseEntity<?> guard = requireAdmin(authHeader);
        if (guard != null) return guard;

        NguoiDung currentAdmin = sessionService.resolveUser(authHeader).orElseThrow();

        Optional<NguoiDung> opt = nguoiDungRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Không tìm thấy tài khoản."));
        }

        String nextStatus = Optional.ofNullable(body.get("trangthai")).orElse("").trim().toUpperCase(Locale.ROOT);
        if (!nextStatus.equals("HOAT_DONG") && !nextStatus.equals("BI_KHOA")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Trạng thái phải là HOAT_DONG hoặc BI_KHOA."));
        }

        NguoiDung target = opt.get();
        if (target.getManguoidung().equals(currentAdmin.getManguoidung()) && "BI_KHOA".equals(nextStatus)) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Không thể tự khóa tài khoản đang đăng nhập."
            ));
        }

        target.setTrangthai(nextStatus);
        nguoiDungRepository.save(target);

        if ("BI_KHOA".equals(nextStatus)) {
            sessionService.revokeAllSessionsForUser(target.getManguoidung());
        }

        return ResponseEntity.ok(Map.of(
                "message", "Đã cập nhật trạng thái tài khoản thành " + nextStatus,
                "nguoiDung", target
        ));
    }

    // HN5-1145, HN5-1239 & HN5-1241: Cập nhật vai trò (chặn tự hạ vai trò chính mình)
    @PatchMapping("/{id}/vai-tro")
    @Operation(summary = "Cập nhật vai trò người dùng (KHACH_HANG, NHAN_VIEN, QUAN_TRI)")
    public ResponseEntity<?> updateRole(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        ResponseEntity<?> guard = requireAdmin(authHeader);
        if (guard != null) return guard;

        NguoiDung currentAdmin = sessionService.resolveUser(authHeader).orElseThrow();

        Optional<NguoiDung> opt = nguoiDungRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Không tìm thấy tài khoản."));
        }

        String vaitro = Optional.ofNullable(body.get("vaitro")).orElse("").trim().toUpperCase(Locale.ROOT);
        if (!sessionService.isValidRole(vaitro)) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Vai trò không hợp lệ. Chỉ chấp nhận: KHACH_HANG, NHAN_VIEN, QUAN_TRI."
            ));
        }

        NguoiDung target = opt.get();
        if (target.getManguoidung().equals(currentAdmin.getManguoidung()) && !"QUAN_TRI".equals(vaitro)) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Không thể tự hạ vai trò của chính tài khoản đang đăng nhập."
            ));
        }

        target.setVaitro(vaitro);
        nguoiDungRepository.save(target);
        return ResponseEntity.ok(Map.of("message", "Đã cập nhật vai trò.", "nguoiDung", target));
    }
}
