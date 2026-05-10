import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

// yookassaConfigured is captured at import time, so reset modules between cases.
async function loadFresh(env: Record<string, string | undefined>) {
    vi.resetModules();
    for (const [k, v] of Object.entries(env)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
    }
    return await import("@/lib/yookassa");
}

describe("yookassa client — mock fallback", () => {
    let origShop: string | undefined;
    let origKey: string | undefined;
    beforeEach(() => {
        origShop = process.env.YOOKASSA_SHOP_ID;
        origKey = process.env.YOOKASSA_SECRET_KEY;
    });
    afterEach(() => {
        if (origShop !== undefined) process.env.YOOKASSA_SHOP_ID = origShop;
        else delete process.env.YOOKASSA_SHOP_ID;
        if (origKey !== undefined) process.env.YOOKASSA_SECRET_KEY = origKey;
        else delete process.env.YOOKASSA_SECRET_KEY;
        vi.restoreAllMocks();
    });

    it("creates a mocked payment when credentials are blank", async () => {
        const lib = await loadFresh({ YOOKASSA_SHOP_ID: "", YOOKASSA_SECRET_KEY: "" });
        expect(lib.yookassaConfigured).toBe(false);
        const r = await lib.createPayment({
            amountRub: 14900,
            description: "Test",
            returnUrl: "https://example.com/return",
            metadata: {},
            receipt: { customer: { email: "x@y.z" }, items: [] },
        });
        expect(r.mocked).toBe(true);
        expect(r.id).toMatch(/^mock_/);
        expect(r.confirmationUrl).toContain("mock=1");
        expect(r.confirmationUrl).toContain(`paymentId=${r.id}`);
    });

    it("mocks recurring charge as succeeded", async () => {
        const lib = await loadFresh({ YOOKASSA_SHOP_ID: "", YOOKASSA_SECRET_KEY: "" });
        const r = await lib.chargeSavedPaymentMethod({
            amountRub: 1990,
            description: "Club",
            paymentMethodId: "pm_test",
            metadata: {},
            receipt: { customer: { email: "x@y.z" }, items: [] },
        });
        expect(r.status).toBe("succeeded");
        expect(r.paid).toBe(true);
        expect(r.mocked).toBe(true);
    });

    it("mocks refund as succeeded", async () => {
        const lib = await loadFresh({ YOOKASSA_SHOP_ID: "", YOOKASSA_SECRET_KEY: "" });
        const r = await lib.createRefund({
            paymentId: "p_xxx",
            amountRub: 14900,
            receipt: { customer: { email: "x@y.z" }, items: [] },
        });
        expect(r.status).toBe("succeeded");
        expect(r.mocked).toBe(true);
    });
});

describe("yookassa client — real path with mocked fetch", () => {
    let origShop: string | undefined;
    let origKey: string | undefined;
    beforeEach(() => {
        origShop = process.env.YOOKASSA_SHOP_ID;
        origKey = process.env.YOOKASSA_SECRET_KEY;
    });
    afterEach(() => {
        if (origShop !== undefined) process.env.YOOKASSA_SHOP_ID = origShop;
        else delete process.env.YOOKASSA_SHOP_ID;
        if (origKey !== undefined) process.env.YOOKASSA_SECRET_KEY = origKey;
        else delete process.env.YOOKASSA_SECRET_KEY;
        vi.restoreAllMocks();
    });

    it("sends idempotence-key on POST /payments and amount as 2-decimal string", async () => {
        const lib = await loadFresh({ YOOKASSA_SHOP_ID: "1", YOOKASSA_SECRET_KEY: "k" });
        const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
            new Response(
                JSON.stringify({
                    id: "p_1",
                    status: "pending",
                    confirmation: { confirmation_url: "https://yoomoney.ru/pay/p_1" },
                }),
                { status: 200, headers: { "Content-Type": "application/json" } },
            ),
        );

        const r = await lib.createPayment({
            amountRub: 24900,
            description: "Test",
            returnUrl: "https://x.test/r",
            metadata: { purchaseId: "pp_1" },
            receipt: { customer: { email: "x@y.z" }, items: [] },
        });

        expect(r.id).toBe("p_1");
        expect(fetchSpy).toHaveBeenCalledOnce();
        const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
        expect(url).toBe("https://api.yookassa.ru/v3/payments");
        const headers = init.headers as Record<string, string>;
        expect(headers["Idempotence-Key"]).toMatch(/^[0-9a-f-]{36}$/);
        expect(headers.Authorization).toMatch(/^Basic /);
        const body = JSON.parse(init.body as string);
        expect(body.amount.value).toBe("24900.00");
        expect(body.amount.currency).toBe("RUB");
        expect(body.capture).toBe(true);
    });

    it("each call uses a fresh idempotence-key", async () => {
        const lib = await loadFresh({ YOOKASSA_SHOP_ID: "1", YOOKASSA_SECRET_KEY: "k" });
        const respond = () =>
            Promise.resolve(
                new Response(
                    JSON.stringify({
                        id: "p",
                        status: "pending",
                        confirmation: { confirmation_url: "https://x" },
                    }),
                    { status: 200 },
                ),
            );
        const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(respond as never);
        const args = {
            amountRub: 1,
            description: "x",
            returnUrl: "https://x.test/r",
            metadata: {},
            receipt: { customer: { email: "x@y.z" }, items: [] },
        };
        await lib.createPayment(args);
        await lib.createPayment(args);
        const k1 = (fetchSpy.mock.calls[0][1] as RequestInit).headers as Record<string, string>;
        const k2 = (fetchSpy.mock.calls[1][1] as RequestInit).headers as Record<string, string>;
        expect(k1["Idempotence-Key"]).not.toBe(k2["Idempotence-Key"]);
    });

    it("throws on non-2xx with the upstream message", async () => {
        const lib = await loadFresh({ YOOKASSA_SHOP_ID: "1", YOOKASSA_SECRET_KEY: "k" });
        vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
            new Response("kaboom", { status: 500 }),
        );
        await expect(
            lib.createPayment({
                amountRub: 1,
                description: "x",
                returnUrl: "https://x.test/r",
                metadata: {},
                receipt: { customer: { email: "x@y.z" }, items: [] },
            }),
        ).rejects.toThrow(/yookassa.*500.*kaboom/);
    });
});
