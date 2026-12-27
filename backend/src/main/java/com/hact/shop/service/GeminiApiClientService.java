package com.hact.shop.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hact.shop.entity.BienTheSanPham;
import com.hact.shop.entity.SanPham;
import com.hact.shop.entity.TinNhanChatbot;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// HN5-1213: Tích hợp Google Gemini API (Function Calling + thoughtSignature Gemini 3) đọc GEMINI_API_KEY từ biến môi trường Windows
@Service
public class GeminiApiClientService {
    private static final Logger log = LoggerFactory.getLogger(GeminiApiClientService.class);
    private static final String DEFAULT_BASE_URL = "https://generativelanguage.googleapis.com";
    private static final List<String> FALLBACK_MODELS = List.of(
            "gemini-3-flash-preview",
            "gemini-3.8-flash",
            "gemini-3.5-flash-lite",
            "gemini-flash-latest",
            "gemini-2.5-flash");
    private static final Pattern ORDER_CODE_PATTERN = Pattern.compile("\\b(HACT-\\d{3,10})\\b",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern PHONE_EXTRACT_PATTERN = Pattern.compile("\\b((?:0|\\+84)[0-9]{9,10})\\b");

    private static final Pattern SIZE_ADVICE = Pattern.compile(
            "(?iu)\\b(?:cao|nặng|ngực|eo)\\s*[:=]?\\s*\\d|\\b(?:chọn|tư vấn|vừa|vừa với) (?:size|kích cỡ)\\b|\\b(?:size|kích cỡ|kich co) (?:nào|nao|gì|gi)\\b");

    private final ObjectMapper objectMapper;
    private final GeminiDataFilterService filterService;
    private final ChatbotSystemPromptService promptService;
    private final ChatbotSanPhamToolService sanPhamToolService;
    private final ChatbotSoDoTuVanService soDoTuVanService;
    private final ChatbotQuyenDonHangService quyenDonHangService;
    private final HttpClient httpClient;
    private final String primaryModel;
    private final Duration timeout;

    private volatile String cachedApiKey;
    private volatile String cachedBaseUrl;

    public GeminiApiClientService(
            ObjectMapper objectMapper,
            GeminiDataFilterService filterService,
            ChatbotSystemPromptService promptService,
            ChatbotSanPhamToolService sanPhamToolService,
            ChatbotSoDoTuVanService soDoTuVanService,
            ChatbotQuyenDonHangService quyenDonHangService,
            @Value("${hact.gemini.model:gemini-3-flash-preview}") String primaryModel,
            @Value("${hact.gemini.timeout-seconds:20}") long timeoutSeconds) {
        this.objectMapper = objectMapper;
        this.filterService = filterService;
        this.promptService = promptService;
        this.sanPhamToolService = sanPhamToolService;
        this.soDoTuVanService = soDoTuVanService;
        this.quyenDonHangService = quyenDonHangService;
        this.primaryModel = (primaryModel == null || primaryModel.isBlank()) ? "gemini-3-flash-preview"
                : primaryModel.trim();
        this.timeout = Duration.ofSeconds(Math.max(5, timeoutSeconds));
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(8))
                .build();
    }

    public boolean isApiKeyConfigured() {
        String key = resolveApiKey();
        return key != null && !key.isBlank();
    }

    public String getPrimaryModelName() {
        return primaryModel;
    }

    public GeminiReplyResult generateGroundedReply(
            String authHeader,
            String guestLookupToken,
            String sanitizedQuestion,
            List<TinNhanChatbot> historyBeforeCurrent,
            SanPham activeProduct,
            BienTheSanPham activeVariant) {
        String apiKey = resolveApiKey();
        String baseUrl = resolveBaseUrl();
        String systemPrompt = promptService.buildSystemPrompt(activeProduct, activeVariant);
        List<Map<String, Object>> baseContents = buildInitialContents(historyBeforeCurrent, sanitizedQuestion);

        if (apiKey != null && !apiKey.isBlank()) {
            List<String> modelCandidates = new ArrayList<>();
            modelCandidates.add(primaryModel);
            for (String m : FALLBACK_MODELS) {
                if (!modelCandidates.contains(m)) {
                    modelCandidates.add(m);
                }
            }

            for (String model : modelCandidates) {
                GeminiReplyResult remote = tryModelWithFunctionCalling(
                        baseUrl, apiKey, model, systemPrompt, baseContents,
                        authHeader, guestLookupToken, sanitizedQuestion, activeProduct, activeVariant);
                if (remote != null) {
                    return remote;
                }
            }
        }

        // Dự phòng trực tiếp từ các công cụ truy vấn MySQL thực (không dùng dữ liệu
        // giả) khi mất mạng hoặc quá tải API
        return buildDeterministicDatabaseReply(
                authHeader, guestLookupToken, sanitizedQuestion, activeProduct, activeVariant);
    }

    private GeminiReplyResult tryModelWithFunctionCalling(
            String baseUrl,
            String apiKey,
            String model,
            String systemPrompt,
            List<Map<String, Object>> initialContents,
            String authHeader,
            String guestLookupToken,
            String rawQuestion,
            SanPham activeProduct, BienTheSanPham activeVariant) {
        List<Map<String, Object>> conversation = new ArrayList<>(initialContents);
        ToolSideEffects sideEffects = new ToolSideEffects();
        List<Map<String, Object>> tools = buildToolDeclarations();

        try {
            for (int round = 0; round < 3; round++) {
                Map<String, Object> body = new LinkedHashMap<>();
                body.put("systemInstruction", Map.of("parts", List.of(Map.of("text", systemPrompt))));
                body.put("contents", conversation);
                body.put("tools", tools);
                body.put("generationConfig", Map.of("temperature", 0.35, "maxOutputTokens", 750));

                String url = baseUrl + "/v1beta/models/" + model + ":generateContent";
                HttpRequest req = HttpRequest.newBuilder(URI.create(url))
                        .timeout(timeout)
                        .header("Content-Type", "application/json; charset=UTF-8")
                        .header("x-goog-api-key", apiKey)
                        .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body),
                                StandardCharsets.UTF_8))
                        .build();

                HttpResponse<String> resp = httpClient.send(req,
                        HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
                int code = resp.statusCode();
                if (code == 404 || code == 429 || code == 502 || code == 503 || code == 504) {
                    log.debug("Gemini model {} returned HTTP {}, trying fallback", model, code);
                    return null;
                }
                if (code < 200 || code >= 300) {
                    log.warn("Gemini model {} failed with HTTP {}: {}", model, code,
                            resp.body() != null && resp.body().length() > 180 ? resp.body().substring(0, 180)
                                    : resp.body());
                    return null;
                }

                JsonNode root = objectMapper.readTree(resp.body());
                JsonNode candidates = root.path("candidates");
                if (!candidates.isArray() || candidates.isEmpty()) {
                    return null;
                }

                JsonNode contentNode = candidates.get(0).path("content");
                JsonNode partsNode = contentNode.path("parts");
                if (!partsNode.isArray() || partsNode.isEmpty()) {
                    return null;
                }

                List<JsonNode> fnCalls = new ArrayList<>();
                StringBuilder replyBuilder = new StringBuilder();
                for (JsonNode part : partsNode) {
                    if (part.has("functionCall")) {
                        fnCalls.add(part.get("functionCall"));
                    } else if (part.has("text") && !part.path("thought").asBoolean(false)) {
                        replyBuilder.append(part.get("text").asText(""));
                    }
                }

                if (fnCalls.isEmpty()) {
                    String finalReply = replyBuilder.toString().trim();
                    if (finalReply.isEmpty()) {
                        return null;
                    }
                    boolean lowerSuggestsHandoff = finalReply.toLowerCase(Locale.ROOT).contains("gặp nhân viên")
                            || rawQuestion.toLowerCase(Locale.ROOT).contains("sửa đơn")
                            || rawQuestion.toLowerCase(Locale.ROOT).contains("hủy đơn")
                            || rawQuestion.toLowerCase(Locale.ROOT).contains("nhân viên");
                    return new GeminiReplyResult(
                            finalReply,
                            model,
                            true,
                            sideEffects.maDonTraCuu,
                            sideEffects.sizeDeXuat,
                            sideEffects.goiYChuyenNhanVien || lowerSuggestsHandoff,
                            sanPhamToolService.buildRecommendationCards(sideEffects.toolProducts, finalReply));
                }

                // Bảo toàn toàn bộ contentNode từ Gemini 3 (bao gồm thoughtSignature & id) khi
                // gửi functionResponse
                Map<String, Object> verbatimModelTurn = objectMapper.convertValue(
                        contentNode, new TypeReference<Map<String, Object>>() {
                        });
                conversation.add(verbatimModelTurn);

                List<Map<String, Object>> fnResponses = new ArrayList<>();
                for (JsonNode fc : fnCalls) {
                    String fnName = fc.path("name").asText("");
                    JsonNode argsNode = fc.path("args");
                    Map<String, Object> fnResult = executeTool(
                            fnName, argsNode, authHeader, guestLookupToken, rawQuestion, activeProduct, activeVariant, sideEffects);
                    fnResponses.add(Map.of(
                            "functionResponse", Map.of(
                                    "name", fnName,
                                    "response", fnResult)));
                }
                conversation.add(Map.of("role", "user", "parts", fnResponses));
            }
        } catch (Exception ex) {
            log.warn("Gemini invocation error for model {}: {}", model, ex.getMessage());
        }
        return null;
    }

    private Map<String, Object> executeTool(
            String fnName,
            JsonNode argsNode,
            String authHeader,
            String guestLookupToken,
            String rawQuestion,
            SanPham activeProduct,
            BienTheSanPham activeVariant, ToolSideEffects sideEffects) {
        if ("traCuuSanPham".equals(fnName)) {
            String tuKhoa = argsNode.path("tuKhoa").asText("");
            if (tuKhoa.isBlank() && activeProduct != null) {
                tuKhoa = activeVariant == null ? activeProduct.getMamau() : activeVariant.getMasku();
            }
            Double budgetVal = optionalDouble(argsNode, "giaToiDa");
            Long giaToiDa = budgetVal != null ? budgetVal.longValue() : null;
            Map<String, Object> spRes = sanPhamToolService.traCuuSanPham(
                    tuKhoa,
                    argsNode.path("danhMuc").asText(""),
                    argsNode.path("mauSac").asText(""),
                    argsNode.path("kichCo").asText(""),
                    giaToiDa, rawQuestion);
            Object spObj = spRes.get("sanPham");
            if (spObj instanceof List<?> list) {
                for (Object item : list) {
                    if (item instanceof Map<?, ?> m) {
                        @SuppressWarnings("unchecked")
                        Map<String, Object> castMap = (Map<String, Object>) m;
                        sideEffects.toolProducts.add(castMap);
                    }
                }
            }
            return spRes;
        }

        if ("tuVanKichCo".equals(fnName)) {
            String maMauOrCat = argsNode.path("maMauHoacDanhMuc").asText("");
            if (maMauOrCat.isBlank() && activeProduct != null) {
                maMauOrCat = activeProduct.getMamau();
            }
            Map<String, Object> res = soDoTuVanService.adviseSizeAndMissingMetrics(
                    maMauOrCat,
                    optionalDouble(argsNode, "chieuCaoCm"),
                    optionalDouble(argsNode, "canNangKg"),
                    optionalDouble(argsNode, "vongNgucCm"),
                    optionalDouble(argsNode, "vongEoCm"),
                    optionalDouble(argsNode, "vongMongCm"),
                    rawQuestion);
            Object sz = res.get("sizeDeXuat");
            if (sz != null && !String.valueOf(sz).isBlank()) {
                sideEffects.sizeDeXuat = String.valueOf(sz);
            }
            if (Boolean.TRUE.equals(res.get("goiYChuyenNhanVien"))) {
                sideEffects.goiYChuyenNhanVien = true;
            }
            return res;
        }

        if ("traCuuDonHang".equals(fnName)) {
            String maDon = argsNode.path("maDon").asText("");
            if (maDon.isBlank()) {
                Matcher m = ORDER_CODE_PATTERN.matcher(rawQuestion);
                if (m.find())
                    maDon = m.group(1).toUpperCase(Locale.ROOT);
            }
            String phone = argsNode.path("soDienThoaiXacThuc").asText("");
            if (phone.isBlank()) {
                Matcher pm = PHONE_EXTRACT_PATTERN.matcher(rawQuestion);
                if (pm.find())
                    phone = pm.group(1);
            }
            Map<String, Object> res = quyenDonHangService.traCuuDonHangChoChatbot(
                    authHeader, guestLookupToken, maDon, phone);
            if (Boolean.TRUE.equals(res.get("choPhep")) && res.get("maDonTraCuu") != null) {
                sideEffects.maDonTraCuu = String.valueOf(res.get("maDonTraCuu"));
            }
            return res;
        }

        return Map.of("thongBao", "Không hỗ trợ hàm công cụ: " + fnName);
    }

    @SuppressWarnings("unchecked")
    GeminiReplyResult buildDeterministicDatabaseReply(
            String authHeader,
            String guestLookupToken,
            String question,
            SanPham activeProduct,
            BienTheSanPham activeVariant) {
        String lower = question.toLowerCase(Locale.ROOT);

        // 1. Yêu cầu gặp nhân viên / sửa / hủy đơn
        if (lower.contains("nhân viên") || lower.contains("nhan vien")
                || lower.contains("sửa đơn") || lower.contains("hủy đơn")) {
            return new GeminiReplyResult(
                    "Trợ lý AI không thể tự sửa hoặc hủy đơn hàng đã đặt. Bạn vui lòng bấm nút \"Gặp nhân viên\" ngay bên dưới để nhân viên HACT tiếp nhận hỗ trợ trực tiếp nhé.",
                    "mysql-grounded-fallback", false, null, null, true, List.of());
        }

        // 2. Tra cứu đơn hàng
        Matcher om = ORDER_CODE_PATTERN.matcher(question);
        if (om.find() || lower.contains("đơn hàng") || lower.contains("don hang") || lower.contains("đơn của tôi")) {
            String maDon = om.find(0) ? om.group(1).toUpperCase(Locale.ROOT) : "";
            String phone = "";
            Matcher pm = PHONE_EXTRACT_PATTERN.matcher(question);
            if (pm.find())
                phone = pm.group(1);

            Map<String, Object> orderRes = quyenDonHangService.traCuuDonHangChoChatbot(
                    authHeader, guestLookupToken, maDon, phone);
            if (!Boolean.TRUE.equals(orderRes.get("choPhep"))) {
                return new GeminiReplyResult(
                        String.valueOf(orderRes.getOrDefault("thongBao",
                                "Vui lòng đăng nhập hoặc nhập mã đơn hàng HACT-XXXX.")),
                        "mysql-grounded-fallback", false, null, null, false, List.of());
            }
            Object dhObj = orderRes.get("donHang");
            if (dhObj instanceof Map<?, ?> dhMap) {
                String code = String.valueOf(dhMap.get("madon"));
                String st = String.valueOf(dhMap.get("trangThaiHienThi"));
                String pay = String.valueOf(dhMap.get("thanhToanHienThi"));
                long total = Long.parseLong(String.valueOf(dhMap.get("tongtien")));
                String text = String.format("Đơn hàng %s hiện ở trạng thái %s (%s), tổng thanh toán %s.",
                        code, st, pay, formatVnd(total));
                return new GeminiReplyResult(text, "mysql-grounded-fallback", false, code, null, false, List.of());
            }
            return new GeminiReplyResult(
                    String.valueOf(orderRes.getOrDefault("thongBao", "Tài khoản của bạn hiện chưa có đơn hàng nào.")),
                    "mysql-grounded-fallback", false, null, null, false, List.of());
        }

        // 3. Tư vấn kích cỡ & hỏi bổ sung số đo
        if (SIZE_ADVICE.matcher(lower).find() || lower.matches("(?:size|kích cỡ|kich co)[?!. ]*")) {
            Map<String, Object> sizeRes = soDoTuVanService.adviseSizeAndMissingMetrics(
                    activeProduct != null ? activeProduct.getMamau() : "",
                    null, null, null, null, null, question);
            if (Boolean.TRUE.equals(sizeRes.get("canBoSungSoDo"))) {
                return new GeminiReplyResult(
                        String.valueOf(sizeRes.get("cauHoiBoSung")),
                        "mysql-grounded-fallback", false, null, null, false, List.of());
            }
            String sz = sizeRes.get("sizeDeXuat") != null ? String.valueOf(sizeRes.get("sizeDeXuat")) : null;
            String tomTat = String.valueOf(sizeRes.get("tomTat"));
            boolean handoff = Boolean.TRUE.equals(sizeRes.get("goiYChuyenNhanVien"));
            return new GeminiReplyResult(tomTat, "mysql-grounded-fallback", false, null, sz, handoff, List.of());
        }

        // 4. Giá, tồn kho hoặc gợi ý sản phẩm theo nhu cầu
        String keyword = (activeProduct != null && !lower.contains("gợi ý") && !lower.contains("goi y")
                && !lower.contains("tư vấn"))
                        ? (activeVariant == null ? activeProduct.getMamau() : activeVariant.getMasku())
                        : question;
        Map<String, Object> spRes = sanPhamToolService.traCuuSanPham(keyword, "", "", "", null, question);
        List<Map<String, Object>> products = (List<Map<String, Object>>) spRes.getOrDefault("sanPham", List.of());
        if (!products.isEmpty()) {
            StringBuilder sb = new StringBuilder("Kết quả tra cứu theo yêu cầu của bạn:\n");
            for (int i = 0; i < Math.min(4, products.size()); i++) {
                Map<String, Object> item = products.get(i);
                long minGia = Long.parseLong(String.valueOf(item.getOrDefault("giaThapNhat", 0)));
                int ton = Integer.parseInt(String.valueOf(item.getOrDefault("tongTonKho", 0)));
                sb.append("• **")
                        .append(item.get("tensanpham"))
                        .append(" (").append(item.get("mamau")).append(")** — từ ")
                        .append(formatVnd(minGia))
                        .append(ton > 0 ? " (còn " + ton + " chiếc)" : " (tạm hết hàng)")
                        .append("\n");
            }
            String replyText = sb.toString().trim();
            return new GeminiReplyResult(
                    replyText,
                    "mysql-grounded-fallback",
                    false,
                    null,
                    null,
                    false,
                    sanPhamToolService.buildRecommendationCards(products, replyText));
        }

        return new GeminiReplyResult(
                "Mình chưa tìm thấy mẫu phù hợp với yêu cầu này. Bạn muốn thử màu, kích cỡ hoặc mức giá khác không?",
                "mysql-grounded-fallback", false, null, null, false, List.of());
    }

    private List<Map<String, Object>> buildInitialContents(List<TinNhanChatbot> historyBeforeCurrent,
            String currentQuestion) {
        List<Map<String, Object>> contents = new ArrayList<>(
                filterService.filterConversationHistory(historyBeforeCurrent,
                        GeminiDataFilterService.MAX_HISTORY_TURNS));
        // API Gemini yêu cầu lượt đầu tiên trong contents phải là "user"
        while (!contents.isEmpty() && !"user".equals(contents.get(0).get("role"))) {
            contents.remove(0);
        }
        contents.add(Map.of("role", "user", "parts", List.of(Map.of("text", currentQuestion))));
        return contents;
    }

    private List<Map<String, Object>> buildToolDeclarations() {
        List<Map<String, Object>> declarations = new ArrayList<>();
        Map<String, Object> props = new LinkedHashMap<>();
        props.put("tuKhoa", Map.of("type", "STRING", "description",
                "Mã mẫu (VD: SM01), mã SKU, tên sản phẩm, chất liệu hoặc phong cách (VD: đi làm, sơ mi mát, dệt kim)"));
        props.put("danhMuc",
                Map.of("type", "STRING", "description", "Danh mục (Áo sơ mi, Áo thun, Quần công sở, Chân váy)"));
        props.put("mauSac", Map.of("type", "STRING", "description", "Màu sắc cần lọc"));
        props.put("kichCo", Map.of("type", "STRING", "description", "Kích cỡ S, M hoặc L"));
        props.put("giaToiDa",
                Map.of("type", "NUMBER", "description", "Ngân sách tối đa VNĐ nếu khách nêu khoảng giá (VD: 450000)"));

        declarations.add(Map.of(
                "name", "traCuuSanPham",
                "description",
                "Tra cứu và gợi ý sản phẩm theo từ khóa, danh mục, màu sắc, size, ngân sách, giá bán, tồn kho SKU thực tế và khuyến mãi đang áp dụng trong CSDL HACT.",
                "parameters", Map.of(
                        "type", "OBJECT",
                        "properties", props)));
        declarations.add(Map.of(
                "name", "tuVanKichCo",
                "description",
                "Kiểm tra số đo còn thiếu để hỏi bổ sung (HN5-1216) và tính toán size S/M/L chuẩn HACT kèm kiểm tra tồn kho thực tế.",
                "parameters", Map.of(
                        "type", "OBJECT",
                        "properties", Map.of(
                                "maMauHoacDanhMuc",
                                Map.of("type", "STRING", "description", "Mã mẫu sản phẩm hoặc tên danh mục"),
                                "chieuCaoCm", Map.of("type", "NUMBER", "description", "Chiều cao đơn vị cm"),
                                "canNangKg", Map.of("type", "NUMBER", "description", "Cân nặng đơn vị kg"),
                                "vongNgucCm", Map.of("type", "NUMBER", "description", "Số đo vòng ngực cm"),
                                "vongEoCm", Map.of("type", "NUMBER", "description", "Số đo vòng eo cm"),
                                "vongMongCm", Map.of("type", "NUMBER", "description", "Số đo vòng mông cm")))));
        declarations.add(Map.of(
                "name", "traCuuDonHang",
                "description",
                "Tra cứu trạng thái và thanh toán đơn hàng có kiểm tra quyền sở hữu tài khoản hoặc số điện thoại nhận hàng.",
                "parameters", Map.of(
                        "type", "OBJECT",
                        "properties", Map.of(
                                "maDon", Map.of("type", "STRING", "description", "Mã đơn hàng nội bộ (VD: HACT-1024)"),
                                "soDienThoaiXacThuc", Map.of("type", "STRING", "description",
                                        "Số điện thoại người nhận dùng để xác thực đơn khách vãng lai")))));
        return List.of(Map.of("functionDeclarations", declarations));
    }

    private Double optionalDouble(JsonNode node, String field) {
        if (node == null || !node.has(field) || node.get(field).isNull())
            return null;
        double v = node.get(field).asDouble(0);
        return v > 0 ? v : null;
    }

    private String resolveApiKey() {
        if (cachedApiKey != null && !cachedApiKey.isBlank()) {
            return cachedApiKey;
        }
        String key = firstNonBlank(
                System.getenv("GEMINI_API_KEY"),
                System.getenv("GOOGLE_API_KEY"),
                readWindowsRegistryEnv("GEMINI_API_KEY"),
                readWindowsRegistryEnv("GOOGLE_API_KEY"));
        if (key != null && !key.isBlank()) {
            cachedApiKey = key.trim();
        }
        return cachedApiKey == null ? "" : cachedApiKey;
    }

    private String resolveBaseUrl() {
        if (cachedBaseUrl != null && !cachedBaseUrl.isBlank()) {
            return cachedBaseUrl;
        }
        String url = firstNonBlank(
                System.getenv("GOOGLE_GEMINI_BASE_URL"),
                readWindowsRegistryEnv("GOOGLE_GEMINI_BASE_URL"));
        cachedBaseUrl = (url == null || url.isBlank())
                ? DEFAULT_BASE_URL
                : url.trim().replaceAll("/+$", "");
        return cachedBaseUrl;
    }

    private String firstNonBlank(String... candidates) {
        for (String c : candidates) {
            if (c != null && !c.isBlank())
                return c;
        }
        return "";
    }

    private String readWindowsRegistryEnv(String varName) {
        String os = System.getProperty("os.name", "").toLowerCase(Locale.ROOT);
        if (!os.contains("win"))
            return "";
        String[] roots = {
                "HKCU\\Environment",
                "HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment"
        };
        for (String regPath : roots) {
            try {
                Process p = new ProcessBuilder("reg", "query", regPath, "/v", varName)
                        .redirectErrorStream(true)
                        .start();
                boolean done = p.waitFor(3, TimeUnit.SECONDS);
                if (!done) {
                    p.destroyForcibly();
                    continue;
                }
                if (p.exitValue() == 0) {
                    try (BufferedReader br = new BufferedReader(
                            new InputStreamReader(p.getInputStream(), StandardCharsets.UTF_8))) {
                        String line;
                        while ((line = br.readLine()) != null) {
                            int idx = line.indexOf("REG_");
                            if (idx >= 0) {
                                String after = line.substring(idx).replaceFirst("^REG_\\S+\\s+", "").trim();
                                if (!after.isBlank())
                                    return after;
                            }
                        }
                    }
                }
            } catch (Exception ignored) {
                // bỏ qua nếu không đọc được khóa registry này
            }
        }
        return "";
    }

    private String formatVnd(long amount) {
        NumberFormat nf = NumberFormat.getInstance(Locale.forLanguageTag("vi-VN"));
        return nf.format(amount) + " ₫";
    }

    private static class ToolSideEffects {
        String maDonTraCuu;
        String sizeDeXuat;
        boolean goiYChuyenNhanVien;
        final List<Map<String, Object>> toolProducts = new ArrayList<>();
    }

    public record GeminiReplyResult(
            String traLoi,
            String moHinh,
            boolean suDungGeminiApi,
            String maDonTraCuu,
            String sizeDeXuat,
            boolean goiYChuyenNhanVien,
            List<Map<String, Object>> sanPhamGoiY) {
    }
}
