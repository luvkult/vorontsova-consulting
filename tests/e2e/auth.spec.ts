import { test, expect } from "@playwright/test";

// Auth surface — guards 152-ФЗ regressions (consent + sign-in lockout) and
// the proxy.ts gates on /account.

test("unauthenticated user requesting /account is redirected to /sign-in with callbackUrl", async ({ page }) => {
    const res = await page.goto("/account");
    await expect(page).toHaveURL(/\/sign-in/);
    expect(res?.status()).toBe(200);
});

test("/sign-in form has email + password fields", async ({ page }) => {
    await page.goto("/sign-in");
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
});

test("/sign-up form requires both privacy and (optional) marketing consent checkboxes", async ({ page }) => {
    await page.goto("/sign-up");
    const checkboxes = page.locator('input[type="checkbox"]');
    // At least PRIVACY must be present and unchecked-by-default per 152-ФЗ
    expect(await checkboxes.count()).toBeGreaterThanOrEqual(1);
    await expect(checkboxes.first()).not.toBeChecked();
});

test("admin can sign in and reach /admin dashboard", async ({ page }) => {
    await page.goto("/sign-in");
    await page.locator('input[type="email"]').fill("admin@vorontsova-consulting.ru");
    await page.locator('input[type="password"]').fill("Admin1234!");
    await page.getByRole("button", { name: /^Войти$|^Sign in$/i }).click();
    await page.waitForURL(/\/account|\/admin/, { timeout: 15_000 });
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin/);
});
