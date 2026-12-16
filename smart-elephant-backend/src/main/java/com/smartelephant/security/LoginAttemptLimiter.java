package com.smartelephant.security;

import com.smartelephant.exception.ApiException;
import com.smartelephant.exception.ErrorCode;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Slows down password guessing: after 5 wrong passwords for one email, login with that email
 * is refused for 15 minutes (counted from the oldest of those 5 failures).
 *
 * Kept in memory: one backend instance, and losing the counters on a restart is acceptable.
 * Keys are lower-cased emails; they are never logged.
 */
@Component
public class LoginAttemptLimiter {

    static final int MAX_FAILURES = 5;
    static final Duration WINDOW = Duration.ofMinutes(15);

    private final Clock clock;
    private final Map<String, Deque<Instant>> failures = new ConcurrentHashMap<>();

    public LoginAttemptLimiter(Clock clock) {
        this.clock = clock;
    }

    /** Throws 429 TOO_MANY_ATTEMPTS while the email is blocked. */
    public void checkAllowed(String email) {
        Deque<Instant> recent = failures.get(email);
        if (recent == null) {
            return;
        }
        synchronized (recent) {
            dropOld(recent);
            if (recent.size() >= MAX_FAILURES) {
                throw new ApiException(ErrorCode.TOO_MANY_ATTEMPTS, "Too many failed logins, try again later");
            }
        }
    }

    public void recordFailure(String email) {
        Deque<Instant> recent = failures.computeIfAbsent(email, key -> new ArrayDeque<>());
        synchronized (recent) {
            dropOld(recent);
            recent.addLast(clock.instant());
        }
    }

    /** A successful login forgets the earlier failures. */
    public void reset(String email) {
        failures.remove(email);
    }

    /** Every 15 minutes: forgets emails whose failures are all older than the window (keeps the map small). */
    @Scheduled(fixedRate = 15, timeUnit = java.util.concurrent.TimeUnit.MINUTES)
    public void forgetOldFailures() {
        failures.entrySet().removeIf(entry -> {
            synchronized (entry.getValue()) {
                dropOld(entry.getValue());
                return entry.getValue().isEmpty();
            }
        });
    }

    private void dropOld(Deque<Instant> recent) {
        Instant windowStart = clock.instant().minus(WINDOW);
        while (!recent.isEmpty() && recent.peekFirst().isBefore(windowStart)) {
            recent.pollFirst();
        }
    }
}
