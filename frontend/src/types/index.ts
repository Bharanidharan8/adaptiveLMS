export type UserRole =
  | 'student'
  | 'intern'
  | 'educator'
  | 'ldm'
  | 'sme'
  | 'regional_manager';

export type ProgramTrack = 'BCAP' | 'CRT';

export type RequestPriority = 'low' | 'medium' | 'high';

export type CourseRequestStatus = 'pending' | 'approved' | 'delivered' | 'rejected';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type BatchStatus = 'upcoming' | 'active' | 'completed' | 'archived';

export type SubmissionStatus = 'passed' | 'failed' | 'pending';

export type ErrorType =
  | 'SyntaxError'
  | 'LogicError'
  | 'Timeout'
  | 'RuntimeError'
  | 'TypeError'
  | 'IndentationError'
  | (string & {});

export type AlertSeverity = 'low' | 'medium' | 'high';

export type AlertStatus = 'open' | 'acknowledged' | 'resolved';

// 1. users
export interface User {
  id: number | string;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

// 2. batches
export interface Batch {
  id: number | string;
  name: string;
  educator_id: number | string | null;
  course_id: number | string | null;
  region: string;
  start_date: string;
  end_date: string;
  status: BatchStatus;
  // Optional enriched fields returned by joined backend endpoints
  educator_name?: string;
  course_title?: string;
  student_count?: number;
  avg_progress?: number;
  open_alerts_count?: number;
}

// 3. batch_students
export interface BatchStudent {
  id: number | string;
  batch_id: number | string;
  student_id: number | string;
  enrolled_at: string;
  progress_percent: number;
  // Optional enriched fields
  student_name?: string;
  student_email?: string;
  batch_name?: string;
  submissions_count?: number;
  passed_labs_count?: number;
  open_alerts_count?: number;
}

// 4. courses
export interface Course {
  id: number | string;
  title: string;
  description: string;
  difficulty: Difficulty;
  created_by: number | string | null;
  is_published: boolean;
  // Optional enriched fields
  created_at?: string;
  creator_name?: string;
  lab_count?: number;
  enrolled_count?: number;
  progress_percent?: number;
}

// 5. lab_problems
export interface LabProblem {
  id: number | string;
  course_id: number | string;
  title: string;
  description: string;
  difficulty: Difficulty;
  starter_code: string;
  expected_output: string;
  adaptive_hints: string[];
  created_by: number | string | null;
  // Optional enriched fields
  course_title?: string;
  latest_status?: SubmissionStatus | 'unattempted';
  attempts_count?: number;
  error_count?: number;
  language?: string;
  topic_tag?: string;
  test_cases?: LabTestCase[];
}

export interface LabTestCase {
  input: string;
  expected_output: string;
  description?: string;
  is_hidden?: boolean;
}

// 6. submissions
export interface Submission {
  id: number | string;
  student_id: number | string;
  lab_problem_id: number | string;
  code: string;
  status: SubmissionStatus;
  score: number | null;
  feedback: string | null;
  submitted_at: string;
  // Optional enriched fields
  student_name?: string;
  student_email?: string;
  lab_title?: string;
  course_title?: string;
  batch_name?: string;
}

// 7. error_diagnostic_events
export interface ErrorDiagnosticEvent {
  id: number | string;
  submission_id: number | string | null;
  student_id: number | string;
  lab_problem_id: number | string;
  error_type: ErrorType;
  error_message: string;
  hint_shown: string | null;
  detected_at: string;
  // Optional enriched fields
  student_name?: string;
  lab_title?: string;
  course_title?: string;
}

// 8. escalation_alerts
export interface EscalationAlert {
  id: number | string;
  student_id: number | string;
  batch_id: number | string | null;
  lab_problem_id: number | string | null;
  reason: string;
  severity: AlertSeverity;
  status: AlertStatus;
  resolved_by: number | string | null;
  created_at: string;
  // Optional enriched fields
  student_name?: string;
  batch_name?: string;
  region?: string;
  lab_title?: string;
  resolver_name?: string;
  note?: string | null;
  resolved_at?: string | null;
}

// API payloads & responses
export interface HealthDbResponse {
  status: string;
  tables: string[];
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface CourseCreatePayload {
  title: string;
  description: string;
  difficulty: Difficulty;
  is_published: boolean;
}

export type CourseUpdatePayload = Partial<CourseCreatePayload>;

export interface BatchCreatePayload {
  name: string;
  educator_id?: number | string | null;
  course_id?: number | string | null;
  region: string;
  start_date: string;
  end_date: string;
  status?: BatchStatus;
}

export interface BatchStudentEnrollPayload {
  student_id?: number | string;
  student_email?: string;
}

export interface LabCreatePayload {
  course_id: number | string;
  title: string;
  description: string;
  difficulty: Difficulty;
  starter_code: string;
  expected_output: string;
  adaptive_hints: string[];
  test_cases?: LabTestCase[];
  language?: string;
  topic_tag?: string;
}

export type LabUpdatePayload = Partial<LabCreatePayload>;

export interface SubmissionCreatePayload {
  lab_problem_id: number | string;
  code: string;
}

export interface SubmissionUpdatePayload {
  status?: SubmissionStatus;
  score?: number | null;
  feedback?: string | null;
}

export interface SubmissionCreateResponse extends Submission {
  diagnostic_event?: ErrorDiagnosticEvent | null;
}

export interface AlertUpdatePayload {
  status: AlertStatus;
  note?: string;
}

export interface DiagnosticsAnalytics {
  total_events: number;
  by_error_type: { error_type: string; count: number; percentage?: number }[];
  by_lab: {
    lab_problem_id: number | string;
    lab_title: string;
    count: number;
    top_error_type?: string;
  }[];
  over_time: { date: string; count: number }[];
  hint_effectiveness_percent?: number | null;
}

export type ExecuteLanguage =
  | 'python'
  | 'javascript'
  | 'typescript'
  | 'java'
  | 'c'
  | 'cpp'
  | 'sql'
  | 'bash';

export interface ExecuteRequest {
  language: ExecuteLanguage;
  code: string;
  stdin?: string;
}

export interface ExecuteResponse {
  language: string;
  stdout: string;
  stderr: string;
  exit_code: number;
  execution_time_ms: number;
  timed_out: boolean;
}

// LDM → SME Course Requests (BCAP / CRT Programs)
export interface CourseRequest {
  id: number | string;
  topic: string;
  program: ProgramTrack;
  target_batch: string;
  priority: RequestPriority;
  status: CourseRequestStatus;
  notes?: string | null;
  requested_by?: number | string | null;
  requested_by_name?: string | null;
  assigned_course_id?: number | string | null;
  assigned_course_title?: string | null;
  created_at: string;
}

export interface CourseRequestCreatePayload {
  topic: string;
  program: ProgramTrack;
  target_batch: string;
  priority: RequestPriority;
  notes?: string;
}

export interface CourseRequestUpdatePayload {
  status: CourseRequestStatus;
  assigned_course_id?: number | string | null;
  notes?: string;
}

// Intern Trainer Profile & Promotion Lifecycle
export interface InternProfile {
  id: number | string;
  name: string;
  email: string;
  role: 'intern' | 'educator';
  mentor_name?: string | null;
  allotted_courses: {
    id: number | string;
    title: string;
    progress_percent: number;
  }[];
  promoted_at?: string | null;
  created_at: string;
}

export interface InternPromoteResponse {
  user: User;
  preserved_courses_count: number;
  message: string;
}
