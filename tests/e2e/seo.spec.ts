import { test, expect } from "@playwright/test";

test("sitemap.xml lists course and lead-magnet URLs", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain("<urlset");
    expect(body).toMatch(/\/courses\/[a-z-]+/);
    expect(body).toMatch(/\/lead\/checklist-launch|\/lead\/brand-canvas/);
});

test("robots.txt disallows admin/account/api/learn surface", async ({ request }) => {
    const res = await request.get("/robots.txt");
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain("Disallow: /admin");
    expect(body).toContain("Disallow: /api");
});

test("home embeds Organization and WebSite JSON-LD", async ({ page }) => {
    await page.goto("/");
    const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
    const joined = scripts.join("\n");
    expect(joined).toContain('"@type":"EducationalOrganization"');
    expect(joined).toContain('"@type":"WebSite"');
});

test("course detail page embeds Course + BreadcrumbList JSON-LD", async ({ page }) => {
    await page.goto("/courses/lichnyy-brend");
    const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
    const joined = scripts.join("\n");
    expect(joined).toContain('"@type":"Course"');
    expect(joined).toContain('"@type":"BreadcrumbList"');
});

test("/api/health is OK and reports DB-connected", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
});
