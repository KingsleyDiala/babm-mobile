/**
 * Instructor API
 * Handles all instructor-related API calls
 */

import { apiClient } from "./client";
import type {
  Instructor,
  UpdateInstructorInput,
  Student,
  TrainingAppointment,
} from "@/types/instructor";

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
 * Instructor student with progress info
 */
export interface InstructorStudent extends Omit<Student, "classes"> {
  training_appointments?: TrainingAppointment[];
  next_appointment?: TrainingAppointment | null;
  completed_hours?: number;
  total_hours?: number;
  /** Selected class ID for booking (set by UI when student has multiple classes) */
  class_id?: string;
  /** All classes the student is enrolled in */
  classes?: Array<{
    id: string;
    name: string;
    description?: string;
    category?: string;
    is_active?: boolean;
  }>;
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

  // Convert base64 to blob and append as file
  // The base64 string should be in format: "data:image/png;base64,..."
  const base64Data = data.signatureBase64.split(",")[1] || data.signatureBase64;
  formData.append("signature", {
    uri: `data:image/png;base64,${base64Data}`,
    type: "image/png",
    name: "signature.png",
  } as unknown as Blob);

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
