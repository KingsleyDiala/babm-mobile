/**
 * Student API
 * Handles all student-related API calls
 */

import { apiClient } from "./client";
import type {
  Student,
  UpdateStudentInput,
  StudentInstructor,
  TrainingProgress,
  StudentLesson,
  GetStudentLessonsResponse,
  StudentLessonsQueryParams,
  GetStudentProgressResponse,
  StudentProgressData,
} from "@/types/student";
import type { Class } from "@/types/instructor";
import type { ImagePickerFile } from "./instructor.api";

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
  const response = await apiClient.get<{
    success: boolean;
    data: {
      studentId: string;
      studentName: string;
      classes: Array<Class & { training_progress?: TrainingProgress[] }>;
      existing_licenses: unknown[];
    };
  }>(`/fahrschule/students/${studentId}/classes`);

  // Transform backend format to expected format
  // Backend returns training_progress as array, we need to extract the first one as progress
  return response.data.data.classes.map((cls) => ({
    ...cls,
    progress: cls.training_progress?.[0],
  }));
};

/**
 * Get student's lessons (training appointments)
 * @param studentId - Student ID
 * @param params - Query parameters (status, lesson_type, page, limit)
 * @returns List of lessons with metadata
 */
export const getStudentLessons = async (
  studentId: string,
  params?: StudentLessonsQueryParams
): Promise<GetStudentLessonsResponse> => {
  const response = await apiClient.get<GetStudentLessonsResponse>(
    `/fahrschule/students/${studentId}/lessons`,
    { params }
  );
  return response.data;
};

/**
 * Get a single student lesson by ID
 * @param studentId - Student ID
 * @param lessonId - Lesson ID
 * @returns Lesson details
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
 * @param lessonId - Lesson ID
 * @param reason - Cancellation reason
 * @returns Cancellation result
 */
export const requestLessonCancellation = async (
  studentId: string,
  lessonId: string,
  reason: string
): Promise<{
  success: boolean;
  auto_cancelled: boolean;
  cancellation_request_id?: string;
  message: string;
}> => {
  const response = await apiClient.post(
    `/fahrschule/students/${studentId}/lessons/${lessonId}/cancel`,
    { reason }
  );
  return response.data;
};

/**
 * Get student's training progress data
 * @param studentId - Student ID
 * @returns Aggregated progress data including skills, milestones, and focus areas
 */
export const getStudentProgress = async (studentId: string): Promise<StudentProgressData> => {
  const response = await apiClient.get<GetStudentProgressResponse>(
    `/fahrschule/students/${studentId}/progress`
  );
  return response.data.data;
};

/**
 * Update student profile image
 * @param id - Student ID
 * @param image - Image file from image picker
 * @returns Updated student profile with new image
 */
export const updateStudentProfileImage = async (
  id: string,
  image: ImagePickerFile
): Promise<Student> => {
  const formData = new FormData();
  formData.append("new_image", {
    uri: image.uri,
    name: image.name,
    type: image.type,
  } as unknown as Blob);

  const response = await apiClient.patch<Student>(`/fahrschule/students/${id}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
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
   * Update student profile image
   */
  updateProfileImage: updateStudentProfileImage,

  /**
   * Get student's assigned instructors
   */
  getInstructors: getStudentInstructors,

  /**
   * Get student's enrolled classes
   */
  getClasses: getStudentClasses,

  /**
   * Get student's lessons (practical driving appointments)
   */
  getLessons: getStudentLessons,

  /**
   * Get a single lesson by ID
   */
  getLesson: getStudentLesson,

  /**
   * Request lesson cancellation
   */
  cancelLesson: requestLessonCancellation,

  /**
   * Get student's upcoming appointments (deprecated, use getLessons)
   */
  getAppointments: (studentId: string, params?: Record<string, unknown>) =>
    apiClient.get(`/fahrschule/students/${studentId}/appointments`, { params }),

  /**
   * Get student's training progress
   */
  getProgress: getStudentProgress,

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
