import { test, expect } from "@playwright/test";
import { E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD, E2E_USER_EMAIL } from "../helpers/credentials";

test.describe("Admin Panel: Customers Management", () => {
  test.skip(
    !E2E_ADMIN_EMAIL || !E2E_ADMIN_PASSWORD,
    "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD in environment variables to run admin E2E tests.",
  );

  test.beforeEach(async ({ page }) => {
    await page.goto("/admin");
    await page.getByTestId("email-input").fill(E2E_ADMIN_EMAIL);
    await page.getByTestId("password-input").fill(E2E_ADMIN_PASSWORD);
    await page.getByTestId("submit-button").click();

    await expect(
      page.getByRole("heading", { name: "Welcome to the Admin Dashboard" }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Customers" }).click();

    await expect(
      page.getByRole("heading", { name: "Admin Panel" }),
    ).toBeVisible();
  });

  test("should display all required table headers and main users", async ({
    page,
  }) => {
    await expect(page.getByRole("columnheader", { name: "Email" })).toBeVisible();
    await expect(
      page.getByRole("columnheader", { name: "Role", exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "User ID" })).toBeVisible();

    await expect(page.getByRole("cell", { name: E2E_ADMIN_EMAIL })).toBeVisible();
    if (E2E_USER_EMAIL) {
      await expect(
        page.getByRole("cell", { name: E2E_USER_EMAIL }),
      ).toBeVisible();
    }
  });
});
