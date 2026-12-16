package com.smartelephant.security;

import com.smartelephant.exception.ApiException;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LoginAttemptLimiterTest {

    private static final String EMAIL = "nata@mail.com";

    private final MutableClock clock = new MutableClock(Instant.parse("2026-11-11T10:00:00Z"));
    private final LoginAttemptLimiter limiter = new LoginAttemptLimiter(clock);

    @Test
    void fourFailuresStillAllowLogin() {
        fail(4);

        assertThatCode(() -> limiter.checkAllowed(EMAIL)).doesNotThrowAnyException();
    }

    @Test
    void fiveFailuresBlockTheEmail() {
        fail(5);

        assertThatThrownBy(() -> limiter.checkAllowed(EMAIL)).isInstanceOf(ApiException.class);
    }

    @Test
    void otherEmailsAreNotBlocked() {
        fail(5);

        assertThatCode(() -> limiter.checkAllowed("other@mail.com")).doesNotThrowAnyException();
    }

    @Test
    void blockEndsFifteenMinutesAfterTheOldestFailure() {
        fail(5);

        clock.advance(Duration.ofMinutes(15).plusSeconds(1));

        assertThatCode(() -> limiter.checkAllowed(EMAIL)).doesNotThrowAnyException();
    }

    @Test
    void successfulLoginForgetsFailures() {
        fail(4);
        limiter.reset(EMAIL);
        fail(4);

        assertThatCode(() -> limiter.checkAllowed(EMAIL)).doesNotThrowAnyException();
    }

    private void fail(int times) {
        for (int i = 0; i < times; i++) {
            limiter.recordFailure(EMAIL);
            clock.advance(Duration.ofSeconds(10));
        }
    }

    /** A clock the test can move forward */
    private static final class MutableClock extends Clock {
        private Instant now;

        MutableClock(Instant now) {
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
