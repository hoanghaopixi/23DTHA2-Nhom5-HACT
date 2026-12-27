package com.hact.shop.service;

import com.hact.shop.entity.*;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// HN5-1220: Nghiệp vụ chuyển hội thoại cho nhân viên CSKH, xem hàng chờ & tiếp nhận / phản hồi / đóng hội thoại
@Service
public class HoiThoaiNhanVienService {
    private static final Pattern ORDER_CODE_PATTERN = Pattern.compile("\\b(HACT-\\d{3,10})\\b", Pattern.CASE_INSENSITIVE);
    private static final Set<String> VALID_TARGET_STATUSES = Set.of("CHO_NHAN_VIEN", "DA_DONG");

    private final HoiThoaiChatbotRepository hoiThoaiRepository;
    private final TinNhanChatbotRepository tinNhanRepository;
    private final NguoiDungRepository nguoiDungRepository;
    private final DonHangRepository donHangRepository;
    private final SessionService sessionService;
    private final GeminiDataFilterService filterService;
    private final ChatbotTuVanService chatbotTuVanService;

    public HoiThoaiNhanVienService(
            HoiThoaiChatbotRepository hoiThoaiRepository,
            TinNhanChatbotRepository tinNhanRepository,
            NguoiDungRepository nguoiDungRepository,
            DonHangRepository donHangRepository,
            SessionService sessionService,
            GeminiDataFilterService filterService,
            ChatbotTuVanService chatbotTuVanService) {
        this.hoiThoaiRepository = hoiThoaiRepository;
        this.tinNhanRepository = tinNhanRepository;
        this.nguoiDungRepository = nguoiDungRepository;
        this.donHangRepository = donHangRepository;
        this.sessionService = sessionService;
        this.filterService = filterService;
        this.chatbotTuVanService = chatbotTuVanService;
    }

    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> handoffToStaff(
            String authHeader,
            String chatSessionId,
            Map<String, Object> body) {
        Optional<NguoiDung> callerOpt = sessionService.resolveUser(authHeader);
        String cleanSession = chatbotTuVanService.normalizeSessionId(chatSessionId);

        Long requestedConvId = null;
        if (body != null && body.get("mahoithoai") != null && !"null".equalsIgnoreCase(String.valueOf(body.get("mahoithoai")))) {
            String rawId = String.valueOf(body.get("mahoithoai")).trim();
            if (!rawId.isEmpty()) requestedConvId = Long.parseLong(rawId);
        }

        HoiThoaiChatbot conv = chatbotTuVanService.resolveOrCreateConversation(
                requestedConvId, callerOpt.orElse(null), cleanSession
        );

        var context = chatbotTuVanService.applyProductContext(conv,
                body == null ? null : str(body.get("mamau")), body == null ? null : str(body.get("masku")));
        if (body != null) {
            String tenKhach = str(body.get("tenkhach"));
            String lienHe = str(body.get("lienhe"));
            String lyDo = str(body.get("lydochuyen"));

            NguoiDung owner = callerOpt.filter(u -> conv.getManguoidung() != null
                    && conv.getManguoidung().equals(u.getManguoidung())).orElse(null);
            if (!tenKhach.isEmpty()) {
                conv.setTenkhach(owner != null && tenKhach.equals(str(owner.getHoten()))
                        ? null : truncate(tenKhach, 120));
            }
            if (!lienHe.isEmpty()) {
                // Only omit the resolved default. An explicit email instead of the default phone is an override.
                String defaultContact = owner == null ? "" : firstNonBlank(owner.getSodienthoai(), owner.getEmail());
                conv.setLienhe(lienHe.equals(defaultContact) ? null : truncate(lienHe, 150));
            }
            if (!lyDo.isEmpty()) {
                conv.setLydochuyen(truncate(filterService.sanitizeTextForModel(lyDo, 250), 255));
            }
        }

        boolean wasAlreadyWaiting = "CHO_NHAN_VIEN".equalsIgnoreCase(conv.getTrangthai())
                || "NHAN_VIEN_DANG_XU_LY".equalsIgnoreCase(conv.getTrangthai());

        if (!"NHAN_VIEN_DANG_XU_LY".equalsIgnoreCase(conv.getTrangthai())) {
            conv.setTrangthai("CHO_NHAN_VIEN");
        }
        conv.setNgaycapnhat(LocalDateTime.now());
        HoiThoaiChatbot saved = hoiThoaiRepository.saveAndFlush(conv);

        if (!wasAlreadyWaiting) {
            TinNhanChatbot sysMsg = new TinNhanChatbot();
            sysMsg.setHoithoai(saved);
            sysMsg.setNguoigui("HE_THONG");
            sysMsg.setNoidung("Đã chuyển hội thoại HT-" + saved.getMahoithoai() + " sang hàng chờ nhân viên HACT.");
            tinNhanRepository.saveAndFlush(sysMsg);
        }

        List<TinNhanChatbot> allMsgs = tinNhanRepository
                .findByHoithoai_MahoithoaiOrderByThoigianAscMatinnhanAsc(saved.getMahoithoai());

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("mahoithoai", saved.getMahoithoai());
        res.put("maHienThi", "HT-" + saved.getMahoithoai());
        res.put("trangthai", saved.getTrangthai());
        context.addCodes(res);
        res.put("message", "Đã chuyển hội thoại HT-" + saved.getMahoithoai()
                + " cho nhân viên hỗ trợ.");
        res.put("tinNhan", allMsgs);
        return res;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listConversationsForStaff(
            String authHeader,
            String trangThaiFilter,
            String keywordRaw) {
        NguoiDung actor = requireStaffActor(authHeader, "Chỉ nhân viên hoặc quản trị viên mới có quyền xem hộp thoại.");
        String statusFilter = trangThaiFilter == null ? "" : trangThaiFilter.trim().toUpperCase(Locale.ROOT);
        if ("ALL".equals(statusFilter) || "TAT_CA".equals(statusFilter)) statusFilter = "";
        String kw = keywordRaw == null ? "" : keywordRaw.trim().toLowerCase(Locale.ROOT);

        List<HoiThoaiChatbot> rawList = statusFilter.isEmpty()
                ? hoiThoaiRepository.findAllByOrderByNgaycapnhatDescMahoithoaiDesc()
                : hoiThoaiRepository.findByTrangthaiOrderByNgaycapnhatDescMahoithoaiDesc(statusFilter);

        Map<Long, NguoiDung> userCache = new HashMap<>();
        for (NguoiDung u : nguoiDungRepository.findAll()) {
            userCache.put(u.getManguoidung(), u);
        }

        List<Map<String, Object>> results = new ArrayList<>();
        for (HoiThoaiChatbot conv : rawList) {
            Map<String, Object> dto = buildAdminConversationDto(conv, userCache);
            if (!kw.isEmpty() && !matchesSearch(dto, kw)) {
                continue;
            }
            results.add(dto);
        }
        return results;
    }

    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> claimConversation(String authHeader, Long id) {
        NguoiDung actor = requireStaffActor(authHeader, "Chỉ nhân viên hoặc quản trị viên mới có quyền tiếp nhận hội thoại.");
        HoiThoaiChatbot conv = hoiThoaiRepository.findById(id)
                .orElseThrow(() -> NghiepVuException.notFound("Không tìm thấy hội thoại #" + id + "."));

        if ("DA_DONG".equalsIgnoreCase(conv.getTrangthai())) {
            throw NghiepVuException.badRequest("Hội thoại #" + id + " đã đóng. Vui lòng mở lại trước khi tiếp nhận.");
        }

        boolean alreadyClaimedBySame = "NHAN_VIEN_DANG_XU_LY".equalsIgnoreCase(conv.getTrangthai())
                && Objects.equals(conv.getNhanvientiepnhan(), actor.getManguoidung());

        conv.setTrangthai("NHAN_VIEN_DANG_XU_LY");
        conv.setNhanvientiepnhan(actor.getManguoidung());
        if (conv.getThoigiantiepnhan() == null) {
            conv.setThoigiantiepnhan(LocalDateTime.now());
        }
        conv.setNgaycapnhat(LocalDateTime.now());
        HoiThoaiChatbot saved = hoiThoaiRepository.saveAndFlush(conv);

        if (!alreadyClaimedBySame) {
            TinNhanChatbot sysMsg = new TinNhanChatbot();
            sysMsg.setHoithoai(saved);
            sysMsg.setNguoigui("HE_THONG");
            sysMsg.setNoidung(actor.getHoten() + " đã tiếp nhận hội thoại.");
            tinNhanRepository.saveAndFlush(sysMsg);
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("message", "Đã tiếp nhận hội thoại HT-" + id + ".");
        res.put("hoiThoai", buildSingleAdminDto(saved));
        return res;
    }

    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> replyToConversation(String authHeader, Long id, String rawContent) {
        NguoiDung actor = requireStaffActor(authHeader, "Chỉ nhân viên hoặc quản trị viên mới có quyền phản hồi hội thoại.");
        HoiThoaiChatbot conv = hoiThoaiRepository.findById(id)
                .orElseThrow(() -> NghiepVuException.notFound("Không tìm thấy hội thoại #" + id + "."));

        if ("DA_DONG".equalsIgnoreCase(conv.getTrangthai())) {
            throw NghiepVuException.badRequest("Hội thoại đã đóng, không thể gửi thêm phản hồi.");
        }

        String content = rawContent == null ? "" : rawContent.trim();
        if (content.isEmpty()) {
            throw NghiepVuException.badRequest("Nội dung phản hồi không được để trống.");
        }

        conv.setTrangthai("NHAN_VIEN_DANG_XU_LY");
        if (conv.getNhanvientiepnhan() == null) {
            conv.setNhanvientiepnhan(actor.getManguoidung());
        }
        if (conv.getThoigiantiepnhan() == null) {
            conv.setThoigiantiepnhan(LocalDateTime.now());
        }
        conv.setNgaycapnhat(LocalDateTime.now());
        HoiThoaiChatbot saved = hoiThoaiRepository.saveAndFlush(conv);

        TinNhanChatbot reply = new TinNhanChatbot();
        reply.setHoithoai(saved);
        reply.setNguoigui("NHAN_VIEN");
        reply.setNoidung(content);
        tinNhanRepository.saveAndFlush(reply);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("message", "Đã gửi phản hồi tới khách hàng.");
        res.put("hoiThoai", buildSingleAdminDto(saved));
        return res;
    }

    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> updateStatus(String authHeader, Long id, String nextStatusRaw) {
        NguoiDung actor = requireStaffActor(authHeader, "Chỉ nhân viên hoặc quản trị viên mới có quyền cập nhật trạng thái hội thoại.");
        HoiThoaiChatbot conv = hoiThoaiRepository.findById(id)
                .orElseThrow(() -> NghiepVuException.notFound("Không tìm thấy hội thoại #" + id + "."));

        String target = nextStatusRaw == null ? "" : nextStatusRaw.trim().toUpperCase(Locale.ROOT);
        if (!VALID_TARGET_STATUSES.contains(target)) {
            throw NghiepVuException.badRequest("Trạng thái hội thoại không hợp lệ (chỉ hỗ trợ CHO_NHAN_VIEN hoặc DA_DONG).");
        }

        conv.setTrangthai(target);
        if ("CHO_NHAN_VIEN".equals(target)) {
            conv.setNhanvientiepnhan(null);
            conv.setThoigiantiepnhan(null);
        }
        conv.setNgaycapnhat(LocalDateTime.now());
        HoiThoaiChatbot saved = hoiThoaiRepository.saveAndFlush(conv);

        TinNhanChatbot sysMsg = new TinNhanChatbot();
        sysMsg.setHoithoai(saved);
        sysMsg.setNguoigui("HE_THONG");
        sysMsg.setNoidung("DA_DONG".equals(target)
                ? actor.getHoten() + " đã hoàn tất và đóng hội thoại."
                : "Hội thoại đã được chuyển lại danh sách chờ nhân viên.");
        tinNhanRepository.saveAndFlush(sysMsg);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("message", "DA_DONG".equals(target)
                ? "Đã hoàn tất và đóng hội thoại HT-" + id + "."
                : "Đã trả hội thoại HT-" + id + " về danh sách chờ.");
        res.put("hoiThoai", buildSingleAdminDto(saved));
        return res;
    }

    private Map<String, Object> buildSingleAdminDto(HoiThoaiChatbot conv) {
        Map<Long, NguoiDung> cache = new HashMap<>();
        if (conv.getManguoidung() != null) {
            nguoiDungRepository.findById(conv.getManguoidung()).ifPresent(u -> cache.put(u.getManguoidung(), u));
        }
        if (conv.getNhanvientiepnhan() != null) {
            nguoiDungRepository.findById(conv.getNhanvientiepnhan()).ifPresent(u -> cache.put(u.getManguoidung(), u));
        }
        return buildAdminConversationDto(conv, cache);
    }

    private Map<String, Object> buildAdminConversationDto(HoiThoaiChatbot conv, Map<Long, NguoiDung> userCache) {
        NguoiDung customer = conv.getManguoidung() != null ? userCache.get(conv.getManguoidung()) : null;
        NguoiDung staff = conv.getNhanvientiepnhan() != null ? userCache.get(conv.getNhanvientiepnhan()) : null;

        String tenKhach = firstNonBlank(conv.getTenkhach(), customer != null ? customer.getHoten() : null, "Khách vãng lai");
        String lienHe = firstNonBlank(
                conv.getLienhe(),
                customer != null ? customer.getSodienthoai() : null,
                customer != null ? customer.getEmail() : null,
                "Phiên trình duyệt"
        );
        String email = customer != null && customer.getEmail() != null ? customer.getEmail() : "";

        List<TinNhanChatbot> msgs = tinNhanRepository
                .findByHoithoai_MahoithoaiOrderByThoigianAscMatinnhanAsc(conv.getMahoithoai());

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("mahoithoai", conv.getMahoithoai());
        res.put("maHienThi", "HT-" + conv.getMahoithoai());
        res.put("trangthai", conv.getTrangthai());
        res.put("tenKhachHang", tenKhach);
        res.put("lienHe", lienHe);
        res.put("email", email);
        res.put("lyDoChuyen", conv.getLydochuyen() != null ? conv.getLydochuyen() : "");
        res.put("tenNhanVienTiepNhan", staff != null ? staff.getHoten() : null);
        res.put("thoigiantiepnhan", conv.getThoigiantiepnhan());
        res.put("ngaytao", conv.getNgaytao());
        res.put("ngaycapnhat", conv.getNgaycapnhat());
        res.put("sanPham", resolveProductContext(conv));
        res.put("donHangLienQuan", resolveRelatedOrder(customer, msgs));
        res.put("tinNhan", msgs);
        return res;
    }

    private Map<String, Object> resolveProductContext(HoiThoaiChatbot conv) {
        var context = chatbotTuVanService.readProductContext(conv);
        SanPham sp = context.product();
        BienTheSanPham bt = context.variant();
        if (sp == null) return null;
        var eligible = sp.getDanhsachbienthe().stream()
                .filter(v -> "DANG_BAN".equals(sp.getTrangthai()))
                .filter(v -> "DANG_BAN".equals(v.getTrangthai()) && v.getSoluongton() != null && v.getSoluongton() > 0)
                .toList();
        Map<String, Object> p = new LinkedHashMap<>();
        p.put("id", sp.getMamau());
        p.put("name", sp.getTensanpham());
        p.put("sku", bt != null ? bt.getMasku() : null);
        p.put("color", bt != null ? bt.getMausac() : null);
        p.put("size", bt != null ? bt.getKichco() : null);
        p.put("price", bt != null ? bt.getGiaban() : eligible.stream().map(BienTheSanPham::getGiaban)
                .filter(Objects::nonNull).min(java.math.BigDecimal::compareTo).orElse(null));
        p.put("stock", bt != null ? bt.getSoluongton() : Integer.valueOf(eligible.stream().mapToInt(BienTheSanPham::getSoluongton).sum()));
        p.put("image", bt != null && bt.getHinhanh() != null ? bt.getHinhanh() : sp.getAnhdaidien());
        return p;
    }

    private Map<String, Object> resolveRelatedOrder(NguoiDung customer, List<TinNhanChatbot> msgs) {
        DonHang dh = null;
        for (int i = msgs.size() - 1; i >= 0; i--) {
            Matcher m = ORDER_CODE_PATTERN.matcher(msgs.get(i).getNoidung() == null ? "" : msgs.get(i).getNoidung());
            if (m.find()) {
                Optional<DonHang> found = donHangRepository.findByMadonIgnoreCase(m.group(1).toUpperCase(Locale.ROOT));
                if (found.isPresent()) {
                    dh = found.get();
                    break;
                }
            }
        }
        if (dh == null && customer != null) {
            List<DonHang> orders = donHangRepository.findByManguoidungOrderByNgaydatDesc(customer.getManguoidung());
            if (!orders.isEmpty()) dh = orders.get(0);
        }
        if (dh == null) return null;

        Map<String, Object> o = new LinkedHashMap<>();
        o.put("madon", dh.getMadon());
        o.put("tongtien", dh.getTongtien());
        o.put("trangthaidon", dh.getTrangthaidon());
        o.put("trangthaithanhtoan", dh.getTrangthaithanhtoan());
        return o;
    }

    @SuppressWarnings("unchecked")
    private boolean matchesSearch(Map<String, Object> dto, String kw) {
        if (contains(dto.get("maHienThi"), kw)
                || contains(dto.get("tenKhachHang"), kw)
                || contains(dto.get("lienHe"), kw)
                || contains(dto.get("lyDoChuyen"), kw)) {
            return true;
        }
        if (dto.get("sanPham") instanceof Map<?, ?> sp) {
            if (contains(sp.get("id"), kw) || contains(sp.get("name"), kw) || contains(sp.get("sku"), kw)) {
                return true;
            }
        }
        if (dto.get("donHangLienQuan") instanceof Map<?, ?> dh && contains(dh.get("madon"), kw)) {
            return true;
        }
        Object msgsObj = dto.get("tinNhan");
        if (msgsObj instanceof List<?> list) {
            for (Object item : list) {
                if (item instanceof TinNhanChatbot msg && contains(msg.getNoidung(), kw)) {
                    return true;
                }
            }
        }
        return false;
    }

    private boolean contains(Object val, String kw) {
        return val != null && val.toString().toLowerCase(Locale.ROOT).contains(kw);
    }

    private String firstNonBlank(String... candidates) {
        for (String c : candidates) {
            if (c != null && !c.isBlank()) return c.trim();
        }
        return "";
    }

    private String str(Object o) {
        return o == null ? "" : o.toString().trim();
    }

    private NguoiDung requireStaffActor(String authHeader, String forbiddenMsg) {
        NguoiDung actor = sessionService.resolveUser(authHeader)
                .orElseThrow(() -> com.hact.shop.exception.NghiepVuException
                        .unauthorized("Vui lòng đăng nhập tài khoản nhân viên hoặc quản trị."));
        if (!sessionService.hasRole(actor, "QUAN_TRI", "NHAN_VIEN")) {
            throw com.hact.shop.exception.NghiepVuException.forbidden(forbiddenMsg);
        }
        return actor;
    }

    private String truncate(String s, int max) {
        return s.length() <= max ? s : s.substring(0, max);
    }
}
