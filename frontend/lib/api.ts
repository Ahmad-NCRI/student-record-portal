import type {
  AuthUser,
  Department,
  FieldValidationError,
  HealthResponse,
  LoginResponse,
  SortField,
  SortOrder,
  Student,
  StudentListResponse,
  StudentPayload,
} from "./types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:5000/api";

export class ApiRequestError extends Error {
  status: number;
  details?: FieldValidationError[];

  constructor(
    message: string,
    status: number,
    details?: FieldValidationError[]
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.details = details;
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });

    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await response.json()
      : null;

    if (!response.ok) {
      const fallbackMsg =
        response.status >= 500
          ? "Service is temporarily unavailable. Please try again shortly."
          : `Request failed with status ${response.status}.`;
      const safeMessage =
        response.status >= 500
          ? fallbackMsg
          : (data && typeof data.error === "string" && data.error) ||
            fallbackMsg;
      const details = Array.isArray(data?.details) ? data.details : undefined;
      throw new ApiRequestError(safeMessage, response.status, details);
    }

    return data as T;
  } catch (err) {
    if (err instanceof ApiRequestError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiRequestError(
        "Request timed out while waiting for the server.",
        0
      );
    }
    throw new ApiRequestError(
      "Unable to reach the server. Please check your connection and try again.",
      0
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/health", { cache: "no-store" });
}

export async function fetchStudents(params: {
  search?: string;
  department?: string;
  minCgpa?: string;
  maxCgpa?: string;
  page?: number;
  limit?: number;
  sortBy?: SortField;
  sortOrder?: SortOrder;
}): Promise<StudentListResponse> {
  const query = new URLSearchParams();
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.department && params.department !== "ALL") {
    query.set("department", params.department);
  }
  if (params.minCgpa?.trim()) query.set("minCgpa", params.minCgpa.trim());
  if (params.maxCgpa?.trim()) query.set("maxCgpa", params.maxCgpa.trim());
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.sortBy) query.set("sortBy", params.sortBy);
  if (params.sortOrder) query.set("sortOrder", params.sortOrder);

  const qs = query.toString();
  return requestJson<StudentListResponse>(`/students${qs ? `?${qs}` : ""}`, {
    cache: "no-store",
  });
}

export async function fetchNextStudentId(): Promise<number> {
  const data = await requestJson<{ nextStudentId: number }>(
    "/students/next-id",
    { cache: "no-store" }
  );
  return data.nextStudentId;
}

export async function loginUser(payload: {
  email: string;
  password: string;
  keepSignedIn: boolean;
}): Promise<LoginResponse> {
  return requestJson<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchCurrentUser(
  token: string
): Promise<{ user: AuthUser }> {
  return requestJson<{ user: AuthUser }>("/auth/me", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });
}

export async function requestForgotPasswordCode(): Promise<{
  message: string;
}> {
  return requestJson<{ message: string }>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function verifyForgotPasswordCode(payload: {
  code: string;
}): Promise<{ verified: boolean; message: string; resetToken: string }> {
  return requestJson<{
    verified: boolean;
    message: string;
    resetToken: string;
  }>("/auth/verify-code", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function resetUserPassword(payload: {
  resetToken: string;
  newPassword: string;
}): Promise<{ message: string }> {
  return requestJson<{ message: string }>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchDepartments(): Promise<{
  departments: Department[];
}> {
  return requestJson<{ departments: Department[] }>("/departments", {
    cache: "no-store",
  });
}

export async function createDepartment(payload: {
  code: string;
  name: string;
}): Promise<{ message: string; department: Department }> {
  return requestJson<{ message: string; department: Department }>(
    "/departments",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function deleteDepartment(
  code: string
): Promise<{ message: string; code: string }> {
  return requestJson<{ message: string; code: string }>(
    `/departments/${encodeURIComponent(code)}`,
    {
      method: "DELETE",
    }
  );
}

export async function fetchStudentById(
  studentId: number
): Promise<{ student: Student }> {
  return requestJson<{ student: Student }>(`/students/${studentId}`, {
    cache: "no-store",
  });
}

export async function createStudent(
  payload: StudentPayload
): Promise<{ message: string; student: Student }> {
  return requestJson<{ message: string; student: Student }>("/students", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateStudent(
  studentId: number,
  payload: Omit<StudentPayload, "studentId">
): Promise<{ message: string; student: Student }> {
  return requestJson<{ message: string; student: Student }>(
    `/students/${studentId}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  );
}

export async function deleteStudent(
  studentId: number
): Promise<{ message: string; studentId: number }> {
  return requestJson<{ message: string; studentId: number }>(
    `/students/${studentId}`,
    {
      method: "DELETE",
    }
  );
}
