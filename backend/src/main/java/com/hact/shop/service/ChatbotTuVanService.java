package com.hact.shop.service;

import com.hact.shop.entity.BienTheSanPham;
import com.hact.shop.entity.HoiThoaiChatbot;
import com.hact.shop.entity.NguoiDung;
import com.hact.shop.entity.SanPham;
import com.hact.shop.entity.TinNhanChatbot;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.BienTheSanPhamRepository;
import com.hact.shop.repository.HoiThoaiChatbotRepository;
import com.hact.shop.repository.SanPhamRepository;
import com.hact.shop.repository.TinNhanChatbotRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

// HN5-1088: Điều phối hỏi đáp sản phẩm, giá, tồn kho SKU & lịch sử chat khách hàng qua Gemini API + MySQL
@Service
public class ChatbotTuVanService {
    private final HoiThoaiChatbotRepository hoiThoaiRepository;
    private final TinNhanChatbotRepository tinNhanRepository;
    private final SanPhamRepository sanPhamRepository;
    private final BienTheSanPhamRepository bienTheRepository;
    private final SessionService sessionService;
    private final GeminiDataFilterService filterService;
    private final GeminiApiClientService geminiClientService;
    private final ChatbotTrangThaiService trangThaiService;
    private final ChatbotSanPhamToolService sanPhamToolService;

    public ChatbotTuVanService(
            HoiThoaiChatbotRepository hoiThoaiRepository,
            TinNhanChatbotRepository tinNhanRepository,
            SanPhamRepository sanPhamRepository,
            BienTheSanPhamRepository bienTheRepository,
            SessionService sessionService,
            GeminiDataFilterService filterService,
            GeminiApiClientService geminiClientService,
            ChatbotTrangThaiService trangThaiService,
            ChatbotSanPhamToolService sanPhamToolService) {
        this.hoiThoaiRepository = hoiThoaiRepository;
        this.tinNhanRepository = tinNhanRepository;
        this.sanPhamRepository = sanPhamRepository;
        this.bienTheRepository = bienTheRepository;
        this.sessionService = sessionService;
        this.filterService = filterService;
        this.geminiClientService = geminiClientService;
        this.trangThaiService = trangThaiService;
        this.sanPhamToolService = sanPhamToolService;
    }

    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> ask(
            String authHeader,
            String chatSessionId,
            String guestOrderToken,
            Map<String, Object> body) {
        if (body == null) {
            throw NghiepVuException.badRequest("Vui lòng nhập nội dung câu hỏi.");
        }
        String rawQuestion = body.get("noidung") != null ? body.get("noidung").toString() : "";
        String cleanQuestion = filterService.validateAndSanitizeUserQuestion(rawQuestion);
        String phoneVerify = body.get("soDienThoaiXacThuc") != null ? body.get("soDienThoaiXacThuc").toString().trim()
                : "";

        Long requestedConvId = parseOptionalLong(body.get("mahoithoai"));
        Optional<NguoiDung> callerOpt = sessionService.resolveUser(authHeader);
        String cleanSession = normalizeSessionId(chatSessionId);

        HoiThoaiChatbot conv = resolveOrCreateConversation(requestedConvId, callerOpt.orElse(null), cleanSession);

        // Chặn trả lời AI khi Chatbot đang tạm dừng (trừ khi nhân viên đã tiếp nhận hội
        // thoại đó)
        if (!trangThaiService.isChatbotEnabled()
                && "AI_DANG_XU_LY".equalsIgnoreCase(conv.getTrangthai())) {
            throw new NghiepVuException(HttpStatus.SERVICE_UNAVAILABLE, trangThaiService.getPausedNoticeMessage());
        }

        // Cập nhật ngữ cảnh sản phẩm / biến thể SKU đang xem nếu khách chuyển trang sản
        // phẩm
        ProductContext context = applyProductContext(conv, Objects.toString(body.get("mamau"), ""),
                Objects.toString(body.get("masku"), ""));

        List<TinNhanChatbot> historyBefore = new ArrayList<>(
                tinNhanRepository.findByHoithoai_MahoithoaiOrderByThoigianAscMatinnhanAsc(conv.getMahoithoai()));

        TinNhanChatbot userMsg = new TinNhanChatbot();
        userMsg.setHoithoai(conv);
        userMsg.setNguoigui("KHACH_HANG");
        userMsg.setNoidung(cleanQuestion);
        tinNhanRepository.saveAndFlush(userMsg);

        // Nếu hội thoại đang chờ nhân viên hoặc đã do nhân viên tiếp nhận -> giữ trong
        // hộp thư, không để AI chen ngang
        if ("CHO_NHAN_VIEN".equalsIgnoreCase(conv.getTrangthai())
                || "NHAN_VIEN_DANG_XU_LY".equalsIgnoreCase(conv.getTrangthai())) {
            conv.setNgaycapnhat(LocalDateTime.now());
            hoiThoaiRepository.saveAndFlush(conv);
            List<TinNhanChatbot> allMsgs = tinNhanRepository
                    .findByHoithoai_MahoithoaiOrderByThoigianAscMatinnhanAsc(conv.getMahoithoai());

            Map<String, Object> res = new LinkedHashMap<>();
            res.put("mahoithoai", conv.getMahoithoai());
            res.put("trangthai", conv.getTrangthai());
            res.put("traLoi", "CHO_NHAN_VIEN".equalsIgnoreCase(conv.getTrangthai())
                    ? "Tin nhắn của bạn đã được bổ sung vào hàng chờ nhân viên HACT."
                    : "Tin nhắn của bạn đã được gửi trực tiếp tới nhân viên đang hỗ trợ.");
            context.addCodes(res);
            res.put("daChuyenNhanVien", true);
            res.put("goiYChuyenNhanVien", false);
            res.put("tinNhan", allMsgs);
            return res;
        }

        // Nếu khách từng đóng hội thoại trước đó và nhắn tiếp câu mới -> mở lại luồng
        // AI
        if ("DA_DONG".equalsIgnoreCase(conv.getTrangthai())) {
            conv.setTrangthai("AI_DANG_XU_LY");
        }

        String questionForModel = phoneVerify.isBlank()
                ? cleanQuestion
                : cleanQuestion + " (SĐT xác thực: " + phoneVerify + ")";

        GeminiApiClientService.GeminiReplyResult replyResult = geminiClientService.generateGroundedReply(
                authHeader, guestOrderToken, questionForModel, historyBefore, context.product(), context.variant());

        TinNhanChatbot botMsg = new TinNhanChatbot();
        botMsg.setHoithoai(conv);
        botMsg.setNguoigui("CHATBOT_AI");
        botMsg.setNoidung(replyResult.traLoi());
        tinNhanRepository.saveAndFlush(botMsg);

        conv.setNgaycapnhat(LocalDateTime.now());
        hoiThoaiRepository.saveAndFlush(conv);

        List<TinNhanChatbot> allMsgs = tinNhanRepository
                .findByHoithoai_MahoithoaiOrderByThoigianAscMatinnhanAsc(conv.getMahoithoai());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("mahoithoai", conv.getMahoithoai());
        response.put("trangthai", conv.getTrangthai());
        context.addCodes(response);
        response.put("traLoi", replyResult.traLoi());
        response.put("moHinh", replyResult.moHinh());
        response.put("suDungGeminiApi", replyResult.suDungGeminiApi());
        response.put("maDonTraCuu", replyResult.maDonTraCuu());
        response.put("sizeDeXuat", replyResult.sizeDeXuat());
        response.put("goiYChuyenNhanVien", replyResult.goiYChuyenNhanVien());
        response.put("sanPhamGoiY", replyResult.sanPhamGoiY() != null ? replyResult.sanPhamGoiY() : List.of());
        response.put("tinNhan", allMsgs);
        return response;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getConversationForCustomer(
            String authHeader,
            String chatSessionId,
            Long mahoithoai) {
        HoiThoaiChatbot conv = hoiThoaiRepository.findById(mahoithoai)
                .orElseThrow(() -> NghiepVuException.notFound("Không tìm thấy hội thoại #" + mahoithoai + "."));
        verifyConversationOwnershipOrThrow(authHeader, chatSessionId, conv);

        List<TinNhanChatbot> msgs = tinNhanRepository
                .findByHoithoai_MahoithoaiOrderByThoigianAscMatinnhanAsc(conv.getMahoithoai());

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("mahoithoai", conv.getMahoithoai());
        res.put("trangthai", conv.getTrangthai());
        readProductContext(conv).addCodes(res);
        res.put("ngaytao", conv.getNgaytao());
        res.put("ngaycapnhat", conv.getNgaycapnhat());
        res.put("tinNhan", msgs);
        return res;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getQuickProductStock(String maMauOrSku) {
        if (maMauOrSku == null || maMauOrSku.isBlank()) {
            throw NghiepVuException.badRequest("Vui lòng cung cấp mã mẫu sản phẩm hoặc mã SKU.");
        }
        Map<String, Object> res = sanPhamToolService.traCuuSanPham(maMauOrSku.trim(), "", "", "");
        Object count = res.get("soMauTimThay");
        if (count instanceof Number n && n.intValue() == 0) {
            throw NghiepVuException.notFound("Không tìm thấy sản phẩm hoặc mã SKU: " + maMauOrSku);
        }
        return res;
    }

    public HoiThoaiChatbot resolveOrCreateConversation(Long requestedConvId, NguoiDung caller, String cleanSession) {
        if (requestedConvId != null) {
            Optional<HoiThoaiChatbot> opt = hoiThoaiRepository.findById(requestedConvId);
            if (opt.isPresent()) {
                HoiThoaiChatbot existing = opt.get();
                if (canAccessConversation(caller, cleanSession, existing)) {
                    if (caller != null && existing.getManguoidung() == null
                            && !sessionService.hasRole(caller, "QUAN_TRI", "NHAN_VIEN")) {
                        existing.setManguoidung(caller.getManguoidung());
                        existing.setMaphien(null);
                        return hoiThoaiRepository.saveAndFlush(existing);
                    }
                    return existing;
                }
            }
        }
        HoiThoaiChatbot created = new HoiThoaiChatbot();
        created.setManguoidung(caller != null ? caller.getManguoidung() : null);
        created.setMaphien(caller == null ? cleanSession : null);
        created.setTrangthai("AI_DANG_XU_LY");
        return hoiThoaiRepository.saveAndFlush(created);
    }

    public void verifyConversationOwnershipOrThrow(String authHeader, String chatSessionId, HoiThoaiChatbot conv) {
        Optional<NguoiDung> callerOpt = sessionService.resolveUser(authHeader);
        String cleanSession = normalizeSessionId(chatSessionId);
        if (!canAccessConversation(callerOpt.orElse(null), cleanSession, conv)) {
            if (callerOpt.isEmpty()) {
                throw NghiepVuException
                        .unauthorized("Bạn cần đăng nhập hoặc sử dụng đúng phiên trình duyệt đã tạo hội thoại này.");
            }
            throw NghiepVuException.forbidden("Bạn không có quyền truy cập hội thoại của khách hàng khác.");
        }
    }

    public boolean canAccessConversation(NguoiDung caller, String cleanSession, HoiThoaiChatbot conv) {
        if (caller != null && sessionService.hasRole(caller, "QUAN_TRI", "NHAN_VIEN")) {
            return true;
        }
        if (conv.getManguoidung() != null && caller != null
                && Objects.equals(conv.getManguoidung(), caller.getManguoidung())) {
            return true;
        }
        return conv.getManguoidung() == null && cleanSession != null && !cleanSession.isBlank()
                && cleanSession.equals(conv.getMaphien());
    }

    public String normalizeSessionId(String rawSession) {
        if (rawSession == null || rawSession.isBlank())
            return null;
        String clean = rawSession.trim();
        return clean.length() > 80 ? clean.substring(0, 80) : clean;
    }

    record ProductContext(SanPham product, BienTheSanPham variant) {
        void addCodes(Map<String, Object> response) {
            response.put("mamau", product == null ? null : product.getMamau());
            response.put("masku", variant == null ? null : variant.getMasku());
        }
    }

    ProductContext readProductContext(HoiThoaiChatbot conversation) {
        if (conversation.getMasku() != null) {
            var variant = bienTheRepository.findByMaskuIgnoreCase(conversation.getMasku());
            if (variant.isPresent()) return new ProductContext(variant.get().getSanpham(), variant.get());
        }
        SanPham product = conversation.getMamau() == null ? null
                : sanPhamRepository.findByMamau(conversation.getMamau()).orElse(null);
        return new ProductContext(product, null);
    }

    ProductContext applyProductContext(HoiThoaiChatbot conversation, String model, String sku) {
        String modelCode = Objects.toString(model, "").trim().toUpperCase(Locale.ROOT);
        String skuCode = Objects.toString(sku, "").trim();
        if (!skuCode.isEmpty()) {
            BienTheSanPham variant = bienTheRepository.findByMaskuIgnoreCase(skuCode)
                    .orElseThrow(() -> NghiepVuException.badRequest("Mã SKU không tồn tại."));
            SanPham product = variant.getSanpham();
            if (product == null || (!modelCode.isEmpty() && !modelCode.equalsIgnoreCase(product.getMamau()))) {
                throw NghiepVuException.badRequest("Mã SKU không thuộc mẫu sản phẩm đã chọn.");
            }
            conversation.setMamau(null);
            conversation.setMasku(variant.getMasku());
            return new ProductContext(product, variant);
        }
        if (!modelCode.isEmpty()) {
            SanPham product = sanPhamRepository.findByMamau(modelCode)
                    .orElseThrow(() -> NghiepVuException.badRequest("Mã mẫu sản phẩm không tồn tại."));
            conversation.setMasku(null);
            conversation.setMamau(product.getMamau());
            return new ProductContext(product, null);
        }
        return readProductContext(conversation);
    }

    private Long parseOptionalLong(Object val) {
        if (val == null)
            return null;
        String s = val.toString().trim();
        if (s.isEmpty() || "null".equalsIgnoreCase(s))
            return null;
        return Long.parseLong(s);
    }
}
