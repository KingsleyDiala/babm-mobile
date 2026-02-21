/**
 * API Types
 * Shared type definitions for API responses and utilities
 *
 * @module api/types
 */

// ============================================
// STANDARD API RESPONSE WRAPPERS
// ============================================

/**
 * Standard API response wrapper for single-item responses.
 * Most endpoints return data in this format.
 *
 * @template T - The type of data returned
 * @example
 * ```typescript
 * // GET /students/:id returns:
 * { success: true, data: { id: "123", name: "John" } }
 *
 * // Usage in API function:
 * const response = await apiClient.get<ApiResponse<Student>>("/students/123");
 * return response.data.data; // Returns Student
 * ```
 */
export interface ApiResponse<T> {
  /** Whether the request was successful */
  success: boolean;
  /** Optional success/error message */
  message?: string;
  /** The response payload */
  data: T;
}

/**
 * Standard API response wrapper for list/collection endpoints.
 * Includes pagination metadata and status counts.
 *
 * @template T - The type of items in the list
 * @template S - The status type for counts (defaults to string)
 * @example
 * ```typescript
 * // GET /booking-requests returns:
 * { success: true, data: [...], total: 50, counts: { PENDING: 10, ... } }
 * ```
 */
export interface ApiListResponse<T, S extends string = string> {
  /** Whether the request was successful */
  success: boolean;
  /** Optional message */
  message?: string;
  /** Array of items */
  data: T[];
  /** Total count of items (for pagination) */
  total: number;
  /** Count of items grouped by status */
  counts: Record<S, number>;
}

/**
 * Paginated API response with meta information.
 * Used by endpoints that return paginated data with additional metadata.
 *
 * @template T - The type of items in the list
 * @example
 * ```typescript
 * // GET /students/:id/lessons returns:
 * { success: true, data: [...], meta: { total: 100, upcoming_count: 5, ... } }
 * ```
 */
export interface ApiPaginatedResponse<T, M = Record<string, unknown>> {
  /** Whether the request was successful */
  success: boolean;
  /** Array of items */
  data: T[];
  /** Pagination and count metadata */
  meta: M;
}

/**
 * Mutation response for create/update operations.
 * Returns the created/updated entity along with a message.
 *
 * @template T - The type of the mutated entity
 */
export interface ApiMutationResponse<T> {
  /** Whether the operation was successful */
  success: boolean;
  /** Success message (often localized) */
  message: string;
  /** The created/updated entity */
  data: T;
}

/**
 * Delete operation response.
 * Typically only includes success and message.
 */
export interface ApiDeleteResponse {
  /** Whether the deletion was successful */
  success: boolean;
  /** Success message */
  message: string;
}

// ============================================
// PAGINATION TYPES
// ============================================

/**
 * Standard pagination parameters for list endpoints.
 */
export interface PaginationParams {
  /** Page number (1-indexed) */
  page?: number;
  /** Number of items per page */
  limit?: number;
}

/**
 * Date range filter parameters.
 */
export interface DateRangeParams {
  /** Start date (ISO string) */
  start_date?: string;
  /** End date (ISO string) */
  end_date?: string;
}

// ============================================
// ROUTE BUILDERS
// ============================================

/**
 * Build route paths for common resource patterns.
 * Helps maintain consistent URL construction across API modules.
 */
export const routes = {
  /** Fahrschule (driving school) routes */
  fahrschule: {
    /** Instructor routes */
    instructor: (id: string) => `/fahrschule/instructors/${id}`,
    instructorResource: (id: string, resource: string) =>
      `/fahrschule/instructors/${id}/${resource}`,
    instructorSubResource: (id: string, resource: string, subId: string) =>
      `/fahrschule/instructors/${id}/${resource}/${subId}`,
    instructorAction: (id: string, resource: string, subId: string, action: string) =>
      `/fahrschule/instructors/${id}/${resource}/${subId}/${action}`,

    /** Student routes */
    student: (id: string) => `/fahrschule/students/${id}`,
    studentResource: (id: string, resource: string) => `/fahrschule/students/${id}/${resource}`,
    studentSubResource: (id: string, resource: string, subId: string) =>
      `/fahrschule/students/${id}/${resource}/${subId}`,
    studentAction: (id: string, resource: string, subId: string, action: string) =>
      `/fahrschule/students/${id}/${resource}/${subId}/${action}`,

    /** Booking request routes */
    bookingRequests: "/fahrschule/booking-requests",
    bookingRequest: (id: string) => `/fahrschule/booking-requests/${id}`,
    bookingRequestAction: (id: string, action: string) =>
      `/fahrschule/booking-requests/${id}/${action}`,

    /** Lesson offer routes */
    lessonOffers: "/fahrschule/lesson-offers",
    lessonOffer: (id: string) => `/fahrschule/lesson-offers/${id}`,
    lessonOfferAction: (id: string, action: string) => `/fahrschule/lesson-offers/${id}/${action}`,

    /** File routes */
    files: {
      upload: "/fahrschule/files/upload",
      signedUrl: (fileId: string) => `/fahrschule/files/signed-url/${fileId}`,
    },
  },

  /** Document routes */
  documents: {
    download: (id: string) => `/documents/${id}/download`,
  },

  /** Account routes */
  accounts: {
    changePassword: "/accounts/change-password",
    logout: "/accounts/logout",
    logoutAll: "/accounts/logout-all",
    refreshToken: "/accounts/refresh-token",
  },
} as const;
