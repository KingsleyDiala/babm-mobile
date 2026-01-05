/**
 * Booking API
 *
 * Handles all booking-related API calls including:
 * - Available slots retrieval
 * - Booking request management (student and instructor)
 * - Lesson management
 * - Pricing calculations
 * - Lesson offers (instructor-initiated bookings)
 *
 * @module api/booking
 */

import { apiClient } from "./client";
import { routes, type ApiResponse, type ApiMutationResponse, type PaginationParams } from "./types";
import type {
  CreateBookingRequestInput,
  BookingRequest,
  GetBookingRequestsResponse,
  GetAvailableSlotsResponse,
  GetStudentLessonsResponse,
  GetStudentLessonsApiResponse,
  StudentLesson,
  StudentTheoryLesson,
  GetStudentTheoryLessonsApiResponse,
  GetStudentTheoryLessonsResponse,
  GetStudentTheoryLessonDetailApiResponse,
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
  GetInstructorLessonOffersResponse,
  BookingRequestStatus,
} from "@/types/booking";

// ============================================
// TYPE DEFINITIONS
// ============================================

/**
 * Booking request status filter options.
 */
type BookingStatusFilter = "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED" | "CANCELLED";

/**
 * Lesson status filter options.
 */
type LessonStatusFilter = "upcoming" | "past" | "all";

/**
 * Parameters for filtering booking requests.
 */
interface BookingRequestParams extends PaginationParams {
  /** Filter by student ID */
  student_id?: string;
  /** Filter by status */
  status?: BookingStatusFilter;
}

/**
 * Parameters for filtering student lessons.
 */
interface StudentLessonParams extends PaginationParams {
  /** Filter by status (upcoming/past/all) */
  status?: LessonStatusFilter;
  /** Filter by lesson type */
  lesson_type?: string;
  /** Filter by class ID */
  class_id?: string;
}

/**
 * Parameters for filtering theory lessons.
 */
interface TheoryLessonParams extends PaginationParams {
  /** Filter by status (upcoming/past/all) */
  status?: LessonStatusFilter;
  /** Filter by class ID */
  class_id?: string;
}

/**
 * Parameters for filtering instructor booking requests.
 */
interface InstructorBookingRequestParams extends PaginationParams {
  /** Filter by status */
  status?: BookingStatusFilter;
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Build student lesson route.
 */
const studentLessonsRoute = (studentId: string): string =>
  routes.fahrschule.studentResource(studentId, "lessons");

/**
 * Build student lesson detail route.
 */
const studentLessonRoute = (studentId: string, lessonId: string): string =>
  routes.fahrschule.studentSubResource(studentId, "lessons", lessonId);

// ============================================
// AVAILABLE SLOTS
// ============================================

/**
 * Retrieves available time slots for an instructor within a date range.
 * Slots are grouped by day and exclude already booked times.
 *
 * @param instructorId - The instructor's unique identifier
 * @param startDate - Start date (ISO string, YYYY-MM-DD)
 * @param endDate - End date (ISO string, YYYY-MM-DD)
 * @returns Available slots grouped by day
 *
 * @example
 * ```typescript
 * const slots = await getAvailableSlots(
 *   "instructor-123",
 *   "2024-01-15",
 *   "2024-01-21"
 * );
 *
 * slots.data.forEach(day => {
 *   console.log(`${day.date}: ${day.slots.length} slots available`);
 * });
 * ```
 */
export async function getAvailableSlots(
  instructorId: string,
  startDate: string,
  endDate: string
): Promise<GetAvailableSlotsResponse> {
  const response = await apiClient.get<GetAvailableSlotsResponse>(
    routes.fahrschule.instructorResource(instructorId, "available-slots"),
    { params: { start_date: startDate, end_date: endDate } }
  );
  return response.data;
}

// ============================================
// BOOKING REQUESTS (STUDENT)
// ============================================

/**
 * Creates a new booking request from a student.
 * The student ID is inferred from the authenticated user's token.
 *
 * @param data - Booking request data including instructor, time, and lesson type
 * @returns Created booking request with confirmation message
 *
 * @example
 * ```typescript
 * const result = await createBookingRequest({
 *   instructor_id: "instructor-123",
 *   start_time: "2024-01-15T14:00:00Z",
 *   end_time: "2024-01-15T15:30:00Z",
 *   lesson_type: "NORMAL",
 *   class_id: "class-456"
 * });
 *
 * console.log(result.message); // "Buchungsanfrage erstellt"
 * ```
 */
export async function createBookingRequest(
  data: CreateBookingRequestInput
): Promise<ApiMutationResponse<BookingRequest>> {
  const response = await apiClient.post<ApiMutationResponse<BookingRequest>>(
    routes.fahrschule.bookingRequests,
    data
  );
  return response.data;
}

/**
 * Retrieves booking requests with optional filters.
 * Returns requests based on authenticated user's role.
 *
 * @param params - Optional filters (student_id, status, page, limit)
 * @returns Paginated booking requests with status counts
 *
 * @example
 * ```typescript
 * // Get all pending requests
 * const requests = await getBookingRequests({ status: "PENDING" });
 *
 * // Get requests for specific student
 * const studentRequests = await getBookingRequests({
 *   student_id: "student-123",
 *   page: 1,
 *   limit: 10
 * });
 * ```
 */
export async function getBookingRequests(
  params?: BookingRequestParams
): Promise<GetBookingRequestsResponse> {
  const response = await apiClient.get<GetBookingRequestsResponse>(
    routes.fahrschule.bookingRequests,
    { params }
  );
  return response.data;
}

/**
 * Cancels a pending booking request.
 * Can only be performed by the student who created the request.
 *
 * @param requestId - The booking request ID to cancel
 * @returns Success message
 *
 * @example
 * ```typescript
 * const result = await cancelBookingRequest("request-123");
 * console.log(result.message); // "Anfrage storniert"
 * ```
 */
export async function cancelBookingRequest(requestId: string): Promise<{ message: string }> {
  const response = await apiClient.patch<{ message: string }>(
    routes.fahrschule.bookingRequestAction(requestId, "cancel")
  );
  return response.data;
}

// ============================================
// STUDENT LESSONS
// ============================================

/**
 * Retrieves a student's driving lessons (training appointments).
 * Normalizes the API response to a consistent format.
 *
 * @param studentId - The student's unique identifier
 * @param params - Optional filters (status, lesson_type, class_id, pagination)
 * @returns Student lessons with counts
 *
 * @example
 * ```typescript
 * // Get upcoming lessons
 * const lessons = await getStudentLessons("student-123", { status: "upcoming" });
 *
 * console.log(`${lessons.upcoming_count} upcoming lessons`);
 * console.log(`${lessons.past_count} completed lessons`);
 * ```
 */
export async function getStudentLessons(
  studentId: string,
  params?: StudentLessonParams
): Promise<GetStudentLessonsResponse> {
  const response = await apiClient.get<GetStudentLessonsApiResponse>(
    studentLessonsRoute(studentId),
    { params }
  );

  // Normalize response from backend meta structure to flat format
  return {
    data: response.data.data,
    total: response.data.meta.total,
    upcoming_count: response.data.meta.upcoming_count,
    past_count: response.data.meta.past_count,
  };
}

/**
 * Retrieves a student's theory lessons from the TrainingCourse system.
 * These are different from driving appointments - they're classroom lessons.
 *
 * @param studentId - The student's unique identifier
 * @param params - Optional filters (status, class_id, pagination)
 * @returns Theory lessons with attendance counts
 *
 * @example
 * ```typescript
 * const theoryLessons = await getStudentTheoryLessons("student-123");
 *
 * console.log(`${theoryLessons.completed_count} lessons completed`);
 * console.log(`${theoryLessons.upcoming_count} lessons remaining`);
 * ```
 */
export async function getStudentTheoryLessons(
  studentId: string,
  params?: TheoryLessonParams
): Promise<GetStudentTheoryLessonsResponse> {
  const response = await apiClient.get<GetStudentTheoryLessonsApiResponse>(
    `${studentLessonsRoute(studentId)}/theory`,
    { params }
  );

  return {
    data: response.data.data,
    total: response.data.meta.total,
    upcoming_count: response.data.meta.upcoming_count,
    past_count: response.data.meta.past_count,
    completed_count: response.data.meta.completed_count,
  };
}

/**
 * Retrieves detailed information about a specific theory lesson.
 * Includes chapters covered and attendance status.
 *
 * @param studentId - The student's unique identifier
 * @param lessonId - The lesson ID (from Lesson table)
 * @returns Theory lesson details with chapters
 *
 * @example
 * ```typescript
 * const lesson = await getStudentTheoryLessonDetail("student-123", "lesson-456");
 *
 * lesson.chapters.forEach(chapter => {
 *   console.log(`Chapter: ${chapter.name} - ${chapter.completed ? "Done" : "Pending"}`);
 * });
 * ```
 */
export async function getStudentTheoryLessonDetail(
  studentId: string,
  lessonId: string
): Promise<StudentTheoryLesson> {
  const response = await apiClient.get<GetStudentTheoryLessonDetailApiResponse>(
    `${studentLessonsRoute(studentId)}/theory/${lessonId}`
  );
  return response.data.data;
}

/**
 * Retrieves a single driving lesson by ID.
 *
 * @param studentId - The student's unique identifier
 * @param lessonId - The lesson ID
 * @returns Lesson details
 *
 * @example
 * ```typescript
 * const lesson = await getStudentLesson("student-123", "lesson-456");
 *
 * console.log(`Lesson with ${lesson.instructor.first_name}`);
 * console.log(`Status: ${lesson.status}`);
 * ```
 */
export async function getStudentLesson(
  studentId: string,
  lessonId: string
): Promise<StudentLesson> {
  const response = await apiClient.get<ApiResponse<StudentLesson>>(
    studentLessonRoute(studentId, lessonId)
  );
  return response.data.data;
}

/**
 * Requests cancellation for a scheduled lesson.
 * May be auto-approved based on cancellation policy.
 *
 * @param studentId - The student's unique identifier
 * @param data - Cancellation data including appointment ID and reason
 * @returns Cancellation result (may include auto_cancelled flag)
 *
 * @example
 * ```typescript
 * const result = await requestLessonCancellation("student-123", {
 *   appointment_id: "apt-456",
 *   reason: "Krankheit"
 * });
 *
 * if (result.auto_cancelled) {
 *   console.log("Lesson cancelled immediately");
 * } else {
 *   console.log("Cancellation request submitted for approval");
 * }
 * ```
 */
export async function requestLessonCancellation(
  studentId: string,
  data: CreateCancellationRequestInput
): Promise<CancellationRequestResult> {
  const response = await apiClient.post<CancellationRequestResult>(
    `${studentLessonRoute(studentId, data.appointment_id)}/cancel`,
    { reason: data.reason }
  );
  return response.data;
}

// ============================================
// BOOKING REQUESTS (INSTRUCTOR)
// ============================================

/**
 * Retrieves booking requests assigned to an instructor.
 *
 * @param instructorId - The instructor's unique identifier
 * @param params - Optional filters (status, pagination)
 * @returns Booking requests with status counts
 *
 * @example
 * ```typescript
 * const requests = await getInstructorBookingRequests("instructor-123", {
 *   status: "PENDING"
 * });
 *
 * console.log(`${requests.counts.PENDING} pending requests`);
 * ```
 */
export async function getInstructorBookingRequests(
  instructorId: string,
  params?: InstructorBookingRequestParams
): Promise<GetInstructorBookingRequestsResponse> {
  const response = await apiClient.get<GetInstructorBookingRequestsResponse>(
    routes.fahrschule.bookingRequests,
    { params: { instructor_id: instructorId, ...params } }
  );
  return response.data;
}

/**
 * Gets the count of pending booking requests for the instructor.
 * Useful for displaying badges in the UI.
 *
 * @returns Count of pending requests
 *
 * @example
 * ```typescript
 * const { count } = await getPendingRequestsCount();
 * console.log(`${count} requests waiting for approval`);
 * ```
 */
export async function getPendingRequestsCount(): Promise<{ count: number }> {
  const response = await apiClient.get<ApiResponse<{ count: number }>>(
    `${routes.fahrschule.bookingRequests}/pending-count`
  );
  return response.data.data;
}

/**
 * Approves a booking request and creates a scheduled lesson.
 * Instructor can optionally modify time, vehicle, or notes.
 *
 * @param requestId - The booking request ID
 * @param data - Optional modifications (time, vehicle, notes)
 * @returns Updated booking request
 *
 * @example
 * ```typescript
 * // Approve with modifications
 * const result = await approveBookingRequest("request-123", {
 *   vehicle_id: "vehicle-456",
 *   instructor_notes: "Pick up at home address"
 * });
 *
 * // Simple approval
 * const result = await approveBookingRequest("request-123", {});
 * ```
 */
export async function approveBookingRequest(
  requestId: string,
  data: ApproveBookingRequestInput
): Promise<ApiMutationResponse<InstructorBookingRequest>> {
  const response = await apiClient.patch<ApiMutationResponse<InstructorBookingRequest>>(
    routes.fahrschule.bookingRequestAction(requestId, "approve"),
    data
  );
  return response.data;
}

/**
 * Rejects a booking request with a reason.
 * The student will be notified of the rejection.
 *
 * @param requestId - The booking request ID
 * @param data - Rejection reason (enum) and optional custom text
 * @returns Updated booking request
 *
 * @example
 * ```typescript
 * const result = await rejectBookingRequest("request-123", {
 *   rejection_reason: "SCHEDULE_CONFLICT",
 *   rejection_text: "I'm on vacation that week"
 * });
 * ```
 */
export async function rejectBookingRequest(
  requestId: string,
  data: RejectBookingRequestInput
): Promise<ApiMutationResponse<InstructorBookingRequest>> {
  const response = await apiClient.patch<ApiMutationResponse<InstructorBookingRequest>>(
    routes.fahrschule.bookingRequestAction(requestId, "reject"),
    data
  );
  return response.data;
}

// ============================================
// PRICING & STUDENT INFO
// ============================================

/**
 * Calculates the price for a lesson booking (student perspective).
 * Uses the student's assigned price list.
 *
 * @param data - Lesson type and duration
 * @returns Price breakdown including unit price, total, and policy info
 *
 * @example
 * ```typescript
 * const price = await calculatePrice({
 *   lesson_type: "NORMAL",
 *   duration_minutes: 90,
 *   class_id: "class-123"
 * });
 *
 * console.log(`Total: ${price.total}EUR`);
 * console.log(`Cancellation fee: ${price.cancellation_fee}EUR`);
 * ```
 */
export async function calculatePrice(data: CalculatePriceInput): Promise<PriceBreakdown> {
  const response = await apiClient.post<ApiResponse<PriceBreakdown>>(
    `${routes.fahrschule.bookingRequests}/calculate-price`,
    data
  );
  return response.data.data;
}

/**
 * Calculates the price for a student's lesson (instructor perspective).
 * Allows instructor to check pricing before creating an offer.
 *
 * @param data - Student ID, lesson type, and duration
 * @returns Price breakdown
 *
 * @example
 * ```typescript
 * const price = await calculatePriceForStudent({
 *   student_id: "student-123",
 *   lesson_type: "AUTOBAHN",
 *   duration_minutes: 90
 * });
 * ```
 */
export async function calculatePriceForStudent(
  data: CalculatePriceForStudentInput
): Promise<PriceBreakdown> {
  const response = await apiClient.post<ApiResponse<PriceBreakdown>>(
    `${routes.fahrschule.bookingRequests}/calculate-price-for-student`,
    data
  );
  return response.data.data;
}

/**
 * Retrieves booking restrictions and available classes for the authenticated student.
 * Use this to determine if a student can book lessons.
 *
 * @returns Student booking info including restrictions and classes
 *
 * @example
 * ```typescript
 * const info = await getStudentBookingInfo();
 *
 * if (info.booking_allowed) {
 *   console.log(`Available classes: ${info.classes.length}`);
 * } else {
 *   console.log(`Cannot book: ${info.restriction_reason}`);
 * }
 * ```
 */
export async function getStudentBookingInfo(): Promise<StudentBookingInfo> {
  const response = await apiClient.get<ApiResponse<StudentBookingInfo>>(
    `${routes.fahrschule.bookingRequests}/student-info`
  );
  return response.data.data;
}

/**
 * Checks booking eligibility for a specific student (instructor perspective).
 * Use before creating a lesson offer to verify the student can be booked.
 *
 * @param studentId - The student to check
 * @returns Eligibility status and restrictions
 *
 * @example
 * ```typescript
 * const eligibility = await getStudentBookingEligibility("student-123");
 *
 * if (!eligibility.booking_allowed) {
 *   alert(eligibility.restriction_reason);
 * }
 * ```
 */
export async function getStudentBookingEligibility(studentId: string): Promise<StudentBookingInfo> {
  const response = await apiClient.get<ApiResponse<StudentBookingInfo>>(
    `${routes.fahrschule.bookingRequests}/student-eligibility/${studentId}`
  );
  return response.data.data;
}

/**
 * Retrieves available lesson types for the authenticated student.
 * Types are filtered based on the student's price list assignment.
 *
 * @param classId - Optional class ID to filter by
 * @returns Available lesson types with prices
 *
 * @example
 * ```typescript
 * const lessonTypes = await getAvailableLessonTypes("class-123");
 *
 * lessonTypes.forEach(type => {
 *   console.log(`${type.name}: ${type.price_per_unit}EUR`);
 * });
 * ```
 */
export async function getAvailableLessonTypes(
  classId?: string
): Promise<AvailableLessonTypeFromApi[]> {
  const response = await apiClient.get<ApiResponse<AvailableLessonTypeFromApi[]>>(
    `${routes.fahrschule.bookingRequests}/lesson-types`,
    { params: classId ? { class_id: classId } : undefined }
  );
  return response.data.data;
}

/**
 * Retrieves available lesson types for a specific student (instructor perspective).
 *
 * @param studentId - The student ID
 * @param classId - Optional class ID to filter by
 * @returns Available lesson types with prices
 *
 * @example
 * ```typescript
 * const lessonTypes = await getAvailableLessonTypesForStudent("student-123");
 * ```
 */
export async function getAvailableLessonTypesForStudent(
  studentId: string,
  classId?: string
): Promise<AvailableLessonTypeFromApi[]> {
  const response = await apiClient.get<ApiResponse<AvailableLessonTypeFromApi[]>>(
    `${routes.fahrschule.bookingRequests}/lesson-types-for-student`,
    { params: { student_id: studentId, ...(classId ? { class_id: classId } : {}) } }
  );
  return response.data.data;
}

// ============================================
// LESSON OFFERS (INSTRUCTOR-INITIATED)
// ============================================

/**
 * Creates a lesson offer from an instructor to a student.
 * The student must accept the offer for the lesson to be scheduled.
 *
 * @param data - Offer details including student, time, and lesson type
 * @returns Created lesson offer
 *
 * @example
 * ```typescript
 * const offer = await createLessonOffer({
 *   student_id: "student-123",
 *   start_time: "2024-01-15T14:00:00Z",
 *   end_time: "2024-01-15T15:30:00Z",
 *   lesson_type: "NORMAL",
 *   class_id: "class-456",
 *   expires_at: "2024-01-14T23:59:59Z"
 * });
 * ```
 */
export async function createLessonOffer(
  data: CreateLessonOfferInput
): Promise<ApiMutationResponse<LessonOffer>> {
  const response = await apiClient.post<ApiMutationResponse<LessonOffer>>(
    routes.fahrschule.lessonOffers,
    data
  );
  return response.data;
}

/**
 * Retrieves lesson offers for the authenticated student.
 *
 * @returns Pending lesson offers
 *
 * @example
 * ```typescript
 * const offers = await getStudentLessonOffers();
 *
 * offers.data.forEach(offer => {
 *   console.log(`Offer from ${offer.instructor.first_name}: ${offer.start_time}`);
 * });
 * ```
 */
export async function getStudentLessonOffers(): Promise<GetStudentLessonOffersResponse> {
  const response = await apiClient.get<GetStudentLessonOffersResponse>(
    routes.fahrschule.lessonOffers
  );
  return response.data;
}

/**
 * Gets the count of pending lesson offers for the authenticated student.
 * Useful for displaying notification badges.
 *
 * @returns Count of pending offers
 *
 * @example
 * ```typescript
 * const { count } = await getStudentLessonOffersCount();
 * setBadgeCount(count);
 * ```
 */
export async function getStudentLessonOffersCount(): Promise<{ count: number }> {
  const response = await apiClient.get<ApiResponse<{ count: number }>>(
    `${routes.fahrschule.lessonOffers}/count`
  );
  return response.data.data;
}

/**
 * Accepts a lesson offer (student action).
 * Creates a scheduled lesson upon acceptance.
 *
 * @param offerId - The lesson offer ID
 * @returns Updated lesson offer with ACCEPTED status
 *
 * @example
 * ```typescript
 * const result = await acceptLessonOffer("offer-123");
 * console.log(result.message); // "Angebot angenommen"
 * ```
 */
export async function acceptLessonOffer(
  offerId: string
): Promise<ApiMutationResponse<LessonOffer>> {
  const response = await apiClient.patch<ApiMutationResponse<LessonOffer>>(
    routes.fahrschule.lessonOfferAction(offerId, "accept")
  );
  return response.data;
}

/**
 * Declines a lesson offer (student action).
 * Optionally provide a reason for the instructor.
 *
 * @param offerId - The lesson offer ID
 * @param data - Optional decline reason
 * @returns Updated lesson offer with DECLINED status
 *
 * @example
 * ```typescript
 * const result = await declineLessonOffer("offer-123", {
 *   decline_reason: "SCHEDULE_CONFLICT",
 *   decline_text: "I have an exam that day"
 * });
 * ```
 */
export async function declineLessonOffer(
  offerId: string,
  data?: DeclineLessonOfferInput
): Promise<ApiMutationResponse<LessonOffer>> {
  const response = await apiClient.patch<ApiMutationResponse<LessonOffer>>(
    routes.fahrschule.lessonOfferAction(offerId, "decline"),
    data ?? {}
  );
  return response.data;
}

/**
 * Retrieves lesson offers sent by the authenticated instructor.
 *
 * @param status - Optional status filter
 * @returns Instructor's lesson offers with status counts
 *
 * @example
 * ```typescript
 * const offers = await getInstructorLessonOffers("PENDING");
 *
 * console.log(`${offers.counts.PENDING} awaiting response`);
 * console.log(`${offers.counts.ACCEPTED} accepted`);
 * ```
 */
export async function getInstructorLessonOffers(
  status?: BookingRequestStatus
): Promise<GetInstructorLessonOffersResponse> {
  const response = await apiClient.get<GetInstructorLessonOffersResponse>(
    `${routes.fahrschule.lessonOffers}/instructor`,
    { params: status ? { status } : {} }
  );
  return response.data;
}

/**
 * Withdraws a pending lesson offer (instructor action).
 * Can only withdraw offers that haven't been accepted yet.
 *
 * @param offerId - The lesson offer ID
 * @returns Updated lesson offer with WITHDRAWN status
 *
 * @example
 * ```typescript
 * const result = await withdrawLessonOffer("offer-123");
 * console.log(result.message); // "Angebot zuruckgezogen"
 * ```
 */
export async function withdrawLessonOffer(
  offerId: string
): Promise<ApiMutationResponse<LessonOffer>> {
  const response = await apiClient.patch<ApiMutationResponse<LessonOffer>>(
    routes.fahrschule.lessonOfferAction(offerId, "withdraw")
  );
  return response.data;
}

// ============================================
// RESCHEDULE REQUESTS (STUDENT)
// ============================================

/**
 * Reschedule request data from the API
 */
export interface RescheduleRequest {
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
  lesson_type: string;
  notes?: string;
  created_at: string;
  updated_at?: string;
  student?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    telephone?: string;
    image?: { url: string } | null;
  };
  instructor: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    image?: { url: string } | null;
  };
  class: {
    id: string;
    name: string;
  };
  product?: {
    id: string;
    name: string;
  } | null;
  vehicle?: {
    id: string;
    name: string;
  } | null;
  original_appointment?: {
    id: string;
    type: string;
    start: string;
    end: string;
    status: string;
  } | null;
}

/**
 * Response for student reschedule requests
 */
export interface GetRescheduleRequestsResponse {
  success: boolean;
  data: RescheduleRequest[];
  count: number;
}

/**
 * Retrieves pending reschedule requests for the authenticated student.
 * These are requests from instructors to change lesson times.
 *
 * @returns Pending reschedule requests
 *
 * @example
 * ```typescript
 * const requests = await getStudentRescheduleRequests();
 *
 * requests.data.forEach(request => {
 *   console.log(`${request.instructor.first_name} wants to reschedule your lesson`);
 *   console.log(`From: ${request.original_start} → To: ${request.requested_start}`);
 * });
 * ```
 */
export async function getStudentRescheduleRequests(): Promise<GetRescheduleRequestsResponse> {
  const response = await apiClient.get<GetRescheduleRequestsResponse>(
    `${routes.fahrschule.bookingRequests}/reschedule-requests`
  );
  return response.data;
}

/**
 * Gets the count of pending reschedule requests for the authenticated student.
 * Useful for displaying notification badges.
 *
 * @returns Count of pending reschedule requests
 *
 * @example
 * ```typescript
 * const { count } = await getStudentRescheduleRequestsCount();
 * setBadgeCount(count);
 * ```
 */
export async function getStudentRescheduleRequestsCount(): Promise<{ count: number }> {
  const response = await apiClient.get<ApiResponse<{ count: number }>>(
    `${routes.fahrschule.bookingRequests}/reschedule-requests/count`
  );
  return response.data.data;
}

/**
 * Approves a reschedule request (student action).
 * Updates the original appointment with the new time.
 *
 * @param requestId - The reschedule request ID
 * @returns Updated reschedule request and appointment
 *
 * @example
 * ```typescript
 * const result = await approveRescheduleRequest("request-123");
 * console.log(result.message); // "Verschiebung bestätigt"
 * ```
 */
export async function approveRescheduleRequest(
  requestId: string
): Promise<ApiMutationResponse<RescheduleRequest>> {
  const response = await apiClient.patch<ApiMutationResponse<RescheduleRequest>>(
    `${routes.fahrschule.bookingRequests}/${requestId}/approve-reschedule`
  );
  return response.data;
}

/**
 * Rejects a reschedule request (student action).
 * The original appointment time remains unchanged.
 *
 * @param requestId - The reschedule request ID
 * @param reason - Optional rejection reason
 * @returns Updated reschedule request
 *
 * @example
 * ```typescript
 * const result = await rejectRescheduleRequest("request-123", "I can't make the new time");
 * console.log(result.message); // "Verschiebung abgelehnt"
 * ```
 */
export async function rejectRescheduleRequest(
  requestId: string,
  reason?: string
): Promise<ApiMutationResponse<RescheduleRequest>> {
  const response = await apiClient.patch<ApiMutationResponse<RescheduleRequest>>(
    `${routes.fahrschule.bookingRequests}/${requestId}/reject-reschedule`,
    reason ? { rejection_reason: reason } : {}
  );
  return response.data;
}

// ============================================
// STUDENT-INITIATED RESCHEDULE REQUESTS
// ============================================

/**
 * Input for creating a student reschedule request
 */
export interface CreateStudentRescheduleRequestInput {
  /** The appointment ID to reschedule */
  appointment_id: string;
  /** Proposed new start time in ISO format */
  proposed_start: string;
  /** Proposed new end time in ISO format */
  proposed_end: string;
  /** Optional notes explaining the reschedule request */
  notes?: string;
}

/**
 * Creates a student-initiated reschedule request.
 * The instructor must approve for the reschedule to take effect.
 *
 * @param studentId - The student's ID
 * @param data - The reschedule request data
 * @returns Created reschedule request
 *
 * @example
 * ```typescript
 * const result = await createStudentRescheduleRequest("student-123", {
 *   appointment_id: "apt-456",
 *   proposed_start: "2024-01-20T14:00:00Z",
 *   proposed_end: "2024-01-20T15:30:00Z",
 *   notes: "I have a doctor's appointment at the original time"
 * });
 * console.log(result.message); // "Verschiebungsanfrage erstellt"
 * ```
 */
export async function createStudentRescheduleRequest(
  studentId: string,
  data: CreateStudentRescheduleRequestInput
): Promise<ApiMutationResponse<RescheduleRequest>> {
  const response = await apiClient.post<ApiMutationResponse<RescheduleRequest>>(
    `${routes.fahrschule.bookingRequests}/student-reschedule`,
    { ...data, student_id: studentId }
  );
  return response.data;
}

/**
 * Withdraws a student-initiated reschedule request.
 * Can only withdraw requests that are still pending.
 *
 * @param requestId - The reschedule request ID
 * @returns Updated reschedule request
 *
 * @example
 * ```typescript
 * const result = await withdrawStudentRescheduleRequest("request-123");
 * console.log(result.message); // "Verschiebungsanfrage zurückgezogen"
 * ```
 */
export async function withdrawStudentRescheduleRequest(
  requestId: string
): Promise<ApiMutationResponse<RescheduleRequest>> {
  const response = await apiClient.patch<ApiMutationResponse<RescheduleRequest>>(
    `${routes.fahrschule.bookingRequests}/${requestId}/withdraw-student-reschedule`
  );
  return response.data;
}

// ============================================
// INSTRUCTOR RESCHEDULE REQUESTS (INSTRUCTOR PERSPECTIVE)
// ============================================

/**
 * Response for instructor reschedule requests
 */
export interface GetInstructorRescheduleRequestsResponse {
  success: boolean;
  data: RescheduleRequest[];
  count: number;
}

/**
 * Retrieves reschedule requests created by the authenticated instructor.
 * Shows the status of reschedule requests sent to students.
 *
 * @param status - Optional filter: "PENDING", "APPROVED", "REJECTED", or "all"
 * @returns List of reschedule requests and count
 *
 * @example
 * ```typescript
 * const { data: requests, count } = await getInstructorRescheduleRequests();
 * requests.forEach(request => {
 *   console.log(`${request.student.first_name}: ${request.status}`);
 * });
 * ```
 */
export async function getInstructorRescheduleRequests(
  status?: "PENDING" | "APPROVED" | "REJECTED" | "all"
): Promise<GetInstructorRescheduleRequestsResponse> {
  const response = await apiClient.get<GetInstructorRescheduleRequestsResponse>(
    `${routes.fahrschule.bookingRequests}/instructor-reschedule-requests`,
    { params: status ? { status } : undefined }
  );
  return response.data;
}

/**
 * Gets the count of pending reschedule requests for the instructor.
 *
 * @returns Count of pending reschedule requests
 *
 * @example
 * ```typescript
 * const { count } = await getInstructorRescheduleRequestsCount();
 * console.log(`${count} pending reschedule requests`);
 * ```
 */
export async function getInstructorRescheduleRequestsCount(): Promise<{ count: number }> {
  const response = await apiClient.get<{ success: boolean; data: { count: number } }>(
    `${routes.fahrschule.bookingRequests}/instructor-reschedule-requests/count`
  );
  return response.data.data;
}

/**
 * Cancels a driving appointment directly (student action).
 * Uses the new appointment cancellation route with fee handling.
 *
 * @param appointmentId - The appointment ID to cancel
 * @param reason - Optional cancellation reason
 * @returns Cancel result with fee info if applicable
 *
 * @example
 * ```typescript
 * const result = await cancelAppointmentStudent("apt-123", "Emergency situation");
 * if (result.isLateCancellation) {
 *   console.log(`Late cancellation fee: ${result.feePercent}%`);
 * }
 * ```
 */
export async function cancelAppointmentStudent(
  appointmentId: string,
  reason?: string
): Promise<{
  success: boolean;
  message: string;
  appointment: unknown;
  isLateCancellation?: boolean;
  feePercent?: number;
  refundAmount?: string;
}> {
  const response = await apiClient.delete<{
    success: boolean;
    message: string;
    appointment: unknown;
    isLateCancellation?: boolean;
    feePercent?: number;
    refundAmount?: string;
  }>(`/fahrschule/appointments/${appointmentId}/cancel`, {
    data: { reason, role: "STUDENT" },
  });
  return response.data;
}

// ============================================
// ADMIN-INITIATED APPOINTMENT REQUESTS
// ============================================

/**
 * Admin-initiated appointment request data from the API
 */
export interface AdminRequest {
  id: string;
  status: string;
  initiator: "ADMIN";
  student_id: string;
  instructor_id: string;
  class_id: string;
  product_id?: string | null;
  lesson_type?: string | null;
  requested_start: string;
  requested_end: string;
  price: string;
  vehicle_id?: string | null;
  notes?: string | null;
  expires_at: string;
  requires_instructor_approval: boolean;
  requires_student_approval: boolean;
  instructor_approved_at?: string | null;
  student_approved_at?: string | null;
  rejected_by?: "INSTRUCTOR" | "STUDENT" | null;
  rejection_reason?: string | null;
  created_at: string;
  updated_at?: string;
  student: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    telephone?: string;
    image?: { url: string } | null;
  };
  instructor: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    image?: { url: string } | null;
  };
  class: {
    id: string;
    name: string;
  };
  product?: {
    id: string;
    name: string;
  } | null;
  vehicle?: {
    id: string;
    name: string;
  } | null;
  created_by_account?: {
    id: string;
    email: string;
  } | null;
}

/**
 * Response for admin requests list
 */
export interface GetAdminRequestsResponse {
  success: boolean;
  data: AdminRequest[];
  count: number;
}

/**
 * Retrieves pending admin-initiated appointment requests for the authenticated instructor.
 * These are requests created by admins that require instructor approval.
 *
 * @returns Pending admin requests
 *
 * @example
 * ```typescript
 * const requests = await getAdminRequestsForInstructor();
 *
 * requests.data.forEach(request => {
 *   console.log(`Admin created request for ${request.student.first_name}`);
 *   console.log(`Time: ${request.requested_start}`);
 * });
 * ```
 */
export async function getAdminRequestsForInstructor(): Promise<GetAdminRequestsResponse> {
  const response = await apiClient.get<GetAdminRequestsResponse>(
    `${routes.fahrschule.bookingRequests}/admin/instructor`
  );
  return response.data;
}

/**
 * Gets the count of pending admin requests for the authenticated instructor.
 * Useful for displaying notification badges.
 *
 * @returns Count of pending admin requests
 *
 * @example
 * ```typescript
 * const { count } = await getAdminRequestsCountForInstructor();
 * setBadgeCount(count);
 * ```
 */
export async function getAdminRequestsCountForInstructor(): Promise<{ count: number }> {
  const response = await apiClient.get<ApiResponse<{ count: number }>>(
    `${routes.fahrschule.bookingRequests}/admin/instructor/count`
  );
  return response.data.data;
}

/**
 * Approves an admin-initiated appointment request (instructor action).
 * If student approval is also required, the request will wait for student approval.
 * If instructor is the only required approver, the appointment is created.
 *
 * @param requestId - The admin request ID
 * @param notes - Optional notes
 * @returns Updated admin request
 *
 * @example
 * ```typescript
 * const result = await approveAdminRequestAsInstructor("request-123");
 * console.log(result.message); // "Anfrage genehmigt"
 * ```
 */
export async function approveAdminRequestAsInstructor(
  requestId: string,
  notes?: string
): Promise<ApiMutationResponse<AdminRequest>> {
  const response = await apiClient.post<ApiMutationResponse<AdminRequest>>(
    `${routes.fahrschule.bookingRequests}/admin/${requestId}/approve-instructor`,
    notes ? { notes } : {}
  );
  return response.data;
}

/**
 * Rejects an admin-initiated appointment request (instructor action).
 * The entire request is cancelled and admin/student are notified.
 *
 * @param requestId - The admin request ID
 * @param rejectionReason - Optional rejection reason
 * @returns Updated admin request
 *
 * @example
 * ```typescript
 * const result = await rejectAdminRequestAsInstructor("request-123", "Schedule conflict");
 * console.log(result.message); // "Anfrage abgelehnt"
 * ```
 */
export async function rejectAdminRequestAsInstructor(
  requestId: string,
  rejectionReason?: string
): Promise<ApiMutationResponse<AdminRequest>> {
  const response = await apiClient.post<ApiMutationResponse<AdminRequest>>(
    `${routes.fahrschule.bookingRequests}/admin/${requestId}/reject-instructor`,
    rejectionReason ? { rejection_reason: rejectionReason } : {}
  );
  return response.data;
}

/**
 * Retrieves pending admin-initiated appointment requests for the authenticated student.
 * These are requests created by admins that require student approval.
 *
 * @returns Pending admin requests
 *
 * @example
 * ```typescript
 * const requests = await getAdminRequestsForStudent();
 *
 * requests.data.forEach(request => {
 *   console.log(`Admin scheduled a lesson with ${request.instructor.first_name}`);
 *   console.log(`Time: ${request.requested_start}`);
 * });
 * ```
 */
export async function getAdminRequestsForStudent(): Promise<GetAdminRequestsResponse> {
  const response = await apiClient.get<GetAdminRequestsResponse>(
    `${routes.fahrschule.bookingRequests}/admin/student`
  );
  return response.data;
}

/**
 * Gets the count of pending admin requests for the authenticated student.
 * Useful for displaying notification badges.
 *
 * @returns Count of pending admin requests
 *
 * @example
 * ```typescript
 * const { count } = await getAdminRequestsCountForStudent();
 * setBadgeCount(count);
 * ```
 */
export async function getAdminRequestsCountForStudent(): Promise<{ count: number }> {
  const response = await apiClient.get<ApiResponse<{ count: number }>>(
    `${routes.fahrschule.bookingRequests}/admin/student/count`
  );
  return response.data.data;
}

/**
 * Approves an admin-initiated appointment request (student action).
 * If instructor approval is also required, the request will wait for instructor approval.
 * If student is the only required approver, the appointment is created.
 *
 * @param requestId - The admin request ID
 * @param notes - Optional notes
 * @returns Updated admin request
 *
 * @example
 * ```typescript
 * const result = await approveAdminRequestAsStudent("request-123");
 * console.log(result.message); // "Anfrage genehmigt"
 * ```
 */
export async function approveAdminRequestAsStudent(
  requestId: string,
  notes?: string
): Promise<ApiMutationResponse<AdminRequest>> {
  const response = await apiClient.post<ApiMutationResponse<AdminRequest>>(
    `${routes.fahrschule.bookingRequests}/admin/${requestId}/approve-student`,
    notes ? { notes } : {}
  );
  return response.data;
}

/**
 * Rejects an admin-initiated appointment request (student action).
 * The entire request is cancelled and admin/instructor are notified.
 *
 * @param requestId - The admin request ID
 * @param rejectionReason - Optional rejection reason
 * @returns Updated admin request
 *
 * @example
 * ```typescript
 * const result = await rejectAdminRequestAsStudent("request-123", "Can't make this time");
 * console.log(result.message); // "Anfrage abgelehnt"
 * ```
 */
export async function rejectAdminRequestAsStudent(
  requestId: string,
  rejectionReason?: string
): Promise<ApiMutationResponse<AdminRequest>> {
  const response = await apiClient.post<ApiMutationResponse<AdminRequest>>(
    `${routes.fahrschule.bookingRequests}/admin/${requestId}/reject-student`,
    rejectionReason ? { rejection_reason: rejectionReason } : {}
  );
  return response.data;
}

// ============================================
// API OBJECT EXPORT
// ============================================

/**
 * Booking API endpoints namespace.
 * Provides organized access to all booking-related operations.
 *
 * @example
 * ```typescript
 * import { bookingApi } from "@/api";
 *
 * // Student operations
 * const slots = await bookingApi.getAvailableSlots(...);
 * const request = await bookingApi.createBookingRequest(...);
 *
 * // Instructor operations
 * const requests = await bookingApi.getInstructorBookingRequests(...);
 * await bookingApi.approveBookingRequest(...);
 * ```
 */
export const bookingApi = {
  // Available slots
  /** Get available time slots for an instructor */
  getAvailableSlots,

  // Student booking requests
  /** Create a booking request */
  createBookingRequest,
  /** Get booking requests */
  getBookingRequests,
  /** Cancel a booking request */
  cancelBookingRequest,

  // Student lessons
  /** Get student's driving lessons */
  getStudentLessons,
  /** Get student's theory lessons */
  getStudentTheoryLessons,
  /** Get theory lesson details */
  getStudentTheoryLessonDetail,
  /** Get single lesson details */
  getStudentLesson,
  /** Request lesson cancellation */
  requestLessonCancellation,

  // Instructor booking requests
  /** Get instructor's booking requests */
  getInstructorBookingRequests,
  /** Get count of pending requests */
  getPendingRequestsCount,
  /** Approve a booking request */
  approveBookingRequest,
  /** Reject a booking request */
  rejectBookingRequest,

  // Pricing
  /** Calculate price (student) */
  calculatePrice,
  /** Calculate price for student (instructor) */
  calculatePriceForStudent,
  /** Get student booking info */
  getStudentBookingInfo,
  /** Check student eligibility (instructor) */
  getStudentBookingEligibility,
  /** Get available lesson types (student) */
  getAvailableLessonTypes,
  /** Get lesson types for student (instructor) */
  getAvailableLessonTypesForStudent,

  // Lesson offers
  /** Create a lesson offer (instructor) */
  createLessonOffer,
  /** Get lesson offers (student) */
  getStudentLessonOffers,
  /** Get offer count (student) */
  getStudentLessonOffersCount,
  /** Accept an offer (student) */
  acceptLessonOffer,
  /** Decline an offer (student) */
  declineLessonOffer,
  /** Get sent offers (instructor) */
  getInstructorLessonOffers,
  /** Withdraw an offer (instructor) */
  withdrawLessonOffer,

  // Reschedule requests (instructor-initiated, student responds)
  /** Get pending reschedule requests (student) */
  getStudentRescheduleRequests,
  /** Get reschedule request count (student) */
  getStudentRescheduleRequestsCount,
  /** Approve a reschedule request (student) */
  approveRescheduleRequest,
  /** Reject a reschedule request (student) */
  rejectRescheduleRequest,

  // Student-initiated reschedule requests
  /** Create a reschedule request (student) */
  createStudentRescheduleRequest,
  /** Withdraw a reschedule request (student) */
  withdrawStudentRescheduleRequest,
  /** Cancel appointment directly (student) */
  cancelAppointmentStudent,

  // Instructor reschedule requests (instructor perspective)
  /** Get reschedule requests created by instructor */
  getInstructorRescheduleRequests,
  /** Get pending reschedule request count for instructor */
  getInstructorRescheduleRequestsCount,

  // Admin-initiated appointment requests
  /** Get admin requests (instructor) */
  getAdminRequestsForInstructor,
  /** Get admin request count (instructor) */
  getAdminRequestsCountForInstructor,
  /** Approve admin request (instructor) */
  approveAdminRequestAsInstructor,
  /** Reject admin request (instructor) */
  rejectAdminRequestAsInstructor,
  /** Get admin requests (student) */
  getAdminRequestsForStudent,
  /** Get admin request count (student) */
  getAdminRequestsCountForStudent,
  /** Approve admin request (student) */
  approveAdminRequestAsStudent,
  /** Reject admin request (student) */
  rejectAdminRequestAsStudent,
} as const;
