import { test, expect } from "@playwright/test";
import { E2E_USER_EMAIL, E2E_USER_PASSWORD } from "../helpers/credentials";

test.describe("User Sign Up Flow", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/user/signUp");
  });

  test("should not allow registration with an existing email", async ({
    page,
  }) => {
    test.skip(
      !E2E_USER_EMAIL || !E2E_USER_PASSWORD,
      "Set E2E_USER_EMAIL and E2E_USER_PASSWORD in environment variables.",
    );
    await page.getByTestId("email-input").fill(E2E_USER_EMAIL);
    await page.getByTestId("password-input").fill(E2E_USER_PASSWORD);
    await page.getByTestId("submit-button").click();
    await expect(page.getByText("This email is already in use.")).toBeVisible();
  });

  test("should display error for invalid email format", async ({ page }) => {
    await page.getByTestId("email-input").fill("invalid-email");
    await page.getByTestId("submit-button").click();
    await expect(page.getByText("Unexpected email format")).toBeVisible();
  });

  test("should require password to be at least 8 characters long", async ({
    page,
  }) => {
    await page.getByTestId("email-input").fill("newuser@example.com");
    await page.getByTestId("password-input").fill("1234567");
    await page.getByTestId("submit-button").click();
    await expect(page.getByText("Password must be at least 8")).toBeVisible();
  });

  test("should register successfully with valid credentials and redirect to home", async ({
    page,
  }) => {
    test.skip(
      !E2E_USER_PASSWORD,
      "Set E2E_USER_PASSWORD or TEST_USER_PASSWORD in environment variables.",
    );
    const randomEmail = `testuser${Date.now()}@example.com`;
    await page.getByTestId("email-input").fill(randomEmail);
    await page.getByTestId("password-input").fill(E2E_USER_PASSWORD);
    await page.getByTestId("submit-button").click();
    await expect(page.getByText("User registration and login")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Explore Products" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Explore Categories" }),
    ).toBeVisible();
  });
});
