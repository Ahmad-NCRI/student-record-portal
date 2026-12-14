import type { Department } from "./types";

export const FALLBACK_DEPARTMENTS: Department[] = [
  { code: "CS", name: "Computer Science", studentCount: 0 },
  { code: "SE", name: "Software Engineering", studentCount: 0 },
];

export function getDepartmentLabel(
  code: string,
  departments: Department[] = FALLBACK_DEPARTMENTS
): string {
  const match = departments.find(
    (d) => d.code.toUpperCase() === code.toUpperCase()
  );
  if (match && match.name && match.name !== match.code) {
    return `${match.name} (${match.code})`;
  }
  return code;
}

const BADGE_PALETTE = [
  "bg-sky-50 text-sky-700 border-sky-200",
  "bg-amber-50 text-amber-700 border-amber-200",
  "bg-violet-50 text-violet-700 border-violet-200",
  "bg-emerald-50 text-emerald-700 border-emerald-200",
  "bg-indigo-50 text-indigo-700 border-indigo-200",
  "bg-rose-50 text-rose-700 border-rose-200",
  "bg-teal-50 text-teal-700 border-teal-200",
];

export function getDepartmentBadgeClasses(code: string): string {
  const upper = code.toUpperCase();
  if (upper === "CS") return BADGE_PALETTE[0];
  if (upper === "SE") return BADGE_PALETTE[1];
  let hash = 0;
  for (let i = 0; i < upper.length; i += 1) {
    hash = (hash * 31 + upper.charCodeAt(i)) % BADGE_PALETTE.length;
  }
  return BADGE_PALETTE[hash];
}
