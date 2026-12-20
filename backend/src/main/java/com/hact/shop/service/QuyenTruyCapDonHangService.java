package com.hact.shop.service;

import com.hact.shop.entity.DonHang;
import com.hact.shop.entity.NguoiDung;
import com.hact.shop.exception.NghiepVuException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Objects;
import java.util.Optional;

// HN5-1247 & HN5-1248: Kiểm tra quyền xem / thanh toán đơn cho chủ đơn, nhân sự và khách vãng lai có mã tra cứu
@Service
public class QuyenTruyCapDonHangService {
    private final SessionService sessionService;
    private final byte[] secret;

    public QuyenTruyCapDonHangService(
            SessionService sessionService,
            @Value("${hact.order.lookup-secret:}") String configuredSecret) {
        this.sessionService = sessionService;
        if (configuredSecret == null || configuredSecret.isBlank()) {
            // Không cấu hình: sinh khóa ngẫu nhiên, mã tra cứu cũ hết hiệu lực khi khởi động lại backend
            this.secret = new byte[32];
            new SecureRandom().nextBytes(this.secret);
        } else {
            this.secret = configuredSecret.getBytes(StandardCharsets.UTF_8);
        }
    }

    // Mã tra cứu chỉ trả về một lần cho người vừa đặt đơn không có tài khoản
    public String taoMaTraCuu(DonHang donHang) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            byte[] digest = mac.doFinal(
                    (donHang.getMadonhang() + ":" + donHang.getMadon()).getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Không thể tạo mã tra cứu đơn hàng", ex);
        }
    }

    public void kiemTra(String authHeader, String maTraCuu, DonHang donHang) {
        Optional<NguoiDung> callerOpt = sessionService.resolveUser(authHeader);
        if (callerOpt.isPresent()) {
            NguoiDung caller = callerOpt.get();
            if (sessionService.hasRole(caller, "QUAN_TRI", "NHAN_VIEN")) return;
            if (donHang.getManguoidung() != null
                    && Objects.equals(donHang.getManguoidung(), caller.getManguoidung())) {
                return;
            }
        }
        if (donHang.getManguoidung() == null && maTraCuu != null
                && MessageDigest.isEqual(
                        taoMaTraCuu(donHang).getBytes(StandardCharsets.UTF_8),
                        maTraCuu.trim().getBytes(StandardCharsets.UTF_8))) {
            return;
        }
        if (callerOpt.isEmpty()) {
            throw NghiepVuException.unauthorized("Vui lòng đăng nhập để thao tác với đơn hàng này.");
        }
        throw NghiepVuException.forbidden("Bạn không có quyền truy cập đơn hàng này.");
    }
}
