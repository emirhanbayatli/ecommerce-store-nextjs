import SignUp from "@/app/user/signUp/page";
import "@testing-library/jest-dom";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { toast } from "sonner";
import { TextEncoder, TextDecoder } from "util";
import { setDoc } from "firebase/firestore";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";

Object.assign(global, { TextEncoder, TextDecoder });

global.fetch = jest.fn(() =>
  Promise.resolve({
    json: () => Promise.resolve({}),
  }),
) as jest.Mock;

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock("firebase/auth", () => ({
  getAuth: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  updateProfile: jest.fn(),
}));

jest.mock("firebase/firestore", () => ({
  getFirestore: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
}));

const mockSetUser = jest.fn();
jest.mock("../../app/AuthContextProvider", () => ({
  useAuthDispatchContext: () => mockSetUser,
  syncServerSessionCookie: jest.fn(),
}));

jest.mock("sonner", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock("../../utils/uiUtils", () => ({
  auth: {},
  db: {},
  getErrorMessageFromCode: jest.fn((code) => `Error: ${code}`),
}));

describe("Sign Up Functionality", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("renders form elements", () => {
    render(<SignUp />);
    expect(screen.getByText("Welcome!")).toBeInTheDocument();
    expect(screen.getByTestId("first-name-input")).toBeInTheDocument();
    expect(screen.getByTestId("last-name-input")).toBeInTheDocument();
    expect(screen.getByTestId("phone-input")).toBeInTheDocument();
    expect(screen.getByTestId("email-input")).toBeInTheDocument();
    expect(screen.getByTestId("password-input")).toBeInTheDocument();
    expect(screen.getByTestId("confirm-password-input")).toBeInTheDocument();
    expect(screen.getByTestId("submit-button")).toBeInTheDocument();
  });

  test("sign up successfully with valid profile and credentials", async () => {
    (createUserWithEmailAndPassword as jest.Mock).mockResolvedValue({
      user: { email: "newuser@test.com", uid: "new123" },
    });
    (updateProfile as jest.Mock).mockResolvedValue(undefined);
    (setDoc as jest.Mock).mockResolvedValue({});

    render(<SignUp />);

    fireEvent.input(screen.getByTestId("first-name-input"), {
      target: { value: "Jane" },
    });
    fireEvent.input(screen.getByTestId("last-name-input"), {
      target: { value: "Doe" },
    });
    fireEvent.input(screen.getByTestId("phone-input"), {
      target: { value: "+90 555 123 4567" },
    });
    fireEvent.input(screen.getByTestId("email-input"), {
      target: { value: "newuser@test.com" },
    });
    fireEvent.input(screen.getByTestId("password-input"), {
      target: { value: "Password123!" },
    });
    fireEvent.input(screen.getByTestId("confirm-password-input"), {
      target: { value: "Password123!" },
    });
    fireEvent.click(screen.getByTestId("submit-button"));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalled();
      expect(updateProfile).toHaveBeenCalledWith(
        { email: "newuser@test.com", uid: "new123" },
        { displayName: "Jane Doe" },
      );
      expect(setDoc).toHaveBeenCalledWith(
        undefined,
        expect.objectContaining({
          uid: "new123",
          email: "newuser@test.com",
          firstName: "Jane",
          lastName: "Doe",
          fullName: "Jane Doe",
          phone: "+90 555 123 4567",
        }),
      );
      expect(mockPush).toHaveBeenCalledWith("/");
    });
  });

  test("shows error when password is too short", async () => {
    render(<SignUp />);

    fireEvent.input(screen.getByTestId("first-name-input"), {
      target: { value: "Jane" },
    });
    fireEvent.input(screen.getByTestId("last-name-input"), {
      target: { value: "Doe" },
    });
    fireEvent.input(screen.getByTestId("email-input"), {
      target: { value: "valid@test.com" },
    });
    fireEvent.input(screen.getByTestId("password-input"), {
      target: { value: "123" },
    });
    fireEvent.input(screen.getByTestId("confirm-password-input"), {
      target: { value: "123" },
    });
    fireEvent.click(screen.getByTestId("submit-button"));

    await waitFor(() => {
      expect(
        screen.getByText("Password must be at least 8 characters long"),
      ).toBeInTheDocument();
    });

    expect(createUserWithEmailAndPassword).not.toHaveBeenCalled();
  });

  test("shows error when passwords do not match", async () => {
    render(<SignUp />);

    fireEvent.input(screen.getByTestId("first-name-input"), {
      target: { value: "Jane" },
    });
    fireEvent.input(screen.getByTestId("last-name-input"), {
      target: { value: "Doe" },
    });
    fireEvent.input(screen.getByTestId("email-input"), {
      target: { value: "valid@test.com" },
    });
    fireEvent.input(screen.getByTestId("password-input"), {
      target: { value: "Password123!" },
    });
    fireEvent.input(screen.getByTestId("confirm-password-input"), {
      target: { value: "Different123!" },
    });
    fireEvent.click(screen.getByTestId("submit-button"));

    await waitFor(() => {
      expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
    });

    expect(createUserWithEmailAndPassword).not.toHaveBeenCalled();
  });

  test("shows error when first and last name are missing", async () => {
    render(<SignUp />);

    fireEvent.input(screen.getByTestId("email-input"), {
      target: { value: "valid@test.com" },
    });
    fireEvent.input(screen.getByTestId("password-input"), {
      target: { value: "Password123!" },
    });
    fireEvent.input(screen.getByTestId("confirm-password-input"), {
      target: { value: "Password123!" },
    });
    fireEvent.click(screen.getByTestId("submit-button"));

    await waitFor(() => {
      expect(screen.getByText("First name is required!")).toBeInTheDocument();
      expect(screen.getByText("Last name is required!")).toBeInTheDocument();
    });

    expect(createUserWithEmailAndPassword).not.toHaveBeenCalled();
  });

  test("handles unexpected errors (non-firebase errors)", async () => {
    (createUserWithEmailAndPassword as jest.Mock).mockRejectedValue(
      new Error("Network Error"),
    );

    render(<SignUp />);

    fireEvent.input(screen.getByTestId("first-name-input"), {
      target: { value: "Jane" },
    });
    fireEvent.input(screen.getByTestId("last-name-input"), {
      target: { value: "Doe" },
    });
    fireEvent.input(screen.getByTestId("email-input"), {
      target: { value: "test@test.com" },
    });
    fireEvent.input(screen.getByTestId("password-input"), {
      target: { value: "password123" },
    });
    fireEvent.input(screen.getByTestId("confirm-password-input"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByTestId("submit-button"));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Error: undefined");
    });
  });
});
