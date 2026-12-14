"use client";

import React from "react";

export type SystemStatus = "checking" | "online" | "offline";

interface PortalHeaderProps {
  systemStatus: SystemStatus;
  departmentsOpen: boolean;
  onDepartmentsClick: () => void;
  onAddClick: () => void;
  onSignOut: () => void;
  onLogoClick?: () => void;
}

export function PortalHeader({
  systemStatus,
  departmentsOpen,
  onDepartmentsClick,
  onAddClick,
  onSignOut,
  onLogoClick,
}: PortalHeaderProps) {
  const statusStyles =
    systemStatus === "online"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : systemStatus === "checking"
        ? "bg-slate-100 text-slate-700 border-slate-200"
        : "bg-amber-50 text-amber-800 border-amber-200";

  const dotColor =
    systemStatus === "online"
      ? "bg-emerald-600"
      : systemStatus === "checking"
        ? "bg-slate-400 animate-pulse"
        : "bg-amber-600";

  const statusText =
    systemStatus === "online"
      ? "System Online"
      : systemStatus === "checking"
        ? "Checking Status"
        : "Service Unavailable";

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onLogoClick}
          className="flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 rounded-lg"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-950 text-white shadow-sm">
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
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
          </span>
          <span>
            <span className="block text-base font-semibold tracking-tight text-slate-900">
              Student Record Portal
            </span>
            <span className="block text-xs text-slate-500">
              Academic Directory
            </span>
          </span>
        </button>

        <div className="flex items-center gap-3">
          <div
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${statusStyles}`}
          >
            <span className={`h-2 w-2 rounded-full ${dotColor}`} aria-hidden="true" />
            <span>{statusText}</span>
          </div>

          <button
            type="button"
            aria-expanded={departmentsOpen}
            aria-controls="departments-drawer"
            onClick={onDepartmentsClick}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-950"
          >
            <svg
              className="h-4 w-4 text-slate-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
            </svg>
            <span>Departments</span>
          </button>

          <button
            type="button"
            onClick={onAddClick}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-950 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-950 cursor-pointer"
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
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <line x1="19" x2="19" y1="8" y2="14" />
              <line x1="22" x2="16" y1="11" y2="11" />
            </svg>
            <span>Add student</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-950"
          >
            <svg
              className="h-4 w-4 text-slate-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" x2="9" y1="12" y2="12" />
            </svg>
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
