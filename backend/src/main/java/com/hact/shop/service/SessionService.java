package com.hact.shop.service;

import com.hact.shop.entity.NguoiDung;
import com.hact.shop.repository.NguoiDungRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

// HN5-1145, HN5-1151: Quản lý phiên đăng nhập, thu hồi phiên khi đăng xuất & kiểm tra quyền theo vai trò
@Service
public class SessionService {
    private final Map<String, Long> activeSessions = new ConcurrentHashMap<>();
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final NguoiDungRepository nguoiDungRepository;

    public SessionService(NguoiDungRepository nguoiDungRepository) {
        this.nguoiDungRepository = nguoiDungRepository;
    }

    public String hashPassword(String raw) {
        return passwordEncoder.encode(raw);
    }

    public boolean verifyPassword(String raw, String hashed) {
        if (raw == null || hashed == null) return false;
        return passwordEncoder.matches(raw, hashed);
    }

    public String createSession(Long userId) {
        String token = UUID.randomUUID().toString();
        activeSessions.put(token, userId);
        return token;
    }

    public boolean revokeSession(String authHeader) {
        String token = extractBearerToken(authHeader);
        if (token == null) return false;
        return activeSessions.remove(token) != null;
    }

    public Optional<NguoiDung> resolveUser(String authHeader) {
        String token = extractBearerToken(authHeader);
        if (token == null) return Optional.empty();
        Long userId = activeSessions.get(token);
        if (userId == null) return Optional.empty();
        Optional<NguoiDung> userOpt = nguoiDungRepository.findById(userId);
        if (userOpt.isPresent() && "BI_KHOA".equals(userOpt.get().getTrangthai())) {
            activeSessions.remove(token);
            return Optional.empty();
        }
        return userOpt;
    }

    public boolean hasRole(NguoiDung user, String... allowedRoles) {
        if (user == null || user.getVaitro() == null) return false;
        for (String role : allowedRoles) {
            if (role.equalsIgnoreCase(user.getVaitro())) return true;
        }
        return false;
    }

    public List<String> getPermissionsForRole(String role) {
        if ("QUAN_TRI".equalsIgnoreCase(role)) {
            return List.of(
                    "XEM_TONG_QUAN", "QUAN_LY_DON_HANG", "QUAN_LY_SAN_PHAM",
                    "QUAN_LY_DANH_MUC", "QUAN_LY_TON_KHO", "QUAN_LY_KHUYEN_MAI",
                    "QUAN_LY_KHACH_HANG", "QUAN_LY_HOI_THOAI", "QUAN_LY_TAI_KHOAN",
                    "CAU_HINH_CHATBOT"
            );
        }
        if ("NHAN_VIEN".equalsIgnoreCase(role)) {
            return List.of(
                    "QUAN_LY_DON_HANG", "QUAN_LY_TON_KHO",
                    "QUAN_LY_KHACH_HANG", "QUAN_LY_HOI_THOAI"
            );
        }
        return List.of("XEM_SAN_PHAM", "MUA_HANG", "XEM_DON_CA_NHAN", "SUA_HO_SO");
    }

    private String extractBearerToken(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) return null;
        return authHeader.substring(7).trim();
    }
}
