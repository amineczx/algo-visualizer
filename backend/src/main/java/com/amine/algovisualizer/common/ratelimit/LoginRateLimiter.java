package com.amine.algovisualizer.common.ratelimit;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Sliding-window limiter: at most {@code maxAttempts} login attempts per client key (IP) during any
 * {@code window}. A fixed window would allow 2x the limit around a minute boundary; the sliding log
 * keeps the timestamps of the last attempts (at most maxAttempts per key, so memory stays bounded).
 *
 * <p>In-memory, hence per instance: with several instances behind a load balancer the limit would move
 * to a shared store (Redis, Bucket4j...). Enough for a single-instance deployment.
 */
@Component
public class LoginRateLimiter {

    private final RateLimitProperties properties;
    private final Clock clock;
    private final Map<String, Deque<Instant>> attempts = new ConcurrentHashMap<>();

    public LoginRateLimiter(RateLimitProperties properties, Clock clock) {
        this.properties = properties;
        this.clock = clock;
    }

    /**
     * Records an attempt for this key.
     *
     * @return empty if the attempt is allowed, otherwise how long to wait before the next allowed attempt
     */
    public Optional<Duration> tryAcquire(String key) {
        Instant now = clock.instant();
        Deque<Instant> log = attempts.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (log) {
            evictExpired(log, now);
            if (log.size() >= properties.maxAttempts()) {
                Duration retryAfter = Duration.between(now, log.peekFirst().plus(properties.window()));
                return Optional.of(retryAfter.isNegative() ? Duration.ZERO : retryAfter);
            }
            log.addLast(now);
            return Optional.empty();
        }
    }

    /** Forgets the clients whose attempts are all older than the window (memory hygiene). */
    @Scheduled(fixedDelay = 60_000)
    public void evictIdleClients() {
        Instant now = clock.instant();
        attempts.forEach((key, log) -> {
            synchronized (log) {
                evictExpired(log, now);
                if (log.isEmpty()) {
                    attempts.remove(key, log);
                }
            }
        });
    }

    int trackedClients() {
        return attempts.size();
    }

    private void evictExpired(Deque<Instant> log, Instant now) {
        Instant threshold = now.minus(properties.window());
        while (!log.isEmpty() && !log.peekFirst().isAfter(threshold)) {
            log.pollFirst();
        }
    }
}
