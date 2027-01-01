import { test, expect } from "@playwright/test";
import {
  E2E_ADMIN_EMAIL,
  E2E_ADMIN_PASSWORD,
  E2E_USER_EMAIL,
  E2E_USER_PASSWORD,
} from "../helpers/credentials";

test("signIn test for admin user", async ({ page }) => {
  test.skip(
    !E2E_ADMIN_EMAIL || !E2E_ADMIN_PASSWORD,
    "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD in environment variables.",
  );

  await page.goto("/");
  await page.getByTestId("signIn-btn-navbar").click();
  await page.getByTestId("email-input").fill(E2E_ADMIN_EMAIL);
  await page.getByTestId("password-input").fill(E2E_ADMIN_PASSWORD);
  await page.getByTestId("submit-button").click();
  await expect(
    page.getByRole("heading", { name: "Welcome to the Admin Dashboard" }),
  ).toBeVisible();
});

test("signIn test for user and signout", async ({ page }) => {
  test.skip(
    !E2E_USER_EMAIL || !E2E_USER_PASSWORD,
    "Set E2E_USER_EMAIL and E2E_USER_PASSWORD in environment variables.",
  );

  const expectedUsername = E2E_USER_EMAIL.split("@")[0];
  await page.goto("/");
  await page.getByTestId("signIn-btn-navbar").click();
  await page.getByTestId("email-input").fill(E2E_USER_EMAIL);
  await page.getByTestId("password-input").fill(E2E_USER_PASSWORD);
  await page.getByTestId("submit-button").click();
  await expect(
    page.getByRole("link", { name: expectedUsername }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sign Out" }).click();
  await expect(page.getByText("Logout successfully")).toBeVisible();
});
