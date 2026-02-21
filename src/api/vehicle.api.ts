/**
 * Vehicle API
 * Handles all vehicle-related API calls for instructors
 */

import { apiClient } from "./client";
import type { Vehicle } from "@/types/instructor";

/**
 * Vehicle with extended appointment data for detail view
 */
export interface VehicleWithAppointments extends Vehicle {
  appointments?: VehicleAppointment[];
  classes?: Array<{ id: string; name: string }>;
  driving_instructors?: Array<{
    id: string;
    first_name: string;
    last_name: string;
  }>;
}

/**
 * Vehicle appointment (lesson scheduled with this vehicle)
 */
export interface VehicleAppointment {
  id: string;
  type: string;
  start: string;
  end: string;
  status: string;
  student_id: string;
  instructor_id: string;
  vehicle_id: string;
  class_id: string;
  pickup_location?: string;
  notes?: string;
  student?: {
    id: string;
    first_name: string;
    last_name: string;
    email?: string;
    telephone?: string;
  };
  instructor?: {
    id: string;
    first_name: string;
    last_name: string;
  };
  class?: {
    id: string;
    name: string;
  };
}

/**
 * Availability check response
 */
export interface VehicleAvailabilityResponse {
  available: boolean;
  conflicting_appointment?: VehicleAppointment;
}

/**
 * Query parameters for vehicle appointments
 */
export interface VehicleAppointmentsParams {
  start_date?: string;
  end_date?: string;
  instructor_id?: string;
  student_id?: string;
  class_id?: string;
  limit?: number;
}

/**
 * Get all vehicles assigned to an instructor
 * @param instructorId - Instructor ID
 * @returns List of vehicles assigned to the instructor
 */
export const getInstructorVehicles = async (instructorId: string): Promise<Vehicle[]> => {
  const response = await apiClient.get<{ vehicles: Vehicle[] }>(
    `/fahrschule/instructors/${instructorId}`
  );
  return response.data.vehicles || [];
};

/**
 * Get a single vehicle by ID
 * @param vehicleId - Vehicle ID
 * @returns Vehicle with full details
 */
export const getVehicleById = async (vehicleId: string): Promise<VehicleWithAppointments> => {
  const response = await apiClient.get<VehicleWithAppointments>(
    `/fahrschule/vehicles/${vehicleId}`
  );
  return response.data;
};

/**
 * Get appointments for a vehicle
 * @param vehicleId - Vehicle ID
 * @param params - Optional query parameters
 * @returns List of appointments for the vehicle
 */
export const getVehicleAppointments = async (
  vehicleId: string,
  params?: VehicleAppointmentsParams
): Promise<VehicleAppointment[]> => {
  const response = await apiClient.get<VehicleAppointment[]>(
    `/fahrschule/vehicles/${vehicleId}/appointments`,
    { params }
  );
  return response.data;
};

/**
 * Backend response for availability check
 */
interface BackendAvailabilityResponse {
  isAvailable: boolean;
}

/**
 * Check vehicle availability for a time slot
 * @param vehicleId - Vehicle ID
 * @param start - Start datetime (ISO string)
 * @param end - End datetime (ISO string)
 * @returns Availability result with conflict info if unavailable
 */
export const checkVehicleAvailability = async (
  vehicleId: string,
  start: string,
  end: string
): Promise<VehicleAvailabilityResponse> => {
  const response = await apiClient.get<BackendAvailabilityResponse>(
    `/fahrschule/vehicles/availability/${vehicleId}`,
    { params: { start, end } }
  );

  // Transform backend response to app format
  return {
    available: response.data.isAvailable,
  };
};

/**
 * Vehicle API object with all methods
 */
export const vehicleApi = {
  getInstructorVehicles,
  getVehicleById,
  getVehicleAppointments,
  checkVehicleAvailability,
};

export default vehicleApi;
