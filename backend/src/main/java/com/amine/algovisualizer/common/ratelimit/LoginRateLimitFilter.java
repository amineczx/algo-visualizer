package com.amine.algovisualizer.common.ratelimit;

import com.amine.algovisualizer.common.exception.TooManyRequestsException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import java.util.Optional;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.HandlerExceptionResolver;

/**
 * Limits POST /api/auth/login per client IP, before any password check (BCrypt is deliberately slow,
 * so brute force is also a CPU denial-of-service vector).
 *
 * <p>Not a {@code @Component}: Spring Boot would also register it in the servlet container, and it
 * would run twice. It is created and placed in the security chain by SecurityConfig.
 *
 * <p>The key is {@code getRemoteAddr()}. Behind a reverse proxy, enable
 * {@code server.forward-headers-strategy} so that it reflects the real client; reading
 * X-Forwarded-For directly would let any client pick its own key.
 */
public class LoginRateLimitFilter extends OncePerRequestFilter {

    static final String LOGIN_PATH = "/api/auth/login";

    private final LoginRateLimiter limiter;
    private final HandlerExceptionResolver resolver;

    public LoginRateLimitFilter(LoginRateLimiter limiter, HandlerExceptionResolver resolver) {
        this.limiter = limiter;
        this.resolver = resolver;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !("POST".equals(request.getMethod())
                && LOGIN_PATH.equals(request.getRequestURI().substring(request.getContextPath().length())));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Optional<Duration> retryAfter = limiter.tryAcquire(request.getRemoteAddr());
        if (retryAfter.isPresent()) {
            // same ProblemDetail format as the rest of the API, produced by the single @RestControllerAdvice
            resolver.resolveException(request, response, null, new TooManyRequestsException(retryAfter.get()));
            return;
        }
        chain.doFilter(request, response);
    }
}
