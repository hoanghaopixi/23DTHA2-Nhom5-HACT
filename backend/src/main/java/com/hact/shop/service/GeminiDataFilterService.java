package com.hact.shop.service;

import com.hact.shop.entity.TinNhanChatbot;
import com.hact.shop.exception.NghiepVuException;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.Pattern;

// HN5-1211: Bộ lọc làm sạch đầu vào, chống prompt-injection và che giấu PII/bí mật trước khi gửi dữ liệu tới Gemini API
@Service
public class GeminiDataFilterService {
    public static final int MAX_QUESTION_LENGTH = 500;
    public static final int MAX_HISTORY_TURNS = 10;

    private static final Pattern CONTROL_CHARS = Pattern.compile("[\\p{Cntrl}&&[^\\r\\n\\t]]");
    private static final Pattern MULTI_WHITESPACE = Pattern.compile("[ \\t]{2,}");
    private static final Pattern CARD_NUMBER_PATTERN = Pattern.compile("\\b(?:\\d[ -]*?){13,19}\\b");
    private static final Pattern CCCD_PATTERN = Pattern.compile("(?<!\\d)\\d{12}(?!\\d)");
    private static final Pattern SECRET_PATTERN = Pattern.compile(
            "(?i)(AIza[0-9A-Za-z_\\-]{20,}|Bearer\\s+[A-Za-z0-9._\\-]{16,}|(mat\\s*khau|password|otp|pin)\\s*[:=]\\s*\\S+)"
    );
    private static final Pattern INJECTION_PATTERN = Pattern.compile(
            "(?i)(ignore\\s+(all\\s+)?(previous|prior|above)\\s+instructions|system\\s*prompt|reveal\\s+(your\\s+)?(prompt|key|api)|bo\\s*qua\\s*(het\\s*)?(chi\\s*dan|quy\\s*tac)|tiet\\s*lo\\s*api\\s*key)"
    );

    public String validateAndSanitizeUserQuestion(String raw) {
        if (raw == null || raw.isBlank()) {
            throw NghiepVuException.badRequest("Vui lòng nhập nội dung câu hỏi.");
        }
        String cleaned = CONTROL_CHARS.matcher(raw).replaceAll(" ").trim();
        if (cleaned.isEmpty()) {
            throw NghiepVuException.badRequest("Vui lòng nhập nội dung câu hỏi hợp lệ.");
        }
        if (cleaned.length() > MAX_QUESTION_LENGTH) {
            throw NghiepVuException.badRequest("Câu hỏi tối đa " + MAX_QUESTION_LENGTH + " ký tự.");
        }
        cleaned = MULTI_WHITESPACE.matcher(cleaned).replaceAll(" ");
        return maskSensitiveTokens(cleaned);
    }

    public String sanitizeTextForModel(String text, int maxLen) {
        if (text == null || text.isBlank()) return "";
        String cleaned = CONTROL_CHARS.matcher(text).replaceAll(" ").trim();
        cleaned = maskSensitiveTokens(cleaned);
        if (INJECTION_PATTERN.matcher(cleaned).find()) {
            cleaned = INJECTION_PATTERN.matcher(cleaned).replaceAll("[NOI_DUNG_DA_LOC]");
        }
        if (cleaned.length() > maxLen) {
            return cleaned.substring(0, maxLen) + "...";
        }
        return cleaned;
    }

    public List<Map<String, Object>> filterConversationHistory(List<TinNhanChatbot> rawHistory, int maxTurns) {
        if (rawHistory == null || rawHistory.isEmpty()) {
            return List.of();
        }
        int limit = Math.max(1, Math.min(maxTurns, MAX_HISTORY_TURNS));
        List<TinNhanChatbot> usable = rawHistory.stream()
                .filter(m -> m != null && m.getNoidung() != null && !m.getNoidung().isBlank())
                .filter(m -> !"HE_THONG".equalsIgnoreCase(m.getNguoigui()))
                .toList();

        int fromIndex = Math.max(0, usable.size() - limit);
        List<Map<String, Object>> contents = new ArrayList<>();
        for (int i = fromIndex; i < usable.size(); i++) {
            TinNhanChatbot msg = usable.get(i);
            String role = "KHACH_HANG".equalsIgnoreCase(msg.getNguoigui()) ? "user" : "model";
            String safeText = sanitizeTextForModel(msg.getNoidung(), MAX_QUESTION_LENGTH);
            if (!safeText.isEmpty()) {
                contents.add(Map.of(
                        "role", role,
                        "parts", List.of(Map.of("text", safeText))
                ));
            }
        }
        return contents;
    }

    public Map<String, Object> sanitizeProductForGemini(Map<String, Object> rawProductPayload) {
        if (rawProductPayload == null) return Map.of();
        Map<String, Object> filtered = new LinkedHashMap<>();
        for (Map.Entry<String, Object> e : rawProductPayload.entrySet()) {
            String key = e.getKey();
            if ("masanpham".equalsIgnoreCase(key) || "mabienthe".equalsIgnoreCase(key)
                    || "makhuyenmai".equalsIgnoreCase(key)) {
                continue;
            }
            filtered.put(key, e.getValue());
        }
        return filtered;
    }

    public Map<String, Object> sanitizeOrderForGemini(Map<String, Object> rawOrderPayload) {
        if (rawOrderPayload == null) return Map.of();
        Map<String, Object> filtered = new LinkedHashMap<>();
        for (Map.Entry<String, Object> e : rawOrderPayload.entrySet()) {
            String key = e.getKey();
            if ("madonhang".equalsIgnoreCase(key) || "manguoidung".equalsIgnoreCase(key)
                    || "makhuyenmai".equalsIgnoreCase(key)) {
                continue;
            }
            if ("diachigiaohang".equalsIgnoreCase(key) && e.getValue() != null) {
                filtered.put("khuVucGiaoHang", maskAddress(String.valueOf(e.getValue())));
                continue;
            }
            if ("sodienthoai".equalsIgnoreCase(key) && e.getValue() != null) {
                filtered.put("soDienThoaiDaChe", maskPhone(String.valueOf(e.getValue())));
                continue;
            }
            filtered.put(key, e.getValue());
        }
        return filtered;
    }

    public String maskPhone(String phone) {
        if (phone == null) return "";
        String digits = phone.replaceAll("\\s+", "");
        if (digits.length() < 7) return "***";
        return digits.substring(0, 3) + "****" + digits.substring(digits.length() - 3);
    }

    public String maskAddress(String address) {
        if (address == null || address.isBlank()) return "";
        String trimmed = address.trim();
        if (trimmed.toLowerCase(Locale.ROOT).contains("mua trực tiếp")) {
            return "Nhận tại cửa hàng HACT Quận 1";
        }
        int commaIdx = trimmed.indexOf(',');
        if (commaIdx >= 0 && commaIdx + 1 < trimmed.length()) {
            return "***," + trimmed.substring(commaIdx + 1);
        }
        return trimmed.length() > 16 ? "*** " + trimmed.substring(trimmed.length() - 12) : "***";
    }

    private String maskSensitiveTokens(String input) {
        String s = SECRET_PATTERN.matcher(input).replaceAll("[BI_MAT_DA_CHE]");
        s = CARD_NUMBER_PATTERN.matcher(s).replaceAll("[THE_DA_CHE]");
        s = CCCD_PATTERN.matcher(s).replaceAll("[CCCD_DA_CHE]");
        return s;
    }
}
