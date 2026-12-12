package com.amine.algovisualizer.common.exception;

import java.time.Duration;
import org.springframework.http.HttpStatus;

public class TooManyRequestsException extends ApiException {

    private final long retryAfterSeconds;

    public TooManyRequestsException(Duration retryAfter) {
        super(HttpStatus.TOO_MANY_REQUESTS, "Too many requests",
                "Too many login attempts, please retry later");
        // Retry-After is in whole seconds: round up so that the client never retries too early
        long millis = retryAfter.toMillis();
        this.retryAfterSeconds = Math.max(1, (millis + 999) / 1000);
    }

    public long getRetryAfterSeconds() {
        return retryAfterSeconds;
    }
}
