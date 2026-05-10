import { describe, it, expect } from "vitest";
import { generateToken, hashToken, generateSixDigitCode } from "@/lib/auth-tokens";

describe("auth tokens", () => {
    it("generateToken yields 64-hex plain + matching sha256 hash", () => {
        const { plain, hash } = generateToken();
        expect(plain).toMatch(/^[0-9a-f]{64}$/);
        expect(hash).toMatch(/^[0-9a-f]{64}$/);
        expect(hashToken(plain)).toBe(hash);
    });

    it("hashToken is deterministic", () => {
        expect(hashToken("hello")).toBe(hashToken("hello"));
    });

    it("hashToken is collision-resistant (different inputs → different outputs)", () => {
        expect(hashToken("hello")).not.toBe(hashToken("world"));
    });

    it("generateSixDigitCode is exactly 6 numeric chars, including leading zeros", () => {
        for (let i = 0; i < 200; i++) {
            const code = generateSixDigitCode();
            expect(code).toHaveLength(6);
            expect(code).toMatch(/^\d{6}$/);
        }
    });

    it("subsequent token generations produce different values", () => {
        const a = generateToken();
        const b = generateToken();
        expect(a.plain).not.toBe(b.plain);
        expect(a.hash).not.toBe(b.hash);
    });
});
