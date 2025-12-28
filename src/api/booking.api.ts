/**
 * Booking API
 * Handles all booking-related API calls
 */

import { apiClient } from "./client";
import type {
  CreateBookingRequestInput,
  BookingRequest,
  GetBookingRequestsResponse,
  GetAvailableSlotsResponse,
  GetStudentLessonsResponse,
  GetStudentLessonsApiResponse,
  StudentLesson,
  CreateCancellationRequestInput,
  CancellationRequestResult,
  InstructorBookingRequest,
  GetInstructorBookingRequestsResponse,
  ApproveBookingRequestInput,
  RejectBookingRequestInput,
  CalculatePriceInput,
  CalculatePriceForStudentInput,
  PriceBreakdown,
  StudentBookingInfo,
  AvailableLessonTypeFromApi,
  CreateLessonOfferInput,
  LessonOffer,
  GetStudentLessonOffersResponse,
  DeclineLessonOfferInput,
} from "@/types/booking";

/**
 * Get available time slots for an instructor
 * @param instructorId - Instructor ID
 * @param startDate - Start date (ISO string)
 * @param endDate - End date (ISO string)
 * @returns Available slots grouped by day
 */
export const getAvailableSlots = async (
  instructorId: string,
  startDate: string,
  endDate: string
): Promise<GetAvailableSlotsResponse> => {
  const response = await apiClient.get<GetAvailableSlotsResponse>(
    `/fahrschule/instructors/${instructorId}/available-slots`,
    {
      params: { start_date: startDate, end_date: endDate },
    }
  );
  return response.data;
};

/**
 * Create a booking request
 * Student ID is inferred from the authenticated user's token
 * @param data - Booking request data
 * @returns Created booking request
 */
export const createBookingRequest = async (
  data: CreateBookingRequestInput
): Promise<{ data: BookingRequest; message: string }> => {
  const response = await apiClient.post<{ data: BookingRequest; message: string }>(
    `/fahrschule/booking-requests`,
    data
  );
  return response.data;
};

/**
 * Get booking requests
 * Student ID can be passed as a query param, otherwise returns based on authenticated user
 * @param params - Optional filters (student_id, status, page, limit)
 * @returns Booking requests with counts
 */
export const getBookingRequests = async (params?: {
  student_id?: string;
  status?: "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED" | "CANCELLED";
  page?: number;
  limit?: number;
}): Promise<GetBookingRequestsResponse> => {
  const response = await apiClient.get<GetBookingRequestsResponse>(`/fahrschule/booking-requests`, {
    params,
  });
  return response.data;
};

/**
 * Cancel a booking request
 * @param requestId - Booking request ID
 * @returns Success message
 */
export const cancelBookingRequest = async (requestId: string): Promise<{ message: string }> => {
  const response = await apiClient.patch<{ message: string }>(
    `/fahrschule/booking-requests/${requestId}/cancel`
  );
  return response.data;
};

/**
 * Get student's lessons (training appointments)
 * @param studentId - Student ID
 * @param params - Optional filters (status, lesson_type, page, limit)
 * @returns Student lessons with counts
 */
export const getStudentLessons = async (
  studentId: string,
  params?: {
    status?: "upcoming" | "past" | "all";
    lesson_type?: string;
    page?: number;
    limit?: number;
  }
): Promise<GetStudentLessonsResponse> => {
  const response = await apiClient.get<GetStudentLessonsApiResponse>(
    `/fahrschule/students/${studentId}/lessons`,
    { params }
  );
  // Normalize the response from backend structure to expected format
  return {
    data: response.data.data,
    total: response.data.meta.total,
    upcoming_count: response.data.meta.upcoming_count,
    past_count: response.data.meta.past_count,
  };
};

/**
 * Get a single lesson by ID
 * @param studentId - Student ID
 * @param lessonId - Lesson ID
 * @returns Single student lesson
 */
export const getStudentLesson = async (
  studentId: string,
  lessonId: string
): Promise<StudentLesson> => {
  const response = await apiClient.get<{ success: boolean; data: StudentLesson }>(
    `/fahrschule/students/${studentId}/lessons/${lessonId}`
  );
  return response.data.data;
};

/**
 * Request cancellation for a lesson
 * @param studentId - Student ID
 * @param data - Cancellation request data (includes appointment_id)
 * @returns Cancellation result
 */
export const requestLessonCancellation = async (
  studentId: string,
  data: CreateCancellationRequestInput
): Promise<CancellationRequestResult> => {
  const response = await apiClient.post<CancellationRequestResult>(
    `/fahrschule/students/${studentId}/lessons/${data.appointment_id}/cancel`,
    { reason: data.reason }
  );
  return response.data;
};

// ============================================
// INSTRUCTOR BOOKING REQUESTS
// ============================================

/**
 * Get instructor's booking requests
 * @param instructorId - Instructor ID
 * @param params - Optional filters (status, page, limit)
 * @returns Booking requests for the instructor
 */
export const getInstructorBookingRequests = async (
  instructorId: string,
  params?: {
    status?: "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED" | "CANCELLED";
    page?: number;
    limit?: number;
  }
): Promise<GetInstructorBookingRequestsResponse> => {
  const response = await apiClient.get<GetInstructorBookingRequestsResponse>(
    `/fahrschule/booking-requests`,
    { params: { instructor_id: instructorId, ...params } }
  );
  return response.data;
};

/**
 * Get pending requests count for instructor
 * @returns Count of pending requests
 */
export const getPendingRequestsCount = async (): Promise<{ count: number }> => {
  const response = await apiClient.get<{ success: boolean; data: { count: number } }>(
    `/fahrschule/booking-requests/pending-count`
  );
  return response.data.data;
};

/**
 * Approve a booking request (Instructor)
 * @param requestId - Booking request ID
 * @param data - Approval modifications
 * @returns Updated booking request
 */
export const approveBookingRequest = async (
  requestId: string,
  data: ApproveBookingRequestInput
): Promise<{ success: boolean; message: string; data: InstructorBookingRequest }> => {
  const response = await apiClient.patch<{
    success: boolean;
    message: string;
    data: InstructorBookingRequest;
  }>(`/fahrschule/booking-requests/${requestId}/approve`, data);
  return response.data;
};

/**
 * Reject a booking request (Instructor)
 * @param requestId - Booking request ID
 * @param data - Rejection data with enum reason and optional custom text
 * @returns Updated booking request
 */
export const rejectBookingRequest = async (
  requestId: string,
  data: RejectBookingRequestInput
): Promise<{ success: boolean; message: string; data: InstructorBookingRequest }> => {
  const response = await apiClient.patch<{
    success: boolean;
    message: string;
    data: InstructorBookingRequest;
  }>(`/fahrschule/booking-requests/${requestId}/reject`, data);
  return response.data;
};

// ============================================
// PRICING & STUDENT INFO
// ============================================

/**
 * Calculate price for a lesson booking (Student)
 * @param data - Lesson type and duration
 * @returns Price breakdown with unit price, total, and policy info
 */
export const calculatePrice = async (data: CalculatePriceInput): Promise<PriceBreakdown> => {
  const response = await apiClient.post<{ success: boolean; data: PriceBreakdown }>(
    `/fahrschule/booking-requests/calculate-price`,
    data
  );
  return response.data.data;
};

/**
 * Calculate price for a student's lesson (Instructor)
 * @param data - Student ID, lesson type and duration
 * @returns Price breakdown with unit price, total, and policy info
 */
export const calculatePriceForStudent = async (
  data: CalculatePriceForStudentInput
): Promise<PriceBreakdown> => {
  const response = await apiClient.post<{ success: boolean; data: PriceBreakdown }>(
    `/fahrschule/booking-requests/calculate-price-for-student`,
    data
  );
  return response.data.data;
};

/**
 * Get student booking info (restrictions, available classes)
 * Uses authenticated student's token
 * @returns Student booking info including restrictions and available classes
 */
export const getStudentBookingInfo = async (): Promise<StudentBookingInfo> => {
  const response = await apiClient.get<{ success: boolean; data: StudentBookingInfo }>(
    `/fahrschule/booking-requests/student-info`
  );
  return response.data.data;
};

/**
 * Get available lesson types for the student based on their price list
 * @param classId - Optional class ID to filter by
 * @returns Available lesson types with prices
 */
export const getAvailableLessonTypes = async (
  classId?: string
): Promise<AvailableLessonTypeFromApi[]> => {
  const response = await apiClient.get<{ success: boolean; data: AvailableLessonTypeFromApi[] }>(
    `/fahrschule/booking-requests/lesson-types`,
    { params: classId ? { class_id: classId } : undefined }
  );
  return response.data.data;
};

/**
 * Get available lesson types for a specific student (Instructor)
 * @param studentId - Student ID
 * @param classId - Optional class ID to filter by
 * @returns Available lesson types with prices
 */
export const getAvailableLessonTypesForStudent = async (
  studentId: string,
  classId?: string
): Promise<AvailableLessonTypeFromApi[]> => {
  const response = await apiClient.get<{ success: boolean; data: AvailableLessonTypeFromApi[] }>(
    `/fahrschule/booking-requests/lesson-types-for-student`,
    { params: { student_id: studentId, ...(classId ? { class_id: classId } : {}) } }
  );
  return response.data.data;
};

// ============================================
// LESSON OFFERS (Instructor-initiated)
// ============================================

/**
 * Create a lesson offer (Instructor)
 * @param data - Lesson offer data
 * @returns Created lesson offer
 */
export const createLessonOffer = async (
  data: CreateLessonOfferInput
): Promise<{ success: boolean; message: string; data: LessonOffer }> => {
  const response = await apiClient.post<{ success: boolean; message: string; data: LessonOffer }>(
    `/fahrschule/lesson-offers`,
    data
  );
  return response.data;
};

/**
 * Get lesson offers for the authenticated student
 * @returns Lesson offers with count
 */
export const getStudentLessonOffers = async (): Promise<GetStudentLessonOffersResponse> => {
  const response = await apiClient.get<GetStudentLessonOffersResponse>(`/fahrschule/lesson-offers`);
  return response.data;
};

/**
 * Get lesson offers count for the authenticated student
 * @returns Count of pending offers
 */
export const getStudentLessonOffersCount = async (): Promise<{ count: number }> => {
  const response = await apiClient.get<{ success: boolean; data: { count: number } }>(
    `/fahrschule/lesson-offers/count`
  );
  return response.data.data;
};

/**
 * Accept a lesson offer (Student)
 * @param offerId - Lesson offer ID
 * @returns Updated lesson offer
 */
export const acceptLessonOffer = async (
  offerId: string
): Promise<{ success: boolean; message: string; data: LessonOffer }> => {
  const response = await apiClient.patch<{ success: boolean; message: string; data: LessonOffer }>(
    `/fahrschule/lesson-offers/${offerId}/accept`
  );
  return response.data;
};

/**
 * Decline a lesson offer (Student)
 * @param offerId - Lesson offer ID
 * @param data - Optional decline reason
 * @returns Updated lesson offer
 */
export const declineLessonOffer = async (
  offerId: string,
  data?: DeclineLessonOfferInput
): Promise<{ success: boolean; message: string; data: LessonOffer }> => {
  const response = await apiClient.patch<{ success: boolean; message: string; data: LessonOffer }>(
    `/fahrschule/lesson-offers/${offerId}/decline`,
    data || {}
  );
  return response.data;
};

/**
 * Booking API endpoints object
 */
export const bookingApi = {
  /**
   * Get available time slots for an instructor
   */
  getAvailableSlots,

  /**
   * Create a booking request
   */
  createBookingRequest,

  /**
   * Get student's booking requests
   */
  getBookingRequests,

  /**
   * Cancel a booking request
   */
  cancelBookingRequest,

  /**
   * Get student's lessons
   */
  getStudentLessons,

  /**
   * Get a single lesson
   */
  getStudentLesson,

  /**
   * Request lesson cancellation
   */
  requestLessonCancellation,

  // Instructor endpoints
  /**
   * Get instructor's booking requests
   */
  getInstructorBookingRequests,

  /**
   * Get pending requests count
   */
  getPendingRequestsCount,

  /**
   * Approve a booking request
   */
  approveBookingRequest,

  /**
   * Reject a booking request
   */
  rejectBookingRequest,

  // Pricing endpoints
  /**
   * Calculate price for a lesson (student)
   */
  calculatePrice,

  /**
   * Calculate price for a student's lesson (instructor)
   */
  calculatePriceForStudent,

  /**
   * Get student booking info
   */
  getStudentBookingInfo,

  /**
   * Get available lesson types (student)
   */
  getAvailableLessonTypes,

  /**
   * Get available lesson types for a specific student (instructor)
   */
  getAvailableLessonTypesForStudent,

  // Lesson offer endpoints
  /**
   * Create a lesson offer (instructor)
   */
  createLessonOffer,

  /**
   * Get lesson offers (student)
   */
  getStudentLessonOffers,

  /**
   * Get lesson offers count (student)
   */
  getStudentLessonOffersCount,

  /**
   * Accept a lesson offer (student)
   */
  acceptLessonOffer,

  /**
   * Decline a lesson offer (student)
   */
  declineLessonOffer,
};
