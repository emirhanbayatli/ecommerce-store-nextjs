"use client";
import { signInWithEmailAndPassword, User } from "firebase/auth";
import { auth, db } from "@/utils/firebase";
import { useForm } from "react-hook-form";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  syncServerSessionCookie,
  useAuthDispatchContext,
} from "@/app/AuthContextProvider";
import { logger } from "@/utils/logger";
import { doc, getDoc } from "firebase/firestore";
import { FirebaseError } from "firebase/app";
import { getErrorMessageFromCode } from "@/utils/uiUtils";
import { LockKeyhole, Mail, Lock, EyeOff, Eye } from "lucide-react";
import { toast } from "sonner";

interface Auth {
  email: string;
  password: string;
}

export default function SignIn() {
  const [showPassword, setShowPassword] = useState(false);

  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<Auth>({ mode: "all" });

  const setUser = useAuthDispatchContext();

  async function getUsersFirebase(user: User) {
    try {
      const docRef = doc(db, "users", user?.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap && typeof docSnap.exists === "function" && docSnap.exists()) {
        return docSnap.data();
      }
      return undefined;
    } catch (error) {
      logger.warn("signIn", "Failed to read user profile document", error);
      return undefined;
    }
  }

  async function signInAction(data: Auth) {
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        data.email,
        data.password,
      );
      const user = userCredential.user;
      if (typeof user.getIdToken === "function") {
        const idToken = await user.getIdToken();
        await syncServerSessionCookie(idToken);
      }

      const userData = await getUsersFirebase(user);
      const firstName =
        typeof userData?.firstName === "string" ? userData.firstName : null;
      const lastName =
        typeof userData?.lastName === "string" ? userData.lastName : null;
      const combined = [firstName, lastName].filter(Boolean).join(" ");
      const fullName =
        typeof userData?.fullName === "string" && userData.fullName.trim()
          ? userData.fullName.trim()
          : combined || user.displayName || null;
      const phone =
        typeof userData?.phone === "string" ? userData.phone : null;

      setUser({
        email: user.email,
        id: user.uid,
        firstName,
        lastName,
        fullName,
        phone,
      });

      toast.success("User login was successful.");

      const rawRedirect =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("redirect")
          : null;
      const safeRedirect =
        rawRedirect &&
        rawRedirect.startsWith("/") &&
        !rawRedirect.startsWith("//")
          ? rawRedirect
          : null;

      if (safeRedirect) {
        router.push(safeRedirect);
      } else if (
        userData?.role === "admin" ||
        userData?.role === "superAdmin"
      ) {
        router.push("/admin");
      } else {
        router.push("/user");
      }

      reset();
    } catch (error: unknown) {
      if (error instanceof FirebaseError) {
        logger.warn("signIn", `Firebase sign-in error: ${error.code}`);
        toast.error(getErrorMessageFromCode(error.code));
        setUser(null);
      } else {
        logger.error("signIn", "Unexpected sign-in error", error);
        toast.error("Unexpected error occurred.");
      }
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-zinc-950 px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <LockKeyhole className="h-7 w-7" strokeWidth={1.75} />
          </div>
          <h2 className="mt-4 text-center text-3xl font-extrabold text-gray-900 dark:text-zinc-50">
            Welcome Back!
          </h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
            Sign in to access your account, orders, and wishlist.
          </p>
        </div>

        <form
          onSubmit={handleSubmit(signInAction)}
          className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 p-6 sm:p-8 rounded-2xl shadow-sm space-y-5"
        >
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
                aria-describedby={errors.email ? "signin-email-error" : undefined}
                className={`w-full rounded-xl border bg-gray-50 dark:bg-zinc-950 p-2.5 pl-9 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  errors.email
                    ? "border-red-500"
                    : "border-gray-300 dark:border-zinc-700"
                }`}
              />
            </div>
            {errors.email?.message && (
              <p
                id="signin-email-error"
                role="alert"
                className="mt-1 text-xs text-red-600 dark:text-red-400"
              >
                {errors.email.message}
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
                autoComplete="current-password"
                placeholder="••••••••"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? "signin-password-error" : undefined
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
            {errors.password?.message && (
              <p
                id="signin-password-error"
                role="alert"
                className="mt-1 text-xs text-red-600 dark:text-red-400"
              >
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="text-sm text-right">
            <Link
              href="/user/reset-password"
              className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Forgot your password?
            </Link>
          </div>

          <button
            data-testid="submit-button"
            disabled={isSubmitting}
            type="submit"
            className="w-full rounded-xl p-3 text-sm font-semibold text-white transition duration-150 ease-in-out disabled:cursor-not-allowed disabled:bg-gray-400 bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 cursor-pointer"
          >
            {isSubmitting ? "Signing In..." : "Sign In"}
          </button>

          <p className="text-center text-sm text-gray-600 dark:text-zinc-400">
            Don&#39;t have an account?{" "}
            <Link
              href="/user/signUp"
              className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Sign Up
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
