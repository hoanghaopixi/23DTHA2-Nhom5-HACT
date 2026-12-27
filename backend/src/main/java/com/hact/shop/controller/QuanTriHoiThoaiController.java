package com.hact.shop.controller;

import com.hact.shop.service.HoiThoaiNhanVienService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

// HN5-1220: REST API chuyển tiếp hội thoại cho nhân viên, xem danh sách chờ, tiếp nhận, phản hồi & đóng hội thoại
@RestController
@Tag(name = "10. Trợ lý AI & Hội thoại (YC08)", description = "Cấu hình trạng thái Chatbot AI, tư vấn sản phẩm, tìm kích cỡ & tiếp nhận hội thoại")
public class QuanTriHoiThoaiController {
    private final HoiThoaiNhanVienService hoiThoaiNhanVienService;

    public QuanTriHoiThoaiController(HoiThoaiNhanVienService hoiThoaiNhanVienService) {
        this.hoiThoaiNhanVienService = hoiThoaiNhanVienService;
    }

    @PostMapping("/api/chatbot/chuyen-nhan-vien")
    @Operation(summary = "Khách hàng chuyển hội thoại hiện tại sang hàng chờ nhân viên CSKH hỗ trợ")
    public ResponseEntity<Map<String, Object>> handoffToStaff(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Chat-Session", required = false) String chatSessionId,
            @RequestBody(required = false) Map<String, Object> body) {
        return ResponseEntity.ok(hoiThoaiNhanVienService.handoffToStaff(authHeader, chatSessionId, body));
    }

    @GetMapping("/api/quan-tri/hoi-thoai")
    @Operation(summary = "Nhân viên & Quản trị viên xem danh sách hội thoại chờ và lịch sử chat (lọc trạng thái/từ khóa)")
    public ResponseEntity<List<Map<String, Object>>> listConversations(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(value = "trangThai", required = false) String trangThai,
            @RequestParam(value = "q", required = false) String q) {
        return ResponseEntity.ok(hoiThoaiNhanVienService.listConversationsForStaff(authHeader, trangThai, q));
    }

    @PostMapping("/api/quan-tri/hoi-thoai/{id}/tiep-nhan")
    @Operation(summary = "Nhân viên tiếp nhận hội thoại đang chờ để bắt đầu tư vấn trực tiếp (HN5-1220, HN5-1093)")
    public ResponseEntity<Map<String, Object>> claimConversation(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id) {
        return ResponseEntity.ok(hoiThoaiNhanVienService.claimConversation(authHeader, id));
    }

    @PostMapping("/api/quan-tri/hoi-thoai/{id}/tra-loi")
    @Operation(summary = "Nhân viên gửi tin nhắn phản hồi trực tiếp cho khách hàng trong hội thoại đã tiếp nhận")
    public ResponseEntity<Map<String, Object>> replyConversation(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        String content = body == null || body.get("noidung") == null ? "" : body.get("noidung").toString();
        return ResponseEntity.ok(hoiThoaiNhanVienService.replyToConversation(authHeader, id, content));
    }

    @PatchMapping("/api/quan-tri/hoi-thoai/{id}/trang-thai")
    @Operation(summary = "Nhân viên hoàn tất đóng hội thoại (DA_DONG) hoặc trả lại hàng chờ (CHO_NHAN_VIEN)")
    public ResponseEntity<Map<String, Object>> updateConversationStatus(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        String target = body == null || body.get("trangthai") == null ? "" : body.get("trangthai").toString();
        return ResponseEntity.ok(hoiThoaiNhanVienService.updateStatus(authHeader, id, target));
    }
}
