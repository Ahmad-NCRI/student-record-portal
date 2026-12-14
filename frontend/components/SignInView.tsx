"use client";

import React, { useState } from "react";
import { ApiRequestError, loginUser } from "@/lib/api";
import type { AuthUser } from "@/lib/types";
import { ForgotPasswordModal } from "./ForgotPasswordModal";
import { PortalLogo } from "./PortalLogo";

interface SignInViewProps {
  onSuccess: (token: string, user: AuthUser, keepSignedIn: boolean) => void;
}

export function SignInView({ onSuccess }: SignInViewProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail) || !password) {
      setErrorMessage("Please enter a valid email address and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await loginUser({
        email: trimmedEmail,
        password,
        keepSignedIn,
      });
      onSuccess(res.token, res.user, keepSignedIn);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiRequestError
          ? err.message
          : "Unable to sign in right now. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f3f4f8] px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="rounded-2xl bg-[#0c0524] px-5 py-3.5 shadow-lg ring-1 ring-purple-500/20">
            <PortalLogo variant="dark" subtitle="" />
          </div>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-slate-900">
            Student Record Portal
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in to manage student records and academic profiles.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
          {successMessage && (
            <div
              role="status"
              aria-live="polite"
              className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900"
            >
              {successMessage}
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                disabled={isSubmitting}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-2 focus:outline-violet-600"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  disabled={isSubmitting}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-2 focus:outline-violet-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded p-1 text-slate-400 hover:text-slate-700"
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 text-slate-600">
                <input
                  type="checkbox"
                  checked={keepSignedIn}
                  onChange={(e) => setKeepSignedIn(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-violet-600"
                />
                <span>Keep me signed in</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setForgotOpen(true);
                }}
                className="cursor-pointer font-medium text-violet-700 hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && (
                <span
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                  aria-hidden="true"
                />
              )}
              <span>{isSubmitting ? "Signing in..." : "Sign In"}</span>
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-slate-500">
          Authorized academic staff only.
        </p>
      </div>

      <ForgotPasswordModal
        key={String(forgotOpen)}
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        onPasswordChanged={(msg) => {
          setForgotOpen(false);
          setPassword("");
          setSuccessMessage(msg);
          setErrorMessage(null);
        }}
      />
    </div>
  );
}
