import { test, expect } from "@playwright/test";

test.describe("role-based guards", () => {
    test("/admin redirects unauthenticated user to /sign-in", async ({ page }) => {
        const res = await page.goto("/admin");
        expect(res?.status()).toBe(200);
        await expect(page).toHaveURL(/\/sign-in/);
    });

    test("/curator/homework redirects unauthenticated user", async ({ page }) => {
        await page.goto("/curator/homework");
        await expect(page).toHaveURL(/\/sign-in/);
    });

    test("/curator/schedule/new redirects unauthenticated user", async ({ page }) => {
        await page.goto("/curator/schedule/new");
        await expect(page).toHaveURL(/\/sign-in/);
    });

    test("/account redirects unauthenticated user", async ({ page }) => {
        await page.goto("/account");
        await expect(page).toHaveURL(/\/sign-in/);
    });

    test("admin can sign in and reach /admin/courses", async ({ page }) => {
        await page.goto("/sign-in");
        await page.locator('input[type="email"]').fill("admin@vorontsova-consulting.ru");
        await page.locator('input[type="password"]').fill("Admin1234!");
        await page.getByRole("button", { name: /^Войти$/i }).click();
        await page.waitForURL(/\/account|\/admin/, { timeout: 15_000 });

        await page.goto("/admin/courses");
        await expect(page).toHaveURL(/\/admin\/courses/);
        await expect(page.locator("h1")).toContainText(/Курсы/i);
    });
});
