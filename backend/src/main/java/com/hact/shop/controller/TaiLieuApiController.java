package com.hact.shop.controller;

import com.hact.shop.entity.NguoiDung;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.service.SessionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.mvc.method.RequestMappingInfo;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import java.util.*;

// HN5-1163 & HN5-1071: API tra cứu động danh mục toàn bộ REST API trên hệ thống (đồng bộ trực tiếp với Spring MVC & Swagger)
@RestController
@RequestMapping("/api/tai-lieu")
@Tag(name = "11. Tài liệu & Tra cứu REST API", description = "Danh mục chuẩn hóa tất cả endpoint REST API phục vụ tra cứu và kiểm thử")
public class TaiLieuApiController {
    private final RequestMappingHandlerMapping handlerMapping;
    private final SessionService sessionService;

    public TaiLieuApiController(
            @Qualifier("requestMappingHandlerMapping") RequestMappingHandlerMapping handlerMapping,
            SessionService sessionService) {
        this.handlerMapping = handlerMapping;
        this.sessionService = sessionService;
    }

    @GetMapping
    @Operation(summary = "Liệt kê toàn bộ endpoint REST API hiện hữu kèm nhóm chức năng, phương thức HTTP và mô tả nghiệp vụ (HN5-1163, HN5-1071)")
    public ResponseEntity<Map<String, Object>> getApiCatalog(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        NguoiDung actor = sessionService.resolveUser(authHeader)
                .orElseThrow(() -> NghiepVuException.unauthorized("Vui lòng đăng nhập cổng quản trị để tra cứu tài liệu API."));
        if (!sessionService.hasRole(actor, "QUAN_TRI", "NHAN_VIEN")) {
            throw NghiepVuException.forbidden("Chỉ Nhân viên và Quản trị viên được phép tra cứu tài liệu API nội bộ.");
        }

        List<Map<String, Object>> endpoints = new ArrayList<>();
        Map<RequestMappingInfo, HandlerMethod> mappings = handlerMapping.getHandlerMethods();

        for (Map.Entry<RequestMappingInfo, HandlerMethod> entry : mappings.entrySet()) {
            RequestMappingInfo info = entry.getKey();
            HandlerMethod hm = entry.getValue();

            Set<String> paths = info.getPatternValues();
            List<String> apiPaths = paths.stream()
                    .filter(p -> p.startsWith("/api/"))
                    .sorted()
                    .toList();
            if (apiPaths.isEmpty()) continue;

            Set<RequestMethod> methods = info.getMethodsCondition().getMethods();
            List<String> httpMethods = methods.isEmpty()
                    ? List.of("GET")
                    : methods.stream().map(Enum::name).sorted().toList();

            Tag classTag = hm.getBeanType().getAnnotation(Tag.class);
            Operation opAnn = hm.getMethodAnnotation(Operation.class);
            String groupName = classTag != null && !classTag.name().isBlank()
                    ? classTag.name()
                    : hm.getBeanType().getSimpleName();
            String summary = opAnn != null && !opAnn.summary().isBlank()
                    ? opAnn.summary()
                    : hm.getMethod().getName();

            for (String path : apiPaths) {
                for (String method : httpMethods) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("method", method);
                    row.put("path", path);
                    row.put("nhom", groupName);
                    row.put("moTa", summary);
                    row.put("phanQuyen", inferRoleRequirement(path, method));
                    endpoints.add(row);
                }
            }
        }

        endpoints.sort(Comparator
                .comparing((Map<String, Object> m) -> String.valueOf(m.get("nhom")))
                .thenComparing(m -> String.valueOf(m.get("path")))
                .thenComparing(m -> String.valueOf(m.get("method"))));

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("tieuDe", "HACT Multichannel Fashion REST API");
        res.put("phienBan", "v0.7.0-sprint7");
        res.put("swaggerUiUrl", "http://localhost:8081/swagger-ui.html");
        res.put("openApiJsonUrl", "http://localhost:8081/v3/api-docs");
        res.put("tongSoEndpoint", endpoints.size());
        res.put("danhSach", endpoints);
        return ResponseEntity.ok(res);
    }

    private String inferRoleRequirement(String path, String method) {
        if (path.startsWith("/api/quan-tri/cau-hinh")
                || path.startsWith("/api/quan-tri/chatbot/trang-thai")
                || path.startsWith("/api/quan-tri/tai-khoan")
                || path.startsWith("/api/quan-tri/danh-muc")
                || path.startsWith("/api/quan-tri/san-pham")) {
            return "QUAN_TRI";
        }
        if (path.startsWith("/api/quan-tri/") || path.equals("/api/tai-lieu")) {
            return "NHAN_VIEN, QUAN_TRI";
        }
        if (path.startsWith("/api/gio-hang")
                || path.startsWith("/api/ho-so")
                || path.startsWith("/api/yeu-thich")
                || path.equals("/api/don-hang/lich-su")
                || path.equals("/api/auth/kiem-tra-quyen")) {
            return "Đã đăng nhập";
        }
        if (path.startsWith("/api/thanh-toan/")
                || path.contains("/thong-bao")
                || path.equals("/api/chatbot/tra-cuu-don")
                || path.startsWith("/api/chatbot/hoi-thoai/")) {
            return "Chủ sở hữu / NV / QT";
        }
        return "Công khai";
    }
}
