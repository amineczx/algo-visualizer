package com.amine.algovisualizer.common.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import org.springframework.context.annotation.Configuration;

/**
 * Swagger UI is available on /swagger-ui.html. The "Authorize" button accepts an access token
 * obtained from POST /api/auth/login.
 */
@Configuration
@OpenAPIDefinition(
        info = @Info(title = "Algo Visualizer API", version = "v1",
                description = "Accounts, saved scenarios, run statistics, quizzes, progress and leaderboard"),
        security = @SecurityRequirement(name = OpenApiConfig.BEARER_SCHEME))
@SecurityScheme(name = OpenApiConfig.BEARER_SCHEME, type = SecuritySchemeType.HTTP, scheme = "bearer",
        bearerFormat = "JWT")
public class OpenApiConfig {

    public static final String BEARER_SCHEME = "bearer-jwt";
}
