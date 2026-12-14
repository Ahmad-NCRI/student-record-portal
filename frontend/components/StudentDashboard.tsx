"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ApiRequestError,
  createStudent,
  deleteStudent,
  fetchDepartments,
  fetchHealth,
  fetchStudentById,
  fetchStudents,
  updateStudent,
} from "@/lib/api";
import {
  FALLBACK_DEPARTMENTS,
  getDepartmentBadgeClasses,
} from "@/lib/departments";
import type {
  Department,
  PaginationInfo,
  SortField,
  SortOrder,
  Student,
  StudentPayload,
} from "@/lib/types";
import { type SystemStatus } from "./PortalHeader";
import { PortalSidebar, type SidebarSection } from "./PortalSidebar";
import { PortalLogo } from "./PortalLogo";
import { StudentFormModal } from "./StudentFormModal";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { StudentDetailView } from "./StudentDetailView";
import { DepartmentsDrawer } from "./DepartmentsDrawer";
import { EditStudentLookupModal } from "./EditStudentLookupModal";

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;

interface BannerMessage {
  type: "success" | "error";
  text: string;
}

function getPageNumbers(current: number, total: number): Array<number | "..."> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: Array<number | "..."> = [1];
  if (current > 3) pages.push("...");

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i += 1) {
    pages.push(i);
  }

  if (current < total - 2) pages.push("...");
  pages.push(total);
  return pages;
}

interface StudentDashboardProps {
  onSignOut: () => void;
}

export function StudentDashboard({ onSignOut }: StudentDashboardProps) {
  const [systemStatus, setSystemStatus] = useState<SystemStatus>("checking");
  const [students, setStudents] = useState<Student[]>([]);
  const [managedDepartments, setManagedDepartments] =
    useState<Department[]>(FALLBACK_DEPARTMENTS);
  const [departmentsOpen, setDepartmentsOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [editLookupOpen, setEditLookupOpen] = useState(false);

  const [pageSize, setPageSize] = useState<number>(10);
  const [sortBy, setSortBy] = useState<SortField>("studentId");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [minCgpaInput, setMinCgpaInput] = useState("");
  const [maxCgpaInput, setMaxCgpaInput] = useState("");
  const [debouncedMinCgpa, setDebouncedMinCgpa] = useState("");
  const [debouncedMaxCgpa, setDebouncedMaxCgpa] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [lookupIdInput, setLookupIdInput] = useState("");
  const [isLookingUp, setIsLookingUp] = useState(false);

  const [isLoadingList, setIsLoadingList] = useState(true);
  const [connectionLost, setConnectionLost] = useState(false);
  const [banner, setBanner] = useState<BannerMessage | null>(null);

  const [selectedProfile, setSelectedProfile] = useState<Student | null>(null);
  const [loadingProfileId, setLoadingProfileId] = useState<number | null>(null);

  const [formModal, setFormModal] = useState<{
    open: boolean;
    mode: "add" | "edit";
    student: Student | null;
  }>({ open: false, mode: "add", student: null });

  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const deletingLockRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setDebouncedMinCgpa(minCgpaInput.trim());
      setDebouncedMaxCgpa(maxCgpaInput.trim());
      setCurrentPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput, minCgpaInput, maxCgpaInput]);

  const checkHealthStatus = useCallback(async () => {
    try {
      const health = await fetchHealth();
      const online = health.mongodb?.connected === true;
      setSystemStatus(online ? "online" : "offline");
      if (!online) setConnectionLost(true);
      return online;
    } catch {
      setSystemStatus("offline");
      setConnectionLost(true);
      return false;
    }
  }, []);

  const loadDepartments = useCallback(async () => {
    try {
      const res = await fetchDepartments();
      setManagedDepartments(res.departments);
      setDepartmentFilter((prev) => {
        if (prev === "ALL") return prev;
        const stillExists = res.departments.some(
          (d) => d.code.toUpperCase() === prev.toUpperCase()
        );
        return stillExists ? prev : "ALL";
      });
    } catch {
      // Keep existing list if offline; health/student handlers manage offline UI
    }
  }, []);

  const loadStudents = useCallback(async () => {
    setIsLoadingList(true);
    try {
      const data = await fetchStudents({
        search: debouncedSearch,
        department: departmentFilter,
        minCgpa: debouncedMinCgpa,
        maxCgpa: debouncedMaxCgpa,
        page: currentPage,
        limit: pageSize,
        sortBy,
        sortOrder,
      });

      setStudents(data.students);
      setPagination(data.pagination);
      setConnectionLost(false);
      setSystemStatus("online");
    } catch (err) {
      if (err instanceof ApiRequestError && (err.status === 0 || err.status >= 500)) {
        setSystemStatus("offline");
        setConnectionLost(true);
      } else if (err instanceof ApiRequestError) {
        setBanner({ type: "error", text: err.message });
      }
    } finally {
      setIsLoadingList(false);
    }
  }, [
    debouncedSearch,
    departmentFilter,
    debouncedMinCgpa,
    debouncedMaxCgpa,
    currentPage,
    pageSize,
    sortBy,
    sortOrder,
  ]);

  useEffect(() => {
    let cancelled = false;
    fetchHealth()
      .then((health) => {
        if (cancelled) return;
        const online = health.mongodb?.connected === true;
        setSystemStatus(online ? "online" : "offline");
        if (!online) setConnectionLost(true);
      })
      .catch(() => {
        if (cancelled) return;
        setSystemStatus("offline");
        setConnectionLost(true);
      });
    fetchDepartments()
      .then((res) => {
        if (cancelled) return;
        setManagedDepartments(res.departments);
      })
      .catch(() => {
        // Keep fallback departments until online
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchStudents({
      search: debouncedSearch,
      department: departmentFilter,
      minCgpa: debouncedMinCgpa,
      maxCgpa: debouncedMaxCgpa,
      page: currentPage,
      limit: pageSize,
      sortBy,
      sortOrder,
    })
      .then((data) => {
        if (cancelled) return;
        setStudents(data.students);
        setPagination(data.pagination);
        setConnectionLost(false);
        setSystemStatus("online");
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiRequestError && (err.status === 0 || err.status >= 500)) {
          setSystemStatus("offline");
          setConnectionLost(true);
        } else if (err instanceof ApiRequestError) {
          setBanner({ type: "error", text: err.message });
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingList(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    debouncedSearch,
    departmentFilter,
    debouncedMinCgpa,
    debouncedMaxCgpa,
    currentPage,
    pageSize,
    sortBy,
    sortOrder,
  ]);

  const handleRetryConnection = async () => {
    setBanner(null);
    setSystemStatus("checking");
    const online = await checkHealthStatus();
    if (online) {
      await Promise.all([loadStudents(), loadDepartments()]);
    } else {
      setIsLoadingList(false);
    }
  };

  const handleSort = (field: SortField) => {
    setCurrentPage(1);
    if (sortBy === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  const handleOpenAdd = () => {
    setFormModal({ open: true, mode: "add", student: null });
  };

  const handleOpenEdit = (student: Student) => {
    setFormModal({ open: true, mode: "edit", student });
  };

  const handleViewStudent = async (studentId: number) => {
    if (loadingProfileId !== null) return;
    setLoadingProfileId(studentId);
    setBanner(null);
    try {
      const res = await fetchStudentById(studentId);
      setSelectedProfile(res.student);
      setConnectionLost(false);
      setSystemStatus("online");
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 0 || err.status >= 500) {
          setSystemStatus("offline");
          setConnectionLost(true);
        } else {
          setBanner({ type: "error", text: err.message });
        }
      }
    } finally {
      setLoadingProfileId(null);
    }
  };

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLookingUp) return;

    const trimmed = lookupIdInput.trim();
    if (!/^\d+$/.test(trimmed) || Number(trimmed) <= 0) {
      setBanner({
        type: "error",
        text: "Enter a valid positive Student ID to look up.",
      });
      return;
    }

    setIsLookingUp(true);
    setBanner(null);
    try {
      const res = await fetchStudentById(Number(trimmed));
      setSelectedProfile(res.student);
      setConnectionLost(false);
      setSystemStatus("online");
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 0 || err.status >= 500) {
          setSystemStatus("offline");
          setConnectionLost(true);
        } else {
          setBanner({ type: "error", text: err.message });
        }
      }
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleSaveStudent = async (
    payload: StudentPayload,
    mode: "add" | "edit",
    studentId?: number
  ) => {
    if (mode === "add") {
      const res = await createStudent(payload);
      setFormModal({ open: false, mode: "add", student: null });
      setBanner({
        type: "success",
        text: `Student #${res.student.studentId} (${res.student.name}) saved successfully.`,
      });
      await Promise.all([loadStudents(), loadDepartments()]);
    } else if (studentId) {
      const editable = {
        name: payload.name,
        department: payload.department,
        semester: payload.semester,
        email: payload.email,
        cgpa: payload.cgpa,
      };
      const res = await updateStudent(studentId, editable);
      setFormModal({ open: false, mode: "edit", student: null });
      if (selectedProfile?.studentId === studentId) {
        setSelectedProfile(res.student);
      }
      setBanner({
        type: "success",
        text: `Student #${res.student.studentId} (${res.student.name}) updated successfully.`,
      });
      await Promise.all([loadStudents(), loadDepartments()]);
    }
  };

  const handleRequestDelete = (student: Student) => {
    setDeleteError(null);
    setDeleteTarget(student);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting || deletingLockRef.current) return;
    deletingLockRef.current = true;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      await deleteStudent(deleteTarget.studentId);
      const removed = deleteTarget;
      setDeleteTarget(null);

      if (selectedProfile?.studentId === removed.studentId) {
        setSelectedProfile(null);
      }

      setBanner({
        type: "success",
        text: `Student #${removed.studentId} (${removed.name}) deleted successfully.`,
      });

      if (students.length === 1 && currentPage > 1) {
        setCurrentPage((p) => p - 1);
        await loadDepartments();
      } else {
        await Promise.all([loadStudents(), loadDepartments()]);
      }
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 0 || err.status >= 500) {
          setSystemStatus("offline");
          setConnectionLost(true);
          setDeleteError(
            "Service is temporarily unavailable. Please check the connection and try again."
          );
        } else {
          setDeleteError(err.message);
        }
      } else {
        setDeleteError("Unable to delete student. Please try again.");
      }
    } finally {
      deletingLockRef.current = false;
      setIsDeleting(false);
    }
  };

  const pageNumbers = useMemo(
    () => getPageNumbers(pagination.page, pagination.totalPages),
    [pagination.page, pagination.totalPages]
  );

  const rangeStart =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const rangeEnd = Math.min(
    pagination.page * pagination.limit,
    pagination.total
  );

  const activeSection: SidebarSection = departmentsOpen
    ? "departments"
    : formModal.open && formModal.mode === "add"
      ? "add"
      : editLookupOpen || (formModal.open && formModal.mode === "edit")
        ? "edit"
        : "records";

  const handleSidebarEditClick = () => {
    if (selectedProfile) {
      handleOpenEdit(selectedProfile);
    } else {
      setEditLookupOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f4f8] text-slate-900 lg:p-4">
      <div className="mx-auto flex max-w-[1440px] gap-4 lg:gap-5">
        <PortalSidebar
          activeSection={activeSection}
          collapsed={sidebarCollapsed}
          mobileOpen={mobileSidebarOpen}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onSelectRecords={() => setSelectedProfile(null)}
          onSelectAddStudent={handleOpenAdd}
          onSelectEditStudent={handleSidebarEditClick}
          onSelectDepartments={() => setDepartmentsOpen(true)}
          onSignOut={onSignOut}
        />

        <div className="min-w-0 flex-1">
          {/* Mobile top header */}
          <div className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-[#0b0520] px-4 py-3 text-white lg:hidden">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open navigation menu"
                className="cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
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
                  <line x1="3" x2="21" y1="6" y2="6" />
                  <line x1="3" x2="21" y1="12" y2="12" />
                  <line x1="3" x2="21" y1="18" y2="18" />
                </svg>
              </button>
              <PortalLogo variant="dark" subtitle="" />
            </div>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="cursor-pointer rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-violet-700"
            >
              + Add
            </button>
          </div>

          <main className="px-4 py-6 sm:px-6 lg:px-2 lg:py-2">
        {banner && (
          <div
            role={banner.type === "error" ? "alert" : "status"}
            aria-live="polite"
            className={`mb-6 flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-sm ${
              banner.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-900"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {banner.type === "success" ? (
                <svg
                  className="h-4 w-4 shrink-0 text-emerald-600"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              ) : (
                <svg
                  className="h-4 w-4 shrink-0 text-red-600"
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
              )}
              <span className="font-medium">{banner.text}</span>
            </div>

            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label="Dismiss message"
              className="rounded-md p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100 cursor-pointer"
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
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>
        )}

        {connectionLost && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-950 shadow-xs"
          >
            <div className="flex items-start gap-3">
              <svg
                className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M2 2 22 22" />
                <path d="M8.5 16.5a5 5 0 0 1 7 0" />
                <path d="M5 12.859a10 10 0 0 1 5.17-2.69" />
                <path d="M19 12.859a10 10 0 0 0-2.007-1.523" />
                <path d="M2 8.82a15 15 0 0 1 4.177-2.643" />
                <path d="M22 8.82a15 15 0 0 0-11.288-3.764" />
                <line x1="12" x2="12.01" y1="20" y2="20" />
              </svg>
              <div>
                <h2 className="text-sm font-semibold">Connection Lost</h2>
                <p className="mt-0.5 text-sm text-amber-800">
                  Unable to reach the directory service. Please check your
                  connection and try again.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRetryConnection}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-violet-700 cursor-pointer"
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
                <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
                <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                <path d="M16 16h5v5" />
              </svg>
              <span>Retry</span>
            </button>
          </div>
        )}

        {selectedProfile ? (
          <StudentDetailView
            student={selectedProfile}
            departments={managedDepartments}
            onBack={() => setSelectedProfile(null)}
            onEdit={handleOpenEdit}
            onDelete={handleRequestDelete}
          />
        ) : (
          <section
            aria-label="Student Records"
            className="animate-panel-enter space-y-5"
          >
            <search className="sticky top-4 z-20 block">
              <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xs backdrop-blur-xs">
                <div className="flex flex-1 flex-wrap items-center gap-3">
                  <div className="relative min-w-[220px] flex-1">
                    <label htmlFor="search-name" className="sr-only">
                      Search by student name or email
                    </label>
                    <svg
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.3-4.3" />
                    </svg>
                    <input
                      id="search-name"
                      type="search"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Search by name or email..."
                      className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-2 focus:outline-violet-600"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="filter-department"
                      className="text-sm font-medium text-slate-700"
                    >
                      Department
                    </label>
                    <select
                      id="filter-department"
                      value={departmentFilter}
                      onChange={(e) => {
                        setDepartmentFilter(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-violet-600 focus:outline-2 focus:outline-violet-600"
                    >
                      <option value="ALL">All Departments</option>
                      {managedDepartments.map((dep) => (
                        <option key={dep.code} value={dep.code}>
                          {dep.code}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-medium text-slate-700">
                      CGPA
                    </span>
                    <label htmlFor="filter-min-cgpa" className="sr-only">
                      Minimum CGPA
                    </label>
                    <input
                      id="filter-min-cgpa"
                      type="text"
                      inputMode="decimal"
                      value={minCgpaInput}
                      onChange={(e) => setMinCgpaInput(e.target.value)}
                      placeholder="Min"
                      aria-label="Minimum CGPA"
                      className="w-16 rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-violet-600 focus:outline-2 focus:outline-violet-600"
                    />
                    <span className="text-slate-400">–</span>
                    <label htmlFor="filter-max-cgpa" className="sr-only">
                      Maximum CGPA
                    </label>
                    <input
                      id="filter-max-cgpa"
                      type="text"
                      inputMode="decimal"
                      value={maxCgpaInput}
                      onChange={(e) => setMaxCgpaInput(e.target.value)}
                      placeholder="Max"
                      aria-label="Maximum CGPA"
                      className="w-16 rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-violet-600 focus:outline-2 focus:outline-violet-600"
                    />
                    {(searchInput.trim() !== "" ||
                      departmentFilter !== "ALL" ||
                      minCgpaInput.trim() !== "" ||
                      maxCgpaInput.trim() !== "") && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchInput("");
                          setDebouncedSearch("");
                          setDepartmentFilter("ALL");
                          setMinCgpaInput("");
                          setMaxCgpaInput("");
                          setDebouncedMinCgpa("");
                          setDebouncedMaxCgpa("");
                          setCurrentPage(1);
                        }}
                        className="cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <form
                    onSubmit={handleLookupSubmit}
                    className="flex items-center gap-2"
                  >
                    <label htmlFor="lookup-id" className="sr-only">
                      Lookup student by ID
                    </label>
                    <input
                      id="lookup-id"
                      type="text"
                      inputMode="numeric"
                      value={lookupIdInput}
                      onChange={(e) => setLookupIdInput(e.target.value)}
                      placeholder="Lookup ID (e.g. 1001)"
                      className="w-40 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-2 focus:outline-violet-600"
                    />
                    <button
                      type="submit"
                      disabled={isLookingUp}
                      className="whitespace-nowrap rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2 text-sm font-medium text-violet-800 transition hover:bg-violet-100 disabled:opacity-60 cursor-pointer"
                    >
                      {isLookingUp ? "Finding..." : "Find ID"}
                    </button>
                  </form>
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  <div className="flex items-center gap-3">
                    <span className="whitespace-nowrap text-sm text-slate-500">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={isLoadingList}
                      onClick={() => void loadStudents()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                    >
                      <svg
                        className={`h-4 w-4 ${isLoadingList ? "animate-spin" : ""}`}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                        <path d="M3 3v5h5" />
                        <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                        <path d="M16 16h5v5" />
                      </svg>
                      <span>Refresh</span>
                    </button>
                  </div>
                  <p className="rounded-full border border-slate-200 bg-slate-50 px-3 py-0.5 text-xs font-medium text-slate-500">
                    Total:{" "}
                    <span className="font-semibold text-slate-900">
                      {pagination.total.toLocaleString()} students
                    </span>
                  </p>
                </div>
              </div>
            </search>

            <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
              <div
                tabIndex={0}
                role="region"
                aria-label="Student Records table"
                className="sleek-scroll max-h-[540px] overflow-auto scroll-smooth"
              >
                <table className="min-w-full border-separate border-spacing-0 text-left text-sm">
                  <thead>
                    <tr className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <th
                        scope="col"
                        className="sticky top-0 whitespace-nowrap border-b border-slate-200 bg-slate-50 px-3.5 py-3"
                      >
                        <button
                          type="button"
                          onClick={() => handleSort("studentId")}
                          className="inline-flex cursor-pointer items-center gap-1 hover:text-slate-900"
                        >
                          <span>Student ID</span>
                          {sortBy === "studentId" && (
                            <span aria-hidden="true">
                              {sortOrder === "asc" ? "↑" : "↓"}
                            </span>
                          )}
                        </button>
                      </th>
                      <th
                        scope="col"
                        className="sticky top-0 whitespace-nowrap border-b border-slate-200 bg-slate-50 px-3.5 py-3"
                      >
                        <button
                          type="button"
                          onClick={() => handleSort("name")}
                          className="inline-flex cursor-pointer items-center gap-1 hover:text-slate-900"
                        >
                          <span>Name</span>
                          {sortBy === "name" && (
                            <span aria-hidden="true">
                              {sortOrder === "asc" ? "↑" : "↓"}
                            </span>
                          )}
                        </button>
                      </th>
                      <th
                        scope="col"
                        className="sticky top-0 whitespace-nowrap border-b border-slate-200 bg-slate-50 px-3.5 py-3"
                      >
                        <button
                          type="button"
                          onClick={() => handleSort("department")}
                          className="inline-flex cursor-pointer items-center gap-1 hover:text-slate-900"
                        >
                          <span>Department</span>
                          {sortBy === "department" && (
                            <span aria-hidden="true">
                              {sortOrder === "asc" ? "↑" : "↓"}
                            </span>
                          )}
                        </button>
                      </th>
                      <th
                        scope="col"
                        className="sticky top-0 whitespace-nowrap border-b border-slate-200 bg-slate-50 px-3.5 py-3"
                      >
                        <button
                          type="button"
                          onClick={() => handleSort("semester")}
                          className="inline-flex cursor-pointer items-center gap-1 hover:text-slate-900"
                        >
                          <span>Semester</span>
                          {sortBy === "semester" && (
                            <span aria-hidden="true">
                              {sortOrder === "asc" ? "↑" : "↓"}
                            </span>
                          )}
                        </button>
                      </th>
                      <th
                        scope="col"
                        className="sticky top-0 whitespace-nowrap border-b border-slate-200 bg-slate-50 px-3.5 py-3"
                      >
                        Email
                      </th>
                      <th
                        scope="col"
                        className="sticky top-0 whitespace-nowrap border-b border-slate-200 bg-slate-50 px-3.5 py-3"
                      >
                        <button
                          type="button"
                          onClick={() => handleSort("cgpa")}
                          className="inline-flex cursor-pointer items-center gap-1 hover:text-slate-900"
                        >
                          <span>CGPA</span>
                          {sortBy === "cgpa" && (
                            <span aria-hidden="true">
                              {sortOrder === "asc" ? "↑" : "↓"}
                            </span>
                          )}
                        </button>
                      </th>
                      <th
                        scope="col"
                        className="sticky top-0 whitespace-nowrap border-b border-slate-200 bg-slate-50 px-3.5 py-3 text-right"
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {isLoadingList && students.length === 0 ? (
                      Array.from({ length: 6 }).map((_, idx) => (
                        <tr key={idx}>
                          <td colSpan={7} className="px-5 py-4">
                            <div className="h-5 w-full animate-pulse rounded bg-slate-100" />
                          </td>
                        </tr>
                      ))
                    ) : students.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-5 py-12 text-center text-slate-500"
                        >
                          {connectionLost
                            ? "Unable to display records while disconnected."
                            : "No student records match the current search or filter."}
                        </td>
                      </tr>
                    ) : (
                      students.map((student) => (
                        <tr
                          key={student.studentId}
                          className="transition-all duration-150 hover:bg-violet-50/45"
                        >
                          <td className="whitespace-nowrap border-b border-slate-100 px-3.5 py-3 font-mono text-sm font-medium text-slate-700">
                            {student.studentId}
                          </td>
                          <td className="whitespace-nowrap border-b border-slate-100 px-3.5 py-3 font-medium text-slate-900">
                            {student.name}
                          </td>
                          <td className="whitespace-nowrap border-b border-slate-100 px-3.5 py-3">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getDepartmentBadgeClasses(
                                student.department
                              )}`}
                            >
                              {student.department}
                            </span>
                          </td>
                          <td className="whitespace-nowrap border-b border-slate-100 px-3.5 py-3 text-slate-700">
                            {student.semester}
                          </td>
                          <td className="max-w-[210px] truncate border-b border-slate-100 px-3.5 py-3 text-slate-600" title={student.email}>
                            {student.email}
                          </td>
                          <td className="whitespace-nowrap border-b border-slate-100 px-3.5 py-3 font-mono font-medium text-slate-900">
                            {Number(student.cgpa).toFixed(2)}
                          </td>
                          <td className="whitespace-nowrap border-b border-slate-100 px-3.5 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleViewStudent(student.studentId)
                                }
                                disabled={loadingProfileId === student.studentId}
                                aria-label={`View ${student.name}`}
                                title="View student details"
                                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 cursor-pointer"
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

                              <button
                                type="button"
                                onClick={() => handleOpenEdit(student)}
                                aria-label={`Edit ${student.name}`}
                                title="Edit student"
                                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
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
                                  <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                                  <path d="m15 5 4 4" />
                                </svg>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleRequestDelete(student)}
                                aria-label={`Delete ${student.name}`}
                                title="Delete student"
                                className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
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
                                  <path d="M3 6h18" />
                                  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                                  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                                </svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 bg-white px-5 py-3.5 text-sm">
                <div className="flex flex-wrap items-center gap-4">
                  <p className="text-slate-500">
                    Showing{" "}
                    <span className="font-medium text-slate-900">
                      {rangeStart}–{rangeEnd}
                    </span>{" "}
                    of{" "}
                    <span className="font-medium text-slate-900">
                      {pagination.total.toLocaleString()}
                    </span>{" "}
                    students
                  </p>

                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <label htmlFor="page-size-select">Rows:</label>
                    <select
                      id="page-size-select"
                      value={pageSize}
                      onChange={(e) => {
                        setPageSize(Number(e.target.value));
                        setCurrentPage(1);
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-violet-600 focus:outline-2 focus:outline-violet-600"
                    >
                      {PAGE_SIZE_OPTIONS.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <nav aria-label="Pagination" className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentPage <= 1 || isLoadingList}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    Previous
                  </button>

                  {pageNumbers.map((item, idx) =>
                    item === "..." ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-2 text-slate-400"
                      >
                        ...
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        disabled={isLoadingList}
                        onClick={() => setCurrentPage(item)}
                        aria-current={
                          item === pagination.page ? "page" : undefined
                        }
                        className={`min-w-8 rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                          item === pagination.page
                            ? "bg-violet-600 text-white shadow-xs"
                            : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    disabled={
                      currentPage >= pagination.totalPages || isLoadingList
                    }
                    onClick={() =>
                      setCurrentPage((p) =>
                        Math.min(pagination.totalPages, p + 1)
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    Next
                  </button>
                </nav>
              </div>
            </div>
          </section>
        )}
      </main>

      <StudentFormModal
        key={`${formModal.mode}-${formModal.student?.studentId ?? "new"}-${formModal.open}`}
        open={formModal.open}
        mode={formModal.mode}
        initialStudent={formModal.student}
        departments={managedDepartments}
        onClose={() =>
          setFormModal({ open: false, mode: "add", student: null })
        }
        onOpenDepartments={() => setDepartmentsOpen(true)}
        onSubmit={handleSaveStudent}
        onSwitchToEdit={(student) =>
          setFormModal({ open: true, mode: "edit", student })
        }
      />

      <DepartmentsDrawer
        open={departmentsOpen}
        departments={managedDepartments}
        onClose={() => setDepartmentsOpen(false)}
        onDepartmentsChanged={loadDepartments}
      />

      <DeleteConfirmModal
        student={deleteTarget}
        isDeleting={isDeleting}
        errorMessage={deleteError}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      <EditStudentLookupModal
        key={String(editLookupOpen)}
        open={editLookupOpen}
        onClose={() => setEditLookupOpen(false)}
        onStudentFound={(student) => {
          setEditLookupOpen(false);
          handleOpenEdit(student);
        }}
      />
        </div>
      </div>
    </div>
  );
}
