package com.hact.shop.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// Xử lý tập trung ngoại lệ toàn hệ thống — trả JSON thống nhất, không lộ stack trace nội bộ
@RestControllerAdvice
public class GlobalExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);
    private static final Pattern TOO_LONG_PATTERN = Pattern.compile("Data too long for column '([^']+)'");
    private static final Map<String, String> COLUMN_LABELS = Map.of(
            "tenkhachhang", "Tên khách hàng",
            "sodienthoai", "Số điện thoại",
            "diachigiaohang", "Địa chỉ giao hàng",
            "madonngoai", "Mã đơn ngoài",
            "emailnhan", "Email nhận thông báo",
            "ghichu", "Ghi chú"
    );

    @ExceptionHandler(NghiepVuException.class)
    public ResponseEntity<Map<String, Object>> handleNghiepVu(NghiepVuException ex) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("message", ex.getMessage());
        return ResponseEntity.status(ex.getStatus()).body(body);
    }

    @ExceptionHandler({
            HttpMessageNotReadableException.class,
            MethodArgumentTypeMismatchException.class,
            NumberFormatException.class,
            IllegalArgumentException.class
    })
    public ResponseEntity<Map<String, Object>> handleBadInput(Exception ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("message", "Dữ liệu đầu vào không hợp lệ. Vui lòng kiểm tra lại định dạng trường gửi lên."));
    }

    // HN5-1249: Tranh chấp khóa tạm thời, client có thể gửi lại
    @ExceptionHandler(PessimisticLockingFailureException.class)
    public ResponseEntity<Map<String, Object>> handleLockConflict(PessimisticLockingFailureException ex) {
        log.warn("Lock conflict: {}", ex.getMostSpecificCause().getMessage());
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("message", "Dữ liệu đang được người khác cập nhật. Vui lòng thử lại."));
    }

    // HN5-1259: Phân biệt lỗi vượt độ dài cột với lỗi trùng dữ liệu
    public static Optional<String> describeTooLong(DataIntegrityViolationException ex) {
        Matcher m = TOO_LONG_PATTERN.matcher(String.valueOf(ex.getMostSpecificCause().getMessage()));
        if (!m.find()) return Optional.empty();
        String column = m.group(1).toLowerCase(Locale.ROOT);
        return Optional.of(COLUMN_LABELS.getOrDefault(column, "Trường " + column) + " vượt quá độ dài cho phép");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> handleDataIntegrity(DataIntegrityViolationException ex) {
        log.warn("Data integrity violation: {}", ex.getMostSpecificCause().getMessage());
        Optional<String> tooLong = describeTooLong(ex);
        if (tooLong.isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("message", tooLong.get() + "."));
        }
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("message", "Dữ liệu bị trùng lặp hoặc vi phạm ràng buộc toàn vẹn cơ sở dữ liệu."));
    }
}
