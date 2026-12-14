"use client";

import React from "react";
import {
  getDepartmentBadgeClasses,
  getDepartmentLabel,
} from "@/lib/departments";
import type { Department, Student } from "@/lib/types";

interface StudentDetailViewProps {
  student: Student;
  departments: Department[];
  onBack: () => void;
  onEdit: (student: Student) => void;
  onDelete: (student: Student) => void;
}

export function StudentDetailView({
  student,
  departments,
  onBack,
  onEdit,
  onDelete,
}: StudentDetailViewProps) {
  return (
    <section aria-labelledby="student-profile-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            Back to records
          </button>

          <div>
            <h2
              id="student-profile-heading"
              className="text-2xl font-bold tracking-tight text-slate-900"
            >
              {student.name} — #{student.studentId}
            </h2>
            <p className="text-sm text-slate-500">Student Profile</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onEdit(student)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
            Edit student
          </button>

          <button
            type="button"
            onClick={() => onDelete(student)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
            Delete student
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
          <h3 className="text-lg font-semibold text-slate-900">
            Academic Profile
          </h3>
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${getDepartmentBadgeClasses(
              student.department
            )}`}
          >
            {student.department} • Semester {student.semester}
          </span>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Student ID
            </dt>
            <dd className="mt-1.5 font-mono text-base font-medium text-slate-900">
              {student.studentId}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Full Name
            </dt>
            <dd className="mt-1.5 text-base font-medium text-slate-900">
              {student.name}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Department
            </dt>
            <dd className="mt-1.5 text-base text-slate-900">
              {getDepartmentLabel(student.department, departments)}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Semester
            </dt>
            <dd className="mt-1.5 font-mono text-base text-slate-900">
              {student.semester}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Email Address
            </dt>
            <dd className="mt-1.5 text-base text-slate-900">{student.email}</dd>
          </div>

          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Cumulative GPA
            </dt>
            <dd className="mt-1.5 font-mono text-base font-semibold text-slate-900">
              {student.cgpa.toFixed(2)} / 4.00
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
