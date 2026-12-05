package com.hact.shop.config;

import com.hact.shop.entity.NguoiDung;
import com.hact.shop.repository.NguoiDungRepository;
import com.hact.shop.service.SessionService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DataInitializer {
    @Bean
    public CommandLineRunner syncDemoAccounts(NguoiDungRepository repo, SessionService sessionService) {
        return args -> {
            String demoHash = sessionService.hashPassword("123456");
            // Đảm bảo các tài khoản mẫu trong MySQL dùng đúng BCrypt cho mật khẩu "123456"
            for (NguoiDung u : repo.findAll()) {
                if (!sessionService.verifyPassword("123456", u.getMatkhaubam())) {
                    u.setMatkhaubam(demoHash);
                    repo.save(u);
                }
            }
            // Bổ sung email ha.admin@hact.vn khớp Figma nếu chưa có
            if (!repo.existsByEmailIgnoreCase("ha.admin@hact.vn")) {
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
