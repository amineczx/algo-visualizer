package com.amine.algovisualizer.common.ratelimit;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("app.rate-limit.login")
public record RateLimitProperties(@Min(1) int maxAttempts, @NotNull Duration window) {
}
