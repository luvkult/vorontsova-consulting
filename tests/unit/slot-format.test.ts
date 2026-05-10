import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
    formatSlotDate,
    formatSlotTime,
    formatSlotRange,
    isSlotInPast,
    isSlotLive,
} from "@/lib/slot-format";

describe("slot formatting (Asia/Vladivostok)", () => {
    it("renders date in Russian month name", () => {
        // 2026-05-15 09:00 UTC = 19:00 Vladivostok same day
        const d = new Date("2026-05-15T09:00:00Z");
        expect(formatSlotDate(d)).toMatch(/15\s+мая/);
    });

    it("renders time as HH:MM with leading zeros", () => {
        const d = new Date("2026-05-15T22:00:00Z"); // 08:00 next day Vlad
        expect(formatSlotTime(d)).toMatch(/^\d{2}:\d{2}$/);
    });

    it("formatSlotRange composes date + time + duration window", () => {
        const start = new Date("2026-05-15T00:00:00Z"); // 10:00 Vlad
        const out = formatSlotRange(start, 60);
        expect(out).toContain("Влад.");
        expect(out).toMatch(/\d{2}:\d{2}–\d{2}:\d{2}/);
    });
});

describe("slot temporal predicates", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("isSlotInPast: a finished session counts as past", () => {
        vi.setSystemTime(new Date("2026-05-15T12:00:00Z"));
        const start = new Date("2026-05-15T10:00:00Z");
        expect(isSlotInPast(start, 60)).toBe(true); // ended at 11:00
    });

    it("isSlotInPast: a future session is not past", () => {
        vi.setSystemTime(new Date("2026-05-15T08:00:00Z"));
        const start = new Date("2026-05-15T10:00:00Z");
        expect(isSlotInPast(start, 60)).toBe(false);
    });

    it("isSlotLive: 14 min before start — not yet live", () => {
        const start = new Date("2026-05-15T10:00:00Z");
        vi.setSystemTime(new Date("2026-05-15T09:44:00Z"));
        expect(isSlotLive(start, 30)).toBe(false);
    });

    it("isSlotLive: 15 min before start — live", () => {
        const start = new Date("2026-05-15T10:00:00Z");
        vi.setSystemTime(new Date("2026-05-15T09:45:00Z"));
        expect(isSlotLive(start, 30)).toBe(true);
    });

    it("isSlotLive: until end of session — live", () => {
        const start = new Date("2026-05-15T10:00:00Z");
        vi.setSystemTime(new Date("2026-05-15T10:30:00Z"));
        expect(isSlotLive(start, 30)).toBe(true);
    });

    it("isSlotLive: 1 sec after end — not live", () => {
        const start = new Date("2026-05-15T10:00:00Z");
        vi.setSystemTime(new Date("2026-05-15T10:30:01Z"));
        expect(isSlotLive(start, 30)).toBe(false);
    });
});
