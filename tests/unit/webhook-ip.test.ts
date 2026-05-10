import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { isYookassaIp, isYookassaIpAllowed } from "@/lib/webhook-ip";

describe("ЮKassa webhook IP allowlist", () => {
    it("accepts addresses inside the 185.71.76.0/27 range", () => {
        expect(isYookassaIp("185.71.76.0")).toBe(true);
        expect(isYookassaIp("185.71.76.15")).toBe(true);
        expect(isYookassaIp("185.71.76.31")).toBe(true);
    });

    it("rejects addresses just outside the /27 range", () => {
        expect(isYookassaIp("185.71.76.32")).toBe(false);
        expect(isYookassaIp("185.71.75.255")).toBe(false);
    });

    it("accepts the single-host fallbacks", () => {
        expect(isYookassaIp("77.75.156.11")).toBe(true);
        expect(isYookassaIp("77.75.156.35")).toBe(true);
    });

    it("strips IPv4-mapped IPv6 prefix before matching", () => {
        expect(isYookassaIp("::ffff:185.71.76.5")).toBe(true);
    });

    it("rejects malformed input safely", () => {
        expect(isYookassaIp("")).toBe(false);
        expect(isYookassaIp("not-an-ip")).toBe(false);
        expect(isYookassaIp("999.999.999.999")).toBe(false);
        expect(isYookassaIp("1.2.3")).toBe(false);
    });

    it("rejects unrelated public IPs", () => {
        expect(isYookassaIp("8.8.8.8")).toBe(false);
        expect(isYookassaIp("1.1.1.1")).toBe(false);
    });

    describe("isYookassaIpAllowed (dev escape hatch)", () => {
        const original = process.env.YOOKASSA_ALLOW_ANY_IP;
        beforeEach(() => {
            delete process.env.YOOKASSA_ALLOW_ANY_IP;
        });
        afterEach(() => {
            if (original !== undefined) process.env.YOOKASSA_ALLOW_ANY_IP = original;
        });

        it("blocks unknown IP by default", () => {
            expect(isYookassaIpAllowed("8.8.8.8")).toBe(false);
        });

        it("allows any IP when YOOKASSA_ALLOW_ANY_IP=true", () => {
            process.env.YOOKASSA_ALLOW_ANY_IP = "true";
            expect(isYookassaIpAllowed("8.8.8.8")).toBe(true);
        });
    });
});
