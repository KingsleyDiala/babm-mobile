/**
 * ADK API (Ausbildungsdiagrammkarte)
 * Endpoints for the digital training diagram card feature.
 *
 * @module api/adk
 */

import { apiClient } from "./client";
import type { ApiResponse } from "./types";

// ============================================
// TYPES
// ============================================

export type AdkStage =
  | "BASIC"
  | "INTERMEDIATE"
  | "ADVANCED"
  | "SPECIAL_DRIVES"
  | "EXAM_PREPARATION"
  | "BASIC_DRIVING_TASKS";

export interface AdkCurriculumTopic {
  id: string;
  stage: AdkStage;
  topicNumber: number;
  nameDe: string;
  nameEn: string | null;
  descriptionDe: string | null;
  descriptionEn: string | null;
  isOfficial: boolean;
  isGrundfahraufgabe: boolean;
  applicableClasses: string[];
}

export interface AdkTopicRating {
  id: string;
  topicId: string;
  topicNameDe: string;
  topicNameEn: string | null;
  stage: AdkStage;
  topicNumber: number;
  rating: number;
  note: string | null;
  isGrundfahraufgabe: boolean;
  createdAt: string;
}

export interface AdkTopicProgress {
  id: string;
  nameDe: string;
  nameEn: string | null;
  isGrundfahraufgabe: boolean;
  timesPracticed: number;
  latestRating: number | null;
  averageRating: number | null;
  bestRating: number | null;
  latestNote: string | null;
  notes: string[];
}

export interface AdkStageProgress {
  stage: AdkStage;
  totalTopics: number;
  completedTopics: number;
  averageRating: number | null;
  topics: AdkTopicProgress[];
}

export interface StudentAdkProgress {
  studentId: string;
  classId: string;
  totalTopics: number;
  totalTopicsPracticed: number;
  overallAverageRating: number | null;
  stages: AdkStageProgress[];
}

export interface GrundfahraufgabenChecklist {
  studentId: string;
  classId: string;
  topics: AdkTopicProgress[];
  allPassed: boolean;
}

export interface AdkSettings {
  adkEnabled: boolean;
  studentNotesVisible: boolean;
  promptAfterCompletion: boolean;
}

export interface CreateRatingInput {
  topicId: string;
  rating: number;
  note?: string;
}

export interface CreateRatingsInput {
  studentId: string;
  classId: string;
  ratings: CreateRatingInput[];
}

// ============================================
// API FUNCTIONS
// ============================================

/**
 * Get ADK settings for the company
 */
export const getAdkSettings = () =>
  apiClient.get<ApiResponse<AdkSettings>>("/fahrschule/adk/settings");

/**
 * Get the full ADK curriculum, optionally filtered by class
 */
export const getAdkCurriculum = (classId?: string) =>
  apiClient.get<ApiResponse<AdkCurriculumTopic[]>>("/fahrschule/adk/curriculum", {
    params: classId ? { class_id: classId } : undefined,
  });

/**
 * Get student ADK progress for a specific class
 */
export const getStudentProgress = (studentId: string, classId: string) =>
  apiClient.get<ApiResponse<StudentAdkProgress>>(`/fahrschule/adk/students/${studentId}/progress`, {
    params: { class_id: classId },
  });

/**
 * Get Grundfahraufgaben checklist for a student
 */
export const getGrundfahraufgaben = (studentId: string, classId: string) =>
  apiClient.get<ApiResponse<GrundfahraufgabenChecklist>>(
    `/fahrschule/adk/students/${studentId}/grundfahraufgaben`,
    { params: { class_id: classId } }
  );

/**
 * Create batch ratings for an appointment
 */
export const createRatings = (appointmentId: string, data: CreateRatingsInput) =>
  apiClient.post<ApiResponse<{ created: number }>>(
    `/fahrschule/adk/appointments/${appointmentId}/ratings`,
    {
      student_id: data.studentId,
      class_id: data.classId,
      ratings: data.ratings.map((r) => ({
        topic_id: r.topicId,
        rating: r.rating,
        note: r.note,
      })),
    }
  );

/**
 * Get ratings for a specific appointment
 */
export const getAppointmentRatings = (appointmentId: string) =>
  apiClient.get<ApiResponse<AdkTopicRating[]>>(
    `/fahrschule/adk/appointments/${appointmentId}/ratings`
  );

/**
 * Update a single rating
 */
export const updateRating = (ratingId: string, data: { rating?: number; note?: string }) =>
  apiClient.patch<ApiResponse<AdkTopicRating>>(`/fahrschule/adk/ratings/${ratingId}`, data);

/**
 * Delete a single rating
 */
export const deleteRating = (ratingId: string) =>
  apiClient.delete<ApiResponse<null>>(`/fahrschule/adk/ratings/${ratingId}`);
