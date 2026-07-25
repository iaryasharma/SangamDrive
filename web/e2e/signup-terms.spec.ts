import { expect, test } from "@playwright/test";

test.describe("signup terms gate", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/signup");
  });

  test("both submit paths stay disabled until terms are accepted", async ({
    page,
  }) => {
    const terms = page.getByRole("checkbox");
    const createAccount = page.getByRole("button", { name: "Create account" });
    const withGoogle = page.getByRole("button", {
      name: /continue with google/i,
    });

    await expect(terms).not.toBeChecked();
    await expect(createAccount).toBeDisabled();
    await expect(withGoogle).toBeDisabled();

    await terms.check();
    await expect(createAccount).toBeEnabled();
    await expect(withGoogle).toBeEnabled();

    await terms.uncheck();
    await expect(createAccount).toBeDisabled();
    await expect(withGoogle).toBeDisabled();
  });

  test("links to the policies the checkbox refers to", async ({ page }) => {
    await expect(
      page.getByRole("link", { name: "Terms of Service" }),
    ).toHaveAttribute("href", "/terms");
    await expect(
      page.getByRole("link", { name: "Privacy Policy" }),
    ).toHaveAttribute("href", "/privacy");
  });

  test("login has no terms gate", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("checkbox")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Log in" })).toBeEnabled();
  });
});
