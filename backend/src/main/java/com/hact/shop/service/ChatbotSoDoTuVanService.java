package com.hact.shop.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hact.shop.entity.BienTheSanPham;
import com.hact.shop.entity.SanPham;
import com.hact.shop.repository.SanPhamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.File;
import java.text.Normalizer;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// HN5-1216: Kiểm tra số đo còn thiếu để đặt câu hỏi bổ sung & tư vấn kích cỡ S/M/L chuẩn bảng HN5-1215 kèm tồn kho thực tế
@Service
public class ChatbotSoDoTuVanService {
    private static final String[] SIZES = {"S", "M", "L"};
    private static final Pattern HEIGHT_M_PATTERN = Pattern.compile("\\b1\\s*[m.,]\\s*(\\d{1,2})\\b");
    private static final Pattern HEIGHT_CM_PATTERN = Pattern.compile("(?:cao\\s*)?(1[4-8]\\d)\\s*(?:cm)?\\b");
    private static final Pattern WEIGHT_PATTERN = Pattern.compile("(?:nặng|nang)?\\s*(\\d{2,3}(?:\\.\\d)?)\\s*(?:kg|kí|ki|cân|can)\\b|(?:nặng|nang)\\s*(\\d{2,3}(?:\\.\\d)?)\\b");
    private static final Pattern CHEST_PATTERN = Pattern.compile("(?:ngực|nguc|vòng\\s*1|v1)\\s*[:=]?\\s*(\\d{2,3})");
    private static final Pattern WAIST_PATTERN = Pattern.compile("(?:eo|vòng\\s*2|v2)\\s*[:=]?\\s*(\\d{2,3})");
    private static final Pattern HIP_PATTERN = Pattern.compile("(?:mông|mong|hông|hong|vòng\\s*3|v3)\\s*[:=]?\\s*(\\d{2,3})");

    private final SanPhamRepository sanPhamRepository;
    private final Map<String, CategoryChart> chartsByKey;

    public ChatbotSoDoTuVanService(SanPhamRepository sanPhamRepository, ObjectMapper objectMapper) {
        this.sanPhamRepository = sanPhamRepository;
        this.chartsByKey = loadChartsOrDefault(objectMapper);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> adviseSizeAndMissingMetrics(
            String maMauOrCategory,
            Double chieuCaoCm,
            Double canNangKg,
            Double vongNgucCm,
            Double vongEoCm,
            Double vongMongCm,
            String rawQuestion) {
        String textMetrics = rawQuestion == null ? "" : rawQuestion;
        ParsedMetrics extracted = extractMetricsFromText(textMetrics);

        Double h = chieuCaoCm != null && chieuCaoCm > 0 ? chieuCaoCm : extracted.heightCm;
        Double w = canNangKg != null && canNangKg > 0 ? canNangKg : extracted.weightKg;
        Double chest = vongNgucCm != null && vongNgucCm > 0 ? vongNgucCm : extracted.chestCm;
        Double waist = vongEoCm != null && vongEoCm > 0 ? vongEoCm : extracted.waistCm;
        Double hip = vongMongCm != null && vongMongCm > 0 ? vongMongCm : extracted.hipCm;

        SanPham targetProduct = resolveProductByCodeOrText(maMauOrCategory, textMetrics);
        String catKey = resolveCategoryKey(targetProduct, maMauOrCategory, extracted.detectedCategory);
        CategoryChart chart = chartsByKey.getOrDefault(catKey, chartsByKey.get("ao-so-mi"));

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("nhomHang", chart.label);
        res.put("duongDanNhomHang", chart.key);
        if (targetProduct != null) {
            res.put("mamau", targetProduct.getMamau());
            res.put("tensanpham", targetProduct.getTensanpham());
            res.put("bangSizeGoc", targetProduct.getBangsize());
        } else {
            res.put("bangSizeGoc", chart.baseSummary);
        }

        // Kiểm tra số đo bị thiếu hoặc chưa đủ để kết luận chính xác (trọng tâm HN5-1216)
        List<String> thieuThongTin = detectMissingMetrics(chart.key, targetProduct, h, w, chest, waist, hip);
        if (!thieuThongTin.isEmpty()) {
            res.put("canBoSungSoDo", true);
            res.put("thongTinConThieu", thieuThongTin);
            res.put("cauHoiBoSung", buildFollowUpQuestion(chart, targetProduct, h, w, chest, waist, hip, thieuThongTin));
            return res;
        }

        res.put("canBoSungSoDo", false);

        List<Integer> candidateIdx = new ArrayList<>();
        List<String> lyDo = new ArrayList<>();
        boolean underS = false;
        boolean overL = false;

        boolean isPencilSkirt = targetProduct != null
                && List.of("VA04", "VA09").contains(targetProduct.getMamau().toUpperCase(Locale.ROOT));

        if ("ao-so-mi".equals(chart.key) || "ao-thun".equals(chart.key)) {
            if (chest != null) {
                int idx = rangeIndex(chest, chart.chestMins, chart.chestMaxs);
                if (idx == -1) underS = true;
                else if (idx == 3) overL = true;
                else {
                    candidateIdx.add(idx);
                    lyDo.add("Vòng ngực " + Math.round(chest) + " cm khớp size " + SIZES[idx]);
                }
            }
            if (waist != null && "ao-so-mi".equals(chart.key)) {
                int idx = rangeIndex(waist, chart.waistMins, chart.waistMaxs);
                if (idx == -1) underS = true;
                else if (idx == 3) overL = true;
                else {
                    candidateIdx.add(idx);
                    lyDo.add("Vòng eo " + Math.round(waist) + " cm khớp size " + SIZES[idx]);
                }
            }
        } else {
            if (waist != null) {
                int idx = rangeIndex(waist, chart.waistMins, chart.waistMaxs);
                if (idx == -1) underS = true;
                else if (idx == 3) overL = true;
                else {
                    candidateIdx.add(idx);
                    lyDo.add("Vòng eo " + Math.round(waist) + " cm khớp size " + SIZES[idx]);
                }
            }
            if (hip != null && ("quan-cong-so".equals(chart.key) || isPencilSkirt)) {
                int idx = rangeIndex(hip, chart.hipMins, chart.hipMaxs);
                if (idx == -1) underS = true;
                else if (idx == 3) overL = true;
                else {
                    candidateIdx.add(idx);
                    lyDo.add("Vòng mông " + Math.round(hip) + " cm khớp size " + SIZES[idx]);
                }
            }
        }

        if (h != null) {
            int idx = rangeIndex(h, chart.heightMins, chart.heightMaxs);
            if (idx == -1) underS = true;
            else if (idx == 3) overL = true;
            else if (candidateIdx.isEmpty()) {
                candidateIdx.add(idx);
                lyDo.add("Chiều cao " + Math.round(h) + " cm phù hợp size " + SIZES[idx]);
            }
        }
        if (w != null) {
            int idx = rangeIndex(w, chart.weightMins, chart.weightMaxs);
            if (idx == -1) underS = true;
            else if (idx == 3) overL = true;
            else if (candidateIdx.stream().noneMatch(i -> i.equals(idx)) || (chest == null && waist == null && hip == null)) {
                if (chest == null && waist == null && hip == null) {
                    candidateIdx.add(idx);
                    lyDo.add("Cân nặng " + Math.round(w) + " kg phù hợp size " + SIZES[idx]);
                }
            }
        }

        if (overL) {
            res.put("ngoaiNguong", "OVER_L");
            res.put("goiYChuyenNhanVien", true);
            res.put("tomTat", "Hiện danh mục chuẩn HACT chỉ có 3 size S, M, L (chưa có size XL). "
                    + "Thông số của bạn vượt ngưỡng size L chuẩn. Bạn có thể tham khảo các mẫu dáng rộng/cạp chun "
                    + "(SM06, AT06, QU03, QU10) hoặc bấm 'Gặp nhân viên' để được đo thực tế sản phẩm.");
            res.put("lyDo", lyDo);
            return res;
        }

        int finalIdx = candidateIdx.isEmpty() ? 0 : Collections.max(candidateIdx);
        String recommendedSize = SIZES[finalIdx];

        res.put("sizeDeXuat", recommendedSize);
        res.put("ngoaiNguong", underS ? "UNDER_S" : null);
        res.put("lyDo", lyDo);

        String extraNote = "";
        if ("quan-cong-so".equals(chart.key) && h != null && h < 156 && (waist == null || hip == null)) {
            extraNote = " Lưu ý chiều dài quần có thể cần cân nhắc thêm nếu bạn thích mặc không xắn gấu; cho mình xin thêm vòng eo/mông nếu cần tư vấn kỹ hơn.";
        } else if (isPencilSkirt && hip == null) {
            extraNote = " Với phom váy bút chì ôm hông, nếu bạn biết thêm số đo vòng mông hãy nhắn để mình đối chiếu chuẩn xác hơn nhé.";
        }

        if (targetProduct != null) {
            List<Map<String, Object>> matchingVariants = new ArrayList<>();
            int totalStock = 0;
            for (BienTheSanPham bt : targetProduct.getDanhsachbienthe()) {
                if (recommendedSize.equalsIgnoreCase(bt.getKichco())) {
                    int st = bt.getSoluongton() == null ? 0 : bt.getSoluongton();
                    if (!"NGUNG_BAN".equalsIgnoreCase(bt.getTrangthai()) && st > 0) {
                        totalStock += st;
                    }
                    Map<String, Object> vMap = new LinkedHashMap<>();
                    vMap.put("masku", bt.getMasku());
                    vMap.put("mausac", bt.getMausac());
                    vMap.put("kichco", bt.getKichco());
                    vMap.put("giaban", bt.getGiaban());
                    vMap.put("soluongton", st);
                    matchingVariants.add(vMap);
                }
            }
            res.put("bienThePhuHop", matchingVariants);
            res.put("tongTonSizeDeXuat", totalStock);
            res.put("goiYChuyenNhanVien", underS || totalStock == 0);
        } else {
            res.put("goiYChuyenNhanVien", underS);
        }

        res.put("tomTat", (underS
                ? "Số đo hơi nhỏ hơn ngưỡng size S một chút; gợi ý chọn size S (" + chart.notes[0] + ")."
                : "Đề xuất size " + recommendedSize + ": " + chart.notes[finalIdx]) + extraNote);
        return res;
    }

    private List<String> detectMissingMetrics(
            String catKey, SanPham sp, Double h, Double w, Double chest, Double waist, Double hip) {
        if ("ao-so-mi".equals(catKey) || "ao-thun".equals(catKey)) {
            if (chest != null) return List.of();
            if (h != null && w != null) return List.of();
            if (h != null) return List.of("cân nặng (kg)", "vòng ngực (cm)");
            if (w != null) return List.of("chiều cao (cm)", "vòng ngực (cm)");
            return List.of("chiều cao (cm)", "cân nặng (kg)", "vòng ngực (cm)");
        }
        if ("quan-cong-so".equals(catKey)) {
            if (waist != null && hip != null) return List.of();
            if (h != null && w != null) return List.of();
            if (waist != null) return List.of("vòng mông (cm) hoặc chiều cao & cân nặng");
            if (h != null) return List.of("cân nặng (kg)", "vòng eo (cm)");
            if (w != null) return List.of("chiều cao (cm)", "vòng eo (cm)");
            return List.of("chiều cao (cm)", "cân nặng (kg)", "vòng eo / vòng mông (cm)");
        }
        // chan-vay
        boolean isPencil = sp != null && List.of("VA04", "VA09").contains(sp.getMamau().toUpperCase(Locale.ROOT));
        if (isPencil && waist != null && hip != null) return List.of();
        if (!isPencil && waist != null) return List.of();
        if (h != null && w != null) return List.of();
        if (h != null) return List.of("cân nặng (kg)", "vòng eo (cm)");
        if (w != null) return List.of("chiều cao (cm)", "vòng eo (cm)");
        return isPencil
                ? List.of("chiều cao (cm)", "cân nặng (kg)", "vòng eo & vòng mông (cm)")
                : List.of("chiều cao (cm)", "cân nặng (kg)", "vòng eo (cm)");
    }

    private String buildFollowUpQuestion(
            CategoryChart chart, SanPham sp, Double h, Double w, Double chest, Double waist, Double hip, List<String> missing) {
        String target = sp != null ? sp.getTensanpham() + " (" + sp.getMamau() + ")" : chart.label;
        StringBuilder partial = new StringBuilder();
        if (h != null) partial.append("chiều cao ").append(Math.round(h)).append(" cm");
        if (w != null) {
            if (!partial.isEmpty()) partial.append(", ");
            partial.append("cân nặng ").append(Math.round(w)).append(" kg");
        }
        if (waist != null) {
            if (!partial.isEmpty()) partial.append(", ");
            partial.append("vòng eo ").append(Math.round(waist)).append(" cm");
        }

        String prefix = partial.isEmpty()
                ? "Để tư vấn đúng size S/M/L cho " + target + ", bạn cho mình biết thêm "
                : "Mình đã ghi nhận " + partial + ". Để chọn chuẩn size " + target + ", bạn bổ sung giúp mình ";

        String askFields = String.join(", ", missing);
        String hint = ("quan-cong-so".equals(chart.key) || "chan-vay".equals(chart.key))
                ? " nhé (VD: \"1m60, 52kg, eo 68cm\" hoặc \"eo 68 mông 92\")."
                : " nhé (VD: \"1m60, 52kg\" hoặc \"ngực 88cm\").";
        return prefix + askFields + hint;
    }

    private SanPham resolveProductByCodeOrText(String hint, String rawQuestion) {
        String combined = ((hint == null ? "" : hint) + " " + (rawQuestion == null ? "" : rawQuestion)).trim();
        Matcher codeMatcher = Pattern.compile("\\b((?:SM|AT|QU|VA)\\d{2})\\b", Pattern.CASE_INSENSITIVE).matcher(combined);
        if (codeMatcher.find()) {
            Optional<SanPham> found = sanPhamRepository.findByMamau(codeMatcher.group(1).toUpperCase(Locale.ROOT));
            if (found.isPresent()) return found.get();
        }
        String normText = normalizeVi(combined);
        if (!normText.isBlank()) {
            for (SanPham sp : sanPhamRepository.findAll()) {
                if (sp.getTensanpham() != null && normText.contains(normalizeVi(sp.getTensanpham()))) {
                    return sp;
                }
            }
        }
        return null;
    }

    private String resolveCategoryKey(SanPham sp, String hint, String detectedFromText) {
        if (sp != null && sp.getDanhmuc() != null && sp.getDanhmuc().getDuongdan() != null) {
            String slug = sp.getDanhmuc().getDuongdan();
            if (chartsByKey.containsKey(slug)) return slug;
        }
        if (detectedFromText != null && chartsByKey.containsKey(detectedFromText)) {
            return detectedFromText;
        }
        String h = normalizeVi(hint);
        if (h.contains("thun") || h.startsWith("at")) return "ao-thun";
        if (h.contains("quan") || h.startsWith("qu")) return "quan-cong-so";
        if (h.contains("vay") || h.startsWith("va")) return "chan-vay";
        return "ao-so-mi";
    }

    private ParsedMetrics extractMetricsFromText(String raw) {
        String lower = raw.toLowerCase(Locale.ROOT);
        Double h = null, w = null, chest = null, waist = null, hip = null;

        Matcher hm = HEIGHT_M_PATTERN.matcher(lower);
        if (hm.find()) {
            String tail = hm.group(1).length() == 1 ? hm.group(1) + "0" : hm.group(1);
            h = Double.parseDouble("1" + tail);
        } else {
            Matcher hcm = HEIGHT_CM_PATTERN.matcher(lower);
            if (hcm.find()) h = Double.parseDouble(hcm.group(1));
        }

        Matcher wm = WEIGHT_PATTERN.matcher(lower);
        if (wm.find()) {
            String num = wm.group(1) != null ? wm.group(1) : wm.group(2);
            if (num != null) w = Double.parseDouble(num);
        }

        Matcher cm = CHEST_PATTERN.matcher(lower);
        if (cm.find()) chest = Double.parseDouble(cm.group(1));
        Matcher wam = WAIST_PATTERN.matcher(lower);
        if (wam.find()) waist = Double.parseDouble(wam.group(1));
        Matcher him = HIP_PATTERN.matcher(lower);
        if (him.find()) hip = Double.parseDouble(him.group(1));

        String detectedCat = null;
        String norm = normalizeVi(lower);
        if (norm.contains("chan vay") || norm.contains("vay")) detectedCat = "chan-vay";
        else if (norm.contains("quan")) detectedCat = "quan-cong-so";
        else if (norm.contains("ao thun") || norm.contains("thun")) detectedCat = "ao-thun";
        else if (norm.contains("so mi") || norm.contains("somi") || norm.contains("poplin")) detectedCat = "ao-so-mi";

        return new ParsedMetrics(h, w, chest, waist, hip, detectedCat);
    }

    private int rangeIndex(double val, double[] mins, double[] maxs) {
        if (val < mins[0] - 2.0) return -1;
        if (val > maxs[2] + 2.0) return 3;
        for (int i = 0; i < 3; i++) {
            if (val <= maxs[i]) return i;
        }
        return 2;
    }

    private String normalizeVi(String raw) {
        if (raw == null) return "";
        String noAccent = Normalizer.normalize(raw.replace('đ', 'd').replace('Đ', 'D'), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        return noAccent.toLowerCase(Locale.ROOT).trim();
    }

    private Map<String, CategoryChart> loadChartsOrDefault(ObjectMapper mapper) {
        Map<String, CategoryChart> map = buildFallbackCharts();
        try {
            File[] candidates = {
                    new File("backend/docs/HN5-1215_BANG_SIZE_CHUAN_HOA_CHATBOT.json"),
                    new File("docs/HN5-1215_BANG_SIZE_CHUAN_HOA_CHATBOT.json")
            };
            for (File f : candidates) {
                if (f.isFile()) {
                    JsonNode root = mapper.readTree(f);
                    JsonNode arr = root.get("nhomHang");
                    if (arr != null && arr.isArray()) {
                        for (JsonNode nh : arr) {
                            String slug = nh.path("duongdan").asText();
                            if (!slug.isBlank() && nh.has("bangSize") && nh.get("bangSize").size() == 3) {
                                JsonNode sizes = nh.get("bangSize");
                                double[] hMin = new double[3], hMax = new double[3];
                                double[] wMin = new double[3], wMax = new double[3];
                                double[] chMin = new double[3], chMax = new double[3];
                                double[] waMin = new double[3], waMax = new double[3];
                                double[] hiMin = new double[3], hiMax = new double[3];
                                String[] notes = new String[3];
                                for (int i = 0; i < 3; i++) {
                                    JsonNode s = sizes.get(i);
                                    hMin[i] = s.path("chieuCaoCm").path("min").asDouble(150);
                                    hMax[i] = s.path("chieuCaoCm").path("max").asDouble(170);
                                    wMin[i] = s.path("canNangKg").path("min").asDouble(42);
                                    wMax[i] = s.path("canNangKg").path("max").asDouble(63);
                                    JsonNode sd = s.path("soDoCm");
                                    chMin[i] = sd.path("nguc").path("min").asDouble(80);
                                    chMax[i] = sd.path("nguc").path("max").asDouble(94);
                                    waMin[i] = sd.path("eo").path("min").asDouble(60);
                                    waMax[i] = sd.path("eo").path("max").asDouble(80);
                                    hiMin[i] = sd.path("mong").path("min").asDouble(86);
                                    hiMax[i] = sd.path("mong").path("max").asDouble(98);
                                    notes[i] = s.path("moTaPhuHop").asText("");
                                }
                                map.put(slug, new CategoryChart(
                                        slug,
                                        nh.path("tendanhmuc").asText(slug),
                                        nh.path("bangSizeGocCSDL").asText(""),
                                        hMin, hMax, wMin, wMax, chMin, chMax, waMin, waMax, hiMin, hiMax, notes
                                ));
                            }
                        }
                    }
                    break;
                }
            }
        } catch (Exception ignored) {
            // Dùng dữ liệu bảng chuẩn dự phòng tích hợp sẵn nếu chạy bên ngoài thư mục dự án
        }
        return map;
    }

    private Map<String, CategoryChart> buildFallbackCharts() {
        Map<String, CategoryChart> m = new LinkedHashMap<>();
        m.put("ao-so-mi", new CategoryChart("ao-so-mi", "Áo sơ mi",
                "Size S: Ngực 84 · Eo 66 | Size M: Ngực 88 · Eo 70 | Size L: Ngực 92 · Eo 74",
                new double[]{150, 156, 162}, new double[]{158, 164, 170},
                new double[]{42, 49, 56}, new double[]{48, 55, 63},
                new double[]{80, 85, 89}, new double[]{84, 88, 92},
                new double[]{62, 67, 71}, new double[]{66, 70, 74},
                new double[]{86, 91, 95}, new double[]{90, 94, 98},
                new String[]{"Vừa vặn vóc dáng nhỏ nhắn.", "Phom công sở trung bình phổ biến nhất tại HACT.", "Thoải mái phần vai và ngực."}));
        m.put("ao-thun", new CategoryChart("ao-thun", "Áo thun",
                "Size S: Ngực 86 · Dài 60 | Size M: Ngực 90 · Dài 62 | Size L: Ngực 94 · Dài 64",
                new double[]{150, 157, 163}, new double[]{158, 165, 172},
                new double[]{42, 50, 58}, new double[]{49, 57, 66},
                new double[]{82, 87, 91}, new double[]{86, 90, 94},
                new double[]{62, 69, 75}, new double[]{68, 74, 80},
                new double[]{86, 91, 95}, new double[]{90, 94, 98},
                new String[]{"Phom gọn gàng, dễ sơ vin.", "Phom tiêu chuẩn thoải mái hằng ngày.", "Dáng suông rộng thoáng mát."}));
        m.put("quan-cong-so", new CategoryChart("quan-cong-so", "Quần công sở",
                "Size S: Eo 66 · Mông 90 | Size M: Eo 70 · Mông 94 | Size L: Eo 74 · Mông 98",
                new double[]{150, 157, 163}, new double[]{158, 165, 171},
                new double[]{42, 49, 56}, new double[]{48, 55, 63},
                new double[]{80, 85, 89}, new double[]{84, 88, 92},
                new double[]{62, 67, 71}, new double[]{66, 70, 74},
                new double[]{86, 91, 95}, new double[]{90, 94, 98},
                new String[]{"Ôm gọn eo 62–66 cm.", "Phom công sở chuẩn eo 67–70 cm.", "Thoải mái hông/đùi eo 71–74 cm."}));
        m.put("chan-vay", new CategoryChart("chan-vay", "Chân váy",
                "Size S: Eo 64 · Dài 70 | Size M: Eo 68 · Dài 72 | Size L: Eo 72 · Dài 74",
                new double[]{150, 157, 163}, new double[]{158, 165, 171},
                new double[]{42, 49, 56}, new double[]{48, 55, 63},
                new double[]{80, 85, 89}, new double[]{84, 88, 92},
                new double[]{60, 65, 69}, new double[]{64, 68, 72},
                new double[]{86, 91, 95}, new double[]{90, 94, 98},
                new String[]{"Dài 70 cm, eo 60–64 cm.", "Dài 72 cm, eo 65–68 cm.", "Dài 74 cm, eo 69–72 cm."}));
        return m;
    }

    private record ParsedMetrics(Double heightCm, Double weightKg, Double chestCm, Double waistCm, Double hipCm, String detectedCategory) {}
    private record CategoryChart(String key, String label, String baseSummary,
                                 double[] heightMins, double[] heightMaxs,
                                 double[] weightMins, double[] weightMaxs,
                                 double[] chestMins, double[] chestMaxs,
                                 double[] waistMins, double[] waistMaxs,
                                 double[] hipMins, double[] hipMaxs,
                                 String[] notes) {}
}
