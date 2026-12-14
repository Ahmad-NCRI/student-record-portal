"use client";

import React from "react";
import { PortalLogo } from "./PortalLogo";

export type SidebarSection = "records" | "add" | "edit" | "departments";

interface PortalSidebarProps {
  activeSection: SidebarSection;
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onSelectRecords: () => void;
  onSelectAddStudent: () => void;
  onSelectEditStudent: () => void;
  onSelectDepartments: () => void;
  onSignOut: () => void;
}

function NavIcon({ id }: { id: SidebarSection }) {
  switch (id) {
    case "records":
      return (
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
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "add":
      return (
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
      );
    case "edit":
      return (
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
          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
          <path d="m15 5 4 4" />
        </svg>
      );
    case "departments":
      return (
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
          <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
        </svg>
      );
  }
}

const NAV_ITEMS: Array<{
  id: SidebarSection;
  title: string;
}> = [
  {
    id: "records",
    title: "Student Records",
  },
  {
    id: "add",
    title: "Add Student",
  },
  {
    id: "edit",
    title: "Edit Student",
  },
  {
    id: "departments",
    title: "Departments",
  },
];

const TAGLINE_LINES = [
  "Structured Profiles.",
  "Instant Search & Filters.",
  "Academic Excellence.",
] as const;

export function PortalSidebar({
  activeSection,
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
  onSelectRecords,
  onSelectAddStudent,
  onSelectEditStudent,
  onSelectDepartments,
  onSignOut,
}: PortalSidebarProps) {
  const [activeTaglineIndex, setActiveTaglineIndex] = React.useState(0);

  React.useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveTaglineIndex((prev) => (prev + 1) % TAGLINE_LINES.length);
    }, 2400);
    return () => window.clearInterval(interval);
  }, []);

  const handleItemClick = (id: SidebarSection) => {
    onCloseMobile();
    if (id === "records") onSelectRecords();
    else if (id === "add") onSelectAddStudent();
    else if (id === "edit") onSelectEditStudent();
    else onSelectDepartments();
  };

  const renderBody = (isCollapsed: boolean) => (
    <div
      className={`relative flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-[#0b0520] py-6 text-white shadow-xl ring-1 ring-white/10 transition-all duration-300 ${
        isCollapsed ? "px-3" : "px-5"
      }`}
    >
      {/* Subtle grid background + soft bottom violet glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:28px_28px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-violet-600/20 blur-3xl"
      />

      <div className="relative z-10 space-y-7">
        {/* Brand Header + Slide Toggle */}
        <div
          className={`flex items-center ${
            isCollapsed ? "justify-center" : "justify-between gap-2"
          }`}
        >
          <button
            type="button"
            onClick={() => handleItemClick("records")}
            title="Student Portal"
            className="cursor-pointer rounded-xl text-left transition-transform duration-200 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400"
          >
            {isCollapsed ? (
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 ring-1 ring-white/10">
                <svg
                  viewBox="0 0 36 36"
                  fill="none"
                  className="h-7 w-7"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient
                      id="portalLogoCollapsedGrad"
                      x1="4"
                      y1="4"
                      x2="32"
                      y2="32"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0%" stopColor="#fb923c" />
                      <stop offset="45%" stopColor="#ec4899" />
                      <stop offset="100%" stopColor="#7c3aed" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M18 4C19.6569 4 21 5.34315 21 7V13.5L26.2 10.5C27.6347 9.67157 29.4694 10.1632 30.2979 11.5979C31.1263 13.0326 30.6347 14.8673 29.2 15.6957L23.5 19L29.2 22.3043C30.6347 23.1327 31.1263 24.9674 30.2979 26.4021C29.4694 27.8368 27.6347 28.3284 26.2 27.5L21 24.5V31C21 32.6569 19.6569 34 18 34C16.3431 34 15 32.6569 15 31V24.5L9.8 27.5C8.3653 28.3284 6.53056 27.8368 5.70213 26.4021C4.8737 24.9674 5.3653 23.1327 6.8 22.3043L12.5 19L6.8 15.6957C5.3653 14.8673 4.8737 13.0326 5.70213 11.5979C6.53056 10.1632 8.3653 9.67157 9.8 10.5L15 13.5V7C15 5.34315 16.3431 4 18 4Z"
                    fill="url(#portalLogoCollapsedGrad)"
                  />
                  <circle cx="18" cy="19" r="3.2" fill="#0b0520" />
                </svg>
              </div>
            ) : (
              <PortalLogo variant="dark" subtitle="Academic Directory" />
            )}
          </button>

          {!isCollapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="hidden cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white lg:inline-flex"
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
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
          )}

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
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

        {isCollapsed && (
          <div className="hidden justify-center lg:flex">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="cursor-pointer rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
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
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>
        )}

        {/* Navigation Items */}
        <div>
          {!isCollapsed && (
            <p className="mb-3.5 px-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-violet-400">
              Directory Menu
            </p>
          )}

          <nav aria-label="Portal navigation" className="space-y-2">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={isCollapsed ? item.title : undefined}
                  onClick={() => handleItemClick(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`group relative flex w-full cursor-pointer items-center rounded-xl transition-all duration-200 ${
                    isCollapsed
                      ? "justify-center p-2.5"
                      : "gap-3.5 px-3 py-2.5 text-left"
                  } ${
                    isActive
                      ? "scale-[1.015] bg-white/[0.09] ring-1 ring-violet-400/35 shadow-[0_6px_20px_-6px_rgba(124,58,237,0.45)]"
                      : "hover:translate-x-0.5 hover:bg-white/[0.05]"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200 ${
                      isActive
                        ? "bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-[0_0_16px_rgba(139,92,246,0.6)]"
                        : "border border-white/10 bg-[#140c30] text-slate-400 group-hover:scale-105 group-hover:border-violet-400/40 group-hover:text-white"
                    }`}
                  >
                    <NavIcon id={item.id} />
                  </span>

                  {!isCollapsed && (
                    <span
                      className={`min-w-0 flex-1 truncate text-sm font-medium transition-colors ${
                        isActive
                          ? "text-white"
                          : "text-slate-300 group-hover:text-white"
                      }`}
                    >
                      {item.title}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Bottom Tagline + Sign Out */}
      <div className="relative z-10 mt-8 space-y-4 border-t border-white/10 pt-5">
        {!isCollapsed && (
          <div className="space-y-1.5 px-1" aria-label="Portal highlights">
            {TAGLINE_LINES.map((line, index) => {
              const isHighlighted = index === activeTaglineIndex;
              return (
                <p
                  key={line}
                  className={`origin-left text-[13.5px] leading-snug font-bold tracking-tight transition-all duration-700 ease-out select-none ${
                    isHighlighted
                      ? "scale-[1.03] bg-gradient-to-r from-violet-400 via-purple-400 to-fuchsia-400 bg-clip-text text-transparent opacity-100 blur-0"
                      : "scale-100 text-slate-400 opacity-25 blur-[2px]"
                  }`}
                >
                  {line}
                </p>
              );
            })}
          </div>
        )}

        <button
          type="button"
          title={isCollapsed ? "Sign out" : undefined}
          onClick={onSignOut}
          className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 ${
            isCollapsed ? "px-2" : "px-3.5"
          }`}
        >
          <svg
            className="h-4 w-4 shrink-0 text-slate-300"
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
          {!isCollapsed && <span>Sign out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop slideable persistent sidebar */}
      <aside
        className={`hidden shrink-0 transition-all duration-300 lg:block ${
          collapsed ? "w-[82px]" : "w-[272px]"
        }`}
      >
        <div className="sticky top-4 h-[calc(100vh-2rem)]">
          {renderBody(collapsed)}
        </div>
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[285px] max-w-[85vw] p-3">
            {renderBody(false)}
          </aside>
        </div>
      )}
    </>
  );
}
