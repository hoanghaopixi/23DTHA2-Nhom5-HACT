package com.hact.shop.service;

import com.hact.shop.entity.CauHinhHeThong;
import com.hact.shop.entity.NguoiDung;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.CauHinhHeThongRepository;
import com.hact.shop.repository.HoiThoaiChatbotRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

// HN5-1217: Quản lý cấu hình hệ thống & trạng thái Bật / Tạm dừng Chatbot AI theo phân quyền Quản trị viên
@Service
public class ChatbotTrangThaiService {
    private static final List<String> ALLOWED_CONFIG_KEYS = List.of(
            "CHATBOT_BAT",
            "CHATBOT_TEN_HIEN_THI",
            "CHATBOT_LOI_CHAO",
            "CHATBOT_THONG_BAO_TAM_DUNG",
            "CHINH_SACH_DOI_TRA",
            "CHINH_SACH_GIAO_HANG",
            "HOTLINE_CSKH"
    );

    private final CauHinhHeThongRepository cauHinhRepository;
    private final HoiThoaiChatbotRepository hoiThoaiRepository;
    private final GeminiApiClientService geminiClientService;
    private final SessionService sessionService;

    public ChatbotTrangThaiService(
            CauHinhHeThongRepository cauHinhRepository,
            HoiThoaiChatbotRepository hoiThoaiRepository,
            GeminiApiClientService geminiClientService,
            SessionService sessionService) {
        this.cauHinhRepository = cauHinhRepository;
        this.hoiThoaiRepository = hoiThoaiRepository;
        this.geminiClientService = geminiClientService;
        this.sessionService = sessionService;
    }

    @Transactional(readOnly = true)
    public boolean isChatbotEnabled() {
        return cauHinhRepository.findById("CHATBOT_BAT")
                .map(c -> !"false".equalsIgnoreCase(c.getGiatri().trim()))
                .orElse(true);
    }

    @Transactional(readOnly = true)
    public String getPausedNoticeMessage() {
        return readValue(
                "CHATBOT_THONG_BAO_TAM_DUNG",
                "Trợ lý đang tạm dừng. Bạn có thể nhắn cho nhân viên."
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getPublicStatus() {
        boolean enabled = isChatbotEnabled();
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("dangBat", enabled);
        res.put("tenHienThi", readValue("CHATBOT_TEN_HIEN_THI", "Trợ lý HACT"));
        res.put("loiChao", readValue("CHATBOT_LOI_CHAO",
                "Bạn cần tư vấn gì?"));
        res.put("thongBaoTamDung", getPausedNoticeMessage());
        res.put("lyDoTamDung", getPausedNoticeMessage());
        res.put("chinhSachDoiTra", readValue("CHINH_SACH_DOI_TRA",
                "Miễn phí đổi trả trong vòng 7 ngày đối với sản phẩm còn nguyên tem mác, chưa qua sử dụng."));
        res.put("chinhSachGiaoHang", readValue("CHINH_SACH_GIAO_HANG",
                "Giao hàng toàn quốc từ 2–4 ngày làm việc, miễn phí vận chuyển đơn website."));
        res.put("hotline", readValue("HOTLINE_CSKH", "0989 491 137"));
        res.put("daCauHinhGemini", geminiClientService.isApiKeyConfigured());
        return res;
    }

    @Transactional
    public Map<String, Object> toggleChatbot(String authHeader, boolean dangBat, String thongBaoTamDung) {
        NguoiDung actor = sessionService.resolveUser(authHeader)
                .orElseThrow(() -> NghiepVuException.unauthorized("Vui lòng đăng nhập cổng quản trị."));
        if (!sessionService.hasRole(actor, "QUAN_TRI")) {
            throw NghiepVuException.forbidden("Chỉ Quản trị viên mới được phép bật hoặc tắt Chatbot AI.");
        }

        upsertConfig("CHATBOT_BAT", String.valueOf(dangBat), "Bật hoặc tắt dịch vụ Chatbot AI trên website");
        if (thongBaoTamDung != null && !thongBaoTamDung.isBlank()) {
            upsertConfig("CHATBOT_THONG_BAO_TAM_DUNG", thongBaoTamDung.trim(),
                    "Thông báo hiển thị khi Chatbot AI tạm dừng");
        }

        Map<String, Object> payload = getAdminConfigs(authHeader);
        payload.put("message", dangBat
                ? "Đã bật lại Trợ lý AI HACT trên toàn website."
                : "Đã tạm dừng Trợ lý AI HACT. Khách hàng có thể gửi yêu cầu cho nhân viên CSKH.");
        return payload;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getAdminConfigs(String authHeader) {
        NguoiDung actor = sessionService.resolveUser(authHeader)
                .orElseThrow(() -> NghiepVuException.unauthorized("Vui lòng đăng nhập cổng quản trị."));
        if (!sessionService.hasRole(actor, "QUAN_TRI")) {
            throw NghiepVuException.forbidden("Chỉ Quản trị viên được xem cấu hình hệ thống chatbot.");
        }

        Map<String, String> values = new LinkedHashMap<>();
        for (String key : ALLOWED_CONFIG_KEYS) {
            values.put(key, readValue(key, ""));
        }

        long aiCount = hoiThoaiRepository.countByTrangthai("AI_DANG_XU_LY");
        long waitCount = hoiThoaiRepository.countByTrangthai("CHO_NHAN_VIEN");
        long staffCount = hoiThoaiRepository.countByTrangthai("NHAN_VIEN_DANG_XU_LY");
        long closedCount = hoiThoaiRepository.countByTrangthai("DA_DONG");

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("tongPhien", aiCount + waitCount + staffCount + closedCount);
        stats.put("soPhienAi", aiCount);
        stats.put("soPhienChoNhanVien", waitCount);
        stats.put("soPhienNhanVienXuLy", staffCount);
        stats.put("soPhienDaDong", closedCount);
        stats.put("daCauHinhGemini", geminiClientService.isApiKeyConfigured());
        stats.put("moHinhGemini", geminiClientService.getPrimaryModelName());

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("dangBat", isChatbotEnabled());
        res.put("cauHinh", values);
        res.put("danhSach", cauHinhRepository.findAll());
        res.put("thongKe", stats);
        return res;
    }

    @Transactional
    public Map<String, Object> updateConfigs(String authHeader, Map<String, Object> body) {
        NguoiDung actor = sessionService.resolveUser(authHeader)
                .orElseThrow(() -> NghiepVuException.unauthorized("Vui lòng đăng nhập cổng quản trị."));
        if (!sessionService.hasRole(actor, "QUAN_TRI")) {
            throw NghiepVuException.forbidden("Chỉ Quản trị viên được cập nhật cấu hình chatbot.");
        }
        if (body == null || body.isEmpty()) {
            throw NghiepVuException.badRequest("Không có cấu hình nào được gửi lên.");
        }

        for (Map.Entry<String, Object> entry : body.entrySet()) {
            String key = entry.getKey() == null ? "" : entry.getKey().trim().toUpperCase(Locale.ROOT);
            if (!ALLOWED_CONFIG_KEYS.contains(key)) {
                throw NghiepVuException.badRequest("Khóa cấu hình không hợp lệ: " + key);
            }
            String val = entry.getValue() == null ? "" : entry.getValue().toString().trim();
            if ("CHATBOT_BAT".equals(key) && !"true".equalsIgnoreCase(val) && !"false".equalsIgnoreCase(val)) {
                throw NghiepVuException.badRequest("CHATBOT_BAT chỉ nhận giá trị 'true' hoặc 'false'.");
            }
            if (val.isEmpty()) {
                throw NghiepVuException.badRequest("Giá trị của " + key + " không được để trống.");
            }
            upsertConfig(key, "CHATBOT_BAT".equals(key) ? val.toLowerCase(Locale.ROOT) : val, null);
        }

        Map<String, Object> res = getAdminConfigs(authHeader);
        res.put("message", "Đã lưu cấu hình Trợ lý AI & chính sách HACT thành công.");
        return res;
    }

    private String readValue(String key, String fallback) {
        return cauHinhRepository.findById(key)
                .map(CauHinhHeThong::getGiatri)
                .filter(v -> !v.isBlank())
                .orElse(fallback);
    }

    private void upsertConfig(String key, String value, String defaultDesc) {
        CauHinhHeThong cfg = cauHinhRepository.findById(key).orElseGet(() -> {
            CauHinhHeThong created = new CauHinhHeThong();
            created.setKhoacauhinh(key);
            created.setMota(defaultDesc);
            return created;
        });
        cfg.setGiatri(value);
        if (cfg.getMota() == null && defaultDesc != null) {
            cfg.setMota(defaultDesc);
        }
        cauHinhRepository.save(cfg);
    }
}
