/**
 * Student API
 * Handles all student-related API calls
 */

import { apiClient } from "./client";
import type { Student, UpdateStudentInput, StudentInstructor } from "@/types/student";
import type { Class } from "@/types/instructor";
import type { TrainingProgress } from "@/types/student";

/**
 * Get student profile by ID
 * @param id - Student ID (entityId)
 * @returns Full student profile with related data
 */
export const getStudentProfile = async (id: string): Promise<Student> => {
  const response = await apiClient.get<Student>(`/fahrschule/students/${id}`);
  return response.data;
};

/**
 * Update student profile
 * @param id - Student ID
 * @param data - Updated student data
 * @returns Updated student profile
 */
export const updateStudentProfile = async (
  id: string,
  data: UpdateStudentInput
): Promise<Student> => {
  const response = await apiClient.patch<Student>(`/fahrschule/students/${id}`, data);
  return response.data;
};

/**
 * Get student's assigned instructors
 * @param studentId - Student ID
 * @param options - Optional date range for availability filtering
 * @returns List of instructors assigned to the student
 */
export const getStudentInstructors = async (
  studentId: string,
  options?: { start?: string; end?: string }
): Promise<StudentInstructor[]> => {
  const response = await apiClient.get<StudentInstructor[]>(
    `/fahrschule/students/${studentId}/instructors`,
    { params: options }
  );
  return response.data;
};

/**
 * Get student's enrolled classes with progress
 * @param studentId - Student ID
 * @returns List of classes with training progress
 */
export const getStudentClasses = async (
  studentId: string
): Promise<Array<Class & { progress?: TrainingProgress }>> => {
  const response = await apiClient.get<Array<Class & { progress?: TrainingProgress }>>(
    `/fahrschule/students/${studentId}/classes`
  );
  return response.data;
};

/**
 * Student API endpoints object
 */
export const studentApi = {
  /**
   * Get student profile by ID
   */
  getProfile: getStudentProfile,

  /**
   * Update student profile
   */
  updateProfile: updateStudentProfile,

  /**
   * Get student's assigned instructors
   */
  getInstructors: getStudentInstructors,

  /**
   * Get student's enrolled classes
   */
  getClasses: getStudentClasses,

  /**
   * Get student's upcoming appointments
   */
  getAppointments: (studentId: string, params?: Record<string, unknown>) =>
    apiClient.get(`/fahrschule/students/${studentId}/appointments`, { params }),

  /**
   * Get student's training progress
   */
  getProgress: (studentId: string) => apiClient.get(`/fahrschule/students/${studentId}/progress`),

  /**
   * Get student's documents
   */
  getDocuments: (studentId: string, params?: Record<string, unknown>) =>
    apiClient.get(`/fahrschule/students/${studentId}/documents`, { params }),

  /**
   * Get student's document status
   */
  getDocumentStatus: (studentId: string) =>
    apiClient.get(`/fahrschule/students/${studentId}/documents/status`),
};
