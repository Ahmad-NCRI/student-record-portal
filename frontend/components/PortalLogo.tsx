"use client";

import React from "react";

interface PortalLogoProps {
  variant?: "dark" | "light";
  subtitle?: string;
}

export function PortalLogo({
  variant = "dark",
  subtitle = "Academic Directory",
}: PortalLogoProps) {
  const titleColor = variant === "dark" ? "text-white" : "text-slate-900";
  const subColor = variant === "dark" ? "text-slate-400" : "text-slate-500";

  return (
    <div className="flex items-center gap-3">
      <div
        className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 ring-1 ring-white/10"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className="h-8 w-8"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient
              id="portalLogoGrad"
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
          {/* Pinwheel / radial academic emblem inspired by modern gradient mark */}
          <path
            d="M18 4C19.6569 4 21 5.34315 21 7V13.5L26.2 10.5C27.6347 9.67157 29.4694 10.1632 30.2979 11.5979C31.1263 13.0326 30.6347 14.8673 29.2 15.6957L23.5 19L29.2 22.3043C30.6347 23.1327 31.1263 24.9674 30.2979 26.4021C29.4694 27.8368 27.6347 28.3284 26.2 27.5L21 24.5V31C21 32.6569 19.6569 34 18 34C16.3431 34 15 32.6569 15 31V24.5L9.8 27.5C8.3653 28.3284 6.53056 27.8368 5.70213 26.4021C4.8737 24.9674 5.3653 23.1327 6.8 22.3043L12.5 19L6.8 15.6957C5.3653 14.8673 4.8737 13.0326 5.70213 11.5979C6.53056 10.1632 8.3653 9.67157 9.8 10.5L15 13.5V7C15 5.34315 16.3431 4 18 4Z"
            fill="url(#portalLogoGrad)"
          />
          <circle cx="18" cy="19" r="3.2" fill={variant === "dark" ? "#0b0520" : "#ffffff"} />
        </svg>
      </div>
      <div className="min-w-0">
        <span
          className={`block truncate text-base font-bold tracking-tight ${titleColor}`}
        >
          Student Portal
        </span>
        {subtitle && (
          <span className={`block truncate text-xs ${subColor}`}>
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
