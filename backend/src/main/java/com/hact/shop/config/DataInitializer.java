package com.hact.shop.config;

import com.hact.shop.entity.NguoiDung;
import com.hact.shop.repository.NguoiDungRepository;
import com.hact.shop.service.SessionService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.regex.Pattern;

// HN5-1234: Chỉ băm mật khẩu cho tài khoản seed chưa có BCrypt hợp lệ, không ghi đè mật khẩu người dùng đã đổi
@Configuration
public class DataInitializer {
    private static final String LEGACY_SEED_PLACEHOLDER_HASH =
            "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";
    private static final Pattern BCRYPT_PATTERN =
            Pattern.compile("^\\$2[aby]\\$\\d{2}\\$[./A-Za-z0-9]{53}$");

    private boolean needsInitialHashMigration(String storedHash) {
        if (storedHash == null || storedHash.isBlank()) {
            return true;
        }
        if (LEGACY_SEED_PLACEHOLDER_HASH.equals(storedHash)) {
            return true;
        }
        return !BCRYPT_PATTERN.matcher(storedHash).matches();
    }

    @Bean
    public CommandLineRunner syncDemoAccounts(NguoiDungRepository repo, SessionService sessionService) {
        return args -> {
            String demoHash = null;
            for (NguoiDung u : repo.findAll()) {
                if (needsInitialHashMigration(u.getMatkhaubam())) {
                    if (demoHash == null) {
                        demoHash = sessionService.hashPassword("123456");
                    }
                    u.setMatkhaubam(demoHash);
                    repo.save(u);
                }
            }
            // Bổ sung email ha.admin@hact.vn khớp Figma nếu chưa có
            if (!repo.existsByEmailIgnoreCase("ha.admin@hact.vn")) {
                if (demoHash == null) {
                    demoHash = sessionService.hashPassword("123456");
                }
                NguoiDung ha = new NguoiDung();
                ha.setHoten("Hà");
                ha.setEmail("ha.admin@hact.vn");
                ha.setMatkhaubam(demoHash);
                ha.setSodienthoai("0989491137");
                ha.setDiachi("Cửa hàng HACT Quận 1, TP.HCM");
                ha.setVaitro("QUAN_TRI");
                ha.setTrangthai("HOAT_DONG");
                repo.save(ha);
            }
        };
    }
}
