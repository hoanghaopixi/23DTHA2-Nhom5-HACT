package com.hact.shop.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

// HN5-1164: Cấu hình Swagger UI
@Configuration
public class OpenApiConfig {
    @Bean
    public OpenAPI hactOpenApi() {
        final String schemeName = "bearerAuth";
        return new OpenAPI()
                .info(new Info()
                        .title("HACT Multichannel Fashion REST API")
                        .version("v0.5.0-sprint5")
                        .description("Tài liệu RESTful API hệ thống bán hàng thời trang đa kênh HACT — Giỏ hàng, Đặt hàng, Thanh toán Sandbox, Đơn hàng đa kênh & Tồn kho nguyên tử (Nhóm 5 - QLDA CNTT)")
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
