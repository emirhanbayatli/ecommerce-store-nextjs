import { test, expect } from "@playwright/test";
import { E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD } from "../../helpers/credentials";

test("Admin should successfully update a dummy product", async ({ page }) => {
  test.skip(
    !E2E_ADMIN_EMAIL || !E2E_ADMIN_PASSWORD,
    "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD in environment variables to run admin E2E tests.",
  );

  const randomId = Date.now();
  const mockTitle = `Dummy product ${randomId}`;
  const mockDesc = `Welcome dummy productWelcome dummy productWelcome dummy product${randomId}`;
  await page.goto("/admin");
  await page.getByTestId("email-input").fill(E2E_ADMIN_EMAIL);
  await page.getByTestId("password-input").fill(E2E_ADMIN_PASSWORD);
  await page.getByTestId("submit-button").click();
  await expect(
    page.getByRole("heading", { name: "Welcome to the Admin Dashboard" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Products" }).nth(1).click();
  await page.getByRole("button", { name: "Edit" }).nth(1).click();

  await page.getByTestId("title").fill(mockTitle);
  await page.getByRole("textbox", { name: "Description" }).fill(mockDesc);

  await page.getByRole("spinbutton", { name: "Price" }).fill("100");
  await page.getByRole("spinbutton", { name: "Discount Percentage" }).fill("9");
  await page.getByRole("spinbutton", { name: "Stock" }).fill("100");

  await page.getByText("Standard").click();
  await page.getByRole("button", { name: "Update Product" }).click();
  await page.getByRole("link", { name: mockTitle }).click();
  await expect(page.getByText(mockTitle)).toBeVisible({ timeout: 10000 });
  await expect(page.getByText(mockDesc)).toBeVisible();
  await expect(page.getByText("$100")).toBeVisible();
});
