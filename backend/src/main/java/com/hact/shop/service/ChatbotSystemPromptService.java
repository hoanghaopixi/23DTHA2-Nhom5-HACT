package com.hact.shop.service;

import com.hact.shop.entity.BienTheSanPham;
import com.hact.shop.entity.CauHinhHeThong;
import com.hact.shop.entity.SanPham;
import org.springframework.stereotype.Service;
import com.hact.shop.repository.CauHinhHeThongRepository;

// HN5-1205: Thiết kế System Prompt chuẩn hóa vai trò, quy tắc tra cứu CSDL và giọng điệu Trợ lý thời trang HACT.
@Service
public class ChatbotSystemPromptService {
    private final CauHinhHeThongRepository cauHinhRepository;
    private final GeminiDataFilterService filterService;

    public ChatbotSystemPromptService(
            CauHinhHeThongRepository cauHinhRepository,
            GeminiDataFilterService filterService) {
        this.cauHinhRepository = cauHinhRepository;
        this.filterService = filterService;
    }

    public String buildSystemPrompt(SanPham activeProduct, BienTheSanPham activeVariant) {
        String displayName = readConfig("CHATBOT_TEN_HIEN_THI", "Trợ lý HACT");
        String returnPolicy = readConfig(
                "CHINH_SACH_DOI_TRA",
                "Miễn phí đổi trả trong vòng 7 ngày đối với sản phẩm còn nguyên tem mác, chưa qua sử dụng.");
        String shippingPolicy = readConfig(
                "CHINH_SACH_GIAO_HANG",
                "Giao hàng toàn quốc từ 2–4 ngày làm việc, miễn phí vận chuyển đơn website.");
        String hotline = readConfig("HOTLINE_CSKH", "0989 491 137");

        StringBuilder sb = new StringBuilder();
        sb.append("Bạn là ").append(displayName)
                .append(" của HACT. Trả lời bằng tiếng Việt, ngắn gọn, thân thiện.\n")
                .append("Không tự đặt giá, tồn kho, mã hàng, trạng thái đơn hoặc chính sách.\n")
                .append("Giá, tồn kho, ưu đãi hoặc gợi ý mẫu: dùng traCuuSanPham. Chỉ giới thiệu mẫu còn hàng đúng yêu cầu trong kết quả; không có thì nói rõ. Nêu mã mẫu và lý do phù hợp, không lặp nội dung trên thẻ. Chỉ nêu giá khi cần, định dạng 399.000 ₫.\n")
                .append("Tư vấn chọn size: dùng tuVanKichCo. Nếu canBoSungSoDo = true, hỏi theo cauHoiBoSung.\n")
                .append("Tra đơn: dùng traCuuDonHang; nếu choPhep = false, chỉ chuyển thông báo xác thực, không tiết lộ chi tiết đơn.\n")
                .append("Hủy đơn, đổi địa chỉ đơn hoặc khiếu nại: không tự sửa đơn; mời khách chọn 'Gặp nhân viên'.\n")
                .append("CHÍNH SÁCH CỬA HÀNG HACT.:\n")
                .append("- Đổi trả: ").append(returnPolicy).append("\n")
                .append("- Giao hàng: ").append(shippingPolicy).append("\n")
                .append("- Hotline CSKH: ").append(hotline).append("\n");

        if (activeProduct != null) {
            sb.append("NGỮ CẢNH SẢN PHẨM KHÁCH ĐANG XEM:\n")
                    .append("- Mã mẫu: ").append(safe(activeProduct.getMamau())).append("\n")
                    .append("- Tên sản phẩm: ").append(safe(activeProduct.getTensanpham())).append("\n")
                    .append("- Danh mục: ")
                    .append(activeProduct.getDanhmuc() != null ? safe(activeProduct.getDanhmuc().getTendanhmuc()) : "")
                    .append("\n")
                    .append("- Chất liệu: ").append(safe(activeProduct.getChatlieu())).append("\n")
                    .append("- Bảng size gốc: ").append(safe(activeProduct.getBangsize())).append("\n");
            if (activeVariant != null) {
                sb.append("- Biến thể đang chọn: ")
                        .append(safe(activeVariant.getMasku()))
                        .append(" (").append(safe(activeVariant.getMausac()))
                        .append(" / Size ").append(safe(activeVariant.getKichco()))
                        .append(", giá ")
                        .append(activeVariant.getGiaban() != null ? activeVariant.getGiaban().longValue() : 0)
                        .append(" VNĐ, tồn ")
                        .append(activeVariant.getSoluongton() != null ? activeVariant.getSoluongton() : 0)
                        .append(")\n");
            }
        }
        return sb.toString();
    }

    private String readConfig(String key, String fallback) {
        return cauHinhRepository.findById(key)
                .map(CauHinhHeThong::getGiatri)
                .map(v -> filterService.sanitizeTextForModel(v, 300))
                .filter(v -> !v.isBlank())
                .orElse(fallback);
    }

    private String safe(String val) {
        return val == null ? "" : filterService.sanitizeTextForModel(val, 220);
    }
}
