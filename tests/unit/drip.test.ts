import { describe, it, expect } from "vitest";
import { isLessonUnlocked, lessonUnlockDate, daysUntilUnlock } from "@/lib/drip";

const DAY = 24 * 60 * 60 * 1000;

describe("drip-content unlock", () => {
    const baseAt = new Date("2026-01-01T00:00:00Z");

    it("returns null when purchase has no unlockBaseAt (still pending)", () => {
        expect(lessonUnlockDate({ unlockBaseAt: null }, { dripUnlockDays: 0 })).toBeNull();
        expect(isLessonUnlocked({ unlockBaseAt: null }, { dripUnlockDays: 0 })).toBe(false);
        expect(daysUntilUnlock({ unlockBaseAt: null }, { dripUnlockDays: 0 })).toBe(Infinity);
    });

    it("first lesson (dripDays=0) is unlocked instantly at unlockBaseAt", () => {
        expect(isLessonUnlocked({ unlockBaseAt: baseAt }, { dripUnlockDays: 0 }, baseAt)).toBe(true);
    });

    it("future lesson is locked before its unlock date", () => {
        const oneDayLater = new Date(baseAt.getTime() + DAY);
        expect(isLessonUnlocked({ unlockBaseAt: baseAt }, { dripUnlockDays: 7 }, oneDayLater)).toBe(false);
    });

    it("future lesson is unlocked exactly at its unlock date", () => {
        const sevenDaysLater = new Date(baseAt.getTime() + 7 * DAY);
        expect(isLessonUnlocked({ unlockBaseAt: baseAt }, { dripUnlockDays: 7 }, sevenDaysLater)).toBe(true);
    });

    it("daysUntilUnlock counts whole days remaining, returns 0 once unlocked", () => {
        const start = new Date(baseAt.getTime() + 0.5 * DAY);
        expect(daysUntilUnlock({ unlockBaseAt: baseAt }, { dripUnlockDays: 7 }, start)).toBe(7);
        const past = new Date(baseAt.getTime() + 30 * DAY);
        expect(daysUntilUnlock({ unlockBaseAt: baseAt }, { dripUnlockDays: 7 }, past)).toBe(0);
    });
});
