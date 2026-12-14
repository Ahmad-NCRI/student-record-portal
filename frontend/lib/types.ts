export interface Student {
  studentId: number;
  name: string;
  department: string;
  semester: number;
  email: string;
  cgpa: number;
}

export interface StudentPayload {
  studentId?: number;
  name: string;
  department: string;
  semester: number;
  email: string;
  cgpa: number;
}

export interface Department {
  code: string;
  name: string;
  studentCount: number;
}

export type SortField =
  | "studentId"
  | "name"
  | "department"
  | "semester"
  | "cgpa";

export type SortOrder = "asc" | "desc";

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface StudentListResponse {
  students: Student[];
  pagination: PaginationInfo;
  departments: string[];
}

export interface HealthResponse {
  status: "ok" | "degraded";
  api: string;
  mongodb: {
    connected: boolean;
    status: string;
    database: string;
    collection: string;
  };
  timestamp: string;
}

export interface FieldValidationError {
  field: string;
  message: string;
}

export interface AuthUser {
  email: string;
  name: string;
  role: string;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}
