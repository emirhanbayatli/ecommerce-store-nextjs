"use client";
import { auth } from "@/utils/firebase";
import { getErrorMessageFromCode } from "@/utils/uiUtils";
import { FirebaseError } from "firebase/app";
import { sendPasswordResetEmail } from "firebase/auth";
import { Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

export default function ResetPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError(null);
    setMessage(null);

    if (!email) {
      toast.error("Email address is required.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      toast.success(
        "Password reset link has been sent. Please check your inbox (and spam folder).",
      );
      setEmail("");
    } catch (err) {
      if (err instanceof FirebaseError) {
        toast.error(getErrorMessageFromCode(err.code));
      } else {
        toast.error("An unexpected error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[85vh] items-center justify-center bg-gray-50 dark:bg-zinc-950 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <Mail className="h-7 w-7" strokeWidth={1.75} />
          </div>
          <h1 className="mt-4 text-3xl font-extrabold text-gray-900 dark:text-zinc-50">
            Forgot Your Password?
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
            We will send a password reset link to your email address.
          </p>
        </div>

        <form
          noValidate
          onSubmit={handleSubmit}
          className="space-y-5 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 p-6 sm:p-8 rounded-2xl shadow-sm"
        >
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700 dark:text-zinc-300"
            >
              Email Address
            </label>
            <div className="relative mt-1">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                <Mail className="h-4 w-4 text-gray-400" strokeWidth={2} />
              </span>
              <input
                id="email"
                data-testid="email-input"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@mail.com"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "reset-email-error" : undefined}
                className={`w-full rounded-xl border bg-gray-50 dark:bg-zinc-950 text-gray-900 dark:text-zinc-100 p-2.5 pl-9 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  error
                    ? "border-red-500 ring-red-500"
                    : "border-gray-300 dark:border-zinc-700"
                }`}
              />
            </div>
          </div>

          {(error || message) && (
            <div className="text-center">
              {error && (
                <p
                  id="reset-email-error"
                  role="alert"
                  data-testid="error-message"
                  className="text-sm text-red-600 dark:text-red-400"
                >
                  {error}
                </p>
              )}
              {message && (
                <p
                  data-testid="success-message"
                  className="text-sm text-emerald-600 dark:text-emerald-400"
                >
                  {message}
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center items-center py-3 px-4 rounded-xl shadow-sm text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {loading ? <span>Sending...</span> : "Send Reset Link"}
          </button>

          <p className="text-sm text-gray-500 dark:text-zinc-400 text-center">
            Remember your password?{" "}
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
