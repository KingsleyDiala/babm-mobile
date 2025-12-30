/**
 * Rating API
 * Lesson rating and feedback API calls
 */

import { apiClient } from "./client";
import type { InstructorReference, ClassReference, ISODateTimeString } from "../types/base";
import type { LessonType } from "../types/common";

// =============================================================================
// Types
// =============================================================================

/**
 * Unrated lesson returned from the API
 * Represents a completed lesson that hasn't been rated yet
 */
export interface UnratedLesson {
  /** Appointment ID */
  id: string;
  /** Lesson type (NORMAL, HIGHWAY, etc.) */
  type: LessonType;
  /** Lesson start datetime (ISO string) */
  start: ISODateTimeString;
  /** Lesson end datetime (ISO string) */
  end: ISODateTimeString;
  /** When the lesson was completed (ISO string) */
  completed_at: ISODateTimeString;
  /** Instructor who taught the lesson */
  instructor: InstructorReference;
  /** License class for this lesson */
  class: ClassReference | null;
  /** Number of times the student has skipped rating this lesson */
  skipped_count: number;
}

/**
 * Response from GET /fahrschule/students/:id/lessons/unrated
 */
export interface UnratedLessonResponse {
  success: boolean;
  message: string;
  data: UnratedLesson | null;
}

/**
 * Input for creating a lesson rating
 */
export interface CreateRatingInput {
  /** Appointment ID */
  appointment_id: string;
  /** Rating from 1-5 stars */
  rating: number;
  /** Optional feedback text (required for ratings 1-2) */
  feedback?: string;
}

/**
 * Lesson rating response
 */
export interface LessonRating {
  id: string;
  rating: number;
  feedback: string | null;
  appointment_id: string;
  student_id: string;
  instructor_id: string;
  created_at: ISODateTimeString;
}

/**
 * Response from POST /fahrschule/ratings
 */
export interface CreateRatingResponse {
  success: boolean;
  message: string;
  data: LessonRating;
}

/**
 * Input for skipping a rating
 */
export interface SkipRatingInput {
  /** Appointment ID */
  appointment_id: string;
}

/**
 * Response from POST /fahrschule/ratings/skip
 */
export interface SkipRatingResponse {
  success: boolean;
  message: string;
}

/**
 * Instructor rating summary (aggregated stats only)
 */
export interface InstructorRatingSummary {
  /** Instructor ID */
  instructor_id: string;
  /** Average rating (1-5) */
  average_rating: number;
  /** Total number of ratings */
  total_ratings: number;
  /** Breakdown by star count */
  rating_distribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
}

/**
 * Response from GET /fahrschule/ratings/instructors/:id/summary
 */
export interface InstructorRatingSummaryResponse {
  success: boolean;
  message: string;
  data: InstructorRatingSummary;
}

// =============================================================================
// API Functions
// =============================================================================

/**
 * Get the most recent unrated lesson for a student
 * Returns null if there are no unrated lessons within the last 7 days
 *
 * @param studentId - Student ID
 * @returns The unrated lesson or null
 */
export async function getUnratedLesson(studentId: string): Promise<UnratedLesson | null> {
  const response = await apiClient.get<UnratedLessonResponse>(
    `/fahrschule/students/${studentId}/lessons/unrated`
  );
  return response.data.data;
}

/**
 * Create a lesson rating
 *
 * @param input - Rating input with appointment_id, rating, and optional feedback
 * @returns The created rating
 */
export async function createRating(input: CreateRatingInput): Promise<CreateRatingResponse> {
  const response = await apiClient.post<CreateRatingResponse>("/fahrschule/ratings", input);
  return response.data;
}

/**
 * Skip rating a lesson (Later button)
 * Increments the skip count for the lesson
 *
 * @param input - Skip input with appointment_id
 */
export async function skipRating(input: SkipRatingInput): Promise<SkipRatingResponse> {
  const response = await apiClient.post<SkipRatingResponse>("/fahrschule/ratings/skip", input);
  return response.data;
}

/**
 * Get instructor rating summary (aggregated stats only)
 * Returns average rating and total count - no individual ratings
 *
 * @param instructorId - Instructor ID
 * @returns Rating summary with average and distribution
 */
export async function getInstructorRatingSummary(
  instructorId: string
): Promise<InstructorRatingSummary> {
  const response = await apiClient.get<InstructorRatingSummaryResponse>(
    `/fahrschule/ratings/instructors/${instructorId}/summary`
  );
  return response.data.data;
}

// =============================================================================
// Query Keys
// =============================================================================

/**
 * React Query keys for rating data
 */
export const ratingQueryKeys = {
  all: ["ratings"] as const,
  /** Unrated lesson for a student */
  unrated: (studentId: string) => [...ratingQueryKeys.all, "unrated", studentId] as const,
  /** Instructor rating summary */
  instructorSummary: (instructorId: string) =>
    [...ratingQueryKeys.all, "instructor", instructorId, "summary"] as const,
};

// =============================================================================
// API Object Export
// =============================================================================

/**
 * Rating API object for convenient imports
 */
export const ratingApi = {
  getUnratedLesson,
  createRating,
  skipRating,
  getInstructorRatingSummary,
};
