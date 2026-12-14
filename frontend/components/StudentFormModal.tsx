"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Department, Student, StudentPayload } from "@/lib/types";
import { ApiRequestError, fetchNextStudentId, fetchStudentById } from "@/lib/api";

interface StudentFormModalProps {
  open: boolean;
  mode: "add" | "edit";
  initialStudent: Student | null;
  departments: Department[];
  onClose: () => void;
  onOpenDepartments: () => void;
  onSubmit: (
    payload: StudentPayload,
    mode: "add" | "edit",
    studentId?: number
  ) => Promise<void>;
  onSwitchToEdit: (student: Student) => void;
}

interface FormState {
  studentId: string;
  name: string;
  department: string;
  semester: string;
  email: string;
  cgpa: string;
}

type FieldName = keyof FormState;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getInitialFormState(
  mode: "add" | "edit",
  student: Student | null,
  defaultDeptCode: string
): FormState {
  if (mode === "edit" && student) {
    return {
      studentId: String(student.studentId),
      name: student.name,
      department: student.department,
      semester: String(student.semester),
      email: student.email,
      cgpa: Number(student.cgpa).toFixed(2),
    };
  }
  return {
    studentId: "",
    name: "",
    department: defaultDeptCode || "CS",
    semester: "1",
    email: "",
    cgpa: "",
  };
}

/**
 * Auto-inserts a decimal point when typing the leading CGPA digit (e.g. "3" -> "3."),
 * while allowing clean Backspace deletion and capping at 2 decimal places.
 */
function formatSmartCgpa(prevValue: string, rawNext: string): string {
  if (!rawNext) return "";

  let cleaned = rawNext.replace(/[^0-9.]/g, "");
  const firstDot = cleaned.indexOf(".");
  if (firstDot !== -1) {
    cleaned =
      cleaned.slice(0, firstDot + 1) +
      cleaned.slice(firstDot + 1).replace(/\./g, "");
  }

  const isAdding = rawNext.length > prevValue.length;

  if (isAdding && prevValue === "" && /^[0-4]$/.test(cleaned)) {
    return `${cleaned}.`;
  }

  if (isAdding && !cleaned.includes(".") && /^[0-4]\d{1,2}$/.test(cleaned)) {
    return `${cleaned[0]}.${cleaned.slice(1, 3)}`;
  }

  if (firstDot !== -1) {
    const [whole, dec] = cleaned.split(".");
    return `${whole.slice(0, 1)}.${dec.slice(0, 2)}`;
  }

  return cleaned.slice(0, 4);
}

function validateField(
  field: FieldName,
  value: string,
  mode: "add" | "edit"
): string | null {
  const trimmed = value.trim();
  switch (field) {
    case "studentId": {
      if (mode === "edit") return null;
      if (!/^\d+$/.test(trimmed) || Number(trimmed) <= 0) {
        return "Must be a positive whole number.";
      }
      return null;
    }
    case "name":
      return trimmed.length === 0 ? "Full name is required." : null;
    case "department":
      return trimmed.length === 0 ? "Department is required." : null;
    case "semester": {
      if (!/^\d+$/.test(trimmed)) {
        return "Semester must be a whole number from 1 to 8.";
      }
      const sem = Number(trimmed);
      return sem < 1 || sem > 8 ? "Semester must be between 1 and 8." : null;
    }
    case "email":
      return !EMAIL_REGEX.test(trimmed)
        ? "Enter a valid email address (e.g. name@example.edu)."
        : null;
    case "cgpa": {
      if (!trimmed) return "CGPA is required.";
      const num = Number(trimmed);
      if (!Number.isFinite(num) || num < 0 || num > 4) {
        return "CGPA must be between 0.00 and 4.00.";
      }
      return null;
    }
  }
}

export function StudentFormModal({
  open,
  mode,
  initialStudent,
  departments,
  onClose,
  onOpenDepartments,
  onSubmit,
  onSwitchToEdit,
}: StudentFormModalProps) {
  const defaultDeptCode = departments[0]?.code || "CS";
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState<FormState>(() =>
    getInitialFormState(mode, initialStudent, defaultDeptCode)
  );
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<FieldName, string>>
  >({});
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>(
    {}
  );
  const [serverError, setServerError] = useState<string | null>(null);
  const [duplicateStudentId, setDuplicateStudentId] = useState<number | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSwitchingEdit, setIsSwitchingEdit] = useState(false);
  const [suggestedId, setSuggestedId] = useState<number | null>(null);

  const departmentChoices = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of departments) {
      const label = d.name && d.name !== d.code ? `${d.code} — ${d.name}` : d.code;
      map.set(d.code, label);
    }
    if (form.department && !map.has(form.department)) {
      map.set(form.department, form.department);
    }
    return Array.from(map.entries()).map(([code, label]) => ({ code, label }));
  }, [departments, form.department]);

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

  useEffect(() => {
    if (!open || mode !== "add") return;
    let cancelled = false;
    fetchNextStudentId()
      .then((nextId) => {
        if (cancelled) return;
        setSuggestedId(nextId);
        setForm((prev) =>
          prev.studentId.trim() === ""
            ? { ...prev, studentId: String(nextId) }
            : prev
        );
      })
      .catch(() => {
        // Keep manual entry available if suggestion lookup fails
      });
    return () => {
      cancelled = true;
    };
  }, [open, mode]);

  const handleFieldChange = (field: FieldName, rawValue: string) => {
    const value =
      field === "cgpa" ? formatSmartCgpa(form.cgpa, rawValue) : rawValue;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field === "studentId") {
      setDuplicateStudentId(null);
    }
    if (fieldErrors[field]) {
      const nextErr = validateField(field, value, mode);
      setFieldErrors((prev) => {
        const copy = { ...prev };
        if (nextErr) copy[field] = nextErr;
        else delete copy[field];
        return copy;
      });
    }
  };

  const handleFieldBlur = (field: FieldName) => {
    let currentVal = form[field];
    if (field === "cgpa") {
      const trimmed = currentVal.trim();
      if (/^[0-4]\.$/.test(trimmed)) {
        currentVal = `${trimmed}00`;
        setForm((prev) => ({ ...prev, cgpa: currentVal }));
      } else if (/^[0-4]\.\d$/.test(trimmed)) {
        currentVal = `${trimmed}0`;
        setForm((prev) => ({ ...prev, cgpa: currentVal }));
      }
    }
    setTouched((prev) => ({ ...prev, [field]: true }));
    const err = validateField(field, currentVal, mode);
    setFieldErrors((prev) => {
      const copy = { ...prev };
      if (err) copy[field] = err;
      else delete copy[field];
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setServerError(null);
    setDuplicateStudentId(null);

    const fields: FieldName[] = [
      "studentId",
      "name",
      "department",
      "semester",
      "email",
      "cgpa",
    ];
    const nextErrors: Partial<Record<FieldName, string>> = {};
    const nextTouched: Partial<Record<FieldName, boolean>> = {};

    for (const f of fields) {
      nextTouched[f] = true;
      const err = validateField(f, form[f], mode);
      if (err) nextErrors[f] = err;
    }

    setTouched(nextTouched);
    setFieldErrors(nextErrors);

    const firstInvalid = fields.find((f) => nextErrors[f]);
    if (firstInvalid) {
      const el = dialogRef.current?.querySelector<HTMLElement>(
        `[name="${firstInvalid}"]`
      );
      el?.focus();
      return;
    }

    const payload: StudentPayload = {
      name: form.name.trim(),
      department: form.department.trim(),
      semester: Number(form.semester.trim()),
      email: form.email.trim(),
      cgpa: Number(Number(form.cgpa.trim()).toFixed(2)),
    };
    if (mode === "add") {
      payload.studentId = Number(form.studentId.trim());
    }

    setIsSubmitting(true);
    try {
      await onSubmit(payload, mode, initialStudent?.studentId);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 409 && mode === "add" && payload.studentId) {
          setDuplicateStudentId(payload.studentId);
          setFieldErrors((prev) => ({
            ...prev,
            studentId: "Student ID already exists.",
          }));
          setServerError(
            `Student ID ${payload.studentId} is already registered. Enter a unique ID or edit the existing profile.`
          );
        } else {
          setServerError(err.message);
          if (err.details?.length) {
            const mapped: Partial<Record<FieldName, string>> = {};
            for (const d of err.details) {
              if (d.field in form) {
                mapped[d.field as FieldName] = d.message;
              }
            }
            setFieldErrors((prev) => ({ ...prev, ...mapped }));
          }
        }
      } else {
        setServerError("Unable to save student right now. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSwitchToExisting = async () => {
    if (!duplicateStudentId || isSwitchingEdit) return;
    setIsSwitchingEdit(true);
    try {
      const res = await fetchStudentById(duplicateStudentId);
      onSwitchToEdit(res.student);
    } catch {
      setServerError("Could not load existing student record for editing.");
    } finally {
      setIsSwitchingEdit(false);
    }
  };

  const handleCancelEvent = (e: React.SyntheticEvent<HTMLDialogElement>) => {
    if (isSubmitting) {
      e.preventDefault();
      return;
    }
    e.preventDefault();
    onClose();
  };

  const inputBase =
    "portal-input w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-2 focus:outline-offset-0";
  const getInputClass = (field: FieldName, disabled = false) => {
    if (disabled) {
      return `${inputBase} border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed`;
    }
    if (fieldErrors[field]) {
      return `${inputBase} border-red-500 bg-red-50/40 focus:outline-red-600`;
    }
    return `${inputBase} border-slate-300 bg-white focus:border-violet-600 focus:outline-violet-600`;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="student-form-title"
      onCancel={handleCancelEvent}
      className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
    >
      <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
        <div>
          <h1
            id="student-form-title"
            className="text-lg font-semibold text-slate-900"
          >
            {mode === "add"
              ? "Add student"
              : `Edit student #${initialStudent?.studentId}`}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {mode === "add"
              ? "Enter student details to create a new record."
              : "Update the academic profile and save your changes."}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Close modal"
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50 cursor-pointer"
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

      <form onSubmit={handleSubmit} noValidate className="p-6">
        {serverError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <svg
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" x2="12" y1="8" y2="12" />
                  <line x1="12" x2="12.01" y1="16" y2="16" />
                </svg>
                <div>
                  <p className="font-semibold text-red-900">
                    {duplicateStudentId
                      ? "Duplicate Student ID"
                      : "Unable to save"}
                  </p>
                  <p className="mt-0.5 text-red-700">{serverError}</p>
                </div>
              </div>

              {duplicateStudentId && (
                <button
                  type="button"
                  onClick={handleSwitchToExisting}
                  disabled={isSwitchingEdit}
                  className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-800 transition hover:bg-red-100 cursor-pointer"
                >
                  {isSwitchingEdit
                    ? "Loading..."
                    : `Edit Student #${duplicateStudentId}`}
                </button>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="field-studentId"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Student ID <span aria-hidden="true">*</span>
            </label>
            <input
              id="field-studentId"
              name="studentId"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              autoFocus={mode === "add"}
              disabled={mode === "edit" || isSubmitting}
              value={form.studentId}
              onChange={(e) => handleFieldChange("studentId", e.target.value)}
              onBlur={() => handleFieldBlur("studentId")}
              placeholder={suggestedId ? `e.g. ${suggestedId}` : "e.g. 1002"}
              aria-invalid={Boolean(fieldErrors.studentId)}
              aria-describedby={
                fieldErrors.studentId
                  ? "err-studentId"
                  : "hint-studentId"
              }
              className={getInputClass("studentId", mode === "edit")}
            />
            {touched.studentId && fieldErrors.studentId ? (
              <div
                id="err-studentId"
                className="mt-1 flex flex-wrap items-center gap-2 text-xs text-red-600"
              >
                <span>{fieldErrors.studentId}</span>
                {mode === "add" && suggestedId !== null && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() =>
                      handleFieldChange("studentId", String(suggestedId))
                    }
                    className="cursor-pointer rounded-md bg-violet-50 px-1.5 py-0.5 font-medium text-violet-700 transition hover:bg-violet-100"
                  >
                    Use #{suggestedId}
                  </button>
                )}
              </div>
            ) : (
              <div
                id="hint-studentId"
                className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500"
              >
                {mode === "edit" ? (
                  <span>Student ID cannot be changed.</span>
                ) : (
                  <>
                    <span>Must be a unique positive integer.</span>
                    {suggestedId !== null &&
                      form.studentId.trim() !== String(suggestedId) && (
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() =>
                            handleFieldChange("studentId", String(suggestedId))
                          }
                          className="cursor-pointer rounded-md bg-violet-50 px-1.5 py-0.5 font-medium text-violet-700 transition hover:bg-violet-100"
                        >
                          Use #{suggestedId}
                        </button>
                      )}
                  </>
                )}
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="field-name"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Full name <span aria-hidden="true">*</span>
            </label>
            <input
              id="field-name"
              name="name"
              type="text"
              autoFocus={mode === "edit"}
              disabled={isSubmitting}
              value={form.name}
              onChange={(e) => handleFieldChange("name", e.target.value)}
              onBlur={() => handleFieldBlur("name")}
              placeholder="e.g. Ali Khan"
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={
                fieldErrors.name ? "err-name" : "hint-name"
              }
              className={getInputClass("name")}
            />
            {touched.name && fieldErrors.name ? (
              <p id="err-name" className="mt-1 text-xs text-red-600">
                {fieldErrors.name}
              </p>
            ) : (
              <p id="hint-name" className="mt-1 text-xs text-slate-500">
                Required.
              </p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="field-department"
                className="block text-xs font-medium text-slate-700"
              >
                Department <span aria-hidden="true">*</span>
              </label>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onOpenDepartments}
                className="cursor-pointer text-xs font-medium text-violet-700 hover:underline disabled:opacity-50"
              >
                + Manage
              </button>
            </div>
            <select
              id="field-department"
              name="department"
              disabled={isSubmitting}
              value={form.department}
              onChange={(e) => handleFieldChange("department", e.target.value)}
              onBlur={() => handleFieldBlur("department")}
              aria-invalid={Boolean(fieldErrors.department)}
              aria-describedby={
                fieldErrors.department ? "err-department" : "hint-department"
              }
              className={getInputClass("department")}
            >
              {departmentChoices.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.label}
                </option>
              ))}
            </select>
            {touched.department && fieldErrors.department ? (
              <p id="err-department" className="mt-1 text-xs text-red-600">
                {fieldErrors.department}
              </p>
            ) : (
              <p id="hint-department" className="mt-1 text-xs text-slate-500">
                Select academic program.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="field-semester"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Semester (1–8) <span aria-hidden="true">*</span>
            </label>
            <input
              id="field-semester"
              name="semester"
              type="text"
              inputMode="numeric"
              disabled={isSubmitting}
              value={form.semester}
              onChange={(e) => handleFieldChange("semester", e.target.value)}
              onBlur={() => handleFieldBlur("semester")}
              placeholder="e.g. 5"
              aria-invalid={Boolean(fieldErrors.semester)}
              aria-describedby={
                fieldErrors.semester ? "err-semester" : "hint-semester"
              }
              className={getInputClass("semester")}
            />
            {touched.semester && fieldErrors.semester ? (
              <p id="err-semester" className="mt-1 text-xs text-red-600">
                {fieldErrors.semester}
              </p>
            ) : (
              <p id="hint-semester" className="mt-1 text-xs text-slate-500">
                Whole number from 1 to 8.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="field-email"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Email address <span aria-hidden="true">*</span>
            </label>
            <input
              id="field-email"
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              disabled={isSubmitting}
              value={form.email}
              onChange={(e) => handleFieldChange("email", e.target.value)}
              onBlur={() => handleFieldBlur("email")}
              placeholder="ali@example.edu"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={
                fieldErrors.email ? "err-email" : "hint-email"
              }
              className={getInputClass("email")}
            />
            {touched.email && fieldErrors.email ? (
              <p id="err-email" className="mt-1 text-xs text-red-600">
                {fieldErrors.email}
              </p>
            ) : (
              <p id="hint-email" className="mt-1 text-xs text-slate-500">
                Valid academic email.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="field-cgpa"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              CGPA (0.00–4.00) <span aria-hidden="true">*</span>
            </label>
            <input
              id="field-cgpa"
              name="cgpa"
              type="text"
              inputMode="decimal"
              disabled={isSubmitting}
              value={form.cgpa}
              onChange={(e) => handleFieldChange("cgpa", e.target.value)}
              onBlur={() => handleFieldBlur("cgpa")}
              placeholder="3.45"
              aria-invalid={Boolean(fieldErrors.cgpa)}
              aria-describedby={
                fieldErrors.cgpa ? "err-cgpa" : "hint-cgpa"
              }
              className={getInputClass("cgpa")}
            />
            {touched.cgpa && fieldErrors.cgpa ? (
              <p id="err-cgpa" className="mt-1 text-xs text-red-600">
                {fieldErrors.cgpa}
              </p>
            ) : (
              <p id="hint-cgpa" className="mt-1 text-xs text-slate-500">
                Auto-formats decimal after first digit (0.00–4.00).
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting && (
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                aria-hidden="true"
              />
            )}
            <span>
              {isSubmitting
                ? mode === "add"
                  ? "Creating..."
                  : "Saving..."
                : mode === "add"
                  ? "Create student"
                  : "Save changes"}
            </span>
          </button>
        </div>
      </form>
    </dialog>
  );
}
