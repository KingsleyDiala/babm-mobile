/**
 * Instructor API
 * Handles all instructor-related API calls
 */

import { apiClient } from "./client";
import type { Instructor, UpdateInstructorInput } from "@/types/instructor";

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
  getAppointments: (instructorId: string, params?: Record<string, unknown>) =>
    apiClient.get(`/fahrschule/instructors/appointments/${instructorId}`, { params }),

  /**
   * Get available vehicles for instructor
   */
  getAvailableVehicles: (instructorId: string, start: string, end: string) =>
    apiClient.get(`/fahrschule/instructors/vehicles/availability/${instructorId}`, {
      params: { start, end },
    }),
};
