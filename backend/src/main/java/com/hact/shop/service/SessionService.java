package com.hact.shop.service;

import com.hact.shop.entity.NguoiDung;
import com.hact.shop.repository.NguoiDungRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

// HN5-1145, HN5-1151, HN5-1238, HN5-1239: Quản lý phiên có thời hạn, thu hồi phiên khi đặt lại mật khẩu & phân quyền chặt chẽ
@Service
public class SessionService {
    public static final Set<String> VALID_ROLES = Set.of("KHACH_HANG", "NHAN_VIEN", "QUAN_TRI");

    private record SessionEntry(Long userId, Instant expiresAt) {}

    private final Map<String, SessionEntry> activeSessions = new ConcurrentHashMap<>();
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final SecureRandom secureRandom = new SecureRandom();
    private final NguoiDungRepository nguoiDungRepository;
    private final Duration sessionTtl;

    public SessionService(
            NguoiDungRepository nguoiDungRepository,
            @Value("${hact.session.ttl-minutes:1440}") long ttlMinutes) {
        this.nguoiDungRepository = nguoiDungRepository;
        this.sessionTtl = Duration.ofMinutes(Math.max(1, ttlMinutes));
    }

    public String hashPassword(String raw) {
        return passwordEncoder.encode(raw);
    }

    public boolean verifyPassword(String raw, String hashed) {
        if (raw == null || hashed == null) return false;
        return passwordEncoder.matches(raw, hashed);
    }

    public String createSession(Long userId) {
        purgeExpiredSessions();
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        activeSessions.put(token, new SessionEntry(userId, Instant.now().plus(sessionTtl)));
        return token;
    }

    public Instant getSessionExpiresAt(String token) {
        if (token == null) return null;
        SessionEntry entry = activeSessions.get(token);
        return entry == null ? null : entry.expiresAt();
    }

    public boolean revokeSession(String authHeader) {
        String token = extractBearerToken(authHeader);
        if (token == null) return false;
        return activeSessions.remove(token) != null;
    }

    // HN5-1238: Thu hồi toàn bộ phiên đang hoạt động của một người dùng (khi đặt lại mật khẩu hoặc khóa tài khoản)
    public int revokeAllSessionsForUser(Long userId) {
        if (userId == null) return 0;
        int removed = 0;
        Iterator<Map.Entry<String, SessionEntry>> it = activeSessions.entrySet().iterator();
        while (it.hasNext()) {
            if (userId.equals(it.next().getValue().userId())) {
                it.remove();
                removed++;
            }
        }
        return removed;
    }

    public Optional<NguoiDung> resolveUser(String authHeader) {
        String token = extractBearerToken(authHeader);
        if (token == null) return Optional.empty();
        SessionEntry entry = activeSessions.get(token);
        if (entry == null) return Optional.empty();
        if (entry.expiresAt().isBefore(Instant.now())) {
            activeSessions.remove(token);
            return Optional.empty();
        }
        Optional<NguoiDung> userOpt = nguoiDungRepository.findById(entry.userId());
        if (userOpt.isEmpty()) {
            activeSessions.remove(token);
            return Optional.empty();
        }
        NguoiDung user = userOpt.get();
        if (!"HOAT_DONG".equalsIgnoreCase(user.getTrangthai())) {
            activeSessions.remove(token);
            return Optional.empty();
        }
        return Optional.of(user);
    }

    public boolean isValidRole(String role) {
        if (role == null || role.isBlank()) return false;
        return VALID_ROLES.contains(role.trim().toUpperCase(Locale.ROOT));
    }

    public boolean hasRole(NguoiDung user, String... allowedRoles) {
        if (user == null || !isValidRole(user.getVaitro())) return false;
        for (String role : allowedRoles) {
            if (role.equalsIgnoreCase(user.getVaitro())) return true;
        }
        return false;
    }

    // HN5-1239: Không cấp mặc định quyền khách hàng cho vai trò không hợp lệ (fail-closed)
    public List<String> getPermissionsForRole(String role) {
        if (role == null || role.isBlank()) {
            return List.of();
        }
        String normalized = role.trim().toUpperCase(Locale.ROOT);
        if ("QUAN_TRI".equals(normalized)) {
            return List.of(
                    "XEM_TONG_QUAN", "QUAN_LY_DON_HANG", "QUAN_LY_SAN_PHAM",
                    "QUAN_LY_DANH_MUC", "QUAN_LY_TON_KHO", "QUAN_LY_KHUYEN_MAI",
                    "QUAN_LY_KHACH_HANG", "QUAN_LY_HOI_THOAI", "QUAN_LY_TAI_KHOAN",
                    "CAU_HINH_CHATBOT"
            );
        }
        if ("NHAN_VIEN".equals(normalized)) {
            return List.of(
                    "QUAN_LY_DON_HANG", "QUAN_LY_TON_KHO",
                    "QUAN_LY_KHACH_HANG", "QUAN_LY_HOI_THOAI"
            );
        }
        if ("KHACH_HANG".equals(normalized)) {
            return List.of("XEM_SAN_PHAM", "MUA_HANG", "XEM_DON_CA_NHAN", "SUA_HO_SO");
        }
        return List.of();
    }

    private void purgeExpiredSessions() {
        Instant now = Instant.now();
        activeSessions.entrySet().removeIf(e -> e.getValue().expiresAt().isBefore(now));
    }

    private String extractBearerToken(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) return null;
        return authHeader.substring(7).trim();
    }
}
