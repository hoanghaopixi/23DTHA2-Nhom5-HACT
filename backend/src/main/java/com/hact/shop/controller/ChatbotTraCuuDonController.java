package com.hact.shop.controller;

import com.hact.shop.service.ChatbotQuyenDonHangService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

// HN5-1089: REST API tra cứu trạng thái và thanh toán đơn hàng qua Chatbot có kiểm tra quyền truy cập
@RestController
@RequestMapping("/api/chatbot")
@Tag(name = "10. Trợ lý AI & Hội thoại (YC08)", description = "Cấu hình trạng thái Chatbot AI, tư vấn sản phẩm, tìm kích cỡ & tiếp nhận hội thoại")
public class ChatbotTraCuuDonController {
    private final ChatbotQuyenDonHangService quyenDonHangService;

    public ChatbotTraCuuDonController(ChatbotQuyenDonHangService quyenDonHangService) {
        this.quyenDonHangService = quyenDonHangService;
    }

    @GetMapping("/tra-cuu-don")
    @Operation(summary = "Tra cứu đơn hàng qua Chatbot (kiểm tra quyền chủ đơn hoặc SĐT xác thực)")
    public ResponseEntity<Map<String, Object>> lookupOrderGet(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Ma-Tra-Cuu", required = false) String guestOrderToken,
            @RequestParam(value = "maDon", required = false) String maDon,
            @RequestParam(value = "soDienThoai", required = false) String soDienThoai) {
        return toHttpResponse(quyenDonHangService.traCuuDonHangChoChatbot(
                authHeader, guestOrderToken, maDon, soDienThoai
        ));
    }

    @PostMapping("/tra-cuu-don")
    @Operation(summary = "Tra cứu đơn hàng qua Chatbot qua POST JSON (HN5-1089, HN5-1210)")
    public ResponseEntity<Map<String, Object>> lookupOrderPost(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Ma-Tra-Cuu", required = false) String guestOrderToken,
            @RequestBody(required = false) Map<String, Object> body) {
        String maDon = body != null && body.get("maDon") != null ? body.get("maDon").toString()
                : (body != null && body.get("madon") != null ? body.get("madon").toString() : "");
        String sdt = body != null && body.get("soDienThoai") != null ? body.get("soDienThoai").toString()
                : (body != null && body.get("sodienthoai") != null ? body.get("sodienthoai").toString() : "");
        return toHttpResponse(quyenDonHangService.traCuuDonHangChoChatbot(
                authHeader, guestOrderToken, maDon, sdt
        ));
    }

    private ResponseEntity<Map<String, Object>> toHttpResponse(Map<String, Object> res) {
        Map<String, Object> body = new LinkedHashMap<>(res);
        if (res.get("thongBao") != null && !body.containsKey("message")) {
            body.put("message", res.get("thongBao"));
        }
        if (Boolean.TRUE.equals(res.get("choPhep"))) {
            return ResponseEntity.ok(body);
        }
        String state = String.valueOf(res.get("trangThaiTraCuu"));
        HttpStatus status = switch (state) {
            case "REQUIRE_LOGIN" -> HttpStatus.UNAUTHORIZED;
            case "FORBIDDEN", "REQUIRE_PHONE" -> HttpStatus.FORBIDDEN;
            case "NOT_FOUND" -> HttpStatus.NOT_FOUND;
            case "REQUIRE_ORDER_CODE" -> HttpStatus.BAD_REQUEST;
            default -> HttpStatus.FORBIDDEN;
        };
        return ResponseEntity.status(status).body(body);
    }
}
