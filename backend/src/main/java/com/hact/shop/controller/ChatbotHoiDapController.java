package com.hact.shop.controller;

import com.hact.shop.service.ChatbotTuVanService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

// HN5-1088: REST API hỏi đáp sản phẩm, giá bán, tồn kho SKU & đồng bộ hội thoại Chatbot AI
@RestController
@RequestMapping("/api/chatbot")
@Tag(name = "10. Trợ lý AI & Hội thoại (YC08)", description = "Cấu hình trạng thái Chatbot AI, tư vấn sản phẩm, tìm kích cỡ & tiếp nhận hội thoại")
public class ChatbotHoiDapController {
    private final ChatbotTuVanService chatbotTuVanService;

    public ChatbotHoiDapController(ChatbotTuVanService chatbotTuVanService) {
        this.chatbotTuVanService = chatbotTuVanService;
    }

    @PostMapping("/hoi")
    @Operation(summary = "Gửi câu hỏi tư vấn sản phẩm, giá, tồn kho hoặc chọn size tới Gemini AI + MySQL (HN5-1088, HN5-1213)")
    public ResponseEntity<Map<String, Object>> askChatbot(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Chat-Session", required = false) String chatSessionId,
            @RequestHeader(value = "X-Ma-Tra-Cuu", required = false) String guestOrderToken,
            @RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(chatbotTuVanService.ask(authHeader, chatSessionId, guestOrderToken, body));
    }

    @GetMapping("/hoi-thoai/{id}")
    @Operation(summary = "Khách hàng tải lại lịch sử hội thoại của mình để xem phản hồi mới từ AI hoặc nhân viên")
    public ResponseEntity<Map<String, Object>> getConversation(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Chat-Session", required = false) String chatSessionId,
            @PathVariable Long id) {
        return ResponseEntity.ok(chatbotTuVanService.getConversationForCustomer(authHeader, chatSessionId, id));
    }

    @GetMapping("/san-pham/{maMauOrSku}")
    @Operation(summary = "Tra cứu nhanh giá bán và tồn kho theo mã mẫu hoặc mã SKU cho Trợ lý HACT (HN5-1088)")
    public ResponseEntity<Map<String, Object>> getQuickProductStock(@PathVariable String maMauOrSku) {
        return ResponseEntity.ok(chatbotTuVanService.getQuickProductStock(maMauOrSku));
    }
}
