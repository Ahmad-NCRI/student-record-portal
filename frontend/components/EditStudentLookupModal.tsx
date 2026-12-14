"use client";

import React, { useEffect, useRef, useState } from "react";
import { ApiRequestError, fetchStudentById } from "@/lib/api";
import type { Student } from "@/lib/types";

interface EditStudentLookupModalProps {
  open: boolean;
  onClose: () => void;
  onStudentFound: (student: Student) => void;
}

export function EditStudentLookupModal({
  open,
  onClose,
  onStudentFound,
}: EditStudentLookupModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [studentIdInput, setStudentIdInput] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
    if (!isSearching) onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSearching) return;

    const trimmed = studentIdInput.trim();
    if (!/^\d+$/.test(trimmed) || Number(trimmed) <= 0) {
      setErrorMsg("Enter a valid positive Student ID.");
      return;
    }

    setIsSearching(true);
    setErrorMsg(null);
    try {
      const res = await fetchStudentById(Number(trimmed));
      onStudentFound(res.student);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiRequestError
          ? err.message
          : "Unable to find that student right now."
      );
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="edit-lookup-title"
      onCancel={handleCancel}
      className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
    >
      <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
        <div>
          <h1
            id="edit-lookup-title"
            className="text-lg font-semibold text-slate-900"
          >
            Edit student
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Enter a Student ID to load their profile for editing.
          </p>
        </div>

        <button
          type="button"
          disabled={isSearching}
          onClick={onClose}
          aria-label="Close edit lookup dialog"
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

      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
          >
            {errorMsg}
          </div>
        )}

        <div>
          <label
            htmlFor="edit-lookup-id"
            className="mb-1.5 block text-xs font-medium text-slate-700"
          >
            Student ID <span aria-hidden="true">*</span>
          </label>
          <input
            id="edit-lookup-id"
            type="text"
            inputMode="numeric"
            autoFocus
            required
            disabled={isSearching}
            value={studentIdInput}
            onChange={(e) => setStudentIdInput(e.target.value)}
            placeholder="e.g. 1001"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-violet-600 focus:outline-2 focus:outline-violet-600"
          />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={isSearching}
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSearching}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-violet-600 px-5 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSearching && (
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                aria-hidden="true"
              />
            )}
            <span>{isSearching ? "Loading..." : "Load student"}</span>
          </button>
        </div>
      </form>
    </dialog>
  );
}
