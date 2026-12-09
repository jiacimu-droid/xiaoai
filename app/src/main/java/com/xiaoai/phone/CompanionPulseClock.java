package com.xiaoai.phone;

/** Elapsed time drives the online windows. Promises use their saved wall-clock time. */
final class CompanionPulseClock {
    static final long MINUTE = 60_000L;
    static final long PULSE = 5 * MINUTE;
    static boolean shareDue(long now,long next,boolean webReady,boolean targetForeground){
        return webReady&&targetForeground&&now>=next;
    }
    static long shareRetryDelay(int attempt,boolean retryable){
        if(!retryable)return 0;
        if(attempt==1)return 1500L;
        if(attempt==2)return 3000L;
        return 0;
    }
    private static final long AWAKE_WINDOW = 15 * MINUTE;
    private static final long FAST_WINDOW = 30 * MINUTE;

    private long sleepInterval;
    private long nextWake, nextPulse, awakeUntil, fastUntil, fastResumeAt;
    private long[] deadlines = new long[0];
    private long deadlineRetry, lastDeadlineCheck;
    private boolean reviewingExpiry;

    void reset(long interval, long wakeAt) {
        sleepInterval = interval;
        nextWake = wakeAt;
        nextPulse = awakeUntil = fastUntil = fastResumeAt = deadlineRetry = lastDeadlineCheck = 0;
        deadlines = new long[0];
        reviewingExpiry = false;
    }

    boolean awake() { return awakeUntil != 0; }
    boolean fast() { return fastUntil != 0; }
    long nextAt() { return awake() ? nextPulse : nextWake; }

    // Alarm scheduling observes the same clock; it never adds a model pulse.
    long nextCheckAt(long now, long wallTime) {
        long next = Math.max(now, nextAt());
        for (long at : deadlines) {
            if (at <= 0) continue;
            long due = at > wallTime ? now + (at - wallTime)
                : at > lastDeadlineCheck ? now : Math.max(now, deadlineRetry);
            next = Math.min(next, due);
        }
        return next;
    }

    void wake(long now) {
        if (!awake()) {
            awakeUntil = now + AWAKE_WINDOW;
            nextPulse = now + PULSE;
        } else if (reviewingExpiry) {
            continueNormally(now);
        } else if (!fast()) {
            awakeUntil = Math.max(awakeUntil, now + PULSE);
        }
    }

    void sleep(long now, long interval) {
        nextWake = now + (interval > 0 ? interval : sleepInterval);
        nextPulse = awakeUntil = fastUntil = fastResumeAt = 0;
        reviewingExpiry = false;
    }

    void continueNormally(long now) {
        if (!awake()) wake(now);
        if (fast() || nextPulse <= now) nextPulse = now + PULSE;
        fastUntil = 0;
        awakeUntil = Math.max(awakeUntil, nextPulse);
        reviewingExpiry = false;
    }

    boolean continueFast(long now) {
        if (now < fastResumeAt || (fast() && now >= fastUntil)) return false;
        if (!awake()) wake(now);
        if (!fast()) {
            fastUntil = now + FAST_WINDOW;
            nextPulse = now + MINUTE;
        }
        reviewingExpiry = false;
        return true;
    }

    void keep(long now) {
        if (reviewingExpiry) sleep(now, 0);
    }

    void setDeadlines(long[] times) {
        deadlines = times;
    }

    private boolean claimDeadline(long now, long wallTime) {
        for (long at : deadlines) {
            if (at > 0 && at <= wallTime && (at > lastDeadlineCheck || now >= deadlineRetry)) {
                lastDeadlineCheck = wallTime;
                deadlineRetry = now + PULSE;
                return true;
            }
        }
        return false;
    }

    boolean poll(long now, long wallTime) {
        boolean promiseDue = claimDeadline(now, wallTime);
        if (reviewingExpiry && now >= nextPulse) sleep(now, 0);
        if (!awake()) {
            if (!promiseDue && now < nextWake) return false;
            wake(now);
            return true;
        }
        if (now < nextPulse) return promiseDue;
        if (fast() && now >= fastUntil) {
            continueNormally(now);
            awakeUntil = now + AWAKE_WINDOW;
            fastResumeAt = nextPulse;
        } else if (fast()) {
            nextPulse = Math.min(now + MINUTE, fastUntil);
        } else {
            reviewingExpiry = now >= awakeUntil;
            nextPulse = now + PULSE;
        }
        return true;
    }
}
