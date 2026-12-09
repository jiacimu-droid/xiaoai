package com.xiaoai.phone;

public final class CompanionPulseClockTest {
    private static final long M = CompanionPulseClock.MINUTE;
    private static final long EPOCH = 1_800_000_000_000L;

    public static void main(String[] args) {
        sharingWaitsForTheSelectedAppWithoutConsumingTheFirstSlot();
        transientShareFailuresRetryOnlyTwice();
        usualWakeAndRoleChosenContinuation();
        fastModeHasOneContinuousLimit();
        promisesStayIndependentOfSleepAndEachOther();
        alarmTracksExistingClockWithoutExtraAppraisals();
    }

    private static void sharingWaitsForTheSelectedAppWithoutConsumingTheFirstSlot() {
        long due=1_000L, foreground=16_000L;
        check(!CompanionPulseClock.shareDue(due,due,true,false),"the confirmation window is not the selected app");
        check(!CompanionPulseClock.shareDue(foreground,due,false,true),"do not capture before WebView can receive");
        check(CompanionPulseClock.shareDue(foreground,due,true,true),"first foreground tick can take the first snapshot");
        long next=foreground+CompanionPulseClock.PULSE;
        check(!CompanionPulseClock.shareDue(next-1,next,true,true),"do not increase the sampling rate");
        check(!CompanionPulseClock.shareDue(next,next,true,false),"never capture a different foreground app");
        check(CompanionPulseClock.shareDue(next+1_000L,next,true,true),"when overdue, resume on return to the selected app");
    }

    private static void transientShareFailuresRetryOnlyTwice() {
        check(CompanionPulseClock.shareRetryDelay(1,true)==1500L,"brief wait after first transient failure");
        check(CompanionPulseClock.shareRetryDelay(2,true)==3000L,"back off after the second failure");
        check(CompanionPulseClock.shareRetryDelay(3,true)==0L,"third failure is terminal for this sample");
        check(CompanionPulseClock.shareRetryDelay(1,false)==0L,"never retry a protected or denied capture");
    }

    private static void usualWakeAndRoleChosenContinuation() {
        CompanionPulseClock clock = new CompanionPulseClock();
        clock.reset(120 * M, 120 * M);
        check(!poll(clock, 119), "sleep until the configured wake");
        check(poll(clock, 120), "wake makes one appraisal");
        check(!poll(clock, 120), "the same tick cannot dispatch twice");
        check(poll(clock, 125) && poll(clock, 130) && poll(clock, 135), "five-minute cadence");
        check(clock.awake(), "the role gets a choice before expiry settles");
        clock.continueNormally(135 * M + 20_000L);
        check(poll(clock, 140), "model latency must not shift the next five-minute pulse");
        clock.keep(140 * M);
        check(!clock.awake(), "default window closes when the role keeps the schedule");
        clock.wake(141 * M);
        clock.sleep(142 * M, 23 * M);
        check(!poll(clock, 164) && poll(clock, 165), "the role can choose another wake time");
        check(poll(clock, 170) && poll(clock, 175) && poll(clock, 180), "fresh normal window");
        check(!poll(clock, 185) && !clock.awake(), "a missing decision does not create unlimited pulses");
    }

    private static void fastModeHasOneContinuousLimit() {
        CompanionPulseClock clock = new CompanionPulseClock();
        clock.reset(120 * M, 0);
        check(poll(clock, 0) && clock.continueFast(0), "wake and opt into fast perception");
        for (int minute=1; minute<30; minute++) {
            check(poll(clock, minute), "one appraisal per minute");
            check(clock.continueFast(minute * M + 20_000L), "can continue in the same window");
        }
        check(poll(clock, 30) && !clock.fast(), "returns to normal at the fast window limit");
        check(!clock.continueFast(30 * M), "the expiry appraisal cannot lift the fast window limit");
        check(!poll(clock, 31) && poll(clock, 35), "normal rhythm resumes");
    }

    private static void promisesStayIndependentOfSleepAndEachOther() {
        CompanionPulseClock clock = new CompanionPulseClock();
        clock.reset(120 * M, 120 * M);
        clock.setDeadlines(new long[]{EPOCH + 5 * M, EPOCH + 7 * M});
        check(!poll(clock, 4) && poll(clock, 5), "promise wakes a sleeping role at its deadline");
        clock.sleep(5 * M, 0);
        check(!poll(clock, 6), "a pending promise does not force a one-minute retry");
        check(poll(clock, 7), "another promise has its own deadline");
        clock.setDeadlines(new long[0]);
        clock.sleep(7 * M, 0);
        check(!poll(clock, 12), "fulfilled promise leaves no background retry");
    }

    private static void alarmTracksExistingClockWithoutExtraAppraisals() {
        CompanionPulseClock clock = new CompanionPulseClock();
        clock.reset(120 * M, 120 * M);
        check(clock.nextCheckAt(0,EPOCH)==120*M,"alarm follows chosen wake");
        clock.setDeadlines(new long[]{EPOCH+7*M});
        check(clock.nextCheckAt(0,EPOCH)==7*M,"earlier real promise is independent");
        check(poll(clock,7),"one promise appraisal");
        check(clock.nextCheckAt(7*M,EPOCH+7*M)==12*M,"next check follows existing retry or pulse");
        check(!poll(clock,8),"technical alarm does not create extra appraisal");
        clock.setDeadlines(new long[0]);
        clock.sleep(8*M,50*M);
        check(clock.nextCheckAt(8*M,EPOCH+8*M)==58*M,"role-selected sleep preserved");
    }

    private static boolean poll(CompanionPulseClock clock, int minute) {
        return clock.poll(minute * M, EPOCH + minute * M);
    }

    private static void check(boolean actual, String message) {
        if (!actual) throw new AssertionError(message);
    }
}
