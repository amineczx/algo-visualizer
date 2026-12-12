package com.amine.algovisualizer.common.ratelimit;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class LoginRateLimiterTest {

    private final MutableClock clock = new MutableClock(Instant.parse("2026-01-01T10:00:00Z"));
    private final LoginRateLimiter limiter = new LoginRateLimiter(new RateLimitProperties(5, Duration.ofMinutes(1)), clock);

    @Test
    void allowsFiveAttemptsPerMinuteThenBlocks() {
        for (int i = 0; i < 5; i++) {
            assertThat(limiter.tryAcquire("1.2.3.4")).isEmpty();
            clock.advance(Duration.ofSeconds(1));
        }

        // first attempt at 10:00:00, now 10:00:05: retry possible at 10:01:00
        assertThat(limiter.tryAcquire("1.2.3.4")).contains(Duration.ofSeconds(55));
    }

    @Test
    void theWindowSlides() {
        for (int i = 0; i < 5; i++) {
            limiter.tryAcquire("1.2.3.4");
            clock.advance(Duration.ofSeconds(10));
        }
        // now 10:00:50: still blocked
        assertThat(limiter.tryAcquire("1.2.3.4")).isPresent();

        clock.advance(Duration.ofSeconds(10)); // 10:01:00: the attempt of 10:00:00 leaves the window
        assertThat(limiter.tryAcquire("1.2.3.4")).isEmpty();
        assertThat(limiter.tryAcquire("1.2.3.4")).isPresent();
    }

    @Test
    void rejectedAttemptsDoNotExtendTheBlock() {
        for (int i = 0; i < 5; i++) {
            limiter.tryAcquire("1.2.3.4");
        }
        for (int i = 0; i < 20; i++) {
            limiter.tryAcquire("1.2.3.4");
        }

        clock.advance(Duration.ofMinutes(1));
        assertThat(limiter.tryAcquire("1.2.3.4")).isEmpty();
    }

    @Test
    void eachClientHasItsOwnBudget() {
        for (int i = 0; i < 5; i++) {
            limiter.tryAcquire("1.2.3.4");
        }

        assertThat(limiter.tryAcquire("1.2.3.4")).isPresent();
        assertThat(limiter.tryAcquire("5.6.7.8")).isEmpty();
    }

    @Test
    void idleClientsAreForgotten() {
        limiter.tryAcquire("1.2.3.4");
        limiter.tryAcquire("5.6.7.8");
        clock.advance(Duration.ofSeconds(30));
        limiter.tryAcquire("5.6.7.8");
        clock.advance(Duration.ofSeconds(40));

        limiter.evictIdleClients();

        assertThat(limiter.trackedClients()).isEqualTo(1);
    }

    private static final class MutableClock extends Clock {

        private Instant now;

        private MutableClock(Instant now) {
            this.now = now;
        }

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public Instant instant() {
            return now;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }
    }
}
