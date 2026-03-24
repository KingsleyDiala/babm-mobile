/**
 * Instructor API
 * Handles all instructor-related API calls
 */

import {
  cacheDirectory,
  writeAsStringAsync,
  deleteAsync,
  EncodingType,
} from "expo-file-system/legacy";
import { apiClient } from "./client";
import type {
  Instructor,
  UpdateInstructorInput,
  Student,
  TrainingAppointment,
} from "@/types/instructor";

/**
 * Payment details for a Stripe payment
 */
export interface PaymentDetails {
  payment_type: "TAP_TO_PAY" | "ONLINE" | "CARD" | "SEPA" | string;
  payment_intent_id: string;
  paid_at: string | null;
  amount_paid: number | string;
}

/**
 * Instructor appointment with student and vehicle info
 */
export interface InstructorAppointment {
  id: string;
  type: string;
  start: string;
  end: string;
  student_id: string;
  instructor_id?: string;
  vehicle_id?: string;
  class_id: string;
  status: string;
  price?: number;
  units?: number;
  notes?: string;
  instructor_notes?: string;
  pickup_location?: string;
  is_paid: boolean;
  created_at: string;
  updated_at?: string;
  /** Signature file ID - indicates lesson has been signed */
  signature_id?: string | null;
  /** When the lesson was signed */
  signed_at?: string | null;
  /** Payment details if paid via Stripe (Tap to Pay, online, etc.) */
  payment_details?: PaymentDetails | null;
  student?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    telephone: string | null;
    image?: { url: string };
  };
  vehicle?: {
    id: string;
    name: string;
    license_plate: string | null;
    current_millage?: string;
  };
  class?: {
    id: string;
    name: string;
  };
  instructor?: {
    id: string;
    first_name: string;
    last_name: string;
  };
}

/**
 * Raw API response for instructor appointment (before transformation)
 * Includes booking_request with pickup_location
 */
interface RawInstructorAppointment extends Omit<InstructorAppointment, "pickup_location"> {
  booking_request?: {
    id: string;
    status: string;
    pickup_location?: string;
  };
}

/**
 * Exam types
 */
export type ExamType = "THEORY" | "PRACTICAL";

/**
 * Exam result types
 */
export type ExamResult = "PASSED" | "FAILED";

/**
 * Student exam record
 */
export interface StudentExam {
  id: string;
  exam_type: ExamType;
  result: ExamResult | null;
  scheduled_date: string;
  actual_date: string | null;
  attempt_number: number;
}

/**
 * Instructor student with progress info
 */
export interface InstructorStudent extends Omit<Student, "classes"> {
  training_appointments?: TrainingAppointment[];
  next_appointment?: TrainingAppointment | null;
  completed_hours?: number;
  total_hours?: number;
  /** Selected class ID for booking (set by UI when student has multiple classes) */
  class_id?: string;
  /** Student's branch ID */
  branch_id?: string;
  /** All classes the student is enrolled in */
  classes?: Array<{
    id: string;
    name: string;
    description?: string;
    category?: string;
    is_active?: boolean;
  }>;
  /** Student's balance (negative = owes money, positive = credit) */
  balance?: string | number | null;
  /** Student's exam records (theory and practical) */
  exams?: StudentExam[];
}

/**
 * Get instructor profile by ID
 * @param id - Instructor ID
 * @returns Full instructor profile with related data
 */
export const getInstructorProfile = async (id: string): Promise<Instructor> => {
  const response = await apiClient.get<Instructor>(`/fahrschule/instructors/${id}`);
  return response.data;
};

/**
 * Update instructor profile
 * @param id - Instructor ID
 * @param data - Updated instructor data
 * @returns Updated instructor profile
 */
export const updateInstructorProfile = async (
  id: string,
  data: UpdateInstructorInput
): Promise<Instructor> => {
  const response = await apiClient.patch<Instructor>(`/fahrschule/instructors/${id}`, data);
  return response.data;
};

/**
 * Image file data from image picker
 */
export interface ImagePickerFile {
  uri: string;
  name: string;
  type: string;
}

/**
 * Update instructor profile image
 * @param id - Instructor ID
 * @param image - Image file from picker (uri, name, type)
 * @returns Updated instructor profile
 */
export const updateInstructorProfileImage = async (
  id: string,
  image: ImagePickerFile
): Promise<Instructor> => {
  const formData = new FormData();
  formData.append("new_image", {
    uri: image.uri,
    name: image.name,
    type: image.type,
  } as unknown as Blob);

  const response = await apiClient.patch<Instructor>(`/fahrschule/instructors/${id}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

/**
 * Get instructor appointments (lessons/training appointments)
 * @param instructorId - Instructor ID
 * @param params - Optional filters
 * @returns List of appointments
 */
export const getInstructorAppointments = async (
  instructorId: string,
  params?: {
    start?: string;
    end?: string;
    vehicle_id?: string;
    student_id?: string;
    class_id?: string;
    limit?: number;
  }
): Promise<InstructorAppointment[]> => {
  const response = await apiClient.get<RawInstructorAppointment[]>(
    `/fahrschule/instructors/appointments/${instructorId}`,
    { params }
  );

  // Transform response: extract pickup_location from booking_request
  return response.data.map((appointment) => {
    const { booking_request, ...rest } = appointment;
    return {
      ...rest,
      pickup_location: booking_request?.pickup_location || undefined,
    };
  });
};

/**
 * Get instructor's students list
 * From the instructor profile with students relation
 * @param instructorId - Instructor ID
 * @returns List of students with classes array and auto-selected class_id if single class
 */
export const getInstructorStudents = async (instructorId: string): Promise<InstructorStudent[]> => {
  const response = await apiClient.get<Instructor>(`/fahrschule/instructors/${instructorId}`);
  const students = response.data.students || [];

  // Transform students to include class_id (auto-select if single class)
  return students.map((student) => {
    const classes = student.classes || [];
    // Auto-select class_id only if student has exactly one class
    const classId = classes.length === 1 ? classes[0]?.id : undefined;
    return {
      ...student,
      classes,
      class_id: classId,
    } as InstructorStudent;
  });
};

/**
 * Instructor API endpoints object
 */
/**
 * Input for completing an appointment
 */
export interface CompleteAppointmentInput {
  /** End-of-lesson mileage (optional) */
  vehicle_mileage?: string;
  /** Instructor notes/remarks (optional) */
  instructor_notes?: string;
  /** Signature image as base64 data URI */
  signatureBase64: string;
  /** Stripe payment intent ID for payment reconciliation (optional) */
  paymentIntentId?: string;
}

/**
 * Complete a driving appointment
 * Marks the appointment as COMPLETED with signature
 * @param appointmentId - The appointment ID to complete
 * @param data - Completion data including mileage, notes, and signature
 * @returns Updated appointment
 */
export const completeAppointment = async (
  appointmentId: string,
  data: CompleteAppointmentInput
): Promise<{ message: string; data: InstructorAppointment }> => {
  // Create FormData for multipart upload with signature file
  const formData = new FormData();

  // Add status
  formData.append("status", "COMPLETED");

  // Add optional fields
  if (data.vehicle_mileage) {
    formData.append("vehicle_mileage", data.vehicle_mileage);
  }
  if (data.instructor_notes) {
    formData.append("instructor_notes", data.instructor_notes);
  }
  if (data.paymentIntentId) {
    formData.append("payment_intent_id", data.paymentIntentId);
  }

  // Handle signature data URI - React Native needs actual file paths, not data URIs
  // We write the signature to a temp file first, then upload from there
  const signatureUri = data.signatureBase64;
  const isSvg = signatureUri.startsWith("data:image/svg+xml");

  // Generate unique temp file path
  const tempFileName = `signature_${Date.now()}.${isSvg ? "svg" : "png"}`;
  const tempFilePath = `${cacheDirectory}${tempFileName}`;

  try {
    if (isSvg) {
      // Extract SVG content from data URI and decode
      // Format: data:image/svg+xml;charset=utf-8,<url-encoded-svg>
      const svgContent = decodeURIComponent(signatureUri.split(",")[1] || "");

      // Write SVG to temp file
      await writeAsStringAsync(tempFilePath, svgContent, {
        encoding: EncodingType.UTF8,
      });

      // React Native FormData needs file:// prefix for file URIs
      const fileUri = tempFilePath.startsWith("file://") ? tempFilePath : `file://${tempFilePath}`;

      formData.append("signature", {
        uri: fileUri,
        type: "image/svg+xml",
        name: "signature.svg",
      } as unknown as Blob);
    } else {
      // For base64 PNG, extract and write to file
      const base64Data = signatureUri.split(",")[1] || signatureUri;

      await writeAsStringAsync(tempFilePath, base64Data, {
        encoding: EncodingType.Base64,
      });

      // React Native FormData needs file:// prefix for file URIs
      const fileUri = tempFilePath.startsWith("file://") ? tempFilePath : `file://${tempFilePath}`;

      formData.append("signature", {
        uri: fileUri,
        type: "image/png",
        name: "signature.png",
      } as unknown as Blob);
    }

    const response = await apiClient.post<{ message: string; data: InstructorAppointment }>(
      `/fahrschule/appointments/practical/${appointmentId}`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        // Use shorter timeout for completion API to provide faster feedback
        // Default is 30s but we want errors to show quickly
        timeout: 15000,
      }
    );

    return response.data;
  } finally {
    // Clean up temp file
    try {
      await deleteAsync(tempFilePath, { idempotent: true });
    } catch {
      // Ignore cleanup errors
    }
  }
};

/**
 * Input for cancelling an appointment
 */
export interface CancelAppointmentInput {
  /** Cancellation reason (optional) */
  reason?: string;
}

/**
 * Cancel a driving appointment
 * Marks the appointment as CANCELLED
 * @param appointmentId - The appointment ID to cancel
 * @param data - Optional cancellation data
 * @returns Updated appointment
 */
export const cancelAppointment = async (
  appointmentId: string,
  data?: CancelAppointmentInput
): Promise<{ message: string; data: InstructorAppointment }> => {
  const formData = new FormData();
  formData.append("status", "CANCELLED");

  if (data?.reason) {
    formData.append("instructor_notes", data.reason);
  }

  const response = await apiClient.post<{ message: string; data: InstructorAppointment }>(
    `/fahrschule/appointments/practical/${appointmentId}`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return response.data;
};

// ============================================================================
// Appointment Action Functions (New Routes)
// ============================================================================

/**
 * Start a driving lesson
 * Marks the appointment as IN_PROGRESS
 * Can only be called 15 minutes before scheduled start time
 * @param appointmentId - The appointment ID to start
 * @returns Updated appointment
 */
export const startLesson = async (
  appointmentId: string
): Promise<{ success: boolean; message: string; appointment: InstructorAppointment }> => {
  const response = await apiClient.patch<{
    success: boolean;
    message: string;
    appointment: InstructorAppointment;
  }>(`/fahrschule/appointments/${appointmentId}/start`);
  return response.data;
};

/**
 * Complete a driving lesson (new route)
 * Marks the appointment as COMPLETED
 * Can only be called when lesson is IN_PROGRESS
 * @param appointmentId - The appointment ID to complete
 * @param notes - Optional instructor notes
 * @returns Updated appointment
 */
export const completeLessonAction = async (
  appointmentId: string,
  notes?: string
): Promise<{ success: boolean; message: string; appointment: InstructorAppointment }> => {
  const response = await apiClient.patch<{
    success: boolean;
    message: string;
    appointment: InstructorAppointment;
  }>(`/fahrschule/appointments/${appointmentId}/complete`, { notes });
  return response.data;
};

/**
 * Mark student as no-show
 * Marks the appointment as NO_SHOW and applies any configured fee
 * Can only be called when lesson is IN_PROGRESS
 * @param appointmentId - The appointment ID
 * @param notes - Optional notes about the no-show
 * @returns Updated appointment
 */
export const markNoShow = async (
  appointmentId: string,
  notes?: string
): Promise<{ success: boolean; message: string; appointment: InstructorAppointment }> => {
  const response = await apiClient.patch<{
    success: boolean;
    message: string;
    appointment: InstructorAppointment;
  }>(`/fahrschule/appointments/${appointmentId}/no-show`, { notes });
  return response.data;
};

/**
 * Cancel a driving appointment (new route)
 * Can be called by instructor for PLANNED or IN_PROGRESS appointments
 * Applies late cancellation fee if within 24h of start time
 * @param appointmentId - The appointment ID to cancel
 * @param reason - Optional cancellation reason
 * @returns Updated appointment with fee info if applicable
 */
export const cancelLessonAction = async (
  appointmentId: string,
  reason?: string
): Promise<{
  success: boolean;
  message: string;
  appointment: InstructorAppointment;
  isLateCancellation?: boolean;
  feePercent?: number;
  refundAmount?: string;
}> => {
  const response = await apiClient.delete<{
    success: boolean;
    message: string;
    appointment: InstructorAppointment;
    isLateCancellation?: boolean;
    feePercent?: number;
    refundAmount?: string;
  }>(`/fahrschule/appointments/${appointmentId}/cancel`, {
    data: { reason },
  });
  return response.data;
};

/**
 * Input for creating a reschedule request
 */
export interface CreateRescheduleRequestInput {
  /** The appointment ID to reschedule */
  appointment_id: string;
  /** New start time in ISO format */
  proposed_start: string;
  /** New end time in ISO format */
  proposed_end: string;
  /** Reschedule notes (optional) */
  notes?: string;
}

/**
 * Reschedule request response from the API
 */
export interface RescheduleRequestResponse {
  id: string;
  status: string;
  student_id: string;
  instructor_id: string;
  requested_start: string;
  requested_end: string;
  original_start: string;
  original_end: string;
  original_appointment_id: string;
  expires_at: string;
  is_reschedule: boolean;
  created_at: string;
}

/**
 * Create a reschedule request (Instructor action)
 * Creates a pending request that the student must approve/reject
 * @param data - Reschedule request data
 * @returns Created reschedule request
 */
export const createRescheduleRequest = async (
  data: CreateRescheduleRequestInput
): Promise<{ success: boolean; message: string; data: RescheduleRequestResponse }> => {
  const response = await apiClient.post<{
    success: boolean;
    message: string;
    data: RescheduleRequestResponse;
  }>("/fahrschule/booking-requests/reschedule", data);
  return response.data;
};

/**
 * Withdraw a reschedule request (Instructor action)
 * Cancels a pending reschedule request
 * @param requestId - The reschedule request ID to withdraw
 * @returns Updated request
 */
export const withdrawRescheduleRequest = async (
  requestId: string
): Promise<{ success: boolean; message: string; data: RescheduleRequestResponse }> => {
  const response = await apiClient.patch<{
    success: boolean;
    message: string;
    data: RescheduleRequestResponse;
  }>(`/fahrschule/booking-requests/${requestId}/withdraw-reschedule`);
  return response.data;
};

/**
 * Check if an appointment has an existing successful Stripe payment
 */
export const checkAppointmentPaymentStatus = async (
  appointmentId: string
): Promise<{ isPaid: boolean; paymentIntentId?: string }> => {
  try {
    const response = await apiClient.get<{
      success: boolean;
      data: { isPaid: boolean; paymentIntentId?: string };
    }>(`/stripe/appointments/${appointmentId}/payment-status`);
    return response.data.data;
  } catch {
    return { isPaid: false };
  }
};

export const instructorApi = {
  /**
   * Get instructor profile by ID
   */
  getInstructorProfile,

  /**
   * Update instructor profile
   */
  updateInstructorProfile,

  /**
   * Update instructor profile image
   */
  updateInstructorProfileImage,

  /**
   * Complete a driving appointment (legacy - uses FormData)
   */
  completeAppointment,

  /**
   * Cancel a driving appointment (legacy - uses FormData)
   */
  cancelAppointment,

  /**
   * Start a driving lesson (new route)
   */
  startLesson,

  /**
   * Complete a driving lesson (new route - simpler, no signature)
   */
  completeLessonAction,

  /**
   * Mark student as no-show
   */
  markNoShow,

  /**
   * Cancel a driving lesson (new route - with fee handling)
   */
  cancelLessonAction,

  /**
   * Create a reschedule request (requires student approval)
   */
  createRescheduleRequest,

  /**
   * Withdraw a reschedule request
   */
  withdrawRescheduleRequest,

  /**
   * Get instructor availability for a specific date
   */
  getAvailability: (instructorId: string, date: string) =>
    apiClient.get(`/fahrschule/instructors/availability/times/${instructorId}`, {
      params: { date },
    }),

  /**
   * Get instructor availability days
   */
  getAvailabilityDays: (instructorId: string) =>
    apiClient.get(`/fahrschule/instructors/availability/days/${instructorId}`),

  /**
   * Get instructor appointments
   */
  getAppointments: getInstructorAppointments,

  /**
   * Get instructor students
   */
  getStudents: getInstructorStudents,

  /**
   * Get available vehicles for instructor
   */
  getAvailableVehicles: (instructorId: string, start: string, end: string) =>
    apiClient.get(`/fahrschule/instructors/vehicles/availability/${instructorId}`, {
      params: { start, end },
    }),

  /**
   * Get instructor success rate (practical exam pass rate)
   */
  getSuccessRate: (instructorId: string) =>
    apiClient.get<InstructorSuccessRateResponse>(
      `/fahrschule/instructors/${instructorId}/success-rate`
    ),
};

/**
 * Success rate response from API
 */
export interface InstructorSuccessRateResponse {
  success: boolean;
  data: {
    success_rate: number | null;
    total_practical_exams: number;
    passed_exams: number;
    failed_exams: number;
    cancelled_exams: number;
    students_examined: number;
  };
}

/**
 * Get instructor success rate
 * @param instructorId - Instructor ID
 * @returns Success rate data
 */
export const getInstructorSuccessRate = async (
  instructorId: string
): Promise<InstructorSuccessRateResponse["data"]> => {
  const response = await apiClient.get<InstructorSuccessRateResponse>(
    `/fahrschule/instructors/${instructorId}/success-rate`
  );
  return response.data.data;
};

// ============================================================================
// Instructor Student Notes API
// ============================================================================

import type {
  GetStudentNotesResponse,
  GetStudentNotesCountResponse,
  GetNoteResponse,
  CreateNoteResponse,
  UpdateNoteResponse,
  DeleteNoteResponse,
  CreateNoteInput,
  UpdateNoteInput,
  InstructorStudentNote,
} from "@/types/instructor-note";

/**
 * Get all notes for a student
 * @param instructorId - Instructor ID (for route)
 * @param studentId - Student ID
 * @returns List of notes with instructor info
 */
export const getStudentNotes = async (
  instructorId: string,
  studentId: string
): Promise<InstructorStudentNote[]> => {
  const response = await apiClient.get<GetStudentNotesResponse>(
    `/fahrschule/instructors/${instructorId}/students/${studentId}/notes`
  );
  return response.data.data;
};

/**
 * Get count of notes for a student
 * @param instructorId - Instructor ID (for route)
 * @param studentId - Student ID
 * @returns Note count
 */
export const getStudentNotesCount = async (
  instructorId: string,
  studentId: string
): Promise<number> => {
  const response = await apiClient.get<GetStudentNotesCountResponse>(
    `/fahrschule/instructors/${instructorId}/students/${studentId}/notes/count`
  );
  return response.data.data.count;
};

/**
 * Get a single note by ID
 * @param instructorId - Instructor ID (for route)
 * @param studentId - Student ID
 * @param noteId - Note ID
 * @returns Single note with instructor info
 */
export const getNoteById = async (
  instructorId: string,
  studentId: string,
  noteId: string
): Promise<InstructorStudentNote> => {
  const response = await apiClient.get<GetNoteResponse>(
    `/fahrschule/instructors/${instructorId}/students/${studentId}/notes/${noteId}`
  );
  return response.data.data;
};

/**
 * Create a new note for a student
 * @param instructorId - Instructor ID (for route)
 * @param studentId - Student ID
 * @param data - Note content
 * @returns Created note with instructor info
 */
export const createStudentNote = async (
  instructorId: string,
  studentId: string,
  data: CreateNoteInput
): Promise<{ message: string; note: InstructorStudentNote }> => {
  const response = await apiClient.post<CreateNoteResponse>(
    `/fahrschule/instructors/${instructorId}/students/${studentId}/notes`,
    data
  );
  return { message: response.data.message, note: response.data.data };
};

/**
 * Update an existing note
 * @param instructorId - Instructor ID (for route)
 * @param studentId - Student ID
 * @param noteId - Note ID
 * @param data - Updated content
 * @returns Updated note with instructor info
 */
export const updateStudentNote = async (
  instructorId: string,
  studentId: string,
  noteId: string,
  data: UpdateNoteInput
): Promise<{ message: string; note: InstructorStudentNote }> => {
  const response = await apiClient.patch<UpdateNoteResponse>(
    `/fahrschule/instructors/${instructorId}/students/${studentId}/notes/${noteId}`,
    data
  );
  return { message: response.data.message, note: response.data.data };
};

/**
 * Delete a note (soft delete)
 * @param instructorId - Instructor ID (for route)
 * @param studentId - Student ID
 * @param noteId - Note ID
 * @returns Success message
 */
export const deleteStudentNote = async (
  instructorId: string,
  studentId: string,
  noteId: string
): Promise<string> => {
  const response = await apiClient.delete<DeleteNoteResponse>(
    `/fahrschule/instructors/${instructorId}/students/${studentId}/notes/${noteId}`
  );
  return response.data.message;
};

// ============================================================================
// Student Transfer Request API
// ============================================================================

/**
 * Student transfer request counts for dashboard display
 */
export interface StudentRequestCounts {
  /** Incoming requests (from other instructors wanting your students) */
  incoming: {
    pending: number;
    total: number;
  };
  /** Outgoing requests (you requesting other instructors' students) */
  outgoing: {
    pending: number;
    total: number;
  };
}

/**
 * Get student transfer request counts for an instructor
 * Used for dashboard badges and counts
 * @param instructorId - Instructor ID
 * @returns Counts for incoming and outgoing student transfer requests
 */
export const getStudentRequestCounts = async (
  instructorId: string
): Promise<StudentRequestCounts> => {
  const response = await apiClient.get<{ success: boolean; data: StudentRequestCounts }>(
    `/fahrschule/instructors/${instructorId}/student-requests/counts`
  );
  return response.data.data;
};

// ============================================================================
// Instructor Theory Lessons API
// ============================================================================

/**
 * Instructor theory lesson with attendance summary
 */
export interface InstructorTheoryLesson {
  id: string;
  description: string | null;
  start: string;
  end: string;
  status: string;
  chapters: Array<{ id: string; name: string }>;
  class: { id: string; name: string } | null;
  is_past: boolean;
  attendance_summary: {
    total: number;
    present: number;
    absent: number;
    excused: number;
    pending: number;
    signed: number;
  };
}

/**
 * Response shape for instructor theory lessons
 */
export interface InstructorTheoryLessonsResponse {
  data: InstructorTheoryLesson[];
  meta: {
    total: number;
    upcoming_count: number;
    past_count: number;
    page: number;
    limit: number;
  };
}

/**
 * Get instructor's theory lessons
 * @param instructorId - Instructor ID
 * @param params - Optional filters (status, page, limit)
 * @returns Theory lessons with attendance summaries
 */
export const getInstructorTheoryLessons = async (
  instructorId: string,
  params?: { status?: string; page?: number; limit?: number }
): Promise<InstructorTheoryLessonsResponse> => {
  const response = await apiClient.get<InstructorTheoryLessonsResponse>(
    `/fahrschule/lessons/instructor-theory/${instructorId}`,
    { params }
  );
  return response.data;
};

/**
 * Full lesson detail for instructor view
 * Uses the generic lesson detail endpoint which returns all relations
 */
export interface InstructorLessonDetail {
  id: string;
  description: string | null;
  start: string;
  end: string;
  status: string;
  instructor: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    telephone: string;
    image: { url: string } | null;
  };
  chapters: Array<{ id: string; name: string; description: string | null }>;
  training_course: {
    id: string;
    name: string;
    classes: Array<{ id: string; name: string }>;
  };
  attendances: Array<{
    id: string;
    status: string;
    signature_id: string | null;
    student: {
      id: string;
      first_name: string;
      last_name: string;
      image: { url: string } | null;
    };
  }>;
}

/**
 * Get a single lesson detail for instructor view
 * @param lessonId - Lesson ID
 * @returns Full lesson detail with attendances, chapters, and training course
 */
export const getInstructorLessonDetail = async (
  lessonId: string
): Promise<InstructorLessonDetail> => {
  const response = await apiClient.get(`/fahrschule/lessons/${lessonId}`);
  return response.data?.data || response.data;
};
