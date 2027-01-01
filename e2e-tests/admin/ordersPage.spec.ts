import { test, expect } from "@playwright/test";
import { E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD } from "../helpers/credentials";

test("Orders page should display correct details", async ({ page }) => {
  test.skip(
    !E2E_ADMIN_EMAIL || !E2E_ADMIN_PASSWORD,
    "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD in environment variables to run admin E2E tests.",
  );

  await page.goto("/admin");
  await page.getByTestId("email-input").fill(E2E_ADMIN_EMAIL);
  await page.getByTestId("password-input").fill(E2E_ADMIN_PASSWORD);
  await page.getByTestId("submit-button").click();
  await expect(
    page.getByRole("heading", { name: "Welcome to the Admin Dashboard" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Orders" })).toBeVisible();
  await page.getByRole("link", { name: "Orders" }).click();
  await expect(
    page.getByRole("heading", { name: "Orders" }),
  ).toBeVisible();
  await expect(
    page.getByRole("columnheader", { name: "Order Number" }),
  ).toBeVisible();
});
