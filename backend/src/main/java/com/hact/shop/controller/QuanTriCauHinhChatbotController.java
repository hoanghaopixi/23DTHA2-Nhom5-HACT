package com.hact.shop.controller;

import com.hact.shop.service.ChatbotTrangThaiService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

// HN5-1217: API kiểm tra trạng thái công khai và bật/tắt, cấu hình Chatbot AI cho Quản trị viên
@RestController
@Tag(name = "10. Trợ lý AI & Hội thoại (YC08)", description = "Cấu hình trạng thái Chatbot AI, tư vấn sản phẩm, tìm kích cỡ & tiếp nhận hội thoại")
public class QuanTriCauHinhChatbotController {
    private final ChatbotTrangThaiService chatbotTrangThaiService;

    public QuanTriCauHinhChatbotController(ChatbotTrangThaiService chatbotTrangThaiService) {
        this.chatbotTrangThaiService = chatbotTrangThaiService;
    }

    @GetMapping("/api/chatbot/trang-thai")
    @Operation(summary = "Kiểm tra trạng thái hoạt động, lời chào và chính sách công khai của Trợ lý AI (HN5-1217)")
    public ResponseEntity<Map<String, Object>> getPublicStatus() {
        return ResponseEntity.ok(chatbotTrangThaiService.getPublicStatus());
    }

    @PatchMapping("/api/quan-tri/chatbot/trang-thai")
    @Operation(summary = "Quản trị viên bật hoặc tạm dừng Chatbot AI theo thời gian thực (HN5-1217, HN5-1092)")
    public ResponseEntity<Map<String, Object>> toggleStatus(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body) {
        if (body == null || !body.containsKey("dangBat")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Vui lòng truyền trường boolean 'dangBat'."));
        }
        boolean dangBat = Boolean.parseBoolean(String.valueOf(body.get("dangBat")));
        String pausedMsg = body.get("thongBaoTamDung") != null
                ? body.get("thongBaoTamDung").toString()
                : (body.get("lyDoTamDung") != null ? body.get("lyDoTamDung").toString() : null);
        return ResponseEntity.ok(chatbotTrangThaiService.toggleChatbot(authHeader, dangBat, pausedMsg));
    }

    @GetMapping("/api/quan-tri/cau-hinh")
    @Operation(summary = "Lấy toàn bộ cấu hình Chatbot AI và thống kê hội thoại thực tế từ MySQL (QUAN_TRI)")
    public ResponseEntity<Map<String, Object>> getConfigs(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        return ResponseEntity.ok(chatbotTrangThaiService.getAdminConfigs(authHeader));
    }

    @PutMapping("/api/quan-tri/cau-hinh")
    @Operation(summary = "Cập nhật lời chào, thông báo tạm dừng, chính sách đổi trả và giao hàng cho Chatbot (QUAN_TRI)")
    public ResponseEntity<Map<String, Object>> updateConfigs(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(chatbotTrangThaiService.updateConfigs(authHeader, body));
    }
}
