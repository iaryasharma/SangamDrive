import { expect, test } from "@playwright/test";

const APP_ROUTES = ["/dashboard", "/files", "/accounts", "/settings"];

const READ_ENDPOINTS = ["/api/files", "/api/storage-summary", "/api/accounts"];

test.describe("app routes require a session", () => {
  for (const route of APP_ROUTES) {
    test(`${route} redirects anonymous visitors to login`, async ({ page }) => {
      await page.goto(route);

      const url = new URL(page.url());
      expect(url.pathname).toBe("/login");
      expect(url.searchParams.get("next")).toBe(route);
      await expect(
        page.getByRole("heading", { name: "Welcome back" }),
      ).toBeVisible();
    });
  }
});

test.describe("API routes reject anonymous callers", () => {
  for (const endpoint of READ_ENDPOINTS) {
    test(`GET ${endpoint} is unauthorized`, async ({ request }) => {
      const response = await request.get(endpoint, { maxRedirects: 0 });
      expect(response.status()).toBe(401);
      expect(await response.json()).toMatchObject({
        error: { code: "unauthorized" },
      });
    });
  }

  test("POST /api/files/sync is unauthorized", async ({ request }) => {
    const response = await request.post("/api/files/sync", {
      maxRedirects: 0,
      data: {},
    });
    expect(response.status()).toBe(401);
  });

  test("POST /api/accounts is unauthorized", async ({ request }) => {
    const response = await request.post("/api/accounts", {
      maxRedirects: 0,
      data: { accessMode: "managed" },
    });
    expect(response.status()).toBe(401);
  });
});
