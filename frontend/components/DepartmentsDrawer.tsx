"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ApiRequestError,
  createDepartment,
  deleteDepartment,
} from "@/lib/api";
import { getDepartmentBadgeClasses } from "@/lib/departments";
import type { Department } from "@/lib/types";

interface DepartmentsDrawerProps {
  open: boolean;
  departments: Department[];
  onClose: () => void;
  onDepartmentsChanged: () => Promise<void>;
}

export function DepartmentsDrawer({
  open,
  departments,
  onClose,
  onDepartmentsChanged,
}: DepartmentsDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [deletingCode, setDeletingCode] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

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

  const handleCloseDrawer = () => {
    setStatusMessage(null);
    onClose();
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (isAdding || deletingCode) return;
    if (sheetRef.current && !sheetRef.current.contains(e.target as Node)) {
      handleCloseDrawer();
    }
  };

  const handleCancelEvent = (e: React.SyntheticEvent<HTMLDialogElement>) => {
    e.preventDefault();
    if (!isAdding && !deletingCode) {
      handleCloseDrawer();
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAdding) return;

    const cleanCode = code.trim().toUpperCase();
    const cleanName = name.trim();

    if (!/^[A-Z0-9]{2,10}$/.test(cleanCode)) {
      setStatusMessage({
        type: "error",
        text: "Code must be 2–10 letters or numbers (e.g., AI, DS, BBA).",
      });
      return;
    }

    if (!cleanName) {
      setStatusMessage({
        type: "error",
        text: "Department name is required.",
      });
      return;
    }

    setIsAdding(true);
    setStatusMessage(null);
    try {
      const res = await createDepartment({
        code: cleanCode,
        name: cleanName,
      });
      setCode("");
      setName("");
      setStatusMessage({
        type: "success",
        text: `Added ${res.department.code} — ${res.department.name}.`,
      });
      await onDepartmentsChanged();
    } catch (err) {
      setStatusMessage({
        type: "error",
        text:
          err instanceof ApiRequestError
            ? err.message
            : "Unable to add department right now.",
      });
    } finally {
      setIsAdding(false);
    }
  };

  const handleDelete = async (dept: Department) => {
    if (deletingCode || isAdding) return;

    setDeletingCode(dept.code);
    setStatusMessage(null);
    try {
      await deleteDepartment(dept.code);
      setStatusMessage({
        type: "success",
        text: `Removed department ${dept.code}.`,
      });
      await onDepartmentsChanged();
    } catch (err) {
      setStatusMessage({
        type: "error",
        text:
          err instanceof ApiRequestError
            ? err.message
            : "Unable to delete department right now.",
      });
    } finally {
      setDeletingCode(null);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      id="departments-drawer"
      aria-labelledby="departments-drawer-title"
      onClick={handleBackdropClick}
      onCancel={handleCancelEvent}
      className="drawer-dialog border-0 bg-transparent p-0 text-slate-900"
    >
      <div
        ref={sheetRef}
        className="flex h-full flex-col border-l border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <h1
              id="departments-drawer-title"
              className="text-lg font-semibold text-slate-900"
            >
              Manage Departments
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Add or remove academic programs in the directory.
            </p>
          </div>
          <button
            type="button"
            autoFocus
            disabled={isAdding || Boolean(deletingCode)}
            onClick={handleCloseDrawer}
            aria-label="Close departments sidebar"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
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

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {statusMessage && (
            <div
              role={statusMessage.type === "error" ? "alert" : "status"}
              aria-live="polite"
              className={`rounded-xl border px-3.5 py-2.5 text-sm ${
                statusMessage.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-red-200 bg-red-50 text-red-900"
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          <form
            onSubmit={handleAddSubmit}
            className="space-y-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
          >
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Add New Department
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label
                  htmlFor="dept-code"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Code
                </label>
                <input
                  id="dept-code"
                  type="text"
                  maxLength={10}
                  disabled={isAdding}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="AI"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm uppercase text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-2 focus:outline-violet-600"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="dept-name"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Program Name
                </label>
                <input
                  id="dept-name"
                  type="text"
                  maxLength={80}
                  disabled={isAdding}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Artificial Intelligence"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-2 focus:outline-violet-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isAdding}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isAdding && (
                <span
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                  aria-hidden="true"
                />
              )}
              <span>{isAdding ? "Adding..." : "Add department"}</span>
            </button>
          </form>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Active Departments ({departments.length})
              </h2>
            </div>

            {departments.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
                No departments found. Add one above.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                {departments.map((dept) => {
                  const isBusy = deletingCode === dept.code;
                  const hasStudents = dept.studentCount > 0;
                  return (
                    <li
                      key={dept.code}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getDepartmentBadgeClasses(
                              dept.code
                            )}`}
                          >
                            {dept.code}
                          </span>
                          <span className="truncate text-sm font-medium text-slate-900">
                            {dept.name}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {dept.studentCount.toLocaleString()} enrolled{" "}
                          {dept.studentCount === 1 ? "student" : "students"}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={Boolean(deletingCode) || isAdding}
                        onClick={() => void handleDelete(dept)}
                        aria-label={`Delete ${dept.code}`}
                        title={
                          hasStudents
                            ? `Cannot delete while ${dept.studentCount} student(s) are enrolled`
                            : `Delete ${dept.code}`
                        }
                        className={`shrink-0 rounded-lg p-2 transition ${
                          hasStudents
                            ? "cursor-not-allowed text-slate-300 hover:bg-slate-50 hover:text-slate-500"
                            : "cursor-pointer text-slate-500 hover:bg-red-50 hover:text-red-600"
                        } disabled:opacity-60`}
                      >
                        {isBusy ? (
                          <span
                            className="block h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-red-600"
                            aria-hidden="true"
                          />
                        ) : (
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
                            <path d="M3 6h18" />
                            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                          </svg>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
