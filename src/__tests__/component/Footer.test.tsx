import Footer from "@/app/components/Footer";
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";

describe("Footer component", () => {
  test("renders accessible navigation sections and dynamic copyright", () => {
    render(<Footer />);
    expect(screen.getByRole("heading", { name: "Shop" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Account" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Support" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "All Products" }),
    ).toHaveAttribute("href", "/products");
    expect(
      screen.getByRole("link", { name: "Shopping Cart" }),
    ).toHaveAttribute("href", "/cart");
    expect(screen.getByRole("link", { name: "Facebook" })).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(`${new Date().getFullYear()}`)),
    ).toBeInTheDocument();
  });
});
