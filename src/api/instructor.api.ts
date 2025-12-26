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
 * Instructor student with progress info
 */
export interface InstructorStudent extends Student {
  training_appointments?: TrainingAppointment[];
  next_appointment?: TrainingAppointment | null;
  completed_hours?: number;
  total_hours?: number;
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
  const response = await apiClient.get<InstructorAppointment[]>(
    `/fahrschule/instructors/appointments/${instructorId}`,
    { params }
  );
  return response.data;
};

/**
 * Get instructor's students list
 * From the instructor profile with students relation
 * @param instructorId - Instructor ID
 * @returns List of students
 */
export const getInstructorStudents = async (instructorId: string): Promise<InstructorStudent[]> => {
  const response = await apiClient.get<Instructor>(`/fahrschule/instructors/${instructorId}`);
  return (response.data.students || []) as InstructorStudent[];
};

/**
 * Instructor API endpoints object
 */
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
};
