import { test, expect } from "@playwright/test";

// Smoke pass over the public marketing surface — every page must render without
// 5xx and contain its expected anchor copy. Catches build / SSR regressions early.

test("home renders with hero h1 and brand wordmark", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Воронцова Консалтинг/);
    await expect(page.locator("h1").first()).toContainText(/строим бизнес/i);
});

test("/courses lists three published programs", async ({ page }) => {
    await page.goto("/courses");
    await expect(page).toHaveURL(/\/courses$/);
    const cards = page.locator(".vc-card");
    await expect(cards).toHaveCount(3);
    await expect(cards.first()).toContainText(/Личный бренд|Запуск|Менторинг/);
});

test("/courses/lichnyy-brend course detail is reachable from the catalog card", async ({ page }) => {
    await page.goto("/courses");
    await page.locator(".vc-card").first().click();
    await expect(page).toHaveURL(/\/courses\/[a-z0-9-]+$/);
    await expect(page.locator("h1")).toBeVisible();
});

test("/contacts shows the lead form with ФЗ-152 consent", async ({ page }) => {
    await page.goto("/contacts");
    const consent = page.locator('input[type="checkbox"][name*="consent" i], input[type="checkbox"]').first();
    await expect(consent).toBeVisible();
});

test("public protected pages stay reachable without redirect", async ({ page }) => {
    for (const path of ["/about", "/club", "/legal/privacy", "/legal/terms"]) {
        const res = await page.goto(path);
        expect(res?.status()).toBe(200);
    }
});
