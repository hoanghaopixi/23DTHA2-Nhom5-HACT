package com.hact.shop.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

// HN5-1164 & HN5-1163: Cấu hình OpenAPI 3.0 & Swagger UI toàn diện cho toàn bộ 10 phân hệ API HACT
@Configuration
public class OpenApiConfig {
    @Bean
    public OpenAPI hactOpenApi() {
        final String schemeName = "bearerAuth";
        return new OpenAPI()
                .servers(List.of(new Server().url("http://localhost:8081").description("HACT Backend Local Server")))
                .info(new Info()
                        .title("HACT Multichannel Fashion REST API")
                        .version("v0.7.0-sprint7")
                        .description("Tài liệu RESTful API đầy đủ cho hệ thống bán hàng thời trang đa kênh HACT. "
                                + "(YC01–YC10): Xác thực & RBAC, Danh mục & Sản phẩm SKU, Giỏ hàng & Thanh toán Sandbox, "
                                + "Đơn hàng đa kênh & Tồn kho nguyên tử, và Trợ lý AI Gemini Function Calling + Hộp thư CSKH.")
                        .contact(new Contact().name("Nhóm 5 HACT").email("admin@hact.vn")))
                .addSecurityItem(new SecurityRequirement().addList(schemeName))
                .components(new Components().addSecuritySchemes(schemeName,
                        new SecurityScheme()
                                .name(schemeName)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("UUID")));
    }
}
