import { test, expect } from "@playwright/test";
import { E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD } from "../../helpers/credentials";

test("Admin should successfully create a dummy product", async ({ page }) => {
  test.skip(
    !E2E_ADMIN_EMAIL || !E2E_ADMIN_PASSWORD,
    "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD in environment variables to run admin E2E tests.",
  );

  const randomId = Date.now();
  const mockTitle = `Dummy product ${randomId}`;
  const mockDesc = `Welcome dummy productWelcome dummy productWelcome dummy product ${randomId}`;

  await page.goto("/admin");
  await page.getByTestId("email-input").fill(E2E_ADMIN_EMAIL);
  await page.getByTestId("password-input").fill(E2E_ADMIN_PASSWORD);
  await page.getByTestId("submit-button").click();
  await expect(
    page.getByRole("heading", { name: "Welcome to the Admin Dashboard" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Products" }).nth(1).click();

  await expect(page.getByTestId("addNewBtn")).toBeVisible();
  await page.getByTestId("addNewBtn").click();

  await page.getByRole("textbox", { name: "Title" }).fill(mockTitle);
  await page.getByRole("textbox", { name: "Description" }).fill(mockDesc);

  await page.getByLabel("Category").selectOption("Laptops");

  await page.getByRole("spinbutton", { name: "Price" }).fill("1212");
  await page
    .getByRole("spinbutton", { name: "Discount Percentage" })
    .fill("12");
  await page.getByRole("spinbutton", { name: "Stock" }).fill("1");

  await page.getByRole("checkbox", { name: "Tablets" }).check();

  await page.getByRole("textbox", { name: "Brand" }).fill("12");
  await page.getByRole("textbox", { name: "SKU" }).fill("12");
  await page.getByRole("spinbutton", { name: "Weight" }).fill("12");
  await page.getByPlaceholder("Width").fill("12");
  await page.getByPlaceholder("Height").fill("12");
  await page.getByPlaceholder("Depth").fill("12");

  await page.getByRole("textbox", { name: "Warranty Information" }).fill("12");
  await page.getByRole("textbox", { name: "Shipping Information" }).fill("12");

  await page.getByRole("radio", { name: "In Stock" }).click();
  await page.getByRole("radio", { name: "No return policy" }).click();

  await page
    .getByRole("spinbutton", { name: "Minimum Order Quantity" })
    .fill("12");
  await page.getByText("Standard").click();

  await page.getByRole("button", { name: "Create Product" }).click();

  await expect(page.getByText(mockTitle)).toBeVisible();
});
