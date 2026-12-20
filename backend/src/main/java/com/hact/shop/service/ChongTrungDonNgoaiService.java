package com.hact.shop.service;

import com.hact.shop.entity.DonHang;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.DonHangRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

// HN5-1179: Quy tắc chuẩn hóa nguồn bán và chống nhập trùng đơn hàng ngoài theo cặp (nguonban, madonngoai)
@Service
public class ChongTrungDonNgoaiService {
    private static final Set<String> VALID_CHANNELS = Set.of(
            "WEBSITE", "TAI_CUA_HANG", "FACEBOOK", "ZALO", "SHOPEE", "TIKTOK"
    );

    private static final Map<String, String> CHANNEL_ALIASES = Map.ofEntries(
            Map.entry("WEBSITE", "WEBSITE"),
            Map.entry("WEB", "WEBSITE"),
            Map.entry("TAI_CUA_HANG", "TAI_CUA_HANG"),
            Map.entry("TAICUAHANG", "TAI_CUA_HANG"),
            Map.entry("TẠI CỬA HÀNG", "TAI_CUA_HANG"),
            Map.entry("CUA HANG", "TAI_CUA_HANG"),
            Map.entry("CỬA HÀNG", "TAI_CUA_HANG"),
            Map.entry("POS", "TAI_CUA_HANG"),
            Map.entry("FACEBOOK", "FACEBOOK"),
            Map.entry("FB", "FACEBOOK"),
            Map.entry("ZALO", "ZALO"),
            Map.entry("SHOPEE", "SHOPEE"),
            Map.entry("TIKTOK", "TIKTOK"),
            Map.entry("TIK TOK", "TIKTOK")
    );

    private final DonHangRepository donHangRepository;

    public ChongTrungDonNgoaiService(DonHangRepository donHangRepository) {
        this.donHangRepository = donHangRepository;
    }

    public String normalizeChannel(String rawChannel) {
        if (rawChannel == null) return "";
        String cleaned = rawChannel.trim().toUpperCase(Locale.ROOT).replaceAll("\\s+", " ");
        String mapped = CHANNEL_ALIASES.get(cleaned);
        if (mapped != null) return mapped;
        String collapsed = cleaned.replace(" ", "").replace("-", "_");
        mapped = CHANNEL_ALIASES.get(collapsed);
        if (mapped != null) return mapped;
        return VALID_CHANNELS.contains(cleaned) ? cleaned : "";
    }

    public boolean isValidChannel(String normalizedChannel) {
        return normalizedChannel != null && VALID_CHANNELS.contains(normalizedChannel);
    }

    public String buildBatchKey(String normalizedChannel, String madonngoai) {
        if (normalizedChannel == null || normalizedChannel.isBlank()
                || madonngoai == null || madonngoai.isBlank()) {
            return "";
        }
        return normalizedChannel.trim().toUpperCase(Locale.ROOT)
                + "::" + madonngoai.trim().toLowerCase(Locale.ROOT);
    }

    @Transactional(readOnly = true)
    public Optional<String> checkDuplicateForCsvRow(
            String normalizedChannel,
            String madonngoai,
            Set<String> seenBatchKeys) {
        if (!isValidChannel(normalizedChannel) || madonngoai == null || madonngoai.isBlank()) {
            return Optional.empty();
        }
        String cleanExt = madonngoai.trim();
        String batchKey = buildBatchKey(normalizedChannel, cleanExt);

        // Kiểm tra trùng ngay trong cùng lô tệp CSV trước (ERR-08)
        if (seenBatchKeys != null && seenBatchKeys.contains(batchKey)) {
            return Optional.of("Trùng mã đơn ngoài ngay trong tệp CSV");
        }
        if (seenBatchKeys != null) {
            seenBatchKeys.add(batchKey);
        }

        // Kiểm tra trùng với đơn hàng đã lưu trong CSDL (ERR-07)
        Optional<DonHang> existingOpt =
                donHangRepository.findByNguonbanAndMadonngoaiIgnoreCase(normalizedChannel, cleanExt);
        if (existingOpt.isPresent()) {
            return Optional.of("Trùng mã đơn ngoài với đơn " + existingOpt.get().getMadon());
        }
        return Optional.empty();
    }

    @Transactional(readOnly = true)
    public void assertUniqueExternalOrderOrThrow(String normalizedChannel, String madonngoai) {
        if (!isValidChannel(normalizedChannel) || madonngoai == null || madonngoai.isBlank()) {
            return;
        }
        String cleanExt = madonngoai.trim();
        Optional<DonHang> existingOpt =
                donHangRepository.findByNguonbanAndMadonngoaiIgnoreCase(normalizedChannel, cleanExt);
        if (existingOpt.isPresent()) {
            throw NghiepVuException.badRequest(
                    "Mã đơn ngoài \"" + cleanExt + "\" đã tồn tại trên kênh "
                            + normalizedChannel + " (đơn " + existingOpt.get().getMadon() + ").");
        }
    }
}
