"use client";
import {
  createUserWithEmailAndPassword,
  updateProfile,
  User,
} from "firebase/auth";
import { auth, collections, db, UserRoles } from "@/utils/firebase";
import { useForm, useWatch } from "react-hook-form";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  syncServerSessionCookie,
  useAuthDispatchContext,
} from "@/app/AuthContextProvider";
import { setDoc, doc } from "firebase/firestore";
import { getErrorMessageFromCode } from "@/utils/uiUtils";
import { logger } from "@/utils/logger";
import {
  Eye,
  EyeOff,
  Lock,
  LockKeyhole,
  Mail,
  Phone,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";

interface SignUpFormValues {
  firstName: string;
  lastName: string;
  phone?: string;
  email: string;
  password: string;
  confirmPassword: string;
}

function getPasswordStrength(password: string): {
  score: number;
  label: string;
  color: string;
} {
  if (!password) {
    return { score: 0, label: "", color: "bg-gray-200 dark:bg-zinc-700" };
  }
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) {
    return { score, label: "Weak", color: "bg-rose-500" };
  }
  if (score === 2) {
    return { score, label: "Fair", color: "bg-amber-500" };
  }
  if (score === 3) {
    return { score, label: "Good", color: "bg-sky-500" };
  }
  return { score, label: "Strong", color: "bg-emerald-500" };
}

export default function SignUp() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const router = useRouter();

  const {
    register,
    handleSubmit,
    control,
    getValues,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<SignUpFormValues>({ mode: "all" });

  const passwordValue = useWatch({ control, name: "password", defaultValue: "" });
  const strength = getPasswordStrength(passwordValue);

  const setUser = useAuthDispatchContext();
  const defaultUserRole = UserRoles.USER;

  async function userSaveToFirebase(
    user: User,
    profile: {
      firstName: string;
      lastName: string;
      fullName: string;
      phone: string;
    },
  ) {
    await setDoc(doc(db, collections.users, user.uid), {
      uid: user.uid,
      email: user.email,
      firstName: profile.firstName,
      lastName: profile.lastName,
      fullName: profile.fullName,
      phone: profile.phone,
      role: defaultUserRole,
      createdAt: new Date().toISOString(),
    });
  }

  async function signUpAction(data: SignUpFormValues) {
    const firstName = data.firstName.trim();
    const lastName = data.lastName.trim();
    const fullName = `${firstName} ${lastName}`.trim();
    const phone = (data.phone ?? "").trim();

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        data.email,
        data.password,
      );
      const user = userCredential.user;

      if (typeof updateProfile === "function") {
        try {
          await updateProfile(user, { displayName: fullName });
        } catch (profileError) {
          logger.warn(
            "signUp",
            "Failed to set Firebase Auth displayName",
            profileError,
          );
        }
      }

      if (typeof user.getIdToken === "function") {
        const idToken = await user.getIdToken();
        await syncServerSessionCookie(idToken);
      }

      await userSaveToFirebase(user, { firstName, lastName, fullName, phone });
      setUser(
        user.email
          ? {
              email: user.email,
              id: user.uid,
              firstName,
              lastName,
              fullName,
              phone,
            }
          : null,
      );
      toast.success("User registration and login were successful.");
      reset();
      router?.push?.("/");
    } catch (error: unknown) {
      const err = error as { code?: string; message?: string };
      logger.error("signUp", `Registration failed: ${err.code ?? "unknown"}`, error);
      setUser(null);
      toast.error(getErrorMessageFromCode(err.code as string));
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-zinc-950 px-4 py-12">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <LockKeyhole className="h-7 w-7" strokeWidth={1.75} />
          </div>
          <h2 className="mt-4 text-center text-3xl font-extrabold text-gray-900 dark:text-zinc-50">
            Welcome!
          </h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
            Create your account to track orders, save favorites, and check out faster.
          </p>
        </div>

        <form
          onSubmit={handleSubmit(signUpAction)}
          className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 p-6 sm:p-8 rounded-2xl shadow-sm space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="firstName"
                className="block text-sm font-medium text-gray-700 dark:text-zinc-300"
              >
                First Name
              </label>
              <div className="relative mt-1">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                  <UserIcon className="h-4 w-4 text-gray-400" strokeWidth={2} />
                </span>
                <input
                  id="firstName"
                  {...register("firstName", {
                    required: "First name is required!",
                    minLength: {
                      value: 2,
                      message: "First name must be at least 2 characters",
                    },
                    maxLength: {
                      value: 50,
                      message: "First name must not exceed 50 characters",
                    },
                  })}
                  data-testid="first-name-input"
                  type="text"
                  autoComplete="given-name"
                  placeholder="John"
                  aria-invalid={Boolean(errors.firstName)}
                  aria-describedby={
                    errors.firstName ? "signup-firstname-error" : undefined
                  }
                  className={`w-full rounded-xl border bg-gray-50 dark:bg-zinc-950 p-2.5 pl-9 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    errors.firstName
                      ? "border-red-500"
                      : "border-gray-300 dark:border-zinc-700"
                  }`}
                />
              </div>
              {errors.firstName?.message && (
                <p
                  id="signup-firstname-error"
                  role="alert"
                  className="mt-1 text-xs text-red-600 dark:text-red-400"
                >
                  {errors.firstName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="lastName"
                className="block text-sm font-medium text-gray-700 dark:text-zinc-300"
              >
                Last Name
              </label>
              <div className="relative mt-1">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                  <UserIcon className="h-4 w-4 text-gray-400" strokeWidth={2} />
                </span>
                <input
                  id="lastName"
                  {...register("lastName", {
                    required: "Last name is required!",
                    minLength: {
                      value: 2,
                      message: "Last name must be at least 2 characters",
                    },
                    maxLength: {
                      value: 50,
                      message: "Last name must not exceed 50 characters",
                    },
                  })}
                  data-testid="last-name-input"
                  type="text"
                  autoComplete="family-name"
                  placeholder="Doe"
                  aria-invalid={Boolean(errors.lastName)}
                  aria-describedby={
                    errors.lastName ? "signup-lastname-error" : undefined
                  }
                  className={`w-full rounded-xl border bg-gray-50 dark:bg-zinc-950 p-2.5 pl-9 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    errors.lastName
                      ? "border-red-500"
                      : "border-gray-300 dark:border-zinc-700"
                  }`}
                />
              </div>
              {errors.lastName?.message && (
                <p
                  id="signup-lastname-error"
                  role="alert"
                  className="mt-1 text-xs text-red-600 dark:text-red-400"
                >
                  {errors.lastName.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700 dark:text-zinc-300"
            >
              Email
            </label>
            <div className="relative mt-1">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                <Mail className="h-4 w-4 text-gray-400" strokeWidth={2} />
              </span>
              <input
                id="email"
                {...register("email", {
                  required: "Email is required!",
                  minLength: {
                    value: 5,
                    message: "Email must be at least 5 characters long",
                  },
                  maxLength: {
                    value: 150,
                    message: "Email must not exceed 150 characters",
                  },
                  pattern: {
                    value: /^\S+@\S+$/i,
                    message: "Unexpected email format",
                  },
                })}
                data-testid="email-input"
                type="email"
                autoComplete="email"
                placeholder="example@mail.com"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "signup-email-error" : undefined}
                className={`w-full rounded-xl border bg-gray-50 dark:bg-zinc-950 p-2.5 pl-9 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  errors.email
                    ? "border-red-500"
                    : "border-gray-300 dark:border-zinc-700"
                }`}
              />
            </div>
            {errors.email?.message && (
              <p
                id="signup-email-error"
                role="alert"
                className="mt-1 text-xs text-red-600 dark:text-red-400"
              >
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="phone"
              className="block text-sm font-medium text-gray-700 dark:text-zinc-300"
            >
              Phone Number{" "}
              <span className="text-gray-400 dark:text-zinc-500 font-normal">
                (Optional)
              </span>
            </label>
            <div className="relative mt-1">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                <Phone className="h-4 w-4 text-gray-400" strokeWidth={2} />
              </span>
              <input
                id="phone"
                {...register("phone", {
                  validate: (value) => {
                    const trimmed = (value ?? "").trim();
                    if (!trimmed) return true;
                    return (
                      /^[+\d\s()-]{7,25}$/.test(trimmed) ||
                      "Please enter a valid phone number"
                    );
                  },
                })}
                data-testid="phone-input"
                type="tel"
                autoComplete="tel"
                placeholder="+90 555 123 4567"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "signup-phone-error" : undefined}
                className={`w-full rounded-xl border bg-gray-50 dark:bg-zinc-950 p-2.5 pl-9 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  errors.phone
                    ? "border-red-500"
                    : "border-gray-300 dark:border-zinc-700"
                }`}
              />
            </div>
            {errors.phone?.message && (
              <p
                id="signup-phone-error"
                role="alert"
                className="mt-1 text-xs text-red-600 dark:text-red-400"
              >
                {errors.phone.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-gray-700 dark:text-zinc-300"
            >
              Password
            </label>
            <div className="relative mt-1">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                <Lock className="h-4 w-4 text-gray-400" strokeWidth={2} />
              </span>
              <input
                id="password"
                {...register("password", {
                  required: "Password is required!",
                  minLength: {
                    value: 8,
                    message: "Password must be at least 8 characters long",
                  },
                  maxLength: {
                    value: 60,
                    message: "Password must not exceed 60 characters",
                  },
                })}
                data-testid="password-input"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="••••••••"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? "signup-password-error" : undefined
                }
                className={`w-full rounded-xl border bg-gray-50 dark:bg-zinc-950 p-2.5 pl-9 pr-10 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  errors.password
                    ? "border-red-500"
                    : "border-gray-300 dark:border-zinc-700"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4 text-gray-500" strokeWidth={2} />
                ) : (
                  <Eye className="h-4 w-4 text-gray-500" strokeWidth={2} />
                )}
              </button>
            </div>
            {passwordValue && (
              <div className="mt-2 space-y-1">
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((level) => (
                    <div
                      key={level}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        level <= strength.score
                          ? strength.color
                          : "bg-gray-200 dark:bg-zinc-700"
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs text-gray-500 dark:text-zinc-400">
                  Password strength:{" "}
                  <span className="font-semibold text-gray-700 dark:text-zinc-200">
                    {strength.label}
                  </span>
                </p>
              </div>
            )}
            {errors.password?.message && (
              <p
                id="signup-password-error"
                role="alert"
                className="mt-1 text-xs text-red-600 dark:text-red-400"
              >
                {errors.password.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-sm font-medium text-gray-700 dark:text-zinc-300"
            >
              Confirm Password
            </label>
            <div className="relative mt-1">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                <Lock className="h-4 w-4 text-gray-400" strokeWidth={2} />
              </span>
              <input
                id="confirmPassword"
                {...register("confirmPassword", {
                  required: "Please confirm your password!",
                  validate: (value) =>
                    value === getValues("password") || "Passwords do not match",
                })}
                data-testid="confirm-password-input"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="••••••••"
                aria-invalid={Boolean(errors.confirmPassword)}
                aria-describedby={
                  errors.confirmPassword
                    ? "signup-confirm-password-error"
                    : undefined
                }
                className={`w-full rounded-xl border bg-gray-50 dark:bg-zinc-950 p-2.5 pl-9 pr-10 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  errors.confirmPassword
                    ? "border-red-500"
                    : "border-gray-300 dark:border-zinc-700"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 cursor-pointer"
                aria-label="Toggle confirm password visibility"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4 text-gray-500" strokeWidth={2} />
                ) : (
                  <Eye className="h-4 w-4 text-gray-500" strokeWidth={2} />
                )}
              </button>
            </div>
            {errors.confirmPassword?.message && (
              <p
                id="signup-confirm-password-error"
                role="alert"
                className="mt-1 text-xs text-red-600 dark:text-red-400"
              >
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <button
            data-testid="submit-button"
            disabled={isSubmitting}
            type="submit"
            className="w-full rounded-xl p-3 text-sm font-semibold text-white transition duration-150 ease-in-out disabled:cursor-not-allowed disabled:bg-gray-400 bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 cursor-pointer"
          >
            {isSubmitting ? "Creating Account..." : "Sign Up"}
          </button>

          <p className="text-center text-sm text-gray-600 dark:text-zinc-400">
            Already have an account?{" "}
            <Link
              href="/user/signIn"
              className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Sign In
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
