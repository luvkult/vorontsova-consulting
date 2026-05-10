import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { rateLimit } from "@/lib/rate-limit";

describe("rateLimit (sliding window)", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("allows up to limit hits in the window", () => {
        const key = "k1-" + Math.random();
        for (let i = 0; i < 5; i++) {
            const r = rateLimit(key, 5, 60);
            expect(r.allowed).toBe(true);
            expect(r.remaining).toBe(5 - i - 1);
        }
    });

    it("blocks the limit+1 hit", () => {
        const key = "k2-" + Math.random();
        for (let i = 0; i < 3; i++) rateLimit(key, 3, 60);
        const blocked = rateLimit(key, 3, 60);
        expect(blocked.allowed).toBe(false);
        expect(blocked.remaining).toBe(0);
        expect(blocked.resetIn).toBeGreaterThan(0);
    });

    it("re-allows hits once the window slides past", () => {
        vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
        const key = "k3-" + Math.random();
        for (let i = 0; i < 3; i++) rateLimit(key, 3, 60);
        expect(rateLimit(key, 3, 60).allowed).toBe(false);
        // Advance 61s — full window expired.
        vi.setSystemTime(new Date("2026-01-01T00:01:01Z"));
        expect(rateLimit(key, 3, 60).allowed).toBe(true);
    });

    it("isolates different keys", () => {
        const a = "ka-" + Math.random();
        const b = "kb-" + Math.random();
        for (let i = 0; i < 5; i++) rateLimit(a, 5, 60);
        expect(rateLimit(a, 5, 60).allowed).toBe(false);
        expect(rateLimit(b, 5, 60).allowed).toBe(true);
    });
});
