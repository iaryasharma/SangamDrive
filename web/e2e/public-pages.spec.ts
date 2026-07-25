import { expect, test } from "@playwright/test";

test("landing page renders the hero and signup CTA", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "SangamDrive",
  );
  await expect(page.getByText("Many free Drives. One Sangam.")).toBeVisible();

  const ctas = page.getByRole("link", { name: "Try free" });
  await expect(ctas.first()).toBeVisible();
  for (const cta of await ctas.all()) {
    await expect(cta).toHaveAttribute("href", "/signup");
  }
});

const LEGAL_PAGES = [
  { path: "/privacy", heading: "Privacy Policy" },
  { path: "/terms", heading: "Terms of Service" },
  { path: "/acceptable-use", heading: "Acceptable Use Policy" },
  { path: "/security", heading: "Security" },
  { path: "/contact", heading: "Get in touch" },
];

for (const { path, heading } of LEGAL_PAGES) {
  test(`${path} is publicly reachable`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(heading);
  });
}

test("unknown routes render the 404 page", async ({ page }) => {
  const response = await page.goto("/definitely-not-a-page");
  expect(response?.status()).toBe(404);
});

test.describe("mobile layout", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("landing page has no horizontal overflow", async ({ page }) => {
    await page.goto("/");

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
