"use client";

import React, { useEffect, useRef } from "react";
import type { Student } from "@/lib/types";

interface DeleteConfirmModalProps {
  student: Student | null;
  isDeleting: boolean;
  errorMessage: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmModal({
  student,
  isDeleting,
  errorMessage,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (student && !dialog.open) {
      dialog.returnValue = "";
      dialog.showModal();
    } else if (!student && dialog.open) {
      dialog.close();
    }
  }, [student]);

  const handleCancelEvent = (e: React.SyntheticEvent<HTMLDialogElement>) => {
    if (isDeleting) {
      e.preventDefault();
      return;
    }
    e.preventDefault();
    onCancel();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-dialog-title"
      onCancel={handleCancelEvent}
      className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
    >
      {student && (
        <div className="p-6">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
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
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <path d="M12 9v4" />
                <path d="M12 17h.01" />
              </svg>
            </div>
            <div>
              <h1
                id="delete-dialog-title"
                className="text-base font-semibold text-slate-900"
              >
                Delete student #{student.studentId}?
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                This permanently removes{" "}
                <span className="font-medium text-slate-900">
                  {student.name}
                </span>{" "}
                from the directory. This action cannot be undone.
              </p>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
            >
              {errorMessage}
            </div>
          )}

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              autoFocus
              disabled={isDeleting}
              onClick={onCancel}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={onConfirm}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {isDeleting && (
                <span
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                  aria-hidden="true"
                />
              )}
              <span>{isDeleting ? "Deleting..." : "Delete student"}</span>
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
