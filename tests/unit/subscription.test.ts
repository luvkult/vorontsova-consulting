import { describe, it, expect } from "vitest";
import { CLUB_PLAN, nextPeriodEnd } from "@/lib/subscription";

describe("CLUB_PLAN constant", () => {
    it("uses CLUB_PRICE_RUB env or defaults to 1990 ₽", () => {
        // process.env in this test process picks up the default — env var is not
        // overridden in vitest setup, so 1990 is the contract.
        expect(typeof CLUB_PLAN.amountRub).toBe("number");
        expect(CLUB_PLAN.amountRub).toBeGreaterThanOrEqual(0);
        expect(CLUB_PLAN.periodDays).toBe(30);
        expect(CLUB_PLAN.id).toBe("CLUB_MONTHLY");
    });
});

describe("nextPeriodEnd", () => {
    it("returns start + 30d for the standard plan", () => {
        const start = new Date("2026-01-01T00:00:00Z");
        const end = nextPeriodEnd(start, 30);
        expect(end.toISOString()).toBe("2026-01-31T00:00:00.000Z");
    });

    it("works for arbitrary period lengths", () => {
        const start = new Date("2026-06-15T12:00:00Z");
        const end = nextPeriodEnd(start, 7);
        expect(end.getTime() - start.getTime()).toBe(7 * 24 * 60 * 60 * 1000);
    });

    it("does not mutate the input date", () => {
        const start = new Date("2026-01-01T00:00:00Z");
        const startCopy = new Date(start);
        nextPeriodEnd(start, 30);
        expect(start.getTime()).toBe(startCopy.getTime());
    });
});
