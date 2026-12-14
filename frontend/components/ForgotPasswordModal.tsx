"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ApiRequestError,
  requestForgotPasswordCode,
  resetUserPassword,
  verifyForgotPasswordCode,
} from "@/lib/api";

interface ForgotPasswordModalProps {
  open: boolean;
  onClose: () => void;
  onPasswordChanged: (message: string) => void;
}

type ResetStep = "confirm" | "verify" | "reset";

export function ForgotPasswordModal({
  open,
  onClose,
  onPasswordChanged,
}: ForgotPasswordModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  const [step, setStep] = useState<ResetStep>("confirm");
  const [digits, setDigits] = useState<string[]>(["", "", "", ""]);
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.returnValue = "";
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleCancel = (e: React.SyntheticEvent<HTMLDialogElement>) => {
    e.preventDefault();
    if (!isBusy) onClose();
  };

  const handleSendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isBusy) return;

    setIsBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const res = await requestForgotPasswordCode();
      setDigits(["", "", "", ""]);
      setStep("verify");
      setInfoMsg(res.message);
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiRequestError
          ? err.message
          : "Unable to send verification code right now."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 4).split("");
      setDigits((prev) => {
        const next = [...prev];
        for (let i = 0; i < 4; i += 1) {
          next[i] = chars[i] || "";
        }
        return next;
      });
      const targetIdx = Math.min(chars.length, 3);
      otpRefs.current[targetIdx]?.focus();
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });
    if (index < 3) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleDigitKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;

    const code = digits.join("");
    if (!/^\d{4}$/.test(code)) {
      setErrorMsg("Please enter all 4 digits of the verification code.");
      return;
    }

    setIsBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const res = await verifyForgotPasswordCode({ code });
      setResetToken(res.resetToken);
      setStep("reset");
      setInfoMsg("Code verified! Choose a new password below.");
    } catch (err) {
      setErrorMsg(
        err instanceof ApiRequestError
          ? err.message
          : "Unable to verify code. Please try again."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;

    if (newPassword.length < 6) {
      setErrorMsg("New password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setIsBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const res = await resetUserPassword({ resetToken, newPassword });
      onPasswordChanged(res.message);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiRequestError
          ? err.message
          : "Unable to update password right now."
      );
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="forgot-password-title"
      onCancel={handleCancel}
      className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
    >
      <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
        <div>
          <h1
            id="forgot-password-title"
            className="text-lg font-semibold text-slate-900"
          >
            {step === "confirm"
              ? "Reset administrator password"
              : step === "verify"
                ? "Enter 4-digit code"
                : "Create new password"}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {step === "confirm"
              ? "For security, the 4-digit code is always sent strictly to the configured recovery email."
              : step === "verify"
                ? "Check the recovery Gmail inbox and enter the 4-digit code."
                : "Set a new password for your portal account."}
          </p>
        </div>

        <button
          type="button"
          disabled={isBusy}
          onClick={onClose}
          aria-label="Close password reset dialog"
          className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      </div>

      <div className="p-6">
        {infoMsg && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900"
          >
            {infoMsg}
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
          >
            {errorMsg}
          </div>
        )}

        {step === "confirm" && (
          <form onSubmit={handleSendCode} className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              A 4-digit verification code will be sent exclusively to the
              registered administrator recovery mailbox. Other email addresses
              cannot be used to intercept resets.
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={onClose}
                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                autoFocus
                disabled={isBusy}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isBusy && (
                  <span
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                    aria-hidden="true"
                  />
                )}
                <span>{isBusy ? "Sending..." : "Send 4-digit code"}</span>
              </button>
            </div>
          </form>
        )}

        {step === "verify" && (
          <form onSubmit={handleVerifyCode} className="space-y-5">
            <div>
              <span className="mb-2 block text-center text-xs font-medium text-slate-600">
                4-Digit Verification Code
              </span>
              <div className="flex items-center justify-center gap-3">
                {digits.map((d, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    aria-label={`Digit ${idx + 1}`}
                    disabled={isBusy}
                    value={d}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                    className="h-14 w-12 rounded-xl border border-slate-300 bg-white text-center font-mono text-2xl font-bold text-slate-900 focus:border-violet-600 focus:outline-2 focus:outline-violet-600"
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end text-xs">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleSendCode()}
                className="cursor-pointer font-medium text-violet-700 hover:underline"
              >
                Resend code
              </button>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={isBusy}
                onClick={onClose}
                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isBusy}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-violet-600 px-5 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isBusy && (
                  <span
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                    aria-hidden="true"
                  />
                )}
                <span>{isBusy ? "Verifying..." : "Verify"}</span>
              </button>
            </div>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label
                htmlFor="new-password"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                New password
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showNewPassword ? "text" : "password"}
                  autoFocus
                  required
                  minLength={6}
                  disabled={isBusy}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-2 focus:outline-violet-600"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((v) => !v)}
                  aria-pressed={showNewPassword}
                  aria-label={
                    showNewPassword ? "Hide password" : "Show password"
                  }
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

            <div>
              <label
                htmlFor="confirm-password"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type={showNewPassword ? "text" : "password"}
                required
                minLength={6}
                disabled={isBusy}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-2 focus:outline-violet-600"
              />
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={isBusy}
                onClick={onClose}
                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isBusy}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-violet-600 px-5 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isBusy && (
                  <span
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                    aria-hidden="true"
                  />
                )}
                <span>{isBusy ? "Saving..." : "Change password"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
