import type {
  AlertUpdatePayload,
  AuthResponse,
  Batch,
  BatchCreatePayload,
  BatchStudent,
  BatchStudentEnrollPayload,
  Course,
  CourseCreatePayload,
  CourseRequest,
  CourseRequestCreatePayload,
  CourseRequestUpdatePayload,
  CourseUpdatePayload,
  DiagnosticsAnalytics,
  ErrorDiagnosticEvent,
  EscalationAlert,
  ExecuteRequest,
  ExecuteResponse,
  HealthDbResponse,
  InternProfile,
  InternPromoteResponse,
  LabCreatePayload,
  LabProblem,
  LabUpdatePayload,
  LoginPayload,
  RegisterPayload,
  Submission,
  SubmissionCreatePayload,
  SubmissionCreateResponse,
  SubmissionUpdatePayload,
  User,
} from '@/types';
import { TOKEN_STORAGE_KEY } from './constants';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://127.0.0.1:8000';

export class ApiError extends Error {
  status: number;
  code: 'NETWORK' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION' | 'SERVER' | 'UNKNOWN';
  detail?: unknown;

  constructor(
    message: string,
    status: number,
    code: ApiError['code'],
    detail?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function buildQuery(params?: Record<string, string | number | boolean | undefined | null>): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const str = search.toString();
  return str ? `?${str}` : '';
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback;
  const record = payload as Record<string, unknown>;
  if (typeof record.detail === 'string') return record.detail;
  if (Array.isArray(record.detail) && record.detail.length > 0) {
    const first = record.detail[0] as Record<string, unknown>;
    if (typeof first?.msg === 'string') return first.msg;
  }
  if (typeof record.message === 'string') return record.message;
  if (typeof record.error === 'string') return record.error;
  return fallback;
}

function mapStatusToCode(status: number): ApiError['code'] {
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 400 || status === 422) return 'VALIDATION';
  if (status >= 500) return 'SERVER';
  return 'UNKNOWN';
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipAuth?: boolean;
  skipUnauthorizedRedirect?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, skipAuth = false, skipUnauthorizedRedirect = false, ...rest } = options;

  const requestHeaders = new Headers(headers);
  if (body !== undefined && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json');
  }
  if (!requestHeaders.has('Accept')) {
    requestHeaders.set('Accept', 'application/json');
  }

  if (!skipAuth) {
    const token = getStoredToken();
    if (token) {
      requestHeaders.set('Authorization', `Bearer ${token}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Network error';
    throw new ApiError(
      `Unable to reach the API server at ${API_BASE_URL}. Please ensure the FastAPI backend is running. (${reason})`,
      0,
      'NETWORK',
      err
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  let data: unknown = null;
  if (response.status !== 204) {
    if (isJson) {
      try {
        data = await response.json();
      } catch {
        data = null;
      }
    } else {
      try {
        const text = await response.text();
        data = text ? { detail: text } : null;
      } catch {
        data = null;
      }
    }
  }

  if (!response.ok) {
    const code = mapStatusToCode(response.status);
    const defaultMsg =
      response.status === 404
        ? `Endpoint ${path} was not found on the backend (404).`
        : response.status === 401
          ? 'Your session has expired or credentials are invalid.'
          : response.status === 403
            ? 'You do not have permission to perform this action.'
            : `Request failed with status ${response.status}.`;
    const message = extractErrorMessage(data, defaultMsg);

    if (response.status === 401 && !skipUnauthorizedRedirect && unauthorizedHandler) {
      unauthorizedHandler();
    }

    throw new ApiError(message, response.status, code, data);
  }

  return data as T;
}

export function getErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}

export const api = {
  // Health
  health: {
    db: () => request<HealthDbResponse>('/health/db', { skipAuth: true }),
  },

  // Auth
  auth: {
    register: (payload: RegisterPayload) =>
      request<AuthResponse>('/auth/register', {
        method: 'POST',
        body: payload,
        skipAuth: true,
        skipUnauthorizedRedirect: true,
      }),
    login: (payload: LoginPayload) =>
      request<AuthResponse>('/auth/login', {
        method: 'POST',
        body: payload,
        skipAuth: true,
        skipUnauthorizedRedirect: true,
      }),
    me: () => request<User>('/auth/me'),
  },

  // Courses
  courses: {
    list: (params?: { difficulty?: string; is_published?: boolean; search?: string }) =>
      request<Course[]>(`/courses${buildQuery(params)}`),
    create: (payload: CourseCreatePayload) =>
      request<Course>('/courses', { method: 'POST', body: payload }),
    update: (id: number | string, payload: CourseUpdatePayload) =>
      request<Course>(`/courses/${encodeURIComponent(String(id))}`, {
        method: 'PUT',
        body: payload,
      }),
    remove: (id: number | string) =>
      request<void>(`/courses/${encodeURIComponent(String(id))}`, { method: 'DELETE' }),
  },

  // Batches
  batches: {
    list: (params?: { region?: string; status?: string; course_id?: number | string }) =>
      request<Batch[]>(`/batches${buildQuery(params)}`),
    create: (payload: BatchCreatePayload) =>
      request<Batch>('/batches', { method: 'POST', body: payload }),
    listStudents: (batchId: number | string) =>
      request<BatchStudent[]>(`/batches/${encodeURIComponent(String(batchId))}/students`),
    enrollStudent: (batchId: number | string, payload: BatchStudentEnrollPayload) =>
      request<BatchStudent>(`/batches/${encodeURIComponent(String(batchId))}/students`, {
        method: 'POST',
        body: payload,
      }),
  },

  // Lab Problems
  labs: {
    list: (params?: { course_id?: number | string; difficulty?: string; search?: string }) =>
      request<LabProblem[]>(`/labs${buildQuery(params)}`),
    get: (id: number | string) =>
      request<LabProblem>(`/labs/${encodeURIComponent(String(id))}`),
    create: (payload: LabCreatePayload) =>
      request<LabProblem>('/labs', { method: 'POST', body: payload }),
    update: (id: number | string, payload: LabUpdatePayload) =>
      request<LabProblem>(`/labs/${encodeURIComponent(String(id))}`, {
        method: 'PUT',
        body: payload,
      }),
    remove: (id: number | string) =>
      request<void>(`/labs/${encodeURIComponent(String(id))}`, { method: 'DELETE' }),
  },

  // Submissions
  submissions: {
    list: (params?: {
      student_id?: number | string;
      lab_problem_id?: number | string;
      status?: string;
    }) => request<Submission[]>(`/submissions${buildQuery(params)}`),
    get: (id: number | string) =>
      request<Submission>(`/submissions/${encodeURIComponent(String(id))}`),
    create: (payload: SubmissionCreatePayload) =>
      request<SubmissionCreateResponse>('/submissions', { method: 'POST', body: payload }),
    update: (id: number | string, payload: SubmissionUpdatePayload) =>
      request<Submission>(`/submissions/${encodeURIComponent(String(id))}`, {
        method: 'PATCH',
        body: payload,
      }),
  },

  // Diagnostics
  diagnostics: {
    list: (params?: {
      student_id?: number | string;
      lab_problem_id?: number | string;
      submission_id?: number | string;
      error_type?: string;
    }) => request<ErrorDiagnosticEvent[]>(`/diagnostics${buildQuery(params)}`),
    analytics: (params?: { course_id?: number | string; lab_problem_id?: number | string }) =>
      request<DiagnosticsAnalytics>(`/diagnostics/analytics${buildQuery(params)}`),
  },

  // Escalation Alerts
  alerts: {
    list: (params?: {
      severity?: string;
      status?: string;
      batch_id?: number | string;
      region?: string;
    }) => request<EscalationAlert[]>(`/alerts${buildQuery(params)}`),
    update: (id: number | string, payload: AlertUpdatePayload) =>
      request<EscalationAlert>(`/alerts/${encodeURIComponent(String(id))}`, {
        method: 'PATCH',
        body: payload,
      }),
  },

  // Standalone multi-language code execution
  execute: {
    run: (payload: ExecuteRequest) =>
      request<ExecuteResponse>('/execute', { method: 'POST', body: payload }),
  },

  // LDM → SME Course Requests (BCAP / CRT)
  courseRequests: {
    list: (params?: { program?: string; status?: string; priority?: string }) =>
      request<CourseRequest[]>(`/course-requests${buildQuery(params)}`),
    create: (payload: CourseRequestCreatePayload) =>
      request<CourseRequest>('/course-requests', { method: 'POST', body: payload }),
    update: (id: number | string, payload: CourseRequestUpdatePayload) =>
      request<CourseRequest>(`/course-requests/${encodeURIComponent(String(id))}`, {
        method: 'PATCH',
        body: payload,
      }),
  },

  // Intern Trainer Lifecycle & Promotion to Educator
  interns: {
    list: () => request<InternProfile[]>('/interns'),
    allotCourse: (internId: number | string, courseId: number | string) =>
      request<InternProfile>(`/interns/${encodeURIComponent(String(internId))}/courses`, {
        method: 'POST',
        body: { course_id: courseId },
      }),
    promoteToEducator: (internId: number | string) =>
      request<InternPromoteResponse>(
        `/interns/${encodeURIComponent(String(internId))}/promote`,
        { method: 'POST' }
      ),
  },
};
