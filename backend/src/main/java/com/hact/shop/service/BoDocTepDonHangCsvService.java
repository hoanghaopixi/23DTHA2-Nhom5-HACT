package com.hact.shop.service;

import com.hact.shop.dto.DongNhapDonCsvDto;
import com.hact.shop.exception.NghiepVuException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.util.*;
import java.util.regex.Pattern;

// HN5-1178: Bộ đọc và kiểm tra cú pháp tệp Excel / CSV nhập đơn đa kênh (chuẩn RFC-4180, UTF-8 BOM, 9 cột & 10 cột)
@Service
public class BoDocTepDonHangCsvService {
    private static final int MAX_ROWS = 500;
    private static final Pattern VN_PHONE_PATTERN = Pattern.compile("^(0|\\+84)[0-9]{9,10}$");
    private static final Pattern VND_GROUPED_PATTERN = Pattern.compile("^[0-9]{1,3}(\\.[0-9]{3})+$|^[0-9]{1,3}(,[0-9]{3})+$");
    private static final Pattern PLAIN_AMOUNT_PATTERN = Pattern.compile("^[0-9]+(\\.[0-9]{1,2})?$");
    private static final Set<String> VALID_PAYMENT_STATUSES = Set.of(
            "CHUA_THANH_TOAN", "DA_THANH_TOAN", "THAT_BAI"
    );

    private static final Map<String, String> HEADER_ALIASES = Map.ofEntries(
            Map.entry("madonngoai", "madonngoai"),
            Map.entry("externalcode", "madonngoai"),
            Map.entry("nguonban", "nguonban"),
            Map.entry("kenhban", "nguonban"),
            Map.entry("kenh", "nguonban"),
            Map.entry("channel", "nguonban"),
            Map.entry("tenkhachhang", "tenkhachhang"),
            Map.entry("khachhang", "tenkhachhang"),
            Map.entry("hoten", "tenkhachhang"),
            Map.entry("sodienthoai", "sodienthoai"),
            Map.entry("sdt", "sodienthoai"),
            Map.entry("dienthoai", "sodienthoai"),
            Map.entry("phone", "sodienthoai"),
            Map.entry("diachigiaohang", "diachigiaohang"),
            Map.entry("diachi", "diachigiaohang"),
            Map.entry("address", "diachigiaohang"),
            Map.entry("masku", "masku"),
            Map.entry("sku", "masku"),
            Map.entry("soluong", "soluong"),
            Map.entry("sl", "soluong"),
            Map.entry("quantity", "soluong"),
            Map.entry("tongtien", "tongtien"),
            Map.entry("thanhtien", "tongtien"),
            Map.entry("total", "tongtien"),
            Map.entry("trangthaithanhtoan", "trangthaithanhtoan"),
            Map.entry("thanhtoan", "trangthaithanhtoan"),
            Map.entry("paymentstatus", "trangthaithanhtoan"),
            Map.entry("ghichu", "ghichu"),
            Map.entry("note", "ghichu")
    );

    private final ChongTrungDonNgoaiService chongTrungService;

    public BoDocTepDonHangCsvService(ChongTrungDonNgoaiService chongTrungService) {
        this.chongTrungService = chongTrungService;
    }

    public List<DongNhapDonCsvDto> parseAndValidateSyntax(String rawContent) {
        if (rawContent == null || rawContent.isBlank()) {
            throw NghiepVuException.badRequest("Nội dung tệp CSV trống. Vui lòng chọn tệp hoặc dán dữ liệu đơn hàng.");
        }

        String cleaned = rawContent.startsWith("\uFEFF") ? rawContent.substring(1) : rawContent;
        List<RecordLine> records = splitCsvRecords(cleaned);
        if (records.size() < 2) {
            throw NghiepVuException.badRequest("Tệp CSV cần có dòng tiêu đề và ít nhất 1 dòng dữ liệu đơn hàng.");
        }
        if (records.size() - 1 > MAX_ROWS) {
            throw NghiepVuException.badRequest("Mỗi lần nhập tối đa " + MAX_ROWS + " dòng đơn hàng.");
        }

        char delimiter = detectDelimiter(records.get(0).content);
        List<String> rawHeaders = parseCells(records.get(0).content, delimiter);
        List<String> mappedHeaders = new ArrayList<>(rawHeaders.size());
        for (String h : rawHeaders) {
            String key = normalizeHeaderToken(h);
            mappedHeaders.add(HEADER_ALIASES.getOrDefault(key, key));
        }

        if (!mappedHeaders.contains("nguonban") || !mappedHeaders.contains("masku")) {
            throw NghiepVuException.badRequest(
                    "Dòng tiêu đề CSV thiếu cột bắt buộc (cần tối thiểu: nguonban, tenkhachhang, diachigiaohang, masku, soluong).");
        }

        List<DongNhapDonCsvDto> results = new ArrayList<>();
        for (int i = 1; i < records.size(); i++) {
            RecordLine rec = records.get(i);
            List<String> cells = parseCells(rec.content, delimiter);
            Map<String, String> rowMap = new HashMap<>();
            for (int c = 0; c < mappedHeaders.size(); c++) {
                String val = c < cells.size() ? cells.get(c).trim() : "";
                rowMap.put(mappedHeaders.get(c), val);
            }
            results.add(buildAndValidateRowDto(rec.lineNumber, rowMap));
        }
        return results;
    }

    private DongNhapDonCsvDto buildAndValidateRowDto(int lineNumber, Map<String, String> rowMap) {
        DongNhapDonCsvDto dto = new DongNhapDonCsvDto();
        dto.setDong(lineNumber);

        String madonngoai = rowMap.getOrDefault("madonngoai", "").trim();
        if (madonngoai.length() > 80) {
            dto.getParseErrors().add("Mã đơn ngoài vượt quá 80 ký tự");
        }
        dto.setMadonngoai(madonngoai);

        String nguonbanRaw = rowMap.getOrDefault("nguonban", "").trim();
        dto.setNguonbanRaw(nguonbanRaw);
        String normalizedChannel = chongTrungService.normalizeChannel(nguonbanRaw);
        dto.setNguonban(normalizedChannel);
        if (!chongTrungService.isValidChannel(normalizedChannel)) {
            dto.getParseErrors().add(
                    "Nguồn bán không hợp lệ (chỉ chấp nhận: WEBSITE, TAI_CUA_HANG, FACEBOOK, ZALO, SHOPEE, TIKTOK)");
        }

        String tenkhachhang = rowMap.getOrDefault("tenkhachhang", "").trim();
        dto.setTenkhachhang(tenkhachhang);
        if (tenkhachhang.isEmpty()) {
            dto.getParseErrors().add("Thiếu tên khách hàng");
        } else if (tenkhachhang.length() < 2 || tenkhachhang.length() > 120) {
            dto.getParseErrors().add("Tên khách hàng cần từ 2 đến 120 ký tự");
        }

        String rawPhone = rowMap.getOrDefault("sodienthoai", "").trim();
        String cleanPhone = rawPhone.replaceAll("[\\s.\\-]+", "");
        dto.setSodienthoai(cleanPhone);
        if (cleanPhone.isEmpty()) {
            if (!normalizedChannel.isEmpty() && !"TAI_CUA_HANG".equals(normalizedChannel)) {
                dto.getParseErrors().add("Thiếu số điện thoại khách hàng");
            }
        } else if (!VN_PHONE_PATTERN.matcher(cleanPhone).matches()) {
            dto.getParseErrors().add("Số điện thoại sai định dạng Việt Nam");
        }

        String diachi = rowMap.getOrDefault("diachigiaohang", "").trim();
        dto.setDiachigiaohang(diachi);
        if (diachi.isEmpty()) {
            dto.getParseErrors().add("Thiếu địa chỉ giao hàng");
        } else if (diachi.length() > 255) {
            dto.getParseErrors().add("Địa chỉ giao hàng quá dài (tối đa 255 ký tự)");
        }

        String masku = rowMap.getOrDefault("masku", "").trim().toUpperCase(Locale.ROOT);
        dto.setMasku(masku);
        if (masku.isEmpty()) {
            dto.getParseErrors().add("Thiếu mã SKU");
        }

        String soluongRaw = rowMap.getOrDefault("soluong", "").trim();
        dto.setSoluongRaw(soluongRaw);
        try {
            int sl = Integer.parseInt(soluongRaw);
            if (sl < 1) {
                dto.getParseErrors().add("Số lượng phải là số nguyên >= 1");
            } else {
                dto.setSoluong(sl);
            }
        } catch (NumberFormatException ex) {
            dto.getParseErrors().add("Số lượng phải là số nguyên >= 1");
        }

        String tongtienRaw = rowMap.getOrDefault("tongtien", "").trim();
        dto.setTongtienRaw(tongtienRaw);
        if (!tongtienRaw.isEmpty()) {
            try {
                dto.setTongtienOverride(parseVndAmount(tongtienRaw));
            } catch (NumberFormatException ex) {
                dto.getParseErrors().add("Tổng tiền phải là số >= 0");
            }
        }

        String payRaw = rowMap.getOrDefault("trangthaithanhtoan", "").trim().toUpperCase(Locale.ROOT);
        if (payRaw.isEmpty()) {
            dto.setTrangthaithanhtoan("CHUA_THANH_TOAN");
        } else if (!VALID_PAYMENT_STATUSES.contains(payRaw)) {
            dto.setTrangthaithanhtoan(payRaw);
            dto.getParseErrors().add(
                    "Trạng thái thanh toán không hợp lệ (CHUA_THANH_TOAN, DA_THANH_TOAN, THAT_BAI)");
        } else {
            dto.setTrangthaithanhtoan(payRaw);
        }

        dto.setGhichu(rowMap.getOrDefault("ghichu", "").trim());
        return dto;
    }

    // HN5-1258: "399.000" hoặc "399,000" là dấu phân cách hàng nghìn kiểu Việt Nam, không phải 399 đồng
    private BigDecimal parseVndAmount(String raw) {
        if (VND_GROUPED_PATTERN.matcher(raw).matches()) {
            return new BigDecimal(raw.replaceAll("[.,]", ""));
        }
        if (PLAIN_AMOUNT_PATTERN.matcher(raw).matches()) {
            return new BigDecimal(raw);
        }
        throw new NumberFormatException(raw);
    }

    private char detectDelimiter(String headerLine) {
        int commas = countOutsideQuotes(headerLine, ',');
        int tabs = countOutsideQuotes(headerLine, '\t');
        int semis = countOutsideQuotes(headerLine, ';');
        if (commas >= tabs && commas >= semis && commas > 0) return ',';
        if (tabs >= semis && tabs > 0) return '\t';
        if (semis > 0) return ';';
        return ',';
    }

    private int countOutsideQuotes(String s, char target) {
        int count = 0;
        boolean inQuotes = false;
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch == '"') {
                inQuotes = !inQuotes;
            } else if (ch == target && !inQuotes) {
                count++;
            }
        }
        return count;
    }

    private List<RecordLine> splitCsvRecords(String content) {
        List<RecordLine> records = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuotes = false;
        int currentLineNum = 1;
        int recordStartLine = 1;

        for (int i = 0; i < content.length(); i++) {
            char ch = content.charAt(i);
            if (ch == '"') {
                if (inQuotes && i + 1 < content.length() && content.charAt(i + 1) == '"') {
                    current.append("\"\"");
                    i++;
                } else {
                    inQuotes = !inQuotes;
                    current.append(ch);
                }
            } else if ((ch == '\n' || ch == '\r') && !inQuotes) {
                if (ch == '\r' && i + 1 < content.length() && content.charAt(i + 1) == '\n') {
                    i++;
                }
                // HN5-1261: Không trim cả dòng vì sẽ mất ký tự tab của các ô trống ở đầu
                String rec = current.toString();
                if (!rec.isBlank()) {
                    records.add(new RecordLine(recordStartLine, rec));
                }
                current.setLength(0);
                currentLineNum++;
                recordStartLine = currentLineNum;
            } else {
                if (ch == '\n') currentLineNum++;
                current.append(ch);
            }
        }
        String tail = current.toString();
        if (!tail.isBlank()) {
            records.add(new RecordLine(recordStartLine, tail));
        }
        return records;
    }

    private List<String> parseCells(String record, char delimiter) {
        List<String> cells = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuotes = false;

        for (int i = 0; i < record.length(); i++) {
            char ch = record.charAt(i);
            if (ch == '"') {
                if (inQuotes && i + 1 < record.length() && record.charAt(i + 1) == '"') {
                    current.append('"');
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (ch == delimiter && !inQuotes) {
                cells.add(current.toString().trim());
                current.setLength(0);
            } else {
                current.append(ch);
            }
        }
        cells.add(current.toString().trim());
        return cells;
    }

    private String normalizeHeaderToken(String raw) {
        if (raw == null) return "";
        String noAccent = Normalizer.normalize(raw.replace('đ', 'd').replace('Đ', 'D'), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        return noAccent.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "");
    }

    private record RecordLine(int lineNumber, String content) {}
}
