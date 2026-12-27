package com.hact.shop.service;

import com.hact.shop.entity.BienTheSanPham;
import com.hact.shop.entity.KhuyenMai;
import com.hact.shop.entity.SanPham;
import com.hact.shop.repository.BienTheSanPhamRepository;
import com.hact.shop.repository.KhuyenMaiRepository;
import com.hact.shop.repository.SanPhamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// HN5-1208: Hàm công cụ (Function Calling tool) tra cứu & gợi ý sản phẩm, biến thể SKU, tồn kho và khuyến mãi thực tế từ MySQL cho Gemini
@Service
public class ChatbotSanPhamToolService {
    private static final Pattern PRODUCT_CODE_PATTERN = Pattern.compile("\\b((?:SM|AT|QU|VA)\\d{2})\\b",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern SKU_PATTERN = Pattern.compile("\\b(?:SM|AT|QU|VA)\\d{2}(?:-[A-Z0-9]+)+\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern SIZE_PATTERN = Pattern.compile("\\b(?:size|kich (?:co|thuoc)|co)\\s*[:=-]?\\s*(XXL|XL|XS|S|M|L)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern BUDGET_K_PATTERN = Pattern
            .compile("(?:duoi|khoang|tam|toi\\s*da|khong\\s*qua|<=?)?\\s*(\\d{2,4})\\s*(?:k|nghin|ngan)\\b");
    private static final Pattern BUDGET_FULL_PATTERN = Pattern.compile(
            "(?:duoi|khoang|tam|toi\\s*da|khong\\s*qua|<=?)?\\s*(\\d{1,3}(?:[.,]\\d{3})+|\\d{5,7})\\s*(?:d|vnd|dong)?\\b");

    private static final Set<String> STOP_TOKENS = Set.of(
            "cho", "cua", "bao", "nhieu", "con", "hang", "khong", "size", "gia", "mau", "sac",
            "minh", "toi", "em", "chi", "ban", "shop", "nhe", "a", "nha", "vai", "cac", "nhung",
            "giup", "voi", "mot", "duoi", "tren", "khoang", "tam", "dang", "tim", "muon", "can",
            "xem", "hoi", "the", "nao", "duoc", "goi", "tu", "van", "thich", "chon", "mac", "ve",
            "ao", "quan", "chan", "vay", "mi", "cong", "so", "lam", "dep", "phu", "hop", "di");

    private final SanPhamRepository sanPhamRepository;
    private final BienTheSanPhamRepository bienTheRepository;
    private final KhuyenMaiRepository khuyenMaiRepository;
    private final GeminiDataFilterService filterService;

    public ChatbotSanPhamToolService(
            SanPhamRepository sanPhamRepository,
            BienTheSanPhamRepository bienTheRepository,
            KhuyenMaiRepository khuyenMaiRepository,
            GeminiDataFilterService filterService) {
        this.sanPhamRepository = sanPhamRepository;
        this.bienTheRepository = bienTheRepository;
        this.khuyenMaiRepository = khuyenMaiRepository;
        this.filterService = filterService;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> traCuuSanPham(String tuKhoa, String danhMuc, String mauSac, String kichCo) {
        return traCuuSanPham(tuKhoa, danhMuc, mauSac, kichCo, null);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> traCuuSanPham(
            String tuKhoa,
            String danhMuc,
            String mauSac,
            String kichCo,
            Long giaToiDa) {
        return traCuuSanPham(tuKhoa, danhMuc, mauSac, kichCo, giaToiDa, tuKhoa);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> traCuuSanPham(String tuKhoa, String danhMuc, String mauSac,
            String kichCo, Long giaToiDa, String question) {
        String userText = normalizeVi(question);
        String kwNorm = normalizeVi(tuKhoa);
        if (kwNorm.isBlank()) kwNorm = userText;
        String catNorm = inferCategorySlug(userText);
        if (catNorm.isBlank()) catNorm = normalizeVi(danhMuc);
        if (catNorm.isBlank()) catNorm = inferCategorySlug(kwNorm);
        String colorNorm = inferColorHint(question);
        if (colorNorm.isBlank()) colorNorm = normalizeVi(mauSac);
        if (colorNorm.isBlank()) colorNorm = inferColorHint(tuKhoa);
        Matcher size = SIZE_PATTERN.matcher(userText);
        String sizeNorm = size.find() ? size.group(1) : str(kichCo);
        Long budget = parseBudgetVnd(userText);
        if (budget == null) budget = giaToiDa != null && giaToiDa > 0 ? giaToiDa : parseBudgetVnd(kwNorm);

        String lookup = PRODUCT_CODE_PATTERN.matcher(userText).find() || SKU_PATTERN.matcher(userText).find() ? userText : kwNorm;
        Matcher sku = SKU_PATTERN.matcher(lookup);
        String skuCode = sku.find() ? sku.group() : lookup;
        Optional<BienTheSanPham> exactSku = skuCode.isBlank() ? Optional.empty() : bienTheRepository.findByMaskuIgnoreCase(skuCode);
        Map<String, SanPham> exact = new LinkedHashMap<>();
        boolean explicit = exactSku.isPresent() || SKU_PATTERN.matcher(lookup).find();
        if (exactSku.isPresent()) {
            SanPham parent = exactSku.get().getSanpham();
            if (parent != null) exact.put(parent.getMamau(), parent);
        } else if (!explicit) {
            Matcher code = PRODUCT_CODE_PATTERN.matcher(lookup);
            while (code.find()) {
                explicit = true;
                sanPhamRepository.findByMamau(code.group(1).toUpperCase(Locale.ROOT)).ifPresent(sp -> exact.put(sp.getMamau(), sp));
            }
        }
        List<String> tokens = extractMeaningfulTokens(kwNorm);
        boolean general = isGeneralRecommendationIntent(kwNorm) || !catNorm.isBlank() || !colorNorm.isBlank()
                || !sizeNorm.isBlank() || budget != null;
        Map<SanPham, List<BienTheSanPham>> eligible = new HashMap<>();
        List<ScoredProduct> scored = new ArrayList<>();
        for (SanPham sp : explicit ? exact.values() : sanPhamRepository.findAll()) {
            if (!"DANG_BAN".equalsIgnoreCase(sp.getTrangthai()) || !matchesCategory(sp, catNorm)) continue;
            List<BienTheSanPham> matching = filterVariants(exactSku.isPresent() ? List.of(exactSku.get()) : sp.getDanhsachbienthe(),
                    colorNorm, sizeNorm, budget, exactSku.isPresent());
            if (matching.isEmpty()) continue;
            int stock = matching.stream().mapToInt(this::availableStock).sum();
            int score = scoreProduct(sp, kwNorm, tokens, catNorm, stock, general);
            if (explicit || score > 0 || general) {
                eligible.put(sp, matching);
                scored.add(new ScoredProduct(sp, score, stock));
            }
        }
        scored.sort(Comparator.comparingInt(ScoredProduct::score).reversed()
                .thenComparing(Comparator.comparingInt(ScoredProduct::stock).reversed())
                .thenComparing(row -> row.sp().getMamau()));
        List<SanPham> selected = scored.stream().limit(5).map(ScoredProduct::sp).toList();
        List<Map<String, Object>> productDtos = selected.stream().map(sp -> buildProductDto(sp, eligible.get(sp))).toList();
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("soMauTimThay", productDtos.size());
        result.put("sanPham", productDtos);
        result.put("khuyenMaiHoatDong", loadActivePromotions());
        return result;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> buildRecommendationCards(List<Map<String, Object>> toolDtos, String replyText) {
        Map<String, Map<String, Object>> cardByCode = new LinkedHashMap<>();
        if (toolDtos != null) {
            for (Map<String, Object> dto : toolDtos) {
                String code = str(dto.get("mamau")).toUpperCase(Locale.ROOT);
                if (!code.isBlank() && !cardByCode.containsKey(code)) {
                    Map<String, Object> card = toCompactCard(dto);
                    if (card != null)
                        cardByCode.put(code, card);
                }
            }
        }

        List<Map<String, Object>> ordered = new ArrayList<>();
        Set<String> seen = new HashSet<>();

        // Ưu tiên thứ tự các mẫu được nhắc đến trong câu trả lời
        if (replyText != null && !replyText.isBlank()) {
            Matcher m = PRODUCT_CODE_PATTERN.matcher(replyText);
            while (m.find() && ordered.size() < 4) {
                String code = m.group(1).toUpperCase(Locale.ROOT);
                if (!seen.add(code))
                    continue;
                Map<String, Object> card = cardByCode.get(code);
                if (card != null)
                    ordered.add(card);
            }
        }

        if (!seen.isEmpty()) return ordered;

        // Bổ sung các mẫu phù hợp từ kết quả công cụ nếu câu trả lời chưa nêu đủ mã
        for (Map<String, Object> card : cardByCode.values()) {
            if (ordered.size() >= 4)
                break;
            String code = String.valueOf(card.get("id"));
            if (seen.add(code)) {
                ordered.add(card);
            }
        }
        return ordered;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> toCompactCard(Map<String, Object> dto) {
        if (dto == null || "NGUNG_BAN".equalsIgnoreCase(str(dto.get("trangthai"))))
            return null;
        String code = str(dto.get("mamau")).toUpperCase(Locale.ROOT);
        if (code.isBlank())
            return null;

        List<Map<String, Object>> variants = (List<Map<String, Object>>) dto.getOrDefault("bienThe", List.of());
        long minPrice = Long.MAX_VALUE;
        int totalStock = 0;
        Set<String> colors = new LinkedHashSet<>();
        Set<String> sizes = new LinkedHashSet<>();
        String fallbackImg = "";

        for (Map<String, Object> v : variants) {
            long p = toLong(v.get("giaban"));
            int st = (int) toLong(v.get("soluongton"));
            if (st <= 0 || p <= 0 || "NGUNG_BAN".equalsIgnoreCase(str(v.get("trangthai")))
                    || "HET_HANG".equalsIgnoreCase(str(v.get("trangthai")))) continue;
            if (p < minPrice)
                minPrice = p;
            totalStock += Math.max(0, st);
            String c = str(v.get("mausac"));
            String s = str(v.get("kichco"));
            if (!c.isBlank())
                colors.add(c);
            if (!s.isBlank() && st > 0)
                sizes.add(s);
            if (fallbackImg.isBlank())
                fallbackImg = str(v.get("hinhanh"));
        }

        if (totalStock <= 0) return null;
        String img = str(dto.get("anhdaidien"));
        if (img.isBlank())
            img = fallbackImg;

        Map<String, Object> card = new LinkedHashMap<>();
        card.put("id", code);
        card.put("mamau", code);
        card.put("name", str(dto.get("tensanpham")));
        card.put("tensanpham", str(dto.get("tensanpham")));
        card.put("categoryName", str(dto.get("danhmuc")));
        card.put("image", img);
        card.put("price", minPrice);
        card.put("stock", totalStock);
        card.put("colors", new ArrayList<>(colors));
        card.put("sizes", new ArrayList<>(sizes));
        card.put("url", "/san-pham/" + code);
        return card;
    }

    private Map<String, Object> buildProductDto(SanPham sp, List<BienTheSanPham> matching) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("mamau", sp.getMamau());
        map.put("tensanpham", sp.getTensanpham());
        map.put("danhmuc", sp.getDanhmuc() != null ? sp.getDanhmuc().getTendanhmuc() : "");
        map.put("trangthai", sp.getTrangthai());
        map.put("chatlieu", sp.getChatlieu());
        map.put("mota", sp.getMota());
        map.put("bangsize", sp.getBangsize());

        List<Map<String, Object>> variants = new ArrayList<>();
        long minPrice = Long.MAX_VALUE;
        int totalStock = 0;
        Set<String> availableColors = new LinkedHashSet<>();
        Set<String> availableSizes = new LinkedHashSet<>();
        String firstVarImg = "";

        for (BienTheSanPham bt : matching) {
            if ("NGUNG_BAN".equalsIgnoreCase(bt.getTrangthai()))
                continue;
            Map<String, Object> v = new LinkedHashMap<>();
            v.put("masku", bt.getMasku());
            v.put("mausac", bt.getMausac());
            v.put("kichco", bt.getKichco());
            long price = bt.getGiaban() != null ? bt.getGiaban().longValue() : 0;
            v.put("giaban", price);
            int stock = availableStock(bt);
            v.put("soluongton", stock);
            v.put("hinhanh", bt.getHinhanh());
            v.put("trangthai", stock > 0 ? "CON_HANG" : "HET_HANG");
            variants.add(v);

            if (price > 0 && price < minPrice)
                minPrice = price;
            totalStock += Math.max(0, stock);
            if (stock > 0 && bt.getMausac() != null)
                availableColors.add(bt.getMausac());
            if (stock > 0 && bt.getKichco() != null)
                availableSizes.add(bt.getKichco());
            if (firstVarImg.isBlank() && bt.getHinhanh() != null && !bt.getHinhanh().isBlank()) {
                firstVarImg = bt.getHinhanh();
            }
        }

        String avatar = (sp.getAnhdaidien() != null && !sp.getAnhdaidien().isBlank()) ? sp.getAnhdaidien()
                : firstVarImg;
        map.put("anhdaidien", avatar);
        map.put("giaThapNhat", minPrice == Long.MAX_VALUE ? 0 : minPrice);
        map.put("tongTonKho", totalStock);
        map.put("mauSacCoSan", new ArrayList<>(availableColors));
        map.put("kichCoCoSan", new ArrayList<>(availableSizes));
        map.put("duongDan", "/san-pham/" + sp.getMamau());
        map.put("bienThe", variants);
        return filterService.sanitizeProductForGemini(map);
    }

    private List<BienTheSanPham> filterVariants(List<BienTheSanPham> all, String colorNorm, String sizeNorm,
            Long budget, boolean includeSoldOut) {
        if (all == null)
            return List.of();
        List<BienTheSanPham> out = new ArrayList<>();
        for (BienTheSanPham bt : all) {
            if (!"DANG_BAN".equalsIgnoreCase(bt.getTrangthai()) && !"HET_HANG".equalsIgnoreCase(bt.getTrangthai())) continue;
            if ((!includeSoldOut && availableStock(bt) == 0) || bt.getGiaban() == null || bt.getGiaban().signum() <= 0) continue;
            if (!colorNorm.isBlank() && !normalizeVi(bt.getMausac()).contains(colorNorm))
                continue;
            if (!sizeNorm.isBlank() && !sizeNorm.equalsIgnoreCase(bt.getKichco()))
                continue;
            if (budget != null && budget > 0 && (bt.getGiaban() == null || bt.getGiaban().longValue() > budget))
                continue;
            out.add(bt);
        }
        return out;
    }

    private int availableStock(BienTheSanPham variant) {
        return "DANG_BAN".equalsIgnoreCase(variant.getTrangthai()) && variant.getSoluongton() != null
                ? Math.max(0, variant.getSoluongton()) : 0;
    }

    private int scoreProduct(
            SanPham sp,
            String kwNorm,
            List<String> tokens,
            String catNorm,
            int totalStock,
            boolean generalIntent) {
        String nameNorm = normalizeVi(sp.getTensanpham());
        String codeNorm = normalizeVi(sp.getMamau());
        String matNorm = normalizeVi(sp.getChatlieu());
        String descNorm = normalizeVi(sp.getMota());
        String spCatNorm = sp.getDanhmuc() != null ? normalizeVi(sp.getDanhmuc().getTendanhmuc()) : "";

        int score = 0;
        if (!kwNorm.isBlank()) {
            if (!nameNorm.isBlank() && (nameNorm.contains(kwNorm) || kwNorm.contains(nameNorm)))
                score += 120;
            if (!codeNorm.isBlank() && (codeNorm.equals(kwNorm) || kwNorm.contains(codeNorm)))
                score += 110;
            if (matNorm.contains(kwNorm))
                score += 45;
        }

        for (String tk : tokens) {
            if (nameNorm.contains(tk))
                score += 40;
            else if (matNorm.contains(tk))
                score += 30;
            else if (descNorm.contains(tk))
                score += 20;
            else if (spCatNorm.contains(tk))
                score += 15;
        }

        if (!catNorm.isBlank() && matchesCategory(sp, catNorm)) {
            score += 25;
        }

        if (score > 0 || generalIntent) {
            if (totalStock > 0)
                score += 50;
            if (Boolean.TRUE.equals(sp.getNoibat()))
                score += 15;
            if ((kwNorm.contains("di lam") || kwNorm.contains("cong so")) && descNorm.contains("cong so")) {
                score += 12;
            }
        }
        return score;
    }

    private boolean matchesCategory(SanPham sp, String catNorm) {
        if (catNorm.isBlank())
            return true;
        if (sp.getDanhmuc() == null)
            return false;
        return normalizeVi(sp.getDanhmuc().getTendanhmuc()).contains(catNorm)
                || normalizeVi(sp.getDanhmuc().getDuongdan()).contains(catNorm);
    }

    private String inferCategorySlug(String kwNorm) {
        if (kwNorm.contains("so mi") || kwNorm.contains("somi"))
            return "ao-so-mi";
        if (kwNorm.contains("ao thun") || kwNorm.contains("t-shirt") || kwNorm.contains("thun"))
            return "ao-thun";
        if (Pattern.compile("\\bquan\\b").matcher(kwNorm).find())
            return "quan-cong-so";
        if (kwNorm.contains("chan vay") || kwNorm.contains("vay"))
            return "chan-vay";
        return "";
    }

    private String inferColorHint(String text) {
        String kwNorm = normalizeVi(text);
        if (text != null && Pattern.compile("(?iu)\\bđỏ\\b").matcher(text).find()) return "do";
        for (String c : List.of("than chi", "xanh navy", "xanh duong", "xanh la", "do", "vang", "tim", "cam", "trang", "den", "hong", "xanh", "be", "kem", "xam", "nau")) {
            if (kwNorm.matches(".*\\b" + c + "\\b.*") && (!c.equals("do") || kwNorm.contains("mau do"))) {
                return c;
            }
        }
        return "";
    }

    private Long parseBudgetVnd(String kwNorm) {
        if (kwNorm == null || kwNorm.isBlank())
            return null;
        Matcher mk = BUDGET_K_PATTERN.matcher(kwNorm);
        if (mk.find()) {
            long val = Long.parseLong(mk.group(1)) * 1000L;
            if (val > 0)
                return val;
        }
        Matcher mf = BUDGET_FULL_PATTERN.matcher(kwNorm);
        if (mf.find()) {
            String digits = mf.group(1).replaceAll("[.,]", "");
            long val = Long.parseLong(digits);
            if (val > 0)
                return val;
        }
        return null;
    }

    private List<String> extractMeaningfulTokens(String kwNorm) {
        if (kwNorm.isBlank())
            return List.of();
        List<String> out = new ArrayList<>();
        for (String raw : kwNorm.split("[^a-z0-9]+")) {
            if (raw.length() >= 2 && !STOP_TOKENS.contains(raw) && !raw.matches("\\d+")) {
                out.add(raw);
            }
        }
        return out;
    }

    private boolean isGeneralRecommendationIntent(String kwNorm) {
        if (kwNorm.isBlank())
            return true;
        return kwNorm.contains("goi y") || kwNorm.contains("tu van") || kwNorm.contains("di lam")
                || kwNorm.contains("cong so") || kwNorm.contains("mau dep") || kwNorm.contains("ban chay")
                || kwNorm.contains("chon gi") || kwNorm.contains("mac gi") || kwNorm.contains("phu hop")
                || kwNorm.contains("phoi do") || Pattern.compile("\\bre\\b").matcher(kwNorm).find() || kwNorm.contains("tam gia");
    }

    private List<Map<String, Object>> loadActivePromotions() {
        LocalDateTime now = LocalDateTime.now();
        List<Map<String, Object>> list = new ArrayList<>();
        for (KhuyenMai km : khuyenMaiRepository.findAll()) {
            if (!"HOAT_DONG".equalsIgnoreCase(km.getTrangthai()))
                continue;
            if (km.getNgaybatdau() != null && km.getNgaybatdau().isAfter(now))
                continue;
            if (km.getNgayketthuc() != null && km.getNgayketthuc().isBefore(now))
                continue;
            int used = km.getSoluotdasudung() == null ? 0 : km.getSoluotdasudung();
            int limit = km.getSoluotgiamtoida() == null ? Integer.MAX_VALUE : km.getSoluotgiamtoida();
            if (used >= limit)
                continue;

            Map<String, Object> dto = new LinkedHashMap<>();
            dto.put("magiamgia", km.getMagiamgia());
            dto.put("tenkhuyenmai", km.getTenkhuyenmai());
            dto.put("loaigiam", km.getLoaigiam());
            dto.put("giatrigiam", km.getGiatrigiam() != null ? km.getGiatrigiam().longValue() : 0);
            dto.put("donhangtoithieu", km.getDonhangtoithieu() != null ? km.getDonhangtoithieu().longValue() : 0);
            list.add(dto);
        }
        return list;
    }

    private String normalizeVi(String raw) {
        if (raw == null)
            return "";
        String noAccent = Normalizer.normalize(raw.replace('đ', 'd').replace('Đ', 'D'), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        return noAccent.toLowerCase(Locale.ROOT).trim();
    }

    private String str(Object o) {
        return o == null ? "" : o.toString().trim();
    }

    private long toLong(Object o) {
        if (o instanceof Number n)
            return n.longValue();
        try {
            return Long.parseLong(str(o));
        } catch (Exception e) {
            return 0L;
        }
    }

    private record ScoredProduct(SanPham sp, int score, int stock) {
    }
}
