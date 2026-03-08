/**
 * Student TypeScript types for mobile app
 * Based on backend Student model and API responses
 */

import type { File, Class, ClassSummary, Branch, Vehicle } from "./instructor";

// ============================================
// ENUMS & STATUSES
// ============================================

/**
 * Student status enum values matching backend Prisma schema
 */
export enum StudentStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  QUIT = "QUIT",
  TRANSFERRED_OUT = "TRANSFERRED_OUT",
  TRANSFERRED_IN = "TRANSFERRED_IN",
  COMPLETED = "COMPLETED",
  SUSPENDED = "SUSPENDED",
  ARCHIVED = "ARCHIVED",
}

/**
 * Student status as string union type (for flexibility)
 */
export type StudentStatusType = keyof typeof StudentStatus | `${StudentStatus}`;

/**
 * Issue type enum values matching backend Prisma schema
 */
export type IssueType =
  | "FIRST_ISSUE"
  | "EXTENSION"
  | "CONVERSION"
  | "REISSUANCE"
  | "SCHOOL_TRANSFER"
  | "CLASS_UPGRADE"
  | "KEY_NUMBER"
  | "RENEWAL"
  | "PROFESSIONAL_QUALIFICATION";

/**
 * Reissuance sub-type enum
 */
export type ReissuanceSubType =
  | "COURT_REVOCATION"
  | "ADMINISTRATIVE_REVOCATION"
  | "VOLUNTARY_SURRENDER";

/**
 * Key number type enum
 */
export type KeyNumberType = "B196" | "B96";

/**
 * Professional qualification type enum
 */
export type ProfessionalQualificationType = "INITIAL_QUALIFICATION" | "REFRESHER";

/**
 * Document status
 */
export type DocumentStatus =
  | "DRAFT"
  | "GENERATED"
  | "SIGNED"
  | "COMPLETED"
  | "ARCHIVED"
  | "EXPIRED";

/**
 * Training progress status
 */
export type TrainingProgressStatus = "IN_PROGRESS" | "COMPLETED" | "PAUSED";

// ============================================
// STUDENT PROGRESS (from /students/:id/progress endpoint)
// ============================================

/**
 * Training hours type enum matching backend
 */
export type TrainingHoursType =
  | "THEORY"
  | "PRACTICAL"
  | "SPECIAL_HIGHWAY"
  | "SPECIAL_RURAL"
  | "SPECIAL_NIGHT"
  | "SIMULATOR"
  | "BASIC_DRIVING_TASK"
  | "PRACTICE_TYPE1"
  | "PRACTICE_TYPE2"
  | "MANUAL_TRANSMISSION"
  | "MANUAL_COMPETENCY"
  | "TEST_DRIVE"
  | "OBSERVATION"
  | "PRACTICAL_EXERCISE"
  | "EXAM_DRIVE"
  | "OTHER"
  | "MISSED_LESSON";

/**
 * Skill status for progress tracking
 */
export type SkillStatus = "mastered" | "in_progress" | "needs_practice" | "not_started";

/**
 * Milestone type
 */
export type MilestoneType =
  | "first_lesson"
  | "first_highway"
  | "first_night"
  | "first_rural"
  | "theory_complete"
  | "hours_milestone";

/**
 * Milestone icon type
 */
export type MilestoneIconType = "car" | "highway" | "moon" | "tree" | "book" | "trophy";

/**
 * Skill progress data
 */
export interface SkillProgress {
  id: string;
  type: TrainingHoursType;
  name: string; // Translation key
  progress: number;
  status: SkillStatus;
  completedHours: number;
  requiredHours: number;
}

/**
 * Milestone data
 */
export interface Milestone {
  id: string;
  type: MilestoneType;
  titleKey: string; // Translation key
  messageKey: string; // Translation key
  completedAt: string;
  iconType: MilestoneIconType;
}

/**
 * Focus area data (skills that need practice)
 */
export interface FocusArea {
  id: string;
  type: TrainingHoursType;
  name: string; // Translation key
  progress: number;
  remainingHours: number;
}

/**
 * Complete student progress data from API
 */
export interface StudentProgressData {
  studentId: string;
  studentName: string;
  // Overall stats
  overallProgress: number;
  drivingHours: number;
  lessonsCompleted: number;
  skillsMastered: number;
  examReadiness: number;
  // Detailed data
  skills: SkillProgress[];
  milestones: Milestone[];
  focusAreas: FocusArea[];
}

/**
 * Student progress API response
 */
export interface GetStudentProgressResponse {
  success: boolean;
  message: string;
  data: StudentProgressData;
}

// ============================================
// RELATED ENTITIES
// ============================================

/**
 * Payment method for student
 */
export interface StudentPaymentMethod {
  id: string;
  name: string;
  type: string;
  is_default?: boolean;
}

/**
 * Benefactor (sponsor/payer)
 */
export interface Benefactor {
  id: string;
  first_name: string;
  last_name: string;
  email?: string;
  telephone?: string;
  relationship?: string;
  branch?: Branch;
}

/**
 * TÜV (Technical Inspection Association)
 */
export interface Tuv {
  id: string;
  name: string;
  address?: string;
  city?: string;
}

/**
 * Training course
 */
export interface TrainingCourse {
  id: string;
  name: string;
  start_date: string;
  end_date?: string;
  status: string;
}

/**
 * Training invoice
 */
export interface TrainingInvoice {
  id: string;
  invoice_number: string;
  amount: number;
  status: string;
  created_at: string;
  paid_at?: string;
}

/**
 * Credit transaction
 */
export interface CreditTransaction {
  id: string;
  amount: number;
  type: string;
  description?: string;
  created_at: string;
}

/**
 * Training progress for a class
 * Each entry can represent a specific training type (e.g., THEORY, PRACTICAL, HIGHWAY)
 */
export interface TrainingProgress {
  id: string;
  class_id: string;
  class?: ClassSummary;
  /** Training type (e.g., THEORY, PRACTICAL, SPECIAL_HIGHWAY) */
  type?: TrainingHoursType | string;
  mandatory_hours: number;
  completed_hours: number;
  theory_hours_completed?: number;
  theory_hours_required?: number;
  practical_hours_completed?: number;
  practical_hours_required?: number;
  special_hours_completed?: number;
  special_hours_required?: number;
  status: TrainingProgressStatus;
  created_at: string;
  updated_at?: string;
  /** Whether this progress entry is archived */
  archived_at?: string | null;
}

/**
 * Test planner entry
 */
export interface TestPlanner {
  id: string;
  type: string;
  date: string;
  status: string;
  result?: string;
  notes?: string;
}

/**
 * Student compliance document
 */
export interface StudentComplianceDocument {
  id: string;
  template_id: string;
  document_type: string;
  status: DocumentStatus;
  file?: File;
  signed_at?: string;
  created_at: string;
}

/**
 * Day enum values from database
 */
export type DayEnum =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY";

/**
 * Instructor availability slot
 */
export interface InstructorAvailability {
  id: string;
  day: DayEnum;
  from_time: string;
  till_time: string;
  is_available: boolean;
}

/**
 * Driving instructor (for student context - dashboard and detail views)
 */
export interface StudentInstructor {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  telephone: string;
  image?: File;
  status: string;
  /** License classes the instructor teaches (e.g., ["B", "BE", "B96"]) */
  training_classes?: string[];
  /** Bio/description text */
  additional_info?: string | null;
  /** When the instructor became active */
  active_since?: string | null;
  /** Classes assigned to instructor */
  classes?: Array<{ id: string; name: string }>;
  /** Weekly availability schedule */
  availability?: InstructorAvailability[];
  /** Branch the instructor belongs to */
  branch?: Branch;
}

/**
 * Training appointment status
 */
export type TrainingAppointmentStatus =
  | "PLANNED"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

/**
 * Cancellation request status
 */
export type CancellationRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

/**
 * Lesson type (practical and theory driving lessons)
 */
export type LessonType =
  | "NORMAL"
  | "NIGHT"
  | "HIGHWAY"
  | "OVERLAND"
  | "SPECIAL"
  | "EXAM"
  | "THEORY";

/**
 * Cancellation request
 */
export interface CancellationRequest {
  id: string;
  status: CancellationRequestStatus;
  requested_at: string;
}

/**
 * Booking request
 */
export interface BookingRequest {
  id: string;
  status: string;
  rejection_reason_enum?: string;
  rejection_reason?: string;
}

/**
 * Training appointment (lesson)
 */
export interface StudentAppointment {
  id: string;
  type: string;
  start: string;
  end: string;
  instructor_id?: string;
  instructor?: StudentInstructor;
  vehicle_id?: string;
  vehicle?: Vehicle;
  class_id: string;
  class?: ClassSummary;
  status: string;
  notes?: string;
  is_paid: boolean;
  created_at: string;
}

/**
 * Student lesson (from /students/:id/lessons endpoint)
 * More detailed than StudentAppointment
 */
export interface StudentLesson {
  id: string;
  type: LessonType | string;
  status: TrainingAppointmentStatus;
  start: string;
  end: string;
  duration_minutes: number;
  instructor: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    telephone: string | null;
  } | null;
  class: {
    id: string;
    name: string;
  } | null;
  vehicle: {
    id: string;
    name: string;
    license_plate: string | null;
    transmission?: string;
    color?: string;
    brand?: string;
    model?: string;
  } | null;
  pickup_location: string | null;
  notes: string | null;
  price: number;
  can_cancel_free: boolean;
  is_past: boolean;
  booking_request: BookingRequest | null;
  cancellation_request: CancellationRequest | null;
  /** Rating for this lesson (if already rated) */
  rating?: {
    id: string;
    rating: number;
    feedback: string | null;
    created_at: string;
  } | null;
}

/**
 * Student lessons API response
 */
export interface GetStudentLessonsResponse {
  success: boolean;
  data: StudentLesson[];
  meta: {
    total: number;
    upcoming_count: number;
    past_count: number;
    page: number;
    limit: number;
  };
}

/**
 * Student lessons query params
 */
export interface StudentLessonsQueryParams {
  status?: "upcoming" | "past" | "all";
  lesson_type?: string;
  class_id?: string;
  page?: number;
  limit?: number;
}

// ============================================
// STUDENT
// ============================================

/**
 * Full Student type with all relations
 */
export interface Student {
  // Basic information
  id: string;
  first_name: string;
  last_name: string;
  middle_name?: string;
  salutation?: string;
  title?: string;
  gender: string;
  birthday: string;

  // Contact information
  email: string;
  telephone: string;
  address: string;
  city: string;
  postcode: string;
  country?: string;

  // Additional personal info
  citizenship?: string;
  place_of_birth?: string;
  visual_aid?: boolean;
  languages?: string[];
  extra_personal_info?: string;
  extra_training_info?: string;

  // Guardian information (required for minors under 18)
  guardian_name?: string;
  guardian_phone?: string;
  guardian_email?: string;
  guardian_relationship?: string;
  // Second guardian (optional, for joint custody)
  second_guardian_name?: string;
  second_guardian_phone?: string;
  second_guardian_relationship?: string;

  // Administrative info
  status: StudentStatus | StudentStatusType | string;
  issue_type?: IssueType;
  test_center?: string;
  return_number?: string;
  booking_restricted: boolean;
  restriction_reason?: string;

  // Registration type-specific fields
  reissuance_sub_type?: ReissuanceSubType;
  sperrfrist_end?: string;
  mpu_required?: boolean;
  mpu_completed_at?: string;
  revocation_date?: string;
  revocation_authority?: string;
  previous_school_name?: string;
  previous_school_city?: string;
  transfer_certificate_date?: string;
  transfer_certificate_file_id?: string;
  previous_application_ref?: string;
  upgrade_from_class_id?: string;
  upgrade_holding_since?: string;
  upgrade_qualifies_short?: boolean;
  key_number_type?: KeyNumberType;
  renewal_expiry_date?: string;
  prof_qual_type?: ProfessionalQualificationType;
  prof_qual_modules_completed?: number;

  // Financial info
  balance: number;
  paid: number;
  to_pay: number;
  last_transaction_at?: string;

  // Dates
  registered_at?: string;
  registration_date?: string;
  application_date?: string;
  expiration_date?: string;
  created_at: string;
  updated_at?: string;
  deleted_at?: string;
  archived_at?: string;

  // Foreign keys
  branch_id?: string;
  price_list_id?: string;
  image_id?: string;
  userId?: string;

  // Relations (populated by backend)
  branch?: Branch;
  image?: File;
  classes?: Class[];
  driving_instructors?: StudentInstructor[];
  tuvs?: Tuv[];
  payment_methods?: StudentPaymentMethod[];
  benefactors?: Benefactor[];
  courses?: TrainingCourse[];
  invoices?: TrainingInvoice[];
  tests?: TestPlanner[];
  credit_transactions?: CreditTransaction[];
  trainings_progress?: TrainingProgress[];
  appointments?: StudentAppointment[];
  compliance_documents?: StudentComplianceDocument[];
}

/**
 * Simplified student for lists
 */
export interface StudentSummary {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  telephone: string;
  status: StudentStatus | StudentStatusType | string;
  image?: File;
  classes?: ClassSummary[];
}

/**
 * Student profile (for profile view)
 */
export interface StudentProfile extends Student {
  full_name: string;
  active_classes_count?: number;
  upcoming_appointments_count?: number;
  completed_lessons_count?: number;
}

// ============================================
// CREATE/UPDATE PAYLOADS
// ============================================

/**
 * Update student payload (mobile app - limited fields)
 */
export interface UpdateStudentInput {
  first_name?: string;
  last_name?: string;
  middle_name?: string;
  salutation?: string;
  gender?: string;
  birthday?: string;
  telephone?: string;
  address?: string;
  city?: string;
  postcode?: string;
  country?: string;
  citizenship?: string;
  place_of_birth?: string;
  visual_aid?: boolean;
  languages?: string[];
  extra_personal_info?: string;
  extra_training_info?: string;
}

// ============================================
// API RESPONSES
// ============================================

/**
 * Get student response
 */
export interface GetStudentResponse {
  success: boolean;
  data: Student;
  message?: string;
}

/**
 * Update student response
 */
export interface StudentMutationResponse {
  success: boolean;
  data: Student;
  message?: string;
}

/**
 * Get student instructors response
 */
export interface GetStudentInstructorsResponse {
  success: boolean;
  data: StudentInstructor[];
  message?: string;
}

/**
 * Get student classes response (with progress)
 */
export interface GetStudentClassesResponse {
  success: boolean;
  data: Array<Class & { progress?: TrainingProgress }>;
  message?: string;
}

// ============================================
// QUERY KEYS
// ============================================

/**
 * React Query keys for student data
 */
export const studentQueryKeys = {
  all: ["student"] as const,
  profile: (id: string) => [...studentQueryKeys.all, "profile", id] as const,
  classes: (id: string) => [...studentQueryKeys.all, "classes", id] as const,
  instructors: (id: string) => [...studentQueryKeys.all, "instructors", id] as const,
  appointments: (id: string) => [...studentQueryKeys.all, "appointments", id] as const,
  lessons: (id: string, params?: { status?: "upcoming" | "past" | "all"; lessonType?: string }) =>
    [
      ...studentQueryKeys.all,
      "lessons",
      id,
      params?.status || "all",
      params?.lessonType || "all",
    ] as const,
  theoryLessons: (id: string) => [...studentQueryKeys.all, "lessons", id, "all", "THEORY"] as const,
  progress: (id: string) => [...studentQueryKeys.all, "progress", id] as const,
  documents: (id: string) => [...studentQueryKeys.all, "documents", id] as const,
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Check if student is active
 */
export const isStudentActive = (student: Student): boolean => {
  return student.status === StudentStatus.ACTIVE && !student.deleted_at;
};

/**
 * Get student full name
 */
export const getStudentFullName = (student: Student): string => {
  const parts = [
    student.salutation,
    student.title,
    student.first_name,
    student.middle_name,
    student.last_name,
  ].filter(Boolean);

  return parts.join(" ");
};

/**
 * Get student initials
 */
export const getStudentInitials = (student: Student): string => {
  return `${student.first_name.charAt(0)}${student.last_name.charAt(0)}`.toUpperCase();
};

/**
 * Calculate overall progress percentage
 */
export const calculateOverallProgress = (progress: TrainingProgress[]): number => {
  if (!progress || progress.length === 0) return 0;

  const totalRequired = progress.reduce((acc, p) => acc + p.mandatory_hours, 0);
  const totalCompleted = progress.reduce((acc, p) => acc + p.completed_hours, 0);

  if (totalRequired === 0) return 0;
  return Math.round((totalCompleted / totalRequired) * 100);
};
